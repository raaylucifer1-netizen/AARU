import { NextRequest, NextResponse } from "next/server";
import { authorizeEngineRequest, buildFastApiHeaders } from "@/lib/engine-proxy";
import { getFastApiConfig } from "@/lib/server-env";

export async function POST(request: NextRequest) {
  const { ctx, errorResponse } = await authorizeEngineRequest("interviews_remaining");
  if (errorResponse || !ctx) return errorResponse!;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const existingChatId = typeof body.chat_id === "string" ? body.chat_id : null;
  const simulationId = typeof body.simulation_id === "string" ? body.simulation_id : null;
  const question = String(body.question || "").trim();
  const priorHistory = Array.isArray(body.history)
    ? (body.history as Array<{ role: "user" | "assistant"; content: string }>)
    : [];

  // Strip internal client-only metadata fields before forwarding to FastAPI strict Pydantic model
  const { chat_id: _c, simulation_id: _s, ...fastApiPayload } = body;
  void _c;
  void _s;

  const { baseUrl } = getFastApiConfig();
  let upstream: Response;
  try {
    upstream = await fetch(`${baseUrl}/api/interview/stream`, {
      method: "POST",
      headers: buildFastApiHeaders(ctx.accessToken),
      body: JSON.stringify(fastApiPayload),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { error: "FastAPI AI Engine is unreachable for streaming interview." },
      { status: 502 }
    );
  }

  if (!upstream.ok || !upstream.body) {
    const err = await upstream.json().catch(() => ({}));
    return NextResponse.json(
      { error: err.detail || err.error || "Unable to start persona stream." },
      { status: upstream.status || 502 }
    );
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  let fullReply = "";
  let personaProfile: Record<string, unknown> =
    (body.persona_profile as Record<string, unknown>) || { persona_id: body.persona_id || "auto" };

  const stream = new ReadableStream({
    async start(controller) {
      const reader = upstream.body!.getReader();
      let buffer = "";

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          // Forward raw SSE chunk immediately for zero-latency streaming
          controller.enqueue(value);

          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split("\n\n");
          buffer = frames.pop() ?? "";

          for (const frame of frames) {
            const line = frame.trim();
            if (!line.startsWith("data: ")) continue;
            try {
              const evt = JSON.parse(line.slice(6));
              if (evt.type === "anchor" && evt.persona_id) {
                personaProfile = {
                  ...personaProfile,
                  persona_id: evt.persona_id,
                  language: evt.language,
                  stage_1: evt.stage_1,
                };
              } else if (evt.type === "token" && typeof evt.text === "string") {
                fullReply += evt.text;
              } else if (evt.type === "done" && typeof evt.full_text === "string") {
                fullReply = evt.full_text;
              }
            } catch {
              // Ignore partial SSE JSON lines
            }
          }
        }

        const updatedMessages = [
          ...priorHistory,
          { role: "user", content: question },
          { role: "assistant", content: fullReply.trim() || "(No response)" },
        ];

        let savedChatId = existingChatId;
        if (existingChatId) {
          await ctx.supabase
            .from("interview_chats")
            .update({ messages: updatedMessages, persona_profile: personaProfile })
            .eq("id", existingChatId)
            .eq("user_id", ctx.userId);
        } else {
          const { data: inserted } = await ctx.supabase
            .from("interview_chats")
            .insert({
              user_id: ctx.userId,
              simulation_id: simulationId,
              persona_profile: personaProfile,
              messages: updatedMessages,
            })
            .select("id")
            .single();
          savedChatId = inserted?.id ? String(inserted.id) : null;
        }

        if (savedChatId) {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ type: "saved", chat_id: savedChatId })}\n\n`
            )
          );
        }
      } catch (err) {
        controller.error(err);
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
