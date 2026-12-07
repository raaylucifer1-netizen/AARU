import { NextRequest, NextResponse } from "next/server";
import { recordFounderAudit, requireFounderWithVault } from "@/lib/founderCrypto";
import { getFastApiConfig } from "@/lib/server-env";

export async function POST(request: NextRequest) {
  const { founder, errorResponse } = await requireFounderWithVault();
  if (errorResponse || !founder) return errorResponse!;

  const body = await request.json().catch(() => ({}));
  const mode = body?.mode === "reset_base" ? "reset_base" : "retrain";
  const { baseUrl, internalSecret } = getFastApiConfig();

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (internalSecret) {
    headers["X-Internal-Secret"] = internalSecret;
  }

  try {
    const res = await fetch(`${baseUrl}/api/admin/retrain`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        mode,
        personas: typeof body.personas === "number" ? body.personas : 40000,
        pairs: typeof body.pairs === "number" ? body.pairs : 50000,
        epochs: typeof body.epochs === "number" ? body.epochs : 8,
      }),
      cache: "no-store",
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        { error: data.detail || data.error || "Retrain request failed." },
        { status: res.status }
      );
    }

    await recordFounderAudit(founder.userId, `admin.two_tower_${mode}`, data);
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "FastAPI engine unreachable at configured FASTAPI_URL." },
      { status: 502 }
    );
  }
}
