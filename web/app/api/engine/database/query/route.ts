import { NextRequest, NextResponse } from "next/server";
import { recordWebActivity } from "@/lib/activity";
import { authorizeEngineRequest, buildFastApiHeaders } from "@/lib/engine-proxy";
import { getFastApiConfig } from "@/lib/server-env";

export async function POST(request: NextRequest) {
  const { ctx, errorResponse } = await authorizeEngineRequest();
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
    engineResp = await fetch(`${baseUrl}/api/database/query`, {
      method: "POST",
      headers: buildFastApiHeaders(ctx.accessToken),
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { error: "FastAPI AI Engine is unreachable for persona queries." },
      { status: 502 }
    );
  }

  const data = await engineResp.json().catch(() => ({}));
  if (!engineResp.ok) {
    return NextResponse.json(
      { error: data.detail || data.error || "Database query failed." },
      { status: engineResp.status }
    );
  }

  void recordWebActivity(ctx.userId, "engine.database_query", {
    email: ctx.email,
    state: body.state || "All",
    income: body.income_tier || "All",
    query: body.search || "",
  });

  return NextResponse.json(data);
}
