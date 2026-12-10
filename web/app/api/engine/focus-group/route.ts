import { NextRequest, NextResponse } from "next/server";
import { recordWebActivity } from "@/lib/activity";
import { authorizeEngineRequest, buildFastApiHeaders } from "@/lib/engine-proxy";
import { getFastApiConfig } from "@/lib/server-env";

export async function POST(request: NextRequest) {
  const { ctx, errorResponse } = await authorizeEngineRequest("focus_groups_remaining");
  if (errorResponse || !ctx) return errorResponse!;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

  const { baseUrl } = getFastApiConfig();
  let engineResp: Response;
  try {
    engineResp = await fetch(`${baseUrl}/api/focus-group`, {
      method: "POST",
      headers: buildFastApiHeaders(ctx.accessToken),
      body: JSON.stringify({ ...body, persist_to_db: false }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { error: "FastAPI AI Engine is unreachable." },
      { status: 502 }
    );
  }

  const data = await engineResp.json().catch(() => ({}));
  if (!engineResp.ok) {
    return NextResponse.json(
      { error: data.detail || data.error || "Focus group failed." },
      { status: engineResp.status }
    );
  }

  const fgResult = data.result ?? {};
  const { data: savedRow } = await ctx.supabase
    .from("focus_groups")
    .insert({
      user_id: ctx.userId,
      simulation_id: typeof body.simulation_id === "string" ? body.simulation_id : null,
      config: { product: body.product, topic_prompts: body.topic_prompts },
      transcript: fgResult.rounds_transcript ?? [],
      summary: {
        consensus: fgResult.key_consensus_findings ?? [],
        divergence: fgResult.key_points_of_divergence ?? [],
      },
    })
    .select("*")
    .single();

  const { data: refreshedCredits } = await ctx.supabase
    .from("usage_credits")
    .select("simulations_remaining, interviews_remaining, focus_groups_remaining")
    .eq("user_id", ctx.userId)
    .maybeSingle();

  void recordWebActivity(ctx.userId, "engine.focus_group_run", {
    email: ctx.email,
    product: (body.product as Record<string, unknown>)?.product_name || "Focus Group",
    panel_size: body.panel_size || 6,
  });

  return NextResponse.json({
    focus_group_id: data.focus_group_id,
    persisted_record: savedRow ?? null,
    credits_remaining:
      typeof data.credits_remaining === "number"
        ? data.credits_remaining
        : refreshedCredits?.focus_groups_remaining ?? Math.max(0, ctx.credits.focus_groups_remaining - 1),
    credits: refreshedCredits ?? ctx.credits,
    result: fgResult,
  });
}
