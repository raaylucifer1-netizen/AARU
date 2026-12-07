"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { KeyRound, Lock, ShieldCheck, Unlock, X } from "lucide-react";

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
  const cardRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);
  const rotXTo = useRef<gsap.QuickToFunc | null>(null);
  const rotYTo = useRef<gsap.QuickToFunc | null>(null);
  const swayTween = useRef<gsap.core.Tween | null>(null);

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

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    gsap.set(el, { transformPerspective: 900, transformStyle: "preserve-3d" });
    rotXTo.current = gsap.quickTo(el, "rotationX", { duration: 0.35, ease: "power3.out" });
    rotYTo.current = gsap.quickTo(el, "rotationY", { duration: 0.35, ease: "power3.out" });

    swayTween.current = gsap.to(el, {
      rotationZ: 0.75,
      y: -4,
      duration: 3.4,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
    });

    return () => {
      swayTween.current?.kill();
    };
  }, []);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    swayTween.current?.pause();
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * 18;
    const rotateX = (0.5 - py) * 16;

    rotXTo.current?.(rotateX);
    rotYTo.current?.(rotateY);

    if (glareRef.current) {
      glareRef.current.style.opacity = "1";
      glareRef.current.style.background = `radial-gradient(circle at ${px * 100}% ${py * 100}%, rgba(212, 175, 55, 0.28), rgba(255, 255, 255, 0.05) 35%, transparent 65%)`;
    }
  }

  function handleMouseLeave() {
    rotXTo.current?.(0);
    rotYTo.current?.(0);
    if (glareRef.current) {
      glareRef.current.style.opacity = "0";
    }
    swayTween.current?.resume();
  }

  async function refreshStatusAndOpen(preferredTab?: "setup" | "unlock" | "change") {
    setErrorMsg("");
    setInfoMsg("");
    setPassword("");
    setConfirmPassword("");
    setCurrentPassword("");
    setNewPassword("");

    if (cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { scale: 1 },
        {
          scale: 1.04,
          rotationY: 12,
          duration: 0.16,
          yoyo: true,
          repeat: 1,
          ease: "power2.out",
        }
      );
    }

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

  return (
    <>
      {/* 3D INTERACTIVE LANYARD FOUNDER PASS */}
      <div className="flex flex-col items-center">
        {/* Metallic Lanyard Clip */}
        <div className="flex flex-col items-center">
          <div className="h-5 w-8 rounded-t-md border border-b-0 border-[#D4AF37]/45 bg-gradient-to-b from-[#1e1a10] to-[#0b0b0d]" />
          <div className="h-2 w-12 rounded-full border border-[#D4AF37]/60 bg-[#15120a] shadow-[0_0_12px_rgba(212,175,55,0.25)]" />
        </div>

        <div
          ref={cardRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onClick={() => refreshStatusAndOpen()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              refreshStatusAndOpen();
            }
          }}
          className="group relative w-[310px] cursor-pointer select-none overflow-hidden rounded-2xl border border-[#D4AF37]/45 bg-gradient-to-br from-[#0e0d0a] via-[#050505] to-[#131008] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.9),0_0_32px_rgba(212,175,55,0.12)] transition-shadow hover:border-[#D4AF37]/80"
        >
          {/* Holographic Glare Overlay */}
          <div
            ref={glareRef}
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300"
          />

          {/* Top Security Bar */}
          <div className="relative z-10 flex items-center justify-between border-b border-[#D4AF37]/20 pb-3">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[#D4AF37] shadow-[0_0_8px_#D4AF37]" />
              <span className="font-mono text-[9px] font-semibold tracking-[0.18em] text-[#D4AF37]">
                AARU INDIA • EXECUTIVE PASS
              </span>
            </div>
            {hasPassword && (
              <button
                type="button"
                title="Change Personal Vault Passcode"
                onClick={(e) => {
                  e.stopPropagation();
                  refreshStatusAndOpen("change");
                }}
                className="rounded-md border border-[#D4AF37]/30 bg-[#15120a] p-1 text-[#D4AF37] transition hover:border-[#D4AF37] hover:bg-[#D4AF37]/15"
              >
                <KeyRound className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Center Identity */}
          <div className="relative z-10 my-4 flex items-center gap-3.5">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={fullName}
                referrerPolicy="no-referrer"
                className="h-14 w-14 shrink-0 rounded-full border-2 border-[#D4AF37] object-cover shadow-[0_0_16px_rgba(212,175,55,0.3)]"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-[#D4AF37] bg-[#18140b] text-lg font-bold text-[#D4AF37]">
                {(fullName || email || "F")[0].toUpperCase()}
              </div>
            )}

            <div className="min-w-0">
              <div className="truncate text-sm font-semibold tracking-tight text-white">
                {fullName || email.split("@")[0]}
              </div>
              <div className="font-mono text-[10px] font-medium tracking-wider text-[#D4AF37]">
                CO-FOUNDER &amp; ARCHITECT
              </div>
              <div className="mt-1 inline-block rounded border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-widest text-[#f3d97d]">
                CLEARANCE: LEVEL-5 ROOT
              </div>
            </div>
          </div>

          {/* EMV Gold Chip & Etched Laser Barcode Strip */}
          <div className="relative z-10 mt-3 flex items-center justify-between border-t border-[#D4AF37]/20 pt-3">
            <div className="flex items-center gap-2.5">
              {/* Metallic Gold Chip SVG */}
              <svg width="26" height="20" viewBox="0 0 26 20" fill="none" aria-hidden="true">
                <rect
                  x="0.75"
                  y="0.75"
                  width="24.5"
                  height="18.5"
                  rx="3.25"
                  fill="#1f190b"
                  stroke="#D4AF37"
                  strokeWidth="1.2"
                />
                <path d="M9 1V19M17 1V19M1 10H25" stroke="#D4AF37" strokeOpacity="0.55" strokeWidth="1" />
              </svg>
              {/* Simulated Laser-Etched Barcode */}
              <div className="flex h-4 items-center gap-[2px] opacity-70" aria-hidden="true">
                {[2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 2].map((w, i) => (
                  <span
                    key={i}
                    className="h-full bg-[#D4AF37]"
                    style={{ width: `${w}px` }}
                  />
                ))}
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9px] font-bold tracking-wider ${
                vaultUnlocked
                  ? "border border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                  : "border border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#f3d97d]"
              }`}
            >
              {vaultUnlocked ? (
                <>
                  <Unlock className="h-2.5 w-2.5" />
                  <span>VAULT ACTIVE</span>
                </>
              ) : (
                <>
                  <Lock className="h-2.5 w-2.5" />
                  <span>VAULT LOCKED</span>
                </>
              )}
            </span>
          </div>

          <div className="relative z-10 mt-2.5 text-center font-mono text-[10px] text-[#a89b6d] transition group-hover:text-[#f3d97d]">
            {vaultUnlocked ? "Click ID Card to Open Admin Room →" : "Click ID Card to Enter Admin Room"}
          </div>
        </div>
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
                    <input
                      autoFocus
                      type="password"
                      required
                      minLength={10}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 10 characters..."
                      className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#100f0b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[11px] text-[#D4AF37]">
                      Confirm Passcode
                    </label>
                    <input
                      type="password"
                      required
                      minLength={10}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter passcode"
                      className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#100f0b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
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
                    <input
                      autoFocus
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#100f0b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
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
                    <input
                      autoFocus
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#100f0b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[11px] text-[#D4AF37]">
                      New Passcode (Min 10 chars)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={10}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#100f0b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[11px] text-[#D4AF37]">
                      Confirm New Passcode
                    </label>
                    <input
                      type="password"
                      required
                      minLength={10}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#100f0b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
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
