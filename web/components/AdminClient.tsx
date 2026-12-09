"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Cpu,
  KeyRound,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import GoldPasswordInput from "@/components/GoldPasswordInput";

interface AdminUserRow {
  user_id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  company_name: string | null;
  role_title: string | null;
  system_role: "user" | "founder_admin";
  is_suspended: boolean;
  joined_at: string;
  plan_tier: "free" | "founder_pro" | "enterprise";
  subscription_status: string;
  simulations_remaining: number;
  interviews_remaining: number;
  focus_groups_remaining: number;
  total_simulations: number;
  total_interviews: number;
  total_focus_groups: number;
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

export default function AdminClient({
  founderId,
  founderEmail,
  founderName,
  avatarUrl,
}: AdminClientProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [statusBanner, setStatusBanner] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [summary, setSummary] = useState({
    total_users: 0,
    active_paid_subscriptions: 0,
    total_simulations_executed: 0,
    total_credits_circulating: 0,
    suspended_users: 0,
  });
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [logs, setLogs] = useState<Array<Record<string, unknown>>>([]);
  const [engineHealth, setEngineHealth] = useState<EngineHealthTelemetry | null>(null);

  // Filters
  const [searchQ, setSearchQ] = useState("");
  const [tierFilter, setTierFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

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

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* 1. BLACK & GOLD TOP COMMAND BAR */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4AF37]/35 bg-[#090806]/90 px-5 py-4 shadow-[0_12px_40px_rgba(0,0,0,0.75)] backdrop-blur-xl">
        <div className="flex items-center gap-3.5">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={founderName}
              referrerPolicy="no-referrer"
              className="h-11 w-11 rounded-full border-2 border-[#D4AF37] object-cover"
            />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#D4AF37] bg-[#1a150b] font-bold text-[#D4AF37]">
              {(founderName || founderEmail || "F")[0].toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight text-white">
                {founderName || founderEmail.split("@")[0]}
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#f3d97d]">
                <ShieldCheck className="h-3 w-3 text-[#D4AF37]" />
                <span>VAULT UNLOCKED • ENCRYPTED SESSION</span>
              </span>
            </div>
            <p className="font-mono text-[11px] text-[#a89b6d]">
              Founders Executive Command Center &bull; Zero Disclosure of User Simulation Payloads
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white hover:bg-white/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to User Studio</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              setPwError("");
              setPwDrawerOpen(true);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#15120a] px-3.5 py-2 text-xs font-semibold text-[#f3d97d] hover:bg-[#D4AF37]/15"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Change My Password</span>
          </button>

          <button
            type="button"
            onClick={lockAdminRoom}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#f3d97d] px-4 py-2 text-xs font-bold text-[#050505] hover:brightness-105"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Lock Admin Room</span>
          </button>
        </div>
      </header>

      {statusBanner && (
        <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          {statusBanner}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
          {errorMsg}
        </div>
      )}

      {/* 2. EXECUTIVE KPI OVERVIEW STRIP */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#090806]/90 p-4">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#a89b6d]">
            Total Users
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-white">
            {summary.total_users}
          </div>
        </div>
        <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#090806]/90 p-4">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#a89b6d]">
            Active Pro / Ent
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[#f3d97d]">
            {summary.active_paid_subscriptions}
          </div>
        </div>
        <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#090806]/90 p-4">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#a89b6d]">
            Total Simulations
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-white">
            {summary.total_simulations_executed}
          </div>
        </div>
        <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#090806]/90 p-4">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#a89b6d]">
            Credits Circulating
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-white">
            {summary.total_credits_circulating}
          </div>
        </div>
        <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#090806]/90 p-4">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#a89b6d]">
            FastAPI AI Engine
          </div>
          <div className="mt-2 flex items-center gap-2 font-mono text-sm font-bold">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                engineHealth?.online
                  ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                  : "bg-red-400 shadow-[0_0_8px_#f87171]"
              }`}
            />
            <span className={engineHealth?.online ? "text-emerald-300" : "text-red-300"}>
              {engineHealth?.online ? "ONLINE" : "OFFLINE"}
            </span>
          </div>
        </div>
      </section>

      {/* 3. FASTAPI AI ENGINE & CONTINUOUS LEARNING MONITOR */}
      <section className="rounded-2xl border border-[#D4AF37]/30 bg-[#090806]/90 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#f3d97d]">
            <Cpu className="h-4 w-4 text-[#D4AF37]" />
            <span>Two-Tower Neural Net &amp; Continuous Learning Telemetry</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={retrainingMode !== null}
              onClick={() => handleRetrainAction("reset_base")}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D4AF37]/35 bg-[#15120a] px-3 py-1 font-mono text-[11px] text-[#f3d97d] hover:bg-[#D4AF37]/15 disabled:opacity-50"
            >
              <RotateCcw className={`h-3 w-3 ${retrainingMode === "reset_base" ? "animate-spin" : ""}`} />
              <span>{retrainingMode === "reset_base" ? "Resetting..." : "Reset Base Weights"}</span>
            </button>
            <button
              type="button"
              disabled={retrainingMode !== null}
              onClick={() => handleRetrainAction("retrain")}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#f3d97d] px-3 py-1 font-mono text-[11px] font-bold text-[#050505] hover:brightness-105 disabled:opacity-50"
            >
              <Sparkles className={`h-3 w-3 ${retrainingMode === "retrain" ? "animate-pulse" : ""}`} />
              <span>{retrainingMode === "retrain" ? "Retraining..." : "Retrain Two-Tower"}</span>
            </button>
            <button
              type="button"
              onClick={loadCommandCenter}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D4AF37]/35 px-3 py-1 font-mono text-[11px] text-[#f3d97d] hover:bg-[#D4AF37]/10"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Refresh Telemetry</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 font-mono text-xs sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-[#D4AF37]/20 bg-[#0e0c08] p-3">
            <div className="text-[10px] text-[#a89b6d]">Two-Tower Weights</div>
            <div className="mt-1 font-bold text-white">
              {engineHealth?.two_tower_loaded ? "LOADED" : "UNAVAILABLE"} ({engineHealth?.device || "—"})
            </div>
          </div>
          <div className="rounded-xl border border-[#D4AF37]/20 bg-[#0e0c08] p-3">
            <div className="text-[10px] text-[#a89b6d]">Model Params</div>
            <div className="mt-1 font-bold text-white">
              {engineHealth?.total_model_parameters?.toLocaleString("en-IN") ?? "—"}
            </div>
          </div>
          <div className="rounded-xl border border-[#D4AF37]/20 bg-[#0e0c08] p-3">
            <div className="text-[10px] text-[#a89b6d]">DuckDB Shards</div>
            <div className="mt-1 font-bold text-white">
              {engineHealth?.parquet_shards_available ?? 0} Shards
            </div>
          </div>
          <div className="rounded-xl border border-[#D4AF37]/20 bg-[#0e0c08] p-3">
            <div className="text-[10px] text-[#a89b6d]">Queries Absorbed</div>
            <div className="mt-1 font-bold text-[#f3d97d]">
              {engineHealth?.continuous_learning?.total_queries_absorbed ?? 0}
            </div>
          </div>
          <div className="rounded-xl border border-[#D4AF37]/20 bg-[#0e0c08] p-3">
            <div className="text-[10px] text-[#a89b6d]">Online Grad Updates</div>
            <div className="mt-1 font-bold text-emerald-300">
              {engineHealth?.continuous_learning?.online_gradient_updates ?? 0}
            </div>
          </div>
          <div className="rounded-xl border border-[#D4AF37]/20 bg-[#0e0c08] p-3">
            <div className="text-[10px] text-[#a89b6d]">Last Replay Loss</div>
            <div className="mt-1 font-bold text-white">
              {engineHealth?.continuous_learning?.last_loss ?? 0}
            </div>
          </div>
        </div>

        {(engineHealth?.continuous_learning?.recent_learned_concepts || []).length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="font-mono text-[#a89b6d]">Recent Learned Concepts:</span>
            {engineHealth?.continuous_learning?.recent_learned_concepts?.map((c, idx) => (
              <span
                key={idx}
                className="rounded-full border border-[#D4AF37]/30 bg-[#15120a] px-2.5 py-0.5 text-[#f3d97d]"
              >
                {c}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* 4. USER & SUBSCRIPTION CONTROL TABLE */}
      <section className="rounded-2xl border border-[#D4AF37]/30 bg-[#090806]/90 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-white">
            User Accounts, Quotas &amp; Subscription Controls
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#a89b6d]" />
              <input
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search name, email, company..."
                className="rounded-xl border border-[#D4AF37]/25 bg-[#100e0a] py-1.5 pr-3 pl-8 text-xs text-white outline-none focus:border-[#D4AF37]"
              />
            </div>

            <select
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value)}
              className="rounded-xl border border-[#D4AF37]/25 bg-[#100e0a] px-3 py-1.5 text-xs text-white"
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
              className="rounded-xl border border-[#D4AF37]/25 bg-[#100e0a] px-3 py-1.5 text-xs text-white"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <p className="py-6 text-xs text-[#a89b6d]">Decrypting executive directory...</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#D4AF37]/20 font-mono text-[10px] uppercase text-[#a89b6d]">
                <tr>
                  <th className="py-3 pr-3">Account</th>
                  <th className="py-3 pr-3">Clearance</th>
                  <th className="py-3 pr-3">Plan Tier</th>
                  <th className="py-3 pr-3">Credits (Sim / Chat / FG)</th>
                  <th className="py-3 pr-3">Activity Counts</th>
                  <th className="py-3">Founder Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {users.map((u) => {
                  const isSelf = u.user_id === founderId;
                  const isWhitelistedFounder =
                    u.email.toLowerCase() === "raaylucifer1@gmail.com" ||
                    u.email.toLowerCase() === "kumarikashish627@gmail.com";
                  return (
                    <tr key={u.user_id} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2 font-semibold text-white">
                          <span>{u.email}</span>
                          {isWhitelistedFounder && (
                            <span className="rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-2 py-0.5 font-mono text-[9px] text-[#f3d97d]">
                              FOUNDER UNLIMITED
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#8e8e98]">
                          {u.full_name || "—"} {u.company_name ? `• ${u.company_name}` : ""}
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <select
                          disabled={isSelf || !isWhitelistedFounder}
                          value={u.system_role}
                          onChange={(e) =>
                            moderateUser(u.user_id, { system_role: e.target.value })
                          }
                          className="rounded-lg border border-[#D4AF37]/25 bg-[#110f0a] px-2 py-1 text-[11px] text-white disabled:opacity-60"
                        >
                          <option value="user">user</option>
                          {isWhitelistedFounder && (
                            <option value="founder_admin">founder_admin</option>
                          )}
                        </select>
                        <div
                          className={`mt-1 font-mono text-[10px] ${
                            u.is_suspended ? "text-red-400" : "text-emerald-300"
                          }`}
                        >
                          {u.is_suspended ? "SUSPENDED" : "ACTIVE"}
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        {isWhitelistedFounder ? (
                          <span className="inline-block rounded-lg border border-[#D4AF37]/30 bg-[#1a150b] px-2.5 py-1 font-mono text-[11px] text-[#f3d97d]">
                            Bypassed (Unlimited)
                          </span>
                        ) : (
                          <select
                            value={u.plan_tier === "founder_pro" ? "pro" : u.plan_tier}
                            onChange={(e) =>
                              moderateUser(u.user_id, { plan_tier: e.target.value })
                            }
                            className="rounded-lg border border-[#D4AF37]/25 bg-[#110f0a] px-2 py-1 text-xs text-white"
                          >
                            <option value="free">Free (2 sim)</option>
                            <option value="pro">Pro (25 sim)</option>
                            <option value="business">Business (100 sim)</option>
                            <option value="enterprise">Enterprise (500 sim)</option>
                          </select>
                        )}
                      </td>
                      <td className="py-3 pr-3 font-mono text-white">
                        {isWhitelistedFounder
                          ? "∞ / ∞ / ∞"
                          : `${u.simulations_remaining} / ${u.interviews_remaining} / ${u.focus_groups_remaining}`}
                      </td>
                      <td className="py-3 pr-3 font-mono text-[11px] text-[#9a9aa3]">
                        {u.total_simulations} sim &bull; {u.total_interviews} chat &bull;{" "}
                        {u.total_focus_groups} fg
                      </td>
                      <td className="py-3">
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
                              className="cursor-pointer rounded-full border border-[#D4AF37]/30 px-2.5 py-1 font-mono text-[10px] text-[#f3d97d] hover:bg-[#D4AF37]/15"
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
                            className="cursor-pointer rounded-full border border-white/15 px-2.5 py-1 text-[10px] text-white hover:bg-white/10"
                          >
                            Custom
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() =>
                                moderateUser(u.user_id, { is_suspended: !u.is_suspended })
                              }
                              className={`cursor-pointer rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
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

      {/* 5. IMMUTABLE ADMIN SECURITY AUDIT LOG FEED */}
      <section className="rounded-2xl border border-[#D4AF37]/25 bg-[#090806]/90 p-5">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
          <Activity className="h-4 w-4 text-[#D4AF37]" />
          <span>Security &amp; Administrative Audit Log Feed</span>
        </div>
        <div className="max-h-64 space-y-1.5 overflow-y-auto font-mono text-[11px] text-[#9a9aa3]">
          {logs.length === 0
            ? "No audit events recorded yet."
            : logs.map((l) => (
                <div
                  key={String(l.id)}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 py-1.5"
                >
                  <span>
                    <b className="text-[#f3d97d]">{String(l.action)}</b> &bull; actor:{" "}
                    {String(l.actor_id || "system").slice(0, 8)} &bull;{" "}
                    <code className="text-[#c5c5ce]">{JSON.stringify(l.metadata)}</code>
                  </span>
                  <span className="text-[10px] text-[#73737d]">
                    {String(l.created_at || "").slice(0, 19)}
                  </span>
                </div>
              ))}
        </div>
      </section>

      {/* CUSTOM CREDIT MODAL */}
      {creditTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setCreditTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#D4AF37]/40 bg-[#080807] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold text-[#f3d97d]">
              Set Credits for {creditTarget.email}
            </h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block text-[#9a9aa3]">Simulations Remaining</label>
                <input
                  type="number"
                  min={0}
                  value={customSim}
                  onChange={(e) => setCustomSim(e.target.value)}
                  className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#110f0a] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[#9a9aa3]">Interviews Remaining</label>
                <input
                  type="number"
                  min={0}
                  value={customChat}
                  onChange={(e) => setCustomChat(e.target.value)}
                  className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#110f0a] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[#9a9aa3]">Focus Groups Remaining</label>
                <input
                  type="number"
                  min={0}
                  value={customFg}
                  onChange={(e) => setCustomFg(e.target.value)}
                  className="w-full rounded-xl border border-[#D4AF37]/30 bg-[#110f0a] px-3 py-2 text-white"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreditTarget(null)}
                className="cursor-pointer rounded-full border border-white/15 px-4 py-1.5 text-xs text-white"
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
                className="cursor-pointer rounded-full bg-[#D4AF37] px-4 py-1.5 text-xs font-bold text-[#050505]"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setPwDrawerOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#D4AF37]/45 bg-[#080807] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#D4AF37]/20 pb-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#f3d97d]">
                <KeyRound className="h-4 w-4 text-[#D4AF37]" />
                <span>Founder Security &amp; Credentials</span>
              </div>
              <button
                type="button"
                onClick={() => setPwDrawerOpen(false)}
                className="cursor-pointer text-[#8e8e98] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {pwError && (
              <div className="mb-3 rounded-xl border border-red-400/35 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {pwError}
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-mono text-[#D4AF37]">Current Passcode</label>
                <GoldPasswordInput
                  required
                  value={curPw}
                  onChange={(e) => setCurPw(e.target.value)}
                  inputClassName="rounded-xl border border-[#D4AF37]/30 bg-[#110f0a] px-3 py-2.5 text-white outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[#D4AF37]">
                  New Passcode (Min 10 chars, letter + number/symbol)
                </label>
                <GoldPasswordInput
                  required
                  minLength={10}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  inputClassName="rounded-xl border border-[#D4AF37]/30 bg-[#110f0a] px-3 py-2.5 text-white outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[#D4AF37]">
                  Confirm New Passcode
                </label>
                <GoldPasswordInput
                  required
                  minLength={10}
                  value={confPw}
                  onChange={(e) => setConfPw(e.target.value)}
                  inputClassName="rounded-xl border border-[#D4AF37]/30 bg-[#110f0a] px-3 py-2.5 text-white outline-none focus:border-[#D4AF37]"
                />
              </div>

              <button
                type="submit"
                disabled={pwSaving}
                className="mt-2 w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#f3d97d] px-4 py-2.5 text-xs font-bold text-[#050505]"
              >
                {pwSaving ? "Rotating Salted Scrypt Hash..." : "Update Personal Passcode"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
