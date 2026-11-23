import { createClient } from '@supabase/supabase-js';
import { auth } from '../lib/firebase';
import {
  DEFAULT_INVESTMENT_SETTINGS,
  DEFAULT_PRODUCT_CATEGORIES,
  DEFAULT_SAMPLE_PRODUCTS,
  DEFAULT_WEBSITE_SETTINGS,
  resolveAuthenticProductImage,
} from '../data/seedData';
import type {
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
import type { Database } from '../types/supabase';

const DEFAULT_SUPABASE_URL = 'https://acleldqwwqnpnaguwgqk.supabase.co';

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

async function getAdminAuthHeaders(extraHeaders?: Record<string, string>): Promise<Record<string, string>> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Administrator authentication session is required.');
  }
  const idToken = await currentUser.getIdToken();
  return {
    Authorization: `Bearer ${idToken}`,
    ...extraHeaders,
  };
}

async function parseApiJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  let parsed: Record<string, unknown> = {};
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
  return parseApiJson<SupabaseHealthStatus>(res);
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
    sms: { configured: false, provider: 'SMS / OTP Gateway', status: 'NOT CONFIGURED' },
  };
}

async function fetchPublicCatalogViaPublishableKey(): Promise<PublicBootstrapPayload | null> {
  const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL).trim();
  const publishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();
  if (!supabaseUrl || !publishableKey) return null;

  const client = createClient<Database>(supabaseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const [wsRes, catRes, prodRes, invRes, terrRes] = await Promise.all([
    client.from('website_settings').select('*').eq('id', 'corporate').maybeSingle(),
    client.from('product_categories').select('*').eq('active', true).order('sort_order', { ascending: true }),
    client.from('products').select('*').eq('status', 'published'),
    client.from('investment_settings').select('*'),
    client
      .from('territories')
      .select('id, state, state_type, district, city, pin_code, status, available_categories'),
  ]);

  if (wsRes.error && catRes.error && prodRes.error) {
    return null;
  }

  const investments = { ...DEFAULT_INVESTMENT_SETTINGS };
  for (const row of invRes.data || []) {
    investments[row.opportunity_type] = {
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

  const ws = wsRes.data;
  const settings: WebsiteSettings = ws
    ? {
        id: ws.id,
        companyName: ws.company_name,
        tagline: ws.tagline,
        heroHeading: ws.hero_heading,
        heroSubheading: ws.hero_subheading,
        heroBannerUrl: resolveAuthenticProductImage(ws.hero_banner_url || ''),
        aboutIntro: ws.about_intro || '',
        vision: ws.vision || '',
        mission: ws.mission || '',
        objectives: ws.objectives || '',
        qualityCommitment: ws.quality_commitment || '',
        distributionStrategy: ws.distribution_strategy || '',
        contactEmail: ws.contact_email || '',
        contactPhone: ws.contact_phone || '',
        whatsappNumber: ws.whatsapp_number || '',
        officeAddress: ws.office_address || '',
        faqs: Array.isArray(ws.faqs) ? (ws.faqs as unknown as WebsiteSettings['faqs']) : [],
        updatedAt: ws.updated_at,
      }
    : DEFAULT_WEBSITE_SETTINGS;

  return {
    source: 'supabase_publishable',
    settings,
    categories:
      catRes.data && catRes.data.length > 0
        ? catRes.data.map((row) => ({
            id: row.id,
            name: row.name,
            slug: row.slug,
            description: row.description || '',
            imageUrl: resolveAuthenticProductImage(row.image_url || ''),
            sortOrder: row.sort_order,
            active: row.active,
          }))
        : DEFAULT_PRODUCT_CATEGORIES,
    products:
      prodRes.data && prodRes.data.length > 0
        ? prodRes.data.map((row) => ({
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
          }))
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
    documents: input.documents.map((d) => ({
      docType: d.docType,
      fileName: d.fileName,
      mimeType: d.mimeType,
      fileSize: d.fileSize,
      dataUrl: d.dataUrl,
    })),
  };

  const res = await fetch('/api/db/applications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  return parseApiJson<{ applicationRefId: string; applicationId: string }>(res);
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
// Admin Operations (Firebase Auth Bearer Verified -> Server Service Role -> Supabase PostgreSQL)
// =============================================================================

export async function verifyAdminAccessDb(): Promise<boolean> {
  try {
    const headers = await getAdminAuthHeaders();
    const res = await fetch('/api/db/admin/verify', { headers, cache: 'no-store' });
    if (!res.ok) return false;
    const data = (await res.json()) as { authorized?: boolean };
    return Boolean(data.authorized);
  } catch {
    return false;
  }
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

export async function saveAdminUserDb(admin: AdminUserRecord): Promise<void> {
  const headers = await getAdminAuthHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/db/admin/admins', {
    method: 'POST',
    headers,
    body: JSON.stringify(admin),
  });
  await parseApiJson<{ ok: boolean }>(res);
}

export async function seedDefaultCatalogDb(): Promise<void> {
  const headers = await getAdminAuthHeaders();
  const res = await fetch('/api/db/admin/seed', {
    method: 'POST',
    headers,
  });
  await parseApiJson<{ ok: boolean }>(res);
}
