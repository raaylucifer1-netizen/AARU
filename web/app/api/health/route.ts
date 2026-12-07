import { NextResponse } from "next/server";
import { getFastApiConfig } from "@/lib/server-env";

export async function GET() {
  const { baseUrl } = getFastApiConfig();
  try {
    const res = await fetch(`${baseUrl}/health`, { cache: "no-store" });
    if (res.ok) {
      const engine = await res.json();
      return NextResponse.json({ status: "ok", web: "ready", engine });
    }
  } catch {
    // FastAPI offline — web tier still healthy
  }
  return NextResponse.json({ status: "ok", web: "ready", engine: null });
}
