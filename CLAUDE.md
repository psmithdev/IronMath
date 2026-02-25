# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

IronMath is a progressive overload fitness PWA (Progressive Web App) built with vanilla HTML/CSS/JS and Firebase. It provides 1RM calculators, weight progression recommendations, and authenticated workout logging. No build tools or bundlers — pure static files served directly.

## Running Locally

```bash
python3 -m http.server 8090    # Serve from project root, open http://localhost:8090
```

No `npm install` or build step needed. All dependencies are loaded via CDN (Firebase SDK, Google Fonts).

## Firebase Setup

The app requires a configured Firebase project for auth and workout logging features. The calculators work without Firebase.

1. Create a project at console.firebase.google.com
2. Enable Google Authentication provider
3. Create a Firestore database
4. Replace placeholder values in `firebase-config.js` with your project config

## Architecture

**Single-page app with 3 views** managed by CSS class toggling (`.view.active`), no router library. Bottom nav switches between Calculate, Log, and History views.

**Module load order matters** — scripts are loaded via `<script>` tags in index.html in dependency order:
1. Firebase SDK (CDN) → `firebase-config.js` (init)
2. `calculator.js` (pure functions, no deps)
3. `auth.js` (depends on Firebase)
4. `db.js` (depends on auth.js, Firebase)
5. `logger.js` (depends on db.js, app.js globals)
6. `app.js` (orchestrates everything, boots on DOMContentLoaded)

All modules are global objects (`Calculator`, `Auth`, `DB`, `Logger`, `App`) — no ES modules.

**Auth gating:** Log and History views show an auth gate when not signed in. The Calculate view always works (offline-capable).

**Unit system:** Global `App.unit` ('lbs' or 'kg') drives all weight display. Toggling converts existing input values and clears stale results. Progression increments adjust per unit (5/10 lbs vs 2.5/5 kg).

## Firestore Data Model

```
users/{uid}/
  exercises/{id}     → { name: string, category: "upper"|"lower" }
  workouts/{id}      → { date: Timestamp, createdAt: Timestamp,
                         exercises: [{ exerciseId, name, sets: [{ weight, reps }] }] }
```

All data is user-scoped. Only create and read operations are implemented (no update/delete for workouts).

## Design System (Chalk & Iron)

Uses CSS custom properties defined in `:root`. Key design tokens:
- **Fonts:** `--font-display` (Archivo Black), `--font-hand` (Caveat), `--font-mono` (DM Mono)
- **Colors:** `--chalk` (#e8e0d0) for text, `--amber` (#e8a84c) for accents, `--rust` (#c45a3c) for danger
- **Borders:** Dashed throughout, double lines on header/nav
- **Texture:** Chalkboard grain via `body::before` and `body::after` pseudo-elements

## PWA / Service Worker

`sw.js` uses hybrid caching: cache-first for local assets, network-first for Firebase/external APIs. Cache version is `ironmath-v1` — increment when deploying asset changes. Registered in `App.init()`.
