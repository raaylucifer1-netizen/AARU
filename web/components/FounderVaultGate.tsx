"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import GoldPasswordInput from "@/components/GoldPasswordInput";

interface FounderVaultGateProps {
  founderEmail: string;
  founderName: string;
  avatarUrl: string | null;
  hasPassword: boolean;
  initialLockSeconds: number;
}

export default function FounderVaultGate({
  founderEmail,
  founderName,
  avatarUrl,
  hasPassword,
  initialLockSeconds,
}: FounderVaultGateProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [lockSeconds, setLockSeconds] = useState(initialLockSeconds);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const t = setInterval(() => {
      setLockSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [lockSeconds]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);
    try {
      const endpoint = hasPassword ? "/api/admin/vault/unlock" : "/api/admin/vault/setup";
      const payload = hasPassword ? { password } : { password, confirmPassword };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (typeof data.retryAfterSeconds === "number") {
          setLockSeconds(data.retryAfterSeconds);
        }
        setErrorMsg(data.error || "Passcode verification failed.");
        return;
      }
      router.refresh();
    } catch {
      setErrorMsg("Unable to reach Founder Vault endpoint.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[#D4AF37]/45 bg-[#080807]/95 p-8 shadow-[0_30px_90px_rgba(0,0,0,0.95),0_0_48px_rgba(212,175,55,0.12)] backdrop-blur-xl">
        <div className="mb-6 flex items-center justify-between border-b border-[#D4AF37]/20 pb-4">
          <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.2em] text-[#D4AF37]">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[#D4AF37]" />
            <span>RESTRICTED ADMIN VAULT</span>
          </div>
          <Link
            href="/profile"
            className="inline-flex items-center gap-1 text-xs text-[#9a9aa3] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Profile</span>
          </Link>
        </div>

        {/* Docked Founder Badge Summary */}
        <div className="mb-6 flex items-center gap-3.5 rounded-xl border border-[#D4AF37]/25 bg-[#100e09] p-3.5">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={founderName}
              referrerPolicy="no-referrer"
              className="h-12 w-12 rounded-full border-2 border-[#D4AF37] object-cover"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#D4AF37] bg-[#1a150b] font-bold text-[#D4AF37]">
              {(founderName || founderEmail || "F")[0].toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-white">{founderName}</div>
            <div className="truncate font-mono text-[11px] text-[#a89b6d]">{founderEmail}</div>
            <div className="mt-1 font-mono text-[9px] tracking-widest text-[#D4AF37]">
              GATE 1 CLEARED • GATE 2 REQUIRED
            </div>
          </div>
        </div>

        <h1 className="flex items-center gap-2 text-lg font-semibold text-white">
          <ShieldCheck className="h-5 w-5 text-[#D4AF37]" />
          <span>
            {hasPassword ? "Unlock Founder Command Center" : "Initialize Your Vault Passcode"}
          </span>
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-[#a2a2ac]">
          {hasPassword
            ? "Enter your personal encrypted founder passcode to issue a 4-hour HMAC vault session cookie."
            : "No personal vault passcode exists for this founder yet. Set a strong passcode (minimum 10 characters with letters + numbers/symbols)."}
        </p>

        {lockSeconds > 0 && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3.5 py-2.5 font-mono text-xs text-amber-300">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>Brute-force lock active. Retry in {lockSeconds}s.</span>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 rounded-xl border border-red-400/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="mb-1.5 block font-mono text-[11px] text-[#D4AF37]">
              {hasPassword ? "Founder Passcode" : "New Founder Passcode"}
            </label>
            <GoldPasswordInput
              autoFocus
              required
              minLength={hasPassword ? 1 : 10}
              disabled={lockSeconds > 0}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              inputClassName="rounded-xl border border-[#D4AF37]/30 bg-[#110f0a] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37] disabled:opacity-50"
            />
          </div>

          {!hasPassword && (
            <div>
              <label className="mb-1.5 block font-mono text-[11px] text-[#D4AF37]">
                Confirm Passcode
              </label>
              <GoldPasswordInput
                required
                minLength={10}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter passcode"
                inputClassName="rounded-xl border border-[#D4AF37]/30 bg-[#110f0a] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || lockSeconds > 0}
            className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#f3d97d] px-4 py-3 text-xs font-bold tracking-wide text-[#050505] transition hover:brightness-105 disabled:opacity-50"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>
              {submitting
                ? "Verifying..."
                : hasPassword
                ? "Unlock Admin Room"
                : "Encrypt & Unlock Admin Room"}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
