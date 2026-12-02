const DEFAULT_ALLOWED_ORIGIN = "https://noname404-code3.github.io";

function json(data, status, origin) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
    "Access-Control-Allow-Headers": "Content-Type"
  };
  if (origin) headers["Access-Control-Allow-Origin"] = origin;
  return new Response(JSON.stringify(data), { status, headers });
}

function allowedOrigin(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = (env.ALLOWED_ORIGIN || DEFAULT_ALLOWED_ORIGIN).replace(/\/$/, "");
  return origin === allowed ? origin : "";
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const requestOrigin = request.headers.get("Origin") || "";
    const origin = allowedOrigin(request, env);

    // Public, non-sensitive health check can be opened directly in a browser.
    if (request.method === "GET" && url.pathname === "/health" && !requestOrigin) {
      return json({ ok: true, service: "LILAX Unknown Finder network validation" }, 200, "");
    }
    if (!origin) return json({ error: "Origin is not allowed." }, 403, "");
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin"
    }});

    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "LILAX Unknown Finder network validation" }, 200, origin);
    }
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

    // Optional Cloudflare Rate Limiting binding. Create LOOKUP_LIMITER in the dashboard.
    if (env.LOOKUP_LIMITER) {
      const key = request.headers.get("CF-Connecting-IP") || "unknown-client";
      const { success } = await env.LOOKUP_LIMITER.limit({ key });
      if (!success) return json({ error: "Too many lookups. Please try again later." }, 429, origin);
    }

    try {
      const basicAuth = btoa(`${env.TWILIO_API_KEY}:${env.TWILIO_API_SECRET}`);
      const twilioUrl = `https://lookups.twilio.com/v2/PhoneNumbers/${encodeURIComponent(phoneNumber)}`;
      const lookup = await fetch(twilioUrl, {
        method: "GET",
        headers: { Authorization: `Basic ${basicAuth}`, Accept: "application/json" }
      });
      const data = await lookup.json().catch(() => ({}));
      if (!lookup.ok) {
        const message = lookup.status === 404
          ? "The provider could not validate this phone number. Check the country code and digits."
          : "The external lookup provider returned an error. Check backend credentials and provider account status.";
        return json({ error: message, providerStatus: lookup.status }, lookup.status === 404 ? 422 : 502, origin);
      }

      // Return only basic formatting/validation data; never return account data or API secrets.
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
