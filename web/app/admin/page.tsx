import { cookies } from "next/headers";
import AdminClient from "@/components/AdminClient";
import FounderVaultGate from "@/components/FounderVaultGate";
import { FOUNDER_VAULT_COOKIE, verifyVaultToken } from "@/lib/founderCrypto";
import { createClient, createServiceRoleClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  // Layout already verified Gate 1 (authenticated + profiles.system_role === founder_admin)
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, full_name, avatar_url")
    .eq("id", user!.id)
    .maybeSingle();

  const admin = createServiceRoleClient();
  const { data: cred } = await admin
    .from("founder_admin_credentials")
    .select("user_id, locked_until")
    .eq("user_id", user!.id)
    .maybeSingle();

  const cookieStore = await cookies();
  const vaultToken = cookieStore.get(FOUNDER_VAULT_COOKIE)?.value;
  const vaultUnlocked = Boolean(cred) && verifyVaultToken(vaultToken, user!.id);

  let lockSeconds = 0;
  if (cred?.locked_until) {
    const msLeft = new Date(cred.locked_until).getTime() - Date.now();
    if (msLeft > 0) lockSeconds = Math.ceil(msLeft / 1000);
  }

  const founderEmail = profile?.email || user!.email || "";
  const founderName = profile?.full_name || founderEmail.split("@")[0];
  const avatarUrl = profile?.avatar_url || null;

  if (!vaultUnlocked) {
    return (
      <FounderVaultGate
        founderEmail={founderEmail}
        founderName={founderName}
        avatarUrl={avatarUrl}
        hasPassword={Boolean(cred)}
        initialLockSeconds={lockSeconds}
      />
    );
  }

  return (
    <AdminClient
      founderId={user!.id}
      founderEmail={founderEmail}
      founderName={founderName}
      avatarUrl={avatarUrl}
    />
  );
}
