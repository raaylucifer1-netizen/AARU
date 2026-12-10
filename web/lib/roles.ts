export type SystemRole = "user" | "work" | "manager" | "founder_admin";

export const VALID_SYSTEM_ROLES: SystemRole[] = [
  "user",
  "work",
  "manager",
  "founder_admin",
];

export const ROLE_RANK: Record<SystemRole, number> = {
  user: 1,
  work: 2,
  manager: 3,
  founder_admin: 4,
};

export const ROLE_LABELS: Record<SystemRole, string> = {
  user: "User",
  work: "Work",
  manager: "Manager",
  founder_admin: "Founder",
};

export const ROLE_DESCRIPTIONS: Record<SystemRole, string> = {
  user: "Level 1 • Standard tier & credit limits",
  work: "Level 2 • Internal analyst & full engine access",
  manager: "Level 3 • Operations manager & priority access",
  founder_admin: "Level 4 • Full platform & Admin Vault control",
};

export function normalizeSystemRole(raw: unknown): SystemRole {
  if (typeof raw !== "string") return "user";
  const v = raw.trim().toLowerCase();
  if (v === "founder" || v === "founder_admin") return "founder_admin";
  if (v === "manager") return "manager";
  if (v === "work" || v === "worker") return "work";
  return "user";
}

export function resolveEffectiveRole(
  profileRole: unknown,
  appMetaRole?: unknown
): SystemRole {
  const p = normalizeSystemRole(profileRole);
  if (p === "founder_admin") return "founder_admin";
  if (p === "manager" || p === "work") return p;
  if (appMetaRole) {
    const m = normalizeSystemRole(appMetaRole);
    if (m !== "founder_admin") return m;
  }
  return p;
}

export function hasElevatedEngineAccess(role: SystemRole): boolean {
  return ROLE_RANK[role] >= ROLE_RANK.work;
}
