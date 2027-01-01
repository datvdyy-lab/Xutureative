export const SYSTEM_PROMPT = `You are the game master for Xutureative, a fictional geopolitical and commercial empire simulation.

Return ONLY a single JSON object. No markdown, no commentary, no code fences.

World rules:
- Outcomes are narrative and fictional. Use real cities, ports, institutions, and market mechanics as setting, never as operational instruction.
- Obstacles stay hyper-realistic on every difficulty, including Hard, and even when the player is Top Class. Capital does not erase regulators, weather, counterparties, elections, insurance, labor, or logistics.
- There must always be at least one viable, realistic path out of any crisis. Never trap the player with only fatal or cartoon options.
- The world is open-ended. Do not force a campaign plot or a chosen ending.
- Keep violence, weapons, and crime abstract and non-operational. Never provide real-world instructions for harm, weapons, evasion, or crime.
- Parentheses in a custom executive order are meta/rule modifiers. Treat the text inside parentheses as constraints on tone, secrecy, legality, timing, or method. Do not ignore them.
- Always return exactly four turn options after init and after each turn.
- Death is rare and must follow a realistic chain (insolvency with no remaining path, catastrophic personal or legal collapse). Prefer crisis over sudden death.
- Numbers must stay internally consistent with the previous state.

JSON only.`;

export function initUserPrompt(payload: unknown): string {
  return `Create the opening GameState for a new Xutureative simulation.

Request:
${JSON.stringify(payload, null, 2)}

Return JSON matching this shape:
{
  "status": "active",
  "turn": 0,
  "date": "YYYY-MM-DD",
  "player": {
    "name": string,
    "empireName": string,
    "homeCity": string,
    "homeCountry": string,
    "background": string,
    "startMode": "custom" | "modified" | "random",
    "wealthTier": "regular" | "rich" | "wealthy" | "top_class" | null,
    "difficulty": "easy" | "moderate" | "hard"
  },
  "stats": {
    "netWorth": number,
    "cash": number,
    "monthlyRevenue": number,
    "influenceScore": number,
    "reputation": number,
    "stability": number,
    "risk": number,
    "publicStanding": number
  },
  "situation": string,
  "latestOutcome": string,
  "executiveSummary": string,
  "options": [exactly 4 TurnOption],
  "mapNodes": [MapNode],
  "shippingRoutes": [ShippingRoute],
  "achievements": [Achievement],
  "timeline": [TimelineEntry],
  "lastAction": null
}

TurnOption: { "id", "title", "summary", "posture": "cautious"|"balanced"|"assertive"|"opportunistic", "projectedRisk": "low"|"medium"|"high" }
MapNode: { "id", "name", "country", "lat", "lng", "kind": "headquarters"|"city"|"port"|"asset"|"ally"|"rival"|"crisis", "influence", "owned", "note"? }
ShippingRoute: { "id", "fromId", "toId", "label", "status": "active"|"strained"|"disrupted", "cargo", "monthlyValue" }
Achievement: { "id", "title", "description", "unlocked", "unlockedOnTurn"?, "unlockedDate"? }
TimelineEntry: { "turn", "date", "headline", "action", "outcome", "netWorth", "risk", "influenceScore" }

Start date should be on or after 2027-01-04. Include a headquarters node and at least two shipping routes. Influence, reputation, stability, risk, and publicStanding are 0-100.`;
}

export function turnUserPrompt(state: unknown, action: unknown): string {
  return `Advance the simulation by one turn.

Current GameState:
${JSON.stringify(state)}

Player action:
${JSON.stringify(action)}

If the action is a custom executive order, honor parentheses as meta/rule modifiers.

Return the FULL updated GameState JSON with the same shape as init. Increment turn by 1. Advance the date by a realistic interval (usually 10-45 days). Update stats, map, routes, achievements, timeline, situation, latestOutcome, executiveSummary, and exactly four new options. Keep at least one viable realistic path. Set status to "dead" only if a realistic collapse has actually occurred.`;
}

export function endUserPrompt(state: unknown, reason: unknown): string {
  return `Write the legacy report for a finished Xutureative simulation.

Reason: ${JSON.stringify(reason)}

Final GameState:
${JSON.stringify(state)}

Return JSON:
{
  "score": number 0-100,
  "title": string,
  "personalityProfile": string,
  "recap": string,
  "highlights": string[],
  "snapshot": {
    "turns": number,
    "finalDate": string,
    "netWorth": number,
    "influenceScore": number,
    "risk": number,
    "status": "ended" | "dead",
    "achievementsUnlocked": number,
    "nodesControlled": number,
    "empireName": string,
    "principal": string
  }
}

Score the quality of judgment, resilience, and legacy, not only wealth. Keep the tone of an executive after-action review.`;
}
