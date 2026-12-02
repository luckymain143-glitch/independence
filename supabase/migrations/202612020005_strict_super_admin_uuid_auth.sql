-- =============================================================================
-- INDEPENDENCE FMCG - Pan India Corporate Platform
-- Migration 0005 (Hardened Final): Strict-UUID Super Admin, Constraints & RLS
-- Target: Supabase PostgreSQL (Project: acleldqwwqnpnaguwgqk)
-- Guarantees:
--   * Idempotent & atomic (BEGIN ... COMMIT)
--   * Preserves existing admin rows, passwords, trg_admins_updated_at, and service_role APIs
--   * Verifies/validates UUID, UNIQUE, and ON DELETE SET NULL FK constraints on auth_user_id
--   * Validates existing permissions & bootstrap rows before enforcing CHECK constraints
--   * Enforces safe SECURITY DEFINER search_path & strict non-recursive RLS
--   * Revokes table & column privileges from PUBLIC/anon/authenticated before allowlist GRANT
--   * Strictly requires auth_user_id = auth.uid() (zero email-only fallback)
-- =============================================================================
BEGIN;

-- 1. Safely Ensure auth_user_id Column & Validated Constraints (UUID, UNIQUE, FK ON DELETE SET NULL)
ALTER TABLE public.admins
  ADD COLUMN IF NOT EXISTS auth_user_id UUID;

DO $$
DECLARE
  col_type TEXT;
  invalid_fk_refs INTEGER;
  has_unique BOOLEAN;
  fk_rec RECORD;
  has_valid_fk BOOLEAN := false;
BEGIN
  SELECT data_type
  INTO col_type
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'admins'
    AND column_name = 'auth_user_id';

  IF col_type IS DISTINCT FROM 'uuid' THEN
    RAISE EXCEPTION 'Expected public.admins.auth_user_id to have type uuid, found: %', coalesce(col_type, 'NULL');
  END IF;

  -- Fail safely if any existing non-null auth_user_id references a missing auth.users(id)
  SELECT COUNT(*)
  INTO invalid_fk_refs
  FROM public.admins a
  WHERE a.auth_user_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1
      FROM auth.users u
      WHERE u.id = a.auth_user_id
    );

  IF invalid_fk_refs > 0 THEN
    RAISE EXCEPTION 'Foreign key validation aborted: % public.admins row(s) have invalid auth_user_id references not found in auth.users.', invalid_fk_refs;
  END IF;

  -- Check for an existing valid, ready, non-partial, single-column UNIQUE index/constraint on auth_user_id
  SELECT EXISTS (
    SELECT 1
    FROM pg_index ix
    JOIN pg_attribute att
      ON att.attrelid = ix.indrelid
     AND att.attname = 'auth_user_id'
     AND att.attnum > 0
     AND NOT att.attisdropped
    WHERE ix.indrelid = 'public.admins'::regclass
      AND ix.indisunique = true
      AND ix.indisvalid = true
      AND ix.indisready = true
      AND ix.indpred IS NULL
      AND ix.indexprs IS NULL
      AND ix.indnatts = 1
      AND ix.indnkeyatts = 1
      AND ix.indkey[0] = att.attnum
  ) INTO has_unique;

  IF NOT has_unique THEN
    ALTER TABLE public.admins
      DROP CONSTRAINT IF EXISTS uq_admins_auth_user_id;
    DROP INDEX IF EXISTS public.uq_admins_auth_user_id;
    ALTER TABLE public.admins
      ADD CONSTRAINT uq_admins_auth_user_id UNIQUE (auth_user_id);
  END IF;

  -- Verify/validate existing single-column FK referencing auth.users(id) ON DELETE SET NULL (confdeltype = 'n')
  FOR fk_rec IN
    SELECT
      con.conname,
      con.confrelid,
      con.confdeltype,
      con.convalidated,
      ref_att.attname AS ref_col
    FROM pg_constraint con
    JOIN pg_attribute src_att
      ON src_att.attrelid = con.conrelid
     AND src_att.attnum = con.conkey[1]
    LEFT JOIN pg_attribute ref_att
      ON ref_att.attrelid = con.confrelid
     AND ref_att.attnum = con.confkey[1]
    WHERE con.conrelid = 'public.admins'::regclass
      AND con.contype = 'f'
      AND array_length(con.conkey, 1) = 1
      AND array_length(con.confkey, 1) = 1
      AND src_att.attname = 'auth_user_id'
  LOOP
    IF fk_rec.confrelid = 'auth.users'::regclass
       AND fk_rec.ref_col = 'id'
       AND fk_rec.confdeltype = 'n'
       AND NOT has_valid_fk THEN
      IF NOT fk_rec.convalidated THEN
        EXECUTE format('ALTER TABLE public.admins VALIDATE CONSTRAINT %I', fk_rec.conname);
      END IF;
      has_valid_fk := true;
    ELSE
      EXECUTE format('ALTER TABLE public.admins DROP CONSTRAINT %I', fk_rec.conname);
    END IF;
  END LOOP;

  IF NOT has_valid_fk THEN
    ALTER TABLE public.admins
      ADD CONSTRAINT fk_admins_auth_user_id
      FOREIGN KEY (auth_user_id)
      REFERENCES auth.users(id)
      ON DELETE SET NULL;
  END IF;
END $$;

-- 2. Safely Ensure permissions & Bootstrap CHECK Constraints (Validate Existing Rows Without Mutating)
ALTER TABLE public.admins
  ADD COLUMN IF NOT EXISTS permissions JSONB NOT NULL DEFAULT '[]'::jsonb;

DO $$
DECLARE
  perm_type TEXT;
  invalid_perm_count INTEGER;
  invalid_super_count INTEGER;
  perm_chk RECORD;
  norm_perm_def TEXT;
  super_chk RECORD;
  norm_super_def TEXT;
  has_valid_super_chk BOOLEAN := false;
  has_valid_super_idx BOOLEAN := false;
BEGIN
  SELECT data_type
  INTO perm_type
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'admins'
    AND column_name = 'permissions';

  IF perm_type IS DISTINCT FROM 'jsonb' THEN
    RAISE EXCEPTION 'Expected public.admins.permissions to have type jsonb, found: %', coalesce(perm_type, 'NULL');
  END IF;

  -- Validate existing rows before enforcing NOT NULL / array CHECK without altering existing permissions
  SELECT COUNT(*)
  INTO invalid_perm_count
  FROM public.admins
  WHERE permissions IS NULL
     OR jsonb_typeof(permissions) <> 'array';

  IF invalid_perm_count > 0 THEN
    RAISE EXCEPTION 'Validation failed: % existing public.admins row(s) have NULL or non-array permissions.', invalid_perm_count;
  END IF;

  ALTER TABLE public.admins
    ALTER COLUMN permissions SET DEFAULT '[]'::jsonb;
  ALTER TABLE public.admins
    ALTER COLUMN permissions SET NOT NULL;

  SELECT con.conname, con.convalidated, pg_get_constraintdef(con.oid) AS def
  INTO perm_chk
  FROM pg_constraint con
  WHERE con.conrelid = 'public.admins'::regclass
    AND con.contype = 'c'
    AND con.conname = 'chk_admins_permissions_is_array'
  LIMIT 1;

  IF perm_chk.conname IS NOT NULL THEN
    norm_perm_def := lower(
      regexp_replace(
        regexp_replace(
          regexp_replace(perm_chk.def, '\s+NOT\s+VALID\s*$', '', 'i'),
          '::\s*text\M',
          '',
          'gi'
        ),
        '\s+',
        '',
        'g'
      )
    );

    IF norm_perm_def NOT IN (
      'check((jsonb_typeof(permissions)=''array''))',
      'check(jsonb_typeof(permissions)=''array'')'
    ) THEN
      ALTER TABLE public.admins DROP CONSTRAINT chk_admins_permissions_is_array;
      ALTER TABLE public.admins
        ADD CONSTRAINT chk_admins_permissions_is_array
        CHECK (jsonb_typeof(permissions) = 'array');
    ELSIF NOT perm_chk.convalidated THEN
      ALTER TABLE public.admins VALIDATE CONSTRAINT chk_admins_permissions_is_array;
    END IF;
  ELSE
    ALTER TABLE public.admins
      ADD CONSTRAINT chk_admins_permissions_is_array
      CHECK (jsonb_typeof(permissions) = 'array');
  END IF;

  -- Validate existing rows before adding/validating single-bootstrap super_admin CHECK
  SELECT COUNT(*)
  INTO invalid_super_count
  FROM public.admins
  WHERE role = 'super_admin'
    AND id <> 'admin_bootstrap_super';

  IF invalid_super_count > 0 THEN
    RAISE EXCEPTION 'Validation failed: % secondary super_admin row(s) exist in public.admins.', invalid_super_count;
  END IF;

  FOR super_chk IN
    SELECT con.conname, con.convalidated, pg_get_constraintdef(con.oid) AS def
    FROM pg_constraint con
    WHERE con.conrelid = 'public.admins'::regclass
      AND con.contype = 'c'
      AND con.conname IN ('chk_admins_single_bootstrap_super_admin', 'chk_admins_single_bootstrap_super')
    ORDER BY (con.conname = 'chk_admins_single_bootstrap_super_admin') DESC, con.conname ASC
  LOOP
    norm_super_def := lower(
      regexp_replace(
        regexp_replace(
          regexp_replace(super_chk.def, '\s+NOT\s+VALID\s*$', '', 'i'),
          '::\s*(?:public\.)?(?:admin_role|text)\M',
          '',
          'gi'
        ),
        '\s+',
        '',
        'g'
      )
    );

    IF NOT has_valid_super_chk
       AND norm_super_def IN (
         'check(((role<>''super_admin'')or(id=''admin_bootstrap_super'')))',
         'check((role<>''super_admin'')or(id=''admin_bootstrap_super''))',
         'check(role<>''super_admin''orid=''admin_bootstrap_super'')',
         'check(((id=''admin_bootstrap_super'')or(role<>''super_admin'')))',
         'check((id=''admin_bootstrap_super'')or(role<>''super_admin''))',
         'check(id=''admin_bootstrap_super''orrole<>''super_admin'')'
       ) THEN
      IF NOT super_chk.convalidated THEN
        EXECUTE format('ALTER TABLE public.admins VALIDATE CONSTRAINT %I', super_chk.conname);
      END IF;
      has_valid_super_chk := true;
    ELSE
      EXECUTE format('ALTER TABLE public.admins DROP CONSTRAINT %I', super_chk.conname);
    END IF;
  END LOOP;

  IF NOT has_valid_super_chk THEN
    ALTER TABLE public.admins
      ADD CONSTRAINT chk_admins_single_bootstrap_super_admin
      CHECK (role <> 'super_admin' OR id = 'admin_bootstrap_super');
  END IF;

  -- Verify any existing uq_admins_single_super_admin index matches exact catalog & predicate definition
  SELECT EXISTS (
    SELECT 1
    FROM pg_index ix
    JOIN pg_class idx_cls ON idx_cls.oid = ix.indexrelid
    JOIN pg_namespace idx_ns ON idx_ns.oid = idx_cls.relnamespace
    JOIN pg_attribute att
      ON att.attrelid = ix.indrelid
     AND att.attname = 'role'
     AND att.attnum > 0
     AND NOT att.attisdropped
    WHERE idx_ns.nspname = 'public'
      AND idx_cls.relname = 'uq_admins_single_super_admin'
      AND ix.indrelid = 'public.admins'::regclass
      AND ix.indisunique = true
      AND ix.indisvalid = true
      AND ix.indisready = true
      AND ix.indpred IS NOT NULL
      AND ix.indexprs IS NULL
      AND ix.indnatts = 1
      AND ix.indnkeyatts = 1
      AND ix.indkey[0] = att.attnum
      AND lower(
        regexp_replace(
          regexp_replace(pg_get_expr(ix.indpred, ix.indrelid), '::\s*(?:public\.)?admin_role\M', '', 'gi'),
          '\s+',
          '',
          'g'
        )
      ) IN ('(role=''super_admin'')', 'role=''super_admin''')
  ) INTO has_valid_super_idx;

  IF NOT has_valid_super_idx THEN
    DROP INDEX IF EXISTS public.uq_admins_single_super_admin;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_admins_single_super_admin
  ON public.admins (role)
  WHERE role = 'super_admin';

CREATE INDEX IF NOT EXISTS idx_admins_auth_user_id
  ON public.admins (auth_user_id);

-- 3. Bind Verified Confirmed Supabase Auth UUID to admin_bootstrap_super (No Password Changes)
UPDATE public.admins a
SET auth_user_id = u.id
FROM auth.users u
WHERE a.id = 'admin_bootstrap_super'
  AND lower(a.email) = 'luckymain143@gmail.com'
  AND a.role = 'super_admin'
  AND a.active = true
  AND a.auth_user_id IS NULL
  AND u.id = 'ac64deb2-efaa-4016-8d27-5d14eb27f0a8'::uuid
  AND lower(u.email) = 'luckymain143@gmail.com'
  AND u.email_confirmed_at IS NOT NULL
  AND u.deleted_at IS NULL
  AND (u.banned_until IS NULL OR u.banned_until <= NOW());

-- Verify link inside transaction (rolls back safely on any mismatch)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.admins
    WHERE id = 'admin_bootstrap_super'
      AND lower(email) = 'luckymain143@gmail.com'
      AND role = 'super_admin'
      AND active = true
      AND auth_user_id = 'ac64deb2-efaa-4016-8d27-5d14eb27f0a8'::uuid
  ) THEN
    RAISE EXCEPTION 'Link verification failed: verify admin_bootstrap_super and Auth UUID ac64deb2-efaa-4016-8d27-5d14eb27f0a8.';
  END IF;
END $$;

-- 4. Bootstrap Super Admin & Single-Super-Admin Protection Trigger (Preserves trg_admins_updated_at)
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
      RAISE EXCEPTION 'Secondary super_admin creation or promotion is prohibited.';
    END IF;

    IF NEW.id = 'admin_bootstrap_super' AND lower(NEW.email) <> 'luckymain143@gmail.com' THEN
      RAISE EXCEPTION 'Primary super_admin email must remain luckymain143@gmail.com.';
    END IF;

    IF NEW.auth_user_id IS NOT NULL THEN
      IF NOT EXISTS (
        SELECT 1
        FROM auth.users u
        WHERE u.id = NEW.auth_user_id
          AND u.email IS NOT NULL
          AND u.deleted_at IS NULL
          AND (u.banned_until IS NULL OR u.banned_until <= NOW())
          AND lower(u.email) = lower(NEW.email)
          AND (
            (NEW.id <> 'admin_bootstrap_super' AND (u.email_confirmed_at IS NOT NULL OR u.invited_at IS NOT NULL))
            OR u.email_confirmed_at IS NOT NULL
          )
      ) THEN
        RAISE EXCEPTION 'Cannot bind admin record to unconfirmed, deleted, banned, or email-mismatched auth.users account.';
      END IF;
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.auth_user_id IS NOT NULL AND NEW.auth_user_id IS DISTINCT FROM OLD.auth_user_id THEN
    IF OLD.id = 'admin_bootstrap_super' THEN
      RAISE EXCEPTION 'Primary super_admin auth_user_id cannot be reassigned once bound.';
    ELSIF NEW.auth_user_id IS NOT NULL THEN
      RAISE EXCEPTION 'Bound admin auth_user_id cannot be reassigned.';
    ELSIF EXISTS (SELECT 1 FROM auth.users u WHERE u.id = OLD.auth_user_id) THEN
      RAISE EXCEPTION 'Bound admin auth_user_id cannot be cleared while linked auth.users account exists.';
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.id = 'admin_bootstrap_super' THEN
    IF NEW.id IS DISTINCT FROM OLD.id OR lower(NEW.email) IS DISTINCT FROM lower(OLD.email) THEN
      RAISE EXCEPTION 'Primary super_admin ID and email cannot be modified.';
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

-- 5. Hardened Security-Definer Helpers (Strict auth_user_id = auth.uid() Only; Zero Email-Only Fallback)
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
    AND a.auth_user_id IS NOT NULL
    AND a.auth_user_id = u.id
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
      a.role <> 'super_admin'
      OR a.id = 'admin_bootstrap_super'
    )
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

REVOKE ALL ON FUNCTION public.protect_bootstrap_super_admin() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.current_admin_id() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.current_admin_role() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_active_admin() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.has_admin_permission(TEXT) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.protect_bootstrap_super_admin() TO service_role;
GRANT EXECUTE ON FUNCTION public.current_admin_id() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.current_admin_role() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_active_admin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_admin_permission(TEXT) TO authenticated, service_role;

-- 6. Deterministic Privilege Reset + Dynamic Policy Cleanup on public.admins
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;

GRANT ALL PRIVILEGES ON TABLE public.admins TO service_role;
REVOKE ALL PRIVILEGES ON TABLE public.admins FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  col RECORD;
BEGIN
  FOR col IN
    SELECT a.attname AS column_name
    FROM pg_attribute a
    JOIN pg_class c ON c.oid = a.attrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname = 'admins'
      AND a.attnum > 0
      AND NOT a.attisdropped
  LOOP
    EXECUTE format('REVOKE SELECT (%I) ON public.admins FROM PUBLIC, anon, authenticated', col.column_name);
    EXECUTE format('REVOKE INSERT (%I) ON public.admins FROM PUBLIC, anon, authenticated', col.column_name);
    EXECUTE format('REVOKE UPDATE (%I) ON public.admins FROM PUBLIC, anon, authenticated', col.column_name);
    EXECUTE format('REVOKE REFERENCES (%I) ON public.admins FROM PUBLIC, anon, authenticated', col.column_name);
  END LOOP;
END $$;

GRANT SELECT (
  id, email, display_name, role, active, permissions, created_at, updated_at
) ON public.admins TO authenticated;

DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'admins'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.admins', pol.policyname);
  END LOOP;
END $$;

CREATE POLICY "admin_read_self_or_super"
  ON public.admins FOR SELECT
  TO authenticated
  USING (
    (public.current_admin_id() = 'admin_bootstrap_super' AND public.current_admin_role() = 'super_admin')
    OR (active = true AND id = public.current_admin_id())
  );

-- 7. Final Explicit Assertions (Constraints, Functions, Triggers, Privileges, Allowlist & RLS)
DO $$
DECLARE
  fn_rec RECORD;
  fn_count INTEGER := 0;
  fn_search_path TEXT;
  expected_search_path TEXT;
  rls_on BOOLEAN;
  force_rls BOOLEAN;
  pol_count INTEGER;
  has_updated_trg BOOLEAN;
  has_protect_trg BOOLEAN;
  has_auth_uid_uq_idx BOOLEAN;
  has_validated_fk BOOLEAN;
  has_validated_perm_chk BOOLEAN;
  has_validated_super_chk BOOLEAN;
  has_super_uq_idx BOOLEAN;
  auth_select_cols TEXT[];
BEGIN
  SELECT c.relrowsecurity, c.relforcerowsecurity
  INTO rls_on, force_rls
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'admins';

  IF NOT rls_on THEN
    RAISE EXCEPTION 'RLS must remain enabled on public.admins.';
  END IF;

  -- Assert valid, ready, non-partial, single-column UNIQUE index exists on public.admins(auth_user_id)
  SELECT EXISTS (
    SELECT 1
    FROM pg_index ix
    JOIN pg_attribute att
      ON att.attrelid = ix.indrelid
     AND att.attname = 'auth_user_id'
     AND att.attnum > 0
     AND NOT att.attisdropped
    WHERE ix.indrelid = 'public.admins'::regclass
      AND ix.indisunique = true
      AND ix.indisvalid = true
      AND ix.indisready = true
      AND ix.indpred IS NULL
      AND ix.indexprs IS NULL
      AND ix.indnatts = 1
      AND ix.indnkeyatts = 1
      AND ix.indkey[0] = att.attnum
  ) INTO has_auth_uid_uq_idx;

  IF NOT has_auth_uid_uq_idx THEN
    RAISE EXCEPTION 'Valid, ready, non-partial single-column UNIQUE index on public.admins(auth_user_id) is missing.';
  END IF;

  -- Assert validated auth_user_id FK -> auth.users(id) ON DELETE SET NULL
  SELECT EXISTS (
    SELECT 1
    FROM pg_constraint con
    JOIN pg_attribute src_att
      ON src_att.attrelid = con.conrelid
     AND src_att.attnum = con.conkey[1]
    JOIN pg_attribute ref_att
      ON ref_att.attrelid = con.confrelid
     AND ref_att.attnum = con.confkey[1]
    WHERE con.conrelid = 'public.admins'::regclass
      AND con.contype = 'f'
      AND con.convalidated = true
      AND con.confrelid = 'auth.users'::regclass
      AND con.confdeltype = 'n'
      AND array_length(con.conkey, 1) = 1
      AND array_length(con.confkey, 1) = 1
      AND src_att.attname = 'auth_user_id'
      AND ref_att.attname = 'id'
  ) INTO has_validated_fk;

  IF NOT has_validated_fk THEN
    RAISE EXCEPTION 'Validated auth_user_id FK to auth.users(id) ON DELETE SET NULL is missing.';
  END IF;

  -- Assert validated permissions CHECK constraint with exact canonical definition
  SELECT EXISTS (
    SELECT 1
    FROM pg_constraint con
    WHERE con.conrelid = 'public.admins'::regclass
      AND con.contype = 'c'
      AND con.conname = 'chk_admins_permissions_is_array'
      AND con.convalidated = true
      AND lower(
        regexp_replace(
          regexp_replace(pg_get_constraintdef(con.oid), '::\s*text\M', '', 'gi'),
          '\s+',
          '',
          'g'
        )
      ) IN (
        'check((jsonb_typeof(permissions)=''array''))',
        'check(jsonb_typeof(permissions)=''array'')'
      )
  ) INTO has_validated_perm_chk;

  IF NOT has_validated_perm_chk THEN
    RAISE EXCEPTION 'Validated constraint chk_admins_permissions_is_array with exact array definition is missing.';
  END IF;

  -- Assert validated bootstrap super_admin CHECK constraint (exact definition) and unique partial index properties
  SELECT EXISTS (
    SELECT 1
    FROM pg_constraint con
    WHERE con.conrelid = 'public.admins'::regclass
      AND con.contype = 'c'
      AND con.conname IN ('chk_admins_single_bootstrap_super_admin', 'chk_admins_single_bootstrap_super')
      AND con.convalidated = true
      AND lower(
        regexp_replace(
          regexp_replace(pg_get_constraintdef(con.oid), '::\s*(?:public\.)?(?:admin_role|text)\M', '', 'gi'),
          '\s+',
          '',
          'g'
        )
      ) IN (
        'check(((role<>''super_admin'')or(id=''admin_bootstrap_super'')))',
        'check((role<>''super_admin'')or(id=''admin_bootstrap_super''))',
        'check(role<>''super_admin''orid=''admin_bootstrap_super'')',
        'check(((id=''admin_bootstrap_super'')or(role<>''super_admin'')))',
        'check((id=''admin_bootstrap_super'')or(role<>''super_admin''))',
        'check(id=''admin_bootstrap_super''orrole<>''super_admin'')'
      )
  ) INTO has_validated_super_chk;

  SELECT EXISTS (
    SELECT 1
    FROM pg_index ix
    JOIN pg_class idx_cls ON idx_cls.oid = ix.indexrelid
    JOIN pg_namespace idx_ns ON idx_ns.oid = idx_cls.relnamespace
    JOIN pg_attribute att
      ON att.attrelid = ix.indrelid
     AND att.attname = 'role'
     AND att.attnum > 0
     AND NOT att.attisdropped
    WHERE idx_ns.nspname = 'public'
      AND idx_cls.relname = 'uq_admins_single_super_admin'
      AND ix.indrelid = 'public.admins'::regclass
      AND ix.indisunique = true
      AND ix.indisvalid = true
      AND ix.indisready = true
      AND ix.indpred IS NOT NULL
      AND ix.indexprs IS NULL
      AND ix.indnatts = 1
      AND ix.indnkeyatts = 1
      AND ix.indkey[0] = att.attnum
      AND lower(
        regexp_replace(
          regexp_replace(pg_get_expr(ix.indpred, ix.indrelid), '::\s*(?:public\.)?admin_role\M', '', 'gi'),
          '\s+',
          '',
          'g'
        )
      ) IN ('(role=''super_admin'')', 'role=''super_admin''')
  ) INTO has_super_uq_idx;

  IF NOT has_validated_super_chk OR NOT has_super_uq_idx THEN
    RAISE EXCEPTION 'Validated bootstrap super_admin CHECK constraint or valid partial uq_admins_single_super_admin index is missing.';
  END IF;

  -- Explicitly verify all 5 expected SECURITY DEFINER functions exist, pin exact search_path, and cannot recurse
  FOR fn_rec IN
    SELECT
      p.oid,
      p.proname,
      p.prosecdef,
      p.proconfig,
      r.rolbypassrls,
      (p.proowner = tbl.relowner) AS matches_table_owner
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    JOIN pg_roles r ON r.oid = p.proowner
    JOIN pg_class tbl ON tbl.relnamespace = n.oid AND tbl.relname = 'admins'
    WHERE n.nspname = 'public'
      AND p.proname IN (
        'protect_bootstrap_super_admin',
        'current_admin_id',
        'current_admin_role',
        'is_active_admin',
        'has_admin_permission'
      )
  LOOP
    fn_count := fn_count + 1;
    expected_search_path := CASE
      WHEN fn_rec.proname IN ('protect_bootstrap_super_admin', 'current_admin_id') THEN 'public,auth'
      ELSE 'public'
    END;

    SELECT lower(regexp_replace(substring(cfg FROM '^search_path=(.*)$'), '\s+', '', 'g'))
    INTO fn_search_path
    FROM unnest(coalesce(fn_rec.proconfig, ARRAY[]::text[])) AS cfg
    WHERE cfg LIKE 'search_path=%'
    LIMIT 1;

    IF NOT fn_rec.prosecdef OR fn_search_path IS DISTINCT FROM expected_search_path THEN
      RAISE EXCEPTION 'Function % must be SECURITY DEFINER with exact search_path=%. Found: %.', fn_rec.proname, expected_search_path, coalesce(fn_search_path, 'NULL');
    END IF;
    IF NOT fn_rec.rolbypassrls AND (force_rls OR NOT fn_rec.matches_table_owner) THEN
      RAISE EXCEPTION 'Function % owner risks RLS recursion on public.admins. Execute as postgres.', fn_rec.proname;
    END IF;
    IF has_function_privilege('anon', fn_rec.oid, 'EXECUTE') THEN
      RAISE EXCEPTION 'anon must not have EXECUTE privilege on %.', fn_rec.proname;
    END IF;
    IF NOT has_function_privilege('service_role', fn_rec.oid, 'EXECUTE') THEN
      RAISE EXCEPTION 'service_role must retain EXECUTE privilege on %.', fn_rec.proname;
    END IF;
    IF fn_rec.proname = 'protect_bootstrap_super_admin'
       AND has_function_privilege('authenticated', fn_rec.oid, 'EXECUTE') THEN
      RAISE EXCEPTION 'authenticated must not have EXECUTE privilege on protect_bootstrap_super_admin().';
    END IF;
  END LOOP;

  IF fn_count <> 5 THEN
    RAISE EXCEPTION 'Expected exactly 5 security helper/trigger functions on schema public, found %.', fn_count;
  END IF;

  -- Verify existing trg_admins_updated_at and trg_protect_bootstrap_super_admin remain enabled
  SELECT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid = 'public.admins'::regclass
      AND tgname = 'trg_admins_updated_at'
      AND tgenabled <> 'D'
      AND NOT tgisinternal
  ) INTO has_updated_trg;

  SELECT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid = 'public.admins'::regclass
      AND tgname = 'trg_protect_bootstrap_super_admin'
      AND tgenabled <> 'D'
      AND NOT tgisinternal
  ) INTO has_protect_trg;

  IF NOT has_updated_trg OR NOT has_protect_trg THEN
    RAISE EXCEPTION 'Required triggers missing or disabled on public.admins (updated_at=%, protect=%).', has_updated_trg, has_protect_trg;
  END IF;

  -- Verify single RLS policy on public.admins
  SELECT COUNT(*) INTO pol_count
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'admins'
    AND policyname = 'admin_read_self_or_super';

  IF pol_count <> 1 OR (SELECT COUNT(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = 'admins') <> 1 THEN
    RAISE EXCEPTION 'Expected only policy admin_read_self_or_super on public.admins.';
  END IF;

  -- Verify service_role retains full CRUD privileges
  IF NOT (
    has_table_privilege('service_role', 'public.admins', 'SELECT')
    AND has_table_privilege('service_role', 'public.admins', 'INSERT')
    AND has_table_privilege('service_role', 'public.admins', 'UPDATE')
    AND has_table_privilege('service_role', 'public.admins', 'DELETE')
  ) THEN
    RAISE EXCEPTION 'service_role privileges on public.admins were not preserved.';
  END IF;

  -- Verify zero anonymous access
  IF has_table_privilege('anon', 'public.admins', 'SELECT, INSERT, UPDATE, DELETE')
     OR has_column_privilege('anon', 'public.admins', 'id', 'SELECT') THEN
    RAISE EXCEPTION 'Anonymous access to public.admins is prohibited.';
  END IF;

  -- Verify authenticated has zero write privileges and exact 8-column SELECT allowlist
  IF has_table_privilege('authenticated', 'public.admins', 'INSERT, UPDATE, DELETE') THEN
    RAISE EXCEPTION 'authenticated must not have write privileges on public.admins.';
  END IF;

  SELECT array_agg(a.attname::text ORDER BY a.attname)
  INTO auth_select_cols
  FROM pg_attribute a
  WHERE a.attrelid = 'public.admins'::regclass
    AND a.attnum > 0
    AND NOT a.attisdropped
    AND has_column_privilege('authenticated', 'public.admins', a.attname, 'SELECT');

  IF auth_select_cols IS DISTINCT FROM ARRAY[
    'active',
    'created_at',
    'display_name',
    'email',
    'id',
    'permissions',
    'role',
    'updated_at'
  ]::text[] THEN
    RAISE EXCEPTION 'Unexpected authenticated SELECT allowlist on public.admins: %', auth_select_cols;
  END IF;
END $$;

-- 8. Reload PostgREST schema cache on commit
NOTIFY pgrst, 'reload schema';

COMMIT;
