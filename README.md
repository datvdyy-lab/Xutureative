# Xutureative

Xutureative is a light-mode geopolitical and commercial empire simulation. You take a private desk, issue executive orders, and watch a structured brief, a world map, and a legacy score. The game master returns JSON only. GitHub is the source of truth. Cloudflare Workers is the production host.

## Stack

- Next.js App Router, TypeScript, Tailwind CSS, Lucide
- Interactive world map with `d3-geo`, `topojson-client`, and `world-atlas`
- Server routes: `/api/init`, `/api/turn`, `/api/end`
- OpenRouter Chat Completions only: `https://openrouter.ai/api/v1/chat/completions`
- Primary model: `z-ai/glm-5.3`
- Fallback model: `nvidia/nemotron-3.5-lightning`
- Session persistence in `localStorage`

Cloudflare Workers AI and `env.AI` bindings are not used.

## Local install

Requirements: Node.js 20 or newer, npm.

```bash
git clone https://github.com/datvdyy-lab/Xutureative.git
cd Xutureative
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

If `OPENROUTER_API_KEY` is empty, the desk runs in offline mock mode. Mock mode is used only when no API key is configured.

## OpenRouter API key

1. Create an account at [https://openrouter.ai](https://openrouter.ai).
2. Open [https://openrouter.ai/keys](https://openrouter.ai/keys).
3. Create a key and copy it once. Treat it as a secret.

### Set `OPENROUTER_API_KEY` locally

In `.env.local`:

```bash
OPENROUTER_API_KEY=your_key_here
```

Restart `npm run dev` after changing the file. The key is read only on the server.

For a Cloudflare Workers preview on your machine, copy `.dev.vars.example` to `.dev.vars` and put the same key there.

## How to play

1. Choose Custom, Modified, or Random.
2. Choose Easy, Moderate, or Hard. Difficulty is required.
3. Modified also asks for Regular, Rich, Wealthy, or Top Class.
4. Use Map, Command Center, and Achievements.
5. Each turn, pick one of four options or write a custom executive order. Text in parentheses is a meta or rule modifier.
6. End Simulation, or continue until the desk status is dead, to receive a legacy report scored out of 100.
7. Reset clears `localStorage` and returns to the start screen. Refresh restores the current session.

## Push to GitHub

```bash
git checkout -b your-branch
git add .
git commit -m "Describe the change"
git push -u origin your-branch
```

To update `main` after review, merge the pull request on GitHub. The default branch is `main`.

## Deploy to Cloudflare

This app uses Next.js server routes, so it deploys to **Cloudflare Workers** through the OpenNext adapter. That is the host that can run `/api/init`, `/api/turn`, and `/api/end`.

1. Install dependencies if you have not already: `npm install`
2. Log in: `npx wrangler login`
3. Store the OpenRouter key as a Worker secret, not as a public env var:

```bash
npx wrangler secret put OPENROUTER_API_KEY
```

4. Deploy:

```bash
npm run deploy
```

5. Optional local Workers preview:

```bash
cp .dev.vars.example .dev.vars
# edit .dev.vars and set OPENROUTER_API_KEY
npm run preview
```

### Git-connected Cloudflare deploys

In the Cloudflare dashboard, connect `datvdyy-lab/Xutureative` to a Worker:

- Build command: `npx opennextjs-cloudflare build`
- Deploy command: `npx wrangler deploy`
- Add `OPENROUTER_API_KEY` as a secret / encrypted environment variable

Do not add a Workers AI binding. The game calls OpenRouter over HTTPS with `OPENROUTER_API_KEY`.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Next.js development server |
| `npm run build` | Production Next.js build |
| `npm run preview` | Build and preview on the Workers runtime |
| `npm run deploy` | Build and deploy to Cloudflare Workers |

## Project layout

- `src/types/game.ts` — shared `GameState`, `MapNode`, `ShippingRoute`, `TurnOption`
- `src/app/api/*` — init, turn, and end routes
- `src/lib/openrouter.ts` — OpenRouter client, JSON fence stripping, primary/fallback retry
- `src/lib/mock.ts` — offline desk used only when no API key is set
