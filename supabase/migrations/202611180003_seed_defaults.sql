-- =============================================================================
-- INDEPENDENCE FMCG - Pan India Corporate Platform
-- Migration 0003: Idempotent Initial Seed Data (Super Admin + 36 States/UTs)
-- Target: Supabase PostgreSQL (Project: acleldqwwqnpnaguwgqk)
-- =============================================================================

BEGIN;

-- 1. Bootstrapped Super Admin (Matches Firebase Auth Google Account)
INSERT INTO public.admins (id, email, display_name, role, active)
VALUES (
  'admin_bootstrap_super',
  'luckymain143@gmail.com',
  'Primary Super Admin',
  'super_admin',
  true
)
ON CONFLICT DO NOTHING;

-- 2. All 28 Indian States & 8 Union Territories
INSERT INTO public.states_uts (code, name, region_type) VALUES
  ('AP', 'Andhra Pradesh', 'State'),
  ('AR', 'Arunachal Pradesh', 'State'),
  ('AS', 'Assam', 'State'),
  ('BR', 'Bihar', 'State'),
  ('CG', 'Chhattisgarh', 'State'),
  ('GA', 'Goa', 'State'),
  ('GJ', 'Gujarat', 'State'),
  ('HR', 'Haryana', 'State'),
  ('HP', 'Himachal Pradesh', 'State'),
  ('JH', 'Jharkhand', 'State'),
  ('KA', 'Karnataka', 'State'),
  ('KL', 'Kerala', 'State'),
  ('MP', 'Madhya Pradesh', 'State'),
  ('MH', 'Maharashtra', 'State'),
  ('MN', 'Manipur', 'State'),
  ('ML', 'Meghalaya', 'State'),
  ('MZ', 'Mizoram', 'State'),
  ('NL', 'Nagaland', 'State'),
  ('OD', 'Odisha', 'State'),
  ('PB', 'Punjab', 'State'),
  ('RJ', 'Rajasthan', 'State'),
  ('SK', 'Sikkim', 'State'),
  ('TN', 'Tamil Nadu', 'State'),
  ('TG', 'Telangana', 'State'),
  ('TR', 'Tripura', 'State'),
  ('UP', 'Uttar Pradesh', 'State'),
  ('UK', 'Uttarakhand', 'State'),
  ('WB', 'West Bengal', 'State'),
  ('AN', 'Andaman and Nicobar Islands', 'Union Territory'),
  ('CH', 'Chandigarh', 'Union Territory'),
  ('DN', 'Dadra and Nagar Haveli and Daman and Diu', 'Union Territory'),
  ('DL', 'Delhi', 'Union Territory'),
  ('JK', 'Jammu and Kashmir', 'Union Territory'),
  ('LA', 'Ladakh', 'Union Territory'),
  ('LD', 'Lakshadweep', 'Union Territory'),
  ('PY', 'Puducherry', 'Union Territory')
ON CONFLICT DO NOTHING;

COMMIT;
