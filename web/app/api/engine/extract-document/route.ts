import { NextRequest, NextResponse } from "next/server";
import { authorizeEngineRequest } from "@/lib/engine-proxy";
import { getServerEnv } from "@/lib/server-env";

const VALID_INDUSTRIES = [
  "Food, Beverage & FMCG",
  "Beauty, Personal Care & Cosmetics",
  "Fashion, Apparel & Lifestyle",
  "Electronics & Consumer Technology",
  "Home Appliances & Kitchen",
  "Automotive & Mobility",
  "Healthcare, Medical & Pharmaceuticals",
  "FinTech & Digital Payments",
  "EdTech & E-Learning",
  "SaaS & Enterprise Software",
  "Other / Emerging Category",
];

const VALID_NOVELTY = [
  "Incremental Upgrade",
  "Substantial Innovation",
  "Breakthrough / Radical New Category",
];

const VALID_AGE_GROUPS = [
  "all",
  "gen_z",
  "young_adults",
  "prime_earners",
  "mature_buyers",
  "youth_mass",
  "core_working",
];

function heuristicExtract(rawText: string, filename: string) {
  const clean = rawText.replace(/\r/g, "").trim();
  const lines = clean.split("\n").map((l) => l.trim()).filter(Boolean);
  const priceMatch = clean.match(/(?:₹|rs\.?|inr)\s*([0-9,]+(?:\.[0-9]+)?)/i);
  const parsedPrice = priceMatch
    ? Math.max(1, Math.round(Number(priceMatch[1].replace(/,/g, "")) || 499))
    : 499;

  const baseName = filename.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ").trim();
  const productName =
    (lines[0] && lines[0].length <= 80 ? lines[0] : baseName) || "Uploaded Concept";

  return {
    product_name: productName,
    brand: "AARU Venture Lab",
    industry: "Other / Emerging Category",
    category: "Custom D2C Concept",
    price_inr: parsedPrice,
    novelty: "Substantial Innovation",
    target_age_group: "all",
    description: clean.slice(0, 800) || productName,
    sample_size: 10000,
  };
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await authorizeEngineRequest();
  if (errorResponse) return errorResponse;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File exceeds 5 MB limit." },
        { status: 400 }
      );
    }

    const nameLower = file.name.toLowerCase();
    const isPdf = nameLower.endsWith(".pdf") || file.type === "application/pdf";
    const isText =
      nameLower.endsWith(".txt") ||
      nameLower.endsWith(".md") ||
      nameLower.endsWith(".csv") ||
      nameLower.endsWith(".json") ||
      file.type.startsWith("text/");

    if (!isPdf && !isText) {
      return NextResponse.json(
        { error: "Unsupported file type. Upload a .pdf, .txt, .md, .csv, or .json file." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const textContent = isText ? buffer.toString("utf-8") : "";
    const geminiKey = getServerEnv("GEMINI_API_KEY");

    if (!geminiKey) {
      if (isPdf) {
        // Fallback: extract readable ASCII/UTF strings from PDF if no Gemini key
        const roughText = buffer
          .toString("latin1")
          .replace(/[^\x20-\x7E\n]/g, " ")
          .replace(/\s+/g, " ")
          .trim();
        return NextResponse.json({
          extracted: heuristicExtract(roughText, file.name),
          method: "fallback",
        });
      }
      return NextResponse.json({
        extracted: heuristicExtract(textContent, file.name),
        method: "heuristic",
      });
    }

    const promptText = `Extract product simulation parameters from this document for an Indian consumer market test.
Return ONLY valid JSON (no markdown fences) with these exact keys:
{
  "product_name": "short product or concept name",
  "brand": "brand name or 'AARU Venture Lab'",
  "industry": one of ${JSON.stringify(VALID_INDUSTRIES)},
  "category": "concise sub-category or segment label",
  "price_inr": number (INR launch price, default 499 if unspecified),
  "novelty": one of ${JSON.stringify(VALID_NOVELTY)},
  "target_age_group": one of ${JSON.stringify(VALID_AGE_GROUPS)},
  "description": "concise 1-3 sentence USP summary of the product",
  "sample_size": 10000
}`;

    const parts: Array<Record<string, unknown>> = [{ text: promptText }];
    if (isPdf) {
      parts.push({
        inlineData: {
          mimeType: "application/pdf",
          data: buffer.toString("base64"),
        },
      });
    } else {
      parts.push({ text: `\n\nDocument (${file.name}):\n${textContent.slice(0, 24000)}` });
    }

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        geminiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      if (isText) {
        return NextResponse.json({
          extracted: heuristicExtract(textContent, file.name),
          method: "heuristic",
        });
      }
      return NextResponse.json(
        { error: "Unable to parse PDF document. Try a .txt file or fill fields manually." },
        { status: 422 }
      );
    }

    const geminiJson = await geminiRes.json();
    const rawOut =
      geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const parsed = JSON.parse(rawOut);

    const industry = VALID_INDUSTRIES.includes(parsed.industry)
      ? parsed.industry
      : "Other / Emerging Category";
    const novelty = VALID_NOVELTY.includes(parsed.novelty)
      ? parsed.novelty
      : "Substantial Innovation";
    const targetAge = VALID_AGE_GROUPS.includes(parsed.target_age_group)
      ? parsed.target_age_group
      : "all";

    return NextResponse.json({
      extracted: {
        product_name: String(parsed.product_name || file.name.replace(/\.[^/.]+$/, "")).trim(),
        brand: String(parsed.brand || "AARU Venture Lab").trim(),
        industry,
        category: String(parsed.category || industry).trim(),
        price_inr: Math.max(1, Math.round(Number(parsed.price_inr) || 499)),
        novelty,
        target_age_group: targetAge,
        description: String(parsed.description || "").trim(),
        sample_size: Math.min(
          14700000,
          Math.max(1000, Math.round(Number(parsed.sample_size) || 10000))
        ),
      },
      method: "gemini",
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process uploaded document." },
      { status: 500 }
    );
  }
}
