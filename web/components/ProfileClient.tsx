"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Save, ShieldAlert, Trash2 } from "lucide-react";
import FounderIdCard from "@/components/FounderIdCard";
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
  const [fullName, setFullName] = useState(profile.full_name || "");
  const [companyName, setCompanyName] = useState(profile.company_name || "");
  const [roleTitle, setRoleTitle] = useState(profile.role_title || "");
  const [targetIndustry, setTargetIndustry] = useState(profile.target_industry || "");

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [confirmMode, setConfirmMode] = useState<"data_only" | "account" | null>(null);
  const [deleting, setDeleting] = useState(false);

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

  async function handleDelete(mode: "data_only" | "account") {
    setDeleting(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch("/api/profile/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || `Deletion request failed (HTTP ${res.status}).`);
        setConfirmMode(null);
        return;
      }
      if (mode === "account") {
        window.location.href = "/login?message=" + encodeURIComponent("Account permanently deleted.");
        return;
      }
      setStatusMsg(data.message || "All simulation data removed.");
      setConfirmMode(null);
    } catch {
      setErrorMsg("Unable to reach the Studio server during deletion request.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#050505] px-4 py-8 text-[#f5f5f7]">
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
              ? "grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_auto]"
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
                  <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                    {subscription.plan_tier.replace("_", " ")}
                  </span>
                  <span className="text-xs text-[#7c7c86]">
                    Account: Active
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#111115] px-4 py-3 text-xs">
              <div className="text-[#8e8e98]">Remaining Quota</div>
              <div className="mt-1 font-semibold text-white">
                {credits.simulations_remaining} Sim &bull; {credits.interviews_remaining} Chat &bull;{" "}
                {credits.focus_groups_remaining} FG
              </div>
            </div>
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
                In accordance with AARU India Privacy Policy Sections 5 &amp; 7, you retain full ownership of your inputs and simulation outputs. Export a complete JSON copy or purge your records anytime.
              </p>
            </div>
            <Link
              href="/privacy"
              className="shrink-0 text-xs text-[#b5b5be] underline hover:text-white"
            >
              Read Privacy Policy
            </Link>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href="/api/profile/export"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export My Data (JSON)</span>
            </a>

            <button
              type="button"
              onClick={() => setConfirmMode("data_only")}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete All My Data</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmMode("account")}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-red-400/35 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-300 hover:bg-red-500/20"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Delete Account Permanently</span>
            </button>
          </div>

          {confirmMode && (
            <div className="mt-4 rounded-xl border border-red-400/35 bg-red-950/25 p-4">
              <p className="text-xs font-semibold text-red-200">
                {confirmMode === "account"
                  ? "Confirm permanent account deletion? All simulations, chats, focus groups, profile settings, and authentication login will be erased irreversibly."
                  : "Confirm deletion of all simulations, interview transcripts, and focus groups? Your login account and profile will remain intact."}
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => handleDelete(confirmMode)}
                  className="cursor-pointer rounded-full bg-red-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-600 disabled:opacity-50"
                >
                  {deleting ? "Deleting..." : "Confirm Deletion"}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmMode(null)}
                  className="cursor-pointer rounded-full border border-white/15 px-4 py-1.5 text-xs text-white hover:bg-white/5"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
