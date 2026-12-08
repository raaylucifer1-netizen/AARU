"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Lock, Mail, Sparkles } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

function sanitizeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = useMemo(() => sanitizeNext(searchParams.get("next")), [searchParams]);

  const initialError = searchParams.get("error") || "";
  const initialMsg = searchParams.get("message") || "";

  const [mode, setMode] = useState<"signin" | "signup" | "magic">("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(initialError);
  const [infoMsg, setInfoMsg] = useState(initialMsg);

  async function handleGoogleLogin() {
    setErrorMsg("");
    setInfoMsg("");
    setGoogleLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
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
      setErrorMsg("Unable to initiate Google Sign-In. Please try again.");
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setLoading(true);

    try {
      const supabase = createClient();
      const cleanEmail = email.trim().toLowerCase();

      if (mode === "magic") {
        const { error } = await supabase.auth.signInWithOtp({
          email: cleanEmail,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
          },
        });
        if (error) {
          setErrorMsg(error.message);
        } else {
          setInfoMsg("Magic link sent. Check your inbox to enter AARU Studio.");
        }
        return;
      }

      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
            data: fullName.trim() ? { full_name: fullName.trim() } : undefined,
          },
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        if (data.session) {
          router.push(nextPath);
          router.refresh();
          return;
        }
        setInfoMsg("Account created. Confirm the verification link sent to your email.");
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      router.push(nextPath);
      router.refresh();
    } catch {
      setErrorMsg("Network error connecting to AARU authentication service.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-[430px] rounded-2xl border border-white/10 bg-[#0b0b0d]/95 p-8 shadow-[0_30px_90px_rgba(0,0,0,0.8)] backdrop-blur-xl">
      <div className="mb-6">
        <Link
          href="https://aaru-india.vercel.app"
          className="inline-flex items-center gap-2.5 text-sm font-semibold tracking-tight text-white hover:opacity-85"
        >
          <svg viewBox="0 0 31.5 48.5" width="18" height="26" fill="none" aria-hidden="true">
            <path d="M21.5 0 L21.5 19.5 L31.5 19.5 L31.5 29 L10 48.5 L10 28.5 L0.5 28.5 L0.5 18.5 Z" fill="#a8a8b2" />
            <rect x="0.5" y="18.5" width="9" height="10" fill="#ffffff" />
            <rect x="22" y="19.5" width="9.5" height="9.5" fill="#ffffff" />
          </svg>
          <span>AARU INDIA</span>
        </Link>

        <h1 className="mt-5 text-2xl font-semibold tracking-tight text-white">
          Welcome to Studio
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#9a9aa3]">
          Private tenant workspace for 14.7 Million Indian consumer personas. Your concepts and reports never leave your account.
        </p>
      </div>

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-red-400/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
          {errorMsg}
        </div>
      )}
      {infoMsg && (
        <div className="mb-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
          {infoMsg}
        </div>
      )}

      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={googleLoading || loading}
        className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#050505] transition hover:bg-[#e7e7ec] disabled:opacity-60"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
          <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
        </svg>
        <span>{googleLoading ? "Connecting to Google..." : "Continue with Google"}</span>
      </button>

      <div className="my-5 flex items-center gap-3 text-[11px] font-medium uppercase tracking-widest text-[#64646e]">
        <span className="h-px flex-1 bg-white/10" />
        <span>or email</span>
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <div className="mb-4 grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-[#060608] p-1">
        {[
          { id: "signin", label: "Sign In" },
          { id: "signup", label: "Sign Up" },
          { id: "magic", label: "Magic Link" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setMode(tab.id as "signin" | "signup" | "magic");
              setErrorMsg("");
              setInfoMsg("");
            }}
            className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition ${
              mode === tab.id ? "bg-[#191920] text-white" : "text-[#8e8e98] hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === "signup" && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#9a9aa3]">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Aarav Mehta"
              className="w-full rounded-xl border border-white/10 bg-[#121216] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-white/35"
            />
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#9a9aa3]">Work Email</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#64646e]" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="founder@company.in"
              className="w-full rounded-xl border border-white/10 bg-[#121216] py-2.5 pr-3.5 pl-10 text-sm text-white outline-none transition focus:border-white/35"
            />
          </div>
        </div>

        {mode !== "magic" && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#9a9aa3]">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#64646e]" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/10 bg-[#121216] py-2.5 pr-3.5 pl-10 text-sm text-white outline-none transition focus:border-white/35"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || googleLoading}
          className="mt-1 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15 disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" />
          <span>
            {loading
              ? "Authenticating..."
              : mode === "signup"
              ? "Create Private Workspace"
              : mode === "magic"
              ? "Send Magic Link"
              : "Sign In to Studio"}
          </span>
        </button>
      </form>

      <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-[#6e6e78]">
        <a href="https://aaru-india.vercel.app" className="inline-flex items-center gap-1.5 hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>aaru-india.vercel.app</span>
        </a>
        <div className="flex items-center gap-3">
          <Link href="/privacy" className="hover:text-white">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-white">
            Terms
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050505] px-4 py-10">
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            "radial-gradient(circle at 22% 18%, rgba(255,255,255,0.08), transparent 40%), radial-gradient(circle at 80% 82%, rgba(52,211,153,0.07), transparent 36%)",
        }}
      />
      <div className="relative z-10 flex w-full justify-center">
        <Suspense fallback={<div className="text-sm text-[#9a9aa3]">Loading sign-in...</div>}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
