"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Lock, ShieldCheck, Unlock, X } from "lucide-react";
import GoldPasswordInput from "@/components/GoldPasswordInput";
import HoloFlipBadge from "@/components/HoloFlipBadge";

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
  avatarUrl,
  initialHasPassword,
  initialUnlocked,
}: FounderIdCardProps) {
  const router = useRouter();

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
          router.push("/admin");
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
        setInfoMsg("Personal founder passcode rotated cleanly. Entering Admin Room...");
        setTimeout(() => {
          setModalOpen(false);
          router.push("/admin");
          router.refresh();
        }, 650);
        return;
      }

      setModalOpen(false);
      router.push("/admin");
      router.refresh();
    } catch {
      setErrorMsg("Network error communicating with Founder Vault.");
    } finally {
      setSubmitting(false);
    }
  }

  const displayName = fullName || email.split("@")[0];

  return (
    <>
      {/* 3D INTERACTIVE HOLO FLIP FOUNDER PASS */}
      <div className="mx-auto flex w-full max-w-[340px] flex-col items-center lg:w-[340px]">
        <div className="h-[410px] w-full">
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
            image={avatarUrl || undefined}
            imageFit="cover"
            size={90}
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
              lineSag: 10,
              stringLength: 26,
              autoPlay: true,
              shadowOpacity: 28,
            }}
            onCardDoubleClick={() => refreshStatusAndOpen()}
          />
        </div>

        {/* Vault Trigger & Passcode Controls */}
        <div className="mt-1 flex w-full items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => refreshStatusAndOpen()}
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[10px] font-bold tracking-wider transition ${
              vaultUnlocked
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300 hover:border-emerald-400/70 hover:bg-emerald-500/25"
                : "border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#f3d97d] hover:border-[#D4AF37]/75 hover:bg-[#D4AF37]/25"
            }`}
          >
            {vaultUnlocked ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
            <span>{vaultUnlocked ? "VAULT ACTIVE • Open Admin Room →" : "VAULT LOCKED • Enter Admin Room →"}</span>
          </button>

          {hasPassword && (
            <button
              type="button"
              title="Change Personal Vault Passcode"
              onClick={() => refreshStatusAndOpen("change")}
              className="rounded-full border border-[#D4AF37]/35 bg-[#15120a] p-1.5 text-[#D4AF37] transition hover:border-[#D4AF37] hover:bg-[#D4AF37]/15"
            >
              <KeyRound className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <p className="mt-1.5 text-center font-mono text-[10px] text-[#7a7a85]">
          Click badge to flip 3D · Hover for holo glare
        </p>
      </div>

      {/* FOUNDER VAULT MODAL (SETUP / UNLOCK / CHANGE PASSWORD) */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#D4AF37]/45 bg-[#070707] p-7 shadow-[0_30px_90px_rgba(0,0,0,0.95),0_0_50px_rgba(212,175,55,0.12)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between border-b border-[#D4AF37]/20 pb-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#f3d97d]">
                <ShieldCheck className="h-4 w-4 text-[#D4AF37]" />
                <span>
                  {modalTab === "setup"
                    ? "Initialize Founder Vault Password"
                    : modalTab === "change"
                    ? "Rotate Founder Passcode"
                    : "Authenticate Founder Passcode"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-[#8e8e98] hover:bg-white/5 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {hasPassword && (
              <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-[#D4AF37]/25 bg-[#0e0d0a] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setModalTab("unlock");
                    setErrorMsg("");
                  }}
                  className={`cursor-pointer rounded-lg py-1.5 font-mono text-[11px] font-semibold transition ${
                    modalTab === "unlock"
                      ? "bg-[#D4AF37] text-[#050505]"
                      : "text-[#a89b6d] hover:text-white"
                  }`}
                >
                  Unlock Vault
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModalTab("change");
                    setErrorMsg("");
                  }}
                  className={`cursor-pointer rounded-lg py-1.5 font-mono text-[11px] font-semibold transition ${
                    modalTab === "change"
                      ? "bg-[#D4AF37] text-[#050505]"
                      : "text-[#a89b6d] hover:text-white"
                  }`}
                >
                  Change Password
                </button>
              </div>
            )}

            {errorMsg && (
              <div className="mb-4 rounded-xl border border-red-400/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                {errorMsg}
              </div>
            )}
            {infoMsg && (
              <div className="mb-4 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
                {infoMsg}
              </div>
            )}

            <form onSubmit={handleVaultSubmit} className="space-y-3.5">
              {modalTab === "setup" && (
                <>
                  <p className="text-xs leading-relaxed text-[#a8a8b2]">
                    First-time setup for <b>{email}</b>. Create a personal encrypted passcode (minimum 10 chars, letters + numbers/symbols).
                  </p>
                  <div>
                    <label className="mb-1 block font-mono text-[11px] text-[#D4AF37]">
                      New Founder Passcode
                    </label>
                    <GoldPasswordInput
                      autoFocus
                      required
                      minLength={10}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 10 characters..."
                      inputClassName="rounded-xl border border-[#D4AF37]/30 bg-[#100f0b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[11px] text-[#D4AF37]">
                      Confirm Passcode
                    </label>
                    <GoldPasswordInput
                      required
                      minLength={10}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter passcode"
                      inputClassName="rounded-xl border border-[#D4AF37]/30 bg-[#100f0b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </>
              )}

              {modalTab === "unlock" && (
                <>
                  <p className="text-xs leading-relaxed text-[#a8a8b2]">
                    Enter personal Founder Passcode for <b>{email}</b> to unlock the isolated Admin Command Center.
                  </p>
                  <div>
                    <label className="mb-1 block font-mono text-[11px] text-[#D4AF37]">
                      Personal Founder Passcode
                    </label>
                    <GoldPasswordInput
                      autoFocus
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      inputClassName="rounded-xl border border-[#D4AF37]/30 bg-[#100f0b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </>
              )}

              {modalTab === "change" && (
                <>
                  <div>
                    <label className="mb-1 block font-mono text-[11px] text-[#D4AF37]">
                      Current Passcode
                    </label>
                    <GoldPasswordInput
                      autoFocus
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      inputClassName="rounded-xl border border-[#D4AF37]/30 bg-[#100f0b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[11px] text-[#D4AF37]">
                      New Passcode (Min 10 chars)
                    </label>
                    <GoldPasswordInput
                      required
                      minLength={10}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      inputClassName="rounded-xl border border-[#D4AF37]/30 bg-[#100f0b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[11px] text-[#D4AF37]">
                      Confirm New Passcode
                    </label>
                    <GoldPasswordInput
                      required
                      minLength={10}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      inputClassName="rounded-xl border border-[#D4AF37]/30 bg-[#100f0b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#f3d97d] px-4 py-2.5 text-xs font-bold tracking-wide text-[#050505] transition hover:brightness-105 disabled:opacity-50"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>
                  {submitting
                    ? "Verifying Cryptographic Hash..."
                    : modalTab === "setup"
                    ? "Encrypt & Enter Admin Room"
                    : modalTab === "change"
                    ? "Rotate Passcode & Unlock"
                    : "Unlock Admin Room"}
                </span>
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
