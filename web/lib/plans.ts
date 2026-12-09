export const FOUNDER_EMAILS = new Set<string>([
  "raaylucifer1@gmail.com",
  "kumarikashish627@gmail.com",
]);

export function isFounderEmail(email?: string | null): boolean {
  if (!email) return false;
  return FOUNDER_EMAILS.has(email.trim().toLowerCase());
}

export type PlanTier = "free" | "pro" | "business" | "enterprise" | "founder_pro";

export interface PlanDefinition {
  id: Exclude<PlanTier, "founder_pro">;
  label: string;
  simulations: number;
  interviews: number;
  focusGroups: number;
  priceMonthlyInr: string;
  description: string;
}

export const SUBSCRIPTION_PLANS: Record<
  Exclude<PlanTier, "founder_pro">,
  PlanDefinition
> = {
  free: {
    id: "free",
    label: "Free",
    simulations: 2,
    interviews: 10,
    focusGroups: 1,
    priceMonthlyInr: "₹0",
    description: "2 simulations included, then upgrade required",
  },
  pro: {
    id: "pro",
    label: "Pro",
    simulations: 25,
    interviews: 120,
    focusGroups: 15,
    priceMonthlyInr: "₹2,499/mo",
    description: "For growing teams running regular consumer tests",
  },
  business: {
    id: "business",
    label: "Business",
    simulations: 100,
    interviews: 500,
    focusGroups: 50,
    priceMonthlyInr: "₹7,999/mo",
    description: "Multi-market validation & high-volume synthetic panels",
  },
  enterprise: {
    id: "enterprise",
    label: "Enterprise",
    simulations: 500,
    interviews: 2500,
    focusGroups: 200,
    priceMonthlyInr: "Custom",
    description: "Organization-wide scale, priority compute & SLA",
  },
};

export const VALID_PLAN_TIERS: PlanTier[] = [
  "free",
  "pro",
  "business",
  "enterprise",
  "founder_pro",
];

export function normalizePlanTier(tier?: string | null): Exclude<PlanTier, "founder_pro"> {
  const t = (tier || "free").toLowerCase();
  if (t === "pro" || t === "founder_pro") return "pro";
  if (t === "business") return "business";
  if (t === "enterprise") return "enterprise";
  return "free";
}

export function getPlanLabel(tier?: string | null, email?: string | null): string {
  if (isFounderEmail(email)) return "Founder Unlimited";
  const norm = normalizePlanTier(tier);
  return SUBSCRIPTION_PLANS[norm].label;
}
