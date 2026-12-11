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
  resolveConfiguredContactField,
  resolveConfiguredInvestmentField,
  resolveCorporateCopy,
} from '../src/data/seedData.ts';
import {
  DELEGATABLE_ADMIN_PERMISSIONS,
  type AdminPermission,
  type AdminUserRecord,
  type ApplicationDocumentRecord,
  type ApplicationRecord,
  type ApplicationStatus,
  type AuditLogRecord,
  type EnquiryRecord,
  type InvestmentSetting,
  type NotificationLogRecord,
  type OpportunityCategory,
  type Product,
  type ProductCategory,
  type StatusTimelineItem,
  type Territory,
  type TrackingRecord,
  type WebsiteSettings,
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
      rlsVerifiedNote: 'Supabase Auth + server role verification active; anon access blocked on PII tables via RLS.',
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

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{4,80}$/;

function assertValidEntityId(id: string, label: string): string {
  const clean = String(id || '').trim();
  if (!SAFE_ID_REGEX.test(clean)) {
    throw new Error(`Invalid ${label} identifier.`);
  }
  return clean;
}

export const UploadedDocSchema = z
  .object({
    docType: z.string().trim().min(2).max(100),
    fileName: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .refine((v) => !/[\\/\0]/.test(v), 'File name cannot contain path separators.'),
    mimeType: z.enum(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']),
    fileSize: z.number().int().positive().max(5 * 1024 * 1024),
    dataUrl: z.string().min(20).max(7_500_000).optional(),
    storagePath: z
      .string()
      .regex(
        /^pending\/up_[a-f0-9]{32}\/doc_[a-zA-Z0-9_]+\.(pdf|jpg|jpeg|png|webp)$/i,
        'Invalid pending storage path.'
      )
      .optional(),
    uploadProof: z.string().min(20).max(256).optional(),
  })
  .refine((d) => Boolean(d.dataUrl || (d.storagePath && d.uploadProof)), {
    message: 'Document must supply either signed storagePath with uploadProof or valid dataUrl.',
  });

const INDIAN_MOBILE_REGEX = /^(?:91)?[6-9][0-9]{9}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const CATEGORY_REQUIRED_BUSINESS_FIELDS: Record<z.infer<typeof OpportunityCategorySchema>, string[]> = {
  dealership: [
    'address',
    'investmentCapacity',
    'experience',
    'existingBusiness',
    'shopAvailability',
    'propertyOwnership',
  ],
  distributorship: [
    'companyName',
    'address',
    'investmentCapacity',
    'experience',
    'shopAvailability',
    'godownAvailability',
    'retailerNetwork',
    'transportationAvailability',
  ],
  super_stockist: [
    'companyName',
    'address',
    'panNumber',
    'investmentCapacity',
    'experience',
    'godownAvailability',
    'godownArea',
    'storageCapacity',
    'transportationFacilities',
    'retailerNetwork',
  ],
  cf_agency: [
    'companyName',
    'contactPerson',
    'address',
    'panNumber',
    'gstNumber',
    'investmentCapacity',
    'experience',
    'companyRegistration',
    'warehouseOwnership',
    'warehouseArea',
    'storageCapacity',
    'loadingFacilities',
    'transportationFacilities',
  ],
};

export const ApplicationSubmitSchema = z
  .object({
    category: OpportunityCategorySchema,
    applicantName: z.string().trim().min(2).max(140),
    mobile: z
      .string()
      .regex(
        INDIAN_MOBILE_REGEX,
        'Mobile number must be a valid 10-digit Indian mobile number starting with 6–9.'
      ),
    email: z.string().trim().email().max(160),
    state: z.string().trim().min(2).max(100),
    district: z.string().trim().min(2).max(100),
    city: z.string().trim().min(2).max(100),
    pinCode: z.string().regex(/^[0-9]{6}$/, 'PIN code must be exactly 6 digits.'),
    preferredTerritory: z.string().trim().min(2).max(200),
    businessDetails: z.record(z.string(), z.string().max(500)).default({}),
    documents: z.array(UploadedDocSchema).max(15).default([]),
  })
  .superRefine((data, ctx) => {
    const details = data.businessDetails || {};
    const requiredKeys = CATEGORY_REQUIRED_BUSINESS_FIELDS[data.category] || [];
    for (const key of requiredKeys) {
      if (!String(details[key] || '').trim()) {
        ctx.addIssue({
          code: 'custom',
          path: ['businessDetails', key],
          message: `Required business field "${key}" is missing for ${data.category}.`,
        });
      }
    }
    const cleanPan = String(details.panNumber || '').trim().toUpperCase();
    if (cleanPan && !PAN_REGEX.test(cleanPan)) {
      ctx.addIssue({
        code: 'custom',
        path: ['businessDetails', 'panNumber'],
        message: 'PAN number must follow valid 10-character format (e.g. ABCDE1234F).',
      });
    }
    const cleanGst = String(details.gstNumber || '').trim().toUpperCase();
    if (cleanGst && !GSTIN_REGEX.test(cleanGst)) {
      ctx.addIssue({
        code: 'custom',
        path: ['businessDetails', 'gstNumber'],
        message: 'GSTIN must follow valid 15-character format (e.g. 27ABCDE1234F1Z5).',
      });
    }
  });

export const EnquirySubmitSchema = z.object({
  name: z.string().trim().min(2).max(120),
  mobile: z
    .string()
    .regex(
      INDIAN_MOBILE_REGEX,
      'Mobile number must be a valid 10-digit Indian mobile number starting with 6–9.'
    ),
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

function verifyBinaryBufferSignature(
  buf: Buffer,
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp'
): void {
  if (buf.length < 4 || buf.length > 5 * 1024 * 1024) {
    throw new Error('Uploaded file payload size is invalid (must be 4 bytes to 5 MB).');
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
}

function decodeAndVerifyDataUrl(
  dataUrl: string,
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp'
): Buffer {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (!match) {
    throw new Error('Invalid base64 data URL format for uploaded document.');
  }
  if (match[1].toLowerCase() !== mimeType) {
    throw new Error('Uploaded file data URL MIME type does not match declared MIME type.');
  }
  const buf = Buffer.from(match[2], 'base64');
  verifyBinaryBufferSignature(buf, mimeType);
  return buf;
}

function makePgId(prefix: string): string {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
}

const EPHEMERAL_UPLOAD_PROOF_SECRET = crypto.randomBytes(32).toString('hex');

function getUploadProofSecret(): string {
  const explicit = (process.env.OTP_CHALLENGE_SECRET || '').trim();
  if (explicit) return explicit;
  const serverKey = resolveServerSupabaseSecretKey();
  if (serverKey) {
    return crypto
      .createHmac('sha256', serverKey)
      .update('independence-fmcg-upload-proof-v1')
      .digest('hex');
  }
  return EPHEMERAL_UPLOAD_PROOF_SECRET;
}

function signPendingUploadProof(
  storagePath: string,
  mimeType: string,
  fileSize: number,
  ttlMs = 30 * 60 * 1000
): string {
  const exp = Date.now() + ttlMs;
  const sig = crypto
    .createHmac('sha256', getUploadProofSecret())
    .update(`${storagePath}|${mimeType}|${fileSize}|${exp}`)
    .digest('hex');
  return `${exp}.${sig}`;
}

function verifyPendingUploadProof(
  storagePath: string,
  mimeType: string,
  fileSize: number,
  proof: string | undefined
): boolean {
  if (!proof || !proof.includes('.')) return false;
  const [expStr, sig] = proof.split('.');
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  const expected = crypto
    .createHmac('sha256', getUploadProofSecret())
    .update(`${storagePath}|${mimeType}|${fileSize}|${exp}`)
    .digest('hex');
  const bufA = Buffer.from(sig || '');
  const bufB = Buffer.from(expected);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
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
    aboutIntro: resolveCorporateCopy(
      row.about_intro,
      DEFAULT_WEBSITE_SETTINGS.aboutIntro || ''
    ),
    vision: row.vision || '',
    mission: row.mission || '',
    objectives: row.objectives || '',
    qualityCommitment: row.quality_commitment || '',
    distributionStrategy: row.distribution_strategy || '',
    contactEmail: resolveConfiguredContactField(
      row.contact_email,
      DEFAULT_WEBSITE_SETTINGS.contactEmail || ''
    ),
    contactPhone: resolveConfiguredContactField(
      row.contact_phone,
      DEFAULT_WEBSITE_SETTINGS.contactPhone || ''
    ),
    whatsappNumber: resolveConfiguredContactField(
      row.whatsapp_number,
      DEFAULT_WEBSITE_SETTINGS.whatsappNumber || ''
    ),
    officeAddress: resolveConfiguredContactField(
      row.office_address,
      DEFAULT_WEBSITE_SETTINGS.officeAddress || ''
    ),
    faqs: Array.isArray(row.faqs) ? (row.faqs as unknown as WebsiteSettings['faqs']) : [],
    updatedAt: row.updated_at,
  };
}

function mapCategory(
  row: Database['public']['Tables']['product_categories']['Row']
): ProductCategory {
  const defCat = DEFAULT_PRODUCT_CATEGORIES.find((c) => c.id === row.id);
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: resolveCorporateCopy(row.description, defCat?.description || ''),
    imageUrl: resolveAuthenticProductImage(row.image_url || '', row.id),
    sortOrder: row.sort_order,
    active: row.active,
  };
}

function mapProduct(row: Database['public']['Tables']['products']['Row']): Product {
  const defProd = DEFAULT_SAMPLE_PRODUCTS.find((p) => p.id === row.id);
  return {
    id: row.id,
    name: row.name,
    categoryId: row.category_id,
    categoryName: row.category_name,
    description: resolveCorporateCopy(row.description, defProd?.description || ''),
    productInfo: resolveCorporateCopy(row.product_info, defProd?.productInfo || ''),
    packSizes:
      row.pack_sizes && !/to be updated/i.test(row.pack_sizes)
        ? row.pack_sizes
        : defProd?.packSizes || '',
    imageUrl: resolveAuthenticProductImage(row.image_url || '', row.category_id),
    status: row.status,
    featured: row.featured,
    isSample: row.is_sample,
  };
}

function mapInvestment(
  row: Database['public']['Tables']['investment_settings']['Row']
): InvestmentSetting {
  const def = DEFAULT_INVESTMENT_SETTINGS[row.opportunity_type];
  return {
    id: row.opportunity_type,
    opportunityType: row.opportunity_type,
    title: row.title,
    summary: row.summary,
    initialInvestment: resolveConfiguredInvestmentField(
      row.initial_investment,
      def?.initialInvestment || ''
    ),
    securityDeposit: resolveConfiguredInvestmentField(
      row.security_deposit,
      def?.securityDeposit || ''
    ),
    initialStock: resolveConfiguredInvestmentField(
      row.initial_stock,
      def?.initialStock || ''
    ),
    infrastructure: row.infrastructure || '',
    warehouse: row.warehouse || '',
    transportation: row.transportation || '',
    otherCharges: row.other_charges || '',
    termsLabel: row.terms_label,
    disclaimer: resolveCorporateCopy(row.disclaimer, def?.disclaimer || ''),
    eligibilityPoints: Array.isArray(row.eligibility_points)
      ? (row.eligibility_points as string[])
      : [],
    requiredDocuments: Array.isArray(row.required_documents)
      ? (row.required_documents as string[])
      : [],
  };
}


function mapApplication(
  row: Omit<Database['public']['Tables']['applications']['Row'], 'tracking_key'>
): ApplicationRecord {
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
    sb
      .from('website_settings')
      .select(
        'id, company_name, tagline, hero_heading, hero_subheading, hero_banner_url, about_intro, vision, mission, objectives, quality_commitment, distribution_strategy, contact_email, contact_phone, whatsapp_number, office_address, faqs, updated_at'
      )
      .eq('id', 'corporate')
      .maybeSingle(),
    sb
      .from('product_categories')
      .select('id, name, slug, description, image_url, sort_order, active, created_at, updated_at')
      .eq('active', true)
      .order('sort_order', { ascending: true }),
    sb
      .from('products')
      .select(
        'id, name, category_id, category_name, description, product_info, pack_sizes, image_url, status, featured, is_sample, created_at, updated_at'
      )
      .eq('status', 'published'),
    sb
      .from('investment_settings')
      .select(
        'opportunity_type, title, summary, initial_investment, security_deposit, initial_stock, infrastructure, warehouse, transportation, other_charges, terms_label, disclaimer, eligibility_points, required_documents, updated_at'
      ),
    sb
      .from('territories')
      .select('id, state, state_type, district, city, pin_code, status, available_categories, updated_at'),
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

export async function cleanupVerifiedPendingUploadsPg(
  items: Array<{ storagePath?: unknown; mimeType?: unknown; fileSize?: unknown; uploadProof?: unknown }>
): Promise<number> {
  if (!Array.isArray(items) || items.length === 0 || !getSupabaseConfigStatus().configured) {
    return 0;
  }
  const verifiedPaths: string[] = [];
  for (const item of items.slice(0, 15)) {
    const storagePath = typeof item.storagePath === 'string' ? item.storagePath.trim() : '';
    const mimeType = typeof item.mimeType === 'string' ? item.mimeType.trim() : '';
    const fileSize = Number(item.fileSize);
    const uploadProof = typeof item.uploadProof === 'string' ? item.uploadProof.trim() : '';
    if (
      /^pending\/up_[a-f0-9]{32}\/doc_[a-zA-Z0-9_]+\.(pdf|jpg|jpeg|png|webp)$/i.test(storagePath) &&
      Number.isInteger(fileSize) &&
      fileSize > 0 &&
      verifyPendingUploadProof(storagePath, mimeType, fileSize, uploadProof)
    ) {
      verifiedPaths.push(storagePath);
    }
  }
  if (verifiedPaths.length === 0) return 0;
  const sb = getSupabaseAdminClient();
  await sb.storage.from(PRIVATE_BUCKET).remove(verifiedPaths).catch(() => {});
  return verifiedPaths.length;
}

export async function submitPartnerApplicationPg(
  input: z.infer<typeof ApplicationSubmitSchema>
): Promise<{ applicationRefId: string; applicationId: string }> {
  const parsed = ApplicationSubmitSchema.parse(input);
  const sb = getSupabaseAdminClient();

  const cleanupRemainingPending = async (): Promise<void> => {
    await cleanupVerifiedPendingUploadsPg(parsed.documents);
  };

  // Verify HMAC upload proofs & data URLs before touching any database table
  for (const docItem of parsed.documents) {
    if (docItem.storagePath) {
      if (
        !verifyPendingUploadProof(
          docItem.storagePath,
          docItem.mimeType,
          docItem.fileSize,
          docItem.uploadProof
        )
      ) {
        await cleanupRemainingPending();
        throw new Error(
          `Private upload authorization for "${docItem.fileName}" is invalid or expired. Please re-attach the file.`
        );
      }
    } else if (docItem.dataUrl) {
      try {
        decodeAndVerifyDataUrl(docItem.dataUrl, docItem.mimeType);
      } catch (err) {
        await cleanupRemainingPending();
        throw err;
      }
    }
  }

  // Enforce configured territory availability if an explicit rule exists (empty territories table = all Open)
  const { data: territoryRows, error: terrCheckErr } = await sb
    .from('territories')
    .select('id, pin_code, status, available_categories')
    .ilike('state', parsed.state)
    .ilike('district', parsed.district);

  if (terrCheckErr) {
    await cleanupRemainingPending();
    throw new Error(`Territory availability check failed: ${terrCheckErr.message}`);
  }

  if (territoryRows && territoryRows.length > 0) {
    const matchedRule = territoryRows.find((t) => t.pin_code === parsed.pinCode) || null;
    if (matchedRule) {
      const availCats = Array.isArray(matchedRule.available_categories)
        ? (matchedRule.available_categories as string[])
        : [];
      const catRestricted = availCats.length > 0 && !availCats.includes(parsed.category);
      if (matchedRule.status === 'closed' || matchedRule.status === 'allocated' || catRestricted) {
        await cleanupRemainingPending();
        throw new Error(
          `TERRITORY_RESTRICTED: Applications are currently unavailable for ${parsed.district}, ${parsed.state} (PIN ${parsed.pinCode}) because this territory is marked as ${matchedRule.status.toUpperCase()} for ${parsed.category}.`
        );
      }
    }
  }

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

  if (dupErr) {
    await cleanupRemainingPending();
    throw new Error(`Duplicate check failed: ${dupErr.message}`);
  }
  if (existingDup) {
    await cleanupRemainingPending();
    throw new Error(
      `DUPLICATE_APPLICATION: An active ${parsed.category} application already exists for this mobile number and PIN code. Use the Track Application page with mobile verification to view status.`
    );
  }

  const normalizedBusinessDetails: Record<string, string> = {};
  for (const [k, v] of Object.entries(parsed.businessDetails || {})) {
    if (k === 'panNumber' || k === 'gstNumber') {
      normalizedBusinessDetails[k] = String(v || '').trim().toUpperCase();
    } else {
      normalizedBusinessDetails[k] = String(v || '').trim();
    }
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
    business_details: normalizedBusinessDetails as Json,
    status: 'Application Submitted',
    public_remarks: 'Application received and queued for initial screening.',
    internal_remarks: '',
    pending_documents: [],
    document_count: parsed.documents.length,
    tracking_key: trackingKey,
  });

  if (appErr) {
    await cleanupRemainingPending();
    throw new Error(`Failed to save application: ${appErr.message}`);
  }

  const finalizedBucketPaths: string[] = [];

  try {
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
      const docId = makePgId('doc');
      const rawExt = docItem.fileName.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || '';
      const extByMime: Record<string, string> = {
        'application/pdf': 'pdf',
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
      };
      const safeExt = ['pdf', 'jpg', 'jpeg', 'png', 'webp'].includes(rawExt)
        ? rawExt
        : extByMime[docItem.mimeType] || 'bin';
      const storagePath = `applications/${applicationId}/${docId}.${safeExt}`;

      let storedInBucket = false;
      let verifiedByteSize = docItem.fileSize;

      if (docItem.storagePath) {
        const { data: pendingBlob, error: dlErr } = await sb.storage
          .from(PRIVATE_BUCKET)
          .download(docItem.storagePath);
        if (dlErr || !pendingBlob) {
          throw new Error(`Uploaded file ${docItem.fileName} could not be verified in private storage.`);
        }
        const pendingBuf = Buffer.from(await pendingBlob.arrayBuffer());
        verifyBinaryBufferSignature(pendingBuf, docItem.mimeType);
        if (pendingBuf.length !== docItem.fileSize) {
          throw new Error(
            `Uploaded file "${docItem.fileName}" byte size does not match authorized upload metadata.`
          );
        }
        verifiedByteSize = pendingBuf.length;

        const { error: moveErr } = await sb.storage
          .from(PRIVATE_BUCKET)
          .upload(storagePath, pendingBuf, {
            contentType: docItem.mimeType,
            upsert: false,
          });
        if (moveErr) {
          throw new Error(`Failed to finalize private document ${docItem.fileName}: ${moveErr.message}`);
        }
        finalizedBucketPaths.push(storagePath);
        await sb.storage.from(PRIVATE_BUCKET).remove([docItem.storagePath]).catch(() => {});
        storedInBucket = true;
      } else if (docItem.dataUrl) {
        const fileBuf = decodeAndVerifyDataUrl(docItem.dataUrl, docItem.mimeType);
        if (fileBuf.length !== docItem.fileSize) {
          throw new Error(
            `Uploaded file "${docItem.fileName}" byte size does not match declared file size.`
          );
        }
        verifiedByteSize = fileBuf.length;
        try {
          const { error: uploadErr } = await sb.storage
            .from(PRIVATE_BUCKET)
            .upload(storagePath, fileBuf, {
              contentType: docItem.mimeType,
              upsert: false,
            });
          if (!uploadErr) {
            finalizedBucketPaths.push(storagePath);
            storedInBucket = true;
          }
        } catch {
          storedInBucket = false;
        }
      }

      const { error: docErr } = await sb.from('application_documents').insert({
        id: docId,
        application_id: applicationId,
        doc_type: docItem.docType,
        file_name: docItem.fileName,
        mime_type: docItem.mimeType,
        file_size: verifiedByteSize,
        storage_provider: storedInBucket ? 'supabase_storage' : 'postgres_private_vault',
        storage_path: storedInBucket ? storagePath : '',
        data_url: storedInBucket ? '' : docItem.dataUrl || '',
        verified: false,
      });

      if (docErr) {
        throw new Error(`Failed to store document ${docItem.fileName}: ${docErr.message}`);
      }
    }
  } catch (err) {
    if (finalizedBucketPaths.length > 0) {
      await sb.storage.from(PRIVATE_BUCKET).remove(finalizedBucketPaths).catch(() => {});
    }
    await cleanupRemainingPending();
    await sb.from('applications').delete().eq('id', applicationId);
    throw err;
  }

  // Record non-PII submission audit log for administrative accountability
  await createAuditLogPg(
    'public_applicant_portal',
    'PUBLIC_APPLICATION_SUBMITTED',
    'applications',
    applicationId,
    `Submitted ${parsed.category} application ${applicationRefId} for ${parsed.district}, ${parsed.state} (${parsed.pinCode}) with ${parsed.documents.length} private document(s).`
  ).catch(() => {});

  return { applicationRefId, applicationId };
}

const SignedUploadRequestSchema = z.object({
  draftId: z.string().regex(/^[a-zA-Z0-9_-]{8,64}$/).optional(),
  fileName: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .refine((v) => !/[\\/\0]/.test(v), 'File name cannot contain path separators.'),
  mimeType: z.enum(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']),
  fileSize: z.number().int().positive().max(5 * 1024 * 1024),
});

export async function createSignedDocumentUploadPg(
  input: z.infer<typeof SignedUploadRequestSchema>
): Promise<{ storagePath: string; token: string; signedUrl: string; uploadProof: string }> {
  const parsed = SignedUploadRequestSchema.parse(input);
  const sb = getSupabaseAdminClient();
  const extByMime: Record<string, string> = {
    'application/pdf': 'pdf',
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };
  const safeExt = extByMime[parsed.mimeType] || 'bin';
  const docId = makePgId('doc');
  const randomFolder = `up_${crypto.randomBytes(16).toString('hex')}`;
  const storagePath = `pending/${randomFolder}/${docId}.${safeExt}`;

  const { data, error } = await sb.storage
    .from(PRIVATE_BUCKET)
    .createSignedUploadUrl(storagePath);

  if (error || !data) {
    throw new Error(error?.message || 'Unable to generate private upload authorization.');
  }

  const uploadProof = signPendingUploadProof(
    data.path,
    parsed.mimeType,
    parsed.fileSize
  );

  return {
    storagePath: data.path,
    token: data.token,
    signedUrl: data.signedUrl,
    uploadProof,
  };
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

const DELEGATABLE_PERMISSION_KEYS: AdminPermission[] = DELEGATABLE_ADMIN_PERMISSIONS.map(
  (p) => p.key
);
const DELEGATABLE_PERMISSION_SET = new Set<string>(DELEGATABLE_PERMISSION_KEYS);

export function normalizeAdminPermissions(
  raw: unknown,
  role: AdminUserRecord['role']
): AdminPermission[] {
  if (role === 'super_admin') {
    return [...DELEGATABLE_PERMISSION_KEYS];
  }
  if (!Array.isArray(raw)) return [];
  const unique = new Set<AdminPermission>();
  for (const item of raw) {
    if (typeof item === 'string' && DELEGATABLE_PERMISSION_SET.has(item)) {
      unique.add(item as AdminPermission);
    }
  }
  return Array.from(unique);
}

export async function resolveActiveAdminRolePg(
  email: string,
  authUserId?: string
): Promise<{
  active: boolean;
  role?: AdminUserRecord['role'];
  permissions?: AdminPermission[];
  displayName?: string;
  adminId?: string;
}> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanUid = (authUserId || '').trim();
  if (!cleanEmail || !cleanUid || !getSupabaseConfigStatus().configured) {
    return { active: false };
  }
  try {
    const sb = getSupabaseAdminClient();
    const { data, error } = await sb
      .from('admins')
      .select('id, active, role, display_name, email, auth_user_id, permissions')
      .eq('auth_user_id', cleanUid)
      .maybeSingle();

    if (error || !data || data.active !== true) {
      return { active: false };
    }

    // Strict non-null UUID and verified email matching (zero email-only fallback)
    if (!data.auth_user_id || data.auth_user_id !== cleanUid) {
      return { active: false };
    }
    if (data.email.trim().toLowerCase() !== cleanEmail) {
      return { active: false };
    }

    // Prevent secondary super_admin privilege or bootstrap identity mismatch
    if (data.role === 'super_admin' && data.id !== 'admin_bootstrap_super') {
      return { active: false };
    }
    if (
      data.id === 'admin_bootstrap_super' &&
      (data.role !== 'super_admin' || data.email.trim().toLowerCase() !== 'luckymain143@gmail.com')
    ) {
      return { active: false };
    }

    const permissions = normalizeAdminPermissions(data.permissions, data.role);

    return {
      active: true,
      role: data.role,
      permissions,
      displayName: data.display_name,
      adminId: data.id,
    };
  } catch {
    return { active: false };
  }
}

export async function isEmailActiveAdminPg(email: string, authUserId?: string): Promise<boolean> {
  const res = await resolveActiveAdminRolePg(email, authUserId);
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

function redactApplicationPii(app: ApplicationRecord): ApplicationRecord {
  return {
    ...app,
    applicantName: 'Restricted (Super Admin Only)',
    mobile: 'Restricted',
    email: 'Restricted',
    businessDetails: {},
    internalRemarks: '',
  };
}

export async function getAdminOverviewPg(
  callerRole: AdminUserRecord['role'],
  callerPermissions: AdminPermission[] = [],
  callerAdminId = ''
): Promise<{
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
  const isSuper = callerRole === 'super_admin' && callerAdminId === 'admin_bootstrap_super';
  const permSet = new Set<AdminPermission>(callerPermissions);

  const canSeeApplications = isSuper || permSet.has('view_applications');
  const canSeeCatalogAdmin = isSuper;
  const canSeeTerritories = isSuper || permSet.has('view_territories');
  const canSeeEnquiries = isSuper || permSet.has('view_enquiries');
  const canSeeNotifications = isSuper || permSet.has('view_notifications');
  const canSeeAdminsAndAudit = isSuper;

  const fetchApplications = async (): Promise<ApplicationRecord[]> => {
    if (!canSeeApplications) return [];
    if (isSuper) {
      const { data, error } = await sb
        .from('applications')
        .select(
          'id, application_ref_id, category, applicant_name, mobile, email, state, district, city, pin_code, preferred_territory, business_details, status, internal_remarks, public_remarks, pending_documents, document_count, submitted_at, updated_at'
        )
        .order('submitted_at', { ascending: false })
        .limit(1000);
      if (error) throw new Error(error.message);
      return (data || []).map(mapApplication);
    }
    const { data, error } = await sb
      .from('applications')
      .select(
        'id, application_ref_id, category, state, district, city, pin_code, preferred_territory, status, public_remarks, pending_documents, document_count, submitted_at, updated_at'
      )
      .order('submitted_at', { ascending: false })
      .limit(1000);
    if (error) throw new Error(error.message);
    return (data || []).map((row) => ({
      id: row.id,
      applicationRefId: row.application_ref_id,
      category: row.category,
      applicantName: 'Restricted (Super Admin Only)',
      mobile: 'Restricted',
      email: 'Restricted',
      state: row.state,
      district: row.district,
      city: row.city,
      pinCode: row.pin_code,
      preferredTerritory: row.preferred_territory,
      businessDetails: {},
      status: row.status,
      internalRemarks: '',
      publicRemarks: row.public_remarks || '',
      pendingDocuments: Array.isArray(row.pending_documents)
        ? (row.pending_documents as string[])
        : [],
      documentCount: row.document_count,
      submittedAt: row.submitted_at,
      updatedAt: row.updated_at,
    }));
  };

  const fetchTerritories = async (): Promise<Territory[]> => {
    if (!canSeeTerritories) return [];
    if (isSuper) {
      const { data, error } = await sb
        .from('territories')
        .select(
          'id, state, state_type, district, city, pin_code, status, available_categories, allocated_partner, updated_at'
        )
        .order('state', { ascending: true })
        .limit(1000);
      if (error) throw new Error(error.message);
      return (data || []).map((t) => ({
        id: t.id,
        state: t.state,
        stateType: t.state_type,
        district: t.district,
        city: t.city,
        pinCode: t.pin_code,
        status: t.status,
        availableCategories: Array.isArray(t.available_categories)
          ? (t.available_categories as OpportunityCategory[])
          : [],
        allocatedPartner: t.allocated_partner || '',
      }));
    }
    const { data, error } = await sb
      .from('territories')
      .select(
        'id, state, state_type, district, city, pin_code, status, available_categories, updated_at'
      )
      .order('state', { ascending: true })
      .limit(1000);
    if (error) throw new Error(error.message);
    return (data || []).map((t) => ({
      id: t.id,
      state: t.state,
      stateType: t.state_type,
      district: t.district,
      city: t.city,
      pinCode: t.pin_code,
      status: t.status,
      availableCategories: Array.isArray(t.available_categories)
        ? (t.available_categories as OpportunityCategory[])
        : [],
      allocatedPartner: '',
    }));
  };

  const fetchEnquiries = async (): Promise<EnquiryRecord[]> => {
    if (!canSeeEnquiries) return [];
    if (isSuper) {
      const { data, error } = await sb
        .from('enquiries')
        .select('id, name, mobile, email, enquiry_type, state, message, status, created_at')
        .order('created_at', { ascending: false })
        .limit(1000);
      if (error) throw new Error(error.message);
      return (data || []).map((e) => ({
        id: e.id,
        name: e.name,
        mobile: e.mobile,
        email: e.email,
        enquiryType: e.enquiry_type,
        state: e.state || '',
        message: e.message,
        status: e.status,
        createdAt: e.created_at,
      }));
    }
    const { data, error } = await sb
      .from('enquiries')
      .select('id, enquiry_type, state, message, status, created_at')
      .order('created_at', { ascending: false })
      .limit(1000);
    if (error) throw new Error(error.message);
    return (data || []).map((e) => ({
      id: e.id,
      name: 'Restricted (Super Admin Only)',
      mobile: 'Restricted',
      email: 'Restricted',
      enquiryType: e.enquiry_type,
      state: e.state || '',
      message: e.message,
      status: e.status,
      createdAt: e.created_at,
    }));
  };

  const fetchNotifications = async (): Promise<NotificationLogRecord[]> => {
    if (!canSeeNotifications) return [];
    if (isSuper) {
      const { data, error } = await sb
        .from('notifications')
        .select('id, channel, recipient_masked, event_type, application_ref_id, status, detail, created_at')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw new Error(error.message);
      return (data || []).map((n) => ({
        id: n.id,
        channel: n.channel,
        recipientMasked: n.recipient_masked,
        eventType: n.event_type,
        applicationRefId: n.application_ref_id || '',
        status: n.status,
        detail: n.detail || '',
        createdAt: n.created_at,
      }));
    }
    const { data, error } = await sb
      .from('notifications')
      .select('id, channel, recipient_masked, event_type, application_ref_id, status, created_at')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return (data || []).map((n) => ({
      id: n.id,
      channel: n.channel,
      recipientMasked: n.recipient_masked,
      eventType: n.event_type,
      applicationRefId: n.application_ref_id || '',
      status: n.status,
      detail: '',
      createdAt: n.created_at,
    }));
  };

  const [applications, prodRes, catRes, territories, enquiries, admRes, notifications, audRes] =
    await Promise.all([
      fetchApplications(),
      canSeeCatalogAdmin
        ? sb.from('products').select('*').order('created_at', { ascending: false }).limit(1000)
        : Promise.resolve({ data: [], error: null }),
      canSeeCatalogAdmin
        ? sb
            .from('product_categories')
            .select('*')
            .order('sort_order', { ascending: true })
            .limit(200)
        : Promise.resolve({ data: [], error: null }),
      fetchTerritories(),
      fetchEnquiries(),
      canSeeAdminsAndAudit
        ? sb
            .from('admins')
            .select('id, auth_user_id, email, display_name, role, active, permissions, created_at')
            .order('created_at', { ascending: true })
            .limit(200)
        : Promise.resolve({ data: [], error: null }),
      fetchNotifications(),
      canSeeAdminsAndAudit
        ? sb.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(100)
        : Promise.resolve({ data: [], error: null }),
    ]);

  const adminErr = prodRes.error || catRes.error || admRes.error || audRes.error;
  if (adminErr) throw new Error(adminErr.message);

  return {
    applications,
    products: (prodRes.data || []).map(mapProduct),
    categories: (catRes.data || []).map(mapCategory),
    territories,
    enquiries,
    admins: (admRes.data || []).map((a) => ({
      id: a.id,
      uid: a.auth_user_id || a.id,
      authUserId: a.auth_user_id,
      email: a.email,
      displayName: a.display_name,
      role: a.role,
      active: a.active,
      permissions: normalizeAdminPermissions(a.permissions, a.role),
    })),
    notifications,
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
  applicationId: string,
  isSuperAdmin = false
): Promise<ApplicationDocumentRecord[]> {
  const cleanAppId = assertValidEntityId(applicationId, 'application');
  const sb = getSupabaseAdminClient();
  if (isSuperAdmin) {
    const { data, error } = await sb
      .from('application_documents')
      .select(
        'id, application_id, doc_type, file_name, mime_type, file_size, storage_provider, verified, uploaded_at'
      )
      .eq('application_id', cleanAppId);

    if (error) throw new Error(error.message);
    return (data || []).map((d) => ({
      id: d.id,
      applicationId: d.application_id,
      docType: d.doc_type,
      fileName: d.file_name,
      mimeType: d.mime_type,
      fileSize: d.file_size,
      storageProvider: d.storage_provider,
      verified: d.verified,
      uploadedAt: d.uploaded_at,
    }));
  }

  const { data, error } = await sb
    .from('application_documents')
    .select('id, application_id, doc_type, file_name, mime_type, file_size, verified, uploaded_at')
    .eq('application_id', cleanAppId);

  if (error) throw new Error(error.message);
  return (data || []).map((d) => ({
    id: d.id,
    applicationId: d.application_id,
    docType: d.doc_type,
    fileName: d.file_name,
    mimeType: d.mime_type,
    fileSize: d.file_size,
    verified: d.verified,
    uploadedAt: d.uploaded_at,
  }));
}

export async function downloadPrivateDocumentBytesPg(docId: string): Promise<{
  buffer: Buffer;
  mimeType: string;
  fileName: string;
}> {
  const cleanDocId = assertValidEntityId(docId, 'document');
  const sb = getSupabaseAdminClient();
  const { data, error } = await sb
    .from('application_documents')
    .select('*')
    .eq('id', cleanDocId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error('DOCUMENT_NOT_FOUND: Private document record not found.');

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
  const cleanAppId = assertValidEntityId(applicationId, 'application');
  const cleanDocId = assertValidEntityId(docId, 'document');
  const sb = getSupabaseAdminClient();
  const { data: updatedDoc, error } = await sb
    .from('application_documents')
    .update({ verified })
    .eq('id', cleanDocId)
    .eq('application_id', cleanAppId)
    .select('id')
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!updatedDoc) {
    throw new Error('DOCUMENT_NOT_FOUND: Target document does not belong to this application.');
  }
  await createAuditLogPg(
    actorEmail,
    verified ? 'VERIFY_DOCUMENT' : 'UNVERIFY_DOCUMENT',
    'application_document',
    cleanDocId,
    `${verified ? 'Verified' : 'Marked unverified'} document ${cleanDocId} on application ${cleanAppId}`
  );
}

const AdminUploadDocSchema = z.object({
  docType: z.string().trim().min(2).max(100),
  fileName: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .refine((v) => !/[\\/\0]/.test(v), 'File name cannot contain path separators.'),
  mimeType: z.enum(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']),
  fileSize: z.number().int().positive().max(5 * 1024 * 1024),
  dataUrl: z.string().min(20).max(7_500_000),
});

export async function uploadAdminApplicationDocumentPg(params: {
  applicationId: string;
  docType: string;
  fileName: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp';
  fileSize: number;
  dataUrl: string;
  actorEmail: string;
  isSuperAdmin?: boolean;
}): Promise<ApplicationDocumentRecord> {
  const cleanAppId = assertValidEntityId(params.applicationId, 'application');
  const parsed = AdminUploadDocSchema.parse(params);
  const sb = getSupabaseAdminClient();

  const { data: appRow, error: appErr } = await sb
    .from('applications')
    .select('id, document_count')
    .eq('id', cleanAppId)
    .maybeSingle();

  if (appErr) throw new Error(appErr.message);
  if (!appRow) throw new Error('Target application record not found.');
  if ((appRow.document_count || 0) >= 15) {
    throw new Error('Maximum 15 documents per application reached.');
  }

  const fileBuf = decodeAndVerifyDataUrl(parsed.dataUrl, parsed.mimeType);
  if (fileBuf.length !== parsed.fileSize) {
    throw new Error('Uploaded document byte size does not match declared file size.');
  }
  const docId = makePgId('doc');
  const extByMime: Record<string, string> = {
    'application/pdf': 'pdf',
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };
  const safeExt = extByMime[parsed.mimeType] || 'bin';
  const storagePath = `applications/${cleanAppId}/${docId}.${safeExt}`;

  const { error: uploadErr } = await sb.storage
    .from(PRIVATE_BUCKET)
    .upload(storagePath, fileBuf, {
      contentType: parsed.mimeType,
      upsert: false,
    });

  if (uploadErr) {
    throw new Error(`Private bucket upload failed: ${uploadErr.message}`);
  }

  const initialVerified = Boolean(params.isSuperAdmin);
  const { data: inserted, error: docErr } = await sb
    .from('application_documents')
    .insert({
      id: docId,
      application_id: cleanAppId,
      doc_type: parsed.docType,
      file_name: parsed.fileName,
      mime_type: parsed.mimeType,
      file_size: fileBuf.length,
      storage_provider: 'supabase_storage',
      storage_path: storagePath,
      data_url: '',
      verified: initialVerified,
    })
    .select(
      'id, application_id, doc_type, file_name, mime_type, file_size, storage_provider, verified, uploaded_at'
    )
    .single();

  if (docErr || !inserted) {
    await sb.storage.from(PRIVATE_BUCKET).remove([storagePath]).catch(() => {});
    throw new Error(docErr?.message || 'Unable to record uploaded document metadata.');
  }

  await sb
    .from('applications')
    .update({ document_count: (appRow.document_count || 0) + 1 })
    .eq('id', cleanAppId);

  await createAuditLogPg(
    params.actorEmail,
    'UPLOAD_APPLICATION_DOCUMENT',
    'application_document',
    docId,
    `Uploaded admin document (${parsed.docType}, verified=${initialVerified}) to ${cleanAppId}`
  );

  if (!params.isSuperAdmin) {
    return {
      id: inserted.id,
      applicationId: inserted.application_id,
      docType: inserted.doc_type,
      fileName: inserted.file_name,
      mimeType: inserted.mime_type,
      fileSize: inserted.file_size,
      verified: inserted.verified,
      uploadedAt: inserted.uploaded_at,
    };
  }

  return {
    id: inserted.id,
    applicationId: inserted.application_id,
    docType: inserted.doc_type,
    fileName: inserted.file_name,
    mimeType: inserted.mime_type,
    fileSize: inserted.file_size,
    storageProvider: inserted.storage_provider,
    verified: inserted.verified,
    uploadedAt: inserted.uploaded_at,
  };
}

export async function updateApplicationWorkflowPg(params: {
  applicationId: string;
  newStatus: ApplicationStatus;
  publicRemarks: string;
  internalRemarks: string;
  pendingDocuments: string[];
  actorEmail: string;
  isSuperAdmin?: boolean;
}): Promise<{
  application: ApplicationRecord;
  notificationContext: {
    applicationRefId: string;
    email: string;
    mobile: string;
    applicantName: string;
    category: OpportunityCategory;
    publicRemarks: string;
  };
}> {
  const cleanAppId = assertValidEntityId(params.applicationId, 'application');
  const sb = getSupabaseAdminClient();
  const isSuper = Boolean(params.isSuperAdmin);
  const { data: appRow, error: fetchErr } = await sb
    .from('applications')
    .select('*')
    .eq('id', cleanAppId)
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

  const updatePayload: Database['public']['Tables']['applications']['Update'] = {
    status: params.newStatus,
    public_remarks: params.publicRemarks.trim(),
    pending_documents: params.pendingDocuments as unknown as Json,
  };
  if (isSuper) {
    updatePayload.internal_remarks = params.internalRemarks.trim();
  }

  const { data: updatedApp, error: updErr } = await sb
    .from('applications')
    .update(updatePayload)
    .eq('id', cleanAppId)
    .select(
      'id, application_ref_id, category, applicant_name, mobile, email, state, district, city, pin_code, preferred_territory, business_details, status, internal_remarks, public_remarks, pending_documents, document_count, submitted_at, updated_at'
    )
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
    application_id: cleanAppId,
    status: params.newStatus,
    remark:
      params.publicRemarks.trim() ||
      (isSuper ? params.internalRemarks.trim() : '') ||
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
    cleanAppId,
    `${appRow.application_ref_id} moved to ${params.newStatus}`
  );

  const fullMapped = mapApplication(updatedApp);
  return {
    application: isSuper ? fullMapped : redactApplicationPii(fullMapped),
    notificationContext: {
      applicationRefId: updatedApp.application_ref_id,
      email: updatedApp.email,
      mobile: updatedApp.mobile,
      applicantName: updatedApp.applicant_name,
      category: updatedApp.category,
      publicRemarks: updatedApp.public_remarks || '',
    },
  };
}

function isSafeProductImageUrl(raw: string): boolean {
  const val = raw.trim();
  if (!val) return true;
  if (/[\s\0]/.test(val)) return false;
  if (val.startsWith('/') && !val.startsWith('//')) {
    return /^\/[a-zA-Z0-9_./-]+$/.test(val);
  }
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const ProductUpsertSchema = z.object({
  id: z.string().max(120).optional().default(''),
  name: z.string().trim().min(2).max(160),
  categoryId: z.string().trim().min(2).max(80),
  categoryName: z.string().trim().min(2).max(100),
  description: z.string().trim().min(2).max(1200),
  productInfo: z.string().max(1000).optional().default(''),
  packSizes: z.string().max(200).optional().default(''),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      isSafeProductImageUrl,
      'Product image URL must be empty, a safe relative asset path (/assets/...), or a valid https:// URL.'
    )
    .optional()
    .default(''),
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
  const cleanId = assertValidEntityId(id, 'enquiry');
  const validStatus = EnquiryStatusSchema.parse(status);
  const sb = getSupabaseAdminClient();
  const { data: updatedEnq, error } = await sb
    .from('enquiries')
    .update({ status: validStatus })
    .eq('id', cleanId)
    .select('id')
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!updatedEnq) {
    throw new Error('ENQUIRY_NOT_FOUND: Target enquiry record was not found.');
  }
  await createAuditLogPg(
    actorEmail,
    'UPDATE_ENQUIRY_STATUS',
    'enquiries',
    cleanId,
    `Marked enquiry ${cleanId} as ${validStatus}`
  );
}

const AdminPermissionSchema = z.enum([
  'view_applications',
  'update_application_workflow',
  'view_documents',
  'upload_documents',
  'view_enquiries',
  'update_enquiries',
  'view_territories',
  'view_notifications',
]);

const AdminUpsertSchema = z.object({
  id: z.string().max(128).optional().default(''),
  uid: z.string().max(128).optional().default(''),
  authUserId: z.string().uuid().optional().nullable(),
  email: z.string().trim().email().max(160),
  displayName: z.string().trim().min(2).max(120),
  role: z.enum(['super_admin', 'operations_admin', 'territory_manager', 'reviewer']),
  active: z.boolean(),
  permissions: z.array(AdminPermissionSchema).optional().default([]),
  inviteViaEmail: z.boolean().optional().default(false),
});

export async function upsertAdminUserPg(
  admin: AdminUserRecord,
  actorEmail: string,
  redirectTo?: string
): Promise<{ invited?: boolean; authUserId?: string | null }> {
  const parsed = AdminUpsertSchema.parse(admin);
  const cleanEmail = parsed.email.toLowerCase();
  if (cleanEmail === 'luckymain143@gmail.com') {
    throw new Error('Cannot overwrite or deactivate the primary bootstrapped super-admin.');
  }
  if (parsed.role === 'super_admin') {
    throw new Error(
      'Super Admin must remain the sole highest-authority administrator. Assign Operations Admin, Territory Manager, or Reviewer with explicit restricted permissions.'
    );
  }

  const sb = getSupabaseAdminClient();
  const { data: existingAdmin } = await sb
    .from('admins')
    .select('id, auth_user_id')
    .eq('email', cleanEmail)
    .maybeSingle();

  if (existingAdmin?.id === 'admin_bootstrap_super') {
    throw new Error('Cannot overwrite or deactivate the primary bootstrapped super-admin.');
  }

  let resolvedAuthUuid: string | null = existingAdmin?.auth_user_id || null;
  let invited = false;

  if (existingAdmin && !resolvedAuthUuid) {
    throw new Error(
      'Existing administrator record is missing a bound auth_user_id UUID. Email-based fallback linking is disabled.'
    );
  }

  if (!existingAdmin) {
    const requestedUid =
      parsed.authUserId ||
      (parsed.uid &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(parsed.uid.trim())
        ? parsed.uid.trim()
        : null);

    if (requestedUid) {
      const { data: userData, error: userErr } = await sb.auth.admin.getUserById(requestedUid);
      const authUser = userData?.user;
      const bannedUntil = (authUser as { banned_until?: string | null } | undefined)?.banned_until;
      const isBanned = Boolean(bannedUntil && new Date(bannedUntil).getTime() > Date.now());
      if (
        userErr ||
        !authUser ||
        !authUser.email ||
        authUser.email.trim().toLowerCase() !== cleanEmail ||
        !authUser.email_confirmed_at ||
        isBanned
      ) {
        throw new Error(
          'Provided auth_user_id UUID does not match an active, email-confirmed Supabase Auth account for this email.'
        );
      }
      resolvedAuthUuid = authUser.id;
    } else if (parsed.inviteViaEmail && parsed.active) {
      const { data: inviteData, error: inviteErr } = await sb.auth.admin.inviteUserByEmail(
        cleanEmail,
        redirectTo ? { redirectTo } : undefined
      );
      const invitedUuid = inviteData?.user?.id?.trim() || '';
      if (inviteErr || !invitedUuid) {
        throw new Error(
          inviteErr?.message ||
            'Supabase Auth invitation did not return a user UUID. Cannot create an unbound administrator record.'
        );
      }
      resolvedAuthUuid = invitedUuid;
      invited = true;
    } else {
      throw new Error(
        'Cannot create an unbound administrator without a verified Supabase Auth UUID. Enable email invitation or provide a confirmed authUserId.'
      );
    }
  }

  const candidateId = (
    existingAdmin?.id ||
    parsed.id ||
    makePgId('adm')
  ).replace(/[^a-zA-Z0-9_-]/g, '');
  if (!candidateId || candidateId === 'admin_bootstrap_super') {
    throw new Error('Invalid administrator record identifier.');
  }

  const sanitizedPermissions = normalizeAdminPermissions(parsed.permissions, parsed.role);

  const { error } = await sb.from('admins').upsert(
    {
      id: candidateId,
      auth_user_id: resolvedAuthUuid,
      email: cleanEmail,
      display_name: parsed.displayName,
      role: parsed.role,
      active: parsed.active,
      permissions: sanitizedPermissions as unknown as Json,
    },
    { onConflict: 'email' }
  );
  if (error) throw new Error(error.message);

  await createAuditLogPg(
    actorEmail,
    'UPSERT_ADMIN_USER',
    'admins',
    candidateId,
    `Configured admin ${cleanEmail} (${parsed.role}, ${parsed.active ? 'active' : 'inactive'}, permissions: [${sanitizedPermissions.join(', ')}]${
      invited ? ', Supabase invite sent' : ''
    })`
  );

  return { invited, authUserId: resolvedAuthUuid };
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
