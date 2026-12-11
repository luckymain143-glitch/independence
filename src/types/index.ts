export type OpportunityCategory =
  | 'dealership'
  | 'cf_agency'
  | 'super_stockist'
  | 'distributorship';

export type ApplicationStatus =
  | 'Application Submitted'
  | 'Initial Screening'
  | 'Under Verification'
  | 'Documents Pending'
  | 'Business Evaluation'
  | 'Territory Availability Check'
  | 'Management Review'
  | 'Approved'
  | 'Rejected';

export const APPLICATION_WORKFLOW_STEPS: ApplicationStatus[] = [
  'Application Submitted',
  'Initial Screening',
  'Under Verification',
  'Documents Pending',
  'Business Evaluation',
  'Territory Availability Check',
  'Management Review',
  'Approved',
  'Rejected',
];

export const OPPORTUNITY_LABELS: Record<OpportunityCategory, string> = {
  dealership: 'FMCG Dealership',
  cf_agency: 'C&F Agency (Carrying & Forwarding)',
  super_stockist: 'Super Stockist',
  distributorship: 'FMCG Distributorship',
};

export interface FaqItem {
  question: string;
  answer: string;
  category?: string;
}

export interface WebsiteSettings {
  id: string;
  companyName: string;
  tagline: string;
  heroHeading: string;
  heroSubheading: string;
  heroBannerUrl?: string;
  aboutIntro?: string;
  vision?: string;
  mission?: string;
  objectives?: string;
  qualityCommitment?: string;
  distributionStrategy?: string;
  contactEmail?: string;
  contactPhone?: string;
  whatsappNumber?: string;
  officeAddress?: string;
  faqs?: FaqItem[];
  updatedAt?: unknown;
}

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  sortOrder: number;
  active: boolean;
}

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  description: string;
  productInfo?: string;
  packSizes?: string;
  imageUrl?: string;
  status: 'published' | 'draft' | 'archived';
  featured: boolean;
  isSample?: boolean;
}

export interface InvestmentSetting {
  id: string;
  opportunityType: OpportunityCategory;
  title: string;
  summary: string;
  initialInvestment?: string;
  securityDeposit?: string;
  initialStock?: string;
  infrastructure?: string;
  warehouse?: string;
  transportation?: string;
  otherCharges?: string;
  termsLabel:
    | 'Estimated Indicative Range'
    | 'Approved Commercial Terms'
    | 'Subject to Territory Assessment';
  disclaimer: string;
  eligibilityPoints?: string[];
  requiredDocuments?: string[];
}

export interface Territory {
  id: string;
  state: string;
  stateType: 'State' | 'Union Territory';
  district: string;
  city: string;
  pinCode: string;
  status: 'open' | 'closed' | 'allocated';
  availableCategories: OpportunityCategory[];
  allocatedPartner?: string;
}

export interface UploadedDocumentInput {
  docType: string;
  fileName: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp';
  fileSize: number;
  dataUrl?: string;
  storagePath?: string;
  file?: File;
}

export interface ApplicationDocumentRecord {
  id: string;
  applicationId: string;
  docType: string;
  fileName: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp';
  fileSize: number;
  storageProvider?: 'supabase_storage' | 'postgres_private_vault';
  storagePath?: string;
  dataUrl?: string;
  verified: boolean;
  uploadedAt?: unknown;
}

export interface StatusTimelineItem {
  status: ApplicationStatus;
  remark: string;
  changedBy: string;
  changedAtIso: string;
}

export interface ApplicationRecord {
  id: string;
  applicationRefId: string;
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
  status: ApplicationStatus;
  internalRemarks?: string;
  publicRemarks?: string;
  pendingDocuments?: string[];
  documentCount: number;
  trackingKey?: string;
  submittedAt?: unknown;
  updatedAt?: unknown;
}

export interface TrackingRecord {
  applicationId: string;
  applicationRefId: string;
  category: OpportunityCategory;
  state: string;
  district: string;
  status: ApplicationStatus;
  publicRemarks?: string;
  pendingDocuments?: string[];
  timeline: StatusTimelineItem[];
  submittedAt?: unknown;
  updatedAt?: unknown;
}

export interface EnquiryRecord {
  id: string;
  name: string;
  mobile: string;
  email: string;
  enquiryType:
    | 'Business Enquiry'
    | 'Franchise Enquiry'
    | 'Dealership Support'
    | 'C&F Support'
    | 'Distributor Support'
    | 'General Support';
  state?: string;
  message: string;
  status: 'new' | 'in_progress' | 'resolved';
  createdAt?: unknown;
}

export type AdminRole = 'super_admin' | 'operations_admin' | 'territory_manager' | 'reviewer';

export type AdminPermission =
  | 'view_applications'
  | 'update_application_workflow'
  | 'view_documents'
  | 'upload_documents'
  | 'view_enquiries'
  | 'update_enquiries'
  | 'view_territories'
  | 'view_notifications';

export const DELEGATABLE_ADMIN_PERMISSIONS: ReadonlyArray<{
  key: AdminPermission;
  label: string;
  description: string;
}> = [
  {
    key: 'view_applications',
    label: 'View Applications (Non-PII)',
    description: 'Read onboarding queue status and geography (applicant PII and internal remarks reserved for Super Admin).',
  },
  {
    key: 'update_application_workflow',
    label: 'Update Workflow & Verify Docs',
    description: 'Transition application stages, update public remarks, and verify documents (internal remarks reserved for Super Admin).',
  },
  {
    key: 'view_documents',
    label: 'View Document Checklist',
    description: 'Inspect document verification status and file metadata (raw downloads and storage paths reserved for Super Admin).',
  },
  {
    key: 'upload_documents',
    label: 'Upload Supporting Docs',
    description: 'Attach verification documents to private partner-documents storage.',
  },
  {
    key: 'view_enquiries',
    label: 'View Enquiries (Non-PII)',
    description: 'Read incoming enquiry category and message (sender contact details reserved for Super Admin).',
  },
  {
    key: 'update_enquiries',
    label: 'Update Enquiry Status',
    description: 'Mark enquiries as In Progress or Resolved.',
  },
  {
    key: 'view_territories',
    label: 'View Territory Coverage (Read-Only)',
    description: 'Inspect state/district availability without editing rules or partner names.',
  },
  {
    key: 'view_notifications',
    label: 'View Notification Logs',
    description: 'Inspect masked email/SMS/WhatsApp dispatch status (internal gateway detail reserved for Super Admin).',
  },
];

export interface AdminUserRecord {
  id: string;
  uid: string;
  authUserId?: string | null;
  email: string;
  displayName: string;
  role: AdminRole;
  active: boolean;
  permissions?: AdminPermission[];
  inviteViaEmail?: boolean;
}

export interface NotificationLogRecord {
  id: string;
  channel: 'email' | 'sms' | 'whatsapp';
  recipientMasked: string;
  eventType: string;
  applicationRefId?: string;
  status: 'sent' | 'not_configured' | 'failed';
  detail?: string;
  createdAt?: unknown;
}

export interface AuditLogRecord {
  id: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt?: unknown;
}

export interface IntegrationStatusResponse {
  email: { configured: boolean; provider: string; status: 'READY' | 'NOT CONFIGURED' };
  whatsapp: { configured: boolean; provider: string; status: 'READY' | 'NOT CONFIGURED' };
  sms: {
    configured: boolean;
    provider: string;
    status: 'READY' | 'NOT CONFIGURED';
    pendingIntegration?: boolean;
  };
}
