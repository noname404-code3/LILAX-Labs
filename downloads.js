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
  const IPSW_BETA_API = "https://beta-api.ipswdl.com/api";
  const IPSWDL_API = "https://api.ipswdl.com";
  const downloadData = { win11: [], win10: [], office: [] };
  let downloadFeedLoaded = false;
  let downloadFeedBusy = false;
  let appleInitialized = false;
  let selectedAppleDevice = null;
  let selectedAppleChannel = "all";
  let selectedAppleIdentifier = "";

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

  // Apple catalogue: stable + archived history from IPSW.info, beta metadata from IPSWDL.
  // Firmware binaries remain on Apple's CDN; LILAX does not proxy or host them.
  async function fetchAppleJson(url) {
    const response = await timeoutFetch(url, 25000, { headers: { Accept: "application/json" } });
    return response.json();
  }
  function appleStatus(message, state = "info") {
    const status = $("#appleFirmwareStatus");
    if (status) { status.textContent = message; status.dataset.state = state; }
  }
  function appleBetaStatus(message, state = "info") {
    const status = $("#appleBetaStatus");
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
    $$("[data-apple-channel]").forEach((button) => button.addEventListener("click", () => {
      selectedAppleChannel = button.dataset.appleChannel || "all";
      $$("[data-apple-channel]").forEach((item) => {
        const active = item === button;
        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      renderSelectedAppleFirmwares();
    }));
    $("#appleClearSelection")?.addEventListener("click", () => {
      selectedAppleDevice = null;
      selectedAppleIdentifier = "";
      $("#appleSelectedDevice").hidden = true;
      $("#appleDeviceQuery")?.focus();
      appleStatus("Search for another device or choose a family.");
      appleBetaStatus("Beta catalogue loads after a device is selected.");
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
    selectedAppleDevice = null;
    selectedAppleIdentifier = "";
    try {
      const endpoint = query.length >= 2
        ? `${IPSW_API}/search?q=${encodeURIComponent(query)}`
        : `${IPSW_API}/devices?format=full&type=${encodeURIComponent(family)}`;
      let devices = await fetchAppleJson(endpoint);
      if (!Array.isArray(devices)) devices = [];
      if (family) devices = devices.filter((device) => device.product_type === family);
      devices = devices.slice(0, 40);
      renderAppleDeviceResults(devices);
      appleStatus(devices.length ? `${devices.length} matching devices. Select your exact model to load stable, beta and archived releases.` : "No matching devices were found. Try a model identifier, a shorter name, or another family.", devices.length ? "success" : "warning");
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
  function unwrapFirmwareArray(payload) {
    if (Array.isArray(payload)) return payload;
    if (!payload || typeof payload !== "object") return [];
    for (const key of ["firmwares", "firmware", "releases", "results", "items", "builds", "data"]) {
      const value = payload[key];
      if (Array.isArray(value)) return value;
      if (value && typeof value === "object") {
        for (const nested of ["firmwares", "firmware", "releases", "results", "items", "builds"]) {
          if (Array.isArray(value[nested])) return value[nested];
        }
      }
    }
    return [];
  }
  function normalizeBetaFirmware(item, identifier) {
    if (!item || typeof item !== "object") return null;
    const buildid = String(item.buildid || item.buildId || item.buildID || item.build_id || item.build || "").trim();
    const version = String(item.version || item.osVersion || item.os_version || item.marketingVersion || item.marketing_version || item.firmwareVersion || "").trim();
    if (!buildid || !version) return null;
    const rawSigned = item.isSigned ?? item.signed;
    const statusText = String(item.status || "").toLowerCase();
    const signed = typeof rawSigned === "boolean" ? rawSigned : (typeof rawSigned === "string" ? (rawSigned.toLowerCase() === "signed" ? true : rawSigned.toLowerCase() === "unsigned" ? false : null) : (statusText === "signed" ? true : statusText === "unsigned" ? false : null));
    return {
      ...item,
      version,
      buildid,
      signed,
      url: item.downloadUrl || item.download_url || item.ipsw_link || item.ipsw_url || item.ipswLink || item.url || item.link || "",
      filesize: item.filesize || item.fileSize || item.size || item.file_size,
      releasedate: item.releaseDate || item.release_date || item.releasedate || item.uploadDate || item.createdAt || "",
      releasetype: item.releaseType || item.release_type || item.releasetype || item.type || item.channel || "Beta",
      _isBeta: true,
      _betaSource: true,
      _betaIdentifier: identifier
    };
  }
  async function loadBetaFirmwares(identifier) {
    const entries = [];
    const maxPages = 5;
    for (let page = 1; page <= maxPages; page += 1) {
      const url = `${IPSW_BETA_API}/firmware/${encodeURIComponent(identifier)}?page=${page}&limit=100`;
      const payload = await fetchAppleJson(url);
      const batch = unwrapFirmwareArray(payload);
      entries.push(...batch.map((item) => normalizeBetaFirmware(item, identifier)).filter(Boolean));
      const pageInfo = payload?.pagination || payload?.meta?.pagination || payload?.meta || {};
      const totalPages = Number(pageInfo.totalPages || pageInfo.total_pages || payload?.totalPages || payload?.pages || 0);
      if (!batch.length || (totalPages && page >= Math.min(totalPages, maxPages)) || (!totalPages && batch.length < 100)) break;
    }
    const unique = new Map();
    entries.forEach((entry) => unique.set(`${entry.version}|${entry.buildid}`, entry));
    return [...unique.values()];
  }
  function normalizeIpswdlBetaOta(item, identifier) {
    if (!item || typeof item !== "object") return null;
    const releaseType = String(item.type || item.releasetype || item.releaseType || item.channel || "");
    if (!/beta|developer|public seed|customer seed|release candidate/i.test(releaseType)) return null;
    const buildid = String(item.buildid || item.buildId || item.build || "").trim();
    const version = String(item.version || item.marketingversion || item.marketingVersion || "").trim();
    if (!buildid || !version) return null;
    const rawStatus = item.signed ?? item.status;
    const signed = typeof rawStatus === "boolean" ? rawStatus : (typeof rawStatus === "string" ? rawStatus.toLowerCase() === "signed" ? true : rawStatus.toLowerCase() === "unsigned" ? false : null : null);
    return {
      ...item, version, buildid, signed,
      url: item.url || item.downloadUrl || item.download_url || "",
      filesize: item.filesize || item.fileSize || item.size,
      releasedate: item.releasedate || item.releaseDate || item.release_date || item.uploaddate || "",
      releasetype: releaseType || "Beta",
      _isBeta: true, _ipswdlOta: true, _betaIdentifier: identifier
    };
  }
  async function loadIpswdlBetaOta(identifier) {
    const payload = await fetchAppleJson(`${IPSWDL_API}/ota/${encodeURIComponent(identifier)}`);
    return unwrapFirmwareArray(payload).map((item) => normalizeIpswdlBetaOta(item, identifier)).filter(Boolean);
  }
  async function loadAppleDevice(identifier, fallbackName) {
    appleStatus(`Loading latest, historical and beta firmware for ${fallbackName}…`);
    $("#appleDeviceResults")?.replaceChildren();
    selectedAppleIdentifier = identifier;
    appleBetaStatus("Loading beta catalogues and archived firmware…");
    try {
      const [deviceResult, ipswArchiveResult, otaArchiveResult, betaIpswResult, betaOtaResult] = await Promise.allSettled([
        fetchAppleJson(`${IPSW_API}/device/${encodeURIComponent(identifier)}`),
        fetchAppleJson(`${IPSW_API}/firmware/${encodeURIComponent(identifier)}`),
        fetchAppleJson(`${IPSW_API}/ota/${encodeURIComponent(identifier)}`),
        loadBetaFirmwares(identifier),
        loadIpswdlBetaOta(identifier)
      ]);
      if (deviceResult.status !== "fulfilled") throw deviceResult.reason;
      selectedAppleDevice = deviceResult.value;

      // The dedicated firmware and OTA endpoints return the complete history;
      // keep the device payload as a fallback if either archive endpoint is down.
      const ipswArchive = ipswArchiveResult.status === "fulfilled" ? unwrapFirmwareArray(ipswArchiveResult.value) : [];
      const otaArchive = otaArchiveResult.status === "fulfilled" ? unwrapFirmwareArray(otaArchiveResult.value) : [];
      selectedAppleDevice.firmwares = ipswArchive.length ? ipswArchive : (Array.isArray(selectedAppleDevice.firmwares) ? selectedAppleDevice.firmwares : []);
      selectedAppleDevice.ota = otaArchive.length ? otaArchive : (Array.isArray(selectedAppleDevice.ota) ? selectedAppleDevice.ota : []);
      selectedAppleDevice.betaFirmwares = betaIpswResult.status === "fulfilled" ? betaIpswResult.value : [];
      selectedAppleDevice.betaOta = betaOtaResult.status === "fulfilled" ? betaOtaResult.value : [];

      const betaIpswCount = selectedAppleDevice.betaFirmwares.length;
      const betaOtaCount = selectedAppleDevice.betaOta.length;
      const betaIssues = [];
      if (betaIpswResult.status === "rejected") betaIssues.push("beta IPSW catalogue unavailable in this browser");
      if (betaOtaResult.status === "rejected") betaIssues.push("beta OTA fallback unavailable");
      if (betaIpswCount || betaOtaCount) {
        const totalBeta = betaIpswCount + betaOtaCount;
        appleBetaStatus(`${totalBeta} beta package records loaded (${betaIpswCount} full IPSW, ${betaOtaCount} OTA).${betaIssues.length ? ` ${betaIssues.join("; ")}.` : ""}`, betaIssues.length ? "warning" : "success");
      } else {
        appleBetaStatus(`${betaIssues.length ? betaIssues.join("; ") : "No beta records were listed"}. Stable and historical releases remain available; use the external beta browser link for additional builds.`, "warning");
      }
      const archiveUnavailable = ipswArchiveResult.status === "rejected" || otaArchiveResult.status === "rejected";
      const failedArchives = [ipswArchiveResult.status === "rejected" ? "full IPSW archive" : "", otaArchiveResult.status === "rejected" ? "OTA archive" : ""].filter(Boolean).join(" and ");
      $("#appleSelectedName").textContent = selectedAppleDevice.name || fallbackName;
      const models = Array.isArray(selectedAppleDevice.models) && selectedAppleDevice.models.length ? ` · Models: ${selectedAppleDevice.models.join(", ")}` : "";
      $("#appleSelectedMeta").textContent = `${productFamilyName(selectedAppleDevice.product_type)} · ${selectedAppleDevice.identifier || identifier}${models}`;
      $("#appleSelectedDevice").hidden = false;
      populateAppleVersionFilter();
      renderSelectedAppleFirmwares();
      appleStatus(archiveUnavailable
        ? `Firmware loaded with the device summary fallback because the ${failedArchives} endpoint could not be reached. Older versions may be incomplete until the archive source is available.`
        : "Firmware loaded. Choose All, Stable & older, or Beta releases. Older unsigned archives are included unless you enable Show signed only.", archiveUnavailable ? "warning" : "success");
    } catch (error) {
      appleStatus(`Could not load firmware for this device: ${error.message}`, "error");
    }
  }
  function formatFileSize(value) {
    if (typeof value === "string") {
      const human = value.trim().match(/^([0-9]+(?:\.[0-9]+)?)\s*(B|KB|MB|GB|TB)$/i);
      if (human) return `${Number(human[1]).toFixed(2)} ${human[2].toUpperCase()}`;
    }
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
      ...(Array.isArray(selectedAppleDevice.ota) ? selectedAppleDevice.ota : []),
      ...(Array.isArray(selectedAppleDevice.betaFirmwares) ? selectedAppleDevice.betaFirmwares : []),
      ...(Array.isArray(selectedAppleDevice.betaOta) ? selectedAppleDevice.betaOta : [])
    ];
    const versions = [...new Set(entries.map((entry) => String(entry.version || "").trim()).filter(Boolean))]
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    select.replaceChildren();
    addOption(select, "", "All versions");
    versions.forEach((version) => addOption(select, version, version));
    select.value = versions.includes(current) ? current : "";
  }
  function isBetaFirmware(entry) {
    if (entry?._isBeta) return true;
    const releaseType = [entry?.releasetype, entry?.releaseType, entry?.release_type, entry?.type, entry?.channel, entry?.seed].filter(Boolean).join(" ").toLowerCase();
    return /beta|developer|public seed|customer seed|rc\b|release candidate/.test(releaseType);
  }
  function createFirmwareCard(entry, typeLabel) {
    const card = document.createElement("article"); card.className = "firmware-download-card";
    const heading = document.createElement("h5"); heading.textContent = `${entry.version || "Unknown version"}${entry.buildid ? ` · ${entry.buildid}` : ""}`;
    const signed = entry.signed === true ? "SIGNED" : entry.signed === false ? "UNSIGNED" : "SIGNING UNKNOWN";
    const state = document.createElement("span"); state.className = `firmware-state${entry.signed === true ? " signed" : entry.signed === false ? " unsigned" : ""}`; state.textContent = signed;
    const meta = document.createElement("p");
    const releaseDate = entry.releasedate || entry.uploaddate || entry.releaseDate || entry.release_date || "Release date unavailable";
    const releaseLabel = isBetaFirmware(entry) ? (entry.releasetype || entry.releaseType || "Beta") : "Stable / archived";
    meta.textContent = `${typeLabel} · ${releaseLabel} · ${releaseDate} · ${formatFileSize(entry.filesize || entry.fileSize || entry.size)}`;
    card.append(heading, state, meta);
    const hash = entry.sha256sum || entry.sha1sum || entry.md5sum || entry.sha256 || entry.sha1;
    if (hash) {
      const hashNode = document.createElement("small");
      hashNode.textContent = `${entry.sha256sum || entry.sha256 ? "SHA-256" : entry.sha1sum || entry.sha1 ? "SHA-1" : "MD5"}: ${hash}`;
      card.append(hashNode);
    }
    const rawUrl = entry.url || entry.link || entry.downloadUrl || entry.ipsw_link || entry.download_url || "";
    const url = safeAppleDownloadUrl(rawUrl);
    if (url) {
      const link = document.createElement("a");
      link.className = "firmware-download-button";
      link.href = url; link.target = "_blank"; link.rel = "noopener noreferrer";
      link.textContent = `Download ${typeLabel} ↓`;
      card.append(link);
    } else if (entry._betaSource && entry.buildid && entry._betaIdentifier) {
      const button = document.createElement("button");
      button.type = "button"; button.className = "firmware-beta-download"; button.textContent = "Resolve beta download ↓";
      button.addEventListener("click", () => resolveBetaDownload(entry, button));
      card.append(button);
    } else if (entry._ipswdlOta && entry.buildid && entry._betaIdentifier) {
      const link = document.createElement("a");
      link.className = "firmware-download-button";
      const params = new URLSearchParams();
      if (entry.prerequisitebuildid) params.set("prerequisite", entry.prerequisitebuildid);
      link.href = `${IPSWDL_API}/ota/download/${encodeURIComponent(entry._betaIdentifier)}/${encodeURIComponent(entry.buildid)}${params.size ? `?${params}` : ""}`;
      link.target = "_blank"; link.rel = "noopener noreferrer";
      link.textContent = "Download via IPSWDL ↗";
      card.append(link);
    } else {
      const unavailable = document.createElement("small"); unavailable.textContent = "No verified Apple CDN URL supplied by the catalogue."; card.append(unavailable);
    }
    if (entry._ipswdlOta && entry.buildid && entry._betaIdentifier) {
      const fullIpsw = document.createElement("a");
      fullIpsw.className = "firmware-download-button firmware-download-secondary";
      fullIpsw.href = `${IPSWDL_API}/ipsw/download/${encodeURIComponent(entry._betaIdentifier)}/${encodeURIComponent(entry.buildid)}`;
      fullIpsw.target = "_blank"; fullIpsw.rel = "noopener noreferrer";
      fullIpsw.textContent = "Try matching full IPSW ↗";
      card.append(fullIpsw);
    }
    return card;
  }
  async function resolveBetaDownload(entry, button) {
    const oldLabel = button.textContent;
    button.disabled = true; button.textContent = "Resolving Apple CDN link…";
    try {
      const url = `${IPSW_BETA_API}/firmware/${encodeURIComponent(entry._betaIdentifier)}/${encodeURIComponent(entry.buildid)}`;
      const detail = await fetchAppleJson(url);
      const direct = safeAppleDownloadUrl(detail.downloadUrl || detail.download_url || detail.ipsw_link || detail.url || detail.link || detail.firmware?.downloadUrl || detail.firmware?.url || "");
      if (direct) {
        window.location.assign(direct);
      } else {
        const fallback = `${IPSWDL_API}/ipsw/download/${encodeURIComponent(entry._betaIdentifier)}/${encodeURIComponent(entry.buildid)}`;
        appleBetaStatus("Opening the IPSWDL build redirect. It should forward to the Apple CDN when that build is available there.", "warning");
        window.location.assign(fallback);
      }
    } catch (error) {
      if (entry._betaSource && entry._betaIdentifier && entry.buildid) {
        const fallback = `${IPSWDL_API}/ipsw/download/${encodeURIComponent(entry._betaIdentifier)}/${encodeURIComponent(entry.buildid)}`;
        appleBetaStatus(`The beta detail endpoint was unavailable (${error.message}). Opening the IPSWDL build redirect as a fallback.`, "warning");
        window.location.assign(fallback);
        return;
      }
      button.disabled = false; button.textContent = oldLabel;
      appleBetaStatus(`Could not resolve this beta download: ${error.message}. Try the external beta browser link.`, "error");
    }
  }
  function renderAppleList(containerSelector, countSelector, entries, label) {
    const container = $(containerSelector); const count = $(countSelector);
    if (!container) return;
    container.replaceChildren();
    if (count) count.textContent = `${entries.length} available`;
    if (!entries.length) {
      const empty = document.createElement("p"); empty.className = "firmware-empty-state";
      empty.textContent = "No packages match this release channel, version and signing filter.";
      container.append(empty); return;
    }
    entries.forEach((entry) => container.append(createFirmwareCard(entry, label)));
  }
  function renderSelectedAppleFirmwares() {
    if (!selectedAppleDevice) return;
    const signedOnly = $("#appleSignedOnly")?.checked === true;
    const version = $("#appleVersionFilter")?.value || "";
    const stableFirmwares = Array.isArray(selectedAppleDevice.firmwares) ? selectedAppleDevice.firmwares : [];
    const betaFirmwares = Array.isArray(selectedAppleDevice.betaFirmwares) ? selectedAppleDevice.betaFirmwares : [];
    const otas = Array.isArray(selectedAppleDevice.ota) ? selectedAppleDevice.ota : [];
    const betaOta = Array.isArray(selectedAppleDevice.betaOta) ? selectedAppleDevice.betaOta : [];
    const allIpsw = [...stableFirmwares, ...betaFirmwares];
    const uniqueOta = new Map();
    [...otas, ...betaOta].forEach((item) => uniqueOta.set(`${item.version || ""}|${item.buildid || ""}|${item.prerequisitebuildid || ""}`, item));
    const allOta = [...uniqueOta.values()];
    const channelFilter = (item) => selectedAppleChannel === "all" || (selectedAppleChannel === "beta" ? isBetaFirmware(item) : !isBetaFirmware(item));
    const applyFilter = (list) => list.filter((item) => {
      const raw = item.url || item.link || item.downloadUrl || item.ipsw_link || item.download_url || "";
      const hasSafeUrl = safeAppleDownloadUrl(raw) || ((item._betaSource || item._ipswdlOta) && item.buildid && item._betaIdentifier);
      return hasSafeUrl && (!signedOnly || item.signed === true) && (!version || String(item.version || "") === version) && channelFilter(item);
    }).sort((a, b) => {
      const dateA = Date.parse(a.releasedate || a.uploaddate || a.releaseDate || a.release_date || "") || 0;
      const dateB = Date.parse(b.releasedate || b.uploaddate || b.releaseDate || b.release_date || "") || 0;
      if (dateA !== dateB) return dateB - dateA;
      return String(b.version || "").localeCompare(String(a.version || ""), undefined, { numeric: true });
    });
    renderAppleList("#appleIpswList", "#appleIpswCount", applyFilter(allIpsw), "IPSW");
    renderAppleList("#appleOtaList", "#appleOtaCount", applyFilter(allOta), "OTA");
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
