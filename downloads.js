(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const text = (selector, value) => { const node = $(selector); if (node) node.textContent = value; };

  const UPSTREAM = {
    win11: "https://raw.githubusercontent.com/massgravel/massgrave.dev/main/docs/windows_11_links.md",
    win10: "https://raw.githubusercontent.com/massgravel/massgrave.dev/main/docs/windows_10_links.md",
    office: "https://raw.githubusercontent.com/massgravel/massgrave.dev/main/docs/office_c2r_links.md"
  };
  const IPSW_API = "https://ipsw.info/api/v1";
  const downloadData = { win11: [], win10: [], office: [] };
  let downloadFeedLoaded = false;
  let downloadFeedBusy = false;
  let appleInitialized = false;
  let selectedAppleDevice = null;

  const timeoutFetch = async (url, timeoutMs = 25000, options = {}) => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal, cache: "no-store", credentials: "omit" });
      if (!response.ok) {
        let message = "";
        try { message = (await response.json())?.error || ""; } catch {}
        throw new Error(message || `HTTP ${response.status}`);
      }
      return response;
    } catch (error) {
      if (error.name === "AbortError") throw new Error("The source did not respond before the timeout. Please try again.");
      throw error;
    } finally { window.clearTimeout(timer); }
  };

  const setFeedStatus = (state, message, updated = "") => {
    const dot = $("#feedDot");
    if (dot) dot.className = `feed-dot ${state || ""}`.trim();
    text("#feedStatus", message);
    text("#feedUpdated", updated);
  };

  const getEdition = (filename) => {
    const value = filename.toLowerCase();
    if (value.includes("iot_enterprise")) return "iot";
    if (value.includes("business_editions")) return "business";
    if (value.includes("consumer_editions")) return "consumer";
    return "other";
  };
  const getVersion = (filename) => {
    const match = filename.match(/version_([0-9]+h[0-9]+)/i);
    return match ? match[1].toUpperCase() : "current";
  };
  const versionRank = (version) => {
    const match = String(version).match(/(\d+)H(\d+)/i);
    return match ? Number(match[1]) * 100 + Number(match[2]) : 0;
  };
  const inferBuild = (markdown, position) => {
    const preceding = markdown.slice(0, position);
    const matches = [...preceding.matchAll(/Build\s*-\s*([^\r\n]+)/gi)];
    return matches.length ? matches[matches.length - 1][1].replace(/[>*_]/g, "").trim() : "See upstream release notes";
  };

  function parseWindowsFeed(markdown, osVersion) {
    const results = [];
    // Upstream table format: | Language | Arch | [filename.iso](https://source/file) |
    const rowPattern = /^\|\s*([^|]+?)\s*\|\s*(x64|x86|arm64)\s*\|\s*\[([^\]]+\.iso)\]\((https?:\/\/[^)]+)\)\s*\|/gim;
    for (const match of markdown.matchAll(rowPattern)) {
      const filename = match[3].trim();
      const lowerName = filename.toLowerCase();
      if (!lowerName.includes(`windows_${osVersion}_`)) continue;
      const edition = getEdition(filename);
      if (edition === "other") continue;
      results.push({
        language: match[1].trim(), architecture: match[2].toLowerCase(), filename,
        url: match[4].trim(), edition, version: getVersion(filename),
        build: inferBuild(markdown, match.index || 0)
      });
    }
    const unique = new Map();
    results.forEach((entry) => unique.set(`${entry.filename}|${entry.url}`, entry));
    return [...unique.values()].sort((a, b) => versionRank(b.version) - versionRank(a.version));
  }

  function parseOfficeFeed(markdown) {
    const lower = markdown.toLowerCase();
    const englishPosition = lower.indexOf("## english [en-us]");
    const region = markdown.slice(englishPosition >= 0 ? englishPosition : 0, (englishPosition >= 0 ? englishPosition : 0) + 120000);
    const products = [];
    const rowPattern = /^\|\s*\*\*([^*]+)\*\*\s*\|\s*([^|]+)\|([^\r\n]+)$/gim;
    for (const match of region.matchAll(rowPattern)) {
      const productId = match[1].trim();
      const apps = match[2].trim();
      const links = [...match[3].matchAll(/\[([^\]]*)\]\((https?:\/\/[^)]+)\)/g)]
        .map((link) => ({ label: link[1].replace(/[❤️]/g, "").trim() || "Download", url: link[2].trim() }));
      if (links.length) products.push({ productId, apps, links });
      if (products.length >= 30) break;
    }
    return products;
  }

  function addOption(select, value, label) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    select.append(option);
  }

  function updateWindowsSelectors(os, preferred = {}) {
    const editionSelect = $(`#${os}Edition`);
    const versionSelect = $(`#${os}Version`);
    const languageSelect = $(`#${os}Language`);
    const archSelect = $(`#${os}Arch`);
    if (!editionSelect || !versionSelect || !languageSelect || !archSelect) return;

    const entriesForEdition = downloadData[os].filter((entry) => entry.edition === editionSelect.value);
    const versions = [...new Set(entriesForEdition.map((entry) => entry.version))]
      .sort((a, b) => versionRank(b) - versionRank(a) || b.localeCompare(a));
    const keepVersion = preferred.version || versionSelect.value;
    versionSelect.replaceChildren();
    versions.forEach((version) => {
      const sample = entriesForEdition.find((entry) => entry.version === version);
      const buildSuffix = sample?.build && sample.build !== "See upstream release notes" ? ` · ${sample.build}` : "";
      addOption(versionSelect, version, `${version}${buildSuffix}`);
    });
    if (!versions.length) addOption(versionSelect, "", "No releases available");
    versionSelect.value = versions.includes(keepVersion) ? keepVersion : (versions[0] || "");

    const scoped = entriesForEdition.filter((entry) => !versionSelect.value || entry.version === versionSelect.value);
    const keepLanguage = preferred.language || languageSelect.value || "English";
    const languages = [...new Set(scoped.map((entry) => entry.language))].sort((a, b) => a.localeCompare(b));
    languageSelect.replaceChildren();
    languages.forEach((language) => addOption(languageSelect, language, language));
    if (!languages.length) addOption(languageSelect, "", "No languages");
    languageSelect.value = languages.includes(keepLanguage) ? keepLanguage : languages.includes("English") ? "English" : (languages[0] || "");

    const archs = [...new Set(scoped.filter((entry) => entry.language === languageSelect.value).map((entry) => entry.architecture))].sort();
    const keepArch = preferred.architecture || archSelect.value || "x64";
    archSelect.replaceChildren();
    archs.forEach((arch) => addOption(archSelect, arch, arch.toUpperCase()));
    if (!archs.length) addOption(archSelect, "", "—");
    archSelect.value = archs.includes(keepArch) ? keepArch : archs.includes("x64") ? "x64" : (archs[0] || "");
    renderWindowsResource(os);
  }

  function makeExternalLink(label, url, className = "resource-download") {
    const link = document.createElement("a");
    link.className = className;
    link.textContent = label;
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  }

  function renderWindowsResource(os) {
    const card = $(`#${os}ResourceCard`);
    const editionSelect = $(`#${os}Edition`);
    const versionSelect = $(`#${os}Version`);
    const languageSelect = $(`#${os}Language`);
    const archSelect = $(`#${os}Arch`);
    if (!card || !editionSelect || !versionSelect || !languageSelect || !archSelect) return;

    const selectedEdition = editionSelect.value;
    const selectedVersion = versionSelect.value;
    const selectedLanguage = languageSelect.value;
    const selectedArch = archSelect.value;
    const matching = downloadData[os].filter((entry) => entry.edition === selectedEdition && (!selectedVersion || entry.version === selectedVersion));
    const chosen = matching.find((entry) => entry.language === selectedLanguage && entry.architecture === selectedArch);
    card.replaceChildren();
    const kicker = document.createElement("span");
    kicker.className = "resource-kicker";
    kicker.textContent = os === "win10" ? "ARCHIVED RELEASE · UPSTREAM LIVE" : "UPSTREAM LIVE · VERIFIED SOURCE TABLE";
    const heading = document.createElement("h4");
    const description = document.createElement("p");
    card.append(kicker);

    if (!chosen) {
      heading.textContent = "No matching ISO was found";
      description.textContent = "Choose another edition, version, language or architecture, or open the upstream source guide below.";
      card.append(heading, description);
      return;
    }
    const editionLabel = selectedEdition === "iot" ? "IoT Enterprise" : selectedEdition === "business" ? "Business" : "Consumer";
    heading.textContent = `Windows ${os === "win11" ? "11" : "10"} ${editionLabel} · ${chosen.version}`;
    description.textContent = `${chosen.build} · ${chosen.language} · ${chosen.architecture.toUpperCase()} · ${chosen.filename}`;
    const actions = document.createElement("div");
    actions.className = "resource-actions";
    actions.append(makeExternalLink("Download ISO ↗", chosen.url));
    actions.append(makeExternalLink("Upstream guide ↗", os === "win11" ? "https://massgrave.dev/windows_11_links" : "https://massgrave.dev/windows_10_links", "resource-secondary"));
    card.append(heading, description, actions);
  }

  function renderOfficeResources() {
    const container = $("#officeLinks");
    if (!container) return;
    container.replaceChildren();
    const products = [...downloadData.office];
    const preferred = ["O365ProPlusRetail", "O365BusinessRetail", "O365AppsBasicRetail", "ProPlus2024Retail", "ProPlus2021Retail"];
    products.sort((a, b) => {
      const ai = preferred.indexOf(a.productId); const bi = preferred.indexOf(b.productId);
      return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi) || a.productId.localeCompare(b.productId);
    });
    if (!products.length) {
      const empty = document.createElement("p");
      empty.className = "firmware-empty-state";
      empty.textContent = "Office feed is unavailable. Use the upstream Office source link below to view the current installers.";
      container.append(empty);
      return;
    }
    products.slice(0, 12).forEach((product) => {
      const row = document.createElement("div"); row.className = "office-link-row";
      const info = document.createElement("div");
      const title = document.createElement("b"); title.textContent = product.productId;
      const detail = document.createElement("small"); detail.textContent = product.apps;
      info.append(title, detail);
      const buttons = document.createElement("div"); buttons.className = "office-buttons";
      const labels = ["Online x64", "Online x86", "Offline image"];
      product.links.slice(0, 3).forEach((link, index) => buttons.append(makeExternalLink(labels[index] || link.label, link.url, "")));
      row.append(info, buttons); container.append(row);
    });
  }

  async function syncDownloadFeeds() {
    if (downloadFeedBusy) return;
    downloadFeedBusy = true;
    const refresh = $("#refreshDownloads");
    if (refresh) { refresh.disabled = true; refresh.textContent = "Syncing…"; }
    setFeedStatus("", "Connecting to official upstream documentation…", "LIVE FETCH");
    const tasks = [
      timeoutFetch(`${UPSTREAM.win11}?lilax=${Date.now()}`).then((r) => r.text()).then((md) => { downloadData.win11 = parseWindowsFeed(md, "11"); }),
      timeoutFetch(`${UPSTREAM.win10}?lilax=${Date.now()}`).then((r) => r.text()).then((md) => { downloadData.win10 = parseWindowsFeed(md, "10"); }),
      timeoutFetch(`${UPSTREAM.office}?lilax=${Date.now()}`).then((r) => r.text()).then((md) => { downloadData.office = parseOfficeFeed(md); })
    ];
    const results = await Promise.allSettled(tasks);
    const failed = results.filter((result) => result.status === "rejected").length;
    updateWindowsSelectors("win11");
    updateWindowsSelectors("win10");
    renderOfficeResources();
    const stamp = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const totalWindows = downloadData.win11.length + downloadData.win10.length;
    if (failed === 0 && totalWindows > 0 && downloadData.office.length > 0) {
      setFeedStatus("good", `Connected · ${downloadData.win11.length} Windows 11 and ${downloadData.win10.length} Windows 10 ISO options loaded`, `SYNCED ${stamp}`);
    } else if (totalWindows > 0 || downloadData.office.length > 0) {
      setFeedStatus("good", "Partially connected · some upstream feeds could not be reached. Check each category's source link.", `CHECKED ${stamp}`);
    } else {
      setFeedStatus("bad", "Could not load the upstream feeds. Check your connection or open the source links below.", `FAILED ${stamp}`);
    }
    downloadFeedLoaded = true;
    downloadFeedBusy = false;
    if (refresh) { refresh.disabled = false; refresh.textContent = "↻ Sync now"; }
  }

  // Windows selectors and tab navigation.
  $$(".resource-tab").forEach((tab) => tab.addEventListener("click", () => {
    const name = tab.dataset.resource;
    $$(".resource-tab").forEach((item) => {
      const selected = item === tab;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-selected", String(selected));
    });
    $$(".resource-panel").forEach((panel) => {
      const selected = panel.id === `resource-${name}`;
      panel.hidden = !selected;
      panel.classList.toggle("active", selected);
    });
  }));
  ["win11", "win10"].forEach((os) => {
    $(`#${os}Edition`)?.addEventListener("change", () => updateWindowsSelectors(os, { version: "", language: "English", architecture: "x64" }));
    $(`#${os}Version`)?.addEventListener("change", () => updateWindowsSelectors(os, { version: $(`#${os}Version`).value }));
    $(`#${os}Language`)?.addEventListener("change", () => updateWindowsSelectors(os, { version: $(`#${os}Version`).value, language: $(`#${os}Language`).value }));
    $(`#${os}Arch`)?.addEventListener("change", () => renderWindowsResource(os));
  });
  $("#refreshDownloads")?.addEventListener("click", syncDownloadFeeds);

  // Apple catalogue: CORS-enabled, no-key metadata API. File bytes remain on Apple's CDN.
  async function fetchAppleJson(url) {
    const response = await timeoutFetch(url, 20000, { headers: { Accept: "application/json" } });
    return response.json();
  }
  function appleStatus(message, state = "info") {
    const status = $("#appleFirmwareStatus");
    if (status) { status.textContent = message; status.dataset.state = state; }
  }
  function safeAppleDownloadUrl(raw) {
    try {
      const url = new URL(raw);
      const host = url.hostname.toLowerCase();
      return url.protocol === "https:" && (host === "apple.com" || host.endsWith(".apple.com") || host.endsWith(".cdn-apple.com")) ? url.href : "";
    } catch { return ""; }
  }
  function productFamilyName(type) {
    return ({ AppleTV: "Apple TV", AudioAccessory: "HomePod", RealityDevice: "Apple Vision", Watch: "Apple Watch", iPod: "iPod touch" })[type] || type || "Apple device";
  }
  function initAppleFirmware() {
    if (appleInitialized) return;
    appleInitialized = true;
    $("#appleSearchButton")?.addEventListener("click", searchAppleDevices);
    $("#appleDeviceQuery")?.addEventListener("keydown", (event) => { if (event.key === "Enter") searchAppleDevices(); });
    $("#appleFamily")?.addEventListener("change", searchAppleDevices);
    $("#appleSignedOnly")?.addEventListener("change", renderSelectedAppleFirmwares);
    $("#appleVersionFilter")?.addEventListener("change", renderSelectedAppleFirmwares);
    $("#appleClearSelection")?.addEventListener("click", () => {
      selectedAppleDevice = null;
      $("#appleSelectedDevice").hidden = true;
      $("#appleDeviceQuery")?.focus();
      appleStatus("Search for another device or choose a family.");
    });
  }
  async function searchAppleDevices() {
    const button = $("#appleSearchButton");
    const query = ($("#appleDeviceQuery")?.value || "").trim();
    const family = $("#appleFamily")?.value || "";
    if (query.length < 2 && !family) {
      appleStatus("Enter at least two characters or choose a device family.", "warning");
      $("#appleDeviceResults")?.replaceChildren();
      return;
    }
    if (button) { button.disabled = true; button.textContent = "Searching…"; }
    appleStatus("Searching the live Apple device catalogue…");
    $("#appleDeviceResults")?.replaceChildren();
    $("#appleSelectedDevice").hidden = true;
    try {
      const endpoint = query.length >= 2
        ? `${IPSW_API}/search?q=${encodeURIComponent(query)}`
        : `${IPSW_API}/devices?format=full&type=${encodeURIComponent(family)}`;
      let devices = await fetchAppleJson(endpoint);
      if (!Array.isArray(devices)) devices = [];
      if (family) devices = devices.filter((device) => device.product_type === family);
      devices = devices.slice(0, 40);
      renderAppleDeviceResults(devices);
      appleStatus(devices.length ? `${devices.length} matching devices. Select your exact model to load firmware versions.` : "No matching devices were found. Try a model identifier, a shorter name, or another family.", devices.length ? "success" : "warning");
    } catch (error) {
      appleStatus(`Apple catalogue unavailable: ${error.message}`, "error");
    } finally {
      if (button) { button.disabled = false; button.textContent = "Find device ↗"; }
    }
  }
  function renderAppleDeviceResults(devices) {
    const container = $("#appleDeviceResults");
    if (!container) return;
    container.replaceChildren();
    devices.forEach((device) => {
      const identifier = String(device.identifier || "");
      if (!identifier) return;
      const button = document.createElement("button"); button.type = "button"; button.className = "firmware-device-option";
      const main = document.createElement("span"); main.className = "firmware-device-option-main";
      const title = document.createElement("b"); title.textContent = String(device.name || identifier);
      const detail = document.createElement("small");
      const models = Array.isArray(device.models) && device.models.length ? ` · ${device.models.slice(0, 2).join(", ")}` : "";
      detail.textContent = `${productFamilyName(device.product_type)} · ${identifier}${models}`;
      main.append(title, detail);
      const arrow = document.createElement("span"); arrow.className = "firmware-device-arrow"; arrow.textContent = "→";
      button.append(main, arrow);
      button.addEventListener("click", () => loadAppleDevice(identifier, String(device.name || identifier)));
      container.append(button);
    });
  }
  async function loadAppleDevice(identifier, fallbackName) {
    appleStatus(`Loading firmware catalogue for ${fallbackName}…`);
    $("#appleDeviceResults")?.replaceChildren();
    try {
      const data = await fetchAppleJson(`${IPSW_API}/device/${encodeURIComponent(identifier)}`);
      selectedAppleDevice = data;
      $("#appleSelectedName").textContent = data.name || fallbackName;
      const models = Array.isArray(data.models) && data.models.length ? ` · Models: ${data.models.join(", ")}` : "";
      $("#appleSelectedMeta").textContent = `${productFamilyName(data.product_type)} · ${data.identifier || identifier}${models}`;
      $("#appleSelectedDevice").hidden = false;
      populateAppleVersionFilter();
      renderSelectedAppleFirmwares();
      appleStatus("Firmware loaded. Choose a version and download IPSW or OTA packages from Apple's CDN.", "success");
    } catch (error) {
      appleStatus(`Could not load firmware for this device: ${error.message}`, "error");
    }
  }
  function formatFileSize(value) {
    const bytes = Number(value);
    if (!Number.isFinite(bytes) || bytes <= 0) return "Size not supplied";
    const units = ["B", "KB", "MB", "GB", "TB"];
    const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return `${(bytes / Math.pow(1024, index)).toFixed(index > 1 ? 2 : 1)} ${units[index]}`;
  }
  function populateAppleVersionFilter() {
    const select = $("#appleVersionFilter");
    if (!select || !selectedAppleDevice) return;
    const current = select.value;
    const entries = [
      ...(Array.isArray(selectedAppleDevice.firmwares) ? selectedAppleDevice.firmwares : []),
      ...(Array.isArray(selectedAppleDevice.ota) ? selectedAppleDevice.ota : [])
    ];
    const versions = [...new Set(entries.map((entry) => String(entry.version || "").trim()).filter(Boolean))]
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    select.replaceChildren();
    addOption(select, "", "All versions");
    versions.forEach((version) => addOption(select, version, version));
    select.value = versions.includes(current) ? current : "";
  }
  function createFirmwareCard(entry, typeLabel) {
    const card = document.createElement("article"); card.className = "firmware-download-card";
    const heading = document.createElement("h5"); heading.textContent = `${entry.version || "Unknown version"}${entry.buildid ? ` · ${entry.buildid}` : ""}`;
    const signed = entry.signed === true ? "SIGNED" : entry.signed === false ? "UNSIGNED" : "SIGNING UNKNOWN";
    const state = document.createElement("span"); state.className = `firmware-state${entry.signed === true ? " signed" : entry.signed === false ? " unsigned" : ""}`; state.textContent = signed;
    const meta = document.createElement("p");
    const date = entry.releasedate || entry.uploaddate || "Release date unavailable";
    meta.textContent = `${typeLabel} · ${date} · ${formatFileSize(entry.filesize)}`;
    card.append(heading, state, meta);
    const hash = entry.sha256sum || entry.sha1sum || entry.md5sum;
    if (hash) {
      const hashNode = document.createElement("small");
      hashNode.textContent = `${entry.sha256sum ? "SHA-256" : entry.sha1sum ? "SHA-1" : "MD5"}: ${hash}`;
      card.append(hashNode);
    }
    const url = safeAppleDownloadUrl(entry.url || entry.link || "");
    if (url) card.append(makeAppleDownloadLink(url, typeLabel));
    else { const unavailable = document.createElement("small"); unavailable.textContent = "No verified Apple CDN URL was supplied."; card.append(unavailable); }
    return card;
  }
  function makeAppleDownloadLink(url, label) {
    const link = document.createElement("a");
    link.className = "firmware-download-button";
    link.href = url; link.target = "_blank"; link.rel = "noopener noreferrer";
    link.textContent = `Download ${label} ↓`;
    return link;
  }
  function renderAppleList(containerSelector, countSelector, entries, label) {
    const container = $(containerSelector); const count = $(countSelector);
    if (!container) return;
    container.replaceChildren();
    if (count) count.textContent = `${entries.length} available`;
    if (!entries.length) {
      const empty = document.createElement("p"); empty.className = "firmware-empty-state";
      empty.textContent = "No packages match the selected version and signing filters.";
      container.append(empty); return;
    }
    entries.forEach((entry) => container.append(createFirmwareCard(entry, label)));
  }
  function renderSelectedAppleFirmwares() {
    if (!selectedAppleDevice) return;
    const signedOnly = $("#appleSignedOnly")?.checked !== false;
    const version = $("#appleVersionFilter")?.value || "";
    const filter = (items) => items.filter((item) => {
      const url = safeAppleDownloadUrl(item.url || item.link || "");
      return url && (!signedOnly || item.signed === true) && (!version || String(item.version || "") === version);
    }).sort((a, b) => String(b.releasedate || b.uploaddate || "").localeCompare(String(a.releasedate || a.uploaddate || "")));
    const firmwares = Array.isArray(selectedAppleDevice.firmwares) ? selectedAppleDevice.firmwares : [];
    const ota = Array.isArray(selectedAppleDevice.ota) ? selectedAppleDevice.ota : [];
    renderAppleList("#appleIpswList", "#appleIpswCount", filter(firmwares), "IPSW");
    renderAppleList("#appleOtaList", "#appleOtaCount", filter(ota), "OTA");
  }

  function routeCheck() {
    const route = (location.hash || "#/home").replace(/^#/, "");
    if (route === "/windows" && !downloadFeedLoaded) syncDownloadFeeds();
    if (route === "/apple") initAppleFirmware();
  }
  window.addEventListener("hashchange", routeCheck);
  window.addEventListener("DOMContentLoaded", routeCheck, { once: true });
  if (document.readyState !== "loading") routeCheck();
  window.setInterval(() => {
    if (downloadFeedLoaded && !document.hidden && (location.hash || "#/home") === "#/windows") syncDownloadFeeds();
  }, 30 * 60 * 1000);
})();
