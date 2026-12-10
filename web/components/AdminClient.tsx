"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ChevronDown,
  Cpu,
  KeyRound,
  Lock,
  Menu,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import GoldPasswordInput from "@/components/GoldPasswordInput";
import PresenceHeartbeat from "@/components/PresenceHeartbeat";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, type SystemRole } from "@/lib/roles";

interface AdminUserRow {
  user_id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  company_name: string | null;
  role_title: string | null;
  system_role: SystemRole;
  is_suspended: boolean;
  is_online: boolean;
  last_seen_at: string | null;
  joined_at: string;
  plan_tier: "free" | "pro" | "business" | "enterprise" | "founder_pro";
  subscription_status: string;
  simulations_remaining: number;
  interviews_remaining: number;
  focus_groups_remaining: number;
  total_simulations: number;
  total_interviews: number;
  total_focus_groups: number;
}

interface AuditHistoryRow {
  id: string;
  actor_id: string;
  actor_email: string | null;
  actor_name: string | null;
  actor_role: SystemRole | null;
  action: string;
  category: "engine" | "moderation" | "vault" | "profile";
  metadata: Record<string, unknown>;
  created_at: string;
}

interface EngineHealthTelemetry {
  online: boolean;
  status: string;
  two_tower_loaded?: boolean;
  device?: string;
  parquet_shards_available?: number;
  total_model_parameters?: number;
  continuous_learning?: {
    total_queries_absorbed?: number;
    online_gradient_updates?: number;
    is_training_active?: boolean;
    recent_learned_concepts?: string[];
    last_loss?: number;
  };
}

interface AdminClientProps {
  founderId: string;
  founderEmail: string;
  founderName: string;
  avatarUrl: string | null;
}

const APOGEE_ANIMATIONS_CSS = `
@keyframes apogee-fade-up {
  from { opacity: 0; transform: translateY(24px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes apogee-fade-down {
  from { opacity: 0; transform: translateY(-16px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes apogee-fade-scale {
  from { opacity: 0; transform: scale(0.92); }
  to   { opacity: 1; transform: scale(1); }
}
@keyframes apogee-bar-grow {
  from { transform: scaleY(0); opacity: 0; }
  to   { transform: scaleY(1); opacity: 1; }
}
.apogee-fade-up    { animation: apogee-fade-up    0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
.apogee-fade-down  { animation: apogee-fade-down  0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
.apogee-fade-scale { animation: apogee-fade-scale 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
.apogee-bar-grow   { animation: apogee-bar-grow   0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; }
`;

function Animate({
  children,
  delay = 0,
  className = "",
  direction = "up",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  direction?: "up" | "down" | "scale";
}) {
  const map = {
    up: "apogee-fade-up",
    down: "apogee-fade-down",
    scale: "apogee-fade-scale",
  };
  return (
    <div
      className={`opacity-0 ${map[direction]} ${className}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

export default function AdminClient({
  founderId,
  founderEmail,
  founderName,
  avatarUrl,
}: AdminClientProps) {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [statusBanner, setStatusBanner] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [summary, setSummary] = useState({
    total_users: 0,
    online_users: 0,
    offline_users: 0,
    active_paid_subscriptions: 0,
    total_simulations_executed: 0,
    total_credits_circulating: 0,
    suspended_users: 0,
  });
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [logs, setLogs] = useState<AuditHistoryRow[]>([]);
  const [engineHealth, setEngineHealth] = useState<EngineHealthTelemetry | null>(null);

  // Filters
  const [searchQ, setSearchQ] = useState("");
  const [tierFilter, setTierFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [historyTab, setHistoryTab] = useState<"all" | "engine" | "moderation" | "vault" | "profile">("all");
  const [historyActionFilter, setHistoryActionFilter] = useState("all");
  const [historySearch, setHistorySearch] = useState("");

  // Custom Credit Modal State
  const [creditTarget, setCreditTarget] = useState<AdminUserRow | null>(null);
  const [customSim, setCustomSim] = useState("0");
  const [customChat, setCustomChat] = useState("0");
  const [customFg, setCustomFg] = useState("0");

  // Change Password Drawer State
  const [pwDrawerOpen, setPwDrawerOpen] = useState(false);
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confPw, setConfPw] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [retrainingMode, setRetrainingMode] = useState<"retrain" | "reset_base" | null>(null);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  const loadCommandCenter = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const qs = new URLSearchParams();
      if (searchQ.trim()) qs.set("q", searchQ.trim());
      if (tierFilter !== "all") qs.set("tier", tierFilter);
      if (statusFilter !== "all") qs.set("status", statusFilter);

      const [usersRes, healthRes] = await Promise.all([
        fetch(`/api/admin/users?${qs.toString()}`, { cache: "no-store" }),
        fetch("/api/admin/engine-health", { cache: "no-store" }),
      ]);

      if (usersRes.status === 423) {
        router.refresh();
        return;
      }

      const usersData = await usersRes.json();
      if (!usersRes.ok) {
        setErrorMsg(usersData.error || "Unable to fetch tenant directory.");
        return;
      }

      setSummary(usersData.summary);
      setUsers(usersData.users || []);
      setLogs(usersData.audit_logs || []);

      if (healthRes.ok) {
        setEngineHealth(await healthRes.json());
      }
    } catch {
      setErrorMsg("Network error loading Founders Command Center.");
    } finally {
      setLoading(false);
    }
  }, [router, searchQ, statusFilter, tierFilter]);

  useEffect(() => {
    if (!statusBanner) return;
    const t = window.setTimeout(() => setStatusBanner(""), 3500);
    return () => window.clearTimeout(t);
  }, [statusBanner]);

  useEffect(() => {
    if (!errorMsg) return;
    const t = window.setTimeout(() => setErrorMsg(""), 6000);
    return () => window.clearTimeout(t);
  }, [errorMsg]);

  useEffect(() => {
    loadCommandCenter();
  }, [loadCommandCenter]);

  async function moderateUser(targetId: string, patch: Record<string, unknown>) {
    setErrorMsg("");
    setStatusBanner("");
    const res = await fetch(`/api/admin/users/${targetId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(data.error || "Action failed.");
      return;
    }
    setStatusBanner(`Updated tenant ${targetId.slice(0, 8)} cleanly.`);
    loadCommandCenter();
  }

  async function lockAdminRoom() {
    await fetch("/api/admin/vault/lock", { method: "POST" });
    router.push("/profile");
    router.refresh();
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setPwError("");
    setPwSaving(true);
    try {
      const res = await fetch("/api/admin/vault/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: curPw,
          newPassword: newPw,
          confirmPassword: confPw,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPwError(data.error || "Failed to update founder passcode.");
        return;
      }
      setPwDrawerOpen(false);
      setCurPw("");
      setNewPw("");
      setConfPw("");
      setStatusBanner("Personal founder vault passcode updated and session cookie rotated.");
    } catch {
      setPwError("Network error communicating with Vault API.");
    } finally {
      setPwSaving(false);
    }
  }

  async function handleRetrainAction(mode: "retrain" | "reset_base") {
    setErrorMsg("");
    setStatusBanner("");
    setRetrainingMode(mode);
    try {
      const res = await fetch("/api/admin/retrain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "retrain"
            ? { mode: "retrain", personas: 30000, pairs: 40000, epochs: 6 }
            : { mode: "reset_base" }
        ),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || data.detail || `Two-Tower ${mode} failed.`);
        return;
      }
      setStatusBanner(
        data.message ||
          (mode === "reset_base"
            ? "Two-Tower Neural Net reset to base checkpoint and reloaded."
            : "Two-Tower Neural Net retrained and hot-reloaded.")
      );
      await loadCommandCenter();
    } catch {
      setErrorMsg("Network error communicating with Neural Retrain API.");
    } finally {
      setRetrainingMode(null);
    }
  }

  const growthPct =
    summary.total_users > 0
      ? ((summary.active_paid_subscriptions / summary.total_users) * 100).toFixed(1)
      : "0.0";

  const filteredLogs = logs.filter((l) => {
    if (historyTab !== "all" && l.category !== historyTab) return false;
    if (historyActionFilter !== "all" && l.action !== historyActionFilter) return false;
    if (historySearch.trim()) {
      const q = historySearch.trim().toLowerCase();
      const hay = `${l.action} ${l.actor_email || ""} ${l.actor_name || ""} ${l.actor_id} ${JSON.stringify(l.metadata || {})}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const actionOptions = Array.from(new Set(logs.map((l) => l.action))).sort();

  return (
    <>
      <PresenceHeartbeat enabled />
      <style dangerouslySetInnerHTML={{ __html: APOGEE_ANIMATIONS_CSS }} />

      {/* APOGEE TOP NAVIGATION */}
      <nav className="relative z-50 mx-auto flex w-full max-w-[1800px] items-center justify-between px-5 pt-[20px] sm:px-8 sm:pt-[30px] md:px-[82px]">
        <Animate delay={0} direction="down">
          <div className="flex items-center gap-2.5">
            <svg
              width="28"
              height="28"
              viewBox="0 0 256 256"
              fill="none"
              className="sm:h-[32px] sm:w-[32px]"
            >
              <path
                d="M 256 256 L 178 256 C 150.386 256 128 233.614 128 206 L 128 256 L 0 256 L 0 192 C 0 156.654 28.654 128 64 128 C 99.346 128 128 156.654 128 192 L 128 128 L 256 128 Z M 78 0 C 105.614 0 128 22.386 128 50 L 128 0 L 256 0 L 256 64 C 256 99.346 227.346 128 192 128 C 156.654 128 128 99.346 128 64 L 128 128 L 0 128 L 0 0 Z"
                fill="white"
              />
            </svg>
            <span className="text-[22px] leading-none font-[450] tracking-[-0.02em] text-white sm:text-[26px]">
              AARU
            </span>
          </div>
        </Animate>

        {/* Right Auth Pill (Desktop) */}
        <Animate delay={200} direction="down" className="hidden lg:block">
          <div className="flex h-[52px] items-center gap-[5px] rounded-[13px] bg-[rgba(0,0,0,0.35)] p-[3px] backdrop-blur-[17px]">
            <Link
              href="/"
              className="flex h-[46px] items-center rounded-[11px] px-6 text-[14px] leading-[14px] font-[450] text-white transition-colors hover:bg-white/5"
            >
              Studio
            </Link>
            <button
              type="button"
              onClick={() => {
                setPwError("");
                setPwDrawerOpen(true);
              }}
              className="flex h-[46px] cursor-pointer items-center rounded-[11px] px-5 text-[14px] leading-[14px] font-[450] text-white/85 transition-colors hover:bg-white/5 hover:text-white"
            >
              Passcode
            </button>
            <button
              type="button"
              onClick={lockAdminRoom}
              className="flex h-[46px] cursor-pointer items-center rounded-[11px] bg-[#E9E9E9] px-6 text-[14px] leading-[14px] font-[450] text-[#0A0707] transition-colors hover:bg-white"
            >
              Lock Vault
            </button>
          </div>
        </Animate>

        {/* Mobile Hamburger */}
        <Animate delay={100} direction="down" className="lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
            className="flex h-[44px] w-[44px] items-center justify-center rounded-[11px] bg-[rgba(10,7,7,0.35)] backdrop-blur-[17px] transition-colors hover:bg-white/10"
          >
            <div className="relative h-5 w-5">
              <Menu
                className={`absolute inset-0 h-5 w-5 text-white transition-all duration-300 ease-out ${
                  mobileMenuOpen ? "rotate-90 scale-75 opacity-0" : "rotate-0 scale-100 opacity-100"
                }`}
              />
              <X
                className={`absolute inset-0 h-5 w-5 text-white transition-all duration-300 ease-out ${
                  mobileMenuOpen ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-75 opacity-0"
                }`}
              />
            </div>
          </button>
        </Animate>
      </nav>

      {/* Mobile Menu Overlay */}
      <div
        className={`fixed inset-0 z-40 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] lg:hidden ${
          mobileMenuOpen ? "visible" : "invisible"
        }`}
      >
        <div
          onClick={() => setMobileMenuOpen(false)}
          className={`absolute inset-0 bg-[#080A19]/90 backdrop-blur-[24px] transition-opacity duration-500 ${
            mobileMenuOpen ? "opacity-100" : "opacity-0"
          }`}
        />
        <div
          className={`absolute top-[76px] right-4 left-4 origin-top rounded-[20px] border border-white/[0.06] bg-[rgba(17,16,15,0.6)] p-6 backdrop-blur-[30px] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] sm:top-[86px] sm:right-6 sm:left-6 sm:p-8 ${
            mobileMenuOpen ? "translate-y-0 scale-100 opacity-100" : "-translate-y-4 scale-[0.97] opacity-0"
          }`}
        >
          <div className="flex flex-col gap-1">
            {[
              { label: "Telemetry", href: "#overview", chevron: true },
              { label: "Neural Net", href: "#engine", chevron: false },
              { label: "Directory", href: "#directory", chevron: false },
              { label: "Audit Log", href: "#audit", chevron: false },
            ].map((item, i) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between rounded-[12px] px-4 py-4 text-[18px] font-[450] text-white/90 transition-all duration-300 hover:bg-white/[0.06] ${
                  mobileMenuOpen ? "translate-x-0 opacity-100" : "-translate-x-3 opacity-0"
                }`}
                style={{ transitionDelay: mobileMenuOpen ? `${100 + i * 50}ms` : "0ms" }}
              >
                <span>{item.label}</span>
                {item.chevron && <ChevronDown className="h-4 w-4 opacity-50" />}
              </a>
            ))}
          </div>
          <div className="my-5 h-px bg-white/10" />
          <div
            className={`flex flex-col gap-3 transition-all duration-300 ${
              mobileMenuOpen ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
            }`}
            style={{ transitionDelay: mobileMenuOpen ? "350ms" : "0ms" }}
          >
            <button
              type="button"
              onClick={lockAdminRoom}
              className="h-[50px] w-full rounded-[12px] bg-[#E9E9E9] text-[15px] font-[450] text-[#0A0707] transition-colors hover:bg-white"
            >
              Lock Vault
            </button>
            <Link
              href="/"
              className="flex h-[50px] w-full items-center justify-center rounded-[12px] border border-white/30 text-[15px] font-[450] text-white transition-colors hover:bg-white/5"
            >
              Back to Studio
            </Link>
          </div>
        </div>
      </div>

      {/* MAIN CONTAINER */}
      <div className="mx-auto w-full max-w-[1800px] space-y-10 px-5 pt-8 pb-20 sm:px-8 md:px-[82px]">
        {/* APOGEE HERO SECTION */}
        <section
          id="overview"
          className="flex flex-col gap-10 py-6 lg:flex-row lg:items-center lg:justify-between lg:gap-12"
        >
          {/* Left Copy Block */}
          <div className="max-w-[593px]">
            <Animate delay={200} direction="up">
              <div className="mb-5 inline-flex items-center gap-2.5 rounded-[11px] bg-[rgba(10,7,7,0.35)] px-3.5 py-2 backdrop-blur-[17px]">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt={founderName}
                    referrerPolicy="no-referrer"
                    className="h-6 w-6 rounded-full border border-white/25 object-cover"
                  />
                ) : (
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-[11px] font-[450] text-white">
                    {(founderName || founderEmail || "F")[0].toUpperCase()}
                  </div>
                )}
                <span className="text-[13px] font-[450] text-white/90">
                  {founderName || founderEmail.split("@")[0]} &bull; Vault Unlocked
                </span>
              </div>
            </Animate>

            <Animate delay={300} direction="up">
              <h1 className="text-[36px] leading-[0.95] font-normal text-white sm:text-[52px] md:text-[64px] lg:text-[72px]">
                ADMIN Dashboard
              </h1>
            </Animate>
          </div>

          {/* Right Apogee Glassmorphic Stat Card */}
          <Animate delay={750} direction="scale" className="mx-auto w-full max-w-[405px] lg:mx-0">
            <div className="w-full rounded-[24px] bg-[rgba(17,16,15,0.35)] p-5 pb-5 backdrop-blur-[20px] sm:rounded-[33px] sm:p-8 sm:pb-6">
              <p className="mb-3 text-[16px] leading-[20px] font-[450] text-white sm:mb-4 sm:text-[20px]">
                Simulations Executed
              </p>
              <p className="mb-2 sm:mb-3">
                <span className="text-[28px] leading-[1] font-[450] text-white sm:text-[46px]">
                  {summary.total_simulations_executed.toLocaleString("en-IN")}
                </span>
                <span className="text-[28px] leading-[1] font-[450] text-white/20 sm:text-[46px]">
                  .00
                </span>
              </p>
              <div className="flex items-center gap-[10px]">
                <span className="rounded-[6px] bg-white/20 px-[6px] py-[7px] text-[12px] leading-[14px] font-[450] text-white sm:text-[14px]">
                  +{growthPct}%
                </span>
                <span className="text-[12px] leading-[14px] font-[450] text-white/80 opacity-70 sm:text-[14px]">
                  {summary.active_paid_subscriptions} paid of {summary.total_users} accounts
                </span>
              </div>
            </div>
          </Animate>
        </section>

        {statusBanner && (
          <div className="flex items-center justify-between gap-3 rounded-[12px] border border-emerald-400/30 bg-emerald-500/15 px-4 py-3 text-[13px] font-[450] text-emerald-200 backdrop-blur-[17px]">
            <span>{statusBanner}</span>
            <button
              type="button"
              onClick={() => setStatusBanner("")}
              aria-label="Dismiss notification"
              className="cursor-pointer rounded-md p-1 text-emerald-200/75 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        {errorMsg && (
          <div className="flex items-center justify-between gap-3 rounded-[12px] border border-red-400/30 bg-red-500/15 px-4 py-3 text-[13px] font-[450] text-red-200 backdrop-blur-[17px]">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg("")}
              aria-label="Dismiss error"
              className="cursor-pointer rounded-md p-1 text-red-200/75 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* KPI OVERVIEW STRIP */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {[
            { label: "Total Accounts", value: summary.total_users },
            { label: "Paid Subscribers", value: summary.active_paid_subscriptions },
            { label: "Simulations Run", value: summary.total_simulations_executed },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-[20px] border border-white/[0.06] bg-[rgba(17,16,15,0.45)] p-5 backdrop-blur-[20px]"
            >
              <div className="text-[12px] font-[450] text-white/60">{kpi.label}</div>
              <div className="mt-2 text-[28px] leading-none font-[450] text-white">
                {kpi.value}
              </div>
            </div>
          ))}
          <div className="rounded-[20px] border border-white/[0.06] bg-[rgba(17,16,15,0.45)] p-5 backdrop-blur-[20px]">
            <div className="text-[12px] font-[450] text-white/60">Live Presence</div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-[24px] leading-none font-[450] text-emerald-300">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                {summary.online_users}
              </span>
              <span className="text-[12px] text-white/50">Online</span>
              <span className="text-white/25">&bull;</span>
              <span className="text-[18px] leading-none font-[450] text-white/75">
                {summary.offline_users}
              </span>
              <span className="text-[12px] text-white/50">Offline</span>
            </div>
          </div>
          <div className="rounded-[20px] border border-white/[0.06] bg-[rgba(17,16,15,0.45)] p-5 backdrop-blur-[20px]">
            <div className="text-[12px] font-[450] text-white/60">FastAPI AI Engine</div>
            <div className="mt-3 flex items-center gap-2 text-[15px] font-[450]">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  engineHealth?.online
                    ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                    : "bg-red-400 shadow-[0_0_8px_#f87171]"
                }`}
              />
              <span className={engineHealth?.online ? "text-white" : "text-red-300"}>
                {engineHealth?.online ? "ONLINE" : "OFFLINE"}
              </span>
            </div>
          </div>
        </section>

        {/* NEURAL ENGINE & CONTINUOUS LEARNING */}
        <section
          id="engine"
          className="rounded-[24px] border border-white/[0.06] bg-[rgba(17,16,15,0.45)] p-6 backdrop-blur-[20px] sm:rounded-[33px] sm:p-8"
        >
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-[18px] font-[450] text-white">
              <Cpu className="h-5 w-5 text-white/80" />
              <span>Two-Tower Neural Net &amp; Continuous Learning</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={retrainingMode !== null}
                onClick={() => handleRetrainAction("reset_base")}
                className="inline-flex h-[40px] cursor-pointer items-center gap-1.5 rounded-[11px] border border-white/25 px-4 text-[13px] font-[450] text-white transition-colors hover:bg-white/10 disabled:opacity-50"
              >
                <RotateCcw
                  className={`h-3.5 w-3.5 ${retrainingMode === "reset_base" ? "animate-spin" : ""}`}
                />
                <span>{retrainingMode === "reset_base" ? "Resetting..." : "Reset Base Weights"}</span>
              </button>
              <button
                type="button"
                disabled={retrainingMode !== null}
                onClick={() => handleRetrainAction("retrain")}
                className="inline-flex h-[40px] cursor-pointer items-center gap-1.5 rounded-[11px] bg-[#E9E9E9] px-4 text-[13px] font-[450] text-[#0A0707] transition-colors hover:bg-white disabled:opacity-50"
              >
                <Sparkles
                  className={`h-3.5 w-3.5 ${retrainingMode === "retrain" ? "animate-pulse" : ""}`}
                />
                <span>{retrainingMode === "retrain" ? "Retraining..." : "Retrain Two-Tower"}</span>
              </button>
              <button
                type="button"
                onClick={loadCommandCenter}
                className="inline-flex h-[40px] cursor-pointer items-center gap-1.5 rounded-[11px] border border-white/20 px-4 text-[13px] font-[450] text-white/85 transition-colors hover:bg-white/10"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
            {[
              {
                label: "Two-Tower Weights",
                val: `${engineHealth?.two_tower_loaded ? "LOADED" : "UNAVAILABLE"} (${
                  engineHealth?.device || "—"
                })`,
              },
              {
                label: "Model Params",
                val: engineHealth?.total_model_parameters?.toLocaleString("en-IN") ?? "—",
              },
              {
                label: "DuckDB Shards",
                val: `${engineHealth?.parquet_shards_available ?? 0} Shards`,
              },
              {
                label: "Queries Absorbed",
                val: engineHealth?.continuous_learning?.total_queries_absorbed ?? 0,
              },
              {
                label: "Online Grad Updates",
                val: engineHealth?.continuous_learning?.online_gradient_updates ?? 0,
              },
              {
                label: "Last Replay Loss",
                val: engineHealth?.continuous_learning?.last_loss ?? 0,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-[14px] border border-white/[0.06] bg-[rgba(10,7,7,0.35)] p-3.5"
              >
                <div className="text-[11px] text-white/55">{item.label}</div>
                <div className="mt-1.5 font-mono text-[13px] font-[450] text-white">{item.val}</div>
              </div>
            ))}
          </div>

          {(engineHealth?.continuous_learning?.recent_learned_concepts || []).length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-[12px]">
              <span className="text-white/60">Recent Learned Concepts:</span>
              {engineHealth?.continuous_learning?.recent_learned_concepts?.map((c, idx) => (
                <span
                  key={idx}
                  className="rounded-[6px] bg-white/15 px-2.5 py-1 text-[11px] font-[450] text-white"
                >
                  {c}
                </span>
              ))}
            </div>
          )}
        </section>

        {/* USER & SUBSCRIPTION CONTROL TABLE */}
        <section
          id="directory"
          className="rounded-[24px] border border-white/[0.06] bg-[rgba(17,16,15,0.45)] p-6 backdrop-blur-[20px] sm:rounded-[33px] sm:p-8"
        >
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-[18px] font-[450] text-white">
              User Accounts, Quotas &amp; Subscription Controls
            </h2>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-white/50" />
                <input
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Search name, email, company..."
                  className="rounded-[11px] border border-white/15 bg-[rgba(10,7,7,0.4)] py-2 pr-3 pl-8 text-xs text-white outline-none placeholder:text-white/40 focus:border-white/45"
                />
              </div>

              <select
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value)}
                className="rounded-[11px] border border-white/15 bg-[#0e101c] px-3 py-2 text-xs text-white outline-none"
              >
                <option value="all">All Plans</option>
                <option value="free">Free</option>
                <option value="pro">Pro</option>
                <option value="business">Business</option>
                <option value="enterprise">Enterprise</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-[11px] border border-white/15 bg-[#0e101c] px-3 py-2 text-xs text-white outline-none"
              >
                <option value="all">All Status</option>
                <option value="online">Online Now</option>
                <option value="offline">Offline</option>
                <option value="active">Active (Not Suspended)</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <p className="py-6 text-xs text-white/60">Loading tenant directory...</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-[11px] uppercase tracking-wider text-white/50">
                  <tr>
                    <th className="py-3 pr-3 font-[450]">Account</th>
                    <th className="py-3 pr-3 font-[450]">Role &amp; Status</th>
                    <th className="py-3 pr-3 font-[450]">Subscription Tier</th>
                    <th className="py-3 pr-3 font-[450]">Credits (Sim / Chat / FG)</th>
                    <th className="py-3 pr-3 font-[450]">Usage</th>
                    <th className="py-3 font-[450]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {users.map((u) => {
                    const isSelf = u.user_id === founderId;
                    const isWhitelistedFounder =
                      u.email.toLowerCase() === "raaylucifer1@gmail.com" ||
                      u.email.toLowerCase() === "kumarikashish627@gmail.com";
                    return (
                      <tr key={u.user_id} className="hover:bg-white/[0.03]">
                        <td className="py-3.5 pr-3">
                          <div className="flex items-center gap-2 font-[450] text-white">
                            <span
                              title={u.is_online ? "Online now" : "Offline"}
                              className={`h-2 w-2 shrink-0 rounded-full ${
                                u.is_suspended
                                  ? "bg-red-400"
                                  : u.is_online
                                  ? "bg-emerald-400 shadow-[0_0_6px_#34d399]"
                                  : "bg-white/25"
                              }`}
                            />
                            <span>{u.email}</span>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-white/50">
                            <span>
                              {u.full_name || "—"} {u.company_name ? `• ${u.company_name}` : ""}
                            </span>
                            <span>&bull;</span>
                            <span className={u.is_online ? "text-emerald-300" : "text-white/40"}>
                              {u.is_online
                                ? "Online now"
                                : u.last_seen_at
                                ? `Offline (${String(u.last_seen_at).slice(0, 16).replace("T", " ")})`
                                : "Offline"}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 pr-3">
                          <select
                            disabled={isSelf}
                            value={u.system_role}
                            onChange={(e) =>
                              moderateUser(u.user_id, { system_role: e.target.value })
                            }
                            className="rounded-[8px] border border-white/15 bg-[#0e101c] px-2 py-1 text-[11px] text-white disabled:opacity-60"
                          >
                            <option value="user">User (Level 1)</option>
                            <option value="work">Work (Level 2)</option>
                            <option value="manager">Manager (Level 3)</option>
                            {isWhitelistedFounder && (
                              <option value="founder_admin">Founder (Level 4)</option>
                            )}
                          </select>
                          <div className="mt-1 text-[10px] text-white/45">
                            {ROLE_DESCRIPTIONS[u.system_role] || ROLE_LABELS[u.system_role]}
                          </div>
                          <div
                            className={`mt-0.5 font-mono text-[10px] ${
                              u.is_suspended ? "text-red-300" : "text-emerald-300"
                            }`}
                          >
                            {u.is_suspended ? "SUSPENDED" : "ACTIVE"}
                          </div>
                        </td>
                        <td className="py-3.5 pr-3">
                          {isWhitelistedFounder ? (
                            <span className="text-xs text-white/35">—</span>
                          ) : (
                            <select
                              value={u.plan_tier === "founder_pro" ? "pro" : u.plan_tier}
                              onChange={(e) =>
                                moderateUser(u.user_id, { plan_tier: e.target.value })
                              }
                              className="rounded-[8px] border border-white/15 bg-[#0e101c] px-2 py-1 text-xs text-white"
                            >
                              <option value="free">Free (2 sim)</option>
                              <option value="pro">Pro (25 sim)</option>
                              <option value="business">Business (100 sim)</option>
                              <option value="enterprise">Enterprise (500 sim)</option>
                            </select>
                          )}
                        </td>
                        <td className="py-3.5 pr-3 font-mono text-white">
                          {isWhitelistedFounder
                            ? "—"
                            : `${u.simulations_remaining} / ${u.interviews_remaining} / ${u.focus_groups_remaining}`}
                        </td>
                        <td className="py-3.5 pr-3 font-mono text-[11px] text-white/60">
                          {u.total_simulations} sim &bull; {u.total_interviews} chat &bull;{" "}
                          {u.total_focus_groups} fg
                        </td>
                        <td className="py-3.5">
                          <div className="flex flex-wrap gap-1.5">
                            {[10, 50, 500].map((amt) => (
                              <button
                                key={amt}
                                type="button"
                                onClick={() =>
                                  moderateUser(u.user_id, {
                                    add_simulations: amt,
                                    add_interviews: amt * 2,
                                    add_focus_groups: Math.max(1, Math.floor(amt / 5)),
                                  })
                                }
                                className="cursor-pointer rounded-[8px] border border-white/20 px-2.5 py-1 font-mono text-[10px] text-white/90 transition-colors hover:bg-white/10"
                              >
                                +{amt}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                setCreditTarget(u);
                                setCustomSim(String(u.simulations_remaining));
                                setCustomChat(String(u.interviews_remaining));
                                setCustomFg(String(u.focus_groups_remaining));
                              }}
                              className="cursor-pointer rounded-[8px] border border-white/20 px-2.5 py-1 text-[10px] text-white transition-colors hover:bg-white/10"
                            >
                              Custom
                            </button>
                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() =>
                                  moderateUser(u.user_id, { is_suspended: !u.is_suspended })
                                }
                                className={`cursor-pointer rounded-[8px] border px-2.5 py-1 text-[10px] font-[450] transition-colors ${
                                  u.is_suspended
                                    ? "border-emerald-400/35 text-emerald-300 hover:bg-emerald-500/15"
                                    : "border-red-400/35 text-red-300 hover:bg-red-500/15"
                                }`}
                              >
                                {u.is_suspended ? "Unsuspend" : "Suspend"}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* IMMUTABLE ADMIN SECURITY & WEB-WIDE WORK HISTORY FEED */}
        <section
          id="audit"
          className="rounded-[24px] border border-white/[0.06] bg-[rgba(17,16,15,0.45)] p-6 backdrop-blur-[20px] sm:rounded-[33px] sm:p-8"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-[18px] font-[450] text-white">
              <Activity className="h-5 w-5 text-white/80" />
              <span>Security &amp; Web-Wide Work History</span>
              <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 font-mono text-[11px] text-white/75">
                {filteredLogs.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-white/50" />
                <input
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Filter by email, product, action..."
                  className="rounded-[11px] border border-white/15 bg-[rgba(10,7,7,0.4)] py-2 pr-3 pl-8 text-xs text-white outline-none placeholder:text-white/40 focus:border-white/45"
                />
              </div>

              <select
                value={historyActionFilter}
                onChange={(e) => setHistoryActionFilter(e.target.value)}
                className="rounded-[11px] border border-white/15 bg-[#0e101c] px-3 py-2 text-xs text-white outline-none"
              >
                <option value="all">All Work Types</option>
                {actionOptions.map((act) => (
                  <option key={act} value={act}>
                    {act}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* SEGREGATION TAB BOX */}
          <div className="mb-4 flex flex-wrap gap-1.5 rounded-[14px] border border-white/10 bg-[rgba(10,7,7,0.4)] p-1.5">
            {(
              [
                { id: "all", label: "All History" },
                { id: "engine", label: "AI & Simulations" },
                { id: "moderation", label: "User Moderation" },
                { id: "vault", label: "Vault & Neural Net" },
                { id: "profile", label: "Profiles & Accounts" },
              ] as const
            ).map((tab) => {
              const active = historyTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setHistoryTab(tab.id);
                    setHistoryActionFilter("all");
                  }}
                  className={`cursor-pointer rounded-[10px] px-3 py-1.5 text-xs font-[450] transition-colors ${
                    active
                      ? "bg-[#E9E9E9] text-[#0A0707]"
                      : "text-white/70 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="max-h-80 space-y-1.5 overflow-y-auto font-mono text-[11px] text-white/65">
            {filteredLogs.length === 0 ? (
              <div className="py-6 text-center text-xs text-white/45">
                No matching work or audit events found for this filter.
              </div>
            ) : (
              filteredLogs.map((l) => {
                const badgeStyle =
                  l.category === "engine"
                    ? "border-sky-400/30 bg-sky-500/15 text-sky-200"
                    : l.category === "moderation"
                    ? "border-amber-400/30 bg-amber-500/15 text-amber-200"
                    : l.category === "vault"
                    ? "border-purple-400/30 bg-purple-500/15 text-purple-200"
                    : "border-emerald-400/30 bg-emerald-500/15 text-emerald-200";
                return (
                  <div
                    key={l.id}
                    className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] py-2.5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-[6px] border px-2 py-0.5 text-[10px] uppercase ${badgeStyle}`}
                      >
                        {l.category}
                      </span>
                      <b className="font-[450] text-white">{l.action}</b>
                      <span className="text-white/45">&bull;</span>
                      <span className="text-white/80">
                        {l.actor_email || l.actor_name || l.actor_id.slice(0, 8)}
                      </span>
                      {l.actor_role && (
                        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] uppercase text-white/70">
                          {ROLE_LABELS[l.actor_role]}
                        </span>
                      )}
                      <span className="text-white/45">&bull;</span>
                      <code className="text-white/65">{JSON.stringify(l.metadata)}</code>
                    </div>
                    <span className="text-[10px] text-white/45">
                      {l.created_at.slice(0, 19).replace("T", " ")}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* CUSTOM CREDIT MODAL */}
      {creditTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#080A19]/80 p-4 backdrop-blur-[24px]"
          onClick={() => setCreditTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-[24px] border border-white/10 bg-[rgba(17,16,15,0.85)] p-6 backdrop-blur-[30px]"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-[16px] font-[450] text-white">
              Set Credits for {creditTarget.email}
            </h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block text-white/70">Simulations Remaining</label>
                <input
                  type="number"
                  min={0}
                  value={customSim}
                  onChange={(e) => setCustomSim(e.target.value)}
                  className="w-full rounded-[12px] border border-white/15 bg-[rgba(10,7,7,0.5)] px-3 py-2 text-white outline-none focus:border-white/50"
                />
              </div>
              <div>
                <label className="mb-1 block text-white/70">Interviews Remaining</label>
                <input
                  type="number"
                  min={0}
                  value={customChat}
                  onChange={(e) => setCustomChat(e.target.value)}
                  className="w-full rounded-[12px] border border-white/15 bg-[rgba(10,7,7,0.5)] px-3 py-2 text-white outline-none focus:border-white/50"
                />
              </div>
              <div>
                <label className="mb-1 block text-white/70">Focus Groups Remaining</label>
                <input
                  type="number"
                  min={0}
                  value={customFg}
                  onChange={(e) => setCustomFg(e.target.value)}
                  className="w-full rounded-[12px] border border-white/15 bg-[rgba(10,7,7,0.5)] px-3 py-2 text-white outline-none focus:border-white/50"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setCreditTarget(null)}
                className="cursor-pointer rounded-[12px] border border-white/25 px-4 py-2 text-xs font-[450] text-white hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = creditTarget;
                  setCreditTarget(null);
                  moderateUser(target.user_id, {
                    simulations_remaining: Math.max(0, Number(customSim) || 0),
                    interviews_remaining: Math.max(0, Number(customChat) || 0),
                    focus_groups_remaining: Math.max(0, Number(customFg) || 0),
                  });
                }}
                className="cursor-pointer rounded-[12px] bg-[#E9E9E9] px-5 py-2 text-xs font-[450] text-[#0A0707] hover:bg-white"
              >
                Apply Quota
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FOUNDER SECURITY & CREDENTIALS DRAWER */}
      {pwDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#080A19]/80 p-4 backdrop-blur-[24px]"
          onClick={() => setPwDrawerOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-[24px] border border-white/10 bg-[rgba(17,16,15,0.85)] p-6 backdrop-blur-[30px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-[15px] font-[450] text-white">
                <KeyRound className="h-4 w-4 text-white/80" />
                <span>Founder Security &amp; Passcode</span>
              </div>
              <button
                type="button"
                onClick={() => setPwDrawerOpen(false)}
                className="cursor-pointer text-white/60 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {pwError && (
              <div className="mb-3 rounded-[12px] border border-red-400/35 bg-red-500/15 px-3 py-2 text-xs text-red-200">
                {pwError}
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-3.5 text-xs">
              <div>
                <label className="mb-1 block text-white/75">Current Passcode</label>
                <GoldPasswordInput
                  required
                  value={curPw}
                  onChange={(e) => setCurPw(e.target.value)}
                  inputClassName="rounded-[12px] border border-white/15 bg-[rgba(10,7,7,0.5)] px-3 py-2.5 text-white outline-none focus:border-white/50"
                />
              </div>
              <div>
                <label className="mb-1 block text-white/75">
                  New Passcode (Min 10 chars, letter + number/symbol)
                </label>
                <GoldPasswordInput
                  required
                  minLength={10}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  inputClassName="rounded-[12px] border border-white/15 bg-[rgba(10,7,7,0.5)] px-3 py-2.5 text-white outline-none focus:border-white/50"
                />
              </div>
              <div>
                <label className="mb-1 block text-white/75">Confirm New Passcode</label>
                <GoldPasswordInput
                  required
                  minLength={10}
                  value={confPw}
                  onChange={(e) => setConfPw(e.target.value)}
                  inputClassName="rounded-[12px] border border-white/15 bg-[rgba(10,7,7,0.5)] px-3 py-2.5 text-white outline-none focus:border-white/50"
                />
              </div>
              <button
                type="submit"
                disabled={pwSaving}
                className="flex h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] bg-[#E9E9E9] px-5 text-[14px] font-[450] text-[#0A0707] transition-colors hover:bg-white disabled:opacity-50"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>{pwSaving ? "Updating..." : "Update Personal Passcode"}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
