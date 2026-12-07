import { NextResponse } from "next/server";
import { requireFounderWithVault } from "@/lib/founderCrypto";
import { getFastApiConfig } from "@/lib/server-env";

export async function GET() {
  const { errorResponse } = await requireFounderWithVault();
  if (errorResponse) return errorResponse;

  const { baseUrl, internalSecret } = getFastApiConfig();
  const headers: Record<string, string> = {};
  if (internalSecret) {
    headers["X-Internal-Secret"] = internalSecret;
  }

  try {
    const res = await fetch(`${baseUrl}/health`, {
      headers,
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json({
        online: false,
        status: "offline",
        error: `FastAPI returned HTTP ${res.status}`,
      });
    }
    const telemetry = await res.json();
    return NextResponse.json({
      online: true,
      ...telemetry,
    });
  } catch {
    return NextResponse.json({
      online: false,
      status: "offline",
      two_tower_loaded: false,
      device: "unreachable",
      parquet_shards_available: 0,
      continuous_learning: {
        total_queries_absorbed: 0,
        online_gradient_updates: 0,
        is_training_active: false,
        recent_learned_concepts: [],
        last_loss: 0,
      },
    });
  }
}
