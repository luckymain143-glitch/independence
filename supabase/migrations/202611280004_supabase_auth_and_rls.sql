-- =============================================================================
-- INDEPENDENCE FMCG - Pan India Corporate Platform
-- Migration 0004: Finalized Exclusive Super-Admin Authority, Hardened Auth & RLS
-- Target: Supabase PostgreSQL (Project: acleldqwwqnpnaguwgqk)
-- Safe & Additive: Preserves all 14 tables, existing rows, and admin_bootstrap_super
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Explicitly Verify & Enforce RLS on All 14 Public Tables
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- 2. Separate & Lock Down Role Privileges (anon vs authenticated vs service_role)
-- -----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON FUNCTION public.set_updated_at_timestamp() TO service_role;

-- 2a. Deterministically reset all table, sequence, and trigger-helper privileges
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_updated_at_timestamp() FROM PUBLIC, anon, authenticated;

-- 2b. Explicitly revoke all column-level SELECT, INSERT, UPDATE, and REFERENCES
--     privileges individually for every active column of all 14 public tables
--     from PUBLIC, anon, and authenticated before reapplying approved allowlists.
DO $$
DECLARE
  col RECORD;
  surviving_info_cols INTEGER;
  surviving_att_cols INTEGER;
BEGIN
  FOR col IN
    SELECT n.nspname AS schema_name, c.relname AS table_name, a.attname AS column_name
    FROM pg_attribute a
    JOIN pg_class c ON c.oid = a.attrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind IN ('r', 'p')
      AND c.relname IN (
        'admins',
        'website_settings',
        'product_categories',
        'products',
        'investment_settings',
        'states_uts',
        'territories',
        'applications',
        'application_documents',
        'application_status_history',
        'tracking_records',
        'enquiries',
        'notifications',
        'audit_logs'
      )
      AND a.attnum > 0
      AND NOT a.attisdropped
  LOOP
    EXECUTE format('REVOKE SELECT (%I) ON %I.%I FROM PUBLIC, anon, authenticated', col.column_name, col.schema_name, col.table_name);
    EXECUTE format('REVOKE INSERT (%I) ON %I.%I FROM PUBLIC, anon, authenticated', col.column_name, col.schema_name, col.table_name);
    EXECUTE format('REVOKE UPDATE (%I) ON %I.%I FROM PUBLIC, anon, authenticated', col.column_name, col.schema_name, col.table_name);
    EXECUTE format('REVOKE REFERENCES (%I) ON %I.%I FROM PUBLIC, anon, authenticated', col.column_name, col.schema_name, col.table_name);
  END LOOP;

  SELECT COUNT(*)
  INTO surviving_info_cols
  FROM information_schema.column_privileges
  WHERE table_schema = 'public'
    AND table_name IN (
      'admins',
      'website_settings',
      'product_categories',
      'products',
      'investment_settings',
      'states_uts',
      'territories',
      'applications',
      'application_documents',
      'application_status_history',
      'tracking_records',
      'enquiries',
      'notifications',
      'audit_logs'
    )
    AND grantee IN ('PUBLIC', 'anon', 'authenticated')
    AND privilege_type IN ('SELECT', 'INSERT', 'UPDATE', 'REFERENCES');

  SELECT COUNT(*)
  INTO surviving_att_cols
  FROM pg_attribute a
  JOIN pg_class c ON c.oid = a.attrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  CROSS JOIN LATERAL aclexplode(a.attacl) acl
  WHERE n.nspname = 'public'
    AND c.relkind IN ('r', 'p')
    AND c.relname IN (
      'admins',
      'website_settings',
      'product_categories',
      'products',
      'investment_settings',
      'states_uts',
      'territories',
      'applications',
      'application_documents',
      'application_status_history',
      'tracking_records',
      'enquiries',
      'notifications',
      'audit_logs'
    )
    AND a.attnum > 0
    AND NOT a.attisdropped
    AND a.attacl IS NOT NULL
    AND (
      acl.grantee = 0
      OR acl.grantee IN (
        SELECT oid FROM pg_roles WHERE rolname IN ('anon', 'authenticated')
      )
    );

  IF surviving_info_cols > 0 OR surviving_att_cols > 0 THEN
    RAISE EXCEPTION 'Privilege reset failed: % information_schema and % pg_attribute column grant(s) remain for PUBLIC, anon, or authenticated.', surviving_info_cols, surviving_att_cols;
  END IF;
END $$;

-- 2c. Lock down future objects in schema public for current_user and every
--     existing table/function owner role that current_user is a member of.
--     (Note: PostgreSQL ALTER DEFAULT PRIVILEGES applies per object-creating role.)
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;

DO $$
DECLARE
  owner_rec RECORD;
BEGIN
  FOR owner_rec IN
    SELECT DISTINCT pg_get_userbyid(c.relowner) AS owner_role
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind IN ('r', 'p', 'v', 'm', 'S')
    UNION
    SELECT DISTINCT pg_get_userbyid(p.proowner) AS owner_role
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
  LOOP
    IF owner_rec.owner_role IS DISTINCT FROM current_user THEN
      IF pg_has_role(current_user, owner_rec.owner_role, 'MEMBER') THEN
        EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated', owner_rec.owner_role);
        EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated', owner_rec.owner_role);
        EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM PUBLIC, anon, authenticated', owner_rec.owner_role);
        EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT ALL ON TABLES TO service_role', owner_rec.owner_role);
        EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role', owner_rec.owner_role);
        EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role', owner_rec.owner_role);
      ELSE
        RAISE NOTICE 'Skipping ALTER DEFAULT PRIVILEGES FOR ROLE % because executing role % is not a member of it.', owner_rec.owner_role, current_user;
      END IF;
    END IF;
  END LOOP;
END $$;

-- 2d. Public-catalog tables: anon & authenticated retain strictly allowlisted, read-only column SELECT
-- (public.territories excludes sensitive internal column `allocated_partner`)
GRANT SELECT (
  id,
  company_name,
  tagline,
  hero_heading,
  hero_subheading,
  hero_banner_url,
  about_intro,
  vision,
  mission,
  objectives,
  quality_commitment,
  distribution_strategy,
  contact_email,
  contact_phone,
  whatsapp_number,
  office_address,
  faqs,
  updated_at
) ON public.website_settings TO anon, authenticated;

GRANT SELECT (
  id,
  name,
  slug,
  description,
  image_url,
  sort_order,
  active,
  created_at,
  updated_at
) ON public.product_categories TO anon, authenticated;

GRANT SELECT (
  id,
  name,
  category_id,
  category_name,
  description,
  product_info,
  pack_sizes,
  image_url,
  status,
  featured,
  is_sample,
  created_at,
  updated_at
) ON public.products TO anon, authenticated;

GRANT SELECT (
  opportunity_type,
  title,
  summary,
  initial_investment,
  security_deposit,
  initial_stock,
  infrastructure,
  warehouse,
  transportation,
  other_charges,
  terms_label,
  disclaimer,
  eligibility_points,
  required_documents,
  updated_at
) ON public.investment_settings TO anon, authenticated;

GRANT SELECT (
  code,
  name,
  region_type
) ON public.states_uts TO anon, authenticated;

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

-- -----------------------------------------------------------------------------
-- 3. Connect Supabase Auth UUID & Explicit Delegated Permissions to public.admins
-- -----------------------------------------------------------------------------
ALTER TABLE public.admins
  ADD COLUMN IF NOT EXISTS auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.admins
  ADD COLUMN IF NOT EXISTS permissions JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.admins
  DROP CONSTRAINT IF EXISTS chk_admins_permissions_is_array;
ALTER TABLE public.admins
  ADD CONSTRAINT chk_admins_permissions_is_array CHECK (jsonb_typeof(permissions) = 'array');

-- Enforce at database level that ONLY admin_bootstrap_super can ever hold role = 'super_admin'
ALTER TABLE public.admins
  DROP CONSTRAINT IF EXISTS chk_admins_single_bootstrap_super_admin;
ALTER TABLE public.admins
  ADD CONSTRAINT chk_admins_single_bootstrap_super_admin
  CHECK (role <> 'super_admin' OR id = 'admin_bootstrap_super');

CREATE UNIQUE INDEX IF NOT EXISTS uq_admins_single_super_admin
  ON public.admins (role)
  WHERE role = 'super_admin';

CREATE INDEX IF NOT EXISTS idx_admins_auth_user_id ON public.admins(auth_user_id);

-- Backfill auth_user_id automatically ONLY for confirmed, non-banned, non-deleted matching auth.users emails
UPDATE public.admins a
SET auth_user_id = u.id
FROM auth.users u
WHERE a.auth_user_id IS NULL
  AND a.email IS NOT NULL
  AND u.email IS NOT NULL
  AND u.email_confirmed_at IS NOT NULL
  AND u.deleted_at IS NULL
  AND (u.banned_until IS NULL OR u.banned_until <= NOW())
  AND lower(a.email) = lower(u.email)
  AND (
    a.id <> 'admin_bootstrap_super'
    OR (lower(a.email) = 'luckymain143@gmail.com' AND lower(u.email) = 'luckymain143@gmail.com')
  );

-- Protect primary Super Admin and enforce single-super-admin + verified auth_user_id binding
CREATE OR REPLACE FUNCTION public.protect_bootstrap_super_admin()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF TG_OP = 'DELETE' AND OLD.id = 'admin_bootstrap_super' THEN
    RAISE EXCEPTION 'Primary super_admin record (admin_bootstrap_super) cannot be deleted.';
  END IF;

  IF (TG_OP = 'INSERT' OR TG_OP = 'UPDATE') THEN
    NEW.email := lower(trim(NEW.email));

    IF NEW.role = 'super_admin' AND NEW.id <> 'admin_bootstrap_super' THEN
      RAISE EXCEPTION 'Secondary super_admin creation or promotion is prohibited. Only admin_bootstrap_super may hold super_admin.';
    END IF;

    IF NEW.id = 'admin_bootstrap_super' AND lower(NEW.email) <> 'luckymain143@gmail.com' THEN
      RAISE EXCEPTION 'Primary super_admin email must remain the designated bootstrap account.';
    END IF;

    IF NEW.auth_user_id IS NOT NULL THEN
      IF NOT EXISTS (
        SELECT 1
        FROM auth.users u
        WHERE u.id = NEW.auth_user_id
          AND u.email IS NOT NULL
          AND u.email_confirmed_at IS NOT NULL
          AND u.deleted_at IS NULL
          AND (u.banned_until IS NULL OR u.banned_until <= NOW())
          AND lower(u.email) = lower(NEW.email)
      ) THEN
        RAISE EXCEPTION 'Cannot bind admin record to an unconfirmed, deleted, banned, or email-mismatched auth.users account.';
      END IF;
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.auth_user_id IS NOT NULL AND NEW.auth_user_id IS DISTINCT FROM OLD.auth_user_id THEN
    IF OLD.id = 'admin_bootstrap_super' THEN
      RAISE EXCEPTION 'Primary super_admin auth_user_id cannot be reassigned once bound.';
    ELSIF NEW.auth_user_id IS NOT NULL THEN
      RAISE EXCEPTION 'Bound admin auth_user_id cannot be reassigned to another auth.users account.';
    ELSIF EXISTS (SELECT 1 FROM auth.users u WHERE u.id = OLD.auth_user_id) THEN
      RAISE EXCEPTION 'Bound admin auth_user_id cannot be cleared while the linked auth.users account still exists.';
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.id = 'admin_bootstrap_super' THEN
    IF NEW.id IS DISTINCT FROM OLD.id THEN
      RAISE EXCEPTION 'Primary super_admin ID cannot be modified.';
    END IF;
    IF lower(NEW.email) IS DISTINCT FROM lower(OLD.email) THEN
      RAISE EXCEPTION 'Primary super_admin email cannot be modified.';
    END IF;
    IF NEW.role <> 'super_admin' OR NEW.active <> true THEN
      RAISE EXCEPTION 'Primary super_admin role and active status cannot be downgraded or disabled.';
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_bootstrap_super_admin ON public.admins;
CREATE TRIGGER trg_protect_bootstrap_super_admin
  BEFORE INSERT OR UPDATE OR DELETE ON public.admins
  FOR EACH ROW EXECUTE FUNCTION public.protect_bootstrap_super_admin();

-- -----------------------------------------------------------------------------
-- 4. Security-Definer Auth Resolution & Permission Helpers (Immutable search_path)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_admin_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT a.id
  FROM public.admins a
  INNER JOIN auth.users u
    ON u.id = auth.uid()
   AND u.email IS NOT NULL
   AND u.email_confirmed_at IS NOT NULL
   AND u.deleted_at IS NULL
   AND (u.banned_until IS NULL OR u.banned_until <= NOW())
  WHERE auth.uid() IS NOT NULL
    AND coalesce(auth.jwt() ->> 'is_anonymous', 'false') <> 'true'
    AND a.active = true
    AND lower(a.email) = lower(u.email)
    AND (
      a.id <> 'admin_bootstrap_super'
      OR (
        a.role = 'super_admin'
        AND lower(a.email) = 'luckymain143@gmail.com'
        AND lower(u.email) = 'luckymain143@gmail.com'
      )
    )
    AND (
      a.auth_user_id = u.id
      OR (
        a.auth_user_id IS NULL
        AND NOT EXISTS (
          SELECT 1
          FROM auth.users u2
          WHERE u2.id <> u.id
            AND u2.deleted_at IS NULL
            AND u2.email IS NOT NULL
            AND lower(u2.email) = lower(a.email)
        )
      )
    )
  ORDER BY (a.auth_user_id = u.id) DESC
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_admin_role()
RETURNS public.admin_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN a.role = 'super_admin' AND a.id <> 'admin_bootstrap_super' THEN NULL::public.admin_role
    ELSE a.role
  END
  FROM public.admins a
  WHERE a.id = public.current_admin_id()
    AND a.active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_admin_role() IS NOT NULL;
$$;

CREATE OR REPLACE FUNCTION public.has_admin_permission(perm TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admins a
    WHERE a.id = public.current_admin_id()
      AND a.active = true
      AND (
        (a.id = 'admin_bootstrap_super' AND a.role = 'super_admin')
        OR (
          a.role <> 'super_admin'
          AND perm IN (
            'view_applications',
            'update_application_workflow',
            'view_documents',
            'upload_documents',
            'view_enquiries',
            'update_enquiries',
            'view_territories',
            'view_notifications'
          )
          AND a.permissions ? perm
        )
      )
  );
$$;

-- Restricted Super-Admin-only accessor for territories including private `allocated_partner`
CREATE OR REPLACE FUNCTION public.get_territories_for_super_admin()
RETURNS TABLE (
  id TEXT,
  state TEXT,
  state_type TEXT,
  district TEXT,
  city TEXT,
  pin_code TEXT,
  status public.territory_status,
  available_categories JSONB,
  allocated_partner TEXT,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.current_admin_id() IS DISTINCT FROM 'admin_bootstrap_super'
     OR public.current_admin_role() IS DISTINCT FROM 'super_admin' THEN
    RAISE EXCEPTION 'Restricted: Only Bootstrap Super Admin can access territory partner allocations.';
  END IF;

  RETURN QUERY
  SELECT
    t.id,
    t.state,
    t.state_type,
    t.district,
    t.city,
    t.pin_code,
    t.status,
    t.available_categories,
    t.allocated_partner,
    t.updated_at
  FROM public.territories t
  ORDER BY t.state ASC, t.district ASC, t.city ASC;
END;
$$;

-- Restricted Super-Admin-only accessor for applications including applicant PII, internal remarks, and tracking key
CREATE OR REPLACE FUNCTION public.get_applications_for_super_admin()
RETURNS TABLE (
  id TEXT,
  application_ref_id TEXT,
  category public.opportunity_category,
  applicant_name TEXT,
  mobile TEXT,
  email TEXT,
  state TEXT,
  district TEXT,
  city TEXT,
  pin_code TEXT,
  preferred_territory TEXT,
  business_details JSONB,
  status public.application_status,
  internal_remarks TEXT,
  public_remarks TEXT,
  pending_documents JSONB,
  document_count INTEGER,
  tracking_key TEXT,
  submitted_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.current_admin_id() IS DISTINCT FROM 'admin_bootstrap_super'
     OR public.current_admin_role() IS DISTINCT FROM 'super_admin' THEN
    RAISE EXCEPTION 'Restricted: Only Bootstrap Super Admin can access full application PII and internal remarks.';
  END IF;

  RETURN QUERY
  SELECT
    a.id,
    a.application_ref_id,
    a.category,
    a.applicant_name,
    a.mobile,
    a.email,
    a.state,
    a.district,
    a.city,
    a.pin_code,
    a.preferred_territory,
    a.business_details,
    a.status,
    a.internal_remarks,
    a.public_remarks,
    a.pending_documents,
    a.document_count,
    a.tracking_key,
    a.submitted_at,
    a.updated_at
  FROM public.applications a
  ORDER BY a.submitted_at DESC;
END;
$$;

-- Restricted Super-Admin-only accessor for application_documents including storage_provider, storage_path, and data_url
CREATE OR REPLACE FUNCTION public.get_application_documents_for_super_admin(target_app_id TEXT DEFAULT NULL)
RETURNS TABLE (
  id TEXT,
  application_id TEXT,
  doc_type TEXT,
  file_name TEXT,
  mime_type TEXT,
  file_size INTEGER,
  storage_provider TEXT,
  storage_path TEXT,
  data_url TEXT,
  verified BOOLEAN,
  uploaded_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.current_admin_id() IS DISTINCT FROM 'admin_bootstrap_super'
     OR public.current_admin_role() IS DISTINCT FROM 'super_admin' THEN
    RAISE EXCEPTION 'Restricted: Only Bootstrap Super Admin can access private document storage metadata and contents.';
  END IF;

  RETURN QUERY
  SELECT
    d.id,
    d.application_id,
    d.doc_type,
    d.file_name,
    d.mime_type,
    d.file_size,
    d.storage_provider,
    d.storage_path,
    d.data_url,
    d.verified,
    d.uploaded_at
  FROM public.application_documents d
  WHERE target_app_id IS NULL OR d.application_id = target_app_id
  ORDER BY d.uploaded_at ASC;
END;
$$;

-- Restricted Super-Admin-only accessor for enquiries including contact PII (name, mobile, email)
CREATE OR REPLACE FUNCTION public.get_enquiries_for_super_admin()
RETURNS TABLE (
  id TEXT,
  name TEXT,
  mobile TEXT,
  email TEXT,
  enquiry_type TEXT,
  state TEXT,
  message TEXT,
  status public.enquiry_status,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.current_admin_id() IS DISTINCT FROM 'admin_bootstrap_super'
     OR public.current_admin_role() IS DISTINCT FROM 'super_admin' THEN
    RAISE EXCEPTION 'Restricted: Only Bootstrap Super Admin can access enquiry contact details.';
  END IF;

  RETURN QUERY
  SELECT
    e.id,
    e.name,
    e.mobile,
    e.email,
    e.enquiry_type,
    e.state,
    e.message,
    e.status,
    e.created_at
  FROM public.enquiries e
  ORDER BY e.created_at DESC;
END;
$$;

-- Restricted Super-Admin-only accessor for notifications including internal delivery detail
CREATE OR REPLACE FUNCTION public.get_notifications_for_super_admin()
RETURNS TABLE (
  id TEXT,
  channel TEXT,
  recipient_masked TEXT,
  event_type TEXT,
  application_ref_id TEXT,
  status TEXT,
  detail TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.current_admin_id() IS DISTINCT FROM 'admin_bootstrap_super'
     OR public.current_admin_role() IS DISTINCT FROM 'super_admin' THEN
    RAISE EXCEPTION 'Restricted: Only Bootstrap Super Admin can access detailed notification gateway logs.';
  END IF;

  RETURN QUERY
  SELECT
    n.id,
    n.channel,
    n.recipient_masked,
    n.event_type,
    n.application_ref_id,
    n.status,
    n.detail,
    n.created_at
  FROM public.notifications n
  ORDER BY n.created_at DESC
  LIMIT 200;
END;
$$;

-- Restricted Super-Admin-only accessor for admins including auth_user_id and firebase_uid
CREATE OR REPLACE FUNCTION public.get_admins_for_super_admin()
RETURNS TABLE (
  id TEXT,
  auth_user_id UUID,
  firebase_uid TEXT,
  email TEXT,
  display_name TEXT,
  role public.admin_role,
  active BOOLEAN,
  permissions JSONB,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.current_admin_id() IS DISTINCT FROM 'admin_bootstrap_super'
     OR public.current_admin_role() IS DISTINCT FROM 'super_admin' THEN
    RAISE EXCEPTION 'Restricted: Only Bootstrap Super Admin can access full administrator identity records.';
  END IF;

  RETURN QUERY
  SELECT
    a.id,
    a.auth_user_id,
    a.firebase_uid,
    a.email,
    a.display_name,
    a.role,
    a.active,
    a.permissions,
    a.created_at,
    a.updated_at
  FROM public.admins a
  ORDER BY a.created_at ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_bootstrap_super_admin() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.current_admin_id() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.current_admin_role() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_active_admin() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.has_admin_permission(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_territories_for_super_admin() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_applications_for_super_admin() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_application_documents_for_super_admin(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_enquiries_for_super_admin() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_notifications_for_super_admin() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_admins_for_super_admin() FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.protect_bootstrap_super_admin() TO service_role;
GRANT EXECUTE ON FUNCTION public.current_admin_id() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.current_admin_role() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_active_admin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_admin_permission(TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_territories_for_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_applications_for_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_application_documents_for_super_admin(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_enquiries_for_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_notifications_for_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admins_for_super_admin() TO authenticated;

-- -----------------------------------------------------------------------------
-- 5. Dynamically Drop ALL Existing Policies on All 14 Public Tables & Rebuild
--    Only Approved Public-Read and Exclusive Super-Admin / Permission Policies
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'admins',
        'website_settings',
        'product_categories',
        'products',
        'investment_settings',
        'states_uts',
        'territories',
        'applications',
        'application_documents',
        'application_status_history',
        'tracking_records',
        'enquiries',
        'notifications',
        'audit_logs'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END $$;

-- 5a. public.admins (Read-only self or Super Admin; excludes auth identifiers `firebase_uid` and `auth_user_id`;
--                    all writes routed strictly through verified Express API using service_role)
GRANT SELECT (
  id,
  email,
  display_name,
  role,
  active,
  permissions,
  created_at,
  updated_at
) ON public.admins TO authenticated;

CREATE POLICY "admin_read_self_or_super"
  ON public.admins FOR SELECT
  TO authenticated
  USING (
    (
      public.current_admin_id() = 'admin_bootstrap_super'
      AND public.current_admin_role() = 'super_admin'
    )
    OR (active = true AND id = public.current_admin_id())
  );

-- 5b. public.website_settings (Read-only public allowlist; all writes routed through Express API)
CREATE POLICY "public_read_website_settings"
  ON public.website_settings FOR SELECT
  TO anon, authenticated
  USING (true);

-- 5c. public.product_categories & public.products
--     (Public reads published/active only; Super Admin may read drafts/inactive; all writes routed through Express API)
CREATE POLICY "public_read_active_categories"
  ON public.product_categories FOR SELECT
  TO anon, authenticated
  USING (active = true);

CREATE POLICY "super_admin_read_all_categories"
  ON public.product_categories FOR SELECT
  TO authenticated
  USING (
    public.current_admin_id() = 'admin_bootstrap_super'
    AND public.current_admin_role() = 'super_admin'
  );

CREATE POLICY "public_read_published_products"
  ON public.products FOR SELECT
  TO anon, authenticated
  USING (status = 'published');

CREATE POLICY "super_admin_read_all_products"
  ON public.products FOR SELECT
  TO authenticated
  USING (
    public.current_admin_id() = 'admin_bootstrap_super'
    AND public.current_admin_role() = 'super_admin'
  );

-- 5d. public.investment_settings (Read-only public allowlist; all writes routed through Express API)
CREATE POLICY "public_read_investment_settings"
  ON public.investment_settings FOR SELECT
  TO anon, authenticated
  USING (true);

-- 5e. public.states_uts & public.territories (Read-only public allowlists excluding `allocated_partner`;
--                                           all writes routed through Express API)
CREATE POLICY "public_read_states_uts"
  ON public.states_uts FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "public_read_territories"
  ON public.territories FOR SELECT
  TO anon, authenticated
  USING (true);

-- 5f. public.applications
--     (Direct authenticated read excludes PII, internal_remarks, and tracking_key;
--      no direct INSERT/UPDATE/DELETE — all mutations go through verified Express API)
GRANT SELECT (
  id,
  application_ref_id,
  category,
  state,
  district,
  city,
  pin_code,
  preferred_territory,
  status,
  public_remarks,
  pending_documents,
  document_count,
  submitted_at,
  updated_at
) ON public.applications TO authenticated;

CREATE POLICY "admin_read_applications"
  ON public.applications FOR SELECT
  TO authenticated
  USING (public.has_admin_permission('view_applications'));

-- 5g. public.application_documents
--     (Direct authenticated read excludes storage_provider, storage_path, and data_url;
--      no direct INSERT/UPDATE/DELETE — document upload & verification go through Express API)
GRANT SELECT (
  id,
  application_id,
  doc_type,
  file_name,
  mime_type,
  file_size,
  verified,
  uploaded_at
) ON public.application_documents TO authenticated;

CREATE POLICY "admin_read_application_documents"
  ON public.application_documents FOR SELECT
  TO authenticated
  USING (public.has_admin_permission('view_documents'));

-- 5h. public.application_status_history (Read-only; all inserts go through Express API)
GRANT SELECT (
  id,
  application_id,
  status,
  remark,
  changed_by,
  changed_at
) ON public.application_status_history TO authenticated;

CREATE POLICY "admin_read_application_history"
  ON public.application_status_history FOR SELECT
  TO authenticated
  USING (public.has_admin_permission('view_applications'));

-- 5i. public.tracking_records (Read-only excluding `tracking_key`; all updates go through Express API)
GRANT SELECT (
  application_id,
  application_ref_id,
  category,
  state,
  district,
  status,
  public_remarks,
  pending_documents,
  timeline,
  submitted_at,
  updated_at
) ON public.tracking_records TO authenticated;

CREATE POLICY "admin_read_tracking_records"
  ON public.tracking_records FOR SELECT
  TO authenticated
  USING (public.has_admin_permission('view_applications'));

-- 5j. public.enquiries (Read-only excluding contact PII `name`, `mobile`, `email`;
--                       all status updates go through Express API)
GRANT SELECT (
  id,
  enquiry_type,
  state,
  message,
  status,
  created_at
) ON public.enquiries TO authenticated;

CREATE POLICY "admin_read_enquiries"
  ON public.enquiries FOR SELECT
  TO authenticated
  USING (public.has_admin_permission('view_enquiries'));

-- 5k. public.notifications & public.audit_logs
--     (Read-only; notifications excludes internal `detail`; audit_logs strictly Bootstrap Super Admin only)
GRANT SELECT (
  id,
  channel,
  recipient_masked,
  event_type,
  application_ref_id,
  status,
  created_at
) ON public.notifications TO authenticated;

GRANT SELECT (
  id,
  actor_email,
  action,
  target_type,
  target_id,
  summary,
  created_at
) ON public.audit_logs TO authenticated;

CREATE POLICY "admin_read_notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (public.has_admin_permission('view_notifications'));

CREATE POLICY "super_admin_read_audit_logs"
  ON public.audit_logs FOR SELECT
  TO authenticated
  USING (
    public.current_admin_id() = 'admin_bootstrap_super'
    AND public.current_admin_role() = 'super_admin'
  );

-- -----------------------------------------------------------------------------
-- 6. Private Storage Bucket & Comprehensive storage.objects Policy Audit
-- -----------------------------------------------------------------------------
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

-- Audit EVERY existing policy on storage.objects (not just name matches):
-- Drop any policy targeting partner-documents OR any PERMISSIVE policy whose USING/WITH CHECK
-- could grant access to partner-documents (missing positive bucket_id isolation, blanket true,
-- OR/NOT/negated/wildcard/regex/concatenation expressions), while preserving strictly isolated
-- policies scoped exclusively to other buckets.
-- (No EXCEPTION handler: fails visibly if executing role lacks privileges on storage.objects.)
DO $$
DECLARE
  pol RECORD;
  q_expr TEXT;
  wc_expr TEXT;
  q_safe BOOLEAN;
  wc_safe BOOLEAN;
  must_drop BOOLEAN;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname, permissive, cmd, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
  LOOP
    q_expr := lower(btrim(coalesce(pol.qual, '')));
    wc_expr := lower(btrim(coalesce(pol.with_check, '')));
    must_drop := false;

    -- Always drop policies targeting partner-documents / partner_documents by name or predicate
    IF pol.policyname ILIKE '%partner_documents%'
       OR pol.policyname ILIKE '%partner-documents%'
       OR q_expr LIKE '%partner-documents%'
       OR q_expr LIKE '%partner_documents%'
       OR wc_expr LIKE '%partner-documents%'
       OR wc_expr LIKE '%partner_documents%' THEN
      must_drop := true;
    ELSIF upper(coalesce(pol.permissive, 'PERMISSIVE')) = 'PERMISSIVE' THEN
      -- An expression is proven isolated from 'partner-documents' ONLY if it has a positive
      -- single-bucket literal or literal-only ARRAY[...] check without partner-documents,
      -- OR, NOT, <>, !=, bucket_id wildcard/regex operators, or string concatenation.
      q_safe := (
        q_expr <> ''
        AND q_expr NOT IN ('true', '(true)')
        AND q_expr NOT LIKE '%partner-documents%'
        AND q_expr NOT LIKE '%partner_documents%'
        AND q_expr NOT LIKE '%||%'
        AND q_expr !~ '(<>|!=|\mor\M|\mnot\M|bucket_id\s+(i?like|similar)\M|bucket_id\s*(!?~~\*?|!?\~\*?))'
        AND (
          q_expr ~ 'bucket_id\s*=\s*''[^'']+'''
          OR q_expr ~ 'bucket_id\s*=\s*any\s*\(\s*array\[\s*''[^'']+''(\s*::\s*text)?(\s*,\s*''[^'']+''(\s*::\s*text)?)*\s*\]'
        )
      );

      wc_safe := (
        wc_expr <> ''
        AND wc_expr NOT IN ('true', '(true)')
        AND wc_expr NOT LIKE '%partner-documents%'
        AND wc_expr NOT LIKE '%partner_documents%'
        AND wc_expr NOT LIKE '%||%'
        AND wc_expr !~ '(<>|!=|\mor\M|\mnot\M|bucket_id\s+(i?like|similar)\M|bucket_id\s*(!?~~\*?|!?\~\*?))'
        AND (
          wc_expr ~ 'bucket_id\s*=\s*''[^'']+'''
          OR wc_expr ~ 'bucket_id\s*=\s*any\s*\(\s*array\[\s*''[^'']+''(\s*::\s*text)?(\s*,\s*''[^'']+''(\s*::\s*text)?)*\s*\]'
        )
      );

      IF pol.cmd IN ('SELECT', 'DELETE') AND NOT q_safe THEN
        must_drop := true;
      ELSIF pol.cmd = 'INSERT' AND NOT wc_safe THEN
        must_drop := true;
      ELSIF pol.cmd IN ('UPDATE', 'ALL') AND (NOT q_safe OR (wc_expr <> '' AND NOT wc_safe)) THEN
        must_drop := true;
      END IF;
    END IF;

    IF must_drop THEN
      RAISE NOTICE 'Dropping storage.objects policy "%" (cmd=%, permissive=%) during partner-documents isolation audit.', pol.policyname, pol.cmd, pol.permissive;
      EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', pol.policyname, pol.schemaname, pol.tablename);
    END IF;
  END LOOP;
END $$;

CREATE POLICY "super_admin_read_partner_documents"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'partner-documents'
    AND public.current_admin_id() = 'admin_bootstrap_super'
    AND public.current_admin_role() = 'super_admin'
  );

CREATE POLICY "admin_upload_partner_documents"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'partner-documents'
    AND public.has_admin_permission('upload_documents')
    AND (
      (
        public.current_admin_id() = 'admin_bootstrap_super'
        AND public.current_admin_role() = 'super_admin'
      )
      OR name ~ '^pending/up_[a-f0-9]{32}/doc_[a-zA-Z0-9_]+\.(pdf|jpg|jpeg|png|webp)$'
    )
  );

CREATE POLICY "super_admin_update_partner_documents"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'partner-documents'
    AND public.current_admin_id() = 'admin_bootstrap_super'
    AND public.current_admin_role() = 'super_admin'
  )
  WITH CHECK (
    bucket_id = 'partner-documents'
    AND public.current_admin_id() = 'admin_bootstrap_super'
    AND public.current_admin_role() = 'super_admin'
  );

CREATE POLICY "super_admin_delete_partner_documents"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'partner-documents'
    AND public.current_admin_id() = 'admin_bootstrap_super'
    AND public.current_admin_role() = 'super_admin'
  );

COMMIT;
