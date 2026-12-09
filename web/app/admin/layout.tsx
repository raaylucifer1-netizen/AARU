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
    <div className="relative min-h-screen overflow-x-hidden bg-[#080A19] text-white">
      {/* Apogee Deep Nebula Video Stage */}
      <video
        className="pointer-events-none fixed inset-0 z-0 h-full w-full object-cover"
        src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260813_092641_de52eb87-daf2-41db-92cb-7a56eae012a5.mp4"
        autoPlay
        loop
        muted
        playsInline
      />
      <div className="relative z-10 min-h-screen">{children}</div>
    </div>
  );
}
