import { createServiceRoleClient } from "@/utils/supabase/server";

export async function recordWebActivity(
  actorId: string,
  action: string,
  metadata: Record<string, unknown> = {}
) {
  try {
    const admin = createServiceRoleClient();
    await admin.from("audit_logs").insert({
      actor_id: actorId,
      action,
      metadata,
    });
  } catch {
    // Non-blocking activity log
  }
}
