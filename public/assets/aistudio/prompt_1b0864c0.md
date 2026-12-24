You are building **Safar Saathi** (Saylani IT CodeStorm Karachi · Task 2 of 6: Moving the City + Best Use of Google Gemini API) from scratch with zero prior context. Build the entire working web app cleanly inside a dedicated subfolder named **`safar-saathi-app/`**.

## 1. Hygiene & Exclusions (STRICT)
- NEVER run `git init`, install packages, or write app files in the root `SMIT CodeStorm/` folder — keep everything inside `safar-saathi-app/` (with only source code, public assets, `.env.example`, and `.gitignore`).
- Strictly exclude / ignore / never read, copy, or commit: `Accounts.csv`, `Intro.md`, `CODE STORM- Naya Naziamabad IT Park.zip`, `.obsidian/`, `Welcome.md`, `omnya-lab-how-to-use-opus-5-6-free.pdf` (unrelated Blender guide), and `.env.local`.
- Never expose `GEMINI_API_KEY` to client code (`NEXT_PUBLIC_GEMINI_API_KEY` is forbidden).

## 2. Exact Stack & Install Commands
- **Next.js 16** (App Router, `output: "standalone"` in `next.config.ts` for Cloud Run portability) + **React 19** + **TypeScript (strict)**
- **Tailwind CSS v4** (`@import "tailwindcss";` + `@theme inline {}` in `app/globals.css` — NO `tailwind.config.js` and NO v3 `@tailwind` directives)
- **`leaflet@1.9.4`** + **`react-leaflet@5.0.0`** + **`@types/leaflet`** (stay on Leaflet 1.9.4, NOT `2.x` beta; `react-leaflet@5` targets React 19)
- **`@google/genai`** (`^3.12.0`, server-only — DO NOT install deprecated `@google/generative-ai`)
- **`lucide-react`** + **`zod`** (v4)

```bash
mkdir -p safar-saathi-app
npx create-next-app@latest safar-saathi-app --ts --tailwind --eslint --app --import-alias "@/*" --yes
cd safar-saathi-app
npm install leaflet@1.9.4 react-leaflet@5.0.0 @google/genai lucide-react zod
npm install -D @types/leaflet
```

## 3. Mandatory Late-2026 Technical Rules (ZERO MISTAKES)
1. **Gemini Model & Config:** Use `process.env.GEMINI_MODEL || "gemini-3.5-flash-lite"` (DO NOT use deprecated `gemini-2.5-flash`). Pass `thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL }`. **DO NOT** pass `thinkingBudget` (`thinkingBudget: 0` returns HTTP `400 INVALID_ARGUMENT`). **DO NOT** pass custom `temperature`, `topP`, `topK`, `presencePenalty`, or `frequencyPenalty` parameters.
2. **Structured JSON Output:** Use `config: { responseMimeType: "application/json", responseSchema: ... }` with `@google/genai` `Type` enum (never combine `responseSchema` and `responseJsonSchema`). Parse `response.text ?? "{}"` and validate with Zod before returning.
3. **Multimodal Vision & Upload Caps:** Send `inlineData: { mimeType, data: cleanBase64 }` (strip any `data:image/...;base64,` prefix). In `lib/image-compress.ts`, compress uploads client-side via HTML5 Canvas to max `1024px` wide JPEG (`quality: 0.72`, `< 500 KB`) plus a `280px` (`< 40 KB`) thumbnail for `localStorage`. Because Next.js 16 Route Handlers have NO default body-size cap, manually enforce a **2 MB raw byte cap** in `app/api/gemini/route.ts` (check `content-length` AND raw body length, return HTTP `413`).
4. **Resilient Fallback (12s Timeout):** Wrap every Gemini call in a 12-second `AbortController`. If `GEMINI_API_KEY` is missing, rate-limited (429), times out, or returns invalid JSON, return HTTP `200` with deterministic Karachi responses (Urdu/Roman Urdu route reply or keyword-aware hazard classification) and `source: "cached_preview"`. Show a subtle `"Cached preview"` badge in the UI **only** when `source === "cached_preview"`.
5. **Next.js 16 + Leaflet SSR:** Place `next/dynamic(() => import("./TransitMap"), { ssr: false })` strictly inside a `'use client'` wrapper (`components/TransitMapClient.tsx`), never inside a Server Component. Import all components/types from `"react-leaflet"` root (not subpaths). Import `"leaflet/dist/leaflet.css"` in `TransitMap.tsx`. Render ALL stop and hazard markers using `L.divIcon()` (no default PNG markers). Give `<MapContainer>` explicit height (`h-full min-h-[360px] w-full`) and call `map.invalidateSize()` inside `useEffect`.
6. **Dark-Mode Map Tiles (Keyed CARTO + Zero-Key Fallback):** CARTO raster tiles require `?key=` since Sept 25, 2026. If `process.env.NEXT_PUBLIC_CARTO_API_KEY` is set, use `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?key=${key}`; otherwise automatically fall back to `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png` with CSS class `.safar-dark-tiles { filter: invert(100%) hue-rotate(180deg) brightness(88%) contrast(92%) saturate(65%); }`. Keep attribution visible (`© OpenStreetMap contributors`, plus `© CARTO` when active).

## 4. Folder Structure (`safar-saathi-app/`)
- `.env.example`, `next.config.ts` (`output: "standalone"`, `images: { unoptimized: true }`)
- `app/globals.css` — Tailwind v4 `@theme inline` tokens, `.safar-dark-tiles`, `.safar-marquee` keyframes (honor `prefers-reduced-motion`)
- `app/layout.tsx` — Google Fonts via `next/font/google`: `Alata` (`--font-alata`), `Instrument_Sans` (`--font-instrument-sans`), `Red_Hat_Mono` (`--font-red-hat-mono`), `Noto_Sans_Arabic` (`--font-noto-arabic`) for RTL Urdu; dark canvas shell `#0B1120`
- `app/page.tsx` — Split-screen workspace: Desktop (`1440×900`) `64px` top bar + `380px` left rail + fluid map + bottom marquee ticker + floating bottom-right AI pill/drawer; Mobile (`390×884`) compact header + pill swap + scrollable mode chips + `flex-1 min-h-[340px]` upper map (`fitBounds` tight) + rounded-t-2xl bottom sheet + floating AI pill + 4-tab bottom nav (`Map`, `Routes`, `Alerts`, `Report`) with zero horizontal overflow
- `app/api/gemini/route.ts` — `runtime = "nodejs"`, single `POST` handler with Zod discriminated union for `action: "chat_route"` and `action: "analyze_photo"`, 2 MB guard
- `components/TopNav.tsx`, `components/TransitMapClient.tsx`, `components/TransitMap.tsx`, `components/RouteComparator.tsx`, `components/ChatDrawer.tsx`, `components/ReportModal.tsx`, `components/LiveTicker.tsx`
- `data/karachi-routes.ts` — 19 verified stops, 6 corridors, 4 seeded hazards, Haversine × `1.28` road-detour distance/ETA/CO₂/PKR calculator with hazard-proximity delay penalty
- `lib/gemini.ts`, `lib/image-compress.ts`, `lib/storage.ts` (SSR-safe versioned `localStorage` keys: `safar_saathi:{reports,chat,favorites,trip}:v1`, wrapped in `try/catch` for `QuotaExceededError`)
- `types/transit.ts` — `TransitMode`, `FilterMode`, `DelayStatus`, `HazardCategory`, `HazardSeverity`, `AiSource`, `TransitStop`, `TransitCorridor`, `RouteOption` (`id, mode, name, estimatedMinutes, farePkrRange, transfers, delayStatus, coordinates` + UI fields), `RouteComparisonResult`, `HazardReport` (`id, category, severity, note, lat, lng, timestamp, aiSummary?` + UI fields), `ChatMessage`, `ChatRouteRequest/Response`, `AnalyzePhotoRequest/Response`

## 5. Design Tokens (Tailwind v4 `@theme inline` in `app/globals.css`)
- Surfaces/Borders: `--color-surface: #0b1120`, `--color-surface-low: #0e1525`, `--color-surface-container: #111827`, `--color-surface-high: #151b2b`, `--color-surface-highest: #2a3040`, `--color-outline: #2a3040`, `--color-outline-variant: #414658`, `--color-on-surface: #eef0ff`, `--color-on-surface-variant: #a5abbf`
- Accents: Primary Cyan `#06b6d4` (`container #003640`, `on #acedff`), Secondary Emerald `#10b981` (`container #003824`, `on #6ffbbe`), Warning Amber `#f59e0b` (`container #4b2800`, `on #ffdcbf`), Error Red `#ef4444` (`container #690005`, `on #ffdad6`)
- Radii: cards/drawers `12px`, buttons/inputs `8px`, pills/badges `9999px`. Minimum text size `12px`, `tabular-nums` on fares/ETAs/distances. Selected card uses `1px solid #06b6d4` + subtle `#003640` tint (no thick `border-l-4` stripe). Modal backdrop: `bg-[#0B1120]/65 backdrop-blur-sm`. Transitions: `120ms` state, `220ms` enter.

## 6. Verified Karachi Data & Core Features
Include ALL **19 verified Karachi stops** (`id: lat, lng` — label corridors *"Pre-seeded Karachi corridor model (SMTA-inspired)"* in a subtle footer note):
- `abdullah-chowk`: 25.02374, 67.06365 (Green Line North Term.)
- `power-house`: 24.98401, 67.06607 (Green Line / R2–R4)
- `naya-nazimabad`: 24.97530, 67.02580 (Naya Nazimabad IT Park venue marker)
- `nagan-chowrangi`: 24.96647, 67.06705 (Green Line / R2–R4)
- `board-office`: 24.92675, 67.03327 (Green↔Orange Xfer / R3)
- `nazimabad-1`: 24.89976, 67.03044 (Green Line BRT)
- `lasbela-chowk`: 24.88579, 67.03450 (Green Line BRT)
- `numaish`: 24.87306, 67.03643 (Green Line South Term. / R4 / R10)
- `saddar`: 24.86210, 67.02949 (Empress Market Hub)
- `tower`: 24.84900, 66.99744 (Merewether Tower)
- `gulshan-chowrangi`: 24.92439, 67.09156 (R2)
- `gulshan-nipa`: 24.91757, 67.09701 (NIPA Hub / R2)
- `civic-centre`: 24.89956, 67.07304 (R3)
- `karsaz`: 24.89033, 67.09908 (R1 / R3 / R9)
- `drigh-road`: 24.88632, 67.12619 (R1 / R2 / R9)
- `nursery`: 24.85989, 67.05860 (Shahrah-e-Faisal)
- `ftc`: 24.85845, 67.05225 (FTC Flyover)
- `clifton-teen-talwar`: 24.83386, 67.03366 (R10)
- `dolmen-clifton`: 24.80205, 67.03018 (R10 / EV-01)
*(Do not invent coordinates for unverified extra stops.)*

Pre-seed 6 corridors (`GL-BRT` cyan solid, `OL-BRT` amber/cyan stub at Board Office, `R2`/`R3`/`R4`/`R10` emerald dashed) and 4 hazards:
- `hz-lasbela` (24.8858, 67.0345, `Traffic`, `Medium`)
- `hz-gurumandir` (24.8808, 67.0361, `Waterlogging`, `High`)
- `hz-nipa` (24.9176, 67.0970, `Crowd`, `Low`)
- `hz-saddar` (24.8621, 67.0295, `Traffic`, `Medium`)

**Core Features:**
1. **Route Search & Map:** Origin/destination selectors + swap + stop-popup `"Start"/"End"` actions + mode filter pills (`All`, `BRT`, `PeoplesBus`, `Rickshaw`, `RideHail`) + glowing highlighted polyline with `fitBounds`.
2. **PKR Fare & Time Comparator (4 cards + footer distance & CO₂ saved):**
   - **Green Line BRT:** `PKR 15–55` distance-based (`clamp(15, 55, 15 + ceil(km/2)*2)`), dedicated lane (26 km/h, 0% jam penalty), `"Best Value"` emerald badge
   - **Peoples Bus / Pink Bus:** Red/EV/Double-Decker `PKR 80` (≤15 km) / `PKR 120` (>15 km), show lower bound `PKR 50` flat for **Pink Bus (women-only option)**, 18 km/h + hazard delay
   - **Auto Rickshaw / Bykea:** Base `PKR 100 + PKR 22–32/km` (17 km/h + waterlog/traffic penalty)
   - **Ride-Hail (Bike / Car):** Bike `~PKR 20–26/km` (27 km/h), Car `~PKR 48–62/km` (21 km/h), `"Fastest"` label
   Clicking any card highlights that route polyline on the map.
3. **Urdu / Roman Urdu / English AI Chat Drawer (`ChatDrawer.tsx`):** Quick-prompt chips (`"Nazimabad → Saddar cheapest?"`, `"Gulshan se Clifton?"`, `"Urdu میں بتائیں"`). Calls `POST /api/gemini` (`action: "chat_route"`). Auto-detects Urdu script (`/[\u0600-\u06FF]/`) to render `dir="rtl"`, right-aligned, `font-urdu leading-loose`. Embeds a mini `"Highlighted on map"` route card + `"View Route"` button that immediately sets origin/destination, selects the recommended mode card, and fits the map polyline. Persists history in `localStorage`.
4. **Photo Hazard & Crowd Reporting Modal (`ReportModal.tsx`):** Supports text-only OR optional photo upload (drag/drop + file picker). Shows selected stop/GPS with `"Reposition Pin"` map-click mode. Compresses photo client-side, calls `POST /api/gemini` (`action: "analyze_photo"`), displays editable `category` (`Traffic|Crowd|Waterlogging|Roadblock`) and `severity` (`Low|Medium|High`) pills + `aiSummary` (≤110 chars) + optional note, saves to `localStorage`, drops a live colored pin immediately, and persists after `F5`.
5. **Live Marquee Ticker (`LiveTicker.tsx`):** Smooth continuous CSS marquee showing live corridor headways + latest hazard reports without truncation.

## 7. Environment Variables & Cloud Publishing
Write `.env.example` (commit this; never commit `.env.local`):
```env
# Server-only (NEVER prefix with NEXT_PUBLIC_)
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite

# Optional free key: https://carto.com/basemaps/apikey (leave blank for keyless OSM dark filter)
NEXT_PUBLIC_CARTO_API_KEY=
```
Publish ONLY the clean `safar-saathi-app/` directory to GitHub, then deploy to **either**:
- **Vercel:** Set Root Directory to `safar-saathi-app` (or push its contents as repo root), add `GEMINI_API_KEY` (+ optional `GEMINI_MODEL`, `NEXT_PUBLIC_CARTO_API_KEY`) in Project Settings → Environment Variables, deploy.
- **Google Cloud Run:** Include a minimal multi-stage Node 22 `Dockerfile` (`npm ci` → `npm run build` → copy `.next/standalone`, `.next/static`, `public` → `CMD ["node", "server.js"]`, `PORT=8080`, `HOSTNAME=0.0.0.0`). Deploy from `safar-saathi-app/` with `gcloud run deploy safar-saathi --source . --region us-central1 --allow-unauthenticated --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest` (never bake `.env.local` into the image; add `.env*` to `.dockerignore`).

## 8. Final 3-Command Smoke Test (Run & Report Results)
1. `cd safar-saathi-app && npm run build` — must exit `0` with zero TypeScript or SSR `window is not defined` errors.
2. Start `npm run start` (or `npm run dev`) and verify Desktop `1440×900` + Mobile `390×884` show dark Karachi map tiles (no watermark even with blank `NEXT_PUBLIC_CARTO_API_KEY`), route swap updates 4 fare cards + polyline, Urdu replies render RTL, and a submitted hazard report persists after `F5`.
3. Test the server API contract:
```bash
curl -X POST http://localhost:3000/api/gemini \
  -H "Content-Type: application/json" \
  -d '{"action":"chat_route","message":"Nazimabad se Saddar sabse sasta aur jaldi tareeqa kya hai?"}'
```
Confirm valid JSON with `reply`, `language`, `originStopId`, `destinationStopId`, `recommendedRouteId`, `recommendedMode`, `source`, and `model`.