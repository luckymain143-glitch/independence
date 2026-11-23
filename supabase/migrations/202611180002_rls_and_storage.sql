-- =============================================================================
-- INDEPENDENCE FMCG - Pan India Corporate Platform
-- Migration 0002: Strict Row Level Security (RLS) & Private Document Storage
-- Target: Supabase PostgreSQL (Project: acleldqwwqnpnaguwgqk)
-- =============================================================================

BEGIN;

-- 1. Enable RLS on ALL tables (Default-Deny when no policy matches)
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investment_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.states_uts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.territories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tracking_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 2. Revoke All Default Table/Sequence/Function Privileges First (Defense-in-Depth)
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_updated_at_timestamp() FROM PUBLIC, anon, authenticated;

-- Ensure backend service_role retains full execution & trigger privileges after PUBLIC revocation
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON FUNCTION public.set_updated_at_timestamp() TO service_role;

-- 3. Public Read-Only Grants & Policies (Non-Sensitive Corporate & Catalog Tables Only)
GRANT SELECT ON
  public.website_settings,
  public.product_categories,
  public.products,
  public.investment_settings,
  public.states_uts
TO anon, authenticated;

-- Exclude sensitive internal column `allocated_partner` from public territory reads
GRANT SELECT (
  id,
  state,
  state_type,
  district,
  city,
  pin_code,
  status,
  available_categories,
  updated_at
) ON public.territories TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_website_settings" ON public.website_settings;
CREATE POLICY "public_read_website_settings"
  ON public.website_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "public_read_active_categories" ON public.product_categories;
CREATE POLICY "public_read_active_categories"
  ON public.product_categories FOR SELECT
  TO anon, authenticated
  USING (active = true);

DROP POLICY IF EXISTS "public_read_published_products" ON public.products;
CREATE POLICY "public_read_published_products"
  ON public.products FOR SELECT
  TO anon, authenticated
  USING (status = 'published');

DROP POLICY IF EXISTS "public_read_investment_settings" ON public.investment_settings;
CREATE POLICY "public_read_investment_settings"
  ON public.investment_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "public_read_states_uts" ON public.states_uts;
CREATE POLICY "public_read_states_uts"
  ON public.states_uts FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "public_read_territories" ON public.territories;
CREATE POLICY "public_read_territories"
  ON public.territories FOR SELECT
  TO anon, authenticated
  USING (true);

-- 4. Strict Zero-Access Default-Deny for Sensitive & Private Tables
-- NOTE: Because `PUBLIC`, `anon`, and `authenticated` have NO table grants and NO RLS policies on:
--   - public.admins
--   - public.applications (Applicant PII)
--   - public.application_documents (Private KYC/Property files)
--   - public.application_status_history
--   - public.tracking_records (Prevent collection enumeration; accessed only via OTP-verified server route)
--   - public.enquiries (Contact PII)
--   - public.notifications
--   - public.audit_logs
-- PostgreSQL blocks ALL direct browser/PostgREST access.
-- All mutations and sensitive reads run strictly on the server with SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY
-- after server-side validation, rate limiting, OTP verification, or Firebase Admin JWT + role verification.

-- 5. Private Supabase Storage Bucket for Applicant KYC & Property Documents
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'partner-documents',
  'partner-documents',
  false,
  5242880,
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

-- Safely remove any accidental permissive policies on storage.objects if role owns the table
DO $$
BEGIN
  DROP POLICY IF EXISTS "public_read_partner_documents" ON storage.objects;
  DROP POLICY IF EXISTS "anon_read_partner_documents" ON storage.objects;
  DROP POLICY IF EXISTS "anon_upload_partner_documents" ON storage.objects;
  DROP POLICY IF EXISTS "authenticated_read_partner_documents" ON storage.objects;
EXCEPTION
  WHEN insufficient_privilege THEN
    -- On Supabase hosted projects, storage.objects is owned by supabase_storage_admin and
    -- already has RLS enabled with default-deny for private buckets (public = false).
    NULL;
END $$;

COMMIT;
