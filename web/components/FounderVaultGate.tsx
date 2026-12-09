"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import GoldPasswordInput from "@/components/GoldPasswordInput";
import { createClient } from "@/utils/supabase/client";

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
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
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
      window.location.assign("/admin");
    } catch {
      setErrorMsg("Unable to reach Founder Vault endpoint.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleVerify() {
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

        <div className="mt-4 space-y-3">
          <div className="flex items-center gap-3 text-[10px] font-medium uppercase tracking-widest text-white/40">
            <span className="h-px flex-1 bg-white/10" />
            <span>OR</span>
            <span className="h-px flex-1 bg-white/10" />
          </div>

          <button
            type="button"
            onClick={handleGoogleVerify}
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
        </div>
      </div>
    </div>
  );
}
