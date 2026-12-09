"use client";

import React, { useState } from "react";
import { KeyRound, Lock, ShieldCheck, Unlock, X } from "lucide-react";
import GoldPasswordInput from "@/components/GoldPasswordInput";
import HoloFlipBadge from "@/components/HoloFlipBadge";
import { createClient } from "@/utils/supabase/client";

interface FounderIdCardProps {
  fullName: string;
  email: string;
  avatarUrl: string | null;
  initialHasPassword: boolean;
  initialUnlocked: boolean;
}

export default function FounderIdCard({
  fullName,
  email,
  initialHasPassword,
  initialUnlocked,
}: FounderIdCardProps) {
  const [hasPassword, setHasPassword] = useState(initialHasPassword);
  const [vaultUnlocked, setVaultUnlocked] = useState(initialUnlocked);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<"setup" | "unlock" | "change">(
    initialHasPassword ? "unlock" : "setup"
  );

  // Form states
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  async function refreshStatusAndOpen(preferredTab?: "setup" | "unlock" | "change") {
    setErrorMsg("");
    setInfoMsg("");
    setPassword("");
    setConfirmPassword("");
    setCurrentPassword("");
    setNewPassword("");

    try {
      const res = await fetch("/api/admin/vault/status", { cache: "no-store" });
      if (res.ok) {
        const st = await res.json();
        setHasPassword(Boolean(st.hasPassword));
        setVaultUnlocked(Boolean(st.unlocked));

        if (!preferredTab && st.unlocked) {
          window.location.assign("/admin");
          return;
        }
        setModalTab(preferredTab || (st.hasPassword ? "unlock" : "setup"));
        setModalOpen(true);
        return;
      }
    } catch {
      // Fallback to initial state
    }
    setModalTab(preferredTab || (hasPassword ? "unlock" : "setup"));
    setModalOpen(true);
  }

  async function handleGoogleAuth() {
    setErrorMsg("");
    setGoogleLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/admin`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: { access_type: "offline", prompt: "select_account" },
        },
      });
      if (error) {
        setErrorMsg(error.message);
        setGoogleLoading(false);
      }
    } catch {
      setErrorMsg("Unable to initiate Google authentication.");
      setGoogleLoading(false);
    }
  }

  async function handleVaultSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setSubmitting(true);

    try {
      let endpoint = "/api/admin/vault/unlock";
      let payload: Record<string, string> = { password };

      if (modalTab === "setup") {
        endpoint = "/api/admin/vault/setup";
        payload = { password, confirmPassword };
      } else if (modalTab === "change") {
        endpoint = "/api/admin/vault/change-password";
        payload = { currentPassword, newPassword, confirmPassword };
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Vault authentication failed.");
        return;
      }

      setHasPassword(true);
      setVaultUnlocked(true);

      if (modalTab === "change") {
        setInfoMsg("Personal founder passcode rotated cleanly. Entering Admin Dashboard...");
        window.location.assign("/admin");
        return;
      }

      window.location.assign("/admin");
    } catch {
      setErrorMsg("Network error communicating with Founder Vault.");
    } finally {
      setSubmitting(false);
    }
  }

  const displayName = fullName || email.split("@")[0];

  return (
    <>
      {/* COMPACT SIDE 3D HOLO FLIP FOUNDER PASS */}
      <div className="mx-auto flex w-[180px] shrink-0 flex-col items-center lg:mx-0">
        <div className="h-[225px] w-full">
          <HoloFlipBadge
            background="transparent"
            cardColor="#F2F1EC"
            holoTint="#D8CBF3"
            cardName={displayName}
            cardType="Co-Founder & Architect"
            rarity={5}
            cardNumber="AARU-L5"
            stats={[
              { label: "Clearance", value: 100 },
              { label: "Security", value: 100 },
              { label: "Privilege", value: 100 },
            ]}
            monogram="RAAY"
            size={92}
            font={{ fontSize: 14 }}
            back={{
              setName: "AARU INDIA",
              edition: "EXECUTIVE PASS",
              rarityLabel: vaultUnlocked ? "Vault Active" : "Vault Locked",
              flavour: "Level-5 Root access across 1.47 Crore Indian Consumer Personas.",
              illustrator: "AARU Studio",
            }}
            advanced={{
              lineY: 5,
              lineWidth: 80,
              lineSag: 8,
              stringLength: 20,
              autoPlay: true,
              shadowOpacity: 24,
            }}
            onCardDoubleClick={() => refreshStatusAndOpen()}
          />
        </div>

        {/* Compact Vault Trigger & Passcode Controls */}
        <div className="mt-1 flex w-full items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={() => refreshStatusAndOpen()}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[9px] font-bold tracking-wider transition ${
              vaultUnlocked
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300 hover:border-emerald-400/70 hover:bg-emerald-500/25"
                : "border-white/20 bg-white/10 text-white hover:border-white/40 hover:bg-white/20"
            }`}
          >
            {vaultUnlocked ? <Unlock className="h-2.5 w-2.5" /> : <Lock className="h-2.5 w-2.5" />}
            <span>{vaultUnlocked ? "ADMIN ROOM →" : "UNLOCK VAULT →"}</span>
          </button>

          {hasPassword && (
            <button
              type="button"
              title="Change Personal Vault Passcode"
              onClick={() => refreshStatusAndOpen("change")}
              className="cursor-pointer rounded-full border border-white/20 bg-white/10 p-1 text-white/80 transition hover:border-white/40 hover:bg-white/20 hover:text-white"
            >
              <KeyRound className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* APOGEE GLASS FOUNDER VAULT MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#080A19]/85 p-4 backdrop-blur-[24px]"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-[24px] border border-white/[0.10] bg-[rgba(17,16,15,0.68)] p-7 shadow-[0_30px_90px_rgba(0,0,0,0.85)] backdrop-blur-[30px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-sm font-[450] text-white">
                <ShieldCheck className="h-4 w-4 text-white/85" />
                <span>
                  {modalTab === "setup"
                    ? "Initialize Founder Passcode"
                    : modalTab === "change"
                    ? "Change Founder Passcode"
                    : "Authenticate Founder Passcode"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="mb-4 rounded-[12px] border border-red-400/35 bg-red-500/15 px-3.5 py-2.5 text-xs text-red-200">
                {errorMsg}
              </div>
            )}
            {infoMsg && (
              <div className="mb-4 rounded-[12px] border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-2.5 text-xs text-emerald-200">
                {infoMsg}
              </div>
            )}

            <form onSubmit={handleVaultSubmit} className="space-y-3.5">
              {modalTab === "setup" && (
                <>
                  <p className="text-xs leading-relaxed text-white/70">
                    First-time setup for <b className="text-white">{email}</b>. Create a personal encrypted passcode (minimum 10 chars, letters + numbers/symbols).
                  </p>
                  <div>
                    <label className="mb-1 block text-[11px] font-[450] text-white/75">
                      New Founder Passcode
                    </label>
                    <GoldPasswordInput
                      autoFocus
                      required
                      minLength={10}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 10 characters..."
                      inputClassName="rounded-[12px] border border-white/15 bg-[rgba(10,7,7,0.45)] px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/50"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-[450] text-white/75">
                      Confirm Passcode
                    </label>
                    <GoldPasswordInput
                      required
                      minLength={10}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter passcode"
                      inputClassName="rounded-[12px] border border-white/15 bg-[rgba(10,7,7,0.45)] px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/50"
                    />
                  </div>
                </>
              )}

              {modalTab === "unlock" && (
                <>
                  <p className="text-xs leading-relaxed text-white/70">
                    Enter personal Founder Passcode for <b className="text-white">{email}</b> to enter the Admin Dashboard.
                  </p>
                  <div>
                    <label className="mb-1 block text-[11px] font-[450] text-white/75">
                      Personal Founder Passcode
                    </label>
                    <GoldPasswordInput
                      autoFocus
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      inputClassName="rounded-[12px] border border-white/15 bg-[rgba(10,7,7,0.45)] px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/50"
                    />
                  </div>
                </>
              )}

              {modalTab === "change" && (
                <>
                  <div>
                    <label className="mb-1 block text-[11px] font-[450] text-white/75">
                      Current Passcode
                    </label>
                    <GoldPasswordInput
                      autoFocus
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      inputClassName="rounded-[12px] border border-white/15 bg-[rgba(10,7,7,0.45)] px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/50"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-[450] text-white/75">
                      New Passcode (Min 10 chars)
                    </label>
                    <GoldPasswordInput
                      required
                      minLength={10}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      inputClassName="rounded-[12px] border border-white/15 bg-[rgba(10,7,7,0.45)] px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/50"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-[450] text-white/75">
                      Confirm New Passcode
                    </label>
                    <GoldPasswordInput
                      required
                      minLength={10}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      inputClassName="rounded-[12px] border border-white/15 bg-[rgba(10,7,7,0.45)] px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/50"
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] bg-[#E9E9E9] px-4 text-[14px] font-[450] text-[#0A0707] transition-colors hover:bg-white disabled:opacity-50"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>
                  {submitting
                    ? "Verifying..."
                    : modalTab === "setup"
                    ? "Encrypt & Enter Admin Room"
                    : modalTab === "change"
                    ? "Update Passcode & Enter"
                    : "Unlock Admin Room"}
                </span>
              </button>
            </form>

            {modalTab === "unlock" && (
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-3 text-[10px] font-medium uppercase tracking-widest text-white/40">
                  <span className="h-px flex-1 bg-white/10" />
                  <span>OR</span>
                  <span className="h-px flex-1 bg-white/10" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogleAuth}
                  disabled={googleLoading}
                  className="flex h-[44px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[12px] border border-white/15 bg-white/[0.06] text-[13px] font-[450] text-white transition hover:bg-white/[0.12] disabled:opacity-60"
                >
                  <svg viewBox="0 0 48 48" className="h-4 w-4 shrink-0" aria-hidden="true">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  </svg>
                  <span>{googleLoading ? "Connecting Google..." : "Continue with Google"}</span>
                </button>

                {hasPassword && (
                  <div className="pt-1 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setModalTab("change");
                        setErrorMsg("");
                        setInfoMsg("");
                      }}
                      className="cursor-pointer text-[11px] font-[450] text-white/60 underline underline-offset-4 hover:text-white"
                    >
                      Change Founder Passcode
                    </button>
                  </div>
                )}
              </div>
            )}

            {modalTab === "change" && (
              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setModalTab("unlock");
                    setErrorMsg("");
                    setInfoMsg("");
                  }}
                  className="cursor-pointer text-[11px] font-[450] text-white/60 underline underline-offset-4 hover:text-white"
                >
                  &larr; Back to Unlock Vault
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
