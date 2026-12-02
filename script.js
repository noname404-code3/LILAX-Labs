/* LILAX Labs — browser tools and live upstream resource feeds */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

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

/* Unknown Finder — local format check + official provider handoff.
   No phone number is sent to LILAX or queried against an unofficial endpoint. */
const unknownNumberInput = $("#unknownNumber");
const unknownStatus = $("#unknownStatus");
const validateUnknownButton = $("#validateUnknown");
const copyUnknownButton = $("#copyUnknown");
const openTruecallerLink = $("#openTruecaller");
let normalizedUnknownNumber = "";

function setUnknownStatus(message, state = "info") {
  if (!unknownStatus) return;
  unknownStatus.textContent = message;
  unknownStatus.dataset.state = state;
}

function parseInternationalPhoneNumber(value) {
  const input = String(value || "").trim();
  if (!input) return { ok: false, message: "Enter a phone number first." };
  if (!input.startsWith("+")) {
    return { ok: false, message: "Add the international +country code first, for example +94 77 123 4567." };
  }
  if (!/^\+[0-9\s().-]+$/.test(input)) {
    return { ok: false, message: "Use digits, spaces, brackets, dots, or hyphens only." };
  }
  const digits = input.replace(/\D/g, "");
  if (!/^[1-9][0-9]{6,14}$/.test(digits)) {
    return { ok: false, message: "The number must contain 7–15 digits after + and cannot start with zero." };
  }
  return { ok: true, number: `+${digits}` };
}

function resetUnknownFinder() {
  normalizedUnknownNumber = "";
  unknownNumberInput?.removeAttribute("aria-invalid");
  if (copyUnknownButton) copyUnknownButton.disabled = true;
  if (openTruecallerLink) {
    openTruecallerLink.classList.add("is-disabled");
    openTruecallerLink.setAttribute("aria-disabled", "true");
    openTruecallerLink.setAttribute("tabindex", "-1");
  }
  setUnknownStatus("Number changed. Check the format again before continuing.");
}

if (unknownNumberInput && validateUnknownButton && copyUnknownButton && openTruecallerLink) {
  unknownNumberInput.addEventListener("input", resetUnknownFinder);

  validateUnknownButton.addEventListener("click", () => {
    const result = parseInternationalPhoneNumber(unknownNumberInput.value);
    if (!result.ok) {
      normalizedUnknownNumber = "";
      copyUnknownButton.disabled = true;
      openTruecallerLink.classList.add("is-disabled");
      openTruecallerLink.setAttribute("aria-disabled", "true");
      openTruecallerLink.setAttribute("tabindex", "-1");
      setUnknownStatus(result.message, "error");
      unknownNumberInput.setAttribute("aria-invalid", "true");
      return;
    }

    normalizedUnknownNumber = result.number;
    unknownNumberInput.value = result.number;
    unknownNumberInput.setAttribute("aria-invalid", "false");
    copyUnknownButton.disabled = false;
    openTruecallerLink.classList.remove("is-disabled");
    openTruecallerLink.setAttribute("aria-disabled", "false");
    openTruecallerLink.removeAttribute("tabindex");
    setUnknownStatus(`Format looks valid: ${result.number}. This checks formatting only; Truecaller will perform the actual lookup.`, "success");
  });

  copyUnknownButton.addEventListener("click", async () => {
    if (!normalizedUnknownNumber) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
      await navigator.clipboard.writeText(normalizedUnknownNumber);
      setUnknownStatus(`Copied ${normalizedUnknownNumber}. Paste it into Truecaller's search box.`, "success");
    } catch {
      setUnknownStatus("Clipboard access was blocked. Select the normalized number in the field and copy it manually.", "error");
      unknownNumberInput.focus();
      unknownNumberInput.select();
    }
  });

  openTruecallerLink.addEventListener("click", async (event) => {
    if (!normalizedUnknownNumber) {
      event.preventDefault();
      setUnknownStatus("Check the number format before opening Truecaller.", "error");
      return;
    }
    // The anchor opens the official page synchronously; clipboard copy is a convenience only.
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
      await navigator.clipboard.writeText(normalizedUnknownNumber);
      setUnknownStatus("Truecaller opened in a new tab. Your number was copied; paste it into the official search box.", "success");
    } catch {
      setUnknownStatus("Truecaller opened in a new tab. Copy the number above and paste it into the official search box.", "info");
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

/* Browser-based connection test using Cloudflare's public speed-test endpoints */
const SPEED_BASE = "https://speed.cloudflare.com";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const GAUGE_VISIBLE_LENGTH = 485;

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

async function measurePing() {
  const values = [];
  for (let index = 0; index < 7; index += 1) {
    const started = performance.now();
    const response = await fetch(`${SPEED_BASE}/__down?bytes=1&lilax=${Date.now()}-${index}`, { cache: "no-store", credentials: "omit" });
    if (!response.ok) throw new Error(`Ping probe failed (${response.status})`);
    await response.arrayBuffer();
    const elapsed = performance.now() - started;
    values.push(elapsed);
    updateSpeedGauge(elapsed, "ms", "ping");
    setSpeedProgress(5 + ((index + 1) / 7) * 17, "Measuring ping");
    await sleep(90);
  }
  const ping = median(values);
  const differences = values.slice(1).map((value, index) => Math.abs(value - values[index]));
  const jitter = differences.reduce((sum, value) => sum + value, 0) / Math.max(1, differences.length);
  return { ping, jitter };
}

async function measureDownload() {
  const bytes = 12 * 1024 * 1024;
  const started = performance.now();
  const response = await fetch(`${SPEED_BASE}/__down?bytes=${bytes}&lilax=${Date.now()}`, { cache: "no-store", credentials: "omit" });
  if (!response.ok) throw new Error(`Download test failed (${response.status})`);

  let received = 0;
  let lastPaint = started;
  if (response.body?.getReader) {
    const reader = response.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      const now = performance.now();
      if (now - lastPaint >= 100) {
        const seconds = Math.max((now - started) / 1000, 0.001);
        const liveMbps = (received * 8) / seconds / 1_000_000;
        updateSpeedGauge(liveMbps, "Mbps", "download");
        setSpeedProgress(28 + (received / bytes) * 39, "Live download speed");
        text("#speedStatus", `Downloading… ${Math.min(100, (received / bytes) * 100).toFixed(0)}%`);
        lastPaint = now;
      }
    }
  } else {
    const body = await response.arrayBuffer();
    received = body.byteLength;
  }
  const seconds = Math.max((performance.now() - started) / 1000, 0.001);
  return (received * 8) / seconds / 1_000_000;
}

async function measureUpload() {
  const bytes = 5 * 1024 * 1024;
  const payload = new Uint8Array(bytes);
  const started = performance.now();
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${SPEED_BASE}/__up?lilax=${Date.now()}`, true);
    xhr.responseType = "arraybuffer";
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    xhr.upload.addEventListener("progress", (event) => {
      if (!event.lengthComputable) return;
      const seconds = Math.max((performance.now() - started) / 1000, 0.001);
      const liveMbps = (event.loaded * 8) / seconds / 1_000_000;
      updateSpeedGauge(liveMbps, "Mbps", "upload");
      setSpeedProgress(68 + (event.loaded / event.total) * 30, "Live upload speed");
      text("#speedStatus", `Uploading… ${Math.min(100, (event.loaded / event.total) * 100).toFixed(0)}%`);
    });
    xhr.addEventListener("load", () => {
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(`Upload test failed (${xhr.status})`));
        return;
      }
      const seconds = Math.max((performance.now() - started) / 1000, 0.001);
      resolve((bytes * 8) / seconds / 1_000_000);
    });
    xhr.addEventListener("error", () => reject(new Error("Upload request failed. Check network or browser CORS permissions.")));
    xhr.addEventListener("abort", () => reject(new Error("Upload test was cancelled.")));
    xhr.send(payload);
  });
}

async function runSpeedTest() {
  const button = $("#startSpeedTest");
  if (!button || button.disabled) return;
  button.disabled = true;
  button.innerHTML = '<span class="start-icon">…</span><span>Testing…</span>';
  text("#speedStatus", "Connecting to the nearest Cloudflare test endpoint…");
  ["#pingResult", "#jitterResult", "#downloadResult", "#uploadResult"].forEach((selector) => text(selector, "—"));
  updateSpeedGauge(0, "Mbps", "download");
  setSpeedProgress(0, "Starting test");
  try {
    setSpeedProgress(0, "Measuring ping");
    const { ping, jitter } = await measurePing();
    setMetric("#pingResult", ping, "ms");
    setMetric("#jitterResult", jitter, "ms");
    updateSpeedGauge(ping, "ms", "ping");
    text("#speedStatus", "Ping measured. Testing live download throughput…");
    setSpeedProgress(28, "Testing download");
    const download = await measureDownload();
    setMetric("#downloadResult", download, "Mbps");
    updateSpeedGauge(download, "Mbps", "download");
    text("#speedStatus", "Download complete. Testing live upload throughput…");
    setSpeedProgress(68, "Testing upload");
    const upload = await measureUpload();
    setMetric("#uploadResult", upload, "Mbps");
    updateSpeedGauge(upload, "Mbps", "upload");
    setSpeedProgress(100, "Test complete");
    text("#speedStatus", `Completed ${new Date().toLocaleTimeString()}. Download ${formatMetric(download)} Mbps · upload ${formatMetric(upload)} Mbps.`);
  } catch (error) {
    text("#speedStatus", `Test could not finish: ${error.message}. A browser extension, network policy, or endpoint issue may be blocking the test.`);
    setSpeedProgress(0, "Test unavailable");
    updateSpeedGauge(0, "", "download");
    text("#speedMainValue", "ERR");
  } finally {
    button.disabled = false;
    button.innerHTML = '<span class="start-icon">▶</span><span>Run again</span>';
  }
}
$("#startSpeedTest")?.addEventListener("click", runSpeedTest);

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
