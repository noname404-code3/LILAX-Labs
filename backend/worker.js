const DEFAULT_ALLOWED_ORIGIN = "https://noname404-code3.github.io";
const DEFAULT_ALLOWED_DOWNLOAD_HOSTS = ["apple.com", "cdn-apple.com", "microsoft.com"];
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

function json(data, status = 200, origin = "", cacheControl = "no-store") {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": cacheControl,
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "GET, HEAD, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Range, If-Range",
    "Access-Control-Expose-Headers": "Content-Length, Content-Disposition, Content-Range, Accept-Ranges, ETag, Last-Modified"
  };
  if (origin) headers["Access-Control-Allow-Origin"] = origin;
  return new Response(JSON.stringify(data), { status, headers });
}

function allowedOrigin(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = (env.ALLOWED_ORIGIN || DEFAULT_ALLOWED_ORIGIN).replace(/\/$/, "");
  return origin === allowed ? origin : "";
}

function allowedDownloadHosts(env) {
  const configured = String(env.ALLOWED_DOWNLOAD_HOSTS || "").trim();
  const source = configured ? configured.split(",") : DEFAULT_ALLOWED_DOWNLOAD_HOSTS;
  return source.map((host) => host.trim().toLowerCase().replace(/^\*\./, "").replace(/\.$/, ""))
    .filter((host) => host && /^[a-z0-9.-]+$/.test(host));
}

function validateDownloadUrl(raw, env) {
  let parsed;
  try { parsed = new URL(raw); }
  catch { throw new Error("The download URL is not valid."); }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
    throw new Error("Only public HTTPS download URLs without embedded credentials are allowed.");
  }
  if (parsed.port && parsed.port !== "443") throw new Error("Non-standard HTTPS ports are not allowed.");
  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || hostname === "localhost" || hostname.endsWith(".local") || hostname.endsWith(".internal") || /^[0-9.]+$/.test(hostname) || hostname.includes(":")) {
    throw new Error("Private, local, and IP-address hosts are not allowed.");
  }
  const hosts = allowedDownloadHosts(env);
  const allowed = hosts.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));
  if (!allowed) {
    throw new Error(`This file host is not on LILAX's download allow-list (${hostname}). Add its trusted domain to ALLOWED_DOWNLOAD_HOSTS in Cloudflare Worker settings.`);
  }
  parsed.hash = "";
  return parsed;
}

function corsFileHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Range, If-Range",
    "Access-Control-Expose-Headers": "Content-Length, Content-Disposition, Content-Range, Accept-Ranges, ETag, Last-Modified",
    "Access-Control-Max-Age": "86400",
    "Cache-Control": "no-store",
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff"
  };
}

async function proxyDownload(request, env, origin) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return json({ error: "Only GET and HEAD downloads are supported." }, 405, origin);
  }
  const requestUrl = new URL(request.url);
  const rawTarget = requestUrl.searchParams.get("url") || "";
  if (!rawTarget) return json({ error: "Add a direct file URL in the url query parameter." }, 400, origin);

  let target;
  try { target = validateDownloadUrl(rawTarget, env); }
  catch (error) { return json({ error: error.message }, 400, origin); }

  if (env.DOWNLOAD_LIMITER) {
    const key = request.headers.get("CF-Connecting-IP") || "unknown-client";
    const { success } = await env.DOWNLOAD_LIMITER.limit({ key });
    if (!success) return json({ error: "Download relay rate limit reached. Wait a minute and try again." }, 429, origin);
  }

  let upstream = null;
  let current = target;
  for (let hop = 0; hop <= 5; hop += 1) {
    const headers = new Headers({ "Accept": "*/*", "Accept-Encoding": "identity" });
    const range = request.headers.get("Range");
    const ifRange = request.headers.get("If-Range");
    if (range) headers.set("Range", range);
    if (ifRange) headers.set("If-Range", ifRange);

    try {
      upstream = await fetch(current.href, {
        method: request.method,
        headers,
        redirect: "manual"
      });
    } catch {
      return json({ error: "The LILAX relay could not connect to this file host. The source may be unavailable or block server-side downloads." }, 502, origin);
    }

    if (!REDIRECT_STATUSES.has(upstream.status)) break;
    const location = upstream.headers.get("Location");
    if (!location) return json({ error: "The file host returned a redirect without a destination." }, 502, origin);
    if (hop === 5) return json({ error: "The file host redirected too many times." }, 502, origin);
    try { current = validateDownloadUrl(new URL(location, current).href, env); }
    catch (error) { return json({ error: `Blocked redirect: ${error.message}` }, 403, origin); }
  }

  if (!upstream) return json({ error: "The upstream file host did not return a response." }, 502, origin);
  const headers = new Headers(corsFileHeaders(origin));
  for (const name of ["content-type", "content-length", "content-disposition", "content-range", "accept-ranges", "etag", "last-modified"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("X-LILAX-Download-Relay", "active");
  return new Response(request.method === "HEAD" ? null : upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const requestOrigin = request.headers.get("Origin") || "";
    const origin = allowedOrigin(request, env);

    if (request.method === "GET" && url.pathname === "/health" && !requestOrigin) {
      return json({ ok: true, service: "LILAX Labs services", downloadRelay: true });
    }
    if (!origin) return json({ error: "Origin is not allowed." }, 403, "");

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET, HEAD, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Range, If-Range",
        "Access-Control-Max-Age": "86400",
        "Vary": "Origin"
      }});
    }
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "LILAX Labs services", downloadRelay: true }, 200, origin);
    }
    if (url.pathname === "/download") return proxyDownload(request, env, origin);
    if (request.method !== "POST" || url.pathname !== "/lookup") {
      return json({ error: "Not found." }, 404, origin);
    }
    if (!env.TWILIO_API_KEY || !env.TWILIO_API_SECRET) {
      return json({ error: "Lookup provider credentials are not configured on the server." }, 503, origin);
    }

    let payload;
    try { payload = await request.json(); }
    catch { return json({ error: "Send a valid JSON request." }, 400, origin); }
    const phoneNumber = String(payload?.phoneNumber || "").trim();
    if (!/^\+[1-9]\d{6,14}$/.test(phoneNumber)) {
      return json({ error: "Phone number must be normalized to international E.164 format." }, 400, origin);
    }
    if (env.LOOKUP_LIMITER) {
      const key = request.headers.get("CF-Connecting-IP") || "unknown-client";
      const { success } = await env.LOOKUP_LIMITER.limit({ key });
      if (!success) return json({ error: "Too many lookups. Please try again later." }, 429, origin);
    }
    try {
      const basicAuth = btoa(`${env.TWILIO_API_KEY}:${env.TWILIO_API_SECRET}`);
      const endpoint = `https://lookups.twilio.com/v2/PhoneNumbers/${encodeURIComponent(phoneNumber)}`;
      const lookup = await fetch(endpoint, {
        method: "GET",
        headers: { Authorization: `Basic ${basicAuth}`, Accept: "application/json" },
        signal: AbortSignal.timeout(12000)
      });
      const data = await lookup.json().catch(() => ({}));
      if (!lookup.ok) {
        const message = lookup.status === 404
          ? "The provider could not validate this phone number. Check the country code and digits."
          : "The external lookup provider returned an error. Check backend credentials and provider account status.";
        return json({ error: message, providerStatus: lookup.status }, lookup.status === 404 ? 422 : 502, origin);
      }
      return json({
        provider: "Twilio Lookup v2 Basic",
        valid: data.valid === true,
        phoneNumber: data.phone_number || phoneNumber,
        countryCode: data.country_code || null,
        callingCountryCode: data.calling_country_code || null,
        nationalFormat: data.national_format || null,
        validationErrors: Array.isArray(data.validation_errors) ? data.validation_errors : null
      }, 200, origin);
    } catch {
      return json({ error: "Could not reach the external lookup provider. Try again later." }, 502, origin);
    }
  }
};
