import fs from "node:fs";
import path from "node:path";

const DASHBOARD_REF_RE = /supabase\.com\/dashboard\/project\/([a-z0-9]{20})/i;

let cachedParentEnv: Record<string, string> | null = null;

function readParentEnvFiles(): Record<string, string> {
  if (cachedParentEnv) return cachedParentEnv;
  const loaded: Record<string, string> = {};
  if (process.env.VERCEL === "1") {
    cachedParentEnv = loaded;
    return loaded;
  }

  const candidates = [
    path.resolve(process.cwd(), "..", "backend", ".env.local"),
    path.resolve(process.cwd(), "..", "backend", ".env"),
    path.resolve(process.cwd(), "..", ".env"),
  ];
  for (const filePath of candidates) {
    try {
      if (!fs.existsSync(filePath)) continue;
      const raw = fs.readFileSync(filePath, "utf8");
      for (const line of raw.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
        const eqIdx = trimmed.indexOf("=");
        const key = trimmed.slice(0, eqIdx).trim();
        const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
        if (key && !(key in loaded)) {
          loaded[key] = val;
        }
      }
    } catch {
      // Ignore unreadable parent env files in restricted environments
    }
  }
  cachedParentEnv = loaded;
  return loaded;
}

export function getServerEnv(key: string, fallback = ""): string {
  const direct = (process.env[key] || "").trim();
  if (direct) return direct;
  const parent = readParentEnvFiles();
  return (parent[key] || fallback).trim();
}

export function normalizeSupabaseUrl(raw: string): string {
  const cleaned = raw.trim().replace(/^["']|["']$/g, "").replace(/\/+$/, "");
  const match = cleaned.match(DASHBOARD_REF_RE);
  if (match) {
    return `https://${match[1]}.supabase.co`;
  }
  return cleaned;
}

export function getSupabasePublicConfig() {
  const url = normalizeSupabaseUrl(
    process.env.NEXT_PUBLIC_SUPABASE_URL || getServerEnv("SUPABASE_URL")
  );
  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    getServerEnv("SUPABASE_PUBLISHABLE_KEY") ||
    getServerEnv("SUPABASE_ANON_KEY")
  ).trim();
  return { url, key };
}

export function getFastApiConfig() {
  const baseUrl = getServerEnv("FASTAPI_URL", "http://localhost:8000").replace(/\/+$/, "");
  const internalSecret = getServerEnv("INTERNAL_API_SECRET", "");
  return { baseUrl, internalSecret };
}

export function getSupabaseServiceRoleKey(): string {
  return getServerEnv("SUPABASE_SECRET_KEY") || getServerEnv("SUPABASE_SERVICE_ROLE_KEY");
}
