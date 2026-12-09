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
    <div className="flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-[440px] rounded-[24px] sm:rounded-[33px] border border-white/[0.08] bg-[rgba(17,16,15,0.45)] p-6 sm:p-8 shadow-[0_30px_90px_rgba(0,0,0,0.65)] backdrop-blur-[20px]">
        <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.18em] text-white/80">
            <span className="inline-block h-2 w-2 rounded-full bg-white" />
            <span>RESTRICTED ADMIN VAULT</span>
          </div>
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 text-[13px] font-[450] text-white/75 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Profile</span>
          </Link>
        </div>

        {/* Founder Identity Card */}
        <div className="mb-6 flex items-center gap-3.5 rounded-[16px] border border-white/10 bg-[rgba(10,7,7,0.35)] p-3.5 backdrop-blur-[17px]">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={founderName}
              referrerPolicy="no-referrer"
              className="h-11 w-11 rounded-full border border-white/25 object-cover"
            />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 font-[450] text-white">
              {(founderName || founderEmail || "F")[0].toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="truncate text-sm font-[450] text-white">{founderName}</div>
            <div className="truncate font-mono text-[11px] text-white/60">{founderEmail}</div>
            <div className="mt-1 font-mono text-[10px] tracking-widest text-white/80">
              GATE 1 CLEARED &bull; GATE 2 REQUIRED
            </div>
          </div>
        </div>

        <h1 className="flex items-center gap-2 text-[22px] font-normal tracking-[-0.02em] text-white">
          <ShieldCheck className="h-5 w-5 text-white/90" />
          <span>
            {hasPassword ? "Unlock Command Center" : "Initialize Vault Passcode"}
          </span>
        </h1>
        <p className="mt-2 text-[14px] leading-[1.45] font-[450] text-white/70">
          {hasPassword
            ? "Enter your personal encrypted founder passcode to issue a 4-hour HMAC vault session cookie."
            : "No personal vault passcode exists for this founder yet. Set a strong passcode (minimum 10 characters with letters + numbers/symbols)."}
        </p>

        {lockSeconds > 0 && (
          <div className="mt-4 flex items-center gap-2 rounded-[12px] border border-white/20 bg-white/10 px-3.5 py-2.5 font-mono text-xs text-white">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>Brute-force lock active. Retry in {lockSeconds}s.</span>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 rounded-[12px] border border-red-400/35 bg-red-500/15 px-3.5 py-2.5 text-xs text-red-200">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-[12px] font-[450] text-white/80">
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
              inputClassName="rounded-[12px] border border-white/15 bg-[rgba(10,7,7,0.45)] px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/50 disabled:opacity-50"
            />
          </div>

          {!hasPassword && (
            <div>
              <label className="mb-1.5 block text-[12px] font-[450] text-white/80">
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
          )}

          <button
            type="submit"
            disabled={submitting || lockSeconds > 0}
            className="mt-2 flex h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] bg-[#E9E9E9] px-6 text-[15px] font-[450] text-[#0A0707] transition-colors hover:bg-white disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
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
