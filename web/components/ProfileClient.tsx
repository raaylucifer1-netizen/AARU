"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Save } from "lucide-react";
import FounderIdCard from "@/components/FounderIdCard";
import PresenceHeartbeat from "@/components/PresenceHeartbeat";
import { isFounderEmail, getPlanLabel } from "@/lib/plans";
import type { ProfileRow, SubscriptionRow, UsageCreditsRow } from "@/lib/types";

const INDUSTRIES = [
  "Food, Beverage & FMCG",
  "Beauty, Personal Care & Cosmetics",
  "Fashion, Apparel & Lifestyle",
  "Electronics & Consumer Technology",
  "Home Appliances & Kitchen",
  "Automotive & Mobility",
  "Healthcare, Medical & Pharmaceuticals",
  "Sports, Fitness & Outdoor",
  "Home Furnishing, Furniture & Decor",
  "Baby, Kids & Toys",
  "EdTech & E-Learning",
  "FinTech & Digital Payments",
  "Real Estate & Proptech",
  "SaaS & Enterprise Software",
  "Other / Emerging Category",
];

export default function ProfileClient({
  profile,
  subscription,
  credits,
  founderVault = null,
}: {
  profile: ProfileRow;
  subscription: SubscriptionRow;
  credits: UsageCreditsRow;
  founderVault?: { hasPassword: boolean; unlocked: boolean } | null;
}) {
  const isFounder = isFounderEmail(profile.email);
  const [fullName, setFullName] = useState(profile.full_name || "");
  const [companyName, setCompanyName] = useState(profile.company_name || "");
  const [roleTitle, setRoleTitle] = useState(profile.role_title || "");
  const [targetIndustry, setTargetIndustry] = useState(profile.target_industry || "");

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg("");
    setErrorMsg("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          company_name: companyName,
          role_title: roleTitle,
          target_industry: targetIndustry,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || `Unable to save profile (HTTP ${res.status}).`);
        return;
      }
      setStatusMsg("Profile details updated securely under Supabase RLS.");
    } catch {
      setErrorMsg("Unable to reach the Studio server. Please refresh and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#050505] px-4 py-8 text-[#f5f5f7]">
      <PresenceHeartbeat enabled />
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-white hover:bg-white/5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Studio</span>
          </Link>

          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="cursor-pointer rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-[#c5c5ce] hover:bg-white/5"
            >
              Sign Out
            </button>
          </form>
        </div>

        {/* IDENTITY CARD + CONDITIONAL FOUNDER 3D ID CARD */}
        <div
          className={
            profile.system_role === "founder_admin" && founderVault
              ? "grid grid-cols-1 items-center gap-6 lg:grid-cols-[minmax(0,1fr)_auto]"
              : ""
          }
        >
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#0b0b0d] p-6">
            <div className="flex items-center gap-4">
              {profile.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatar_url}
                  alt={profile.full_name || "Avatar"}
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 rounded-full border border-white/15 object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/15 bg-white/10 text-xl font-bold text-white">
                  {(profile.full_name || profile.email || "A")[0].toUpperCase()}
                </div>
              )}
              <div>
                <h1 className="text-xl font-semibold text-white">
                  {profile.full_name || profile.email.split("@")[0]}
                </h1>
                <p className="text-sm text-[#9a9aa3]">{profile.email}</p>
                <div className="mt-1.5 flex items-center gap-2">
                  {!isFounder && (
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                      {getPlanLabel(subscription.plan_tier, profile.email)}
                    </span>
                  )}
                  <span className="text-xs text-[#7c7c86]">
                    Account: Active
                  </span>
                </div>
              </div>
            </div>

            {!isFounder && (
              <div className="rounded-xl border border-white/10 bg-[#111115] px-4 py-3 text-xs">
                <div className="text-[#8e8e98]">Remaining Quota</div>
                <div className="mt-1 font-semibold text-white">
                  {credits.simulations_remaining} Sim &bull; {credits.interviews_remaining} Chat &bull;{" "}
                  {credits.focus_groups_remaining} FG
                </div>
              </div>
            )}
          </section>

          {profile.system_role === "founder_admin" && founderVault && (
            <FounderIdCard
              fullName={profile.full_name || profile.email.split("@")[0]}
              email={profile.email}
              avatarUrl={profile.avatar_url}
              initialHasPassword={founderVault.hasPassword}
              initialUnlocked={founderVault.unlocked}
            />
          )}
        </div>

        {statusMsg && (
          <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
            {errorMsg}
          </div>
        )}

        {/* EDITABLE WORKSPACE PROFILE */}
        <section className="rounded-2xl border border-white/10 bg-[#0b0b0d] p-6">
          <h2 className="mb-4 text-base font-semibold text-white">Workspace Profile</h2>
          <form onSubmit={saveProfile} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs text-[#9a9aa3]">Full Name</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#121216] px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/35"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#9a9aa3]">Company Name</label>
              <input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. AARU Consumer Labs"
                className="w-full rounded-xl border border-white/15 bg-[#121216] px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/35"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#9a9aa3]">Role Title</label>
              <input
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="e.g. Founder / Head of Product"
                className="w-full rounded-xl border border-white/15 bg-[#121216] px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/35"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#9a9aa3]">Target Industry</label>
              <select
                value={targetIndustry}
                onChange={(e) => setTargetIndustry(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#121216] px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/35"
              >
                <option value="">Select target industry...</option>
                {INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#050505] hover:bg-[#e5e5ea] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? "Saving..." : "Save Profile"}</span>
              </button>
            </div>
          </form>
        </section>

        {/* PRIVACY & DATA GOVERNANCE CONTROLS (Privacy Policy Sec 5 & 7) */}
        <section className="rounded-2xl border border-white/10 bg-[#0b0b0d] p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                Privacy &amp; Data Sovereignty Controls
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#9a9aa3]">
                In accordance with AARU India Privacy Policy Sections 5 &amp; 7, you retain full ownership of your inputs and simulation outputs. Your account ID remains preserved for workspace integrity.
              </p>
            </div>
            <Link
              href="/privacy"
              className="shrink-0 text-xs text-[#b5b5be] underline hover:text-white"
            >
              Read Privacy Policy
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
