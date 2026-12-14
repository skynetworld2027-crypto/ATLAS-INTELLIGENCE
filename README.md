# ATLAS INTELLIGENCE

A multilingual OSINT workspace for lawful public-source research, investigation case management, and defensive domain/URL risk triage.

## Stack
- React + TypeScript + Vite
- Supabase Auth and PostgreSQL
- Row Level Security (RLS) for user-owned records
- Arabic, French, and English interface

## Getting started
1. Install Node.js 20+.
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env.local`.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (a Supabase publishable key is also accepted as the value).
5. Start locally: `npm run dev`\n\nThe checked-in `.env.example` contains the project URL and publishable browser key. These are designed for client use; never replace them with a secret or service-role key.

## Domain analysis engine
An authenticated Edge Function is deployed at `https://ufacxnkyhrqqsjmdxkhf.supabase.co/functions/v1/analyze-url`. It performs passive DNS and explainable hostname heuristics only; see `docs/DOMAIN-ANALYSIS.md` for scope and limitations. JWT verification is enabled.

## Supabase
The initial database schema is in `supabase/migrations/202612140001_atlas_intelligence_initial_schema.sql`.
The migration creates profiles, investigations, indicators, analysis runs, and source records with RLS policies restricting records to their owners.

## Important security boundaries
- Never put a Supabase secret/service-role key in browser environment variables.
- Domain risk results are triage indicators, not proof of wrongdoing.
- Only analyze public information and systems you are authorized to assess.
- Do not use this platform for tracking private individuals, identifying camera locations, or bypassing access controls.
- Geolocation and provider data must be treated as approximate and shown only when obtained from a legitimate public/authorized source.

## Current scope
This repository contains the initial frontend foundation and database schema. Live domain reputation, DNS/WHOIS enrichment, map providers, billing, phone-based authentication, and production deployment require separately configured providers and credentials. The interface must not present demo results as verified intelligence.
