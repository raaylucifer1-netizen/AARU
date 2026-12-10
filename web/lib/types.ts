import type { SystemRole } from "@/lib/roles";

export type EngineToolId =
  | "adoption"
  | "interview"
  | "focus_group"
  | "database"
  | "two_tower";

export interface ProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  company_name: string | null;
  role_title: string | null;
  target_industry: string | null;
  system_role: SystemRole;
  is_suspended: boolean;
  created_at?: string;
}

export interface SubscriptionRow {
  plan_tier: "free" | "pro" | "business" | "enterprise" | "founder_pro";
  status: "active" | "past_due" | "canceled";
  provider?: string;
  current_period_end?: string;
}

export interface UsageCreditsRow {
  simulations_remaining: number;
  interviews_remaining: number;
  focus_groups_remaining: number;
  reset_at?: string;
}

export interface SimulationRecord {
  id: string;
  title: string;
  product_specs: Record<string, unknown>;
  pillar_outputs: Record<string, unknown>;
  status: string;
  created_at: string;
}

export interface InterviewChatRecord {
  id: string;
  simulation_id: string | null;
  persona_profile: Record<string, unknown>;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  created_at: string;
  updated_at: string;
}

export interface FocusGroupRecord {
  id: string;
  simulation_id: string | null;
  config: Record<string, unknown>;
  transcript: Array<Record<string, unknown>>;
  summary: Record<string, unknown>;
  created_at: string;
}
