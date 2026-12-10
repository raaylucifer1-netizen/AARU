import StudioWorkspace from "@/components/StudioWorkspace";
import { isFounderEmail } from "@/lib/plans";
import { hasElevatedEngineAccess, resolveEffectiveRole } from "@/lib/roles";
import type {
  EngineToolId,
  FocusGroupRecord,
  InterviewChatRecord,
  ProfileRow,
  SimulationRecord,
  SubscriptionRow,
  UsageCreditsRow,
} from "@/lib/types";
import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function StudioRootPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const supabase = await createClient();
  // Local JWKS claim check (avoids blocking every reload with a remote Auth network round-trip)
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub ? String(claimsData.claims.sub) : null;
  const userEmail =
    typeof claimsData?.claims?.email === "string" ? claimsData.claims.email : "";
  const userMeta = (claimsData?.claims?.user_metadata || {}) as Record<string, unknown>;
  const user = userId
    ? { id: userId, email: userEmail, user_metadata: userMeta }
    : null;

  const sp = await searchParams;
  const navParam = typeof sp.nav === "string" ? sp.nav : "adoption";
  const toolMap: Record<string, EngineToolId> = {
    simulator: "adoption",
    adoption: "adoption",
    interview: "interview",
    focus_group: "focus_group",
    database: "database",
    architecture: "two_tower",
    two_tower: "two_tower",
  };
  const initialTool: EngineToolId = toolMap[navParam] || "adoption";
  const prefillCategory = typeof sp.category === "string" ? sp.category : "";
  const prefillSub = typeof sp.sub === "string" ? sp.sub : "";

  if (!user) {
    const guestProfile: ProfileRow = {
      id: "guest",
      email: "",
      full_name: "Guest",
      avatar_url: null,
      company_name: null,
      role_title: null,
      target_industry: null,
      system_role: "user",
      is_suspended: false,
    };
    return (
      <StudioWorkspace
        isAuthenticated={false}
        profile={guestProfile}
        subscription={{ plan_tier: "free", status: "active", provider: "manual" }}
        initialCredits={{
          simulations_remaining: 2,
          interviews_remaining: 10,
          focus_groups_remaining: 1,
        }}
        initialSimulations={[]}
        initialInterviews={[]}
        initialFocusGroups={[]}
        initialTool={initialTool}
        prefillCategory={prefillCategory}
        prefillSub={prefillSub}
      />
    );
  }

  const [
    { data: profileRow },
    { data: subRow },
    { data: creditRow },
    { data: simRows },
    { data: chatRows },
    { data: fgRows },
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("user_subscriptions").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("usage_credits").select("*").eq("user_id", user.id).maybeSingle(),
    supabase
      .from("simulations")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("interview_chats")
      .select("*")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(8),
    supabase
      .from("focus_groups")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(8),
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

  const appMeta = (claimsData?.claims?.app_metadata || {}) as Record<string, unknown>;
  const profile: ProfileRow = {
    ...rawProfile,
    system_role: resolveEffectiveRole(rawProfile.system_role, appMeta.system_role),
  };

  const subscription: SubscriptionRow = subRow || {
    plan_tier: "free",
    status: "active",
    provider: "manual",
  };

  const isFounder = isFounderEmail(profile.email || user.email);
  const isUnlimited = isFounder || hasElevatedEngineAccess(profile.system_role);

  const credits: UsageCreditsRow = isUnlimited
    ? {
        simulations_remaining: 999999,
        interviews_remaining: 999999,
        focus_groups_remaining: 999999,
      }
    : creditRow || {
        simulations_remaining: 2,
        interviews_remaining: 10,
        focus_groups_remaining: 1,
      };

  return (
    <StudioWorkspace
      isAuthenticated={true}
      profile={profile}
      subscription={subscription}
      initialCredits={credits}
      initialSimulations={(simRows as SimulationRecord[]) || []}
      initialInterviews={(chatRows as InterviewChatRecord[]) || []}
      initialFocusGroups={(fgRows as FocusGroupRecord[]) || []}
      initialTool={initialTool}
      prefillCategory={prefillCategory}
      prefillSub={prefillSub}
    />
  );
}
