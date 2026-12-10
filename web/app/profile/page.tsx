import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import ProfileClient from "@/components/ProfileClient";
import { FOUNDER_VAULT_COOKIE, verifyVaultToken } from "@/lib/founderCrypto";
import { isFounderEmail } from "@/lib/plans";
import { resolveEffectiveRole } from "@/lib/roles";
import type { ProfileRow, SubscriptionRow, UsageCreditsRow } from "@/lib/types";
import { createClient, createServiceRoleClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/profile");
  }

  const [{ data: profileRow }, { data: subRow }, { data: creditRow }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("user_subscriptions").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("usage_credits").select("*").eq("user_id", user.id).maybeSingle(),
  ]);

  const rawProfile: ProfileRow = profileRow || {
    id: user.id,
    email: user.email || "",
    full_name:
      (user.user_metadata?.full_name as string | undefined) ||
      (user.user_metadata?.name as string | undefined) ||
      null,
    avatar_url:
      (user.user_metadata?.avatar_url as string | undefined) ||
      (user.user_metadata?.picture as string | undefined) ||
      null,
    company_name: null,
    role_title: null,
    target_industry: null,
    system_role: "user",
    is_suspended: false,
  };

  if (rawProfile.is_suspended) {
    redirect("/login?error=suspended");
  }

  const profile: ProfileRow = {
    ...rawProfile,
    system_role: resolveEffectiveRole(
      rawProfile.system_role,
      user.app_metadata?.system_role
    ),
  };

  const subscription: SubscriptionRow = subRow || {
    plan_tier: "free",
    status: "active",
    provider: "manual",
  };

  const credits: UsageCreditsRow = creditRow || {
    simulations_remaining: 2,
    interviews_remaining: 10,
    focus_groups_remaining: 1,
  };

  let founderVault: { hasPassword: boolean; unlocked: boolean } | null = null;
  if (
    profile.system_role === "founder_admin" &&
    !profile.is_suspended &&
    isFounderEmail(profile.email || user.email)
  ) {
    try {
      const admin = createServiceRoleClient();
      const { data: cred } = await admin
        .from("founder_admin_credentials")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();
      const cookieStore = await cookies();
      const token = cookieStore.get(FOUNDER_VAULT_COOKIE)?.value;
      founderVault = {
        hasPassword: Boolean(cred),
        unlocked: Boolean(cred) && verifyVaultToken(token, user.id),
      };
    } catch {
      founderVault = { hasPassword: false, unlocked: false };
    }
  }

  return (
    <ProfileClient
      profile={profile}
      subscription={subscription}
      credits={credits}
      founderVault={founderVault}
    />
  );
}
