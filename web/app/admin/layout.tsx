import React from "react";
import { redirect } from "next/navigation";
import { isFounderEmail } from "@/lib/plans";
import { createClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

export default async function FounderAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/admin");
  }

  // Gate 1: Strict Postgres profiles.system_role + explicit Founder Email allowlist check
  const { data: profile } = await supabase
    .from("profiles")
    .select("email, system_role, is_suspended")
    .eq("id", user.id)
    .maybeSingle();

  if (
    !profile ||
    profile.system_role !== "founder_admin" ||
    profile.is_suspended ||
    !isFounderEmail(profile.email || user.email)
  ) {
    redirect("/");
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#050505] text-[#f5f5f7]">
      {/* Subtle Black-and-Gold Command Center Aura */}
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-75"
        style={{
          background:
            "radial-gradient(circle at 15% 10%, rgba(212,175,55,0.09), transparent 36%), radial-gradient(circle at 85% 90%, rgba(212,175,55,0.06), transparent 40%), linear-gradient(to bottom, rgba(212,175,55,0.03) 1px, transparent 1px), linear-gradient(to right, rgba(212,175,55,0.03) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 100% 100%, 48px 48px, 48px 48px",
        }}
      />
      <div className="relative z-10 min-h-screen">{children}</div>
    </div>
  );
}
