import { createClient } from "npm:@supabase/supabase-js@2.95.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: cors });
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function parseDate(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{8}T\d{6}Z$/.test(value)) return null;
  const iso = value.replace(
    /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/,
    "$1-$2-$3T$4:$5:$6Z",
  );
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ ok: false, error: "Method not allowed" }, 405);
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return reply({ ok: false, error: "Authentication required" }, 401);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const publishableKey = Deno.env.get("SUPABASE_ANON_KEY") ??
      Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
    if (!supabaseUrl || !publishableKey) return reply({ ok: false, error: "Backend configuration is missing" }, 500);

    const client = createClient(supabaseUrl, publishableKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const token = authorization.slice(7);
    const { data: auth, error: authError } = await client.auth.getUser(token);
    if (authError || !auth.user) return reply({ ok: false, error: "Invalid or expired session" }, 401);

    const body = await req.json().catch(() => ({}));
    const query = typeof body.query === "string" ? body.query.trim() : "";
    const investigationId = typeof body.investigation_id === "string" ? body.investigation_id : "";
    if (!query || query.length > 160 || /[\u0000-\u001f\u007f]/.test(query)) {
      return reply({ ok: false, error: "Enter a search phrase between 1 and 160 characters" }, 400);
    }
    if (!uuid.test(investigationId)) return reply({ ok: false, error: "Select a valid investigation" }, 400);

    const { data: investigation, error: caseError } = await client
      .from("investigations").select("id").eq("id", investigationId).maybeSingle();
    if (caseError) throw caseError;
    if (!investigation) return reply({ ok: false, error: "Investigation not found or access denied" }, 404);

    const endpoint = new URL("https://api.gdeltproject.org/api/v2/doc/doc");
    endpoint.search = new URLSearchParams({
      query,
      mode: "ArtList",
      format: "json",
      maxrecords: "20",
      sort: "HybridRel",
    }).toString();

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    let upstream: Response;
    try {
      upstream = await fetch(endpoint, {
        signal: controller.signal,
        headers: { "Accept": "application/json", "User-Agent": "ATLAS-INTELLIGENCE/0.2 public-source-search" },
      });
    } finally {
      clearTimeout(timeout);
    }
    if (!upstream.ok) {
      console.error("GDELT returned status", upstream.status);
      return reply({ ok: false, error: "The public news index is temporarily unavailable", upstream_status: upstream.status }, 502);
    }
    const payload = await upstream.json().catch(() => null);
    if (!payload || !Array.isArray(payload.articles)) {
      return reply({ ok: false, error: "The public news index returned an unreadable response" }, 502);
    }

    const normalized = payload.articles
      .filter((a: any) => typeof a.url === "string" && typeof a.title === "string")
      .map((a: any) => {
        let parsed: URL;
        try { parsed = new URL(a.url); } catch { return null; }
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
        return {
          title: String(a.title).slice(0, 500),
          url: parsed.toString(),
          domain: String(a.domain ?? parsed.hostname).slice(0, 255),
          excerpt: typeof a.seendate === "string" ? `Indexed by GDELT · ${a.seendate}` : "Indexed by GDELT",
          published_at: parseDate(a.seendate),
          language: typeof a.language === "string" ? a.language.slice(0, 20) : null,
          source_country: typeof a.sourcecountry === "string" ? a.sourcecountry.slice(0, 80) : null,
        };
      }).filter(Boolean) as Array<{
        title: string; url: string; domain: string; excerpt: string;
        published_at: string | null; language: string | null; source_country: string | null;
      }>;

    const { data: existing, error: existingError } = await client
      .from("source_records").select("source_url").eq("investigation_id", investigationId).limit(1000);
    if (existingError) throw existingError;
    const seen = new Set((existing ?? []).map((row: any) => row.source_url));
    const newRows = normalized.filter((article) => !seen.has(article.url)).map((article) => ({
      owner_id: auth.user.id,
      investigation_id: investigationId,
      source_name: article.domain,
      source_url: article.url,
      source_type: "news",
      title: article.title,
      excerpt: article.excerpt,
      published_at: article.published_at,
      metadata: {
        provider: "GDELT DOC 2.0",
        query,
        language: article.language,
        source_country: article.source_country,
      },
    }));

    let savedCount = 0;
    if (newRows.length) {
      const { data: saved, error: saveError } = await client
        .from("source_records").insert(newRows).select("id");
      if (saveError) throw saveError;
      savedCount = saved?.length ?? 0;
    }

    const { error: auditError } = await client.from("audit_logs").insert({
      owner_id: auth.user.id,
      action: "public_source_search",
      resource_type: "investigation",
      resource_id: investigationId,
      metadata: { provider: "GDELT DOC 2.0", query, results: normalized.length, saved: savedCount },
    });
    if (auditError) console.warn("Audit event could not be saved", auditError.message);

    return reply({
      ok: true,
      provider: "GDELT DOC 2.0",
      query,
      investigation_id: investigationId,
      total: normalized.length,
      saved: savedCount,
      duplicates_skipped: normalized.length - savedCount,
      articles: normalized,
      limitations: [
        "Results come from GDELT's public news index and may omit sources not indexed there.",
        "Publication time is shown only when supplied by the provider; indexed time is not necessarily publication time.",
        "Search results are leads for verification, not confirmation that an allegation is true.",
      ],
    });
  } catch (error) {
    console.error("public-source-search error", error);
    return reply({ ok: false, error: error instanceof Error ? error.message : "Public source search failed" }, 500);
  }
});
