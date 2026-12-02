const DEFAULT_ALLOWED_ORIGIN = "https://noname404-code3.github.io";
const XIAOMI_API_BASE = "https://sgp-api.buy.mi.com";

function json(data, status = 200, origin = "", cacheControl = "no-store") {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": cacheControl,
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

function isTrustedXiaomiFile(raw) {
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase();
    const trusted = host === "mi.com" || host.endsWith(".mi.com") ||
      host === "miui.com" || host.endsWith(".miui.com") ||
      host === "xiaomi.com" || host.endsWith(".xiaomi.com");
    return url.protocol === "https:" && trusted ? url.href : "";
  } catch {
    return "";
  }
}

function normalizeMiApiPayload(payload) {
  // Xiaomi's community API is returned in the standard {code,msg,data} envelope.
  if (payload && payload.code === 0 && payload.msg === "success" && payload.data !== undefined) {
    return payload.data;
  }
  return payload?.data !== undefined ? payload.data : payload;
}

async function fetchXiaomiJson(path) {
  const url = `${XIAOMI_API_BASE}${path}`;
  const response = await fetch(url, {
    method: "GET",
    headers: {
      "Accept": "application/json, text/plain, */*",
      "Accept-Language": "en-US,en;q=0.9",
      "Origin": "https://new.c.mi.com",
      "Referer": "https://new.c.mi.com/"
    },
    cf: { cacheTtl: 900, cacheEverything: true }
  });
  if (!response.ok) throw new Error(`Xiaomi catalogue returned HTTP ${response.status}`);
  const raw = await response.text();
  let parsed;
  try { parsed = JSON.parse(raw); }
  catch { throw new Error("Xiaomi catalogue returned an unreadable response."); }
  return normalizeMiApiPayload(parsed);
}

function fileNameFromUrl(raw) {
  try {
    const url = new URL(raw);
    return decodeURIComponent(url.pathname.split("/").pop() || "firmware-package");
  } catch {
    return "firmware-package";
  }
}

function normalizeFastbootPackage(item) {
  const key = String(item?.key || "");
  const parts = key.split("_").filter(Boolean);
  const branch = parts.pop() || "";
  const rawRegion = parts.pop() || "";
  const codename = parts.join("_");
  const packageUrl = isTrustedXiaomiFile(item?.package_url || "");
  if (!packageUrl) return null;

  let device = String(item?.package_name || "").replace(/^★\s*/, "").trim();
  const latestMatch = device.match(/^(.*?)\s+(?:Latest|[A-Z0-9]+\s+Stable)\b/i);
  if (latestMatch) device = latestMatch[1].trim();

  return {
    id: item?.id ?? null,
    device: device || codename || "Xiaomi device",
    codename,
    region: rawRegion.toLowerCase() === "null" ? "" : rawRegion,
    branch,
    package_name: String(item?.package_name || ""),
    filename: fileNameFromUrl(packageUrl),
    package_url: packageUrl
  };
}

async function getXiaomiDevices() {
  const data = await fetchXiaomiJson("/bbs/api/global/phone/getphonelist");
  const list = data?.phone_data?.phone_list;
  if (!Array.isArray(list)) throw new Error("Xiaomi did not return a device list.");
  const devices = list.map((item) => ({
    id: String(item?.id ?? ""),
    name: String(item?.name ?? "").trim(),
    image: String(item?.pic_url ?? "")
  })).filter((item) => item.id && item.name);
  return { devices, count: devices.length, source: "Xiaomi Community global ROM catalogue" };
}

async function getXiaomiRoms(deviceId) {
  const data = await fetchXiaomiJson(`/bbs/api/global/phone/getdevicelist?phone_id=${encodeURIComponent(deviceId)}`);
  const list = data?.device_data?.device_list;
  if (!list || typeof list !== "object") throw new Error("Xiaomi did not return ROM packages for this device.");
  const roms = [];
  for (const info of Object.values(list)) {
    for (const key of ["stable_rom", "developer_rom"]) {
      const details = info?.[key];
      if (!details?.rom_url) continue;
      const url = isTrustedXiaomiFile(details.rom_url);
      if (!url) continue;
      const filename = fileNameFromUrl(url);
      // Recovery packages are ZIP files. Fastboot archives are shown only in the Fastboot feed.
      if (!filename.toLowerCase().endsWith(".zip")) continue;
      roms.push({
        version: String(details.version || "Unknown version"),
        branch: key === "stable_rom" ? "Stable" : "Developer",
        method: "Recovery ZIP",
        size: details.size ?? null,
        filename,
        url
      });
    }
  }
  const unique = new Map();
  roms.forEach((item) => unique.set(item.url, item));
  return { roms: [...unique.values()], source: "Xiaomi Community global ROM catalogue" };
}

async function getXiaomiFastboot() {
  const data = await fetchXiaomiJson("/bbs/api/global/phone/getlinepackagelist");
  if (!Array.isArray(data)) throw new Error("Xiaomi did not return the Fastboot package list.");
  const packages = data.map(normalizeFastbootPackage).filter(Boolean);
  return { packages, count: packages.length, source: "Xiaomi Community Fastboot package catalogue" };
}

async function routeXiaomi(request, url, origin) {
  if (request.method !== "GET") return json({ error: "Method not allowed." }, 405, origin);
  const path = url.pathname;
  try {
    if (path === "/firmware/xiaomi/devices") {
      const data = await getXiaomiDevices();
      return json(data, 200, origin, "public, max-age=900, s-maxage=900");
    }
    if (path === "/firmware/xiaomi/fastboot") {
      const data = await getXiaomiFastboot();
      return json(data, 200, origin, "public, max-age=900, s-maxage=900");
    }
    const romMatch = path.match(/^\/firmware\/xiaomi\/roms\/([A-Za-z0-9_-]{1,80})$/);
    if (romMatch) {
      const data = await getXiaomiRoms(romMatch[1]);
      return json(data, 200, origin, "public, max-age=900, s-maxage=900");
    }
    return json({ error: "Xiaomi firmware endpoint not found." }, 404, origin);
  } catch (error) {
    return json({ error: error?.message || "Xiaomi firmware catalogue is unavailable." }, 502, origin);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const requestOrigin = request.headers.get("Origin") || "";
    const origin = allowedOrigin(request, env);

    // Public health endpoint can be opened in a browser without Origin.
    if (request.method === "GET" && url.pathname === "/health" && !requestOrigin) {
      return json({ ok: true, service: "LILAX Labs services" }, 200, "");
    }
    if (!origin) return json({ error: "Origin is not allowed." }, 403, "");

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "86400",
        "Vary": "Origin"
      }});
    }

    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "LILAX Labs services" }, 200, origin);
    }

    if (url.pathname.startsWith("/firmware/xiaomi/")) {
      if (env.FIRMWARE_LIMITER) {
        const key = request.headers.get("CF-Connecting-IP") || "unknown-client";
        const { success } = await env.FIRMWARE_LIMITER.limit({ key });
        if (!success) return json({ error: "Too many firmware catalogue requests. Please wait a moment and try again." }, 429, origin);
      }
      return routeXiaomi(request, url, origin);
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
