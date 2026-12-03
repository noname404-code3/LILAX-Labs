/* LILAX Labs — browser tools and live upstream resource feeds */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* LILAX Labs is intentionally dark-only. The theme is fixed in HTML to prevent a light flash. */
document.documentElement.dataset.theme = "dark";
const themeColor = document.querySelector('meta[name="theme-color"]');
if (themeColor) themeColor.content = "#090713";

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
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (!layer || reducedMotion) return;

  const smallScreen = window.matchMedia?.("(max-width: 700px)").matches;
  const lowPower = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)
    || (navigator.deviceMemory && navigator.deviceMemory <= 4)
    || navigator.connection?.saveData;
  const count = smallScreen ? 7 : (lowPower ? 10 : 16);
  const fragment = document.createDocumentFragment();

  for (let index = 0; index < count; index += 1) {
    const flake = document.createElement("span");
    flake.className = "snowflake";
    flake.style.setProperty("--snow-left", `${Math.random() * 100}%`);
    flake.style.setProperty("--snow-delay", `${-Math.random() * 28}s`);
    flake.style.setProperty("--snow-duration", `${28 + Math.random() * 18}s`);
    flake.style.setProperty("--snow-size", `${1.5 + Math.random() * 1.5}px`);
    flake.style.setProperty("--snow-drift", `${-18 + Math.random() * 36}px`);
    flake.style.setProperty("--breeze-x", "0px");
    fragment.append(flake);
  }
  layer.replaceChildren(fragment);
}
createWinterSnow();

/* LILAX V14 motion: native browser scrolling + event-driven, lightweight effects. */
(function initLILAXMotion() {
  const loader = $("#siteLoader");
  const progressText = $("#loaderProgress");
  const progressBar = $("#loaderProgressBar");
  const reducedMotion = Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

  if (loader) {
    if (progressText) progressText.textContent = "100%";
    if (progressBar) progressBar.style.transform = "scaleX(1)";
    const loaded = document.readyState === "complete"
      ? Promise.resolve()
      : new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
    const safety = new Promise((resolve) => setTimeout(resolve, 350));
    Promise.race([loaded, safety]).then(() => {
      document.body.classList.add("site-ready");
      loader.classList.add("is-done");
      loader.setAttribute("aria-hidden", "true");
      setTimeout(() => loader.remove(), reducedMotion ? 0 : 260);
    });
  }

  // One-shot reveal observer: only toggles classes as sections enter view.
  // It does not run a scroll handler or an animation loop.
  if (!reducedMotion && 'IntersectionObserver' in window) {
    document.body.classList.add('motion-ready');
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -34px 0px' });
    $$('.reveal').forEach((element) => revealObserver.observe(element));
  } else {
    $$('.reveal').forEach((element) => element.classList.add('visible'));
  }

  // Native scrolling only: there is no requestAnimationFrame scroll loop.

  // Snow responds to pointer movement only when the user moves the pointer.
  // The handler writes a handful of CSS variables; it never starts a perpetual RAF loop.
  const snowflakes = $$(".snowflake", $("#snowLayer") || document);
  const finePointer = window.matchMedia?.("(pointer: fine)").matches;
  if (finePointer && !reducedMotion && snowflakes.length) {
    let pointerQueued = false;
    let lastPointerX = window.innerWidth / 2;
    const applyPointerBreeze = () => {
      pointerQueued = false;
      for (const flake of snowflakes) {
        const leftPercent = Number.parseFloat(flake.style.getPropertyValue("--snow-left")) || 50;
        const flakeX = (leftPercent / 100) * window.innerWidth;
        const distance = flakeX - lastPointerX;
        const influence = Math.max(0, 1 - Math.abs(distance) / 220);
        const push = Math.sign(distance || 1) * influence * 10;
        flake.style.setProperty("--breeze-x", `${push.toFixed(1)}px`);
      }
    };
    window.addEventListener("pointermove", (event) => {
      lastPointerX = event.clientX;
      if (!pointerQueued) {
        pointerQueued = true;
        requestAnimationFrame(applyPointerBreeze);
      }
    }, { passive: true });
    window.addEventListener("pointerleave", () => {
      lastPointerX = -1000;
      if (!pointerQueued) {
        pointerQueued = true;
        requestAnimationFrame(applyPointerBreeze);
      }
    }, { passive: true });
  }
})();
/* Ottawa clock: fixed to America/Toronto, 12-hour digital matrix display. */
function matrixClockMarkup(now) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }).formatToParts(now);
  const part = (type) => parts.find((item) => item.type === type)?.value || "00";
  return `<span class="clock-hours">${part("hour")}</span><i>:</i><span class="clock-minutes">${part("minute")}</span><i>:</i><span class="clock-seconds">${part("second")}</span><small class="clock-period">${part("dayPeriod")}</small>`;
}
function updateDistrictClock() {
  const now = new Date();
  const markup = matrixClockMarkup(now);
  ["#districtClock", "#districtClockLarge", "#systemTime"].forEach((selector) => { const el = $(selector); if (el) el.innerHTML = markup; });
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", weekday: "short", year: "numeric", month: "short", day: "2-digit" }).format(now);
  const footerDate = $("#systemDate");
  if (footerDate) footerDate.textContent = `${date} / OTTAWA`;
}
updateDistrictClock();
setInterval(updateDistrictClock, 1000);

/* Browser HTTP round-trip to this GitHub Pages origin; this is not ICMP ping. */
async function updateSystemPing() {
  const targets = [$("#districtPing")];
  const started = performance.now();
  try {
    const url = new URL(location.pathname || "/", location.origin);
    url.searchParams.set("lilax-ping", String(Date.now()));
    const pingResponse = await fetch(url.href, { method: "HEAD", cache: "no-store", credentials: "same-origin" });
    if (!pingResponse.ok) throw new Error(`Ping endpoint returned ${pingResponse.status}`);
    const ms = Math.max(0, Math.round(performance.now() - started));
    targets.forEach((el) => { if (!el) return; el.textContent = `WEB PING / ${ms} ms`; el.dataset.level = ms <= 100 ? "good" : ms <= 250 ? "warn" : "bad"; });
  } catch (_) { targets.forEach((el) => { if (el) { el.textContent = "WEB PING / N/A"; el.dataset.level = "unknown"; } }); }
}
updateSystemPing();
setInterval(updateSystemPing, 30000);

/* Ottawa live weather — coordinates and display units follow the supplied MSN location. */
const OTTAWA_WEATHER_API = "https://api.open-meteo.com/v1/forecast?latitude=45.4204&longitude=-75.6924&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,relative_humidity_2m,dew_point_2m,precipitation_probability,weather_code,visibility,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,wind_speed_10m_max,sunrise,sunset&timezone=America%2FToronto&forecast_days=7&temperature_unit=celsius&wind_speed_unit=kmh&precipitation_unit=mm";
const MSN_OTTAWA_WEATHER_URL = "https://www.msn.com/en-ph/weather/forecast/in-Ottawa,Ontario?loc=eyJsIjoiT3R0YXdhIiwiciI6Ik9udGFyaW8iLCJyMiI6Ik90dGF3YSIsImMiOiJDYW5hZGEiLCJpIjoiQ0EiLCJ0IjoxMDIsImciOiJlbi1waCIsIngiOiItNzUuNjkyNCIsInkiOiI0NS40MjA0In0%3D&weadegreetype=C";

function weatherDescription(code) {
  const labels = {
    0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
    45: "Fog", 48: "Depositing rime fog", 51: "Light drizzle", 53: "Drizzle", 55: "Dense drizzle",
    56: "Freezing drizzle", 57: "Heavy freezing drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain",
    66: "Freezing rain", 67: "Heavy freezing rain", 71: "Light snow", 73: "Snow", 75: "Heavy snow",
    77: "Snow grains", 80: "Rain showers", 81: "Showers", 82: "Heavy showers", 85: "Snow showers",
    86: "Heavy snow showers", 95: "Thunderstorm", 96: "Thunderstorm / hail", 99: "Severe thunderstorm"
  };
  return labels[Number(code)] || "Conditions unavailable";
}

function weatherIconMarkup(code, isDay = 1) {
  const n = Number(code);
  const sun = '<circle cx="9" cy="9" r="3.4"/><path d="M9 1.8v2M9 14.2v2M1.8 9h2M14.2 9h2M3.9 3.9l1.4 1.4m7.4 7.4 1.4 1.4m0-10.2-1.4 1.4m-7.4 7.4-1.4 1.4"/>';
  const cloud = '<path d="M7 19h10.3a4 4 0 0 0 .2-8 6.3 6.3 0 0 0-12-1A4.5 4.5 0 0 0 7 19Z"/>';
  if (n === 0) return `<svg viewBox="0 0 24 24" aria-hidden="true">${isDay ? sun : '<path d="M19 15.5A7.5 7.5 0 0 1 8.5 5 7.5 7.5 0 1 0 19 15.5Z"/>'}</svg>`;
  if ([1, 2].includes(n)) return `<svg viewBox="0 0 24 24" aria-hidden="true">${sun}${cloud}</svg>`;
  if ([45, 48].includes(n)) return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10h12M4 14h16M7 18h10"/><path d="M8 5h8"/></svg>`;
  if ([51,53,55,56,57,61,63,65,66,67,80,81,82].includes(n)) return `<svg viewBox="0 0 24 24" aria-hidden="true">${cloud}<path d="m8 20-1 2m6-2-1 2m6-2-1 2"/></svg>`;
  if ([71,73,75,77,85,86].includes(n)) return `<svg viewBox="0 0 24 24" aria-hidden="true">${cloud}<path d="M8 20v.1m4 1v.1m4-1v.1m-8-3v.1m8-.1v.1"/></svg>`;
  if ([95,96,99].includes(n)) return `<svg viewBox="0 0 24 24" aria-hidden="true">${cloud}<path d="m13 14-3 5h3l-1 4 4-6h-3l1-3Z"/></svg>`;
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${cloud}</svg>`;
}

function weatherTime(value) {
  const match = String(value || "").match(/T(\d{2}):(\d{2})/);
  if (!match) return "—";
  const hour = Number(match[1]);
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${String(hour % 12 || 12).padStart(2, "0")}:${match[2]} ${suffix}`;
}

function weatherDay(value, today = false) {
  if (today) return "Today";
  const [year, month, day] = String(value || "").split("-").map(Number);
  if (!year || !month || !day) return "—";
  return new Intl.DateTimeFormat("en-CA", { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, day, 12)));
}

function weatherValue(value, unit = "", digits = 0) {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  return Number.isFinite(number) ? `${number.toFixed(digits)}${unit}` : "—";
}

function setWeatherText(id, value) {
  const element = $(`#${id}`);
  if (element) element.textContent = value;
}

function weatherMotionCategory(code) {
  const value = Number(code);
  if (value === 0 || value === 1) return 'clear';
  if ([2, 3].includes(value)) return 'cloud';
  if ([45, 48].includes(value)) return 'fog';
  if ([71, 73, 75, 77, 85, 86].includes(value)) return 'snow';
  if ([95, 96, 99].includes(value)) return 'storm';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(value)) return 'rain';
  return 'cloud';
}

function renderOttawaWeather(data, sourceLabel = 'LIVE CONDITIONS') {
  const current = data.current || {};
  const daily = data.daily || {};
  const hourly = data.hourly || {};
  const todayHigh = daily.temperature_2m_max?.[0];
  const todayLow = daily.temperature_2m_min?.[0];
  const updated = String(current.time || "");
  const hourlyTimes = hourly.time || [];
  let currentHourIndex = hourlyTimes.findIndex((time) => time >= updated);
  if (currentHourIndex < 0) currentHourIndex = Math.max(0, hourlyTimes.length - 1);
  const hourlyVisibility = hourly.visibility?.[currentHourIndex];
  const hourlyDewPoint = hourly.dew_point_2m?.[currentHourIndex];
  const hourlyUvIndex = hourly.uv_index?.[currentHourIndex];
  const code = Number(current.weather_code);
  const isDay = Number(current.is_day ?? 1);

  setWeatherText("weatherTemperature", weatherValue(current.temperature_2m, "°", 0));
  setWeatherText("weatherCondition", weatherDescription(code));
  setWeatherText("weatherFeelsLike", `Feels like ${weatherValue(current.apparent_temperature, "°", 0)}`);
  setWeatherText("weatherHighLow", `H ${weatherValue(todayHigh, "°")} / L ${weatherValue(todayLow, "°")}`);
  setWeatherText("weatherHumidity", weatherValue(current.relative_humidity_2m, "%"));
  setWeatherText("weatherWind", `${weatherValue(current.wind_speed_10m, " km/h")} ${windDirection(current.wind_direction_10m)}`);
  setWeatherText("weatherGusts", weatherValue(current.wind_gusts_10m, " km/h"));
  setWeatherText("weatherPrecipitation", weatherValue(current.precipitation, " mm", 1));
  setWeatherText("weatherRain", weatherValue(current.rain, " mm", 1));
  setWeatherText("weatherShowers", weatherValue(current.showers, " mm", 1));
  setWeatherText("weatherSnowfall", weatherValue(current.snowfall, " cm", 1));
  setWeatherText("weatherVisibility", hourlyVisibility === null || hourlyVisibility === undefined ? "—" : `${(Number(hourlyVisibility) / 1000).toFixed(1)} km`);
  setWeatherText("weatherCloudCover", weatherValue(current.cloud_cover, "%"));
  setWeatherText("weatherPressure", weatherValue(current.pressure_msl, " hPa"));
  setWeatherText("weatherDewPoint", weatherValue(hourlyDewPoint, "°"));
  const uv = hourlyUvIndex === null || hourlyUvIndex === undefined ? NaN : Number(hourlyUvIndex);
  setWeatherText("weatherUvIndex", Number.isFinite(uv) ? `${uv.toFixed(1)} · ${uv < 3 ? "Low" : uv < 6 ? "Moderate" : uv < 8 ? "High" : uv < 11 ? "Very high" : "Extreme"}` : "—");
  setWeatherText("weatherSunrise", weatherTime(daily.sunrise?.[0]));
  setWeatherText("weatherSunset", weatherTime(daily.sunset?.[0]));
  setWeatherText("weatherWindDirection", windDirection(current.wind_direction_10m));
  const icon = $("#weatherCurrentIcon");
  const motionCategory = weatherMotionCategory(code);
  const weatherCard = $('#ottawaWeatherCard');
  if (weatherCard) weatherCard.dataset.weather = motionCategory;
  if (icon) {
    icon.dataset.weather = motionCategory;
    icon.innerHTML = weatherIconMarkup(code, isDay);
  }

  setWeatherText("weatherUpdated", updated ? `${sourceLabel} · ${updated.replace("T", " · ")} OTTAWA TIME` : sourceLabel);
  setWeatherText("weatherStatus", sourceLabel);

  const hourlyList = $("#weatherHourlyList");
  if (hourlyList) {
    hourlyList.replaceChildren();
    const times = hourly.time || [];
    let first = currentHourIndex;
    for (let i = first; i < Math.min(first + 6, times.length); i += 1) {
      const item = document.createElement("div");
      item.className = "weather-hour-item";
      const time = document.createElement("small"); time.textContent = weatherTime(times[i]).replace(" ", "");
      const glyph = document.createElement("span"); glyph.className = "weather-mini-icon"; glyph.innerHTML = weatherIconMarkup(hourly.weather_code?.[i], 1);
      const temp = document.createElement("b"); temp.textContent = weatherValue(hourly.temperature_2m?.[i], "°");
      const rain = document.createElement("em"); rain.textContent = `${weatherValue(hourly.precipitation_probability?.[i], "%")} rain`;
      item.append(time, glyph, temp, rain); hourlyList.append(item);
    }
    if (!hourlyList.children.length) hourlyList.textContent = "Hourly forecast unavailable.";
  }

  const dailyList = $("#weatherDailyList");
  if (dailyList) {
    dailyList.replaceChildren();
    const days = daily.time || [];
    for (let i = 0; i < Math.min(7, days.length); i += 1) {
      const item = document.createElement("div");
      item.className = "weather-day-item";
      const day = document.createElement("span"); day.className = "weather-day-name"; day.textContent = weatherDay(days[i], i === 0);
      const glyph = document.createElement("span"); glyph.className = "weather-mini-icon"; glyph.innerHTML = weatherIconMarkup(daily.weather_code?.[i], 1);
      const condition = document.createElement("span"); condition.className = "weather-day-condition"; condition.textContent = weatherDescription(daily.weather_code?.[i]);
      const rain = document.createElement("small"); rain.className = "weather-day-rain"; rain.textContent = `${weatherValue(daily.precipitation_probability_max?.[i], "%")} precip.`;
      const range = document.createElement("b"); range.className = "weather-day-range"; range.textContent = `${weatherValue(daily.temperature_2m_max?.[i], "°")} / ${weatherValue(daily.temperature_2m_min?.[i], "°")}`;
      item.append(day, glyph, condition, rain, range); dailyList.append(item);
    }
    if (!dailyList.children.length) dailyList.textContent = "Daily forecast unavailable.";
  }
}

function windDirection(degrees) {
  const value = Number(degrees);
  if (!Number.isFinite(value)) return "";
  return ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"][Math.round(value / 22.5) % 16];
}

const OTTAWA_WEATHER_CACHE_KEY = 'lilax.ottawa.weather.v2';

async function loadOttawaWeather() {
  const status = $('#weatherStatus');
  const button = $('#refreshOttawaWeather');
  let cachedData = null;
  try {
    const saved = JSON.parse(localStorage.getItem(OTTAWA_WEATHER_CACHE_KEY) || 'null');
    if (saved?.data && Date.now() - Number(saved.savedAt || 0) < 24 * 60 * 60 * 1000) {
      cachedData = saved.data;
      renderOttawaWeather(cachedData, 'CACHED CONDITIONS');
    }
  } catch (_) { /* Storage can be unavailable in private browsing. */ }

  if (status) status.textContent = cachedData ? 'CACHE / REFRESHING' : 'FETCHING LIVE DATA';
  if (button) button.disabled = true;
  try {
    const response = await fetch(OTTAWA_WEATHER_API, { cache: 'no-store', headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Weather feed returned HTTP ${response.status}`);
    const data = await response.json();
    if (!data.current || !data.daily || !data.hourly) throw new Error('Weather feed returned incomplete data');
    try { localStorage.setItem(OTTAWA_WEATHER_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), data })); } catch (_) { /* Keep live weather working if storage is full. */ }
    renderOttawaWeather(data, 'LIVE CONDITIONS');
  } catch (error) {
    if (cachedData) {
      if (status) status.textContent = 'OFFLINE / CACHED';
      setWeatherText('weatherUpdated', 'SHOWING LAST SAVED OTTAWA FORECAST');
    } else {
      if (status) status.textContent = 'SOURCE UNAVAILABLE';
      setWeatherText('weatherCondition', 'Live weather is temporarily unavailable');
      setWeatherText('weatherUpdated', 'Check the full Ottawa forecast on MSN Weather.');
      const hourly = $('#weatherHourlyList');
      const daily = $('#weatherDailyList');
      if (hourly) hourly.textContent = 'Hourly forecast unavailable.';
      if (daily) daily.textContent = 'Daily forecast unavailable.';
    }
    console.warn('Ottawa weather could not be refreshed:', error);
  } finally {
    if (button) button.disabled = false;
  }
}

if ($("#ottawaWeatherCard")) {
  loadOttawaWeather();
  $("#refreshOttawaWeather")?.addEventListener("click", loadOttawaWeather);
  window.setInterval(loadOttawaWeather, 15 * 60 * 1000);
}

/* Local app-shell cache + offline weather memory. */
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js', { scope: './' })
    .then(() => { const badge = $('#cacheStatus'); if (badge) badge.textContent = 'ENABLED'; })
    .catch((error) => { const badge = $('#cacheStatus'); if (badge) badge.textContent = 'BROWSER'; console.warn('LILAX cache worker unavailable:', error); });
} else {
  const badge = $('#cacheStatus');
  if (badge) badge.textContent = 'BROWSER';
}

/* Background soundtrack — attempt autoplay immediately, then unlock on the first gesture if blocked. */
(function initWeatherMusicPlayer() {
  const audio = $("#lilaxBackgroundMusic");
  const player = $("#backgroundMusicPlayer");
  const playButton = $("#musicPlayPause");
  const seek = $("#musicSeek");
  const muteButton = $("#musicMute");
  if (!audio || !player || !playButton || !seek) return;
  audio.volume = 0.34;
  audio.autoplay = true;
  audio.loop = true;

  const formatTrackTime = (seconds) => {
    const value = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
    return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
  };
  const paintPlaybackState = () => {
    const playing = !audio.paused && !audio.ended;
    player.classList.toggle("is-playing", playing);
    playButton.setAttribute("aria-label", playing ? "Pause background music" : "Play background music");
    playButton.title = playing ? "Pause" : "Play soundtrack";
    const icon = $("#musicPlayIcon");
    if (icon) icon.innerHTML = playing ? '<path d="M8 5h3v14H8zM14 5h3v14h-3z"/>' : '<path d="m8 5 11 7-11 7z"/>';
    if (playing) setWeatherText("musicPlaybackStatus", "NOW PLAYING · LOOP ENABLED");
  };
  const paintTrackTime = () => {
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    setWeatherText("musicCurrentTime", formatTrackTime(audio.currentTime));
    setWeatherText("musicDuration", formatTrackTime(duration));
    seek.value = duration ? String((audio.currentTime / duration) * 100) : "0";
  };
  const attemptPlayback = async (statusOnFailure = true) => {
    if (!audio.paused) return true;
    try {
      await audio.play();
      paintPlaybackState();
      return true;
    } catch (error) {
      if (statusOnFailure) setWeatherText("musicPlaybackStatus", "AUTOPLAY BLOCKED · TAP ANYWHERE TO START");
      console.info("Browser blocked audible autoplay; waiting for a user gesture.", error?.name || error);
      return false;
    }
  };

  // Try on initial page load / refresh. Chrome, Safari and Firefox may still require a user gesture.
  const autoplayAttempt = attemptPlayback(true);
  const unlockOnGesture = async (event) => {
    if (event?.target?.closest?.("#musicPlayPause")) return;
    if (audio.paused) await attemptPlayback(true);
    if (!audio.paused) {
      window.removeEventListener("pointerdown", unlockOnGesture, true);
      window.removeEventListener("keydown", unlockOnGesture, true);
    }
  };
  window.addEventListener("pointerdown", unlockOnGesture, { capture: true, passive: true });
  window.addEventListener("keydown", unlockOnGesture, true);

  playButton.addEventListener("click", async () => {
    if (audio.paused) {
      await attemptPlayback(true);
    } else audio.pause();
    paintPlaybackState();
  });
  audio.addEventListener("play", paintPlaybackState);
  audio.addEventListener("playing", paintPlaybackState);
  audio.addEventListener("pause", paintPlaybackState);
  audio.addEventListener("ended", paintPlaybackState);
  audio.addEventListener("loadedmetadata", paintTrackTime);
  audio.addEventListener("durationchange", paintTrackTime);
  audio.addEventListener("timeupdate", paintTrackTime);
  seek.addEventListener("input", () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) audio.currentTime = (Number(seek.value) / 100) * audio.duration;
  });
  muteButton?.addEventListener("click", () => {
    audio.muted = !audio.muted;
    muteButton.classList.toggle("is-muted", audio.muted);
    muteButton.setAttribute("aria-label", audio.muted ? "Unmute background music" : "Mute background music");
    setWeatherText("musicPlaybackStatus", audio.muted ? "MUTED" : (!audio.paused ? "NOW PLAYING · LOOP ENABLED" : "AUTOPLAY BLOCKED · TAP PLAY"));
  });
  paintPlaybackState();
  paintTrackTime();
})();

/* Tool navigation with short blur / vertical reveal transitions. */
function activateTool(name) {
  const targetPanel = $(`#panel-${name}`);
  if (!targetPanel) return;
  $$(".tool-tab").forEach((tab) => {
    const selected = tab.dataset.tool === name;
    tab.classList.toggle("active", selected);
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
  $$(".tool-panel").forEach((panel) => {
    if (panel === targetPanel) {
      panel.hidden = false;
      panel.classList.remove("is-leaving");
      requestAnimationFrame(() => panel.classList.add("active"));
    } else if (panel.classList.contains("active")) {
      panel.classList.remove("active");
      panel.classList.add("is-leaving");
      const finish = () => {
        if (!panel.classList.contains("active")) { panel.hidden = true; panel.classList.remove("is-leaving"); }
      };
      panel.addEventListener("transitionend", finish, { once: true });
      setTimeout(finish, 320);
    } else {
      panel.hidden = true;
      panel.classList.remove("is-leaving");
    }
  });
  if (name === "ip" && !ipLoaded) loadIpDetails();
  if (name === "downloads" && !downloadsLoaded) syncDownloadFeeds();
  if (name === "ios" && !appleFirmwareInitialized) initAppleFirmware();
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

/* Directory cards and editorial feature links open the same in-page tool panels. */
$$("[data-launch-tool]").forEach((link) => {
  link.addEventListener("click", () => {
    const name = link.dataset.launchTool;
    if (name) activateTool(name);
  });
});

/* Keep the current district section lightly highlighted in the navigation. */
if ("IntersectionObserver" in window) {
  const navLinks = $$(".nav-links a[href^='#']");
  const navTargets = navLinks.map((link) => document.querySelector(link.getAttribute("href"))).filter(Boolean);
  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => link.classList.toggle("is-current", link.getAttribute("href") === `#${entry.target.id}`));
    });
  }, { rootMargin: "-28% 0px -58% 0px", threshold: 0 });
  navTargets.forEach((target) => navObserver.observe(target));
}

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
    setUnknownStatus("Online verification is not enabled in this static-only website. Local number-format analysis is available; use the official lookup provider for caller identity.", "info");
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

async function setAnimatedCountryFlag(countryCode, countryName) {
  const image = $("#ipFlag");
  if (!image) return;
  const code = String(countryCode || "").toUpperCase();
  const fallback = countryFlag(code);
  const fallbackNode = $("#ipFlagFallback");
  image.hidden = true;
  if (fallbackNode) { fallbackNode.hidden = false; fallbackNode.textContent = fallback; }
  image.alt = `${countryName || code || "Detected"} flag`;
  image.onerror = () => { image.hidden = true; image.removeAttribute("src"); if (fallbackNode) fallbackNode.hidden = false; };
  if (!/^[A-Z]{2}$/.test(code)) { image.hidden = true; return; }
  try {
    const query = `Animated Flag ${countryName || code}`;
    const api = new URL("https://commons.wikimedia.org/w/api.php");
    api.search = new URLSearchParams({ action: "query", generator: "search", gsrsearch: query, gsrnamespace: "6", gsrlimit: "8", prop: "imageinfo", iiprop: "url", format: "json", origin: "*" }).toString();
    const response = await fetch(api.href, { mode: "cors", credentials: "omit", cache: "force-cache" });
    if (!response.ok) throw new Error("Commons lookup unavailable");
    const data = await response.json();
    const pages = Object.values(data.query?.pages || {});
    const candidate = pages.find((page) => /\.gif$/i.test(page.title || "") && /animated|animation/i.test(page.title || "") && (page.title || "").toLowerCase().includes((countryName || "").toLowerCase().split(" ")[0]));
    const source = candidate?.imageinfo?.[0]?.url;
    if (!source) throw new Error("No matching animated flag in Commons");
    image.src = source;
    image.hidden = false;
    const sourceLink = $("#ipFlagSource");
    if (sourceLink) { sourceLink.href = `https://commons.wikimedia.org/wiki/${encodeURIComponent(candidate.title.replace(/^File:/, ""))}`; sourceLink.title = `Animated flag: ${candidate.title} · Wikimedia Commons`; }
    if (fallbackNode) fallbackNode.hidden = true;
    image.dataset.source = "Wikimedia Commons";
  } catch (_) {
    image.hidden = true;
    image.removeAttribute("src");
    if (fallbackNode) fallbackNode.hidden = false;
    image.dataset.fallback = fallback;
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
    setAnimatedCountryFlag(data.country_code || data.countryCode, countryName);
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
    const flagImage = $("#ipFlag"); if (flagImage) { flagImage.hidden = true; flagImage.removeAttribute("src"); }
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
    link.textContent = `Direct download ${familyLabel} ↓`;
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
  actions.append(safeExternalLink("Direct ISO link ↗", chosen.url));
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
