# Step 7 Explanation: Visit Planner

## 1. What We Built and Why
We built a privacy-preserving **Visit Planner** so tourists exploring Harar Jugol can pick up to 10 attractions they want to visit, set how many minutes they plan to spend at each stop, reorder stops, estimate walking distances and total outing time, view numbered pins and route lines on the map, get a deterministic shorter-order suggestion, and share, copy, or print their itinerary.

To protect visitor privacy and keep the database focused on verified heritage records, the visit plan lives **only in the visitor's browser (`localStorage`)**—never in PostgreSQL, cookies, or server logs.

## 2. Requirements Covered (FR / SO)
- **FR-11 (Visit Planner):** Add/remove attractions from the attraction list, detail page, and map popups; reorder stops; adjust minutes per stop; calculate leg-by-leg walking distances, walking times, stop times, and total outing time.
- **Privacy & Reliability Objectives:** Zero server-side tracking of visitor plans or GPS coordinates; graceful handling of blocked/corrupted browser storage, unavailable/draft places, and missing routing keys.

## 3. File-by-File Overview
- [`src/lib/plan.ts`](../../src/lib/plan.ts): Pure TypeScript functions (`addStop`, `removeStop`, `moveStop`, `setMinutes`, `clearPlan`, `loadPlan`, `savePlan`, `parseStoredPlan`, `calculatePlanTotals`) with Zod schema validation for `harar-plan-v1` (max 10 stops, no duplicates, 5–180 minutes per stop).
- [`src/components/PlanProvider.tsx`](../../src/components/PlanProvider.tsx): React context using `useSyncExternalStore` so SSR starts clean, `localStorage` loads safely on the client with an in-memory fallback, and multiple browser tabs stay synced via the `storage` event.
- [`src/components/PlanNavLink.tsx`](../../src/components/PlanNavLink.tsx): Header `"My plan"` link showing the live stop count badge (hidden when `0`).
- [`src/components/AddToPlanButton.tsx`](../../src/components/AddToPlanButton.tsx): Reusable accessible button (`"Add to plan"` / `"In your plan ✓ — Remove"`) placed on attraction cards, the attraction detail page, and map marker popups.
- [`src/lib/order.ts`](../../src/lib/order.ts): Deterministic nearest-neighbour ordering helper (`suggestOrder`) using straight-line Haversine distances.
- [`src/app/api/plan/route/route.ts`](../../src/app/api/plan/route/route.ts): `POST /api/plan/route` endpoint with Zod bounds validation (`2–10` points inside `EXTENDED_HARAR_BOUNDS`), per-IP rate limiting, sequential `getWalkingRoute` calls, and a 15-second total time cap with straight-line fallback.
- [`src/app/plan/actions.ts`](../../src/app/plan/actions.ts) & [`src/lib/queries.ts`](../../src/lib/queries.ts): Server Action `fetchStopsBySlugsAction` calling `getStopsBySlugs` (up to 10 slugs, applying the `PUBLISHED` / `SHOW_DRAFTS` rule).
- [`src/components/PlanClient.tsx`](../../src/components/PlanClient.tsx), [`src/app/plan/page.tsx`](../../src/app/plan/page.tsx), [`src/components/PlanMap.tsx`](../../src/components/PlanMap.tsx), [`src/components/PlanMapLoader.tsx`](../../src/components/PlanMapLoader.tsx): The interactive `/plan` UI with keyboard-accessible Move up / Move down / Remove controls, `aria-live` announcements, `"No longer available"` handling, starting-point selector, route totals, suggested shorter order, shared link (`?stops=...`) preview + replace confirmation, copy-as-text, and print stylesheet.

## 4. Example Data Flow (Click to Database and Back)
1. A visitor clicks **Add to plan** on `"TEST – Jugol Gate Sample"` on `/attractions`.
2. `AddToPlanButton` calls `PlanProvider.addStop("test-jugol-gate-sample")`, which validates via `src/lib/plan.ts`, saves `{ version: 1, stops: [{ slug: "test-jugol-gate-sample", minutes: 20 }] }` into `localStorage["harar-plan-v1"]`, and updates the `"My plan"` badge in the header.
3. When the visitor opens `/plan`, `PlanClient` reads the slugs from `PlanProvider` and calls the Server Action `fetchStopsBySlugsAction(["test-jugol-gate-sample", ...])`.
4. `getStopsBySlugs` queries PostgreSQL via Prisma (`status = PUBLISHED`, or `DRAFT` too when `SHOW_DRAFTS=true` in development) and returns only fresh `slug`, `nameEn`, `categoryName`, `latitude`, and `longitude`.
5. If a place was deleted or unpublished, it is absent from the response, so `PlanClient` marks it `"No longer available"` and excludes it from route calculations.
6. When the visitor clicks **Calculate walking route**, `PlanClient` sends `POST /api/plan/route` with the ordered coordinates; the server validates the Harar bounding box, checks the per-IP rate limit, calls `getWalkingRoute` for each leg (falling back to straight-line if `ORS_API_KEY` is missing or times out), and returns the legs and totals.

## 5. How You Can Test It Yourself
1. Open `/attractions` or `/map`, click **Add to plan** on 2–3 attractions, and watch the `"My plan"` badge update in the header.
2. Refresh the page (`F5`) and verify the badge count and stops persist.
3. Open `/plan`, reorder stops using **Move up** / **Move down** (or Tab + Enter), change minutes, and click **Calculate walking route**.
4. Click **Suggest a shorter order**, then **Apply** or **Cancel**.
5. Click **Copy link**, open that `/plan?stops=...` URL in a tab, and test **Save to my plan** confirmation.
6. Click **Print** to inspect the clean print layout without header/footer/map controls.

## 6. Security, Privacy, and Limitations
- **Privacy:** Only `{ slug, minutes }` is stored in `localStorage`. No visitor location, IP, or plan is stored in PostgreSQL, cookies, or logs.
- **Validation & Rate Limiting:** `POST /api/plan/route` restricts points to `2–10` coordinates inside `EXTENDED_HARAR_BOUNDS` and applies an in-memory per-IP rate limiter (which resets on server restart).
- **Limitations:** `suggestOrder` uses straight-line Haversine distance (not real alley topology), and without `ORS_API_KEY`, routes show straight-line estimates.

## 7. Eight Likely Examiner Questions & Short Answers
1. **Why store the visit plan in `localStorage` instead of PostgreSQL?**  
   Because the portal has no visitor accounts; storing `{ slug, minutes }` in `localStorage` preserves privacy, avoids unnecessary database writes, and prevents orphaned user data.
2. **Why store slugs instead of coordinates and names in `localStorage`?**  
   So that if an admin edits coordinates, renames a site, or unpublishes/deletes a site, `/plan` always fetches the latest truth from PostgreSQL and marks missing places `"No longer available"`.
3. **What happens if a user opens `/plan` in private mode where `localStorage` is blocked?**  
   Every `localStorage` call is wrapped in `try/catch`, and `PlanProvider` keeps an in-memory copy so the planner continues working during the session without crashing.
4. **How do you prevent hydration mismatches between server and client when reading `localStorage`?**  
   `PlanProvider` uses `useSyncExternalStore` with a fixed empty snapshot on the server and reads `localStorage` only on the client.
5. **Why cap plans at 10 stops?**  
   A plan of 10 stops requires at most 9 leg requests to OpenRouteService, protecting free-tier API quotas and keeping total route calculation within the 15-second limit.
6. **How does `suggestOrder` work and why is it labelled a straight-line suggestion?**  
   It uses a deterministic nearest-neighbour heuristic on Haversine straight-line distances, which does not account for Harar Jugol's narrow walled-city alleys or dead-ends.
7. **How is `POST /api/plan/route` protected from abuse?**  
   It validates 2–10 coordinates inside `EXTENDED_HARAR_BOUNDS` using Zod, applies an in-memory per-IP rate limiter, enforces a 15-second overall budget, and never logs coordinates.
8. **How did you ensure reordering stops is accessible without drag-and-drop?**  
   Every stop provides real **Move up**, **Move down**, and **Remove** buttons with descriptive `aria-label` attributes plus an `aria-live="polite"` region announcing position changes.

## 8. Small Glossary
- **`localStorage`:** Browser-only key-value storage scoped to the website origin.
- **Hydration mismatch:** When React's initial client HTML differs from the server-rendered HTML.
- **Nearest-neighbour heuristic:** A greedy algorithm that picks the closest unvisited stop next.
- **`aria-live="polite"`:** An accessibility attribute telling screen readers to announce dynamic updates when idle.
- **Polyline:** A connected sequence of `[latitude, longitude]` points drawn as a path on a Leaflet map.
