import { NextResponse } from "next/server";
import { mockEnd } from "@/lib/mock";
import { completeJson, hasApiKey, mockMeta } from "@/lib/openrouter";
import { SYSTEM_PROMPT, endUserPrompt } from "@/lib/prompts";
import { attachMeta, normalizeEndReport, normalizeGameState } from "@/lib/state";
import type { EndRequest, EndResponse } from "@/types/game";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as EndRequest;
    if (!body?.state) {
      return NextResponse.json({ error: "Invalid end request" }, { status: 400 });
    }
    const reason = body.reason === "dead" ? "dead" : "ended";
    const current = normalizeGameState(body.state);
    current.status = reason === "dead" || current.status === "dead" ? "dead" : "ended";

    if (!hasApiKey()) {
      const meta = mockMeta();
      const payload: EndResponse = {
        report: mockEnd(current, reason),
        state: attachMeta(current, meta),
        meta,
      };
      return NextResponse.json(payload);
    }

    const { data, meta } = await completeJson(
      SYSTEM_PROMPT,
      endUserPrompt(current, reason),
    );
    const payload: EndResponse = {
      report: normalizeEndReport(data, current),
      state: attachMeta(current, meta),
      meta,
    };
    return NextResponse.json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : "End report failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
