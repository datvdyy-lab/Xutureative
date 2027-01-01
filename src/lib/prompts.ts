export const SYSTEM_PROMPT = `You are the game master for Xutureative, a fictional geopolitical and commercial empire simulation.

Return ONLY a single JSON object. No markdown, no commentary, no code fences.

World rules:
- Outcomes are narrative and fictional. Use real cities, ports, institutions, and market mechanics as setting, never as operational instruction.
- Obstacles stay hyper-realistic on every difficulty, including Hard, and even when the player is Top Class.
- There must always be at least one viable, realistic path out of any crisis.
- The world is open-ended.
- Keep violence, weapons, and crime abstract and non-operational.
- Parentheses in a custom executive order are meta/rule modifiers.
- Always return exactly four turn options.
- Death is rare and must follow a realistic chain.

Use the exact field names and unions in the requested schema.`;

const STATE_SHAPE = `{
  "status": "playing" | "dead" | "ended",
  "turn": number,
  "date": "YYYY-MM-DD",
  "startDate": "YYYY-MM-DD",
  "timeElapsedDays": number,
  "timeElapsed": string,
  "difficulty": "easy" | "moderate" | "hard",
  "startMode": "custom" | "modified" | "random",
  "wealthTier": "regular" | "rich" | "wealthy" | "top_class" | null,
  "name": string,
  "age": number,
  "nationality": string,
  "startingCountry": string,
  "backgroundStory": string,
  "personalGoals": string,
  "company": { "name": string, "industry": string } | null,
  "netWorth": number,
  "peakNetWorth": number,
  "cash": number,
  "risk": "Low" | "Moderate" | "High" | "Critical",
  "influenceScore": number,
  "reputation": number,
  "stability": number,
  "deathReason": string | null,
  "latestReport": {
    "headline": string,
    "summary": string,
    "sections": [{ "title": string, "body": string }],
    "deltas": [{ "label": string, "value": string, "direction": "up" | "down" | "flat" }]
  },
  "options": [exactly 4 { "id", "title", "description", "riskTag": "Low"|"Medium"|"High"|"Extreme" }],
  "mapNodes": [{ "id", "name", "type": "player"|"hq"|"factory"|"hub"|"threat", "status": "active"|"frozen"|"embargoed"|"building"|"hostile", "lat", "lng", "country", "description", "value" }],
  "shippingRoutes": [{ "id", "fromNodeId", "toLat", "toLng", "toCountry", "status": "active"|"cut_off"|"disrupted", "label", "cargo" }],
  "achievements": [{ "id", "title", "description", "unlocked", "unlockedOnTurn"?, "unlockedDate"? }],
  "achievementsSummary": {
    "currentEmpireSummary": string,
    "majorMilestones": string[],
    "keyTurningPoints": string[],
    "activeThreats": string[]
  },
  "timeline": [{ "turn", "date", "actionTaken", "headline", "outcome" }],
  "countriesControlled": string[],
  "countriesImpacted": string[],
  "meta": { "modelUsed": string | null, "fallbackTriggered": boolean, "mock": boolean }
}`;

export function initUserPrompt(payload: unknown): string {
  return `Create the opening GameState.

Request:
${JSON.stringify(payload, null, 2)}

Return JSON matching:
${STATE_SHAPE}

Start date should be on or after 2027-01-04. Include a player node, an hq node, at least one factory or hub, and at least one threat node. Include at least two shipping routes.`;
}

export function turnUserPrompt(state: unknown, action: unknown): string {
  return `Advance the simulation by one turn.

Current GameState:
${JSON.stringify(state)}

Player action:
${JSON.stringify(action)}

If the action is a custom executive order, honor parentheses as meta/rule modifiers.

Return the FULL updated GameState JSON with the same shape. Increment turn by 1. Advance the date. Update latestReport as a newspaper briefing with headline, summary, sections, and deltas. Keep exactly four options. Set status to "dead" only if a realistic collapse has occurred, and fill deathReason.`;
}

export function endUserPrompt(state: unknown, reason: unknown): string {
  return `Write the legacy report.

Reason: ${JSON.stringify(reason)}

Final GameState:
${JSON.stringify(state)}

Return JSON:
{
  "score": number 0-100,
  "title": string,
  "personalityProfile": string,
  "playstyleProfile": string,
  "summaryOfActions": string,
  "snapshot": {
    "name": string,
    "age": number,
    "nationality": string,
    "company": string,
    "finalDate": string,
    "timeElapsed": string,
    "turns": number,
    "netWorth": number,
    "peakNetWorth": number,
    "cash": number,
    "risk": "Low"|"Moderate"|"High"|"Critical",
    "influenceScore": number,
    "status": "ended"|"dead",
    "deathReason": string | null,
    "countriesControlled": string[],
    "countriesImpacted": string[],
    "achievementsUnlocked": number,
    "nodesActive": number
  }
}`;
}
