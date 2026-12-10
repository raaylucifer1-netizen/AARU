"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Database,
  Download,
  FileText,
  History,
  LogOut,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Paperclip,
  Plus,
  Send,
  Shield,
  Sparkles,
  Sun,
  User,
  Users,
  X,
} from "lucide-react";

const LAKE_VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260826_124724_bc041163-d651-425f-aea3-2acc1efc2c96.mp4";
import type {
  EngineToolId,
  FocusGroupRecord,
  InterviewChatRecord,
  ProfileRow,
  SimulationRecord,
  SubscriptionRow,
  UsageCreditsRow,
} from "@/lib/types";
import PresenceHeartbeat from "@/components/PresenceHeartbeat";
import { getPlanLabel, isFounderEmail } from "@/lib/plans";

interface StudioWorkspaceProps {
  isAuthenticated?: boolean;
  profile: ProfileRow;
  subscription: SubscriptionRow;
  initialCredits: UsageCreditsRow;
  initialSimulations: SimulationRecord[];
  initialInterviews: InterviewChatRecord[];
  initialFocusGroups: FocusGroupRecord[];
  initialTool?: EngineToolId;
  prefillCategory?: string;
  prefillSub?: string;
}

const SECTOR_SUBCATEGORIES: Record<string, string[]> = {
  "Food, Beverage & FMCG": ["Functional RTD Beverages", "Healthy Snacks", "Dairy & Protein", "Packaged Staples"],
  "Beauty, Personal Care & Cosmetics": ["Active Skincare", "Haircare & Scalp", "Clean Makeup", "Fragrances"],
  "Fashion, Apparel & Lifestyle": ["Athleisure & Activewear", "D2C Footwear", "Ethnic Fusion", "Everyday Essentials"],
  "Electronics & Consumer Technology": ["Audio & Wearables", "Smart Home IoT", "Computing Accessories", "Mobile Devices"],
  "Home Appliances & Kitchen": ["Smart Kitchen", "Air & Water Purifiers", "Energy-Efficient Cooling"],
  "Automotive & Mobility": ["Electric Two-Wheelers", "EV Accessories", "Connected Car Tech"],
  "Healthcare, Medical & Pharmaceuticals": ["Preventive Nutraceuticals", "Home Diagnostics", "Ayurvedic Formulations"],
  "FinTech & Digital Payments": ["UPI & Micro-Credit", "WealthTech App", "SMB Neo-Banking"],
  "EdTech & E-Learning": ["AI Skill Upskilling", "Test Prep Cohort", "K-12 Interactive"],
  "SaaS & Enterprise Software": ["AI Workflow Copilot", "SMB ERP & Billing", "Developer Infrastructure"],
  "Other / Emerging Category": ["Custom D2C Concept", "Consumer Hardware", "Subscription Service"],
};

const INDUSTRIES = Object.keys(SECTOR_SUBCATEGORIES);

const TOOLS: Array<{
  id: EngineToolId;
  num: string;
  label: string;
  shortLabel: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "adoption",
    num: "1",
    label: "Market Adoption & Elasticity",
    shortLabel: "Adoption",
    shortDesc: "5-Pillar Consumer Verdict",
    icon: Activity,
  },
  {
    id: "interview",
    num: "2",
    label: "Synthetic Persona Interview",
    shortLabel: "Interview",
    shortDesc: "Live SSE Streaming Chat",
    icon: MessageSquare,
  },
  {
    id: "focus_group",
    num: "3",
    label: "Focus Group Lab",
    shortLabel: "Focus Group",
    shortDesc: "4-Round Panel Debate",
    icon: Users,
  },
  {
    id: "database",
    num: "4",
    label: "1.47Cr Consumer Data Query",
    shortLabel: "Data Query",
    shortDesc: "DuckDB 98 Parquet Shards",
    icon: Database,
  },
  {
    id: "two_tower",
    num: "5",
    label: "Two-Tower Neural Net",
    shortLabel: "Two-Tower",
    shortDesc: "Model Status & Concept Test",
    icon: Cpu,
  },
];

const COHORT_SCALE_TIERS = [
  {
    id: "tier1",
    value: 10000,
    title: "10,000 Personas",
    tag: "Rapid Pulse Check",
    subtitle: "Stratified sample from 1.47 Cr pool • Est. Time: ~3–5 seconds",
    estSecMin: 3,
    estSecMax: 5,
    estLabel: "~3–5 seconds",
  },
  {
    id: "tier2",
    value: 100000,
    title: "1,00,000 Personas",
    tag: "1 Lakh — Deep Market Cohort",
    subtitle: "High-precision regional & income stratification • Est. Time: ~30–60 seconds",
    estSecMin: 30,
    estSecMax: 60,
    estLabel: "~30–60 seconds",
  },
  {
    id: "tier3",
    value: 1000000,
    title: "10,00,000 Personas",
    tag: "10 Lakh — National Macro Simulation",
    subtitle: "1 Million real consumer profiles across Tier-1/2/3 India • Est. Time: ~2–3 minutes",
    estSecMin: 120,
    estSecMax: 180,
    estLabel: "~2–3 minutes",
  },
  {
    id: "tier4",
    value: 14700000,
    title: "1,47,00,000 Personas",
    tag: "Full 1.47 Crore Population Scan",
    subtitle: "100% full-scale DuckDB vectorized scan + Two-Tower neural scoring across all 98 shards • Est. Time: ~4–6 minutes",
    estSecMin: 240,
    estSecMax: 360,
    estLabel: "~4–6 minutes",
  },
] as const;

const TARGET_AGE_GROUPS = [
  { id: "all", label: "All Ages (18–65+)", tag: "Full India Pool", minAge: null, maxAge: null },
  { id: "18-24", label: "18–24 · Gen-Z", tag: "Students & First Jobbers", minAge: 18, maxAge: 24 },
  { id: "25-34", label: "25–34 · Young Adults", tag: "D2C & Quick-Commerce Core", minAge: 25, maxAge: 34 },
  { id: "35-44", label: "35–44 · Prime Earners", tag: "Family & Household Decision", minAge: 35, maxAge: 44 },
  { id: "45+", label: "45+ · Mature Buyers", tag: "High Savings & Wellness", minAge: 45, maxAge: null },
  { id: "18-34", label: "18–34 · Youth Mass", tag: "Combined Youth Bracket", minAge: 18, maxAge: 34 },
  { id: "25-44", label: "25–44 · Core Working", tag: "Prime Income Bracket", minAge: 25, maxAge: 44 },
] as const;

function estimateCohortDuration(count: number): { label: string; expectedSec: number } {
  const matched = COHORT_SCALE_TIERS.find((t) => t.value === count);
  if (matched) {
    return {
      label: matched.estLabel,
      expectedSec: Math.round((matched.estSecMin + matched.estSecMax) / 2),
    };
  }
  const expectedSec = Math.max(3, Math.round(3 + (count / 14700000) * 300));
  if (expectedSec < 60) {
    return { label: `~${expectedSec} seconds`, expectedSec };
  }
  const mins = Math.max(1, Math.round(expectedSec / 60));
  return { label: `~${mins} min`, expectedSec };
}

function formatDurationLabel(secVal: unknown): string {
  const sec = Number(secVal);
  if (!Number.isFinite(sec) || sec < 0) return "—";
  if (sec < 60) return `${sec.toFixed(1)}s`;
  const mins = Math.floor(sec / 60);
  const rem = Math.round(sec % 60);
  return `${mins}m ${String(rem).padStart(2, "0")}s`;
}

function formatElapsedClock(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  if (mins === 0) return `00:${String(rem).padStart(2, "0")}s`;
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export default function StudioWorkspace({
  isAuthenticated = true,
  profile,
  subscription,
  initialCredits,
  initialSimulations,
  initialInterviews,
  initialFocusGroups,
  initialTool = "adoption",
  prefillCategory = "",
  prefillSub = "",
}: StudioWorkspaceProps) {
  // Collapsible Unstop/ChatGPT-style sidebar: expanded w-64 <-> minimized w-20 icon rail
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [themeMode, setThemeMode] = useState<"dark" | "light">("dark");
  const isLight = themeMode === "light";

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("aaru_theme_mode");
      if (saved === "light" || saved === "dark") setThemeMode(saved);
    } catch {
      // ignore
    }
  }, []);

  function toggleThemeMode() {
    setThemeMode((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      try {
        window.localStorage.setItem("aaru_theme_mode", next);
      } catch {
        // ignore
      }
      return next;
    });
  }
  const [activeTool, setActiveTool] = useState<EngineToolId>(initialTool);
  const [credits, setCredits] = useState<UsageCreditsRow>(initialCredits);

  const [simulations, setSimulations] = useState<SimulationRecord[]>(initialSimulations);
  const [interviews, setInterviews] = useState<InterviewChatRecord[]>(initialInterviews);
  const [focusGroups, setFocusGroups] = useState<FocusGroupRecord[]>(initialFocusGroups);

  const [selectedSim, setSelectedSim] = useState<SimulationRecord | null>(null);
  const [selectedFocus, setSelectedFocus] = useState<FocusGroupRecord | null>(null);

  // Legal Drawer / Modal State
  const [legalModal, setLegalModal] = useState<"privacy" | "terms" | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement | null>(null);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const toolsMenuRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [docExtracting, setDocExtracting] = useState(false);

  useEffect(() => {
    if (!toolsMenuOpen) return;
    function handleToolsOutside(e: MouseEvent) {
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(e.target as Node)) {
        setToolsMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleToolsOutside);
    return () => document.removeEventListener("mousedown", handleToolsOutside);
  }, [toolsMenuOpen]);

  // Progressive 1-by-1 Guided Flow (Tools 1 & 5)
  const [stepIdx, setStepIdx] = useState(0);
  const stepCardRef = useRef<HTMLDivElement | null>(null);
  const subOptionRef = useRef<HTMLDivElement | null>(null);

  const resolvedInitialIndustry = INDUSTRIES.includes(prefillCategory)
    ? prefillCategory
    : profile.target_industry && INDUSTRIES.includes(profile.target_industry)
    ? profile.target_industry
    : INDUSTRIES[0];

  const [productName, setProductName] = useState(prefillSub || "");
  const [brand, setBrand] = useState(profile.company_name || "AARU Venture Lab");
  const [industry, setIndustry] = useState(resolvedInitialIndustry);
  const [industryPicked, setIndustryPicked] = useState(true);
  const [category, setCategory] = useState(
    prefillCategory || SECTOR_SUBCATEGORIES[resolvedInitialIndustry][0]
  );
  const [priceInr, setPriceInr] = useState("499");
  const [novelty, setNovelty] = useState<
    "Incremental Upgrade" | "Substantial Innovation" | "Breakthrough / Radical New Category"
  >("Substantial Innovation");
  const [description, setDescription] = useState("");
  const [targetAgeGroup, setTargetAgeGroup] = useState<string>("all");
  const [sampleSize, setSampleSize] = useState("10000");

  const [simLoading, setSimLoading] = useState(false);
  const [simElapsedSec, setSimElapsedSec] = useState(0);
  const [simError, setSimError] = useState("");
  const [loginPromptAction, setLoginPromptAction] = useState<string | null>(null);

  // Tool 2: SSE Interview State
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [chatPersonaId, setChatPersonaId] = useState("");
  const [chatProduct, setChatProduct] = useState(prefillSub || "Millet Cold Brew");
  const [chatPrice, setChatPrice] = useState("149");
  const [chatQuestion, setChatQuestion] = useState("");
  const [chatMessages, setChatMessages] = useState<
    Array<{ role: "user" | "assistant"; content: string }>
  >([]);
  const [chatAnchor, setChatAnchor] = useState<Record<string, unknown> | null>(null);
  const [chatStreaming, setChatStreaming] = useState(false);
  const [chatError, setChatError] = useState("");
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Tool 3: Focus Group State
  const [fgProduct, setFgProduct] = useState("Smart UPI Expense Ring");
  const [fgPrice, setFgPrice] = useState("4999");
  const [fgTopic, setFgTopic] = useState(
    "Would you adopt a wearable ₹4,999 UPI ring over your smartphone in daily Indian commerce?"
  );
  const [fgLoading, setFgLoading] = useState(false);
  const [fgError, setFgError] = useState("");

  // Tool 4: 1.47Cr Persona Database State
  const [dbCity, setDbCity] = useState("");
  const [dbOcc, setDbOcc] = useState("");
  const [dbGender, setDbGender] = useState("");
  const [dbRows, setDbRows] = useState<Array<Record<string, unknown>>>([]);
  const [dbLoading, setDbLoading] = useState(false);
  const [dbError, setDbError] = useState("");

  const totalSteps = 6;

  // Fast transition without blocking scroll or clicks
  useEffect(() => {
    if (stepCardRef.current) {
      gsap.fromTo(
        stepCardRef.current,
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.16, ease: "power2.out" }
      );
    }
  }, [stepIdx, activeTool]);

  useEffect(() => {
    if (subOptionRef.current && industryPicked) {
      gsap.fromTo(
        subOptionRef.current,
        { x: 10, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.14, ease: "power2.out" }
      );
    }
  }, [industry, industryPicked]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, chatStreaming]);

  useEffect(() => {
    if (!userMenuOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [userMenuOpen]);

  useEffect(() => {
    if (!simError) return;
    const t = window.setTimeout(() => setSimError(""), 3500);
    return () => window.clearTimeout(t);
  }, [simError]);

  useEffect(() => {
    if (!simLoading) {
      setSimElapsedSec(0);
      return;
    }
    setSimElapsedSec(0);
    const timer = window.setInterval(() => {
      setSimElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [simLoading]);

  const isFounder = isAuthenticated && isFounderEmail(profile.email);

  const roleBadgeLabel = useMemo(() => {
    if (!isAuthenticated) return "GUEST PREVIEW";
    if (isFounder) return "";
    return getPlanLabel(subscription.plan_tier, profile.email).toUpperCase();
  }, [isAuthenticated, isFounder, subscription.plan_tier, profile.email]);

  function requireAuthOrPrompt(actionLabel: string): boolean {
    if (isAuthenticated) return true;
    setLoginPromptAction(actionLabel);
    return false;
  }

  function startNewSimulation() {
    setSelectedSim(null);
    setSelectedFocus(null);
    setSimError("");
    setStepIdx(0);
    if (activeTool !== "adoption" && activeTool !== "two_tower") {
      setActiveTool("adoption");
    }
  }

  function loadSavedSimulation(sim: SimulationRecord) {
    setActiveTool("adoption");
    setSelectedSim(sim);
    const specs = sim.product_specs || {};
    if (typeof specs.product_name === "string") setProductName(specs.product_name);
    if (typeof specs.brand === "string") setBrand(specs.brand);
    if (typeof specs.industry === "string" && INDUSTRIES.includes(specs.industry)) {
      setIndustry(specs.industry);
    }
    if (typeof specs.category === "string") setCategory(specs.category);
    if (specs.price_inr !== undefined) setPriceInr(String(specs.price_inr));
    if (typeof specs.description === "string") setDescription(specs.description);
    if (typeof specs.target_age_group === "string") setTargetAgeGroup(specs.target_age_group);
  }

  function goToStep(nextStep: number) {
    const clamped = Math.max(0, Math.min(totalSteps - 1, nextStep));
    if (clamped === stepIdx) return;
    if (stepCardRef.current) {
      gsap.to(stepCardRef.current, {
        y: -14,
        opacity: 0,
        duration: 0.16,
        ease: "power2.in",
        onComplete: () => setStepIdx(clamped),
      });
    } else {
      setStepIdx(clamped);
    }
  }

  function validateCurrentStep(): boolean {
    if (stepIdx === 0 && !productName.trim()) {
      setSimError("Enter a product or concept name first.");
      return false;
    }
    if (stepIdx === 1 && (!brand.trim() || !industry.trim() || !category.trim())) {
      setSimError("Enter a brand name and select sector & segment.");
      return false;
    }
    if (stepIdx === 2 && !category.trim()) {
      setSimError("Enter a product category label first.");
      return false;
    }
    if (stepIdx === 3 && !(Number(priceInr) > 0)) {
      setSimError("Enter a valid launch price greater than ₹0.");
      return false;
    }
    if (stepIdx === 4 && (!novelty || !targetAgeGroup)) {
      setSimError("Select innovation level and target age group.");
      return false;
    }
    if (stepIdx === 5) {
      if (!description.trim()) {
        setSimError("Describe your product USP before running.");
        return false;
      }
      if (Number(sampleSize) < 1000) {
        setSimError("Cohort scale must be at least 1,000 profiles.");
        return false;
      }
    }
    setSimError("");
    return true;
  }

  function handleStepKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey && stepIdx < totalSteps - 1) {
      e.preventDefault();
      if (!validateCurrentStep()) return;
      goToStep(stepIdx + 1);
    }
  }

  async function runMarketSimulationWithSpecs(override?: {
    product_name: string;
    brand: string;
    industry: string;
    category: string;
    price_inr: number;
    novelty: "Incremental Upgrade" | "Substantial Innovation" | "Breakthrough / Radical New Category";
    target_age_group: string;
    description: string;
    sample_size: number;
  }) {
    if (!requireAuthOrPrompt("run a market simulation")) {
      setSimError("Please log in first to run a market simulation.");
      return;
    }
    const pName = (override?.product_name ?? productName).trim();
    if (!pName) {
      setSimError("Please provide a product name.");
      goToStep(0);
      return;
    }
    setSimError("");
    setSimLoading(true);
    try {
      const parsedPrice = Math.max(1, Number(override?.price_inr ?? priceInr) || 499);
      const rawCohort = Number(override?.sample_size ?? sampleSize) || 10000;
      const clampedCohort = Math.min(14700000, Math.max(1000, Math.round(rawCohort)));
      const ageId = override?.target_age_group ?? targetAgeGroup;
      const ageCfg = TARGET_AGE_GROUPS.find((a) => a.id === ageId) ?? TARGET_AGE_GROUPS[0];
      const indVal = override?.industry ?? industry;
      const catVal = (override?.category ?? category).trim() || indVal;
      const brandVal = (override?.brand ?? brand).trim() || "Brand";
      const novVal = override?.novelty ?? novelty;
      const descVal = (override?.description ?? description).trim();

      const res = await fetch("/api/engine/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_name: pName,
          brand: brandVal,
          industry: indVal,
          category: catVal,
          price_inr: parsedPrice,
          novelty: novVal,
          description: descVal,
          cohort_size: clampedCohort,
          sample_size: clampedCohort,
          target_age_group: ageCfg.id,
          target_age_min: ageCfg.minAge,
          target_age_max: ageCfg.maxAge,
          randomize_cohort: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errText =
          typeof data.error === "string"
            ? data.error
            : `Simulation failed (HTTP ${res.status}).`;
        setSimError(errText);
        return;
      }
      if (data.credits) setCredits(data.credits);
      const record: SimulationRecord = data.persisted_record || {
        id: data.simulation_id,
        title: pName,
        product_specs: {
          product_name: pName,
          brand: brandVal,
          industry: indVal,
          category: catVal,
          price_inr: parsedPrice,
          novelty: novVal,
          description: descVal,
          target_age_group: ageCfg.id,
        },
        pillar_outputs: data.result,
        status: "completed",
        created_at: new Date().toISOString(),
      };
      setSimulations((prev) => [record, ...prev]);
      setSelectedSim(record);
    } catch {
      setSimError("Network error reaching Studio /api/engine/simulate. Refresh the page and retry.");
    } finally {
      setSimLoading(false);
    }
  }

  async function runMarketSimulation(e?: React.FormEvent) {
    if (e) e.preventDefault();
    await runMarketSimulationWithSpecs();
  }

  async function handleDocumentUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!requireAuthOrPrompt("upload a document and run a simulation")) {
      setSimError("Please log in first to upload a document.");
      return;
    }

    setSimError("");
    setDocExtracting(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/engine/extract-document", {
        method: "POST",
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.extracted) {
        setSimError(data.error || "Could not extract product details from file.");
        return;
      }
      const ext = data.extracted;
      setProductName(ext.product_name || "");
      setBrand(ext.brand || "AARU Venture Lab");
      if (INDUSTRIES.includes(ext.industry)) setIndustry(ext.industry);
      setCategory(ext.category || ext.industry || "");
      setPriceInr(String(ext.price_inr || 499));
      setNovelty(ext.novelty || "Substantial Innovation");
      setTargetAgeGroup(ext.target_age_group || "all");
      setDescription(ext.description || "");
      setSampleSize(String(ext.sample_size || 10000));
      setStepIdx(5);

      setDocExtracting(false);
      await runMarketSimulationWithSpecs(ext);
    } catch {
      setSimError("Error uploading document. Please try again.");
    } finally {
      setDocExtracting(false);
    }
  }

  async function sendInterviewMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!requireAuthOrPrompt("interview a synthetic consumer")) {
      setChatError("Please log in first to interview synthetic consumers.");
      return;
    }
    const q = chatQuestion.trim();
    if (!q || chatStreaming) return;

    setChatError("");
    const priorHistory = [...chatMessages];
    setChatMessages([
      ...priorHistory,
      { role: "user", content: q },
      { role: "assistant", content: "" },
    ]);
    setChatQuestion("");
    setChatStreaming(true);

    try {
      const res = await fetch("/api/engine/interview/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: activeChatId,
          persona_id: chatPersonaId.trim() || null,
          persona_profile: chatPersonaId.trim()
            ? null
            : {
                age: 28,
                gender: "Female",
                city: "Bengaluru",
                state: "Karnataka",
                occupation: "Product Manager",
                income_inr: 1200000,
                language: "English / Hinglish",
              },
          product: {
            name: chatProduct.trim() || "Test Product",
            category: industry,
            price_inr: Math.max(1, Number(chatPrice) || 149),
          },
          question: q,
          history: priorHistory.slice(-10),
        }),
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({}));
        setChatError(err.error || "Failed to stream persona interview.");
        setChatMessages(priorHistory);
        setChatStreaming(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";

        for (const frame of frames) {
          const line = frame.trim();
          if (!line.startsWith("data: ")) continue;
          const evt = JSON.parse(line.slice(6));
          if (evt.type === "anchor") {
            setChatAnchor(evt);
            if (typeof evt.credits_remaining === "number") {
              setCredits((c) => ({ ...c, interviews_remaining: evt.credits_remaining }));
            }
          } else if (evt.type === "token" && typeof evt.text === "string") {
            accumulated += evt.text;
            setChatMessages([
              ...priorHistory,
              { role: "user", content: q },
              { role: "assistant", content: accumulated },
            ]);
          } else if (evt.type === "done" && typeof evt.full_text === "string") {
            accumulated = evt.full_text;
            setChatMessages([
              ...priorHistory,
              { role: "user", content: q },
              { role: "assistant", content: accumulated },
            ]);
          } else if (evt.type === "saved" && evt.chat_id) {
            setActiveChatId(evt.chat_id);
            setInterviews((prev) => {
              const nextChat: InterviewChatRecord = {
                id: evt.chat_id,
                simulation_id: null,
                persona_profile: { persona_id: chatPersonaId || "auto", product: chatProduct },
                messages: [
                  ...priorHistory,
                  { role: "user", content: q },
                  { role: "assistant", content: accumulated },
                ],
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              };
              const filtered = prev.filter((item) => item.id !== evt.chat_id);
              return [nextChat, ...filtered];
            });
          }
        }
      }
    } catch {
      setChatError("Streaming connection lost. Ensure FastAPI is running on port 8000.");
    } finally {
      setChatStreaming(false);
    }
  }

  async function runFocusGroup(e: React.FormEvent) {
    e.preventDefault();
    if (!requireAuthOrPrompt("run a focus group lab")) {
      setFgError("Please log in first to run a focus group simulation.");
      return;
    }
    setFgError("");
    setFgLoading(true);
    try {
      const res = await fetch("/api/engine/focus-group", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product: {
            name: fgProduct.trim(),
            category: industry,
            price_inr: Math.max(1, Number(fgPrice) || 999),
          },
          topic_prompts: [fgTopic.trim()],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFgError(data.error || "Focus group failed.");
        return;
      }
      if (data.credits) setCredits(data.credits);
      const record: FocusGroupRecord = data.persisted_record || {
        id: data.focus_group_id,
        simulation_id: null,
        config: { product: { name: fgProduct, price_inr: fgPrice } },
        transcript: data.result?.rounds_transcript || [],
        summary: {
          consensus: data.result?.key_consensus_findings || [],
          divergence: data.result?.key_points_of_divergence || [],
        },
        created_at: new Date().toISOString(),
      };
      setFocusGroups((prev) => [record, ...prev]);
      setSelectedFocus(record);
    } catch {
      setFgError("Unable to reach Focus Group proxy.");
    } finally {
      setFgLoading(false);
    }
  }

  async function queryPersonas(e: React.FormEvent) {
    e.preventDefault();
    if (!requireAuthOrPrompt("query the 1.47 Cr persona database")) {
      setDbError("Please log in first to query the synthetic consumer database.");
      return;
    }
    setDbError("");
    setDbLoading(true);
    try {
      const payload: Record<string, unknown> = { limit: 15 };
      if (dbCity.trim()) payload.city = dbCity.trim();
      if (dbOcc.trim()) payload.occupation = dbOcc.trim();
      if (dbGender) payload.gender = dbGender;

      const res = await fetch("/api/engine/database/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setDbError(data.error || "Query failed.");
        return;
      }
      setDbRows(data.personas || []);
    } catch {
      setDbError("Unable to query DuckDB shards via FastAPI.");
    } finally {
      setDbLoading(false);
    }
  }

  function downloadSimulationReportPdf(sim: SimulationRecord) {
    const res = (sim.pillar_outputs || {}) as Record<string, unknown>;
    const execSummary = (res.executive_summary || {}) as Record<string, unknown>;
    const macro = (res.macro_metrics || {}) as Record<string, unknown>;
    const nps = (res.nps_metrics || {}) as Record<string, unknown>;
    const priceCurve = (res.price_elasticity_curve || {}) as Record<string, unknown>;
    const fivePillars = (res.five_pillars_analysis || {}) as Record<string, unknown>;
    const frictionActions = (res.friction_and_actions || {}) as Record<string, unknown>;
    const actionRecs = Array.isArray(frictionActions.actionable_recommendations)
      ? (frictionActions.actionable_recommendations as unknown[]).map(String)
      : [];

    const esc = (s: unknown) =>
      String(s ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${esc(sim.title)} — AARU Market Intelligence Report</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 36px; line-height: 1.5; font-size: 12px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .meta { color: #475569; font-size: 11px; margin-bottom: 18px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 18px; }
  .kpi { border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px; background: #f8fafc; }
  .kpi-label { font-size: 10px; text-transform: uppercase; color: #64748b; }
  .kpi-val { font-size: 16px; font-weight: 700; margin-top: 4px; }
  .box { border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px; margin-bottom: 14px; page-break-inside: avoid; }
  .box h2 { font-size: 13px; text-transform: uppercase; color: #0f172a; margin: 0 0 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
  ul { margin: 0; padding-left: 18px; }
  li { margin-bottom: 4px; }
  @media print { body { margin: 18px; } }
</style>
</head>
<body>
  <h1>${esc(sim.title)}</h1>
  <div class="meta">AARU India Market Intelligence Report &bull; Generated ${esc(sim.created_at.slice(0, 10))} &bull; 1.47 Crore Indian Consumer Pool</div>
  <div class="grid">
    <div class="kpi"><div class="kpi-label">Blended Intent</div><div class="kpi-val">${esc(execSummary.adoption_score_pct ?? macro.blended_purchase_intent_pct ?? "—")}%</div></div>
    <div class="kpi"><div class="kpi-label">Mean Rating</div><div class="kpi-val">${esc(execSummary.mean_predicted_rating ?? macro.mean_predicted_rating ?? "—")} / 5.0</div></div>
    <div class="kpi"><div class="kpi-label">NPS Score</div><div class="kpi-val">${esc(execSummary.nps_score ?? nps.score ?? "—")}</div></div>
    <div class="kpi"><div class="kpi-label">Optimal Price</div><div class="kpi-val">₹${esc(priceCurve.optimal_price_inr ?? "—")}</div></div>
  </div>
  ${execSummary.go_no_go_verdict || execSummary.summary_narrative ? `<div class="box"><h2>Executive Verdict</h2><p><strong>${esc(execSummary.go_no_go_verdict)}</strong></p><p>${esc(execSummary.summary_narrative)}</p></div>` : ""}
  ${[
    ["1. Market Adoption & Velocity", fivePillars.pillar_1_market_adoption],
    ["2. Price Sensitivity & Elasticity", fivePillars.pillar_2_price_sensitivity],
    ["3. Competitive Positioning", fivePillars.pillar_3_competitive_positioning],
    ["4. Channel & GTM Strategy", fivePillars.pillar_4_channel_launch_strategy],
    ["5. Risks & Mitigation", fivePillars.pillar_5_risks_and_mitigation],
  ]
    .filter(([, val]) => Boolean(val))
    .map(([title, val]) => `<div class="box"><h2>${esc(title)}</h2><p>${esc(val)}</p></div>`)
    .join("")}
  ${actionRecs.length > 0 ? `<div class="box"><h2>Actionable Recommendations</h2><ul>${actionRecs.map((r) => `<li>${esc(r)}</li>`).join("")}</ul></div>` : ""}
</body>
</html>`;

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) {
      iframe.remove();
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();
    iframe.contentWindow?.focus();
    setTimeout(() => {
      iframe.contentWindow?.print();
      setTimeout(() => iframe.remove(), 1500);
    }, 250);
  }

  function renderSimulationReport(sim: SimulationRecord) {
    const res = sim.pillar_outputs || {};
    const macro = (res.macro_quantitative_predictions || {}) as Record<string, unknown>;
    const nps = (macro.nps || {}) as Record<string, unknown>;
    const pricePerc = (macro.price_perception || {}) as Record<string, unknown>;
    const execSummary = (res.executive_summary || {}) as Record<string, unknown>;
    const priceCurve = (res.price_elasticity_curve || {}) as Record<string, unknown>;
    const demo = (res.demographic_breakdown || {}) as Record<string, unknown>;
    const fivePillars = (res.five_pillar_analysis || {}) as Record<string, unknown>;
    const frictionActions = (res.consumer_friction_and_actions || {}) as Record<string, unknown>;

    const topStates = Array.isArray(demo.top_states) && demo.top_states.length > 0
      ? (demo.top_states as Array<Record<string, unknown>>)
      : Array.isArray(res.geographic_interest_ranking)
      ? (res.geographic_interest_ranking as Array<Record<string, unknown>>)
      : [];
    const cityTiers = Array.isArray(demo.city_tiers)
      ? (demo.city_tiers as Array<Record<string, unknown>>)
      : [];
    const ageCohorts = Array.isArray(demo.age_cohorts)
      ? (demo.age_cohorts as Array<Record<string, unknown>>)
      : [];
    const incomeSegments = Array.isArray(demo.income_segments)
      ? (demo.income_segments as Array<Record<string, unknown>>)
      : [];
    const curvePoints = Array.isArray(priceCurve.curve_points)
      ? (priceCurve.curve_points as Array<Record<string, unknown>>)
      : [];
    const frictionPoints = Array.isArray(frictionActions.friction_points)
      ? (frictionActions.friction_points as Array<Record<string, unknown>>)
      : [];
    const actionRecs = Array.isArray(frictionActions.actionable_recommendations)
      ? (frictionActions.actionable_recommendations as unknown[])
      : [];
    const reviews = Array.isArray(frictionActions.exemplar_reviews) && frictionActions.exemplar_reviews.length > 0
      ? (frictionActions.exemplar_reviews as Array<Record<string, unknown>>)
      : Array.isArray(res.qualitative_exemplar_reviews)
      ? (res.qualitative_exemplar_reviews as Array<Record<string, unknown>>)
      : [];
    const brutal = (res.brutal_reality_check || {}) as Record<string, unknown>;

    const intent = String(execSummary.adoption_score_pct ?? macro.blended_purchase_intent_pct ?? "—");
    const ciBounds = Array.isArray(execSummary.confidence_interval_pct) ? execSummary.confidence_interval_pct : null;
    const rating = String(execSummary.mean_predicted_rating ?? macro.mean_predicted_rating ?? "—");
    const npsScore = String(execSummary.nps_score ?? nps.score ?? "—");
    const affinity = String(execSummary.neural_affinity_score ?? macro.neural_affinity_score ?? "—");
    const rawRuntime = res.execution_time_seconds ?? res.simulation_runtime_sec;
    const runtimeLabel = formatDurationLabel(rawRuntime);
    const rawEvalCount = Number(res.personas_evaluated ?? res.evaluated_sample_size ?? 0);
    const sampleEvaluatedFormatted = rawEvalCount > 0 ? rawEvalCount.toLocaleString("en-IN") : "—";
    const adoptersCountRaw = Number(
      res.adopting_consumers_count ??
        execSummary.adopting_consumers_count ??
        macro.adopting_consumers_count ??
        0
    );
    const adoptersCountFormatted =
      adoptersCountRaw > 0 ? adoptersCountRaw.toLocaleString("en-IN") : null;
    const modelCheckpointLabel = String(
      res.model_checkpoint || "Two-Tower v2 (1,281,182 params)"
    );
    const dataSourceLabel = String(res.data_source || "98 DuckDB Parquet Shards (1.47 Cr Pool)");
    const goNoGo = String(execSummary.go_no_go_verdict ?? "");
    const narrative = String(execSummary.summary_narrative ?? "");

    const pillarItems = [
      { key: "pillar_1_market_adoption", title: "1. Market Adoption & Velocity" },
      { key: "pillar_2_price_sensitivity", title: "2. Price Sensitivity & Elasticity" },
      { key: "pillar_3_competitive_positioning", title: "3. Competitive Positioning" },
      { key: "pillar_4_channel_launch_strategy", title: "4. Channel & GTM Launch Strategy" },
      { key: "pillar_5_risks_and_mitigation", title: "5. Risks & Mitigation" },
    ].filter((p) => Boolean(fivePillars[p.key]));

    const rCard = isLight
      ? "rounded-2xl border border-black/[0.08] bg-[rgba(255,255,255,0.68)] text-[#0f172a] backdrop-blur-[22px] shadow-[0_12px_36px_rgba(15,23,42,0.08)]"
      : "rounded-2xl border border-white/[0.12] bg-[rgba(20,22,28,0.58)] text-white backdrop-blur-[22px] shadow-[0_12px_36px_rgba(0,0,0,0.28)]";
    const rSub = isLight
      ? "rounded-xl border border-black/[0.08] bg-white/60"
      : "rounded-xl border border-white/[0.10] bg-white/[0.06]";
    const rMuted = isLight ? "text-[#475569]" : "text-white/65";
    const rBody = isLight ? "text-[#1e293b]" : "text-white/85";

    return (
      <div className="mx-auto w-full max-w-4xl space-y-5">
        <div className={`flex flex-wrap items-center justify-between gap-4 p-5 ${rCard}`}>
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
              <CheckCircle2 className="h-3 w-3" />
              {activeTool === "two_tower" ? "Two-Tower Neural Vector Report" : "5-Pillar Market Report"}
            </span>
            <h2 className="mt-2 text-xl font-semibold tracking-tight">{sim.title}</h2>
            <p className={`text-xs ${rMuted}`}>
              {sampleEvaluatedFormatted} profiles evaluated from 1.47 Crore (14.7 Million) Indian Consumer Profiles &bull;{" "}
              {String(res.target_age_group || "all") === "all"
                ? "All Ages (18–65+)"
                : `Target Age: ${String(res.target_age_group)}`}
              {res.randomized_cohort !== false ? " • Fresh Random Match" : ""} &bull; Saved privately ({sim.created_at.slice(0, 10)})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadSimulationReportPdf(sim)}
              aria-label="Download PDF Report"
              title="Download PDF Report"
              className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition ${
                isLight
                  ? "border-black/15 bg-white/80 text-[#0f172a] hover:bg-white"
                  : "border-white/20 bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              <Download className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={startNewSimulation}
              className="cursor-pointer rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#050505] hover:bg-[#e7e7ec]"
            >
              + New Guided Simulation
            </button>
          </div>
        </div>

        {/* VERIFIED EXECUTION AUDIT TELEMETRY HEADER */}
        <div className={`grid grid-cols-2 gap-3 p-4 sm:grid-cols-4 ${rCard}`}>
          <div>
            <div className={`text-[10px] font-semibold uppercase tracking-wider ${rMuted}`}>
              Personas Evaluated
            </div>
            <div className="mt-1 font-mono text-sm font-semibold">
              {sampleEvaluatedFormatted}
            </div>
            <div className="text-[10px] text-emerald-400">
              {adoptersCountFormatted
                ? `${adoptersCountFormatted} projected adopters`
                : "From 1.47 Cr Indian Pool"}
            </div>
          </div>
          <div>
            <div className={`text-[10px] font-semibold uppercase tracking-wider ${rMuted}`}>
              Compute Time
            </div>
            <div className="mt-1 font-mono text-sm font-semibold">{runtimeLabel}</div>
            <div className={`text-[10px] ${rMuted}`}>Vectorized CPU Inference</div>
          </div>
          <div>
            <div className={`text-[10px] font-semibold uppercase tracking-wider ${rMuted}`}>
              Model Checkpoint
            </div>
            <div className="mt-1 truncate font-mono text-xs font-semibold" title={modelCheckpointLabel}>
              {modelCheckpointLabel}
            </div>
            <div className={`text-[10px] ${rMuted}`}>PyTorch Locked Weights</div>
          </div>
          <div>
            <div className={`text-[10px] font-semibold uppercase tracking-wider ${rMuted}`}>
              Data Source
            </div>
            <div className="mt-1 truncate font-mono text-xs font-semibold" title={dataSourceLabel}>
              {dataSourceLabel}
            </div>
            <div className={`text-[10px] ${rMuted}`}>1.47 Crore Indian Profiles</div>
          </div>
        </div>

        {(goNoGo || narrative) && (
          <div className={`p-5 ${rCard} border-emerald-400/25`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                Executive Verdict
              </div>
              {ciBounds && ciBounds.length === 2 && (
                <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${isLight ? "border-black/10 bg-white/60 text-[#0f172a]" : "border-white/15 bg-white/10 text-white/85"}`}>
                  95% CI: {String(ciBounds[0])}% – {String(ciBounds[1])}%
                </span>
              )}
            </div>
            {goNoGo && <div className="mt-1.5 text-base font-semibold">{goNoGo}</div>}
            {narrative && <p className={`mt-2 text-xs leading-relaxed ${rBody}`}>{narrative}</p>}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(() => {
            const cashNum = Number(macro.cash_purchase_intent_pct ?? NaN);
            const emiNum = Number(macro.financed_purchase_intent_pct ?? NaN);
            const hasEmiSplit =
              Number.isFinite(cashNum) && Number.isFinite(emiNum) && Math.abs(emiNum - cashNum) >= 0.1;
            const intentNum = Number(intent);
            const intentTone =
              Number.isFinite(intentNum) && intentNum >= 55
                ? "text-emerald-300"
                : Number.isFinite(intentNum) && intentNum >= 35
                ? "text-white"
                : "text-amber-300";

            const ratingNum = Number(rating);
            const ratingTone =
              Number.isFinite(ratingNum) && ratingNum >= 3.8
                ? "text-emerald-300"
                : Number.isFinite(ratingNum) && ratingNum >= 3.0
                ? "text-white"
                : "text-amber-300";

            const npsNum = Number(npsScore);
            const npsDisplay = Number.isFinite(npsNum)
              ? `${npsNum > 0 ? "+" : ""}${npsNum.toFixed(1)}`
              : npsScore;
            const npsTone =
              Number.isFinite(npsNum) && npsNum >= 20
                ? "text-emerald-300"
                : Number.isFinite(npsNum) && npsNum >= 0
                ? "text-white"
                : "text-amber-300";

            const affNum = Number(affinity);
            const affDisplay = Number.isFinite(affNum)
              ? `${affNum > 0 ? "+" : ""}${affNum.toFixed(3)}`
              : affinity;
            const affTone =
              Number.isFinite(affNum) && affNum >= 0.2
                ? "text-emerald-300"
                : Number.isFinite(affNum) && affNum >= 0
                ? "text-white"
                : "text-amber-300";
            const affLabel =
              !Number.isFinite(affNum)
                ? "PyTorch Cosine Match"
                : affNum >= 0.25
                ? "Strong Vector Fit · Cosine"
                : affNum >= 0.0
                ? "Moderate Fit · Cosine"
                : "Friction Signal · Cosine";

            return (
              <>
                <div className={`flex flex-col justify-between p-4 ${rCard}`}>
                  <div className={`text-[11px] font-medium uppercase tracking-wider ${rMuted}`}>
                    Blended Intent
                  </div>
                  <div className={`mt-2 font-mono text-2xl font-bold tabular-nums ${intentTone}`}>
                    {intent}%
                  </div>
                  <div className={`mt-1.5 text-[11px] ${rMuted}`}>
                    {hasEmiSplit
                      ? `Cash ${cashNum.toFixed(1)}% · EMI ${emiNum.toFixed(1)}%`
                      : "Cash / UPI Direct Checkout"}
                  </div>
                </div>

                <div className={`flex flex-col justify-between p-4 ${rCard}`}>
                  <div className={`text-[11px] font-medium uppercase tracking-wider ${rMuted}`}>
                    Mean Rating
                  </div>
                  <div className="mt-2 flex items-baseline gap-1 font-mono tabular-nums">
                    <span className={`text-2xl font-bold ${ratingTone}`}>{rating}</span>
                    <span className={`text-sm font-medium ${rMuted}`}>/ 5.0</span>
                  </div>
                  <div className={`mt-1.5 text-[11px] ${rMuted}`}>Stage-1 Neural Regressor</div>
                </div>

                <div className={`flex flex-col justify-between p-4 ${rCard}`}>
                  <div className={`text-[11px] font-medium uppercase tracking-wider ${rMuted}`}>
                    Net Promoter Score
                  </div>
                  <div className={`mt-2 font-mono text-2xl font-bold tabular-nums ${npsTone}`}>
                    {npsDisplay}
                  </div>
                  <div className={`mt-1.5 text-[11px] ${rMuted}`}>
                    Promoters {String(nps.promoters_pct ?? "—")}% &bull; Detractors{" "}
                    {String(nps.detractors_pct ?? "0")}%
                  </div>
                </div>

                <div className={`flex flex-col justify-between p-4 ${rCard}`}>
                  <div className={`text-[11px] font-medium uppercase tracking-wider ${rMuted}`}>
                    Two-Tower Affinity
                  </div>
                  <div className={`mt-2 font-mono text-2xl font-bold tabular-nums ${affTone}`}>
                    {affDisplay}
                  </div>
                  <div className={`mt-1.5 text-[11px] ${rMuted}`}>{affLabel}</div>
                </div>
              </>
            );
          })()}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className={`p-5 ${rCard}`}>
            <h3 className="mb-3 text-sm font-semibold">Price Perception Breakdown</h3>
            <div className="space-y-2.5 text-xs">
              {[
                { label: "Great Value", val: Number(pricePerc.great_value_pct ?? 0), color: "bg-emerald-400" },
                { label: "Fair Price", val: Number(pricePerc.fair_pct ?? 0), color: isLight ? "bg-[#0f172a]" : "bg-white" },
                { label: "Too Expensive", val: Number(pricePerc.too_expensive_pct ?? 0), color: "bg-amber-400" },
              ].map((bar) => (
                <div key={bar.label}>
                  <div className={`mb-1 flex justify-between ${rBody}`}>
                    <span>{bar.label}</span>
                    <span className="font-semibold">{bar.val}%</span>
                  </div>
                  <div className={`h-1.5 w-full overflow-hidden rounded-full ${isLight ? "bg-black/10" : "bg-white/10"}`}>
                    <div
                      className={`h-full ${bar.color}`}
                      style={{ width: `${Math.min(100, Math.max(0, bar.val))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`p-5 ${rCard}`}>
            <h3 className="mb-3 text-sm font-semibold">Top Resonating States</h3>
            {topStates.length === 0 ? (
              <p className={`text-xs ${rMuted}`}>No regional ranking returned.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {topStates.slice(0, 6).map((g, idx) => (
                  <div key={idx} className={`flex items-center justify-between border-b pb-1.5 ${isLight ? "border-black/5" : "border-white/5"}`}>
                    <span className={rBody}>{String(g.state ?? g.region ?? `State ${idx + 1}`)}</span>
                    <span className="font-semibold">
                      {String(g.purchase_intent ?? g.avg_intent_pct ?? g.intent_pct ?? g.score ?? "—")}% intent
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {(priceCurve.optimal_price_inr !== undefined || curvePoints.length > 0) && (
          <div className={`p-5 ${rCard}`}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Price Elasticity &amp; Revenue Sweet Spot</h3>
              {Boolean(priceCurve.elasticity_verdict) && (
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] ${isLight ? "border-black/10 bg-white/60 text-[#0f172a]" : "border-white/15 bg-white/10 text-white/85"}`}>
                  {String(priceCurve.elasticity_verdict)} (Ep = {String(priceCurve.local_price_elasticity ?? "—")})
                </span>
              )}
            </div>
            <div className="mb-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
              <div className={`p-3 ${rSub}`}>
                <div className={`text-[10px] uppercase tracking-wider ${rMuted}`}>Proposed Price</div>
                <div className="mt-1 text-base font-bold">
                  ₹{Number(priceCurve.current_price_inr ?? 0).toLocaleString("en-IN")}
                </div>
              </div>
              <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3">
                <div className="text-[10px] uppercase tracking-wider text-emerald-400">Optimal Revenue Price</div>
                <div className="mt-1 text-base font-bold">
                  ₹{Number(priceCurve.optimal_price_inr ?? 0).toLocaleString("en-IN")}
                </div>
              </div>
              <div className={`p-3 ${rSub}`}>
                <div className={`text-[10px] uppercase tracking-wider ${rMuted}`}>Max Volume Price</div>
                <div className="mt-1 text-base font-bold">
                  ₹{Number(priceCurve.volume_penetration_price_inr ?? 0).toLocaleString("en-IN")}
                </div>
              </div>
            </div>
            {Boolean(priceCurve.margin_vs_volume_tradeoff) && (
              <p className={`mb-3 text-xs ${rBody}`}>{String(priceCurve.margin_vs_volume_tradeoff)}</p>
            )}
            {curvePoints.length > 0 && (
              <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4 lg:grid-cols-7">
                {curvePoints.slice(0, 7).map((pt, idx) => {
                  const ptPrice = Number(pt.price_inr ?? pt.price ?? 0);
                  const ptIntent =
                    pt.purchase_intent_pct ?? pt.demand_intent_pct ?? pt.adoption_pct ?? pt.intent_pct;
                  const ptRev = pt.revenue_index;
                  const isOptimal = Math.abs(ptPrice - Number(priceCurve.optimal_price_inr ?? -1)) < 0.5;
                  const isCurrent = Math.abs(ptPrice - Number(priceCurve.current_price_inr ?? -1)) < 0.5;

                  return (
                    <div
                      key={idx}
                      className={`rounded-xl border p-2.5 ${
                        isOptimal
                          ? "border-emerald-400/45 bg-emerald-500/10"
                          : isCurrent
                          ? isLight
                            ? "border-black/25 bg-white/80"
                            : "border-white/30 bg-white/15"
                          : isLight
                          ? "border-black/[0.08] bg-white/60"
                          : "border-white/10 bg-white/[0.06]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-[11px] font-semibold text-white">
                          ₹{ptPrice.toLocaleString("en-IN")}
                        </span>
                        {isOptimal && (
                          <span className="rounded bg-emerald-500/20 px-1 py-0.5 text-[9px] font-semibold text-emerald-300">
                            OPT
                          </span>
                        )}
                        {!isOptimal && isCurrent && (
                          <span className="rounded bg-white/10 px-1 py-0.5 text-[9px] font-medium text-[#d7d7de]">
                            NOW
                          </span>
                        )}
                      </div>
                      <div className="mt-1 font-mono text-[11px] font-semibold text-emerald-300">
                        {ptIntent !== undefined ? `${Number(ptIntent).toFixed(1)}% intent` : "—% intent"}
                      </div>
                      {ptRev !== undefined && (
                        <div className="mt-0.5 font-mono text-[10px] text-[#7c7c86]">
                          Rev ₹{Number(ptRev).toLocaleString("en-IN")}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {(cityTiers.length > 0 || ageCohorts.length > 0 || incomeSegments.length > 0) && (
          <div className={`p-5 ${rCard}`}>
            <h3 className="mb-3 text-sm font-semibold">Demographic Cohort Breakdown</h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                { title: "City Tiers", rows: cityTiers },
                { title: "Age Cohorts", rows: ageCohorts },
                { title: "Income Segments", rows: incomeSegments },
              ].map((group) => (
                <div key={group.title} className={`p-3.5 text-xs ${rSub}`}>
                  <div className={`mb-2 text-[10px] font-semibold uppercase tracking-wider ${rMuted}`}>
                    {group.title}
                  </div>
                  {group.rows.length === 0 ? (
                    <p className={rMuted}>No cohort data.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {group.rows.slice(0, 5).map((row, idx) => (
                        <div key={idx} className={`flex items-center justify-between gap-2 border-b pb-1 ${isLight ? "border-black/5" : "border-white/5"}`}>
                          <span className={`truncate ${rBody}`}>{String(row.segment ?? `Segment ${idx + 1}`)}</span>
                          <span className="shrink-0 font-semibold">{String(row.adoption_pct ?? "—")}%</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {pillarItems.length > 0 && (
          <div className={`p-5 ${rCard}`}>
            <h3 className="mb-3 text-sm font-semibold">5-Pillar Deep Analysis</h3>
            <div className="grid grid-cols-1 gap-3 text-xs md:grid-cols-2">
              {pillarItems.map((p) => (
                <div key={p.key} className={`p-3.5 ${rSub}`}>
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                    {p.title}
                  </div>
                  <p className={`leading-relaxed ${rBody}`}>{String(fivePillars[p.key])}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {(frictionPoints.length > 0 || actionRecs.length > 0) && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {frictionPoints.length > 0 && (
              <div className={`p-5 ${rCard}`}>
                <h3 className="mb-3 text-sm font-semibold">Consumer Friction Points</h3>
                <div className="space-y-2.5 text-xs">
                  {frictionPoints.slice(0, 4).map((fp, i) => (
                    <div key={i} className={`p-3 ${rSub}`}>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="font-semibold">{String(fp.title ?? `Risk ${i + 1}`)}</span>
                        {Boolean(fp.severity) && (
                          <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-400">
                            {String(fp.severity)}
                          </span>
                        )}
                      </div>
                      <p className={`leading-relaxed ${rBody}`}>{String(fp.detail ?? "")}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {actionRecs.length > 0 && (
              <div className={`p-5 ${rCard}`}>
                <h3 className="mb-3 text-sm font-semibold">Actionable Playbook Recommendations</h3>
                <ul className={`space-y-2 text-xs ${rBody}`}>
                  {actionRecs.slice(0, 6).map((rec, i) => (
                    <li key={i} className={`flex items-start gap-2 p-3 ${rSub}`}>
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span className="leading-relaxed">{String(rec)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {Object.keys(brutal).length > 0 && (() => {
          const standing = brutal.standing_vs_competitors ? String(brutal.standing_vs_competitors) : null;
          const competitors = Array.isArray(brutal.competitors_detected)
            ? (brutal.competitors_detected as unknown[]).map(String).filter(Boolean)
            : [];
          const ladder = Array.isArray(brutal.detected_price_ladder_inr)
            ? (brutal.detected_price_ladder_inr as unknown[]).map((n) => `₹${Number(n).toLocaleString("en-IN")}`)
            : [];
          const medianPrice =
            typeof brutal.market_median_price_inr === "number"
              ? `₹${brutal.market_median_price_inr.toLocaleString("en-IN")}`
              : null;
          const praises = Array.isArray(brutal.objective_praises)
            ? (brutal.objective_praises as Array<Record<string, unknown>>)
            : [];

          if (!standing && competitors.length === 0 && praises.length === 0 && !medianPrice) {
            return null;
          }

          return (
            <div className={`p-5 ${rCard}`}>
              <h3 className="mb-3 text-sm font-semibold">Competitive &amp; Market Reality Check</h3>
              <div className={`grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 ${rBody}`}>
                {standing && (
                  <div className={`p-3.5 ${rSub}`}>
                    <div className={`mb-1 text-[10px] font-semibold uppercase tracking-wider ${rMuted}`}>
                      Standing vs Competitors
                    </div>
                    <div className="leading-relaxed">{standing}</div>
                  </div>
                )}
                {competitors.length > 0 && (
                  <div className={`p-3.5 ${rSub}`}>
                    <div className={`mb-1 text-[10px] font-semibold uppercase tracking-wider ${rMuted}`}>
                      Competitors Detected
                    </div>
                    <div className="leading-relaxed">{competitors.join(" • ")}</div>
                  </div>
                )}
                {medianPrice && (
                  <div className={`p-3.5 ${rSub}`}>
                    <div className={`mb-1 text-[10px] font-semibold uppercase tracking-wider ${rMuted}`}>
                      Detected Market Median
                    </div>
                    <div className="font-mono text-sm font-semibold">{medianPrice}</div>
                  </div>
                )}
                {ladder.length > 0 && (
                  <div className={`p-3.5 ${rSub}`}>
                    <div className={`mb-1 text-[10px] font-semibold uppercase tracking-wider ${rMuted}`}>
                      Price Ladder Observed
                    </div>
                    <div className="leading-relaxed">{ladder.slice(0, 8).join(" • ")}</div>
                  </div>
                )}
              </div>
              {praises.length > 0 && (
                <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  {praises.slice(0, 4).map((p, idx) => (
                    <div key={idx} className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-3.5">
                      <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                        {String(p.pillar ?? "Core Strength")}
                      </div>
                      <p className={`leading-relaxed ${rBody}`}>{String(p.finding ?? "")}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {reviews.length > 0 && (
          <div className={`p-5 ${rCard}`}>
            <h3 className="mb-3 text-sm font-semibold">Exemplar Consumer Reactions</h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {reviews.slice(0, 4).map((rev, i) => {
                const demoInfo = (rev.demographics || {}) as Record<string, unknown>;
                const genRev = (rev.generated_review || {}) as Record<string, unknown>;
                const st1 = (rev.stage_1_predictions || {}) as Record<string, unknown>;

                const roleTitle = String(
                  rev.exemplar_role ?? rev.persona_name ?? rev.persona_id ?? `Persona ${i + 1}`
                );
                const reviewText = String(
                  genRev.review_text ??
                    rev.qualitative_review ??
                    rev.verdict ??
                    rev.summary ??
                    "Evaluation completed."
                );
                const sublineParts = [
                  demoInfo.age ? `${String(demoInfo.age)}yo` : null,
                  demoInfo.occupation ? String(demoInfo.occupation) : null,
                  demoInfo.city ? String(demoInfo.city) : null,
                  genRev.language ? `(${String(genRev.language)})` : null,
                ].filter(Boolean);
                const objections = Array.isArray(genRev.main_objections)
                  ? (genRev.main_objections as unknown[]).map(String).filter(Boolean)
                  : [];
                const improvements = Array.isArray(genRev.suggested_improvements)
                  ? (genRev.suggested_improvements as unknown[]).map(String).filter(Boolean)
                  : [];

                return (
                  <div key={i} className={`flex flex-col justify-between p-4 text-xs ${rSub}`}>
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold">{roleTitle}</span>
                        {st1.predicted_rating !== undefined && (
                          <span className="rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-400">
                            {String(st1.predicted_rating)}★ &bull; {String(st1.purchase_intent ?? "—")}% Intent
                          </span>
                        )}
                      </div>
                      {sublineParts.length > 0 && (
                        <div className={`mt-0.5 text-[11px] ${rMuted}`}>{sublineParts.join(" • ")}</div>
                      )}
                      <p className={`mt-2.5 leading-relaxed ${rBody}`}>&ldquo;{reviewText}&rdquo;</p>
                    </div>

                    {(objections.length > 0 || improvements.length > 0) && (
                      <div className="mt-3 space-y-1.5 border-t border-white/5 pt-2.5 text-[11px]">
                        {objections.length > 0 && (
                          <div className="text-amber-300/90">
                            <span className="font-semibold">Key Objection:</span> {objections[0]}
                          </div>
                        )}
                        {improvements.length > 0 && (
                          <div className="text-emerald-300/90">
                            <span className="font-semibold">Suggested Fix:</span> {improvements[0]}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  function renderProgressiveGuide() {
    const subOptions = SECTOR_SUBCATEGORIES[industry] || SECTOR_SUBCATEGORIES["Other / Emerging Category"];
    const parsedCohort = Math.min(14700000, Math.max(1000, Math.round(Number(sampleSize) || 10000)));
    const est = estimateCohortDuration(parsedCohort);
    const pctComplete = simLoading
      ? Math.min(95, Math.max(8, Math.round((simElapsedSec / Math.max(est.expectedSec, 1)) * 100)))
      : 0;

    const glassCardCls = isLight
      ? "w-full rounded-[26px] bg-white/85 backdrop-blur-[26px] backdrop-saturate-[115%] shadow-[inset_0_0_0_1px_rgba(15,23,42,0.10),0_22px_60px_rgba(15,23,42,0.16)] text-[#111216] transition-colors"
      : "w-full rounded-[26px] bg-[rgba(41,41,43,0.94)] backdrop-blur-[26px] backdrop-saturate-[112%] shadow-[inset_0_0_0_1px_rgba(214,228,255,0.14),0_22px_60px_rgba(0,0,0,0.34)] text-white transition-colors";

    const chipCls = isLight
      ? "inline-flex h-[30px] cursor-pointer items-center gap-1.5 rounded-[9px] border border-black/[0.08] bg-black/[0.04] px-3 text-[11px] font-medium text-[#3f3f46] transition hover:bg-black/[0.08] hover:text-[#111216]"
      : "inline-flex h-[30px] cursor-pointer items-center gap-1.5 rounded-[9px] border border-white/[0.06] bg-gradient-to-b from-white/[0.09] via-white/[0.05] to-white/[0.038] px-3 text-[11px] font-medium text-[#909093] transition hover:from-white/[0.14] hover:to-white/[0.07] hover:text-[#d4d4d8]";

    const handlePrimaryAdvance = () => {
      if (!validateCurrentStep()) return;
      if (stepIdx < totalSteps - 1) {
        goToStep(stepIdx + 1);
        return;
      }
      runMarketSimulation();
    };

    const stepHeading = [
      "What product or concept would you like to test today?",
      "Select brand, industry sector & segment.",
      "Refine the product category label.",
      "What is your target launch price?",
      "How novel is it & who is it for?",
      "Describe the core USP & cohort scale.",
    ][stepIdx];

    if (simLoading || docExtracting) {
      return (
        <div className="mx-auto flex min-h-[calc(100vh-8.5rem)] w-full max-w-[708px] flex-col items-center justify-center py-6">
          <div className={`${glassCardCls} max-w-[460px] p-7 text-center`}>
            <p className={`text-sm font-medium ${isLight ? "text-[#111216]" : "text-white"}`}>
              {docExtracting ? "Extracting product details from document..." : "Running simulation..."}
            </p>
            <div className={`mt-4 h-1.5 w-full overflow-hidden rounded-full ${isLight ? "bg-black/10" : "bg-white/10"}`}>
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${docExtracting ? 22 : pctComplete}%`,
                  background: "linear-gradient(163deg, #FBBC94 0%, #F49D70 46%, #E88654 100%)",
                }}
              />
            </div>
            {!docExtracting && (
              <p className={`mt-2.5 font-mono text-[11px] ${isLight ? "text-[#52525b]" : "text-[#98999C]"}`}>
                {formatElapsedClock(simElapsedSec)}
              </p>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="mx-auto flex min-h-[calc(100vh-8.5rem)] w-full max-w-[708px] flex-col items-center justify-between py-6">
        <div className="flex-1" />

        {/* CENTERED FASTSHOT COMPOSER HERO */}
        <div
          ref={stepCardRef}
          onKeyDown={handleStepKeyDown}
          className="w-full text-center"
        >
          {stepIdx > 0 && (
            <div className="mb-3 flex items-center justify-center gap-2 text-[11px] font-medium tracking-wide text-white/80 drop-shadow-[0_1px_8px_rgba(0,0,0,0.45)]">
              <button
                type="button"
                onClick={() => goToStep(stepIdx - 1)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 text-white/85 backdrop-blur-md transition hover:bg-black/40 hover:text-white"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>Back</span>
              </button>
              <span>&bull;</span>
              <span>
                Step {stepIdx + 1} of {totalSteps}
              </span>
            </div>
          )}

          <h2 className="mx-auto mb-7 max-w-[640px] text-[26px] leading-[1.12] font-[410] tracking-[0.0018em] text-white drop-shadow-[0_2px_22px_rgba(0,0,0,0.45)] sm:text-[34px]">
            {stepHeading}
          </h2>

          {/* FASTSHOT GLASS COMPOSER CARD */}
          <div
            className={`${glassCardCls} text-left ${
              simError ? "ring-1 ring-red-400/75" : ""
            }`}
          >
            {/* Top Band: Active Step Input */}
            <div className="px-6 pt-5 pb-3">
              {stepIdx === 0 && (
                <input
                  autoFocus
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="Build a fintech tracking app or zero-sugar millet cold brew..."
                  className={`w-full bg-transparent text-[14px] leading-[1.4] outline-none ${
                    isLight
                      ? "text-[#111216] placeholder-[#71717a]"
                      : "text-white placeholder-[#8B8C8E]"
                  }`}
                />
              )}

              {stepIdx === 1 && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className={`mb-1 block text-[11px] font-medium ${isLight ? "text-[#52525b]" : "text-[#98999C]"}`}>
                        Industry Sector
                      </label>
                      <select
                        value={industry}
                        onChange={(e) => {
                          const nextInd = e.target.value;
                          setIndustry(nextInd);
                          setIndustryPicked(true);
                          const firstSub = SECTOR_SUBCATEGORIES[nextInd]?.[0];
                          if (firstSub) setCategory(firstSub);
                        }}
                        className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${
                          isLight
                            ? "border-black/15 bg-white text-[#111216]"
                            : "border-white/12 bg-[#1c1c20] text-white"
                        }`}
                      >
                        {INDUSTRIES.map((ind) => (
                          <option key={ind} value={ind}>
                            {ind}
                          </option>
                        ))}
                      </select>
                    </div>
                    {industryPicked && (
                      <div ref={subOptionRef}>
                        <label className={`mb-1 block text-[11px] font-medium ${isLight ? "text-[#52525b]" : "text-[#98999C]"}`}>
                          Target Segment
                        </label>
                        <select
                          value={subOptions.includes(category) ? category : subOptions[0]}
                          onChange={(e) => setCategory(e.target.value)}
                          className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${
                            isLight
                              ? "border-black/15 bg-white text-[#111216]"
                              : "border-white/12 bg-[#1c1c20] text-white"
                          }`}
                        >
                          {subOptions.map((sub) => (
                            <option key={sub} value={sub}>
                              {sub}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="Brand name (e.g. Aaru India)"
                    className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${
                      isLight
                        ? "border-black/15 bg-white text-[#111216] placeholder-[#71717a]"
                        : "border-white/12 bg-[#1c1c20] text-white placeholder-[#8B8C8E]"
                    }`}
                  />
                </div>
              )}

              {stepIdx === 2 && (
                <input
                  autoFocus
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="e.g. Functional RTD Beverages"
                  className={`w-full bg-transparent text-[14px] leading-[1.4] outline-none ${
                    isLight
                      ? "text-[#111216] placeholder-[#71717a]"
                      : "text-white placeholder-[#8B8C8E]"
                  }`}
                />
              )}

              {stepIdx === 3 && (
                <div className="flex items-center gap-2">
                  <span className={`text-sm font-medium ${isLight ? "text-[#52525b]" : "text-[#8B8C8E]"}`}>
                    ₹
                  </span>
                  <input
                    autoFocus
                    type="number"
                    min={1}
                    value={priceInr}
                    onChange={(e) => setPriceInr(e.target.value)}
                    placeholder="499"
                    className={`w-full bg-transparent text-[15px] font-medium outline-none ${
                      isLight
                        ? "text-[#111216] placeholder-[#71717a]"
                        : "text-white placeholder-[#8B8C8E]"
                    }`}
                  />
                </div>
              )}

              {stepIdx === 4 && (
                <div className="space-y-3">
                  <div>
                    <div className={`mb-1.5 text-[11px] font-medium ${isLight ? "text-[#52525b]" : "text-[#98999C]"}`}>
                      Innovation Level
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          "Incremental Upgrade",
                          "Substantial Innovation",
                          "Breakthrough / Radical New Category",
                        ] as const
                      ).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setNovelty(lvl)}
                          className={`cursor-pointer rounded-[9px] border px-3 py-1.5 text-[11px] font-medium transition ${
                            novelty === lvl
                              ? isLight
                                ? "border-[#111216] bg-[#111216] text-white"
                                : "border-white bg-white text-[#050505]"
                              : isLight
                              ? "border-black/10 bg-black/[0.04] text-[#3f3f46] hover:bg-black/[0.08]"
                              : "border-white/10 bg-white/[0.05] text-[#c5c5ce] hover:bg-white/[0.1]"
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className={`mb-1.5 text-[11px] font-medium ${isLight ? "text-[#52525b]" : "text-[#98999C]"}`}>
                      Target Age Group
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {TARGET_AGE_GROUPS.map((grp) => {
                        const isPicked = targetAgeGroup === grp.id;
                        return (
                          <button
                            key={grp.id}
                            type="button"
                            onClick={() => setTargetAgeGroup(grp.id)}
                            className={`cursor-pointer rounded-[9px] border px-2.5 py-1 text-[11px] font-medium transition ${
                              isPicked
                                ? isLight
                                  ? "border-[#111216] bg-[#111216] text-white"
                                  : "border-white bg-white text-[#050505]"
                                : isLight
                                ? "border-black/10 bg-black/[0.04] text-[#3f3f46] hover:bg-black/[0.08]"
                                : "border-white/10 bg-white/[0.05] text-[#c5c5ce] hover:bg-white/[0.1]"
                            }`}
                          >
                            {grp.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {stepIdx === 5 && (
                <div className="space-y-3">
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                      if (simError) setSimError("");
                    }}
                    placeholder="Describe your product USP (e.g. 15g plant protein, zero refined sugar)..."
                    className={`w-full resize-none bg-transparent text-[13.5px] leading-[1.4] outline-none ${
                      isLight
                        ? "text-[#111216] placeholder-[#71717a]"
                        : "text-white placeholder-[#8B8C8E]"
                    }`}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {COHORT_SCALE_TIERS.map((tier) => {
                        const isSelected = parsedCohort === tier.value;
                        return (
                          <button
                            key={tier.id}
                            type="button"
                            onClick={() => setSampleSize(String(tier.value))}
                            className={`cursor-pointer rounded-[9px] border px-2.5 py-1 text-[11px] font-medium transition ${
                              isSelected
                                ? isLight
                                  ? "border-[#111216] bg-[#111216] text-white"
                                  : "border-white bg-white text-[#050505]"
                                : isLight
                                ? "border-black/10 bg-black/[0.04] text-[#3f3f46] hover:bg-black/[0.08]"
                                : "border-white/10 bg-white/[0.05] text-[#c5c5ce] hover:bg-white/[0.1]"
                            }`}
                          >
                            {tier.title}
                          </button>
                        );
                      })}
                    </div>
                    <input
                      type="number"
                      min={1000}
                      max={14700000}
                      step={1000}
                      value={sampleSize}
                      onChange={(e) => setSampleSize(e.target.value)}
                      aria-label="Custom cohort size"
                      className={`w-28 rounded-[9px] border px-2.5 py-1 font-mono text-[11px] outline-none ${
                        isLight
                          ? "border-black/15 bg-white text-[#111216]"
                          : "border-white/12 bg-[#1c1c20] text-white"
                      }`}
                    />
                  </div>
                </div>
              )}

              {simError && (
                <p className={`mt-2 text-xs font-medium ${isLight ? "text-red-600" : "text-red-400"}`}>
                  &ldquo;{simError}&rdquo;
                </p>
              )}
            </div>

            {/* Bottom Toolbar Row (+ / x tools popover on left + Model / Paperclip / Orange Send Circle right) */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-2 pb-3.5">
              <div ref={toolsMenuRef} className="relative flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setToolsMenuOpen((prev) => !prev)}
                  aria-label={toolsMenuOpen ? "Close tools menu" : "Open tools menu"}
                  title={toolsMenuOpen ? "Close tools" : "Switch tool"}
                  className={`flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-full border transition ${
                    isLight
                      ? "border-black/10 bg-black/[0.05] text-[#111216] hover:bg-black/[0.1]"
                      : "border-white/10 bg-white/[0.08] text-white/90 hover:bg-white/[0.15]"
                  }`}
                >
                  {toolsMenuOpen ? (
                    <X className="h-4 w-4" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                </button>

                {toolsMenuOpen && (
                  <div
                    className={`absolute bottom-full left-0 z-50 mb-2.5 w-56 rounded-2xl border p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.65)] backdrop-blur-xl ${
                      isLight
                        ? "border-black/10 bg-white/95 text-[#111216]"
                        : "border-white/12 bg-[#1b1b1f]/95 text-[#e4e4e7]"
                    }`}
                  >
                    {[
                      { id: "adoption" as EngineToolId, label: "Market Sim", icon: Sparkles },
                      { id: "interview" as EngineToolId, label: "Interview", icon: MessageSquare },
                      { id: "focus_group" as EngineToolId, label: "Focus Group", icon: Users },
                    ].map((item) => {
                      const ItemIcon = item.icon;
                      const isActive = activeTool === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveTool(item.id);
                            setToolsMenuOpen(false);
                          }}
                          className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                            isActive
                              ? isLight
                                ? "bg-black/[0.08] text-[#111216]"
                                : "bg-white/12 text-white"
                              : isLight
                              ? "hover:bg-black/[0.05]"
                              : "hover:bg-white/[0.07]"
                          }`}
                        >
                          <ItemIcon className="h-4 w-4 shrink-0 opacity-80" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}

                    <div
                      className={`my-1.5 border-t ${
                        isLight ? "border-black/10" : "border-white/10"
                      }`}
                    />

                    {[
                      { id: "database" as EngineToolId, label: "1.47Cr Data Query", icon: Database },
                      { id: "two_tower" as EngineToolId, label: "Two-Tower Neural Net", icon: Cpu },
                    ].map((item) => {
                      const ItemIcon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveTool(item.id);
                            setToolsMenuOpen(false);
                          }}
                          className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                            isLight ? "hover:bg-black/[0.05]" : "hover:bg-white/[0.07]"
                          }`}
                        >
                          <ItemIcon className="h-4 w-4 shrink-0 opacity-80" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="ml-auto flex items-center gap-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,.csv,.json,application/pdf,text/plain"
                  onChange={handleDocumentUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload PDF or TXT brief to auto-fill & run simulation"
                  aria-label="Upload PDF or TXT file"
                  className={`cursor-pointer transition-colors ${
                    isLight ? "text-[#52525b] hover:text-[#111216]" : "text-[#A9AAAD] hover:text-white"
                  }`}
                >
                  <Paperclip className="h-[18px] w-[18px]" />
                </button>

                <button
                  type="button"
                  onClick={handlePrimaryAdvance}
                  aria-label={stepIdx < totalSteps - 1 ? "Next step" : "Run simulation"}
                  className="flex h-[35px] w-[35px] shrink-0 cursor-pointer items-center justify-center rounded-full text-white transition hover:brightness-105 active:scale-95"
                  style={{
                    background: "linear-gradient(163deg, #FBBC94 0%, #F49D70 46%, #E88654 100%)",
                    boxShadow: "0 3px 12px rgba(210,110,60,0.34)",
                  }}
                >
                  <ArrowUp className="h-4 w-4 stroke-[2.4]" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1" />

        {/* AARU FOOTER PROOF */}
        <footer className="mt-6 flex flex-col items-center gap-2 text-center">
          <p className="text-[12.5px] font-[480] tracking-[0.0065em] text-white/90 drop-shadow-[0_1px_12px_rgba(0,0,0,0.45)]">
            Powered by 1.47 Cr Indian Consumers &bull; 98 Parquet Shards &bull; 1.28M Neural Params
          </p>
        </footer>
      </div>
    );
  }

  function renderTwoTowerView() {
    const activeTargetSim = selectedSim || simulations[0] || null;
    const res = (activeTargetSim?.pillar_outputs || {}) as Record<string, unknown>;
    const p1 = (res.pillar_1_product_perception || {}) as Record<string, unknown>;
    const p2 = (res.pillar_2_price_sensitivity || {}) as Record<string, unknown>;
    const p3 = (res.pillar_3_demographic_fit || {}) as Record<string, unknown>;
    const p5 = (res.pillar_5_adoption_forecast || {}) as Record<string, unknown>;
    const execSummary = (res.executive_summary || {}) as Record<string, unknown>;
    const audit = (res.execution_audit || {}) as Record<string, unknown>;

    const adoptionPct =
      typeof execSummary.projected_adoption_rate_pct === "number"
        ? execSummary.projected_adoption_rate_pct
        : typeof p5.peak_adoption_pct === "number"
        ? p5.peak_adoption_pct
        : null;
    const optPrice =
      typeof p2.optimal_revenue_price_inr === "number"
        ? p2.optimal_revenue_price_inr
        : null;
    const topStates = Array.isArray(p3.top_resonating_states)
      ? (p3.top_resonating_states as Array<Record<string, unknown>>).slice(0, 4)
      : [];

    const glassCard = isLight
      ? "rounded-[24px] bg-[rgba(255,255,255,0.68)] p-6 text-[#0f172a] backdrop-blur-[24px] shadow-[inset_0_0_0_1px_rgba(15,23,42,0.08),0_18px_48px_rgba(15,23,42,0.12)]"
      : "rounded-[24px] bg-[rgba(20,22,28,0.58)] p-6 text-white backdrop-blur-[24px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12),0_18px_48px_rgba(0,0,0,0.28)]";

    const subBox = isLight
      ? "rounded-2xl border border-black/[0.08] bg-white/55 p-4"
      : "rounded-2xl border border-white/[0.10] bg-white/[0.06] p-4";

    return (
      <div className="mx-auto w-full max-w-4xl space-y-5 py-2">
        {/* TWO-TOWER DUAL-ENCODER ARCHITECTURE */}
        <div className={glassCard}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wider ${isLight ? "text-[#52525b]" : "text-[#98999C]"}`}>
                <Cpu className="h-4 w-4 text-[#F49D70]" />
                <span>Two-Tower Dual-Encoder Neural Net</span>
              </div>
              <h2 className="mt-1.5 text-xl font-semibold tracking-tight">
                Consumer-Product Vector Alignment Engine
              </h2>
            </div>
            <span className={`rounded-full px-3 py-1 font-mono text-[11px] font-medium ${isLight ? "bg-black/10 text-[#111216]" : "bg-white/10 text-white/90"}`}>
              1,284,096 Params &bull; 98 Parquet Shards
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className={subBox}>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#F49D70]">
                Tower A &bull; Consumer Encoder
              </div>
              <div className="mt-1.5 text-sm font-semibold">1.47 Cr Indian Personas</div>
              <p className={`mt-1 text-xs leading-relaxed ${isLight ? "text-[#52525b]" : "text-[#9a9aa3]"}`}>
                Encodes age bracket, income decile, city tier (T1/T2/T3), state, occupation &amp; digital affinity into a 128-d L2 vector.
              </p>
            </div>

            <div className={subBox}>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#F49D70]">
                Fusion Core &bull; Cosine MLP
              </div>
              <div className="mt-1.5 text-sm font-semibold">Stage-1 + Stage-2 Fusion</div>
              <p className={`mt-1 text-xs leading-relaxed ${isLight ? "text-[#52525b]" : "text-[#9a9aa3]"}`}>
                Computes cosine dot-product alignment, affordability elasticity, and Bass innovation-imitation weights per persona.
              </p>
            </div>

            <div className={subBox}>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#F49D70]">
                Tower B &bull; Product Encoder
              </div>
              <div className="mt-1.5 text-sm font-semibold">Concept &amp; Price Embedding</div>
              <p className={`mt-1 text-xs leading-relaxed ${isLight ? "text-[#52525b]" : "text-[#9a9aa3]"}`}>
                Embeds sector, sub-segment, INR launch price, Bass novelty level &amp; USP semantics into matching 128-d space.
              </p>
            </div>
          </div>
        </div>

        {/* TESTED PRODUCT NEURAL NET TELEMETRY */}
        {activeTargetSim ? (
          <div className={glassCard}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <div className={`text-[11px] font-medium uppercase tracking-wider ${isLight ? "text-[#52525b]" : "text-[#98999C]"}`}>
                  Tested Product Neural Breakdown
                </div>
                <h3 className="mt-1 text-lg font-semibold">{activeTargetSim.title}</h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {simulations.length > 1 && (
                  <select
                    value={activeTargetSim.id}
                    onChange={(e) => {
                      const found = simulations.find((s) => s.id === e.target.value);
                      if (found) setSelectedSim(found);
                    }}
                    className={`rounded-xl border px-3 py-1.5 text-xs outline-none ${
                      isLight
                        ? "border-black/15 bg-white text-[#111216]"
                        : "border-white/15 bg-[#141418] text-white"
                    }`}
                  >
                    {simulations.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSim(activeTargetSim);
                    setActiveTool("adoption");
                  }}
                  className="cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold text-white transition hover:brightness-105"
                  style={{
                    background: "linear-gradient(163deg, #FBBC94 0%, #F49D70 46%, #E88654 100%)",
                  }}
                >
                  Open Full Report
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className={subBox}>
                <div className={`text-[10px] uppercase tracking-wider ${isLight ? "text-[#52525b]" : "text-[#8e8e98]"}`}>
                  Neural Adoption
                </div>
                <div className="mt-1 font-mono text-xl font-semibold">
                  {adoptionPct !== null ? `${adoptionPct.toFixed(1)}%` : "—"}
                </div>
              </div>
              <div className={subBox}>
                <div className={`text-[10px] uppercase tracking-wider ${isLight ? "text-[#52525b]" : "text-[#8e8e98]"}`}>
                  Optimal Price
                </div>
                <div className="mt-1 font-mono text-xl font-semibold">
                  {optPrice !== null ? `₹${optPrice.toLocaleString("en-IN")}` : "—"}
                </div>
              </div>
              <div className={subBox}>
                <div className={`text-[10px] uppercase tracking-wider ${isLight ? "text-[#52525b]" : "text-[#8e8e98]"}`}>
                  Profiles Scored
                </div>
                <div className="mt-1 font-mono text-xl font-semibold">
                  {typeof audit.sample_size_evaluated === "number"
                    ? audit.sample_size_evaluated.toLocaleString("en-IN")
                    : "10,000"}
                </div>
              </div>
              <div className={subBox}>
                <div className={`text-[10px] uppercase tracking-wider ${isLight ? "text-[#52525b]" : "text-[#8e8e98]"}`}>
                  Perception Fit
                </div>
                <div className="mt-1 font-mono text-xl font-semibold">
                  {typeof p1.overall_appeal_score === "number"
                    ? `${Math.round(p1.overall_appeal_score)} / 100`
                    : "Active"}
                </div>
              </div>
            </div>

            {topStates.length > 0 && (
              <div className="mt-4">
                <div className={`mb-2 text-[11px] font-medium ${isLight ? "text-[#52525b]" : "text-[#98999C]"}`}>
                  Top Resonating State Vectors
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {topStates.map((st, idx) => (
                    <div key={idx} className={subBox}>
                      <div className="truncate text-xs font-semibold">
                        {String(st.state || "India")}
                      </div>
                      <div className="mt-0.5 font-mono text-xs text-[#F49D70]">
                        {typeof st.adoption_pct === "number" ? `${st.adoption_pct.toFixed(1)}%` : "—"}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className={`${glassCard} text-center`}>
            <h3 className="text-base font-semibold">No product tested yet</h3>
            <p className={`mx-auto mt-1.5 max-w-md text-xs leading-relaxed ${isLight ? "text-[#52525b]" : "text-[#9a9aa3]"}`}>
              Run any product concept in Market Adoption &amp; Elasticity first — its Two-Tower neural vector scores, state embeddings, and price alignment will appear live here.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedSim(null);
                setActiveTool("adoption");
              }}
              className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold text-white transition hover:brightness-105"
              style={{
                background: "linear-gradient(163deg, #FBBC94 0%, #F49D70 46%, #E88654 100%)",
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Test a Product Concept</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative flex h-screen w-full overflow-hidden transition-colors duration-300 ${
        isLight ? "bg-[#dbe4ef] text-[#111216]" : "bg-[#0a0d12] text-[#f5f5f7]"
      }`}
    >
      {/* BACKGROUND LAKE-AND-MOUNTAINS VIDEO (Dawn in Light Mode, Night-graded in Dark Mode) */}
      <video
        className="pointer-events-none fixed inset-0 z-0 h-full w-full object-cover transition-[filter] duration-500"
        src={LAKE_VIDEO_URL}
        autoPlay
        loop
        muted
        playsInline
        style={{
          filter: isLight
            ? "brightness(1.03) contrast(1.04) saturate(1.10)"
            : "brightness(0.38) contrast(1.16) saturate(0.78) hue-rotate(195deg)",
        }}
      />
      {!isLight && (
        <div
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            background:
              "radial-gradient(circle at 50% 25%, rgba(10,18,36,0.22), rgba(5,8,16,0.62))",
          }}
        />
      )}

      <div className="relative z-10 flex h-full w-full overflow-hidden">
        <PresenceHeartbeat enabled={isAuthenticated} />
      {/* COLLAPSIBLE AARU SIDEBAR: frosted glass over lake stage (theme-aware) */}
      <aside
        className={`relative flex h-full shrink-0 flex-col border-r backdrop-blur-[22px] transition-[width,background-color,color,border-color] duration-200 ${
          isLight
            ? "border-black/[0.08] bg-[rgba(248,250,252,0.82)] text-[#0f172a]"
            : "border-white/[0.09] bg-[rgba(20,20,24,0.82)] text-[#f5f5f7]"
        } ${sidebarExpanded ? "w-64" : "w-20"}`}
      >
        <div
          className={`flex items-center border-b px-3 py-3.5 ${
            isLight ? "border-black/[0.08]" : "border-white/10"
          } ${sidebarExpanded ? "justify-between" : "justify-center"}`}
        >
          {sidebarExpanded && (
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={`truncate text-sm font-semibold tracking-tight ${
                  isLight ? "text-[#0f172a]" : "text-white"
                }`}
              >
                AARU Studio
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setSidebarExpanded((prev) => !prev)}
            className={`cursor-pointer rounded-lg p-1.5 transition ${
              isLight
                ? "text-[#475569] hover:bg-black/[0.06] hover:text-[#0f172a]"
                : "text-[#8e8e98] hover:bg-white/5 hover:text-white"
            }`}
            aria-label={sidebarExpanded ? "Minimize sidebar" : "Expand sidebar"}
            title={sidebarExpanded ? "Collapse sidebar" : "Expand sidebar"}
          >
            {sidebarExpanded ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* 5 ENGINE MODES */}
        <div className="px-2.5 pt-3 pb-2">
          {sidebarExpanded && (
            <div
              className={`mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-widest ${
                isLight ? "text-[#64748b]" : "text-[#686872]"
              }`}
            >
              5 Engine Modes
            </div>
          )}
          <div className="space-y-1">
            {TOOLS.map((tool) => {
              const Icon = tool.icon;
              const active = activeTool === tool.id;
              return (
                <div key={tool.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTool(tool.id);
                      if (tool.id !== "adoption" && tool.id !== "two_tower") {
                        setSelectedSim(null);
                      }
                    }}
                    className={`flex w-full cursor-pointer items-center rounded-xl py-2 transition ${
                      sidebarExpanded ? "gap-2.5 px-2.5 text-left" : "justify-center px-0"
                    } ${
                      active
                        ? isLight
                          ? "bg-black/[0.08] text-[#0f172a]"
                          : "bg-white/12 text-white"
                        : isLight
                        ? "text-[#334155] hover:bg-black/[0.05] hover:text-[#0f172a]"
                        : "text-[#9a9aa3] hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {sidebarExpanded && (
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold">
                          {tool.num}. {tool.label}
                        </div>
                        <div
                          className={`truncate text-[10px] ${
                            isLight ? "text-[#64748b]" : "text-[#6d6d77]"
                          }`}
                        >
                          {tool.shortDesc}
                        </div>
                      </div>
                    )}
                  </button>

                  {!sidebarExpanded && (
                    <div
                      className={`pointer-events-none absolute top-1/2 left-full z-50 ml-2.5 -translate-y-1/2 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-[11px] font-medium opacity-0 shadow-xl transition-opacity group-hover:opacity-100 ${
                        isLight
                          ? "border-black/10 bg-white text-[#0f172a]"
                          : "border-white/15 bg-[#121216] text-white"
                      }`}
                    >
                      {tool.num}. {tool.label}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* SAVED HISTORY (RLS ISOLATED) */}
        {sidebarExpanded ? (
          <div
            className={`mt-2 flex-1 overflow-y-auto border-t px-3 py-3 ${
              isLight ? "border-black/[0.08]" : "border-white/10"
            }`}
          >
            <div
              className={`mb-2 flex items-center gap-1.5 px-1 text-[10px] font-semibold uppercase tracking-widest ${
                isLight ? "text-[#64748b]" : "text-[#686872]"
              }`}
            >
              <History className="h-3 w-3" />
              <span>Saved History (Private RLS)</span>
            </div>

            {simulations.length === 0 && interviews.length === 0 && focusGroups.length === 0 ? (
              <p className={`px-1 text-xs ${isLight ? "text-[#64748b]" : "text-[#64646e]"}`}>
                No saved runs yet. Complete a run to store it privately here.
              </p>
            ) : (
              <div className="space-y-1.5">
                {simulations.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => loadSavedSimulation(s)}
                    className={`w-full cursor-pointer rounded-lg px-2.5 py-2 text-left transition ${
                      selectedSim?.id === s.id
                        ? isLight
                          ? "bg-black/[0.08] text-[#0f172a]"
                          : "bg-white/10 text-white"
                        : isLight
                        ? "text-[#334155] hover:bg-black/[0.05]"
                        : "text-[#a4a4ae] hover:bg-white/5"
                    }`}
                  >
                    <div className="truncate text-xs font-medium">{s.title}</div>
                    <div className={`text-[10px] ${isLight ? "text-[#64748b]" : "text-[#686872]"}`}>
                      Sim &bull; {s.created_at.slice(0, 10)}
                    </div>
                  </button>
                ))}

                {interviews.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setActiveTool("interview");
                      setActiveChatId(c.id);
                      setChatMessages(c.messages || []);
                      setChatPersonaId(String(c.persona_profile?.persona_id || ""));
                    }}
                    className={`w-full cursor-pointer rounded-lg px-2.5 py-2 text-left transition ${
                      activeChatId === c.id && activeTool === "interview"
                        ? isLight
                          ? "bg-black/[0.08] text-[#0f172a]"
                          : "bg-white/10 text-white"
                        : isLight
                        ? "text-[#334155] hover:bg-black/[0.05]"
                        : "text-[#a4a4ae] hover:bg-white/5"
                    }`}
                  >
                    <div className="truncate text-xs font-medium">
                      Chat: {String(c.persona_profile?.persona_id || "Persona")}
                    </div>
                    <div className={`text-[10px] ${isLight ? "text-[#64748b]" : "text-[#686872]"}`}>
                      Interview &bull; {c.messages?.length || 0} msgs
                    </div>
                  </button>
                ))}

                {focusGroups.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setActiveTool("focus_group");
                      setSelectedFocus(f);
                    }}
                    className={`w-full cursor-pointer rounded-lg px-2.5 py-2 text-left transition ${
                      selectedFocus?.id === f.id && activeTool === "focus_group"
                        ? isLight
                          ? "bg-black/[0.08] text-[#0f172a]"
                          : "bg-white/10 text-white"
                        : isLight
                        ? "text-[#334155] hover:bg-black/[0.05]"
                        : "text-[#a4a4ae] hover:bg-white/5"
                    }`}
                  >
                    <div className="truncate text-xs font-medium">
                      FG: {String((f.config?.product as Record<string, unknown>)?.name || "Panel")}
                    </div>
                    <div className={`text-[10px] ${isLight ? "text-[#64748b]" : "text-[#686872]"}`}>
                      Focus Group &bull; {f.created_at.slice(0, 10)}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1" />
        )}

        {/* BOTTOM PINNED FOOTER */}
        <div
          className={`border-t p-2.5 ${
            isLight
              ? "border-black/[0.08] bg-[rgba(241,245,249,0.78)]"
              : "border-white/10 bg-[rgba(12,12,15,0.75)]"
          }`}
        >
          {sidebarExpanded && (
            <>
              {isAuthenticated && !isFounder && (
                <div
                  className={`mb-2 flex items-center justify-between rounded-xl border px-3 py-2 text-[11px] ${
                    isLight
                      ? "border-black/10 bg-white/80"
                      : "border-white/10 bg-[#101014]"
                  }`}
                >
                  <span className={isLight ? "text-[#475569]" : "text-[#8e8e98]"}>Credits</span>
                  <span className={`font-semibold ${isLight ? "text-[#0f172a]" : "text-white"}`}>
                    {credits.simulations_remaining} Sim &bull; {credits.interviews_remaining} Chat &bull;{" "}
                    {credits.focus_groups_remaining} FG
                  </span>
                </div>
              )}

              <div
                className={`mb-2 flex items-center justify-between px-1 text-[11px] ${
                  isLight ? "text-[#475569]" : "text-[#7c7c86]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setLegalModal("privacy")}
                  className={`inline-flex cursor-pointer items-center gap-1 ${
                    isLight ? "hover:text-[#0f172a]" : "hover:text-white"
                  }`}
                >
                  <Shield className="h-3 w-3" />
                  <span>Privacy</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLegalModal("terms")}
                  className={`inline-flex cursor-pointer items-center gap-1 ${
                    isLight ? "hover:text-[#0f172a]" : "hover:text-white"
                  }`}
                >
                  <FileText className="h-3 w-3" />
                  <span>Terms</span>
                </button>
              </div>
            </>
          )}

          <div ref={userMenuRef} className="relative">
            {!isAuthenticated ? (
              <Link
                href="/login"
                title="Sign in to AARU Studio"
                className={`flex items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition ${
                  isLight
                    ? "border-black/10 bg-[#0f172a] text-white hover:bg-[#1e293b]"
                    : "border-white/15 bg-white text-[#050505] hover:bg-[#e7e7ec]"
                } ${sidebarExpanded ? "w-full px-3 py-2.5" : "mx-auto h-9 w-9 p-0"}`}
              >
                <User className="h-3.5 w-3.5 shrink-0" />
                {sidebarExpanded && <span>Log in / Sign up</span>}
              </Link>
            ) : (
              <>
                {userMenuOpen && (
                  <div
                    className={`absolute bottom-full left-0 z-50 mb-2 w-60 rounded-2xl border p-2 shadow-[0_20px_50px_rgba(0,0,0,0.45)] backdrop-blur-xl ${
                      isLight
                        ? "border-black/10 bg-white/95 text-[#0f172a]"
                        : "border-white/12 bg-[#16161b] text-white"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 rounded-xl px-2.5 py-2">
                      {profile.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={profile.avatar_url}
                          alt={profile.full_name || "User"}
                          referrerPolicy="no-referrer"
                          className="h-8 w-8 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            isLight ? "bg-black/10 text-[#0f172a]" : "bg-white/15 text-white"
                          }`}
                        >
                          {(profile.full_name || profile.email || "A")[0].toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div
                          className={`truncate text-xs font-semibold ${
                            isLight ? "text-[#0f172a]" : "text-white"
                          }`}
                        >
                          {profile.full_name || profile.email.split("@")[0]}
                        </div>
                        {roleBadgeLabel && (
                          <div className="mt-0.5 flex items-center gap-1.5">
                            <span className="inline-block rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[9px] font-semibold tracking-wider text-emerald-500">
                              {roleBadgeLabel}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className={`my-1.5 border-t ${isLight ? "border-black/10" : "border-white/10"}`} />

                    <Link
                      href="/profile"
                      onClick={() => setUserMenuOpen(false)}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition ${
                        isLight
                          ? "text-[#334155] hover:bg-black/[0.05] hover:text-[#0f172a]"
                          : "text-[#d7d7de] hover:bg-white/8 hover:text-white"
                      }`}
                    >
                      <User className="h-3.5 w-3.5 opacity-70" />
                      <span>Profile</span>
                    </Link>

                    {profile.system_role === "founder_admin" && isFounderEmail(profile.email) && (
                      <a
                        href="/admin"
                        className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition ${
                          isLight
                            ? "text-[#0f172a] hover:bg-black/[0.05]"
                            : "text-white hover:bg-white/8"
                        }`}
                      >
                        <Shield className="h-3.5 w-3.5 text-[#F49D70]" />
                        <span>Founder Admin Vault</span>
                      </a>
                    )}

                    <form action="/auth/signout" method="post">
                      <button
                        type="submit"
                        className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition ${
                          isLight
                            ? "text-[#334155] hover:bg-black/[0.05] hover:text-[#0f172a]"
                            : "text-[#d7d7de] hover:bg-white/8 hover:text-white"
                        }`}
                      >
                        <LogOut className="h-3.5 w-3.5 opacity-70" />
                        <span>Sign Out</span>
                      </button>
                    </form>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  title="Account & Plan Menu"
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl border text-left transition ${
                    isLight
                      ? "border-black/10 bg-white/80 hover:border-black/25"
                      : "border-white/10 bg-[#111115] hover:border-white/25"
                  } ${sidebarExpanded ? "w-full px-2.5 py-2" : "mx-auto justify-center p-1.5"}`}
                >
                  {profile.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profile.avatar_url}
                      alt={profile.full_name || "User"}
                      referrerPolicy="no-referrer"
                      className="h-7 w-7 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        isLight ? "bg-black/10 text-[#0f172a]" : "bg-white/15 text-white"
                      }`}
                    >
                      {(profile.full_name || profile.email || "A")[0].toUpperCase()}
                    </div>
                  )}
                  {sidebarExpanded && (
                    <>
                      <div className="min-w-0 flex-1">
                        <div
                          className={`truncate text-xs font-semibold ${
                            isLight ? "text-[#0f172a]" : "text-white"
                          }`}
                        >
                          {profile.full_name || profile.email.split("@")[0]}
                        </div>
                        {roleBadgeLabel && (
                          <div className={`truncate text-[10px] ${isLight ? "text-[#64748b]" : "text-[#7c7c86]"}`}>
                            {roleBadgeLabel}
                          </div>
                        )}
                      </div>
                      <ChevronUp
                        className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                          userMenuOpen
                            ? isLight
                              ? "rotate-180 text-[#0f172a]"
                              : "rotate-180 text-white"
                            : isLight
                            ? "text-[#64748b]"
                            : "text-[#7c7c86]"
                        }`}
                      />
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* MAIN WORKSPACE COLUMN */}
      <main className="flex flex-1 flex-col overflow-hidden">
        <header
          className={`flex items-center justify-between border-b px-6 py-3.5 backdrop-blur-[18px] transition-colors ${
            isLight
              ? "border-black/[0.08] bg-[rgba(255,255,255,0.68)]"
              : "border-white/[0.08] bg-[rgba(10,13,18,0.55)]"
          }`}
        >
          <h1
            className={`text-sm font-semibold tracking-tight ${
              isLight ? "text-[#111216]" : "text-white"
            }`}
          >
            {TOOLS.find((t) => t.id === activeTool)?.label}
          </h1>

          <div className="flex items-center gap-2.5">
            {isAuthenticated && isFounder && profile.system_role === "founder_admin" && (
              <a
                href="/admin"
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium backdrop-blur-md transition ${
                  isLight
                    ? "border-black/15 bg-white/80 text-[#0f172a] hover:bg-white"
                    : "border-white/15 bg-white/[0.08] text-white hover:bg-white/[0.16]"
                }`}
              >
                <Shield className="h-3.5 w-3.5 text-[#F49D70]" />
                <span>Admin Vault</span>
              </a>
            )}

            <button
              type="button"
              onClick={toggleThemeMode}
              title={isLight ? "Switch to Night (Dark) Lake" : "Switch to Dawn (Light) Lake"}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur-md transition ${
                isLight
                  ? "border-black/15 bg-white/80 text-[#111216] hover:bg-white"
                  : "border-white/15 bg-white/[0.08] text-white/90 hover:bg-white/[0.14]"
              }`}
            >
              {isLight ? (
                <>
                  <Moon className="h-3.5 w-3.5" />
                  <span>Night</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5" />
                  <span>Light</span>
                </>
              )}
            </button>

            {!isAuthenticated && (
              <Link
                href="/login"
                className="rounded-full bg-[#E9E9E9] px-4 py-1.5 text-xs font-semibold text-[#0A0707] transition hover:bg-white"
              >
                Log in
              </Link>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6">
          {activeTool === "adoption" &&
            (selectedSim ? renderSimulationReport(selectedSim) : renderProgressiveGuide())}

          {activeTool === "two_tower" && renderTwoTowerView()}

          {/* TOOL 2: LIVE SSE INTERVIEW */}
          {activeTool === "interview" && (
            <div className="mx-auto flex h-full max-w-3xl flex-col">
              <div
                className={`mb-4 grid grid-cols-1 gap-3 rounded-2xl border p-4 backdrop-blur-[22px] sm:grid-cols-3 ${
                  isLight
                    ? "border-black/[0.08] bg-[rgba(255,255,255,0.68)] text-[#0f172a]"
                    : "border-white/[0.12] bg-[rgba(20,22,28,0.58)] text-white"
                }`}
              >
                <div>
                  <label className={`mb-1 block text-[11px] ${isLight ? "text-[#475569]" : "text-white/65"}`}>
                    Persona ID (optional)
                  </label>
                  <input
                    value={chatPersonaId}
                    onChange={(e) => setChatPersonaId(e.target.value)}
                    placeholder="Auto-assign synthetic profile"
                    className={`w-full rounded-lg border px-3 py-2 text-xs outline-none ${
                      isLight
                        ? "border-black/10 bg-white/75 text-[#0f172a] placeholder-[#64748b]"
                        : "border-white/10 bg-white/[0.06] text-white placeholder-white/40"
                    }`}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] ${isLight ? "text-[#475569]" : "text-white/65"}`}>Product Concept</label>
                  <input
                    value={chatProduct}
                    onChange={(e) => setChatProduct(e.target.value)}
                    className={`w-full rounded-lg border px-3 py-2 text-xs outline-none ${
                      isLight
                        ? "border-black/10 bg-white/75 text-[#0f172a]"
                        : "border-white/10 bg-white/[0.06] text-white"
                    }`}
                  />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] ${isLight ? "text-[#475569]" : "text-white/65"}`}>Price (INR)</label>
                  <input
                    type="number"
                    value={chatPrice}
                    onChange={(e) => setChatPrice(e.target.value)}
                    className={`w-full rounded-lg border px-3 py-2 text-xs outline-none ${
                      isLight
                        ? "border-black/10 bg-white/75 text-[#0f172a]"
                        : "border-white/10 bg-white/[0.06] text-white"
                    }`}
                  />
                </div>
              </div>

              {chatAnchor && (
                <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-emerald-300 backdrop-blur-md">
                    Persona: {String(chatAnchor.persona_id || "Synthetic")}
                  </span>
                  <span
                    className={`rounded-full border px-3 py-1 backdrop-blur-md ${
                      isLight
                        ? "border-black/10 bg-white/70 text-[#0f172a]"
                        : "border-white/12 bg-[rgba(20,22,28,0.58)] text-white/85"
                    }`}
                  >
                    Rating: {String((chatAnchor.stage_1 as Record<string, unknown>)?.predicted_rating ?? "—")}/5
                  </span>
                  <span
                    className={`rounded-full border px-3 py-1 backdrop-blur-md ${
                      isLight
                        ? "border-black/10 bg-white/70 text-[#0f172a]"
                        : "border-white/12 bg-[rgba(20,22,28,0.58)] text-white/85"
                    }`}
                  >
                    Intent: {String((chatAnchor.stage_1 as Record<string, unknown>)?.purchase_intent ?? "—")}%
                  </span>
                </div>
              )}

              {chatError && (
                <div className="mb-3 rounded-xl border border-red-400/30 bg-red-500/15 px-3.5 py-2 text-xs text-red-200 backdrop-blur-md">
                  {chatError}
                </div>
              )}

              <div
                className={`flex-1 space-y-3 overflow-y-auto rounded-2xl border p-4 backdrop-blur-[22px] ${
                  isLight
                    ? "border-black/[0.08] bg-[rgba(255,255,255,0.65)] text-[#0f172a]"
                    : "border-white/[0.12] bg-[rgba(20,22,28,0.56)] text-white"
                }`}
              >
                {chatMessages.length === 0 && (
                  <p className={`text-sm ${isLight ? "text-[#475569]" : "text-white/65"}`}>
                    Ask any question below to interview a real 1.47Cr synthetic Indian consumer with token-by-token SSE streaming.
                  </p>
                )}
                {chatMessages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`max-w-[85%] rounded-2xl border px-4 py-3 text-sm leading-relaxed backdrop-blur-md ${
                      m.role === "user"
                        ? isLight
                          ? "ml-auto border-black/10 bg-[#0f172a] text-white"
                          : "ml-auto border-white/15 bg-white/[0.14] text-white"
                        : isLight
                        ? "mr-auto border-black/10 bg-white/80 text-[#0f172a]"
                        : "mr-auto border-white/10 bg-white/[0.07] text-white/90"
                    }`}
                  >
                    {m.content || (chatStreaming && m.role === "assistant" ? "..." : "")}
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>

              <form onSubmit={sendInterviewMessage} className="mt-3 flex gap-2">
                <input
                  value={chatQuestion}
                  onChange={(e) => setChatQuestion(e.target.value)}
                  placeholder="How does this compare to what you currently buy every month?"
                  className={`flex-1 rounded-xl border px-4 py-3 text-sm outline-none backdrop-blur-[20px] ${
                    isLight
                      ? "border-black/10 bg-[rgba(255,255,255,0.75)] text-[#0f172a] placeholder-[#64748b]"
                      : "border-white/15 bg-[rgba(20,22,28,0.62)] text-white placeholder-white/45 focus:border-white/35"
                  }`}
                />
                <button
                  type="submit"
                  disabled={chatStreaming || !chatQuestion.trim()}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-5 py-3 text-xs font-semibold text-[#050505] hover:bg-[#e5e5ea] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{chatStreaming ? "Streaming..." : "Send"}</span>
                </button>
              </form>
            </div>
          )}

          {/* TOOL 3: FOCUS GROUP LAB */}
          {activeTool === "focus_group" && (
            <div className="mx-auto max-w-4xl space-y-5">
              <form
                onSubmit={runFocusGroup}
                className={`space-y-4 rounded-2xl border p-5 backdrop-blur-[22px] ${
                  isLight
                    ? "border-black/[0.08] bg-[rgba(255,255,255,0.68)] text-[#0f172a]"
                    : "border-white/[0.12] bg-[rgba(20,22,28,0.58)] text-white"
                }`}
              >
                <h2 className="text-lg font-semibold">Synthetic Focus Group Lab</h2>
                {fgError && (
                  <div className="rounded-xl border border-red-400/30 bg-red-500/15 px-3.5 py-2 text-xs text-red-200">
                    {fgError}
                  </div>
                )}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    value={fgProduct}
                    onChange={(e) => setFgProduct(e.target.value)}
                    placeholder="Product title"
                    className={`rounded-xl border px-4 py-2.5 text-sm outline-none ${
                      isLight
                        ? "border-black/10 bg-white/75 text-[#0f172a]"
                        : "border-white/12 bg-white/[0.06] text-white"
                    }`}
                  />
                  <input
                    type="number"
                    value={fgPrice}
                    onChange={(e) => setFgPrice(e.target.value)}
                    placeholder="Price INR"
                    className={`rounded-xl border px-4 py-2.5 text-sm outline-none ${
                      isLight
                        ? "border-black/10 bg-white/75 text-[#0f172a]"
                        : "border-white/12 bg-white/[0.06] text-white"
                    }`}
                  />
                </div>
                <input
                  value={fgTopic}
                  onChange={(e) => setFgTopic(e.target.value)}
                  placeholder="Moderator discussion prompt"
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none ${
                    isLight
                      ? "border-black/10 bg-white/75 text-[#0f172a]"
                      : "border-white/12 bg-white/[0.06] text-white"
                  }`}
                />
                <button
                  type="submit"
                  disabled={fgLoading}
                  className="cursor-pointer rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#050505] hover:bg-[#e5e5ea] disabled:opacity-50"
                >
                  {fgLoading ? "Moderating 4-Round Panel..." : "Convene Focus Group (1 Credit)"}
                </button>
              </form>

              {selectedFocus && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div
                      className={`rounded-2xl border border-emerald-400/25 p-5 backdrop-blur-[22px] ${
                        isLight ? "bg-[rgba(255,255,255,0.68)] text-[#0f172a]" : "bg-[rgba(20,22,28,0.58)] text-white"
                      }`}
                    >
                      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                        Key Consensus Findings
                      </h3>
                      <ul className={`list-disc space-y-1.5 pl-4 text-xs leading-relaxed ${isLight ? "text-[#334155]" : "text-[#d4d4dc]"}`}>
                        {((selectedFocus.summary?.consensus as unknown[]) || []).map((item, idx) => (
                          <li key={idx}>{String(item)}</li>
                        ))}
                      </ul>
                    </div>
                    <div
                      className={`rounded-2xl border border-amber-400/25 p-5 backdrop-blur-[22px] ${
                        isLight ? "bg-[rgba(255,255,255,0.68)] text-[#0f172a]" : "bg-[rgba(20,22,28,0.58)] text-white"
                      }`}
                    >
                      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
                        Points of Divergence
                      </h3>
                      <ul className={`list-disc space-y-1.5 pl-4 text-xs leading-relaxed ${isLight ? "text-[#334155]" : "text-[#d4d4dc]"}`}>
                        {((selectedFocus.summary?.divergence as unknown[]) || []).map((item, idx) => (
                          <li key={idx}>{String(item)}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div
                    className={`space-y-3 rounded-2xl border p-5 backdrop-blur-[22px] ${
                      isLight
                        ? "border-black/[0.08] bg-[rgba(255,255,255,0.68)] text-[#0f172a]"
                        : "border-white/[0.12] bg-[rgba(20,22,28,0.58)] text-white"
                    }`}
                  >
                    <h3 className="text-sm font-semibold">Moderated Panel Transcript</h3>
                    {(selectedFocus.transcript || []).map((entry, idx) => (
                      <div
                        key={idx}
                        className={`rounded-xl border p-3.5 text-xs ${
                          isLight
                            ? "border-black/[0.08] bg-white/65"
                            : "border-white/10 bg-white/[0.06]"
                        }`}
                      >
                        <div className={`mb-1 flex items-center justify-between ${isLight ? "text-[#64748b]" : "text-white/60"}`}>
                          <span className={`font-semibold ${isLight ? "text-[#0f172a]" : "text-white"}`}>
                            {String(entry.speaker ?? entry.persona_id ?? `Round ${idx + 1}`)}
                          </span>
                          <span>Round {String(entry.round ?? idx + 1)}</span>
                        </div>
                        <p className={`leading-relaxed ${isLight ? "text-[#334155]" : "text-white/85"}`}>
                          {String(entry.statement ?? entry.response ?? "Response recorded.")}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TOOL 4: 1.47CR CONSUMER DATA QUERY */}
          {activeTool === "database" && (
            <div className="mx-auto max-w-5xl space-y-5">
              <form
                onSubmit={queryPersonas}
                className={`rounded-2xl border p-5 backdrop-blur-[22px] ${
                  isLight
                    ? "border-black/[0.08] bg-[rgba(255,255,255,0.68)] text-[#0f172a]"
                    : "border-white/[0.12] bg-[rgba(20,22,28,0.58)] text-white"
                }`}
              >
                <h2 className="mb-3 text-lg font-semibold">
                  1.47Cr DuckDB Consumer Cohort Query
                </h2>
                {dbError && (
                  <div className="mb-3 rounded-xl border border-red-400/30 bg-red-500/15 px-3.5 py-2 text-xs text-red-200">
                    {dbError}
                  </div>
                )}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <input
                    value={dbCity}
                    onChange={(e) => setDbCity(e.target.value)}
                    placeholder="City (e.g. Bengaluru)"
                    className={`rounded-xl border px-3.5 py-2 text-sm outline-none ${
                      isLight
                        ? "border-black/10 bg-white/75 text-[#0f172a]"
                        : "border-white/12 bg-white/[0.06] text-white"
                    }`}
                  />
                  <input
                    value={dbOcc}
                    onChange={(e) => setDbOcc(e.target.value)}
                    placeholder="Occupation"
                    className={`rounded-xl border px-3.5 py-2 text-sm outline-none ${
                      isLight
                        ? "border-black/10 bg-white/75 text-[#0f172a]"
                        : "border-white/12 bg-white/[0.06] text-white"
                    }`}
                  />
                  <select
                    value={dbGender}
                    onChange={(e) => setDbGender(e.target.value)}
                    className={`rounded-xl border px-3.5 py-2 text-sm outline-none ${
                      isLight
                        ? "border-black/10 bg-white/75 text-[#0f172a]"
                        : "border-white/12 bg-white/[0.06] text-white"
                    }`}
                  >
                    <option value="">All Genders</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                  </select>
                  <button
                    type="submit"
                    disabled={dbLoading}
                    className="cursor-pointer rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#050505] hover:bg-[#e5e5ea]"
                  >
                    {dbLoading ? "Querying..." : "Query Shards"}
                  </button>
                </div>
              </form>

              {dbRows.length > 0 && (
                <div
                  className={`overflow-x-auto rounded-2xl border p-4 backdrop-blur-[22px] ${
                    isLight
                      ? "border-black/[0.08] bg-[rgba(255,255,255,0.68)] text-[#0f172a]"
                      : "border-white/[0.12] bg-[rgba(20,22,28,0.58)] text-white"
                  }`}
                >
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/10 text-[11px] uppercase text-[#8e8e98]">
                      <tr>
                        <th className="py-2.5 pr-3">Persona ID</th>
                        <th className="py-2.5 pr-3">Demographics</th>
                        <th className="py-2.5 pr-3">City / State</th>
                        <th className="py-2.5 pr-3">Occupation</th>
                        <th className="py-2.5 pr-3">Income</th>
                        <th className="py-2.5">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {dbRows.map((row) => {
                        const pid = String(row.persona_id || "");
                        return (
                          <tr key={pid}>
                            <td className="py-2.5 pr-3 font-mono text-white">{pid}</td>
                            <td className="py-2.5 pr-3 text-[#c5c5ce]">
                              {String(row.age)}y {String(row.gender)}
                            </td>
                            <td className="py-2.5 pr-3 text-[#c5c5ce]">
                              {String(row.city)}, {String(row.state)}
                            </td>
                            <td className="py-2.5 pr-3 text-[#c5c5ce]">{String(row.occupation)}</td>
                            <td className="py-2.5 pr-3 text-[#c5c5ce]">
                              ₹{Number(row.income_inr || 0).toLocaleString("en-IN")}
                            </td>
                            <td className="py-2.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setChatPersonaId(pid);
                                  setActiveTool("interview");
                                }}
                                className="cursor-pointer rounded-full border border-white/20 px-3 py-1 text-[11px] font-medium text-white hover:bg-white/10"
                              >
                                Interview →
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* PRIVACY POLICY & TERMS OF USE MODAL DRAWER */}
      </div>
      {legalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-white/15 bg-[#0b0b0d] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                {legalModal === "privacy" ? (
                  <>
                    <Shield className="h-4 w-4 text-emerald-300" />
                    <span>AARU India — Privacy Policy</span>
                  </>
                ) : (
                  <>
                    <FileText className="h-4 w-4 text-white" />
                    <span>AARU India — Terms of Use</span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="cursor-pointer rounded-lg p-1 text-[#8e8e98] hover:bg-white/10 hover:text-white"
                aria-label="Close legal modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[60vh] space-y-3 overflow-y-auto text-xs leading-relaxed text-[#c5c5ce]">
              {legalModal === "privacy" ? (
                <>
                  <p>
                    <strong className="text-white">Strict Tenant Isolation:</strong> Every simulation specification, persona interview transcript, and focus group report you generate is locked to your authenticated <code>user_id</code> by Postgres Row-Level Security (RLS).
                  </p>
                  <p>
                    <strong className="text-white">Zero Cross-Disclosure:</strong> Other users and even AARU India founder administrators cannot read your confidential product specs or simulation outputs.
                  </p>
                  <p>
                    <strong className="text-white">Export &amp; Right to Erasure:</strong> Download a complete JSON copy or purge your workspace data / delete your account anytime inside <Link href="/profile" className="text-white underline">/profile</Link>.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    <strong className="text-white">1. Eligibility &amp; Ownership:</strong> You retain 100% ownership of all product Inputs and generated Outputs.
                  </p>
                  <p>
                    <strong className="text-white">2. AI Simulation Disclaimer:</strong> AARU India provides probabilistic synthetic market intelligence—validate critical commercial investments alongside real-world judgment.
                  </p>
                  <p>
                    <strong className="text-white">3. Governing Law:</strong> Governed by the laws of India, exclusive jurisdiction in Bhopal, Madhya Pradesh.
                  </p>
                </>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
              <Link
                href={legalModal === "privacy" ? "/privacy" : "/terms"}
                target="_blank"
                className="text-xs font-medium text-emerald-300 hover:underline"
              >
                Open full {legalModal === "privacy" ? "Privacy Policy" : "Terms of Use"} page ↗
              </Link>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="cursor-pointer rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#050505]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {loginPromptAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0e0e11] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
            <h3 className="text-base font-semibold text-white">Sign in required</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#a8a8b2]">
              Please log in or create a free AARU account to {loginPromptAction}. Free accounts include 2 full simulations before any upgrade is needed.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setLoginPromptAction(null)}
                className="cursor-pointer rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-[#c8c8d2] hover:bg-white/5"
              >
                Cancel
              </button>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2 text-xs font-semibold text-[#050505] hover:bg-[#e5e5ea]"
              >
                <span>Log in to Continue</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
