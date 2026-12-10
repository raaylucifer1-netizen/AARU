import { NextRequest, NextResponse } from "next/server";
import { recordWebActivity } from "@/lib/activity";
import { authorizeEngineRequest, buildFastApiHeaders } from "@/lib/engine-proxy";
import { getFastApiConfig } from "@/lib/server-env";

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  try {
    const { ctx, errorResponse } = await authorizeEngineRequest("simulations_remaining");
    if (errorResponse || !ctx) return errorResponse!;

    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const rawScale = Number(body.cohort_size ?? body.sample_size ?? 10000);
    const clampedCohort = Number.isFinite(rawScale)
      ? Math.min(14700000, Math.max(1000, Math.round(rawScale)))
      : 10000;

    const { baseUrl } = getFastApiConfig();
    const forwardPayload = {
      ...body,
      cohort_size: clampedCohort,
      sample_size: clampedCohort,
      persist_to_db: false, // Next.js persists under caller RLS to avoid duplicate writes
    };

    let engineResp: Response;
    try {
      engineResp = await fetch(`${baseUrl}/api/simulate`, {
        method: "POST",
        headers: buildFastApiHeaders(ctx.accessToken),
        body: JSON.stringify(forwardPayload),
        cache: "no-store",
        signal: AbortSignal.timeout(295_000),
      });
    } catch (fetchErr) {
      const reason = fetchErr instanceof Error ? fetchErr.message : "Connection error";
      return NextResponse.json(
        { error: `FastAPI AI Engine unreachable at ${baseUrl} (${reason}).` },
        { status: 504 }
      );
    }

    const data = await engineResp.json().catch(() => ({}));
    if (!engineResp.ok) {
      const detailMsg = Array.isArray(data.detail)
        ? data.detail.map((d: { msg?: string }) => d?.msg || JSON.stringify(d)).join("; ")
        : typeof data.detail === "string"
        ? data.detail
        : data.error || `Simulation failed (HTTP ${engineResp.status}).`;
      return NextResponse.json(
        { error: detailMsg },
        { status: engineResp.status }
      );
    }

    const productTitle = String(body.product_name || "Untitled Product").slice(0, 160);
    const { data: savedRow } = await ctx.supabase
      .from("simulations")
      .insert({
        user_id: ctx.userId,
        title: productTitle,
        product_specs: body,
        pillar_outputs: data.result ?? {},
        status: "completed",
      })
      .select("*")
      .single();

    // Fetch authoritative credits after FastAPI atomic consume_credit RPC
    const { data: refreshedCredits } = await ctx.supabase
      .from("usage_credits")
      .select("simulations_remaining, interviews_remaining, focus_groups_remaining")
      .eq("user_id", ctx.userId)
      .maybeSingle();

    void recordWebActivity(ctx.userId, "engine.simulation_run", {
      email: ctx.email,
      product_name: productTitle,
      price_inr: body.price_inr,
      sample_size: body.sample_size,
      target_age_group: body.target_age_group || "all",
    });

    return NextResponse.json({
      simulation_id: data.simulation_id,
      persisted_record: savedRow ?? null,
      credits_remaining:
        typeof data.credits_remaining === "number"
          ? data.credits_remaining
          : refreshedCredits?.simulations_remaining ?? Math.max(0, ctx.credits.simulations_remaining - 1),
      credits: refreshedCredits ?? ctx.credits,
      result: data.result,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unexpected simulation proxy error.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
