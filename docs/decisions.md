# Architecture & Technical Decisions Log

This document records the key technical choices made during development of the **Web-Based Tourist Guide and Navigation Portal for Harar Jugol**.

## Step 2 — Project Setup & Base Tooling
- **Next.js App Router + TypeScript + Tailwind CSS (`src/` directory, `@/*` alias):** Provides server-rendered public pages, Route Handlers, Server Actions, and strong type safety.
- **Prisma 7 (`prisma7.config.ts` + `@prisma/adapter-pg`):** Uses Prisma 7's driver-adapter architecture (`PrismaPg`) and separate config file for `DATABASE_URL` instead of embedding the URL in `schema.prisma`.

## Step 3 — Database Schema, Seed & Distance Utilities
- **Enums `CategoryType` (`ATTRACTION` | `FACILITY`) & `Status` (`DRAFT` | `PUBLISHED`):** Keeps unverified field entries hidden from public visitors until explicitly published.
- **Haversine Formula (`EARTH_RADIUS_METERS = 6371000`) & `walkingMinutesEstimate(4.5 km/h)`:** Provides deterministic offline distance and walking-time estimates whenever external routing is unavailable.

## Step 4 — Public Pages & Map
- **`SHOW_DRAFTS` Server-Only Flag:** Ignored completely when `NODE_ENV === "production"`, allowing safe preview of draft test records only in development.
- **Client-side `dynamic(..., { ssr: false })` Leaflet Wrapper + `L.divIcon`:** Prevents SSR `window is not defined` errors and avoids Next.js Leaflet default marker PNG path issues while preserving `"© OpenStreetMap contributors"` attribution.

## Step 5 — Administrator Area
- **Auth.js v5 (`next-auth@beta`) with Credentials + JWT (`15m` maxAge / `3m` updateAge):** Keeps admin sessions short-lived with sliding activity refresh, verified via `bcryptjs` against the `Admin` table.
- **Defense-in-Depth Protection (`src/proxy.ts` + `requireAdmin()`):** Next.js 16 `proxy.ts` redirects unauthenticated `/admin/*` requests, and every protected page and Server Action re-verifies the session against the database.
- **Local Disk Storage Interface (`src/lib/storage.ts`):** Validates JPEG/PNG/WebP magic bytes (max 2 MB, max 6 images per attraction) and abstracts file operations behind `StorageDriver` so cloud storage can replace `public/uploads` before deployment.
- **Security Headers (`next.config.ts`):** Adds `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: strict-origin-when-cross-origin`.

## Step 6 — Location, Nearby & Walking Routes
- **In-Memory React `LocationProvider`:** Requests GPS only on explicit button press (`enableHighAccuracy: true`, `timeout: 10s`), never stores coordinates in DB/cookies/`localStorage`, and supports manual map tap or place selection fallback.
- **Bounding-Box Prefilter + Haversine Sort (`src/lib/nearby.ts`):** Narrows database queries by lat/lng range before exact Haversine sorting and `50`-item capping.
- **OpenRouteService (`foot-walking` GeoJSON) with Straight-Line Fallback (`src/lib/routing.ts`):** Uses an 8-second `AbortController` timeout, 5-decimal coordinate cache, `suspicious` (>3x straight-line) flag, and seamless straight-line fallback when `ORS_API_KEY` is absent or unavailable.
- **`POST /api/route` Abuse Protection:** Validates points against `EXTENDED_HARAR_BOUNDS` and enforces an in-memory per-IP rate limiter.

## Step 7 — Visit Planner
- **Browser-Only `localStorage` Plan (`harar-plan-v1`, max 10 stops):** Stores only `{ version: 1, stops: [{ slug, minutes }] }`, validated with Zod inside `try/catch`, synced via `useSyncExternalStore` + `storage` events, and resolved against PostgreSQL via `getStopsBySlugs` so stale/unpublished places are safely flagged `"No longer available"`.
- **Sequential `POST /api/plan/route` with 15 s Budget:** Reuses `getWalkingRoute` (and its cache) per leg, falls back to straight-line if the 15-second budget expires, and applies per-IP rate limiting.
- **Deterministic Nearest-Neighbour Order Suggestion (`src/lib/order.ts`):** Computes a quick straight-line order suggestion without extra external API calls, clearly labelled as a straight-line suggestion.
- **Keyboard-Accessible Controls & Print Stylesheet:** Uses real **Move up / Move down / Remove** buttons with `aria-live` announcements alongside `@media print` rules hiding navigation, controls, and Leaflet map buttons.
