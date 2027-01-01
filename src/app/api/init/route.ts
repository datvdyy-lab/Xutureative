import { NextResponse } from "next/server";
import { mockInit, sanitizeInitRequest } from "@/lib/mock";
import { completeJson, hasApiKey, mockMeta } from "@/lib/openrouter";
import { SYSTEM_PROMPT, initUserPrompt } from "@/lib/prompts";
import { applyAchievementUnlocks, normalizeGameState } from "@/lib/state";
import type { InitResponse } from "@/types/game";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = sanitizeInitRequest(await request.json());
    if (!hasApiKey()) {
      const payload: InitResponse = { state: mockInit(body), meta: mockMeta() };
      return NextResponse.json(payload);
    }

    const { data, meta } = await completeJson(SYSTEM_PROMPT, initUserPrompt(body));
    const state = applyAchievementUnlocks(normalizeGameState(data));
    state.player.startMode = body.mode;
    state.player.difficulty = body.difficulty;
    if (body.mode === "modified") {
      state.player.wealthTier = body.wealthTier ?? "regular";
    }
    const payload: InitResponse = { state, meta };
    return NextResponse.json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Init failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
