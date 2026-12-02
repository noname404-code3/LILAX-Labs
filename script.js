/* LILAX Labs — browser tools and live upstream resource feeds */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* Theme switcher and seasonal winter layer. Countdown dates use Sri Lanka time (Asia/Colombo). */
function setSiteTheme(theme) {
  const selected = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = selected;
  const button = document.getElementById("themeToggle");
  if (button) {
    const dark = selected === "dark";
    button.setAttribute("aria-pressed", String(dark));
    button.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    const icon = button.querySelector(".theme-toggle-icon");
    const label = button.querySelector(".theme-toggle-label");
    if (icon) icon.textContent = dark ? "☀" : "☾";
    if (label) label.textContent = dark ? "Light" : "Dark";
  }
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = selected === "dark" ? "#100c1e" : "#f6f2ff";
}

let savedTheme = "light";
try {
  const storedTheme = localStorage.getItem("lilax-theme");
  savedTheme = storedTheme === "dark" || storedTheme === "light" ? storedTheme : (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light");
} catch {}
setSiteTheme(savedTheme);
$("#themeToggle")?.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setSiteTheme(next);
  try { localStorage.setItem("lilax-theme", next); } catch {}
});

const CHRISTMAS_AT = new Date("2026-12-25T00:00:00+05:30").getTime();
const NEW_YEAR_AT = new Date("2027-01-01T00:00:00+05:30").getTime();
function formatCountdown(target, completedLabel) {
  const remaining = Math.max(0, target - Date.now());
  if (remaining <= 0) return completedLabel;
  const totalSeconds = Math.floor(remaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${days}d ${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;
}
function updateFestiveCountdowns() {
  text("#christmasCount", formatCountdown(CHRISTMAS_AT, "Merry Christmas!"));
  text("#newYearCount", formatCountdown(NEW_YEAR_AT, "Happy New Year 2027!"));
  if (Date.now() >= NEW_YEAR_AT) $("#snowLayer")?.replaceChildren();
}
updateFestiveCountdowns();
setInterval(updateFestiveCountdowns, 1000);

function createWinterSnow() {
  const layer = $("#snowLayer");
  if (!layer || Date.now() >= NEW_YEAR_AT || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const count = window.innerWidth < 700 ? 24 : 48;
  const fragment = document.createDocumentFragment();
  for (let index = 0; index < count; index += 1) {
    const flake = document.createElement("span");
    flake.className = "snowflake";
    flake.style.setProperty("--snow-left", `${Math.random() * 100}%`);
    flake.style.setProperty("--snow-delay", `${-Math.random() * 22}s`);
    flake.style.setProperty("--snow-duration", `${12 + Math.random() * 16}s`);
    flake.style.setProperty("--snow-size", `${2 + Math.random() * 4}px`);
    flake.style.setProperty("--snow-drift", `${-40 + Math.random() * 80}px`);
    fragment.append(flake);
  }
  layer.replaceChildren(fragment);
}
createWinterSnow();

/* Scroll reveals */
if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    }
  }, { threshold: 0.08, rootMargin: "0px 0px -25px 0px" });
  $$(".reveal").forEach((el) => revealObserver.observe(el));
} else {
  $$(".reveal").forEach((el) => el.classList.add("visible"));
}

/* Toronto footer clock retained from the original site */
function updateTorontoClock() {
  const time = $("#torontoTime");
  const date = $("#torontoDate");
  if (!time || !date) return;
  const now = new Date();
  time.textContent = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
  }).format(now);
  date.textContent = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(now);
}
updateTorontoClock();
setInterval(updateTorontoClock, 1000);

/* Tool navigation */
function activateTool(name) {
  $$(".tool-tab").forEach((tab) => {
    const selected = tab.dataset.tool === name;
    tab.classList.toggle("active", selected);
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
  $$(".tool-panel").forEach((panel) => {
    const selected = panel.id === `panel-${name}`;
    panel.classList.toggle("active", selected);
    panel.hidden = !selected;
  });
  if (name === "ip" && !ipLoaded) loadIpDetails();
  if (name === "downloads" && !downloadsLoaded) syncDownloadFeeds();
  if (name === "ios" && !appleFirmwareInitialized) initAppleFirmware();
  if (name === "xiaomi" && !xiaomiFirmwareInitialized) initXiaomiFirmware();
}

$$(".tool-tab").forEach((tab) => {
  tab.addEventListener("click", () => activateTool(tab.dataset.tool));
  tab.addEventListener("keydown", (event) => {
    if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const tabs = $$(".tool-tab");
    const index = tabs.indexOf(tab);
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + (event.key === "ArrowDown" ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next].focus();
    activateTool(tabs[next].dataset.tool);
  });
});

/* Unknown Finder — real numbering-plan analysis + optional secure online validation.
   The browser parser does not identify subscribers. Online validation is opt-in. */
const unknownNumberInput = $("#unknownNumber");
const unknownStatus = $("#unknownStatus");
const validateUnknownButton = $("#validateUnknown");
const copyUnknownButton = $("#copyUnknown");
const remoteLookupButton = $("#remoteLookup");
const openTruecallerLink = $("#openTruecaller");
const unknownDefaultCountry = $("#unknownDefaultCountry");
const unknownAnalysis = $("#unknownAnalysis");
let normalizedUnknownNumber = "";
let lastUnknownAnalysis = null;

function setUnknownStatus(message, state = "info") {
  if (!unknownStatus) return;
  unknownStatus.textContent = message;
  unknownStatus.dataset.state = state;
}

function countryNameFromCode(code) {
  if (!code) return "Non-geographic / shared numbering plan";
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) || code;
  } catch {
    return code;
  }
}

function flagFromCountryCode(code) {
  if (!/^[A-Z]{2}$/.test(String(code || ""))) return "🌐";
  return [...code].map((letter) => String.fromCodePoint(127397 + letter.charCodeAt(0))).join("");
}

const PHONE_TYPE_LABELS = {
  MOBILE: "Mobile",
  FIXED_LINE: "Fixed line",
  FIXED_LINE_OR_MOBILE: "Fixed line or mobile",
  TOLL_FREE: "Toll-free",
  PREMIUM_RATE: "Premium-rate",
  SHARED_COST: "Shared-cost",
  VOIP: "VoIP",
  PERSONAL_NUMBER: "Personal number",
  PAGER: "Pager",
  UAN: "Universal access number",
  VOICEMAIL: "Voicemail",
  UNKNOWN: "Not classified"
};

function parseWithNumberingMetadata(value) {
  const raw = String(value || "").trim();
  if (!raw) return { ok: false, message: "Enter a phone number first." };
  if (!/^[+\d\s().\-/]+$/.test(raw)) {
    return { ok: false, message: "Use digits and normal phone-number separators only." };
  }

  const phoneLib = window.libphonenumber;
  if (!phoneLib || typeof phoneLib.parsePhoneNumberFromString !== "function") {
    return { ok: false, message: "The phone-number metadata library did not load. Check your internet connection, refresh the page, and try again." };
  }

  let parsed;
  try {
    const defaultCountry = raw.startsWith("+") ? undefined : (unknownDefaultCountry?.value || "LK");
    parsed = phoneLib.parsePhoneNumberFromString(raw, defaultCountry);
  } catch {
    parsed = undefined;
  }

  if (!parsed) {
    return { ok: false, message: "This number could not be parsed. Include the international +country code or select the correct default country." };
  }

  const possible = parsed.isPossible();
  const valid = parsed.isValid();
  if (!possible) {
    return { ok: false, message: "This number length is not possible for the selected numbering plan. Check the digits and country code." };
  }

  let type = "UNKNOWN";
  try { type = parsed.getType?.() || "UNKNOWN"; } catch { /* optional metadata classification */ }
  const countryCode = parsed.country || "";
  const countryName = countryNameFromCode(countryCode);
  const callingCode = parsed.countryCallingCode ? `+${parsed.countryCallingCode}` : "—";

  return {
    ok: true,
    number: parsed.number,
    countryCode,
    countryName,
    flag: flagFromCountryCode(countryCode),
    callingCode,
    international: parsed.formatInternational(),
    national: parsed.formatNational(),
    type: PHONE_TYPE_LABELS[type] || "Not classified",
    possible,
    valid,
    validityLabel: valid ? "Valid numbering pattern" : "Possible length · prefix not confirmed",
    validityState: valid ? "valid" : "possible"
  };
}

function updateUnknownResult(result) {
  const setText = (id, value) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value || "—";
  };
  if (!unknownAnalysis) return;
  unknownAnalysis.hidden = false;
  setText("unknownAnalysisTitle", result.valid ? "Number pattern validated" : "Number may be possible");
  setText("unknownCountryName", result.countryName);
  setText("unknownCallingCode", result.callingCode);
  setText("unknownInternational", result.international);
  setText("unknownNational", result.national);
  setText("unknownLineType", result.type);
  setText("unknownRemoteResult", "Not connected");
  const flag = document.getElementById("unknownCountryFlag");
  if (flag) flag.textContent = result.flag;
  const validity = document.getElementById("unknownValidity");
  if (validity) {
    validity.textContent = result.validityLabel;
    validity.dataset.state = result.validityState;
  }
  const footnote = document.getElementById("unknownResultFootnote");
  if (footnote) {
    footnote.textContent = result.valid
      ? "The number matches the current numbering-plan rules. This does not prove the number is active, assigned, reachable, or owned by a particular person."
      : "The number has a possible length but its digits do not match a currently valid numbering prefix in the selected metadata. Confirm the number before relying on it.";
  }
}

function resetUnknownFinder() {
  normalizedUnknownNumber = "";
  lastUnknownAnalysis = null;
  unknownNumberInput?.removeAttribute("aria-invalid");
  if (copyUnknownButton) copyUnknownButton.disabled = true;
  if (remoteLookupButton) remoteLookupButton.disabled = true;
  if (openTruecallerLink) {
    openTruecallerLink.classList.add("is-disabled");
    openTruecallerLink.setAttribute("aria-disabled", "true");
    openTruecallerLink.setAttribute("tabindex", "-1");
  }
  if (unknownAnalysis) unknownAnalysis.hidden = true;
  setUnknownStatus("Number changed. Analyze it again before continuing.");
}

function getPhoneLookupEndpoint() {
  const endpoint = window.LILAX_CONFIG?.phoneLookupEndpoint;
  if (!endpoint) return "";
  try {
    const parsed = new URL(endpoint);
    return parsed.protocol === "https:" ? parsed.toString().replace(/\/$/, "") : "";
  } catch {
    return "";
  }
}

async function performOnlinePhoneLookup() {
  if (!lastUnknownAnalysis?.number) {
    setUnknownStatus("Analyze a valid phone number before running online verification.", "error");
    return;
  }
  const endpoint = getPhoneLookupEndpoint();
  if (!endpoint) {
    setUnknownStatus("Online verification is not configured yet. Deploy the included Cloudflare Worker, add its URL to config.js, and publish the site again. Local numbering-plan analysis is working.", "info");
    return;
  }

  remoteLookupButton.disabled = true;
  remoteLookupButton.textContent = "Checking…";
  const remoteResult = document.getElementById("unknownRemoteResult");
  if (remoteResult) remoteResult.textContent = "Checking with provider…";
  setUnknownStatus("Sending this number to the configured lookup provider for a live basic validation. This is an external request.", "info");

  try {
    const response = await fetch(`${endpoint}/lookup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phoneNumber: lastUnknownAnalysis.number }),
      signal: AbortSignal.timeout(15000)
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(body.error || `Lookup service returned HTTP ${response.status}.`);
    }
    const remoteValid = body.valid === true ? "Provider confirms valid" : body.valid === false ? "Provider says invalid" : "No validation result";
    if (remoteResult) remoteResult.textContent = remoteValid;
    setUnknownStatus(`Online verification completed through ${body.provider || "the configured provider"}. ${remoteValid}. This does not identify the subscriber.`, body.valid === true ? "success" : "info");
  } catch (error) {
    if (remoteResult) remoteResult.textContent = "Unavailable";
    setUnknownStatus(error?.name === "TimeoutError" ? "The online lookup timed out. Try again later." : `Online lookup failed: ${error.message || "network or server error"}`, "error");
  } finally {
    remoteLookupButton.disabled = !lastUnknownAnalysis;
    remoteLookupButton.textContent = "Online verification";
  }
}

if (unknownNumberInput && validateUnknownButton && copyUnknownButton && openTruecallerLink) {
  unknownNumberInput.addEventListener("input", resetUnknownFinder);
  unknownDefaultCountry?.addEventListener("change", resetUnknownFinder);

  validateUnknownButton.addEventListener("click", () => {
    const result = parseWithNumberingMetadata(unknownNumberInput.value);
    if (!result.ok) {
      normalizedUnknownNumber = "";
      lastUnknownAnalysis = null;
      copyUnknownButton.disabled = true;
      if (remoteLookupButton) remoteLookupButton.disabled = true;
      openTruecallerLink.classList.add("is-disabled");
      openTruecallerLink.setAttribute("aria-disabled", "true");
      openTruecallerLink.setAttribute("tabindex", "-1");
      unknownAnalysis.hidden = true;
      setUnknownStatus(result.message, "error");
      unknownNumberInput.setAttribute("aria-invalid", "true");
      return;
    }

    lastUnknownAnalysis = result;
    normalizedUnknownNumber = result.number;
    unknownNumberInput.value = result.international;
    unknownNumberInput.setAttribute("aria-invalid", "false");
    copyUnknownButton.disabled = false;
    if (remoteLookupButton) remoteLookupButton.disabled = !getPhoneLookupEndpoint();
    openTruecallerLink.classList.remove("is-disabled");
    openTruecallerLink.setAttribute("aria-disabled", "false");
    openTruecallerLink.removeAttribute("tabindex");
    updateUnknownResult(result);
    setUnknownStatus(
      result.valid
        ? `Numbering-plan analysis passed for ${result.number}. Online subscriber identity is not included.`
        : `The number has a possible length but did not pass strict numbering-plan validation: ${result.number}.`,
      result.valid ? "success" : "info"
    );
  });

  copyUnknownButton.addEventListener("click", async () => {
    if (!normalizedUnknownNumber) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
      await navigator.clipboard.writeText(normalizedUnknownNumber);
      setUnknownStatus(`Copied ${normalizedUnknownNumber} in international E.164 format.`, "success");
    } catch {
      setUnknownStatus("Clipboard access was blocked. Select the normalized number in the field and copy it manually.", "error");
      unknownNumberInput.focus();
      unknownNumberInput.select();
    }
  });

  remoteLookupButton?.addEventListener("click", performOnlinePhoneLookup);

  openTruecallerLink.addEventListener("click", async (event) => {
    if (!normalizedUnknownNumber) {
      event.preventDefault();
      setUnknownStatus("Analyze the number before opening Truecaller.", "error");
      return;
    }
    // The official lookup opens synchronously; copying is a convenience only.
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
      await navigator.clipboard.writeText(normalizedUnknownNumber);
      setUnknownStatus("Truecaller opened. Your number was copied; paste it into the official lookup field.", "success");
    } catch {
      setUnknownStatus("Truecaller opened. Copy the international number above and paste it into the official lookup field.", "info");
    }
  });
}

/* IP information + browser-visible privacy diagnostics */
let ipLoaded = false;
let currentPublicIp = "";
const IP_API = "https://ipwho.is/";

function countryFlag(countryCode, fallback = "") {
  const code = String(countryCode || "").trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(code)) {
    return [...code].map((letter) => String.fromCodePoint(127397 + letter.charCodeAt(0))).join("");
  }
  return fallback || "🌍";
}

function fullCountryLabel(data) {
  const countryCode = data?.country_code || data?.countryCode || "";
  let countryName = data?.country || data?.country_name || "";
  if (!countryName && countryCode && "DisplayNames" in Intl) {
    try { countryName = new Intl.DisplayNames(["en"], { type: "region" }).of(countryCode); } catch { /* keep fallback */ }
  }
  const flag = data?.flag?.emoji || countryFlag(countryCode);
  return { countryName: countryName || "Country unavailable", flag };
}

function text(selector, value) {
  const element = $(selector);
  if (element) element.textContent = value == null || value === "" ? "—" : String(value);
}

function getBrowserName(ua) {
  if (/Edg\//.test(ua)) return "Microsoft Edge";
  if (/OPR\//.test(ua)) return "Opera";
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/Chrome\//.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  return "Unknown browser";
}

function isPrivateAddress(address) {
  if (!address || address.includes(":")) {
    return /^fe[89ab][0-9a-f]:/i.test(address || "") || /^fc|^fd/i.test(address || "");
  }
  const parts = address.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  return parts[0] === 10 || parts[0] === 127 ||
    (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
    (parts[0] === 192 && parts[1] === 168) ||
    (parts[0] === 169 && parts[1] === 254) || parts[0] === 0;
}

async function runWebRtcCheck(publicIp) {
  const result = $("#webrtcStatus");
  if (!result) return;
  if (!window.RTCPeerConnection) {
    result.textContent = "Not supported by browser";
    return;
  }

  result.textContent = "Testing…";
  let peer;
  const candidates = new Set();
  try {
    peer = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] });
    peer.createDataChannel("lilax-diagnostic");
    peer.onicecandidate = (event) => {
      const candidate = event.candidate && event.candidate.candidate;
      if (!candidate) return;
      const matches = candidate.match(/(?:\d{1,3}\.){3}\d{1,3}|(?:[a-f0-9]{0,4}:){2,}[a-f0-9:]{0,}/ig) || [];
      matches.forEach((address) => {
        if (address !== "0.0.0.0" && address !== "::") candidates.add(address.replace(/^\[|\]$/g, ""));
      });
    };
    await peer.setLocalDescription(await peer.createOffer());
    await new Promise((resolve) => {
      const timeout = setTimeout(resolve, 6500);
      peer.addEventListener("icegatheringstatechange", () => {
        if (peer.iceGatheringState === "complete") { clearTimeout(timeout); resolve(); }
      });
    });
    const addresses = [...candidates];
    const privateFound = addresses.some(isPrivateAddress);
    const publicFound = addresses.some((address) => !isPrivateAddress(address));
    if (privateFound) result.textContent = "Local address candidate exposed";
    else if (publicFound && publicIp && addresses.includes(publicIp)) result.textContent = "Public IP candidate visible";
    else if (publicFound) result.textContent = "Public candidate visible";
    else result.textContent = "No IP candidates exposed";
  } catch (error) {
    result.textContent = "Test blocked by browser/network";
  } finally {
    if (peer) peer.close();
  }
}

function populateFingerprint(ipData) {
  const nav = navigator;
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Unknown";
  const language = (nav.languages && nav.languages.length ? nav.languages.join(", ") : nav.language) || "Unknown";
  const platform = nav.userAgentData?.platform || nav.platform || "Unknown platform";
  const browser = getBrowserName(nav.userAgent || "");
  const screenValue = `${screen.width} × ${screen.height} · ${screen.colorDepth}-bit`;
  text("#fpBrowser", `${browser} · ${platform}`);
  text("#fpLanguage", language);
  text("#fpScreen", screenValue);
  text("#fpTimezone", timezone);
  text("#fpCores", nav.hardwareConcurrency ? `${nav.hardwareConcurrency} logical cores` : "Not provided");
  text("#fpCookies", nav.cookieEnabled ? "Enabled" : "Disabled");
  text("#fingerprintStatus", "Browser signals available");

  const ipTimezone = ipData?.timezone?.id;
  if (ipTimezone) {
    const matches = timezone === ipTimezone;
    text("#localeStatus", matches ? "Time zone matches IP region" : "Time zone differs from IP region");
  } else {
    text("#localeStatus", timezone);
  }
}

async function loadIpDetails() {
  const refresh = $("#refreshIp");
  if (refresh) { refresh.disabled = true; refresh.textContent = "↻ Checking…"; }
  text("#publicIp", "Loading…");
  text("#ipLocation", "Fetching network location…");
  populateFingerprint(null);
  try {
    const response = await fetch(IP_API, { cache: "no-store", credentials: "omit" });
    if (!response.ok) throw new Error(`IP lookup returned ${response.status}`);
    const data = await response.json();
    if (!data.success || !data.ip) throw new Error(data.message || "IP lookup failed");
    currentPublicIp = data.ip;
    const connection = data.connection || {};
    const timezone = data.timezone || {};
    const { countryName, flag } = fullCountryLabel(data);
    const cityRegion = [data.city, data.region].filter(Boolean).join(", ");
    text("#publicIp", data.ip);
    text("#ipLocation", cityRegion || "City / region not provided by lookup service");
    text("#ipFlag", flag);
    text("#ipCountryName", countryName);
    text("#ipIsp", connection.isp || "Not available");
    text("#ipOrg", connection.org || "Not available");
    text("#ipAsn", connection.asn ? `AS${String(connection.asn).replace(/^AS/i, "")}` : "Not available");
    text("#ipVersion", data.type || (data.ip.includes(":") ? "IPv6" : "IPv4"));
    text("#ipTimezone", timezone.id || timezone.utc || "Not available");
    text("#ipDomain", connection.domain || "Not provided");
    text("#ipPostal", [data.postal, Number.isFinite(data.latitude) && Number.isFinite(data.longitude) ? `${data.latitude.toFixed(3)}, ${data.longitude.toFixed(3)}` : ""].filter(Boolean).join(" · ") || "Not available");
    const familyLookups = await Promise.allSettled([
      fetch("https://api4.ipify.org?format=json", { cache: "no-store", credentials: "omit" }).then((res) => res.ok ? res.json() : Promise.reject(new Error("IPv4 unavailable"))),
      fetch("https://api6.ipify.org?format=json", { cache: "no-store", credentials: "omit" }).then((res) => res.ok ? res.json() : Promise.reject(new Error("IPv6 unavailable")))
    ]);
    const ipv4 = familyLookups[0].status === "fulfilled" ? familyLookups[0].value.ip : (data.type === "IPv4" ? data.ip : "Not available on this connection");
    const ipv6 = familyLookups[1].status === "fulfilled" ? familyLookups[1].value.ip : (data.type === "IPv6" ? data.ip : "Not detected / unavailable");
    text("#ipV4", ipv4);
    text("#ipV6", ipv6);
    populateFingerprint(data);
    const security = data.security || {};
    const signalParts = [];
    if (typeof security.vpn === "boolean") signalParts.push(`VPN ${security.vpn ? "detected" : "not detected"}`);
    if (typeof security.proxy === "boolean") signalParts.push(`Proxy ${security.proxy ? "detected" : "not detected"}`);
    if (typeof security.tor === "boolean") signalParts.push(`Tor ${security.tor ? "detected" : "not detected"}`);
    if (signalParts.length) text("#browserCheckStatus", signalParts.join(" · ").toUpperCase());
    else text("#browserCheckStatus", "BROWSER CHECKS");
    text("#ipApiNote", "Network data and approximate location are supplied by IPWho.is. Its free endpoint has a 1,000-request daily limit shared across a site origin and does not include VPN / proxy / Tor reputation fields.");
  } catch (error) {
    text("#publicIp", "Unavailable");
    text("#ipLocation", "Could not load IP details. Check your connection or try again.");
    text("#ipFlag", "🌍");
    text("#ipCountryName", "Country unavailable");
    text("#ipApiNote", `IP lookup unavailable: ${error.message}`);
  }
  await runWebRtcCheck(currentPublicIp);
  ipLoaded = true;
  if (refresh) { refresh.disabled = false; refresh.innerHTML = "<span>↻</span> Refresh data"; }
}

$("#refreshIp")?.addEventListener("click", loadIpDetails);
$("#copyIp")?.addEventListener("click", async () => {
  if (!currentPublicIp) return;
  try {
    await navigator.clipboard.writeText(currentPublicIp);
    text("#ipLocation", "Public IP copied to clipboard");
  } catch {
    text("#ipLocation", "Clipboard access was blocked by your browser");
  }
});

async function lookupAnotherIp() {
  const input = $("#ipLookupInput");
  const button = $("#ipLookupButton");
  const result = $("#ipLookupResult");
  if (!input || !button || !result) return;
  const address = input.value.trim();
  if (!address || !/^[0-9a-f:.]+$/i.test(address) || !/[.:]/.test(address)) {
    result.hidden = false;
    result.textContent = "Enter a valid-looking IPv4 or IPv6 address. Domain names are not supported in this lookup.";
    return;
  }
  button.disabled = true;
  button.textContent = "Checking…";
  result.hidden = false;
  result.textContent = "Looking up address…";
  try {
    const response = await fetch(`${IP_API}${encodeURIComponent(address)}`, { cache: "no-store", credentials: "omit" });
    if (!response.ok) throw new Error(`Lookup returned ${response.status}`);
    const data = await response.json();
    if (!data.success) throw new Error(data.message || "Address lookup failed");
    const connection = data.connection || {};
    const fields = [
      ["IP ADDRESS", data.ip],
      ["LOCATION", [data.city, data.region].filter(Boolean).join(", ")],
      ["COUNTRY", `${fullCountryLabel(data).flag} ${fullCountryLabel(data).countryName}`],
      ["ISP", connection.isp],
      ["ORGANIZATION", connection.org],
      ["ASN", connection.asn ? `AS${String(connection.asn).replace(/^AS/i, "")}` : ""],
      ["TIME ZONE", data.timezone?.id]
    ];
    result.replaceChildren();
    fields.forEach(([label, value]) => {
      const cell = document.createElement("div");
      const heading = document.createElement("span"); heading.textContent = label;
      const content = document.createElement("b"); content.textContent = value || "Not available";
      cell.append(heading, content); result.append(cell);
    });
  } catch (error) {
    result.textContent = `Lookup failed: ${error.message}`;
  } finally {
    button.disabled = false;
    button.textContent = "Lookup ↗";
  }
}
$("#ipLookupButton")?.addEventListener("click", lookupAnotherIp);
$("#ipLookupInput")?.addEventListener("keydown", (event) => {
  if (event.key === "Enter") lookupAnotherIp();
});

/* Reliable browser speed test using Cloudflare's public test endpoints.
   XHR is used deliberately: it exposes progress events and has native timeout/error handling. */
const SPEED_BASE = "https://speed.cloudflare.com";
const GAUGE_VISIBLE_LENGTH = 485;
let speedTestInProgress = false;

function setSpeedProgress(value, phase) {
  const progress = $("#speedProgress");
  if (progress) progress.style.width = `${Math.max(0, Math.min(100, value))}%`;
  if (phase) text("#speedPhase", phase.toUpperCase());
}

function updateSpeedGauge(value, unit = "Mbps", phase = "download") {
  const needle = $("#speedNeedle");
  const arc = $("#speedGaugeArc");
  const numericValue = Number(value);
  let ratio = 0;
  if (Number.isFinite(numericValue)) {
    if (phase === "ping") ratio = 1 - Math.min(Math.max(numericValue, 0), 200) / 200;
    else ratio = Math.log1p(Math.max(numericValue, 0)) / Math.log1p(1000);
  }
  ratio = Math.max(0, Math.min(1, ratio));
  if (needle) needle.style.transform = `rotate(${-130 + ratio * 260}deg)`;
  if (arc) arc.style.strokeDashoffset = String(GAUGE_VISIBLE_LENGTH * (1 - ratio));
  text("#speedMainValue", Number.isFinite(numericValue) ? formatMetric(numericValue) : "—");
  text("#speedMainUnit", unit);
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function formatMetric(value) {
  return Number.isFinite(value) ? (value < 10 ? value.toFixed(2) : value.toFixed(1)) : "—";
}

function setMetric(selector, value, unit) {
  const element = $(selector);
  if (element) element.innerHTML = `${formatMetric(value)} <em>${unit}</em>`;
}

function speedXhr({ method = "GET", url, body = null, timeout = 120000, idleTimeout = 30000, onDownloadProgress, onUploadProgress }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const started = performance.now();
    let settled = false;
    let idleTimer = null;
    const clearTimers = () => {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = null;
    };
    const fail = (message) => {
      if (settled) return;
      settled = true;
      clearTimers();
      reject(new Error(message));
    };
    const markActivity = () => {
      clearTimers();
      idleTimer = setTimeout(() => {
        fail("No data arrived for 30 seconds. The speed test stopped safely; check the connection and retry.");
        try { xhr.abort(); } catch {}
      }, idleTimeout);
    };

    xhr.open(method, url, true);
    xhr.responseType = "arraybuffer";
    xhr.timeout = timeout;
    if (body) xhr.setRequestHeader("Content-Type", "application/octet-stream");
    if (typeof onDownloadProgress === "function") {
      xhr.addEventListener("progress", (event) => { markActivity(); onDownloadProgress(event, started); });
    }
    if (typeof onUploadProgress === "function") {
      xhr.upload.addEventListener("progress", (event) => { markActivity(); onUploadProgress(event, started); });
    }
    xhr.addEventListener("load", () => {
      if (settled) return;
      clearTimers();
      if (xhr.status < 200 || xhr.status >= 300) {
        fail(`Cloudflare endpoint returned HTTP ${xhr.status}`);
        return;
      }
      settled = true;
      resolve({
        bytes: xhr.response?.byteLength || 0,
        elapsed: Math.max(performance.now() - started, 1),
        status: xhr.status
      });
    });
    xhr.addEventListener("error", () => fail("Network error while contacting Cloudflare. Check your connection or browser extensions."));
    xhr.addEventListener("timeout", () => fail("The speed test timed out because the network stopped responding."));
    xhr.addEventListener("abort", () => fail("The speed test request was cancelled."));
    markActivity();
    try { xhr.send(body); }
    catch (error) { fail(error?.message || "Could not start the speed test request."); }
  });
}

async function measurePing() {
  const values = [];
  for (let index = 0; index < 7; index += 1) {
    const result = await speedXhr({
      url: `${SPEED_BASE}/__down?bytes=1&lilax=${Date.now()}-${index}`,
      timeout: 12000
    });
    values.push(result.elapsed);
    const current = median(values);
    updateSpeedGauge(current, "ms", "ping");
    setSpeedProgress(4 + ((index + 1) / 7) * 20, `Measuring ping ${index + 1}/7`);
    text("#speedStatus", `Latency probe ${index + 1} of 7… ${formatMetric(result.elapsed)} ms`);
  }
  const ping = median(values);
  const differences = values.slice(1).map((value, index) => Math.abs(value - values[index]));
  const jitter = differences.reduce((sum, value) => sum + value, 0) / Math.max(1, differences.length);
  return { ping, jitter };
}

async function measureDownload() {
  const expectedBytes = 12 * 1024 * 1024;
  text("#speedStatus", "Receiving download test data…");
  const result = await speedXhr({
    url: `${SPEED_BASE}/__down?bytes=${expectedBytes}&lilax=${Date.now()}`,
    timeout: 150000,
    onDownloadProgress(event, started) {
      const received = event.loaded || 0;
      const elapsed = Math.max((performance.now() - started) / 1000, 0.001);
      const liveMbps = (received * 8) / elapsed / 1_000_000;
      if (received > 0) updateSpeedGauge(liveMbps, "Mbps", "download");
      const progress = event.lengthComputable && event.total > 0 ? received / event.total : received / expectedBytes;
      setSpeedProgress(24 + Math.min(1, progress) * 39, "Live download speed");
      text("#speedStatus", `Downloading… ${Math.min(100, progress * 100).toFixed(0)}%`);
    }
  });
  const bytes = result.bytes || expectedBytes;
  if (!bytes) throw new Error("The download endpoint returned an empty response.");
  return (bytes * 8) / (result.elapsed / 1000) / 1_000_000;
}

async function measureUpload() {
  const bytes = 5 * 1024 * 1024;
  const payload = new Uint8Array(bytes);
  text("#speedStatus", "Sending upload test data…");
  const result = await speedXhr({
    method: "POST",
    url: `${SPEED_BASE}/__up?lilax=${Date.now()}`,
    body: payload,
    timeout: 150000,
    onUploadProgress(event, started) {
      if (!event.lengthComputable || !event.total) return;
      const elapsed = Math.max((performance.now() - started) / 1000, 0.001);
      const liveMbps = (event.loaded * 8) / elapsed / 1_000_000;
      updateSpeedGauge(liveMbps, "Mbps", "upload");
      const progress = event.loaded / event.total;
      setSpeedProgress(63 + Math.min(1, progress) * 36, "Live upload speed");
      text("#speedStatus", `Uploading… ${Math.min(100, progress * 100).toFixed(0)}%`);
    }
  });
  return (bytes * 8) / (result.elapsed / 1000) / 1_000_000;
}

async function runSpeedTest() {
  const button = $("#startSpeedTest");
  if (!button || speedTestInProgress) return;
  speedTestInProgress = true;
  button.disabled = true;
  button.innerHTML = '<span class="start-icon">…</span><span>Testing…</span>';
  text("#speedStatus", "Connecting to Cloudflare's nearest test infrastructure…");
  ["#pingResult", "#jitterResult", "#downloadResult", "#uploadResult"].forEach((selector) => text(selector, "—"));
  updateSpeedGauge(0, "ms", "ping");
  setSpeedProgress(0, "Starting test");
  let completedPhase = "starting";
  try {
    setSpeedProgress(2, "Measuring ping");
    const { ping, jitter } = await measurePing();
    setMetric("#pingResult", ping, "ms");
    setMetric("#jitterResult", jitter, "ms");
    updateSpeedGauge(ping, "ms", "ping");

    completedPhase = "ping";
    const download = await measureDownload();
    setMetric("#downloadResult", download, "Mbps");
    updateSpeedGauge(download, "Mbps", "download");

    completedPhase = "download";
    const upload = await measureUpload();
    setMetric("#uploadResult", upload, "Mbps");
    updateSpeedGauge(upload, "Mbps", "upload");

    setSpeedProgress(100, "Test complete");
    text("#speedStatus", `Completed ${new Date().toLocaleTimeString()}. Download ${formatMetric(download)} Mbps · upload ${formatMetric(upload)} Mbps.`);
  } catch (error) {
    const phaseLabel = completedPhase === "starting" ? "latency" : completedPhase;
    setSpeedProgress(100, "Test stopped");
    text("#speedStatus", `The ${phaseLabel} test did not finish: ${error.message} You can safely run it again.`);
    if (completedPhase === "starting") updateSpeedGauge(0, "Mbps", "download");
  } finally {
    speedTestInProgress = false;
    button.disabled = false;
    button.innerHTML = '<span class="start-icon">↻</span><span>Run again</span>';
  }
}
$("#startSpeedTest")?.addEventListener("click", runSpeedTest);

/* Apple firmware browser: in-page metadata search with direct Apple CDN download URLs. */
const IPSW_API = "https://ipsw.info/api/v1";
let appleFirmwareInitialized = false;
let selectedAppleDevice = null;

async function fetchJsonWithTimeout(url, timeoutMs = 20000, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      cache: "no-store",
      credentials: "omit",
      headers: { Accept: "application/json", ...(options.headers || {}) }
    });
    if (!response.ok) {
      let detail = "";
      try { detail = (await response.json())?.error || ""; } catch {}
      throw new Error(detail || `Service returned HTTP ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    if (error.name === "AbortError") throw new Error("The catalogue request timed out. Please try again.");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function setFirmwareStatus(id, message, state = "info") {
  const element = document.getElementById(id);
  if (!element) return;
  element.textContent = message;
  element.dataset.state = state;
}

function formatFileSize(bytes) {
  if (typeof bytes === "string") {
    const human = bytes.trim().match(/^([0-9]+(?:\.[0-9]+)?)\s*(B|KB|MB|GB|TB)$/i);
    if (human) return `${Number(human[1]).toFixed(2)} ${human[2].toUpperCase()}`;
  }
  const value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) return "Size not supplied";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1);
  return `${(value / Math.pow(1024, index)).toFixed(index > 1 ? 2 : 1)} ${units[index]}`;
}

function safeAppleDownloadUrl(raw) {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && (url.hostname === "apple.com" || url.hostname.endsWith(".apple.com") || url.hostname.endsWith(".cdn-apple.com")) ? url.href : "";
  } catch { return ""; }
}

function initAppleFirmware() {
  appleFirmwareInitialized = true;
  $("#appleSearchButton")?.addEventListener("click", searchAppleDevices);
  $("#appleDeviceQuery")?.addEventListener("keydown", (event) => { if (event.key === "Enter") searchAppleDevices(); });
  $("#appleFamily")?.addEventListener("change", () => {
    if (($("#appleDeviceQuery")?.value || "").trim().length >= 2) searchAppleDevices();
    else searchAppleDevices();
  });
  $("#appleSignedOnly")?.addEventListener("change", renderSelectedAppleFirmwares);
  $("#appleClearSelection")?.addEventListener("click", () => {
    selectedAppleDevice = null;
    $("#appleSelectedDevice").hidden = true;
    $("#appleDeviceQuery").focus();
    searchAppleDevices();
  });
  searchAppleDevices();
}

function productFamilyName(type) {
  return ({ AppleTV: "Apple TV", AudioAccessory: "HomePod", RealityDevice: "Apple Vision", Watch: "Apple Watch", iPod: "iPod touch" })[type] || type || "Apple device";
}

async function searchAppleDevices() {
  const button = $("#appleSearchButton");
  const query = ($("#appleDeviceQuery")?.value || "").trim();
  const family = $("#appleFamily")?.value || "";
  if (query.length < 2 && !family) {
    setFirmwareStatus("appleFirmwareStatus", "Enter at least two characters, or select an Apple device family to browse.");
    $("#appleDeviceResults")?.replaceChildren();
    return;
  }
  if (button) { button.disabled = true; button.textContent = "Searching…"; }
  setFirmwareStatus("appleFirmwareStatus", "Searching the live Apple firmware catalogue…");
  $("#appleDeviceResults")?.replaceChildren();
  try {
    let devices;
    if (query.length >= 2) {
      const data = await fetchJsonWithTimeout(`${IPSW_API}/search?q=${encodeURIComponent(query)}`);
      devices = Array.isArray(data) ? data : [];
    } else {
      const data = await fetchJsonWithTimeout(`${IPSW_API}/devices?format=full${family ? `&type=${encodeURIComponent(family)}` : ""}`);
      devices = Array.isArray(data) ? data : [];
    }
    if (family) devices = devices.filter((device) => device.product_type === family);
    devices = devices.slice(0, 30);
    renderAppleDeviceResults(devices);
    setFirmwareStatus("appleFirmwareStatus", devices.length ? `${devices.length} matching device${devices.length === 1 ? "" : "s"}. Select your exact model to load firmware.` : "No matching devices were found. Try another model name or identifier.", devices.length ? "success" : "warning");
  } catch (error) {
    setFirmwareStatus("appleFirmwareStatus", `Apple catalogue unavailable: ${error.message}`, "error");
  } finally {
    if (button) { button.disabled = false; button.innerHTML = 'Find device <span>⌕</span>'; }
  }
}

function renderAppleDeviceResults(devices) {
  const container = $("#appleDeviceResults");
  if (!container) return;
  container.replaceChildren();
  devices.forEach((device) => {
    const identifier = String(device.identifier || "");
    const name = String(device.name || identifier || "Unknown Apple device");
    if (!identifier) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "firmware-device-option";
    const main = document.createElement("span"); main.className = "firmware-device-option-main";
    const title = document.createElement("b"); title.textContent = name;
    const meta = document.createElement("small"); meta.textContent = `${productFamilyName(device.product_type)} · ${identifier}${device.models?.length ? ` · ${device.models.slice(0, 2).join(", ")}` : ""}`;
    main.append(title, meta);
    const arrow = document.createElement("span"); arrow.className = "firmware-device-arrow"; arrow.textContent = "→";
    button.append(main, arrow);
    button.addEventListener("click", () => loadAppleDevice(identifier, name));
    container.append(button);
  });
}

async function loadAppleDevice(identifier, fallbackName = identifier) {
  setFirmwareStatus("appleFirmwareStatus", `Loading firmware for ${fallbackName}…`);
  $("#appleDeviceResults")?.replaceChildren();
  try {
    const data = await fetchJsonWithTimeout(`${IPSW_API}/device/${encodeURIComponent(identifier)}`);
    selectedAppleDevice = data;
    $("#appleSelectedName").textContent = data.name || fallbackName;
    const models = Array.isArray(data.models) && data.models.length ? ` · Models: ${data.models.join(", ")}` : "";
    $("#appleSelectedMeta").textContent = `${data.product_type || "Apple device"} · ${data.identifier || identifier}${models}`;
    $("#appleSelectedDevice").hidden = false;
    renderSelectedAppleFirmwares();
    setFirmwareStatus("appleFirmwareStatus", "Firmware loaded. Choose a build to download the file directly from Apple's CDN.", "success");
  } catch (error) {
    setFirmwareStatus("appleFirmwareStatus", `Could not load this device: ${error.message}`, "error");
  }
}

function createFirmwareDownloadCard(entry, familyLabel, isSigned = null) {
  const card = document.createElement("article");
  card.className = "firmware-download-card";
  const top = document.createElement("div"); top.className = "firmware-download-top";
  const title = document.createElement("b"); title.textContent = `${entry.version || "Unknown version"}${entry.buildid ? ` · ${entry.buildid}` : ""}`;
  const badge = document.createElement("span");
  badge.className = `firmware-state-badge ${isSigned === true ? "signed" : isSigned === false ? "unsigned" : "unknown"}`;
  badge.textContent = isSigned === true ? "SIGNED" : isSigned === false ? "UNSIGNED" : "STATUS UNKNOWN";
  top.append(title, badge);
  const meta = document.createElement("p");
  const bits = [familyLabel, entry.releasedate || entry.uploaddate || entry.date, formatFileSize(entry.filesize || entry.size)];
  meta.textContent = bits.filter(Boolean).join(" · ");
  card.append(top, meta);
  const hash = entry.sha256sum || entry.sha1sum || entry.md5sum;
  if (hash) {
    const hashLine = document.createElement("small");
    hashLine.className = "firmware-hash";
    hashLine.textContent = `${entry.sha256sum ? "SHA-256" : entry.sha1sum ? "SHA-1" : "MD5"}: ${hash}`;
    card.append(hashLine);
  }
  const directUrl = safeAppleDownloadUrl(entry.url || entry.link || "");
  if (directUrl) {
    const link = document.createElement("a");
    link.className = "firmware-download-button";
    link.href = directUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = `Download ${familyLabel} ↓`;
    card.append(link);
  } else {
    const unavailable = document.createElement("span"); unavailable.className = "firmware-no-link"; unavailable.textContent = "No verified Apple CDN URL supplied"; card.append(unavailable);
  }
  return card;
}

function renderAppleFirmwaresInto(containerId, countId, entries, familyLabel) {
  const container = $(containerId);
  const count = $(countId);
  if (!container) return;
  container.replaceChildren();
  if (count) count.textContent = `${entries.length} available`;
  if (!entries.length) {
    const empty = document.createElement("p"); empty.className = "firmware-empty-state"; empty.textContent = "No matching firmware packages are listed for this device."; container.append(empty); return;
  }
  entries.forEach((entry) => container.append(createFirmwareDownloadCard(entry, familyLabel, typeof entry.signed === "boolean" ? entry.signed : null)));
}

function renderSelectedAppleFirmwares() {
  if (!selectedAppleDevice) return;
  const signedOnly = $("#appleSignedOnly")?.checked !== false;
  const firmwares = Array.isArray(selectedAppleDevice.firmwares) ? selectedAppleDevice.firmwares : [];
  const otas = Array.isArray(selectedAppleDevice.ota) ? selectedAppleDevice.ota : [];
  const applyFilter = (list) => list.filter((item) => safeAppleDownloadUrl(item.url || item.link) && (!signedOnly || item.signed === true))
    .sort((a, b) => String(b.releasedate || b.uploaddate || "").localeCompare(String(a.releasedate || a.uploaddate || "")));
  renderAppleFirmwaresInto("#appleIpswList", "#appleIpswCount", applyFilter(firmwares), "IPSW");
  renderAppleFirmwaresInto("#appleOtaList", "#appleOtaCount", applyFilter(otas), "OTA");
}

/* Xiaomi firmware browser: secure Worker metadata proxy, direct vendor CDN downloads. */
let xiaomiFirmwareInitialized = false;
let selectedXiaomiDevice = null;
let xiaomiDevicesCache = null;
let xiaomiFastbootCache = null;

function getFirmwareApiBase() {
  const configured = String(window.LILAX_CONFIG?.firmwareApiBase || "").trim();
  if (configured) return configured.replace(/\/+$/, "");
  const phoneEndpoint = String(window.LILAX_CONFIG?.phoneLookupEndpoint || "").trim();
  return phoneEndpoint ? phoneEndpoint.replace(/\/lookup\/?$/, "").replace(/\/+$/, "") : "";
}

async function xiaomiApi(path) {
  const base = getFirmwareApiBase();
  if (!base) throw new Error("The Cloudflare Worker URL is not configured yet. Set firmwareApiBase in config.js and deploy backend/worker.js. See docs/FIRMWARE-DOWNLOAD-SETUP.md.");
  return fetchJsonWithTimeout(`${base}${path}`, 25000);
}

function initXiaomiFirmware() {
  xiaomiFirmwareInitialized = true;
  $("#xiaomiSearchButton")?.addEventListener("click", searchXiaomiFirmware);
  $("#xiaomiDeviceQuery")?.addEventListener("keydown", (event) => { if (event.key === "Enter") searchXiaomiFirmware(); });
  $("#xiaomiClearSelection")?.addEventListener("click", () => {
    selectedXiaomiDevice = null;
    $("#xiaomiSelectedDevice").hidden = true;
    $("#xiaomiDeviceQuery").focus();
    searchXiaomiFirmware();
  });
  setFirmwareStatus("xiaomiFirmwareStatus", "Enter a device name or codename. Deploy the included Worker to enable Xiaomi's live catalogue.");
}

function normalizeSearchKey(value) { return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, ""); }

async function searchXiaomiFirmware() {
  const query = ($("#xiaomiDeviceQuery")?.value || "").trim();
  const type = $("#xiaomiPackageType")?.value || "recovery";
  const button = $("#xiaomiSearchButton");
  if (query.length < 2) {
    setFirmwareStatus("xiaomiFirmwareStatus", "Enter at least two characters, such as Redmi 12 5G or sky.", "warning");
    $("#xiaomiDeviceResults")?.replaceChildren();
    return;
  }
  if (button) { button.disabled = true; button.textContent = "Searching…"; }
  $("#xiaomiDeviceResults")?.replaceChildren();
  $("#xiaomiSelectedDevice").hidden = true;
  try {
    if (type === "fastboot") {
      setFirmwareStatus("xiaomiFirmwareStatus", "Searching the official Xiaomi Fastboot package catalogue…");
      if (!xiaomiFastbootCache) xiaomiFastbootCache = await xiaomiApi("/firmware/xiaomi/fastboot");
      const all = Array.isArray(xiaomiFastbootCache.packages) ? xiaomiFastbootCache.packages : [];
      const q = normalizeSearchKey(query);
      const matches = all.filter((item) => normalizeSearchKey(`${item.device} ${item.codename} ${item.region} ${item.package_name}`).includes(q)).slice(0, 40);
      renderXiaomiPackageCards(matches, "Fastboot");
      setFirmwareStatus("xiaomiFirmwareStatus", matches.length ? `${matches.length} matching Fastboot package${matches.length === 1 ? "" : "s"}. Download links point directly to Xiaomi's file servers.` : "No Fastboot packages matched. Try the device codename or a shorter model name.", matches.length ? "success" : "warning");
    } else {
      setFirmwareStatus("xiaomiFirmwareStatus", "Searching the official Xiaomi Community device catalogue…");
      if (!xiaomiDevicesCache) xiaomiDevicesCache = await xiaomiApi("/firmware/xiaomi/devices");
      const devices = Array.isArray(xiaomiDevicesCache.devices) ? xiaomiDevicesCache.devices : [];
      const q = normalizeSearchKey(query);
      const matches = devices.filter((item) => normalizeSearchKey(item.name).includes(q) || normalizeSearchKey(item.id).includes(q)).slice(0, 30);
      renderXiaomiDeviceResults(matches);
      setFirmwareStatus("xiaomiFirmwareStatus", matches.length ? `${matches.length} matching Xiaomi devices. Select the exact device to load available ROM ZIPs.` : "No Recovery ROM catalogue match. Try the official device name; for codenames, choose Fastboot ROM search.", matches.length ? "success" : "warning");
    }
  } catch (error) {
    setFirmwareStatus("xiaomiFirmwareStatus", `Xiaomi catalogue unavailable: ${error.message}`, "error");
  } finally {
    if (button) { button.disabled = false; button.innerHTML = 'Search ROMs <span>⌕</span>'; }
  }
}

function renderXiaomiDeviceResults(devices) {
  const container = $("#xiaomiDeviceResults");
  if (!container) return;
  container.replaceChildren();
  devices.forEach((device) => {
    if (!device.id) return;
    const button = document.createElement("button"); button.type = "button"; button.className = "firmware-device-option";
    const main = document.createElement("span"); main.className = "firmware-device-option-main";
    const title = document.createElement("b"); title.textContent = device.name || "Xiaomi device";
    const meta = document.createElement("small"); meta.textContent = `Xiaomi Community device ID: ${device.id}`;
    main.append(title, meta);
    const arrow = document.createElement("span"); arrow.className = "firmware-device-arrow"; arrow.textContent = "→";
    button.append(main, arrow);
    button.addEventListener("click", () => loadXiaomiDevice(device));
    container.append(button);
  });
}

async function loadXiaomiDevice(device) {
  selectedXiaomiDevice = device;
  setFirmwareStatus("xiaomiFirmwareStatus", `Loading ROM packages for ${device.name}…`);
  $("#xiaomiDeviceResults")?.replaceChildren();
  try {
    const data = await xiaomiApi(`/firmware/xiaomi/roms/${encodeURIComponent(device.id)}`);
    const roms = Array.isArray(data.roms) ? data.roms : [];
    $("#xiaomiSelectedName").textContent = device.name || "Xiaomi device";
    $("#xiaomiSelectedMeta").textContent = `Recovery / ROM ZIP packages · Xiaomi Community ID ${device.id}`;
    $("#xiaomiSelectedDevice").hidden = false;
    renderXiaomiPackageCards(roms, "Recovery / ROM ZIP");
    setFirmwareStatus("xiaomiFirmwareStatus", roms.length ? `${roms.length} official Recovery / ROM ZIP package${roms.length === 1 ? "" : "s"} found.` : "Xiaomi did not return a ROM ZIP for this device at the moment.", roms.length ? "success" : "warning");
  } catch (error) {
    setFirmwareStatus("xiaomiFirmwareStatus", `Could not load this device: ${error.message}`, "error");
  }
}

function renderXiaomiPackageCards(packages, label) {
  const container = label === "Fastboot" ? $("#xiaomiDeviceResults") : $("#xiaomiRomList");
  if (!container) return;
  container.replaceChildren();
  if (!packages.length) {
    const empty = document.createElement("p"); empty.className = "firmware-empty-state"; empty.textContent = "No direct firmware packages were returned for this search."; container.append(empty); return;
  }
  packages.forEach((item) => {
    const card = document.createElement("article"); card.className = "firmware-download-card";
    const top = document.createElement("div"); top.className = "firmware-download-top";
    const title = document.createElement("b"); title.textContent = item.version || item.package_name || item.filename || `${label} package`;
    const badge = document.createElement("span"); badge.className = "firmware-state-badge signed"; badge.textContent = item.region || item.branch || label.toUpperCase();
    top.append(title, badge);
    const meta = document.createElement("p");
    const metaParts = [item.device, item.codename ? `Codename: ${item.codename}` : "", item.method || "", item.region, item.branch, item.android ? `Android ${item.android}` : "", formatFileSize(item.size)];
    meta.textContent = metaParts.filter(Boolean).join(" · ");
    card.append(top, meta);
    if (item.filename) {
      const filename = document.createElement("small"); filename.className = "firmware-hash"; filename.textContent = item.filename; card.append(filename);
    }
    const url = safeXiaomiDownloadUrl(item.url || item.package_url || item.link || "");
    if (url) {
      const link = document.createElement("a"); link.className = "firmware-download-button"; link.href = url; link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = `Download ${label} ↓`; card.append(link);
    } else {
      const noLink = document.createElement("span"); noLink.className = "firmware-no-link"; noLink.textContent = "No verified Xiaomi CDN URL supplied"; card.append(noLink);
    }
    container.append(card);
  });
}

function safeXiaomiDownloadUrl(raw) {
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase();
    const trusted = host === "mi.com" || host.endsWith(".mi.com") || host === "miui.com" || host.endsWith(".miui.com") || host === "xiaomi.com" || host.endsWith(".xiaomi.com");
    return url.protocol === "https:" && trusted ? url.href : "";
  } catch { return ""; }
}

/* Live Massgrave documentation feed — read-only links, no local copy of URLs */
const UPSTREAM = {
  win11: "https://raw.githubusercontent.com/massgravel/massgrave.dev/main/docs/windows_11_links.md",
  win10: "https://raw.githubusercontent.com/massgravel/massgrave.dev/main/docs/windows_10_links.md",
  office: "https://raw.githubusercontent.com/massgravel/massgrave.dev/main/docs/office_c2r_links.md",
  intro: "https://raw.githubusercontent.com/massgravel/massgrave.dev/main/docs/intro.md"
};
const downloadData = { win11: [], win10: [], office: [] };
let downloadsLoaded = false;
let lastFeedSync = null;

async function fetchRaw(url) {
  const response = await fetch(`${url}?lilax=${Date.now()}`, { cache: "no-store", credentials: "omit" });
  if (!response.ok) throw new Error(`Upstream returned ${response.status}`);
  return response.text();
}

function getEdition(filename) {
  const value = filename.toLowerCase();
  if (value.includes("iot_enterprise")) return "iot";
  if (value.includes("business_editions")) return "business";
  if (value.includes("consumer_editions")) return "consumer";
  return "other";
}
function getVersion(filename) {
  const match = filename.match(/version_([0-9]+h[0-9]+)/i);
  return match ? match[1].toUpperCase() : "current";
}
function getVersionRank(version) {
  const match = version.match(/(\d+)H(\d+)/i);
  return match ? Number(match[1]) * 10 + Number(match[2]) : 0;
}
function inferBuild(markdown, position) {
  const before = markdown.slice(0, position);
  const matches = [...before.matchAll(/Build\s*-\s*([^\n\r]+)/gi)];
  return matches.length ? matches[matches.length - 1][1].replace(/[>*_]/g, "").trim() : "See upstream release notes";
}

function parseWindowsFeed(markdown, osVersion) {
  const results = [];
  const rowPattern = /^\|\s*([^|]+?)\s*\|\s*(x64|x86|arm64)\s*\|\s*\[([^\]]+\.iso)\]\((https?:\/\/[^)]+)\)\s*\|/gim;
  for (const match of markdown.matchAll(rowPattern)) {
    const filename = match[3].trim();
    const lowerName = filename.toLowerCase();
    if (!lowerName.includes(`windows_${osVersion}_`)) continue;
    const edition = getEdition(filename);
    if (edition === "other") continue;
    const version = getVersion(filename);
    const architecture = match[2].toLowerCase();
    results.push({
      language: match[1].trim(), architecture, filename,
      url: match[4].trim(), edition, version,
      build: inferBuild(markdown, match.index || 0),
      editionLabel: `${edition === "iot" ? "IoT Enterprise" : edition[0].toUpperCase() + edition.slice(1)} ${version}`
    });
  }
  const unique = new Map();
  results.forEach((entry) => unique.set(`${entry.filename}|${entry.url}`, entry));
  return [...unique.values()].sort((a, b) => getVersionRank(b.version) - getVersionRank(a.version));
}

function parseOfficeFeed(markdown) {
  const englishPosition = markdown.toLowerCase().indexOf("## english [en-us]");
  const region = markdown.slice(englishPosition >= 0 ? englishPosition : 0, (englishPosition >= 0 ? englishPosition : 0) + 90000);
  const products = [];
  const rowPattern = /^\|\s*\*\*([^*]+)\*\*\s*\|\s*([^|]+)\|([^\n]+)$/gim;
  for (const match of region.matchAll(rowPattern)) {
    const productId = match[1].trim();
    const apps = match[2].trim();
    const links = [...match[3].matchAll(/\[([^\]]*)\]\((https?:\/\/[^)]+)\)/g)].map((link) => ({ label: link[1].replace(/[❤️]/g, "").trim() || "Download", url: link[2].trim() }));
    if (links.length) products.push({ productId, apps, links });
    if (products.length >= 10) break;
  }
  return products;
}

function safeExternalLink(label, url, className = "resource-download") {
  const anchor = document.createElement("a");
  anchor.className = className;
  anchor.textContent = label;
  anchor.href = url;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  return anchor;
}

function fillLanguageSelect(os) {
  const editions = $(os === "win11" ? "#win11Edition" : "#win10Edition");
  const languages = $(os === "win11" ? "#win11Language" : "#win10Language");
  const architecture = $(os === "win11" ? "#win11Arch" : "#win10Arch");
  if (!editions || !languages || !architecture) return;
  const edition = editions.value;
  const entries = downloadData[os].filter((entry) => entry.edition === edition);
  const currentLanguage = languages.value || "English";
  const languageList = [...new Set(entries.map((entry) => entry.language))].sort((a, b) => a.localeCompare(b));
  languages.replaceChildren();
  languageList.forEach((language) => {
    const option = document.createElement("option"); option.value = language; option.textContent = language; languages.append(option);
  });
  languages.value = languageList.includes(currentLanguage) ? currentLanguage : languageList.includes("English") ? "English" : (languageList[0] || "");
  const archList = [...new Set(entries.filter((entry) => entry.language === languages.value).map((entry) => entry.architecture))].sort();
  const currentArch = architecture.value || "x64";
  architecture.replaceChildren();
  archList.forEach((arch) => {
    const option = document.createElement("option"); option.value = arch; option.textContent = arch.toUpperCase(); architecture.append(option);
  });
  architecture.value = archList.includes(currentArch) ? currentArch : archList.includes("x64") ? "x64" : (archList[0] || "");
}

function renderWindowsResource(os) {
  const card = $(os === "win11" ? "#win11ResourceCard" : "#win10ResourceCard");
  const editionSelect = $(os === "win11" ? "#win11Edition" : "#win10Edition");
  const languageSelect = $(os === "win11" ? "#win11Language" : "#win10Language");
  const archSelect = $(os === "win11" ? "#win11Arch" : "#win10Arch");
  if (!card || !editionSelect || !languageSelect || !archSelect) return;
  const matching = downloadData[os].filter((entry) => entry.edition === editionSelect.value);
  const chosen = matching.find((entry) => entry.language === languageSelect.value && entry.architecture === archSelect.value) ||
    matching.find((entry) => entry.language === "English" && entry.architecture === "x64") || matching[0];
  card.replaceChildren();
  const kicker = document.createElement("span"); kicker.className = "resource-kicker"; kicker.textContent = os === "win10" ? "ARCHIVED RELEASE · UPSTREAM LIVE" : "UPSTREAM LIVE · VERIFIED SOURCE TABLE";
  const heading = document.createElement("h4");
  const description = document.createElement("p");
  const actions = document.createElement("div"); actions.className = "resource-actions";
  card.append(kicker);
  if (!chosen) {
    heading.textContent = "No matching ISO was found";
    description.textContent = "Try another edition, language, or architecture, or open the upstream source page.";
    card.append(heading, description);
    return;
  }
  heading.textContent = `${os === "win11" ? "Windows 11" : "Windows 10"} ${chosen.editionLabel}`;
  description.textContent = `${chosen.build} · ${chosen.language} · ${chosen.architecture.toUpperCase()} · ${chosen.filename}`;
  actions.append(safeExternalLink("Download ISO ↗", chosen.url));
  actions.append(safeExternalLink("Open upstream guide ↗", os === "win11" ? "https://massgrave.dev/windows_11_links" : "https://massgrave.dev/windows_10_links", "resource-secondary"));
  card.append(heading, description, actions);
}

function renderOfficeResources() {
  const container = $("#officeLinks");
  if (!container) return;
  container.replaceChildren();
  const preferred = ["O365ProPlusRetail", "O365BusinessRetail", "O365AppsBasicRetail"];
  const products = [...downloadData.office].sort((a, b) => preferred.indexOf(a.productId) - preferred.indexOf(b.productId));
  if (!products.length) {
    const fallback = document.createElement("span"); fallback.className = "muted-copy"; fallback.textContent = "Office feed is temporarily unavailable. Use the upstream source page below."; container.append(fallback); return;
  }
  products.slice(0, 4).forEach((product) => {
    const row = document.createElement("div"); row.className = "office-link-row";
    const info = document.createElement("div");
    const title = document.createElement("b"); title.textContent = product.productId;
    const detail = document.createElement("small"); detail.textContent = product.apps;
    info.append(title, detail);
    const buttons = document.createElement("div"); buttons.className = "office-buttons";
    product.links.slice(0, 3).forEach((link, index) => {
      const label = index === 0 ? "Online x64" : index === 1 ? "Online x86" : "Offline image";
      buttons.append(safeExternalLink(label, link.url, ""));
    });
    row.append(info, buttons); container.append(row);
  });
}

function setFeedStatus(state, message, updated = "") {
  const dot = $("#feedDot");
  if (dot) dot.className = `feed-dot ${state}`;
  text("#feedStatus", message);
  text("#feedUpdated", updated);
}

async function syncDownloadFeeds() {
  const refreshButton = $("#refreshDownloads");
  if (refreshButton) { refreshButton.disabled = true; refreshButton.innerHTML = "<span>↻</span> Syncing…"; }
  setFeedStatus("", "Reading upstream documentation…", "LIVE FETCH");
  const tasks = [
    fetchRaw(UPSTREAM.win11).then((md) => { downloadData.win11 = parseWindowsFeed(md, "11"); }),
    fetchRaw(UPSTREAM.win10).then((md) => { downloadData.win10 = parseWindowsFeed(md, "10"); }),
    fetchRaw(UPSTREAM.office).then((md) => { downloadData.office = parseOfficeFeed(md); }),
    fetchRaw(UPSTREAM.intro).then((md) => {
      const release = md.match(/Latest Release:\s*(v[\d.]+)\s*\(([^)]+)\)/i);
      text("#masVersion", release ? `Latest project release: ${release[1]} · ${release[2]}` : "See upstream repository for current release details.");
    }).catch(() => text("#masVersion", "See upstream repository for current release details."))
  ];
  const results = await Promise.allSettled(tasks);
  const failed = results.filter((result) => result.status === "rejected").length;
  fillLanguageSelect("win11");
  fillLanguageSelect("win10");
  renderWindowsResource("win11");
  renderWindowsResource("win10");
  renderOfficeResources();
  lastFeedSync = new Date();
  const updateLabel = lastFeedSync.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (failed === 0 && downloadData.win11.length && downloadData.win10.length && downloadData.office.length) {
    setFeedStatus("good", "Connected · latest links loaded from Massgrave's public repository", `SYNCED ${updateLabel}`);
  } else {
    setFeedStatus(downloadData.win11.length || downloadData.office.length ? "good" : "bad", "Some upstream feeds could not be loaded. Use the source links below to view the latest files.", `CHECKED ${updateLabel}`);
  }
  downloadsLoaded = true;
  if (refreshButton) { refreshButton.disabled = false; refreshButton.innerHTML = "<span>↻</span> Sync now"; }
}

$("#refreshDownloads")?.addEventListener("click", syncDownloadFeeds);
["win11", "win10"].forEach((os) => {
  const edition = $(os === "win11" ? "#win11Edition" : "#win10Edition");
  const language = $(os === "win11" ? "#win11Language" : "#win10Language");
  const architecture = $(os === "win11" ? "#win11Arch" : "#win10Arch");
  edition?.addEventListener("change", () => { fillLanguageSelect(os); renderWindowsResource(os); });
  language?.addEventListener("change", () => {
    const availableArchs = [...new Set(downloadData[os].filter((entry) => entry.edition === edition.value && entry.language === language.value).map((entry) => entry.architecture))];
    const previousArch = architecture.value;
    architecture.replaceChildren();
    availableArchs.sort().forEach((arch) => { const option = document.createElement("option"); option.value = arch; option.textContent = arch.toUpperCase(); architecture.append(option); });
    architecture.value = availableArchs.includes(previousArch) ? previousArch : (availableArchs.includes("x64") ? "x64" : availableArchs[0]);
    renderWindowsResource(os);
  });
  architecture?.addEventListener("change", () => renderWindowsResource(os));
});

$$(".resource-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    const name = tab.dataset.resource;
    $$(".resource-tab").forEach((item) => {
      const selected = item === tab;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    $$(".resource-panel").forEach((panel) => {
      const selected = panel.id === `resource-${name}`;
      panel.classList.toggle("active", selected);
      panel.hidden = !selected;
    });
  });
});

/* Start lightweight diagnostics immediately; full upstream feed loads on demand. */
loadIpDetails();
// Refresh the upstream pages while the tab remains open, without storing a local copy.
setInterval(() => { if (downloadsLoaded && document.visibilityState === "visible") syncDownloadFeeds(); }, 30 * 60 * 1000);
