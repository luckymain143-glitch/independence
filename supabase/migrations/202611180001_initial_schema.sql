-- =============================================================================
-- INDEPENDENCE FMCG - Pan India Corporate Platform
-- Migration 0001: Normalized PostgreSQL Schema
-- Target: Supabase PostgreSQL (Project: acleldqwwqnpnaguwgqk)
-- =============================================================================

BEGIN;

-- 1. Domain Enums (Explicitly schema-qualified for deterministic search_path safety)
DO $$ BEGIN
  CREATE TYPE public.opportunity_category AS ENUM (
    'dealership',
    'cf_agency',
    'super_stockist',
    'distributorship'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.application_status AS ENUM (
    'Application Submitted',
    'Initial Screening',
    'Under Verification',
    'Documents Pending',
    'Business Evaluation',
    'Territory Availability Check',
    'Management Review',
    'Approved',
    'Rejected'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.product_status AS ENUM ('published', 'draft', 'archived');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.territory_status AS ENUM ('open', 'closed', 'allocated');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.enquiry_status AS ENUM ('new', 'in_progress', 'resolved');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.admin_role AS ENUM (
    'super_admin',
    'operations_admin',
    'territory_manager',
    'reviewer'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. Automatic updated_at Trigger Function (Hardened immutable search_path)
CREATE OR REPLACE FUNCTION public.set_updated_at_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 3. Admin Users (Role-Based Access Control)
CREATE TABLE IF NOT EXISTS public.admins (
  id TEXT PRIMARY KEY,
  firebase_uid TEXT UNIQUE,
  email TEXT NOT NULL UNIQUE CHECK (email = lower(email)),
  display_name TEXT NOT NULL,
  role public.admin_role NOT NULL DEFAULT 'reviewer',
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admins_email_active ON public.admins(email, active);

DROP TRIGGER IF EXISTS trg_admins_updated_at ON public.admins;
CREATE TRIGGER trg_admins_updated_at
  BEFORE UPDATE ON public.admins
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_timestamp();

-- 4. Website Settings (CMS & Corporate Info)
CREATE TABLE IF NOT EXISTS public.website_settings (
  id TEXT PRIMARY KEY,
  company_name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  hero_heading TEXT NOT NULL,
  hero_subheading TEXT NOT NULL,
  hero_banner_url TEXT DEFAULT '',
  about_intro TEXT DEFAULT '',
  vision TEXT DEFAULT '',
  mission TEXT DEFAULT '',
  objectives TEXT DEFAULT '',
  quality_commitment TEXT DEFAULT '',
  distribution_strategy TEXT DEFAULT '',
  contact_email TEXT DEFAULT '',
  contact_phone TEXT DEFAULT '',
  whatsapp_number TEXT DEFAULT '',
  office_address TEXT DEFAULT '',
  faqs JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_website_settings_updated_at ON public.website_settings;
CREATE TRIGGER trg_website_settings_updated_at
  BEFORE UPDATE ON public.website_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_timestamp();

-- 5. Product Categories & Products
CREATE TABLE IF NOT EXISTS public.product_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 1,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_product_categories_updated_at ON public.product_categories;
CREATE TRIGGER trg_product_categories_updated_at
  BEFORE UPDATE ON public.product_categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_timestamp();

CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category_id TEXT NOT NULL REFERENCES public.product_categories(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  category_name TEXT NOT NULL,
  description TEXT NOT NULL,
  product_info TEXT DEFAULT '',
  pack_sizes TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  status public.product_status NOT NULL DEFAULT 'published',
  featured BOOLEAN NOT NULL DEFAULT false,
  is_sample BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_status ON public.products(status);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products(category_id);

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_timestamp();

-- 6. Investment Settings (Editable Commercial Terms)
CREATE TABLE IF NOT EXISTS public.investment_settings (
  opportunity_type public.opportunity_category PRIMARY KEY,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  initial_investment TEXT DEFAULT '',
  security_deposit TEXT DEFAULT '',
  initial_stock TEXT DEFAULT '',
  infrastructure TEXT DEFAULT '',
  warehouse TEXT DEFAULT '',
  transportation TEXT DEFAULT '',
  other_charges TEXT DEFAULT '',
  terms_label TEXT NOT NULL CHECK (
    terms_label IN (
      'Estimated Indicative Range',
      'Approved Commercial Terms',
      'Subject to Territory Assessment'
    )
  ),
  disclaimer TEXT NOT NULL,
  eligibility_points JSONB NOT NULL DEFAULT '[]'::jsonb,
  required_documents JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_investment_settings_updated_at ON public.investment_settings;
CREATE TRIGGER trg_investment_settings_updated_at
  BEFORE UPDATE ON public.investment_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_timestamp();

-- 7. Pan-India States/UTs Reference & Territory Rules
CREATE TABLE IF NOT EXISTS public.states_uts (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  region_type TEXT NOT NULL CHECK (region_type IN ('State', 'Union Territory'))
);

CREATE TABLE IF NOT EXISTS public.territories (
  id TEXT PRIMARY KEY,
  state TEXT NOT NULL,
  state_type TEXT NOT NULL CHECK (state_type IN ('State', 'Union Territory')),
  district TEXT NOT NULL,
  city TEXT NOT NULL,
  pin_code TEXT NOT NULL CHECK (pin_code ~ '^[0-9]{6}$'),
  status public.territory_status NOT NULL DEFAULT 'open',
  available_categories JSONB NOT NULL DEFAULT '["dealership","cf_agency","super_stockist","distributorship"]'::jsonb,
  allocated_partner TEXT DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_territories_state_district ON public.territories(state, district);

DROP TRIGGER IF EXISTS trg_territories_updated_at ON public.territories;
CREATE TRIGGER trg_territories_updated_at
  BEFORE UPDATE ON public.territories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_timestamp();

-- 8. Partner Applications (Private Applicant PII)
CREATE TABLE IF NOT EXISTS public.applications (
  id TEXT PRIMARY KEY,
  application_ref_id TEXT NOT NULL UNIQUE,
  category public.opportunity_category NOT NULL,
  applicant_name TEXT NOT NULL,
  mobile TEXT NOT NULL CHECK (mobile ~ '^[0-9]{10,15}$'),
  email TEXT NOT NULL,
  state TEXT NOT NULL,
  district TEXT NOT NULL,
  city TEXT NOT NULL,
  pin_code TEXT NOT NULL CHECK (pin_code ~ '^[0-9]{6}$'),
  preferred_territory TEXT NOT NULL,
  business_details JSONB NOT NULL DEFAULT '{}'::jsonb,
  status public.application_status NOT NULL DEFAULT 'Application Submitted',
  internal_remarks TEXT DEFAULT '',
  public_remarks TEXT DEFAULT '',
  pending_documents JSONB NOT NULL DEFAULT '[]'::jsonb,
  document_count INTEGER NOT NULL DEFAULT 0 CHECK (document_count >= 0 AND document_count <= 15),
  tracking_key TEXT NOT NULL UNIQUE,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_applications_category ON public.applications(category);
CREATE INDEX IF NOT EXISTS idx_applications_status ON public.applications(status);
CREATE INDEX IF NOT EXISTS idx_applications_state ON public.applications(state);
CREATE INDEX IF NOT EXISTS idx_applications_submitted_at ON public.applications(submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_applications_mobile_category_pin ON public.applications(mobile, category, pin_code);

DROP TRIGGER IF EXISTS trg_applications_updated_at ON public.applications;
CREATE TRIGGER trg_applications_updated_at
  BEFORE UPDATE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_timestamp();

-- 9. Private Application KYC & Property Documents
CREATE TABLE IF NOT EXISTS public.application_documents (
  id TEXT PRIMARY KEY,
  application_id TEXT NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  doc_type TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL CHECK (
    mime_type IN ('application/pdf', 'image/jpeg', 'image/png', 'image/webp')
  ),
  file_size INTEGER NOT NULL CHECK (file_size > 0 AND file_size <= 5242880),
  storage_provider TEXT NOT NULL CHECK (
    storage_provider IN ('supabase_storage', 'postgres_private_vault')
  ),
  storage_path TEXT DEFAULT '',
  data_url TEXT DEFAULT '',
  verified BOOLEAN NOT NULL DEFAULT false,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_application_documents_storage_target CHECK (
    (storage_provider = 'supabase_storage' AND length(trim(storage_path)) > 0)
    OR
    (storage_provider = 'postgres_private_vault' AND length(trim(data_url)) > 0)
  )
);

CREATE INDEX IF NOT EXISTS idx_app_docs_application_id ON public.application_documents(application_id);

-- 10. Immutable Application Workflow History
CREATE TABLE IF NOT EXISTS public.application_status_history (
  id TEXT PRIMARY KEY,
  application_id TEXT NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  status public.application_status NOT NULL,
  remark TEXT NOT NULL DEFAULT '',
  changed_by TEXT NOT NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_app_history_app_id ON public.application_status_history(application_id);

-- 11. Zero-PII Public Tracking Projection
CREATE TABLE IF NOT EXISTS public.tracking_records (
  tracking_key TEXT PRIMARY KEY,
  application_id TEXT NOT NULL UNIQUE REFERENCES public.applications(id) ON DELETE CASCADE,
  application_ref_id TEXT NOT NULL UNIQUE,
  category public.opportunity_category NOT NULL,
  state TEXT NOT NULL,
  district TEXT NOT NULL,
  status public.application_status NOT NULL,
  public_remarks TEXT DEFAULT '',
  pending_documents JSONB NOT NULL DEFAULT '[]'::jsonb,
  timeline JSONB NOT NULL DEFAULT '[]'::jsonb,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_tracking_records_updated_at ON public.tracking_records;
CREATE TRIGGER trg_tracking_records_updated_at
  BEFORE UPDATE ON public.tracking_records
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_timestamp();

-- 12. Business & Franchise Enquiries
CREATE TABLE IF NOT EXISTS public.enquiries (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  mobile TEXT NOT NULL CHECK (mobile ~ '^[0-9]{10,15}$'),
  email TEXT NOT NULL,
  enquiry_type TEXT NOT NULL CHECK (
    enquiry_type IN (
      'Business Enquiry',
      'Franchise Enquiry',
      'Dealership Support',
      'C&F Support',
      'Distributor Support',
      'General Support'
    )
  ),
  state TEXT DEFAULT '',
  message TEXT NOT NULL,
  status public.enquiry_status NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_enquiries_created_at ON public.enquiries(created_at DESC);

-- 13. Notification Dispatch Logs
CREATE TABLE IF NOT EXISTS public.notifications (
  id TEXT PRIMARY KEY,
  channel TEXT NOT NULL CHECK (channel IN ('email', 'sms', 'whatsapp')),
  recipient_masked TEXT NOT NULL,
  event_type TEXT NOT NULL,
  application_ref_id TEXT DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('sent', 'not_configured', 'failed')),
  detail TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);

-- 14. Admin Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY,
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

COMMIT;
