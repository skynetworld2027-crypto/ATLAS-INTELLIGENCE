import { createClient } from "npm:@supabase/supabase-js@2.95.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

function isPrivateIPv4(ip: string): boolean {
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = p;
  return a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}

function isPrivateIPv6(ip: string): boolean {
  const s = ip.toLowerCase();
  return s === "::1" || s === "::" || s.startsWith("fc") || s.startsWith("fd") ||
    /^fe[89ab]/.test(s) || s.startsWith("::ffff:127.") || s.startsWith("::ffff:10.");
}

async function resolve(host: string, type: "A" | "AAAA" | "MX" | "NS") {
  try {
    return await Deno.resolveDns(host, type);
  } catch {
    return [];
  }
}

async function lookupRdapDomain(host: string) {
  const timeoutFetch = async (url: string) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    try {
      return await fetch(url, {
        signal: controller.signal,
        headers: { "Accept": "application/rdap+json, application/json" },
      });
    } finally {
      clearTimeout(timer);
    }
  };
  try {
    const bootstrapResponse = await timeoutFetch("https://data.iana.org/rdap/dns.json");
    if (!bootstrapResponse.ok) return { available: false, reason: "IANA RDAP bootstrap unavailable" };
    const bootstrap = await bootstrapResponse.json();
    const services = Array.isArray(bootstrap.services) ? bootstrap.services : [];
    const candidates = services.flatMap((entry: any) => {
      if (!Array.isArray(entry) || entry.length !== 2 || !Array.isArray(entry[0]) || !Array.isArray(entry[1])) return [];
      return entry[0].filter((suffix: unknown) => typeof suffix === "string" &&
        (host === suffix.toLowerCase() || host.endsWith("." + suffix.toLowerCase())))
        .map((suffix: string) => ({ suffix, urls: entry[1] }));
    }).sort((a: any, b: any) => b.suffix.length - a.suffix.length);
    const base = candidates[0]?.urls.find((value: unknown) => typeof value === "string" && value.startsWith("https://"));
    if (!base) return { available: false, reason: "No RDAP registry endpoint found for this suffix" };
    const response = await timeoutFetch(`${String(base).replace(/\/+$/, "")}/domain/${encodeURIComponent(host)}`);
    if (response.status === 404) return { available: false, reason: "Domain record not found in RDAP" };
    if (!response.ok) return { available: false, reason: `RDAP registry returned HTTP ${response.status}` };
    const data = await response.json();
    const events = Array.isArray(data.events) ? data.events : [];
    const eventDate = (action: string) => events.find((item: any) => item.eventAction === action)?.eventDate ?? null;
    const registrarEntity = Array.isArray(data.entities)
      ? data.entities.find((entity: any) => Array.isArray(entity.roles) && entity.roles.includes("registrar"))
      : null;
    const vcard = registrarEntity?.vcardArray?.[1];
    const registrarName = Array.isArray(vcard)
      ? vcard.find((item: any) => Array.isArray(item) && item[0] === "fn")?.[3] ?? null
      : null;
    const nameservers = Array.isArray(data.nameservers)
      ? data.nameservers.map((item: any) => item.ldhName).filter((value: unknown) => typeof value === "string").slice(0, 20)
      : [];
    return {
      available: true,
      source: "IANA RDAP bootstrap and authoritative registry",
      domain: data.ldhName ?? host,
      registrar: typeof registrarName === "string" ? registrarName : null,
      created_at: eventDate("registration"),
      updated_at: eventDate("last changed"),
      expires_at: eventDate("expiration"),
      status: Array.isArray(data.status) ? data.status.slice(0, 20) : [],
      nameservers,
      registry_handle: typeof data.handle === "string" ? data.handle : null,
    };
  } catch (error) {
    return { available: false, reason: error instanceof Error ? error.message : "RDAP lookup failed" };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return reply({ error: "Authentication required" }, 401);

  try {
    const keysJson = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
    let publishableKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
    if (keysJson) {
      const keyMap = JSON.parse(keysJson);
      const envName = keyMap.default;
      if (envName) publishableKey = Deno.env.get(envName) ?? publishableKey;
    }
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    if (!supabaseUrl || !publishableKey) return reply({ error: "Backend configuration is incomplete" }, 500);

    const client = createClient(supabaseUrl, publishableKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const token = authorization.slice(7);
    const { data: authData, error: authError } = await client.auth.getUser(token);
    if (authError || !authData.user) return reply({ error: "Invalid or expired session" }, 401);

    const body = await req.json().catch(() => ({}));
    if (typeof body.url !== "string" || body.url.length > 2048) {
      return reply({ error: "Provide a URL or domain (maximum 2048 characters)" }, 400);
    }
    const raw = body.url.trim();

    const investigationId = typeof body.investigation_id === "string" ? body.investigation_id : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(investigationId)) {
      return reply({ error: "Select a valid investigation before running an analysis" }, 400);
    }
    const { data: investigation, error: investigationError } = await client
      .from("investigations").select("id").eq("id", investigationId).maybeSingle();
    if (investigationError) {
      console.error("investigation lookup failed", investigationError.message);
      return reply({ error: "Could not verify the selected investigation" }, 500);
    }
    if (!investigation) return reply({ error: "Investigation not found or access denied" }, 404);
    if (!raw || /[\u0000-\u001f\u007f]/.test(raw)) return reply({ error: "Invalid input" }, 400);

    let parsed: URL;
    try {
      parsed = new URL(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(raw) ? raw : `https://${raw}`);
    } catch {
      return reply({ error: "The submitted address is not a valid URL or domain" }, 400);
    }
    if (!["http:", "https:"].includes(parsed.protocol)) return reply({ error: "Only HTTP and HTTPS addresses are supported" }, 400);
    if (parsed.username || parsed.password) return reply({ error: "URLs containing embedded credentials are not accepted" }, 400);
    if (parsed.port && !["80", "443"].includes(parsed.port)) return reply({ error: "Non-standard ports are not accepted in this passive analysis" }, 400);

    const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
    if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") ||
      host.endsWith(".internal") || !host.includes(".")) {
      return reply({ error: "Local, internal, and single-label hosts are not accepted" }, 400);
    }
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith("[") || host.includes(":")) {
      return reply({ error: "IP-literal targets are not supported; submit a public domain name" }, 400);
    }
    if (!/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)) {
      return reply({ error: "The hostname format is invalid" }, 400);
    }

    const [a, aaaa, mx, ns] = await Promise.all([
      resolve(host, "A"), resolve(host, "AAAA"), resolve(host, "MX"), resolve(host, "NS"),
    ]);
    const addresses = [...a, ...aaaa].map(String);
    const privateResolution = addresses.some((ip) =>
      ip.includes(":") ? isPrivateIPv6(ip) : isPrivateIPv4(ip)
    );
    const rdap = await lookupRdapDomain(host);

    const signals: Array<{ code: string; severity: "info" | "low" | "medium" | "high"; detail: string }> = [];
    let score = 0;
    if (host.startsWith("xn--") || host.includes(".xn--")) {
      score += 20; signals.push({ code: "PUNYCODE", severity: "medium", detail: "Internationalized/punycode hostname; inspect for look-alike characters." });
    }
    if (/\b(login|signin|verify|secure|wallet|account|update|support|password)\b/.test(host)) {
      score += 12; signals.push({ code: "SENSITIVE_TERMS", severity: "low", detail: "Hostname contains terms commonly used in credential-themed lures; context is required." });
    }
    if (["zip", "mov", "top", "click", "work", "gq", "tk"].includes(host.split(".").pop() ?? "")) {
      score += 8; signals.push({ code: "TLD_CONTEXT", severity: "low", detail: "Top-level domain merits contextual review; this alone is not evidence of abuse." });
    }
    if (["bit.ly", "tinyurl.com", "t.co", "is.gd", "cutt.ly", "rb.gy"].includes(host)) {
      score += 10; signals.push({ code: "URL_SHORTENER", severity: "low", detail: "Known URL-shortening host; final destination has not been followed." });
    }
    if (!addresses.length) {
      score += 18; signals.push({ code: "NO_ADDRESS_RECORD", severity: "medium", detail: "No A/AAAA answer was returned by DNS at analysis time." });
    }
    if (!mx.length) signals.push({ code: "NO_MX", severity: "info", detail: "No MX record was found; this is not inherently suspicious." });
    if (!ns.length) signals.push({ code: "NO_NS", severity: "info", detail: "No NS record was returned by the resolver." });
    if (privateResolution) {
      score += 35; signals.push({ code: "PRIVATE_DNS_ANSWER", severity: "high", detail: "DNS returned a non-public address. No connection was made to the target." });
    }

    const riskLevel = score >= 40 ? "high" : score >= 20 ? "medium" : score > 0 ? "low" : "unknown";
    const result = {
      engine: "ATLAS Passive Domain Triage",
      engine_version: "0.1.0",
      analyzed_at: new Date().toISOString(),
      submitted_url: raw,
      normalized_host: host,
      scheme: parsed.protocol.replace(":", ""),
      risk_level: riskLevel,
      heuristic_score: Math.min(score, 100),
      signals,
      dns: { A: a, AAAA: aaaa, MX: mx, NS: ns },
      rdap,
      limitations: [
        "Passive DNS and hostname heuristics only; no HTTP request was sent to the submitted host.",
        "RDAP registration data is best-effort and may be redacted or unavailable; no commercial threat-intelligence or Safe Browsing feed is connected yet.",
        "A low or unknown result does not certify that a site is safe.",
        "DNS answers and geolocation may change and can be incomplete.",
      ],
    };

    const indicatorType = parsed.pathname !== "/" || parsed.search ? "url" : "domain";
    const indicatorValue = indicatorType === "url" ? raw : host;
    const { data: indicator, error: indicatorError } = await client.from("indicators").insert({
      investigation_id: investigationId,
      owner_id: authData.user.id,
      indicator_type: indicatorType,
      indicator_value: indicatorValue,
      risk_level: riskLevel,
      source_url: raw,
      notes: "Created automatically by ATLAS Passive Domain Triage.",
      metadata: { engine: result.engine, engine_version: result.engine_version },
    }).select("id").single();
    if (indicatorError) {
      console.error("indicator insert failed", indicatorError.message);
      return reply({ error: "Analysis completed but the investigation indicator could not be saved." }, 500);
    }

    const { data: saved, error: saveError } = await client.from("analysis_runs").insert({
      owner_id: authData.user.id,
      indicator_id: indicator.id,
      input_value: raw,
      analysis_type: "passive_domain_triage",
      status: "completed",
      result,
      completed_at: new Date().toISOString(),
    }).select("id,created_at").single();
    if (saveError) {
      console.error("analysis_runs insert failed", saveError.message);
      return reply({ error: "The indicator was saved, but the analysis history could not be completed." }, 500);
    }

    const { data: resultRecord, error: resultError } = await client.from("analysis_results").insert({
      investigation_id: investigationId,
      result_type: "passive_domain_triage",
      risk_level: riskLevel,
      source_url: raw,
      evidence: { analysis_run_id: saved.id, indicator_id: indicator.id, ...result },
    }).select("id").single();
    if (resultError) {
      console.error("analysis_results insert failed", resultError.message);
    }

    const { error: auditError } = await client.from("audit_logs").insert({
      owner_id: authData.user.id,
      action: "domain_analysis_completed",
      resource_type: "analysis_run",
      resource_id: saved.id,
      metadata: { host, risk_level: riskLevel, indicator_id: indicator.id },
    });
    if (auditError) console.warn("Audit event could not be saved", auditError.message);

    return reply({
      ok: true,
      analysis_id: saved.id,
      analysis_result_id: resultRecord?.id ?? null,
      indicator_id: indicator.id,
      created_at: saved.created_at,
      result,
      record_warning: resultError ? "Analysis run was saved; the consolidated result record could not be created." : null,
    });

  } catch (error) {
    console.error("analyze-url error", error);
    return reply({ error: "Unexpected analysis error" }, 500);
  }
});
