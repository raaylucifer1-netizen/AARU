-- ============================================================================
-- AARU INDIA — Founders Cryptographic Password Vault Migration
-- Stores per-founder salted scrypt hashes. Zero client-side RLS access.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.founder_admin_credentials (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    failed_attempts INT NOT NULL DEFAULT 0 CHECK (failed_attempts >= 0),
    locked_until TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Keep updated_at current automatically using hardened public.touch_updated_at()
DROP TRIGGER IF EXISTS trg_founder_admin_credentials_touch ON public.founder_admin_credentials;
CREATE TRIGGER trg_founder_admin_credentials_touch
BEFORE UPDATE ON public.founder_admin_credentials
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Strict Lockdown: Enable RLS with ZERO policies and revoke all privileges
-- from public, anon, and authenticated roles so ONLY service_role can read/write.
ALTER TABLE public.founder_admin_credentials ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.founder_admin_credentials FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.founder_admin_credentials TO service_role;
