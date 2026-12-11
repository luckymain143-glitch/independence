import { getSupabaseBrowserClient, hydrateSupabasePublicConfig } from '../lib/supabase';
import {
  DEFAULT_INVESTMENT_SETTINGS,
  DEFAULT_PRODUCT_CATEGORIES,
  DEFAULT_SAMPLE_PRODUCTS,
  DEFAULT_WEBSITE_SETTINGS,
  resolveAuthenticProductImage,
  resolveConfiguredContactField,
  resolveConfiguredInvestmentField,
  resolveCorporateCopy,
} from '../data/seedData';
import type {
  AdminPermission,
  AdminUserRecord,
  ApplicationDocumentRecord,
  ApplicationRecord,
  ApplicationStatus,
  AuditLogRecord,
  EnquiryRecord,
  IntegrationStatusResponse,
  InvestmentSetting,
  NotificationLogRecord,
  OpportunityCategory,
  Product,
  ProductCategory,
  Territory,
  TrackingRecord,
  UploadedDocumentInput,
  WebsiteSettings,
} from '../types';

export async function validateFileMagicBytes(file: File): Promise<{ valid: boolean; reason?: string }> {
  try {
    const slice = await file.slice(0, 12).arrayBuffer();
    const bytes = new Uint8Array(slice);
    if (bytes.length < 4) {
      return { valid: false, reason: 'File is empty or corrupted.' };
    }
    if (file.type === 'application/pdf') {
      const isPdf =
        bytes[0] === 0x25 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x44 &&
        bytes[3] === 0x46 &&
        bytes[4] === 0x2d;
      return isPdf
        ? { valid: true }
        : { valid: false, reason: 'File signature does not match a valid PDF (%PDF-).' };
    }
    if (file.type === 'image/jpeg') {
      const isJpg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      return isJpg
        ? { valid: true }
        : { valid: false, reason: 'File signature does not match a valid JPEG image.' };
    }
    if (file.type === 'image/png') {
      const isPng =
        bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
      return isPng
        ? { valid: true }
        : { valid: false, reason: 'File signature does not match a valid PNG image.' };
    }
    if (file.type === 'image/webp') {
      const isWebp =
        bytes.length >= 12 &&
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50;
      return isWebp
        ? { valid: true }
        : { valid: false, reason: 'File signature does not match a valid WEBP image.' };
    }
    return { valid: false, reason: 'Unsupported MIME type.' };
  } catch {
    return { valid: false, reason: 'Unable to read binary file header.' };
  }
}

export interface SupabaseHealthStatus {
  configured: boolean;
  connected: boolean;
  schemaReady: boolean;
  rlsVerifiedNote: string;
  storageBucketReady: boolean;
  projectUrl: string;
  status: 'READY' | 'NOT CONFIGURED' | 'SCHEMA_NOT_APPLIED' | 'CONNECTION_ERROR';
  error?: string;
}

export interface PublicBootstrapPayload {
  source: 'supabase' | 'supabase_publishable' | 'defaults';
  settings: WebsiteSettings;
  categories: ProductCategory[];
  products: Product[];
  investments: Record<OpportunityCategory, InvestmentSetting>;
  territories: Territory[];
}

export interface AdminOverviewPayload {
  applications: ApplicationRecord[];
  products: Product[];
  categories: ProductCategory[];
  territories: Territory[];
  enquiries: EnquiryRecord[];
  admins: AdminUserRecord[];
  notifications: NotificationLogRecord[];
  auditLogs: AuditLogRecord[];
}

export interface AdminVerificationResult {
  authorized: boolean;
  isSuperAdmin?: boolean;
  email?: string;
  role?: AdminUserRecord['role'];
  permissions?: AdminPermission[];
  displayName?: string;
  authUserId?: string;
  reason?: string;
}

async function getAdminAuthHeaders(extraHeaders?: Record<string, string>): Promise<Record<string, string>> {
  let sb = getSupabaseBrowserClient();
  if (!sb) {
    await hydrateSupabasePublicConfig();
    sb = getSupabaseBrowserClient();
  }
  if (!sb) {
    throw new Error(
      'Supabase browser authentication is not configured (missing VITE_SUPABASE_PUBLISHABLE_KEY).'
    );
  }
  const { data, error } = await sb.auth.getSession();
  const accessToken = data?.session?.access_token;
  if (error || !accessToken) {
    throw new Error('Administrator authentication session is required.');
  }
  return {
    Authorization: `Bearer ${accessToken}`,
    ...extraHeaders,
  };
}

export async function signInAdminWithPassword(
  email: string,
  password: string
): Promise<AdminVerificationResult> {
  let sb = getSupabaseBrowserClient();
  if (!sb) {
    await hydrateSupabasePublicConfig();
    sb = getSupabaseBrowserClient();
  }
  if (!sb) {
    throw new Error(
      'Supabase Auth client is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.'
    );
  }
  const { data, error } = await sb.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error || !data.session) {
    throw new Error(error?.message || 'Invalid administrator email or password.');
  }
  const verification = await verifyAdminAccessDetailedDb();
  if (!verification.authorized) {
    await sb.auth.signOut().catch(() => {});
    throw new Error(
      verification.reason || 'Account is not authorized as an active administrator.'
    );
  }
  return verification;
}

export async function requestAdminPasswordReset(email: string): Promise<void> {
  let sb = getSupabaseBrowserClient();
  if (!sb) {
    await hydrateSupabasePublicConfig();
    sb = getSupabaseBrowserClient();
  }
  if (!sb) {
    throw new Error(
      'Supabase Auth client is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.'
    );
  }
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) {
    throw new Error('Please enter your administrator email address.');
  }
  const { error } = await sb.auth.resetPasswordForEmail(cleanEmail, {
    redirectTo: `${window.location.origin}/admin`,
  });
  if (error) {
    throw new Error(error.message);
  }
}

export async function updateAdminPassword(newPassword: string): Promise<void> {
  const sb = getSupabaseBrowserClient();
  if (!sb) {
    throw new Error('Supabase Auth client is not configured.');
  }
  if (newPassword.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }
  const { error } = await sb.auth.updateUser({ password: newPassword });
  if (error) {
    throw new Error(error.message);
  }
}

export async function signOutAdmin(): Promise<void> {
  const sb = getSupabaseBrowserClient();
  if (sb) {
    await sb.auth.signOut();
  }
}

async function parseApiJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  let parsed: Record<string, unknown>;
  try {
    parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    throw new Error(`Unexpected server response (HTTP ${res.status}).`);
  }
  if (!res.ok) {
    throw new Error(
      typeof parsed.error === 'string'
        ? parsed.error
        : `Database request failed with status ${res.status}.`
    );
  }
  return parsed as T;
}

// =============================================================================
// Health & Public Storefront Reads (Strictly Supabase — Zero Firestore Storage)
// =============================================================================

export async function fetchSupabaseHealth(): Promise<SupabaseHealthStatus> {
  const res = await fetch('/api/db/health', { cache: 'no-store' });
  const text = await res.text();
  let parsed: Record<string, unknown>;
  try {
    parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    throw new Error(`Unexpected health check response (HTTP ${res.status}).`);
  }
  if (typeof parsed.status === 'string') {
    return parsed as unknown as SupabaseHealthStatus;
  }
  if (!res.ok) {
    throw new Error(
      typeof parsed.error === 'string'
        ? parsed.error
        : `Database health check failed with status ${res.status}.`
    );
  }
  return parsed as unknown as SupabaseHealthStatus;
}

export async function fetchIntegrationStatus(): Promise<IntegrationStatusResponse> {
  try {
    const res = await fetch('/api/integrations/status', { cache: 'no-store' });
    if (res.ok) {
      return (await res.json()) as IntegrationStatusResponse;
    }
  } catch {
    // Default unconfigured state if backend unreachable
  }
  return {
    email: { configured: false, provider: 'SMTP (No credentials set)', status: 'NOT CONFIGURED' },
    whatsapp: { configured: false, provider: 'WhatsApp Business Cloud API', status: 'NOT CONFIGURED' },
    sms: {
      configured: false,
      provider: 'SMS / OTP Gateway (Pending Integration)',
      status: 'NOT CONFIGURED',
      pendingIntegration: true,
    },
  };
}

async function fetchPublicCatalogViaPublishableKey(): Promise<PublicBootstrapPayload | null> {
  const client = getSupabaseBrowserClient();
  if (!client) return null;

  const [wsRes, catRes, prodRes, invRes, terrRes] = await Promise.all([
    client
      .from('website_settings')
      .select(
        'id, company_name, tagline, hero_heading, hero_subheading, hero_banner_url, about_intro, vision, mission, objectives, quality_commitment, distribution_strategy, contact_email, contact_phone, whatsapp_number, office_address, faqs, updated_at'
      )
      .eq('id', 'corporate')
      .maybeSingle(),
    client
      .from('product_categories')
      .select('id, name, slug, description, image_url, sort_order, active, created_at, updated_at')
      .eq('active', true)
      .order('sort_order', { ascending: true }),
    client
      .from('products')
      .select(
        'id, name, category_id, category_name, description, product_info, pack_sizes, image_url, status, featured, is_sample, created_at, updated_at'
      )
      .eq('status', 'published'),
    client
      .from('investment_settings')
      .select(
        'opportunity_type, title, summary, initial_investment, security_deposit, initial_stock, infrastructure, warehouse, transportation, other_charges, terms_label, disclaimer, eligibility_points, required_documents, updated_at'
      ),
    client
      .from('territories')
      .select('id, state, state_type, district, city, pin_code, status, available_categories, updated_at'),
  ]);

  if (wsRes.error && catRes.error && prodRes.error) {
    return null;
  }

  const investments = { ...DEFAULT_INVESTMENT_SETTINGS };
  for (const row of invRes.data || []) {
    const def = DEFAULT_INVESTMENT_SETTINGS[row.opportunity_type];
    investments[row.opportunity_type] = {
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

  const ws = wsRes.data;
  const settings: WebsiteSettings = ws
    ? {
        id: ws.id,
        companyName: ws.company_name,
        tagline: ws.tagline,
        heroHeading: ws.hero_heading,
        heroSubheading: ws.hero_subheading,
        heroBannerUrl: resolveAuthenticProductImage(ws.hero_banner_url || ''),
        aboutIntro: resolveCorporateCopy(
          ws.about_intro,
          DEFAULT_WEBSITE_SETTINGS.aboutIntro || ''
        ),
        vision: ws.vision || '',
        mission: ws.mission || '',
        objectives: ws.objectives || '',
        qualityCommitment: ws.quality_commitment || '',
        distributionStrategy: ws.distribution_strategy || '',
        contactEmail: resolveConfiguredContactField(
          ws.contact_email,
          DEFAULT_WEBSITE_SETTINGS.contactEmail || ''
        ),
        contactPhone: resolveConfiguredContactField(
          ws.contact_phone,
          DEFAULT_WEBSITE_SETTINGS.contactPhone || ''
        ),
        whatsappNumber: resolveConfiguredContactField(
          ws.whatsapp_number,
          DEFAULT_WEBSITE_SETTINGS.whatsappNumber || ''
        ),
        officeAddress: resolveConfiguredContactField(
          ws.office_address,
          DEFAULT_WEBSITE_SETTINGS.officeAddress || ''
        ),
        faqs: Array.isArray(ws.faqs) ? (ws.faqs as unknown as WebsiteSettings['faqs']) : [],
        updatedAt: ws.updated_at,
      }
    : DEFAULT_WEBSITE_SETTINGS;

  return {
    source: 'supabase_publishable',
    settings,
    categories:
      catRes.data && catRes.data.length > 0
        ? catRes.data.map((row) => {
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
          })
        : DEFAULT_PRODUCT_CATEGORIES,
    products:
      prodRes.data && prodRes.data.length > 0
        ? prodRes.data.map((row) => {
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
          })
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

export async function fetchPublicBootstrap(): Promise<PublicBootstrapPayload> {
  try {
    const res = await fetch('/api/db/public/bootstrap', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      return {
        source: 'supabase',
        settings: data.settings,
        categories: data.categories,
        products: data.products,
        investments: data.investments,
        territories: data.territories,
      };
    }
  } catch {
    // Try publishable-key read-only RLS fallback next
  }

  try {
    const pubPayload = await fetchPublicCatalogViaPublishableKey();
    if (pubPayload) return pubPayload;
  } catch {
    // Fall back to static seed defaults if Supabase schema is not yet applied
  }

  return {
    source: 'defaults',
    settings: DEFAULT_WEBSITE_SETTINGS,
    categories: DEFAULT_PRODUCT_CATEGORIES,
    products: DEFAULT_SAMPLE_PRODUCTS,
    investments: DEFAULT_INVESTMENT_SETTINGS,
    territories: [],
  };
}

// =============================================================================
// Public Transactional Operations (Strictly Supabase PostgreSQL — No Fake Fallbacks)
// =============================================================================

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Unable to read file ${file.name}.`));
    reader.readAsDataURL(file);
  });
}

const MAX_INLINE_APPLICATION_JSON_BYTES = Math.floor(3.5 * 1024 * 1024);

async function cleanupPendingUploadsClient(
  pendingDocuments: Array<{
    storagePath: string;
    mimeType: UploadedDocumentInput['mimeType'];
    fileSize: number;
    uploadProof: string;
  }>
): Promise<void> {
  if (pendingDocuments.length === 0) return;
  await fetch('/api/db/applications/cleanup-pending', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pendingDocuments }),
  }).catch(() => {});
}

export async function submitPartnerApplicationDb(input: {
  category: OpportunityCategory;
  applicantName: string;
  mobile: string;
  email: string;
  state: string;
  district: string;
  city: string;
  pinCode: string;
  preferredTerritory: string;
  businessDetails: Record<string, string>;
  documents: UploadedDocumentInput[];
}): Promise<{ applicationRefId: string; applicationId: string }> {
  const sb = getSupabaseBrowserClient();
  const draftId = `draft_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const preparedDocs: Array<{
    docType: string;
    fileName: string;
    mimeType: UploadedDocumentInput['mimeType'];
    fileSize: number;
    dataUrl?: string;
    storagePath?: string;
    uploadProof?: string;
  }> = [];
  const pendingUploaded: Array<{
    storagePath: string;
    mimeType: UploadedDocumentInput['mimeType'];
    fileSize: number;
    uploadProof: string;
  }> = [];

  try {
    let inlineDataUrlBytes = 0;

    for (const d of input.documents) {
      if (sb && d.file) {
        try {
          const signRes = await fetch('/api/db/applications/upload-url', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              draftId,
              fileName: d.fileName,
              mimeType: d.mimeType,
              fileSize: d.fileSize,
            }),
          });
          if (signRes.ok) {
            const signed = (await signRes.json()) as {
              storagePath: string;
              token: string;
              uploadProof: string;
            };
            const { error: upErr } = await sb.storage
              .from('partner-documents')
              .uploadToSignedUrl(signed.storagePath, signed.token, d.file, {
                contentType: d.mimeType,
              });
            if (!upErr) {
              const entry = {
                storagePath: signed.storagePath,
                mimeType: d.mimeType,
                fileSize: d.fileSize,
                uploadProof: signed.uploadProof,
              };
              pendingUploaded.push(entry);
              preparedDocs.push({
                docType: d.docType,
                fileName: d.fileName,
                mimeType: d.mimeType,
                fileSize: d.fileSize,
                storagePath: signed.storagePath,
                uploadProof: signed.uploadProof,
              });
              continue;
            }
          }
        } catch {
          // Fall through to inline relay fallback for smaller files
        }
      }

      const fallbackDataUrl = d.dataUrl || (d.file ? await fileToDataUrl(d.file) : '');
      if (!fallbackDataUrl) {
        throw new Error(`Unable to prepare document "${d.fileName}" for private upload.`);
      }
      inlineDataUrlBytes += fallbackDataUrl.length;
      if (inlineDataUrlBytes > MAX_INLINE_APPLICATION_JSON_BYTES) {
        throw new Error(
          `Direct cloud upload was unavailable and attached fallback files exceed the 3.5 MB request limit. Please reduce scan file sizes (under 2.5 MB combined) or retry shortly.`
        );
      }
      preparedDocs.push({
        docType: d.docType,
        fileName: d.fileName,
        mimeType: d.mimeType,
        fileSize: d.fileSize,
        dataUrl: fallbackDataUrl,
      });
    }

    const payload = {
      category: input.category,
      applicantName: input.applicantName.trim(),
      mobile: input.mobile.replace(/\D/g, ''),
      email: input.email.trim(),
      state: input.state,
      district: input.district,
      city: input.city.trim(),
      pinCode: input.pinCode.trim(),
      preferredTerritory: input.preferredTerritory.trim(),
      businessDetails: input.businessDetails,
      documents: preparedDocs,
    };

    const bodyJson = JSON.stringify(payload);
    if (bodyJson.length > MAX_INLINE_APPLICATION_JSON_BYTES + 256 * 1024) {
      throw new Error(
        'Combined application payload exceeds the 3.5 MB transmission limit. Please compress oversized attachments and retry.'
      );
    }

    const res = await fetch('/api/db/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: bodyJson,
    });

    if (res.status === 413) {
      throw new Error(
        'Upload payload too large for gateway transfer (HTTP 413). Please retry or attach smaller document scans.'
      );
    }

    return await parseApiJson<{ applicationRefId: string; applicationId: string }>(res);
  } catch (err) {
    await cleanupPendingUploadsClient(pendingUploaded);
    throw err;
  }
}

export async function lookupTrackingRecordDb(
  applicationRefId: string,
  mobile: string,
  verifiedProof: string
): Promise<TrackingRecord | null> {
  const res = await fetch('/api/db/tracking/lookup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      applicationRefId: applicationRefId.trim().toUpperCase(),
      mobile: mobile.replace(/\D/g, ''),
      verifiedProof,
    }),
  });

  if (res.status === 404) {
    return null;
  }

  const data = await parseApiJson<{ record: TrackingRecord }>(res);
  return data.record;
}

export async function submitEnquiryDb(input: {
  name: string;
  mobile: string;
  email: string;
  enquiryType: EnquiryRecord['enquiryType'];
  state?: string;
  message: string;
}): Promise<string> {
  const res = await fetch('/api/db/enquiries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: input.name.trim(),
      mobile: input.mobile.replace(/\D/g, ''),
      email: input.email.trim(),
      enquiryType: input.enquiryType,
      state: input.state || '',
      message: input.message.trim(),
    }),
  });
  const data = await parseApiJson<{ id: string }>(res);
  return data.id;
}

// =============================================================================
// Admin Operations (Supabase Auth JWT Verified -> Server Service Role -> Supabase PostgreSQL)
// =============================================================================

export async function verifyAdminAccessDetailedDb(): Promise<AdminVerificationResult> {
  try {
    const headers = await getAdminAuthHeaders();
    const res = await fetch('/api/db/admin/verify', { headers, cache: 'no-store' });
    const text = await res.text();
    let parsed: Record<string, unknown> = {};
    try {
      parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
      return { authorized: false, reason: `HTTP ${res.status}` };
    }
    if (!res.ok) {
      return {
        authorized: false,
        reason: typeof parsed.error === 'string' ? parsed.error : `HTTP ${res.status}`,
      };
    }
    return {
      authorized: Boolean(parsed.authorized),
      isSuperAdmin: Boolean(parsed.isSuperAdmin),
      email: typeof parsed.email === 'string' ? parsed.email : undefined,
      role: parsed.role as AdminUserRecord['role'] | undefined,
      permissions: Array.isArray(parsed.permissions)
        ? (parsed.permissions as AdminPermission[])
        : [],
      displayName: typeof parsed.displayName === 'string' ? parsed.displayName : undefined,
      authUserId: typeof parsed.authUserId === 'string' ? parsed.authUserId : undefined,
    };
  } catch (err) {
    return {
      authorized: false,
      reason: err instanceof Error ? err.message : 'Unable to verify administrator session.',
    };
  }
}

export async function verifyAdminAccessDb(): Promise<boolean> {
  const res = await verifyAdminAccessDetailedDb();
  return res.authorized;
}

export async function fetchAdminOverviewDb(): Promise<AdminOverviewPayload> {
  const headers = await getAdminAuthHeaders();
  const res = await fetch('/api/db/admin/overview', { headers, cache: 'no-store' });
  return parseApiJson<AdminOverviewPayload>(res);
}

export async function fetchApplicationDocumentsDb(
  applicationId: string
): Promise<ApplicationDocumentRecord[]> {
  const headers = await getAdminAuthHeaders();
  const res = await fetch(
    `/api/db/admin/applications/${encodeURIComponent(applicationId)}/documents`,
    { headers, cache: 'no-store' }
  );
  const data = await parseApiJson<{ documents: ApplicationDocumentRecord[] }>(res);
  return data.documents;
}

export async function uploadAdminApplicationDocumentDb(
  applicationId: string,
  docType: string,
  file: File
): Promise<ApplicationDocumentRecord> {
  const dataUrl = await fileToDataUrl(file);
  const headers = await getAdminAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch(
    `/api/db/admin/applications/${encodeURIComponent(applicationId)}/documents`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        docType,
        fileName: file.name,
        mimeType: file.type,
        fileSize: file.size,
        dataUrl,
      }),
    }
  );
  const data = await parseApiJson<{ document: ApplicationDocumentRecord }>(res);
  return data.document;
}

export async function fetchPrivateDocumentBlobUrlDb(docRecord: ApplicationDocumentRecord): Promise<{
  objectUrl: string;
  revoke: () => void;
}> {
  const headers = await getAdminAuthHeaders();
  const res = await fetch(`/api/db/admin/documents/${encodeURIComponent(docRecord.id)}/download`, {
    headers,
    cache: 'no-store',
  });
  if (!res.ok) {
    const errText = await res.text();
    let msg = `Unable to fetch private document (HTTP ${res.status}).`;
    try {
      const parsed = JSON.parse(errText) as { error?: string };
      if (parsed.error) msg = parsed.error;
    } catch {
      // keep fallback message
    }
    throw new Error(msg);
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  return {
    objectUrl,
    revoke: () => URL.revokeObjectURL(objectUrl),
  };
}

export async function verifyApplicationDocumentDb(
  applicationId: string,
  docId: string,
  verified: boolean
): Promise<void> {
  const headers = await getAdminAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch(
    `/api/db/admin/applications/${encodeURIComponent(applicationId)}/documents/${encodeURIComponent(docId)}`,
    {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ verified }),
    }
  );
  await parseApiJson<{ ok: boolean }>(res);
}

export async function updateApplicationWorkflowDb(params: {
  applicationId: string;
  newStatus: ApplicationStatus;
  publicRemarks: string;
  internalRemarks: string;
  pendingDocuments: string[];
}): Promise<ApplicationRecord> {
  const headers = await getAdminAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch(
    `/api/db/admin/applications/${encodeURIComponent(params.applicationId)}/workflow`,
    {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        newStatus: params.newStatus,
        publicRemarks: params.publicRemarks,
        internalRemarks: params.internalRemarks,
        pendingDocuments: params.pendingDocuments,
      }),
    }
  );
  const data = await parseApiJson<{ application: ApplicationRecord }>(res);
  return data.application;
}

export async function saveProductDb(product: Product): Promise<void> {
  const headers = await getAdminAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/db/admin/products', {
    method: 'POST',
    headers,
    body: JSON.stringify(product),
  });
  await parseApiJson<{ ok: boolean }>(res);
}

export async function deleteProductDb(id: string): Promise<void> {
  const headers = await getAdminAuthHeaders();
  const res = await fetch(`/api/db/admin/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers,
  });
  await parseApiJson<{ ok: boolean }>(res);
}

export async function saveTerritoryDb(territory: Territory): Promise<void> {
  const headers = await getAdminAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/db/admin/territories', {
    method: 'POST',
    headers,
    body: JSON.stringify(territory),
  });
  await parseApiJson<{ ok: boolean }>(res);
}

export async function deleteTerritoryDb(id: string): Promise<void> {
  const headers = await getAdminAuthHeaders();
  const res = await fetch(`/api/db/admin/territories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers,
  });
  await parseApiJson<{ ok: boolean }>(res);
}

export async function saveInvestmentSettingDb(setting: InvestmentSetting): Promise<void> {
  const headers = await getAdminAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch(
    `/api/db/admin/investments/${encodeURIComponent(setting.opportunityType)}`,
    {
      method: 'PUT',
      headers,
      body: JSON.stringify(setting),
    }
  );
  await parseApiJson<{ ok: boolean }>(res);
}

export async function saveWebsiteSettingsDb(settings: WebsiteSettings): Promise<void> {
  const headers = await getAdminAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/db/admin/settings', {
    method: 'PUT',
    headers,
    body: JSON.stringify(settings),
  });
  await parseApiJson<{ ok: boolean }>(res);
}

export async function updateEnquiryStatusDb(
  id: string,
  status: EnquiryRecord['status']
): Promise<void> {
  const headers = await getAdminAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch(`/api/db/admin/enquiries/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ status }),
  });
  await parseApiJson<{ ok: boolean }>(res);
}

export async function saveAdminUserDb(
  admin: AdminUserRecord
): Promise<{ ok: boolean; invited?: boolean; authUserId?: string | null }> {
  const headers = await getAdminAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/db/admin/admins', {
    method: 'POST',
    headers,
    body: JSON.stringify(admin),
  });
  return parseApiJson<{ ok: boolean; invited?: boolean; authUserId?: string | null }>(res);
}

export async function seedDefaultCatalogDb(): Promise<void> {
  const headers = await getAdminAuthHeaders();
  const res = await fetch('/api/db/admin/seed', {
    method: 'POST',
    headers,
  });
  await parseApiJson<{ ok: boolean }>(res);
}
