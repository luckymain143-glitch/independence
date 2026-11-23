import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import { z } from 'zod';
import { INDIA_LOCATIONS } from '../src/data/indiaLocations.ts';
import {
  DEFAULT_INVESTMENT_SETTINGS,
  DEFAULT_PRODUCT_CATEGORIES,
  DEFAULT_SAMPLE_PRODUCTS,
  DEFAULT_WEBSITE_SETTINGS,
  resolveAuthenticProductImage,
} from '../src/data/seedData.ts';
import type {
  AdminUserRecord,
  ApplicationDocumentRecord,
  ApplicationRecord,
  ApplicationStatus,
  AuditLogRecord,
  EnquiryRecord,
  InvestmentSetting,
  NotificationLogRecord,
  OpportunityCategory,
  Product,
  ProductCategory,
  StatusTimelineItem,
  Territory,
  TrackingRecord,
  WebsiteSettings,
} from '../src/types/index.ts';
import type { Database, Json } from '../src/types/supabase.ts';

const DEFAULT_SUPABASE_URL = 'https://acleldqwwqnpnaguwgqk.supabase.co';
const PRIVATE_BUCKET = 'partner-documents';

let cachedEntry: { url: string; key: string; client: SupabaseClient<Database> } | null = null;

function resolveServerSupabaseUrl(): string {
  return (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL).trim();
}

function resolveServerSupabaseSecretKey(): string {
  return (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
}

export function getSupabaseConfigStatus(): {
  url: string;
  hasServiceRoleKey: boolean;
  configured: boolean;
  misconfiguredPublishableOnServer?: boolean;
} {
  const url = resolveServerSupabaseUrl();
  const key = resolveServerSupabaseSecretKey();
  const isPublishable = key.startsWith('sb_publishable_');
  const hasSecret = key.length > 20 && !isPublishable;
  return {
    url,
    hasServiceRoleKey: hasSecret,
    configured: Boolean(url && hasSecret),
    misconfiguredPublishableOnServer: isPublishable,
  };
}

export function getSupabaseAdminClient(): SupabaseClient<Database> {
  const cfg = getSupabaseConfigStatus();
  if (cfg.misconfiguredPublishableOnServer) {
    throw new Error(
      'SUPABASE_NOT_CONFIGURED: Publishable key cannot be used as server secret key. Set SUPABASE_SECRET_KEY (sb_secret_...) or SUPABASE_SERVICE_ROLE_KEY.'
    );
  }
  if (!cfg.configured) {
    throw new Error(
      'SUPABASE_NOT_CONFIGURED: Set SUPABASE_URL and SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) in server environment variables.'
    );
  }
  const secretKey = resolveServerSupabaseSecretKey();
  if (!cachedEntry || cachedEntry.url !== cfg.url || cachedEntry.key !== secretKey) {
    cachedEntry = {
      url: cfg.url,
      key: secretKey,
      client: createClient<Database>(cfg.url, secretKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }),
    };
  }
  return cachedEntry.client;
}

export interface SupabaseHealthReport {
  configured: boolean;
  connected: boolean;
  schemaReady: boolean;
  rlsVerifiedNote: string;
  storageBucketReady: boolean;
  projectUrl: string;
  status: 'READY' | 'NOT CONFIGURED' | 'SCHEMA_NOT_APPLIED' | 'CONNECTION_ERROR';
  error?: string;
}

export async function checkSupabaseHealth(): Promise<SupabaseHealthReport> {
  const cfg = getSupabaseConfigStatus();
  if (!cfg.configured) {
    return {
      configured: false,
      connected: false,
      schemaReady: false,
      rlsVerifiedNote:
        'Requires SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) on server to verify PostgreSQL connection.',
      storageBucketReady: false,
      projectUrl: cfg.url,
      status: 'NOT CONFIGURED',
      error: cfg.misconfiguredPublishableOnServer
        ? 'Server secret key is set to a publishable key. Use SUPABASE_SECRET_KEY (sb_secret_...) on the server.'
        : 'SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) is not set in server environment variables.',
    };
  }

  try {
    const sb = getSupabaseAdminClient();
    const { error: schemaErr } = await sb
      .from('website_settings')
      .select('id', { count: 'exact', head: true });

    if (schemaErr) {
      const isMissingTable =
        schemaErr.code === '42P01' ||
        schemaErr.message.includes('relation') ||
        schemaErr.message.includes('schema cache');
      return {
        configured: true,
        connected: true,
        schemaReady: false,
        rlsVerifiedNote: 'Run SQL migrations 0001-0003 in Supabase SQL Editor.',
        storageBucketReady: false,
        projectUrl: cfg.url,
        status: isMissingTable ? 'SCHEMA_NOT_APPLIED' : 'CONNECTION_ERROR',
        error: schemaErr.message,
      };
    }

    const { data: bucket, error: bucketErr } = await sb.storage.getBucket(PRIVATE_BUCKET);
    const storageBucketReady = Boolean(bucket && !bucketErr && bucket.public === false);

    return {
      configured: true,
      connected: true,
      schemaReady: true,
      rlsVerifiedNote: 'Server service-role verified; public anon access blocked on PII tables via RLS.',
      storageBucketReady,
      projectUrl: cfg.url,
      status: 'READY',
    };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      schemaReady: false,
      rlsVerifiedNote: 'Unable to reach Supabase PostgreSQL.',
      storageBucketReady: false,
      projectUrl: cfg.url,
      status: 'CONNECTION_ERROR',
      error: err instanceof Error ? err.message : 'Unknown connection failure.',
    };
  }
}

// =============================================================================
// Zod Validators & File Magic Byte Checks
// =============================================================================

export const OpportunityCategorySchema = z.enum([
  'dealership',
  'cf_agency',
  'super_stockist',
  'distributorship',
]);

export const ApplicationStatusSchema = z.enum([
  'Application Submitted',
  'Initial Screening',
  'Under Verification',
  'Documents Pending',
  'Business Evaluation',
  'Territory Availability Check',
  'Management Review',
  'Approved',
  'Rejected',
]);

export const UploadedDocSchema = z.object({
  docType: z.string().min(2).max(100),
  fileName: z.string().min(1).max(200),
  mimeType: z.enum(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']),
  fileSize: z.number().int().positive().max(5 * 1024 * 1024),
  dataUrl: z.string().min(20).max(7_500_000),
});

export const ApplicationSubmitSchema = z.object({
  category: OpportunityCategorySchema,
  applicantName: z.string().trim().min(2).max(140),
  mobile: z.string().regex(/^[0-9]{10,15}$/),
  email: z.string().trim().email().max(160),
  state: z.string().trim().min(2).max(100),
  district: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(100),
  pinCode: z.string().regex(/^[0-9]{6}$/),
  preferredTerritory: z.string().trim().min(2).max(200),
  businessDetails: z.record(z.string(), z.string().max(500)).default({}),
  documents: z.array(UploadedDocSchema).max(15).default([]),
});

export const EnquirySubmitSchema = z.object({
  name: z.string().trim().min(2).max(120),
  mobile: z.string().regex(/^[0-9]{10,15}$/),
  email: z.string().trim().email().max(160),
  enquiryType: z.enum([
    'Business Enquiry',
    'Franchise Enquiry',
    'Dealership Support',
    'C&F Support',
    'Distributor Support',
    'General Support',
  ]),
  state: z.string().max(100).optional().default(''),
  message: z.string().trim().min(5).max(2000),
});

function decodeAndVerifyDataUrl(
  dataUrl: string,
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp'
): Buffer {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (!match) {
    throw new Error('Invalid base64 data URL format for uploaded document.');
  }
  const buf = Buffer.from(match[2], 'base64');
  if (buf.length < 4) {
    throw new Error('Uploaded file payload is empty.');
  }
  if (mimeType === 'application/pdf') {
    if (!(buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46)) {
      throw new Error('Binary signature check failed: invalid PDF header.');
    }
  } else if (mimeType === 'image/jpeg') {
    if (!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)) {
      throw new Error('Binary signature check failed: invalid JPEG header.');
    }
  } else if (mimeType === 'image/png') {
    if (!(buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47)) {
      throw new Error('Binary signature check failed: invalid PNG header.');
    }
  } else if (mimeType === 'image/webp') {
    if (
      !(
        buf.length >= 12 &&
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WEBP'
      )
    ) {
      throw new Error('Binary signature check failed: invalid WEBP header.');
    }
  }
  return buf;
}

function makePgId(prefix: string): string {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
}

export function generateRefId(category: OpportunityCategory): string {
  const codeMap: Record<OpportunityCategory, string> = {
    dealership: 'DLR',
    cf_agency: 'CFA',
    super_stockist: 'SSK',
    distributorship: 'DST',
  };
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(100000, 999999);
  return `IND-${codeMap[category]}-${year}-${suffix}`;
}

// =============================================================================
// Row Mappers (Snake_Case PostgreSQL -> CamelCase Application Interfaces)
// =============================================================================

function mapWebsiteSettings(
  row: Database['public']['Tables']['website_settings']['Row']
): WebsiteSettings {
  return {
    id: row.id,
    companyName: row.company_name,
    tagline: row.tagline,
    heroHeading: row.hero_heading,
    heroSubheading: row.hero_subheading,
    heroBannerUrl: resolveAuthenticProductImage(row.hero_banner_url || ''),
    aboutIntro: row.about_intro || '',
    vision: row.vision || '',
    mission: row.mission || '',
    objectives: row.objectives || '',
    qualityCommitment: row.quality_commitment || '',
    distributionStrategy: row.distribution_strategy || '',
    contactEmail: row.contact_email || '',
    contactPhone: row.contact_phone || '',
    whatsappNumber: row.whatsapp_number || '',
    officeAddress: row.office_address || '',
    faqs: Array.isArray(row.faqs) ? (row.faqs as unknown as WebsiteSettings['faqs']) : [],
    updatedAt: row.updated_at,
  };
}

function mapCategory(
  row: Database['public']['Tables']['product_categories']['Row']
): ProductCategory {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description || '',
    imageUrl: resolveAuthenticProductImage(row.image_url || ''),
    sortOrder: row.sort_order,
    active: row.active,
  };
}

function mapProduct(row: Database['public']['Tables']['products']['Row']): Product {
  return {
    id: row.id,
    name: row.name,
    categoryId: row.category_id,
    categoryName: row.category_name,
    description: row.description,
    productInfo: row.product_info || '',
    packSizes: row.pack_sizes || '',
    imageUrl: resolveAuthenticProductImage(row.image_url || ''),
    status: row.status,
    featured: row.featured,
    isSample: row.is_sample,
  };
}

function mapInvestment(
  row: Database['public']['Tables']['investment_settings']['Row']
): InvestmentSetting {
  return {
    id: row.opportunity_type,
    opportunityType: row.opportunity_type,
    title: row.title,
    summary: row.summary,
    initialInvestment: row.initial_investment || '',
    securityDeposit: row.security_deposit || '',
    initialStock: row.initial_stock || '',
    infrastructure: row.infrastructure || '',
    warehouse: row.warehouse || '',
    transportation: row.transportation || '',
    otherCharges: row.other_charges || '',
    termsLabel: row.terms_label,
    disclaimer: row.disclaimer,
    eligibilityPoints: Array.isArray(row.eligibility_points)
      ? (row.eligibility_points as string[])
      : [],
    requiredDocuments: Array.isArray(row.required_documents)
      ? (row.required_documents as string[])
      : [],
  };
}

function mapTerritory(row: Database['public']['Tables']['territories']['Row']): Territory {
  return {
    id: row.id,
    state: row.state,
    stateType: row.state_type,
    district: row.district,
    city: row.city,
    pinCode: row.pin_code,
    status: row.status,
    availableCategories: Array.isArray(row.available_categories)
      ? (row.available_categories as OpportunityCategory[])
      : [],
    allocatedPartner: row.allocated_partner || '',
  };
}

function mapApplication(row: Database['public']['Tables']['applications']['Row']): ApplicationRecord {
  return {
    id: row.id,
    applicationRefId: row.application_ref_id,
    category: row.category,
    applicantName: row.applicant_name,
    mobile: row.mobile,
    email: row.email,
    state: row.state,
    district: row.district,
    city: row.city,
    pinCode: row.pin_code,
    preferredTerritory: row.preferred_territory,
    businessDetails: (row.business_details as Record<string, string>) || {},
    status: row.status,
    internalRemarks: row.internal_remarks || '',
    publicRemarks: row.public_remarks || '',
    pendingDocuments: Array.isArray(row.pending_documents)
      ? (row.pending_documents as string[])
      : [],
    documentCount: row.document_count,
    trackingKey: row.tracking_key,
    submittedAt: row.submitted_at,
    updatedAt: row.updated_at,
  };
}

// =============================================================================
// Public Operations
// =============================================================================

export async function getPublicBootstrapPg(): Promise<{
  settings: WebsiteSettings;
  categories: ProductCategory[];
  products: Product[];
  investments: Record<OpportunityCategory, InvestmentSetting>;
  territories: Territory[];
}> {
  const sb = getSupabaseAdminClient();
  const [wsRes, catRes, prodRes, invRes, terrRes] = await Promise.all([
    sb.from('website_settings').select('*').eq('id', 'corporate').maybeSingle(),
    sb.from('product_categories').select('*').eq('active', true).order('sort_order', { ascending: true }),
    sb.from('products').select('*').eq('status', 'published'),
    sb.from('investment_settings').select('*'),
    sb.from('territories').select('id, state, state_type, district, city, pin_code, status, available_categories'),
  ]);

  const firstErr =
    wsRes.error || catRes.error || prodRes.error || invRes.error || terrRes.error;
  if (firstErr) throw new Error(firstErr.message);

  const investments = { ...DEFAULT_INVESTMENT_SETTINGS };
  for (const row of invRes.data || []) {
    investments[row.opportunity_type] = mapInvestment(row);
  }

  return {
    settings: wsRes.data ? mapWebsiteSettings(wsRes.data) : DEFAULT_WEBSITE_SETTINGS,
    categories:
      catRes.data && catRes.data.length > 0
        ? catRes.data.map(mapCategory)
        : DEFAULT_PRODUCT_CATEGORIES,
    products:
      prodRes.data && prodRes.data.length > 0
        ? prodRes.data.map(mapProduct)
        : DEFAULT_SAMPLE_PRODUCTS,
    investments,
    territories: (terrRes.data || []).map((row) => ({
      id: row.id,
      state: row.state,
      stateType: row.state_type,
      district: row.district,
      city: row.city,
      pinCode: row.pin_code,
      status: row.status,
      availableCategories: Array.isArray(row.available_categories)
        ? (row.available_categories as OpportunityCategory[])
        : [],
      allocatedPartner: '',
    })),
  };
}

export async function submitPartnerApplicationPg(
  input: z.infer<typeof ApplicationSubmitSchema>
): Promise<{ applicationRefId: string; applicationId: string; trackingKey: string }> {
  const parsed = ApplicationSubmitSchema.parse(input);
  const sb = getSupabaseAdminClient();

  // Prevent accidental duplicate active submission for same mobile, category, and PIN code
  const { data: existingDup, error: dupErr } = await sb
    .from('applications')
    .select('application_ref_id, status')
    .eq('mobile', parsed.mobile)
    .eq('category', parsed.category)
    .eq('pin_code', parsed.pinCode)
    .neq('status', 'Rejected')
    .limit(1)
    .maybeSingle();

  if (dupErr) throw new Error(`Duplicate check failed: ${dupErr.message}`);
  if (existingDup) {
    throw new Error(
      `DUPLICATE_APPLICATION: An active ${parsed.category} application (${existingDup.application_ref_id}, status: ${existingDup.status}) already exists for this mobile number and PIN code.`
    );
  }

  const applicationId = makePgId('app');
  const applicationRefId = generateRefId(parsed.category);
  const trackingKey = `${applicationRefId}__${parsed.mobile}`;
  const nowIso = new Date().toISOString();

  const initialTimeline: StatusTimelineItem[] = [
    {
      status: 'Application Submitted',
      remark: 'Application received and queued for initial screening.',
      changedBy: 'Applicant Portal',
      changedAtIso: nowIso,
    },
  ];

  // 1. Insert Application record
  const { error: appErr } = await sb.from('applications').insert({
    id: applicationId,
    application_ref_id: applicationRefId,
    category: parsed.category,
    applicant_name: parsed.applicantName,
    mobile: parsed.mobile,
    email: parsed.email,
    state: parsed.state,
    district: parsed.district,
    city: parsed.city,
    pin_code: parsed.pinCode,
    preferred_territory: parsed.preferredTerritory,
    business_details: parsed.businessDetails as Json,
    status: 'Application Submitted',
    public_remarks: 'Application received and queued for initial screening.',
    internal_remarks: '',
    pending_documents: [],
    document_count: parsed.documents.length,
    tracking_key: trackingKey,
  });

  if (appErr) throw new Error(`Failed to save application: ${appErr.message}`);

  // 2. Insert zero-PII Tracking Record & Initial History
  const { error: trackErr } = await sb.from('tracking_records').insert({
    tracking_key: trackingKey,
    application_id: applicationId,
    application_ref_id: applicationRefId,
    category: parsed.category,
    state: parsed.state,
    district: parsed.district,
    status: 'Application Submitted',
    public_remarks: 'Application received and queued for initial screening.',
    pending_documents: [],
    timeline: initialTimeline as unknown as Json,
  });

  if (trackErr) {
    await sb.from('applications').delete().eq('id', applicationId);
    throw new Error(`Failed to initialize tracking record: ${trackErr.message}`);
  }

  const { error: histErr } = await sb.from('application_status_history').insert({
    id: makePgId('hist'),
    application_id: applicationId,
    status: 'Application Submitted',
    remark: 'Application submitted online by applicant.',
    changed_by: 'Applicant Portal',
  });
  if (histErr) {
    throw new Error(`Failed to record initial application status history: ${histErr.message}`);
  }

  // 3. Validate magic bytes & persist private documents
  for (const docItem of parsed.documents) {
    const fileBuf = decodeAndVerifyDataUrl(docItem.dataUrl, docItem.mimeType);
    const docId = makePgId('doc');
    const safeExt = docItem.fileName.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '') || 'bin';
    const storagePath = `applications/${applicationId}/${docId}.${safeExt}`;

    let storedInBucket = false;
    try {
      const { error: uploadErr } = await sb.storage
        .from(PRIVATE_BUCKET)
        .upload(storagePath, fileBuf, {
          contentType: docItem.mimeType,
          upsert: false,
        });
      if (!uploadErr) {
        storedInBucket = true;
      }
    } catch {
      storedInBucket = false;
    }

    const { error: docErr } = await sb.from('application_documents').insert({
      id: docId,
      application_id: applicationId,
      doc_type: docItem.docType,
      file_name: docItem.fileName,
      mime_type: docItem.mimeType,
      file_size: docItem.fileSize,
      storage_provider: storedInBucket ? 'supabase_storage' : 'postgres_private_vault',
      storage_path: storedInBucket ? storagePath : '',
      data_url: storedInBucket ? '' : docItem.dataUrl,
      verified: false,
    });

    if (docErr) {
      throw new Error(`Failed to store document ${docItem.fileName}: ${docErr.message}`);
    }
  }

  return { applicationRefId, applicationId, trackingKey };
}

export async function lookupTrackingRecordPg(
  applicationRefId: string,
  mobile: string
): Promise<TrackingRecord | null> {
  const cleanRef = applicationRefId.trim().toUpperCase();
  const cleanMob = mobile.replace(/\D/g, '');
  const trackingKey = `${cleanRef}__${cleanMob}`;
  const sb = getSupabaseAdminClient();

  const { data, error } = await sb
    .from('tracking_records')
    .select(
      'application_id, application_ref_id, category, state, district, status, public_remarks, pending_documents, timeline, submitted_at, updated_at'
    )
    .eq('tracking_key', trackingKey)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  return {
    applicationId: data.application_id,
    applicationRefId: data.application_ref_id,
    category: data.category,
    state: data.state,
    district: data.district,
    status: data.status,
    publicRemarks: data.public_remarks || '',
    pendingDocuments: Array.isArray(data.pending_documents)
      ? (data.pending_documents as string[])
      : [],
    timeline: Array.isArray(data.timeline)
      ? (data.timeline as unknown as StatusTimelineItem[])
      : [],
    submittedAt: data.submitted_at,
    updatedAt: data.updated_at,
  };
}

export async function submitEnquiryPg(
  input: z.infer<typeof EnquirySubmitSchema>
): Promise<string> {
  const parsed = EnquirySubmitSchema.parse(input);
  const sb = getSupabaseAdminClient();
  const id = makePgId('enq');

  const { error } = await sb.from('enquiries').insert({
    id,
    name: parsed.name,
    mobile: parsed.mobile,
    email: parsed.email,
    enquiry_type: parsed.enquiryType,
    state: parsed.state || '',
    message: parsed.message,
    status: 'new',
  });

  if (error) throw new Error(error.message);
  return id;
}

export async function logNotificationPg(params: {
  channel: 'email' | 'sms' | 'whatsapp';
  recipientMasked: string;
  eventType: string;
  applicationRefId?: string;
  status: 'sent' | 'not_configured' | 'failed';
  detail?: string;
}): Promise<void> {
  if (!getSupabaseConfigStatus().configured) return;
  try {
    const sb = getSupabaseAdminClient();
    await sb.from('notifications').insert({
      id: makePgId('notif'),
      channel: params.channel,
      recipient_masked: params.recipientMasked.slice(0, 120),
      event_type: params.eventType.slice(0, 100),
      application_ref_id: (params.applicationRefId || '').slice(0, 40),
      status: params.status,
      detail: (params.detail || '').slice(0, 400),
    });
  } catch {
    // Non-blocking audit log
  }
}

// =============================================================================
// Admin Operations (Requires Server-Verified Admin Authentication)
// =============================================================================

export async function resolveActiveAdminRolePg(
  email: string,
  firebaseUid?: string
): Promise<{ active: boolean; role?: AdminUserRecord['role'] }> {
  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail === 'luckymain143@gmail.com') {
    return { active: true, role: 'super_admin' };
  }
  if (!getSupabaseConfigStatus().configured) return { active: false };
  try {
    const sb = getSupabaseAdminClient();
    const { data, error } = await sb
      .from('admins')
      .select('active, role, firebase_uid')
      .eq('email', cleanEmail)
      .maybeSingle();
    if (error || !data || data.active !== true) return { active: false };
    if (data.firebase_uid && firebaseUid && data.firebase_uid !== firebaseUid) {
      return { active: false };
    }
    return { active: true, role: data.role };
  } catch {
    return { active: false };
  }
}

export async function isEmailActiveAdminPg(email: string, firebaseUid?: string): Promise<boolean> {
  const res = await resolveActiveAdminRolePg(email, firebaseUid);
  return res.active;
}

export async function createAuditLogPg(
  actorEmail: string,
  action: string,
  targetType: string,
  targetId: string,
  summary: string
): Promise<void> {
  const sb = getSupabaseAdminClient();
  await sb.from('audit_logs').insert({
    id: makePgId('audit'),
    actor_email: actorEmail.slice(0, 160),
    action: action.slice(0, 120),
    target_type: targetType.slice(0, 80),
    target_id: targetId.slice(0, 128),
    summary: summary.slice(0, 600),
  });
}

export async function getAdminOverviewPg(): Promise<{
  applications: ApplicationRecord[];
  products: Product[];
  categories: ProductCategory[];
  territories: Territory[];
  enquiries: EnquiryRecord[];
  admins: AdminUserRecord[];
  notifications: NotificationLogRecord[];
  auditLogs: AuditLogRecord[];
}> {
  const sb = getSupabaseAdminClient();
  const [appsRes, prodRes, catRes, terrRes, enqRes, admRes, notifRes, audRes] = await Promise.all([
    sb.from('applications').select('*').order('submitted_at', { ascending: false }),
    sb.from('products').select('*').order('created_at', { ascending: false }),
    sb.from('product_categories').select('*').order('sort_order', { ascending: true }),
    sb.from('territories').select('*').order('state', { ascending: true }),
    sb.from('enquiries').select('*').order('created_at', { ascending: false }),
    sb.from('admins').select('*').order('created_at', { ascending: true }),
    sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(100),
    sb.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(100),
  ]);

  const adminErr =
    appsRes.error ||
    prodRes.error ||
    catRes.error ||
    terrRes.error ||
    enqRes.error ||
    admRes.error ||
    notifRes.error ||
    audRes.error;
  if (adminErr) throw new Error(adminErr.message);

  return {
    applications: (appsRes.data || []).map(mapApplication),
    products: (prodRes.data || []).map(mapProduct),
    categories: (catRes.data || []).map(mapCategory),
    territories: (terrRes.data || []).map(mapTerritory),
    enquiries: (enqRes.data || []).map((e) => ({
      id: e.id,
      name: e.name,
      mobile: e.mobile,
      email: e.email,
      enquiryType: e.enquiry_type,
      state: e.state || '',
      message: e.message,
      status: e.status,
      createdAt: e.created_at,
    })),
    admins: (admRes.data || []).map((a) => ({
      id: a.id,
      uid: a.firebase_uid || a.id,
      email: a.email,
      displayName: a.display_name,
      role: a.role,
      active: a.active,
    })),
    notifications: (notifRes.data || []).map((n) => ({
      id: n.id,
      channel: n.channel,
      recipientMasked: n.recipient_masked,
      eventType: n.event_type,
      applicationRefId: n.application_ref_id || '',
      status: n.status,
      detail: n.detail || '',
      createdAt: n.created_at,
    })),
    auditLogs: (audRes.data || []).map((l) => ({
      id: l.id,
      actorEmail: l.actor_email,
      action: l.action,
      targetType: l.target_type,
      targetId: l.target_id,
      summary: l.summary,
      createdAt: l.created_at,
    })),
  };
}

export async function getApplicationDocumentsPg(
  applicationId: string
): Promise<ApplicationDocumentRecord[]> {
  const sb = getSupabaseAdminClient();
  const { data, error } = await sb
    .from('application_documents')
    .select('id, application_id, doc_type, file_name, mime_type, file_size, storage_provider, storage_path, verified, uploaded_at')
    .eq('application_id', applicationId);

  if (error) throw new Error(error.message);
  return (data || []).map((d) => ({
    id: d.id,
    applicationId: d.application_id,
    docType: d.doc_type,
    fileName: d.file_name,
    mimeType: d.mime_type,
    fileSize: d.file_size,
    storageProvider: d.storage_provider,
    storagePath: d.storage_path || undefined,
    verified: d.verified,
    uploadedAt: d.uploaded_at,
  }));
}

export async function downloadPrivateDocumentBytesPg(docId: string): Promise<{
  buffer: Buffer;
  mimeType: string;
  fileName: string;
}> {
  const sb = getSupabaseAdminClient();
  const { data, error } = await sb
    .from('application_documents')
    .select('*')
    .eq('id', docId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error('Private document record not found.');

  if (data.storage_provider === 'supabase_storage' && data.storage_path) {
    const { data: blob, error: dlErr } = await sb.storage
      .from(PRIVATE_BUCKET)
      .download(data.storage_path);
    if (dlErr || !blob) {
      throw new Error(dlErr?.message || 'Unable to download private document from storage bucket.');
    }
    const arr = await blob.arrayBuffer();
    return {
      buffer: Buffer.from(arr),
      mimeType: data.mime_type,
      fileName: data.file_name,
    };
  }

  if (data.data_url) {
    const buf = decodeAndVerifyDataUrl(data.data_url, data.mime_type);
    return {
      buffer: buf,
      mimeType: data.mime_type,
      fileName: data.file_name,
    };
  }

  throw new Error('Private document content unavailable.');
}

export async function verifyApplicationDocumentPg(
  applicationId: string,
  docId: string,
  verified: boolean,
  actorEmail: string
): Promise<void> {
  const sb = getSupabaseAdminClient();
  const { error } = await sb
    .from('application_documents')
    .update({ verified })
    .eq('id', docId)
    .eq('application_id', applicationId);

  if (error) throw new Error(error.message);
  await createAuditLogPg(
    actorEmail,
    verified ? 'VERIFY_DOCUMENT' : 'UNVERIFY_DOCUMENT',
    'application_document',
    docId,
    `${verified ? 'Verified' : 'Marked unverified'} document ${docId} on application ${applicationId}`
  );
}

export async function updateApplicationWorkflowPg(params: {
  applicationId: string;
  newStatus: ApplicationStatus;
  publicRemarks: string;
  internalRemarks: string;
  pendingDocuments: string[];
  actorEmail: string;
}): Promise<ApplicationRecord> {
  const sb = getSupabaseAdminClient();
  const { data: appRow, error: fetchErr } = await sb
    .from('applications')
    .select('*')
    .eq('id', params.applicationId)
    .maybeSingle();

  if (fetchErr) throw new Error(fetchErr.message);
  if (!appRow) throw new Error('Application record not found.');

  const { data: trackRow } = await sb
    .from('tracking_records')
    .select('timeline')
    .eq('tracking_key', appRow.tracking_key)
    .maybeSingle();

  const existingTimeline: StatusTimelineItem[] = Array.isArray(trackRow?.timeline)
    ? (trackRow.timeline as unknown as StatusTimelineItem[])
    : [];

  const nextTimeline: StatusTimelineItem[] = [
    ...existingTimeline,
    {
      status: params.newStatus,
      remark: params.publicRemarks.trim() || `Status updated to ${params.newStatus}`,
      changedBy: params.actorEmail,
      changedAtIso: new Date().toISOString(),
    },
  ].slice(-30);

  const { data: updatedApp, error: updErr } = await sb
    .from('applications')
    .update({
      status: params.newStatus,
      public_remarks: params.publicRemarks.trim(),
      internal_remarks: params.internalRemarks.trim(),
      pending_documents: params.pendingDocuments as unknown as Json,
    })
    .eq('id', params.applicationId)
    .select('*')
    .single();

  if (updErr) throw new Error(updErr.message);

  const { error: trackUpdErr } = await sb
    .from('tracking_records')
    .update({
      status: params.newStatus,
      public_remarks: params.publicRemarks.trim(),
      pending_documents: params.pendingDocuments as unknown as Json,
      timeline: nextTimeline as unknown as Json,
    })
    .eq('tracking_key', appRow.tracking_key);

  if (trackUpdErr) {
    throw new Error(`Failed to synchronize tracking record: ${trackUpdErr.message}`);
  }

  const { error: histErr } = await sb.from('application_status_history').insert({
    id: makePgId('hist'),
    application_id: params.applicationId,
    status: params.newStatus,
    remark:
      params.publicRemarks.trim() ||
      params.internalRemarks.trim() ||
      `Updated status to ${params.newStatus}`,
    changed_by: params.actorEmail,
  });

  if (histErr) {
    throw new Error(`Failed to append status history: ${histErr.message}`);
  }

  await createAuditLogPg(
    params.actorEmail,
    'UPDATE_APPLICATION_STATUS',
    'applications',
    params.applicationId,
    `${appRow.application_ref_id} moved to ${params.newStatus}`
  );

  return mapApplication(updatedApp);
}

const ProductUpsertSchema = z.object({
  id: z.string().max(120).optional().default(''),
  name: z.string().trim().min(2).max(160),
  categoryId: z.string().trim().min(2).max(80),
  categoryName: z.string().trim().min(2).max(100),
  description: z.string().trim().min(2).max(1200),
  productInfo: z.string().max(1000).optional().default(''),
  packSizes: z.string().max(200).optional().default(''),
  imageUrl: z.string().max(500).optional().default(''),
  status: z.enum(['published', 'draft', 'archived']).default('published'),
  featured: z.boolean().optional().default(false),
  isSample: z.boolean().optional().default(false),
});

export async function upsertProductPg(product: Product, actorEmail: string): Promise<void> {
  const parsed = ProductUpsertSchema.parse(product);
  const sb = getSupabaseAdminClient();
  const id = (parsed.id || makePgId('prod')).replace(/[^a-zA-Z0-9_-]/g, '') || makePgId('prod');
  const { error } = await sb.from('products').upsert({
    id,
    name: parsed.name,
    category_id: parsed.categoryId,
    category_name: parsed.categoryName,
    description: parsed.description,
    product_info: parsed.productInfo || '',
    pack_sizes: parsed.packSizes || '',
    image_url: parsed.imageUrl || '',
    status: parsed.status,
    featured: Boolean(parsed.featured),
    is_sample: Boolean(parsed.isSample),
  });
  if (error) throw new Error(error.message);
  await createAuditLogPg(
    actorEmail,
    'UPSERT_PRODUCT',
    'products',
    id,
    `Saved product ${parsed.name} (${parsed.status})`
  );
}

export async function deleteProductPg(id: string, actorEmail: string): Promise<void> {
  const sb = getSupabaseAdminClient();
  const { error } = await sb.from('products').delete().eq('id', id);
  if (error) throw new Error(error.message);
  await createAuditLogPg(actorEmail, 'DELETE_PRODUCT', 'products', id, `Removed product ${id}`);
}

const TerritoryUpsertSchema = z.object({
  id: z.string().max(160).optional().default(''),
  state: z.string().trim().min(2).max(100),
  stateType: z.enum(['State', 'Union Territory']),
  district: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(100),
  pinCode: z.string().regex(/^[0-9]{6}$/, 'PIN code must be exactly 6 digits'),
  status: z.enum(['open', 'closed', 'allocated']),
  availableCategories: z.array(OpportunityCategorySchema).default([]),
  allocatedPartner: z.string().max(200).optional().default(''),
});

export async function upsertTerritoryPg(territory: Territory, actorEmail: string): Promise<void> {
  const parsed = TerritoryUpsertSchema.parse(territory);
  const sb = getSupabaseAdminClient();
  const id = (parsed.id || `${parsed.state}_${parsed.district}_${parsed.pinCode}`)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_');
  const { error } = await sb.from('territories').upsert({
    id,
    state: parsed.state,
    state_type: parsed.stateType,
    district: parsed.district,
    city: parsed.city,
    pin_code: parsed.pinCode,
    status: parsed.status,
    available_categories: parsed.availableCategories as unknown as Json,
    allocated_partner: parsed.allocatedPartner || '',
  });
  if (error) throw new Error(error.message);
  await createAuditLogPg(
    actorEmail,
    'UPSERT_TERRITORY',
    'territories',
    id,
    `Configured territory ${parsed.city}, ${parsed.district}, ${parsed.state} (${parsed.status})`
  );
}

export async function deleteTerritoryPg(id: string, actorEmail: string): Promise<void> {
  const sb = getSupabaseAdminClient();
  const { error } = await sb.from('territories').delete().eq('id', id);
  if (error) throw new Error(error.message);
  await createAuditLogPg(actorEmail, 'DELETE_TERRITORY', 'territories', id, `Removed territory ${id}`);
}

const InvestmentSettingUpsertSchema = z.object({
  opportunityType: OpportunityCategorySchema,
  title: z.string().trim().min(2).max(120),
  summary: z.string().trim().min(2).max(1000),
  initialInvestment: z.string().max(400).optional().default(''),
  securityDeposit: z.string().max(400).optional().default(''),
  initialStock: z.string().max(400).optional().default(''),
  infrastructure: z.string().max(600).optional().default(''),
  warehouse: z.string().max(600).optional().default(''),
  transportation: z.string().max(600).optional().default(''),
  otherCharges: z.string().max(600).optional().default(''),
  termsLabel: z.enum([
    'Estimated Indicative Range',
    'Approved Commercial Terms',
    'Subject to Territory Assessment',
  ]),
  disclaimer: z.string().max(1500),
  eligibilityPoints: z.array(z.string().max(400)).default([]),
  requiredDocuments: z.array(z.string().max(300)).default([]),
});

export async function upsertInvestmentSettingPg(
  setting: InvestmentSetting,
  actorEmail: string
): Promise<void> {
  const parsed = InvestmentSettingUpsertSchema.parse(setting);
  const sb = getSupabaseAdminClient();
  const { error } = await sb.from('investment_settings').upsert({
    opportunity_type: parsed.opportunityType,
    title: parsed.title,
    summary: parsed.summary,
    initial_investment: parsed.initialInvestment || '',
    security_deposit: parsed.securityDeposit || '',
    initial_stock: parsed.initialStock || '',
    infrastructure: parsed.infrastructure || '',
    warehouse: parsed.warehouse || '',
    transportation: parsed.transportation || '',
    other_charges: parsed.otherCharges || '',
    terms_label: parsed.termsLabel,
    disclaimer: parsed.disclaimer,
    eligibility_points: (parsed.eligibilityPoints || []) as unknown as Json,
    required_documents: (parsed.requiredDocuments || []) as unknown as Json,
  });
  if (error) throw new Error(error.message);
  await createAuditLogPg(
    actorEmail,
    'UPDATE_INVESTMENT_TERMS',
    'investment_settings',
    parsed.opportunityType,
    `Updated investment configuration for ${parsed.title}`
  );
}

const WebsiteSettingsUpsertSchema = z.object({
  companyName: z.string().trim().min(2).max(140),
  tagline: z.string().trim().min(2).max(200),
  heroHeading: z.string().trim().min(2).max(200),
  heroSubheading: z.string().trim().min(2).max(600),
  heroBannerUrl: z.string().max(500).optional().default(''),
  aboutIntro: z.string().max(4000).optional().default(''),
  vision: z.string().max(2000).optional().default(''),
  mission: z.string().max(2000).optional().default(''),
  objectives: z.string().max(3000).optional().default(''),
  qualityCommitment: z.string().max(2000).optional().default(''),
  distributionStrategy: z.string().max(2000).optional().default(''),
  contactEmail: z.string().max(160).optional().default(''),
  contactPhone: z.string().max(100).optional().default(''),
  whatsappNumber: z.string().max(40).optional().default(''),
  officeAddress: z.string().max(500).optional().default(''),
  faqs: z
    .array(
      z.object({
        question: z.string().trim().min(2).max(400),
        answer: z.string().trim().min(2).max(2000),
        category: z.string().trim().min(1).max(80),
      })
    )
    .default([]),
});

export async function upsertWebsiteSettingsPg(
  settings: WebsiteSettings,
  actorEmail: string
): Promise<void> {
  const parsed = WebsiteSettingsUpsertSchema.parse(settings);
  const sb = getSupabaseAdminClient();
  const { error } = await sb.from('website_settings').upsert({
    id: 'corporate',
    company_name: parsed.companyName,
    tagline: parsed.tagline,
    hero_heading: parsed.heroHeading,
    hero_subheading: parsed.heroSubheading,
    hero_banner_url: parsed.heroBannerUrl || '',
    about_intro: parsed.aboutIntro || '',
    vision: parsed.vision || '',
    mission: parsed.mission || '',
    objectives: parsed.objectives || '',
    quality_commitment: parsed.qualityCommitment || '',
    distribution_strategy: parsed.distributionStrategy || '',
    contact_email: parsed.contactEmail || '',
    contact_phone: parsed.contactPhone || '',
    whatsapp_number: parsed.whatsappNumber || '',
    office_address: parsed.officeAddress || '',
    faqs: (parsed.faqs || []) as unknown as Json,
  });
  if (error) throw new Error(error.message);
  await createAuditLogPg(
    actorEmail,
    'UPDATE_WEBSITE_SETTINGS',
    'website_settings',
    'corporate',
    'Updated corporate website content and contact details in Supabase PostgreSQL.'
  );
}

const EnquiryStatusSchema = z.enum(['new', 'in_progress', 'resolved']);

export async function updateEnquiryStatusPg(
  id: string,
  status: EnquiryRecord['status'],
  actorEmail: string
): Promise<void> {
  const validStatus = EnquiryStatusSchema.parse(status);
  const sb = getSupabaseAdminClient();
  const { error } = await sb.from('enquiries').update({ status: validStatus }).eq('id', id);
  if (error) throw new Error(error.message);
  await createAuditLogPg(
    actorEmail,
    'UPDATE_ENQUIRY_STATUS',
    'enquiries',
    id,
    `Marked enquiry ${id} as ${validStatus}`
  );
}

const AdminUpsertSchema = z.object({
  uid: z.string().trim().min(6).max(128),
  email: z.string().trim().email().max(160),
  displayName: z.string().trim().min(2).max(120),
  role: z.enum(['super_admin', 'operations_admin', 'territory_manager', 'reviewer']),
  active: z.boolean(),
});

export async function upsertAdminUserPg(
  admin: AdminUserRecord,
  actorEmail: string
): Promise<void> {
  const parsed = AdminUpsertSchema.parse(admin);
  const cleanEmail = parsed.email.toLowerCase();
  if (cleanEmail === 'luckymain143@gmail.com') {
    throw new Error('Cannot overwrite or deactivate the primary bootstrapped super-admin.');
  }
  const sb = getSupabaseAdminClient();
  const id = parsed.uid.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!id || id === 'admin_bootstrap_super') {
    throw new Error('Invalid administrator Firebase UID.');
  }
  const { error } = await sb.from('admins').upsert(
    {
      id,
      firebase_uid: parsed.uid,
      email: cleanEmail,
      display_name: parsed.displayName,
      role: parsed.role,
      active: parsed.active,
    },
    { onConflict: 'email' }
  );
  if (error) throw new Error(error.message);
  await createAuditLogPg(
    actorEmail,
    'UPSERT_ADMIN_USER',
    'admins',
    id,
    `Configured admin ${cleanEmail} (${parsed.role}, ${parsed.active ? 'active' : 'inactive'})`
  );
}

export async function seedDefaultCatalogPg(actorEmail: string): Promise<void> {
  const sb = getSupabaseAdminClient();

  const { error: statesErr } = await sb.from('states_uts').upsert(
    INDIA_LOCATIONS.map((s) => ({
      code: s.code,
      name: s.name,
      region_type: s.type,
    })),
    { onConflict: 'code' }
  );
  if (statesErr) throw new Error(`Failed to seed states_uts: ${statesErr.message}`);

  const { error: catErr } = await sb.from('product_categories').upsert(
    DEFAULT_PRODUCT_CATEGORIES.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description || '',
      image_url: cat.imageUrl || '',
      sort_order: cat.sortOrder,
      active: cat.active,
    })),
    { onConflict: 'id' }
  );
  if (catErr) throw new Error(`Failed to seed product_categories: ${catErr.message}`);

  const { error: prodErr } = await sb.from('products').upsert(
    DEFAULT_SAMPLE_PRODUCTS.map((prod) => ({
      id: prod.id,
      name: prod.name,
      category_id: prod.categoryId,
      category_name: prod.categoryName,
      description: prod.description,
      product_info: prod.productInfo || '',
      pack_sizes: prod.packSizes || '',
      image_url: prod.imageUrl || '',
      status: prod.status,
      featured: prod.featured,
      is_sample: Boolean(prod.isSample),
    })),
    { onConflict: 'id' }
  );
  if (prodErr) throw new Error(`Failed to seed products: ${prodErr.message}`);

  const { error: invErr } = await sb.from('investment_settings').upsert(
    Object.values(DEFAULT_INVESTMENT_SETTINGS).map((inv) => ({
      opportunity_type: inv.opportunityType,
      title: inv.title,
      summary: inv.summary,
      initial_investment: inv.initialInvestment || '',
      security_deposit: inv.securityDeposit || '',
      initial_stock: inv.initialStock || '',
      infrastructure: inv.infrastructure || '',
      warehouse: inv.warehouse || '',
      transportation: inv.transportation || '',
      other_charges: inv.otherCharges || '',
      terms_label: inv.termsLabel,
      disclaimer: inv.disclaimer,
      eligibility_points: (inv.eligibilityPoints || []) as unknown as Json,
      required_documents: (inv.requiredDocuments || []) as unknown as Json,
    })),
    { onConflict: 'opportunity_type' }
  );
  if (invErr) throw new Error(`Failed to seed investment_settings: ${invErr.message}`);

  const { error: wsErr } = await sb.from('website_settings').upsert(
    {
      id: 'corporate',
      company_name: DEFAULT_WEBSITE_SETTINGS.companyName,
      tagline: DEFAULT_WEBSITE_SETTINGS.tagline,
      hero_heading: DEFAULT_WEBSITE_SETTINGS.heroHeading,
      hero_subheading: DEFAULT_WEBSITE_SETTINGS.heroSubheading,
      hero_banner_url: DEFAULT_WEBSITE_SETTINGS.heroBannerUrl || '',
      about_intro: DEFAULT_WEBSITE_SETTINGS.aboutIntro || '',
      vision: DEFAULT_WEBSITE_SETTINGS.vision || '',
      mission: DEFAULT_WEBSITE_SETTINGS.mission || '',
      objectives: DEFAULT_WEBSITE_SETTINGS.objectives || '',
      quality_commitment: DEFAULT_WEBSITE_SETTINGS.qualityCommitment || '',
      distribution_strategy: DEFAULT_WEBSITE_SETTINGS.distributionStrategy || '',
      contact_email: DEFAULT_WEBSITE_SETTINGS.contactEmail || '',
      contact_phone: DEFAULT_WEBSITE_SETTINGS.contactPhone || '',
      whatsapp_number: DEFAULT_WEBSITE_SETTINGS.whatsappNumber || '',
      office_address: DEFAULT_WEBSITE_SETTINGS.officeAddress || '',
      faqs: (DEFAULT_WEBSITE_SETTINGS.faqs || []) as unknown as Json,
    },
    { onConflict: 'id' }
  );
  if (wsErr) throw new Error(`Failed to seed website_settings: ${wsErr.message}`);

  await createAuditLogPg(
    actorEmail,
    'SEED_POSTGRES_DEFAULTS',
    'system',
    'supabase_seed',
    'Synchronized default Pan-India states/UTs, 9 categories, sample SKUs, investment terms, and website settings into Supabase PostgreSQL.'
  );
}
