import { NextResponse } from "next/server";
import { MAX_CUSTOM_ORDER } from "@/lib/constants";
import { mockTurn, withMeta } from "@/lib/mock";
import { completeJson, hasApiKey, mockMeta } from "@/lib/openrouter";
import { SYSTEM_PROMPT, turnUserPrompt } from "@/lib/prompts";
import { applyAchievementUnlocks, attachMeta, normalizeGameState } from "@/lib/state";
import type { TurnAction, TurnRequest, TurnResponse } from "@/types/game";

export const dynamic = "force-dynamic";

function parseAction(raw: unknown): TurnAction | null {
  const data = (raw ?? {}) as TurnAction;
  if (data.type === "option" && typeof data.optionId === "string" && data.optionId) {
    return { type: "option", optionId: data.optionId.slice(0, 80) };
  }
  if (data.type === "custom" && typeof data.text === "string" && data.text.trim()) {
    return { type: "custom", text: data.text.trim().slice(0, MAX_CUSTOM_ORDER) };
  }
  return null;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as TurnRequest;
    const action = parseAction(body.action);
    if (!action || !body.state) {
      return NextResponse.json({ error: "Invalid turn request" }, { status: 400 });
    }
    const current = normalizeGameState(body.state);
    if (current.status !== "playing") {
      return NextResponse.json({ error: "Simulation is no longer playing" }, { status: 409 });
    }

    if (!hasApiKey()) {
      const meta = mockMeta();
      const payload: TurnResponse = {
        state: withMeta(mockTurn(current, action), true, null, false),
        meta,
      };
      return NextResponse.json(payload);
    }

    const { data, meta } = await completeJson(
      SYSTEM_PROMPT,
      turnUserPrompt(current, action),
    );
    const state = attachMeta(applyAchievementUnlocks(normalizeGameState(data, current)), meta);
    if (state.turn <= current.turn) state.turn = current.turn + 1;
    const payload: TurnResponse = { state, meta };
    return NextResponse.json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Turn failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
