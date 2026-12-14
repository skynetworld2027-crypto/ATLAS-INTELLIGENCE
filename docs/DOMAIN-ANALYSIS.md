# ATLAS Passive Domain Triage

## Endpoint
Authenticated Supabase Edge Function: `POST /functions/v1/analyze-url`. JWT verification is enabled.

## Processing
- Validates and normalizes HTTP(S) URLs and public domain names.
- Rejects credentials, local/internal/single-label hosts, IP-literal targets, and non-standard ports.
- Performs DNS-only A, AAAA, MX, and NS lookups.
- Applies explainable heuristic signals for punycode, credential-themed host labels, selected TLD context, known URL shorteners, missing address records, and non-public DNS answers.
- Saves results in `public.analysis_runs` using the authenticated user's identity and existing RLS.

## Safety boundaries
- No HTTP request is sent to the submitted target.
- No redirects are followed and URL shorteners are not expanded.
- No port scans, service probes, screenshots, crawling, or code execution.
- No people, cameras, or devices are tracked.
- No commercial threat-intelligence or Safe Browsing feed is configured.

## Interpretation
The score is a prioritization heuristic, not a probability, legal conclusion, or proof of malicious activity. DNS failures can be temporary. A low or unknown result does not establish that a site is safe.

## Before public launch
Add a licensed reputation provider using server-side secrets, rate limiting, abuse monitoring, provider attribution, and independent security testing.
