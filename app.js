const LAT = -7.4214;
const LON = 109.2344;
const TIMEZONE = "Asia/Jakarta";
const OPEN_METEO_URL =
  `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}` +
  `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m` +
  `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
  `&timezone=${encodeURIComponent(TIMEZONE)}&forecast_days=7`;

const DAY_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const SLOT_META = [
  { key: "Pagi", label: "PAGI", range: "04:00–10:59" },
  { key: "Siang", label: "SIANG", range: "11:00–14:59" },
  { key: "Sore", label: "SORE", range: "15:00–18:59" },
  { key: "Malam", label: "MALAM", range: "19:00–03:59" },
];

let liveMood = "berawan";
let activePreview = "realtime";

const els = {
  updatedAt: document.getElementById("updatedAt"),
  refreshBtn: document.getElementById("refreshBtn"),
  currentTemp: document.getElementById("currentTemp"),
  currentCondition: document.getElementById("currentCondition"),
  currentCaption: document.getElementById("currentCaption"),
  currentIcon: document.getElementById("currentIcon"),
  metricFeels: document.getElementById("metricFeels"),
  metricHumidity: document.getElementById("metricHumidity"),
  metricWind: document.getElementById("metricWind"),
  metricRain: document.getElementById("metricRain"),
  forecastList: document.getElementById("forecastList"),
  analyticsMeta: document.getElementById("analyticsMeta"),
  slotSummaryGrid: document.getElementById("slotSummaryGrid"),
  trendChartImg: document.getElementById("trendChartImg"),
  trendFallback: document.getElementById("trendFallback"),
  sessionCount: document.getElementById("sessionCount"),
  sessionGrid: document.getElementById("sessionGrid"),
  moodSwitcher: document.getElementById("moodSwitcher"),
};

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getWeatherInfo(code, isDay = 1) {
  if (code === 0 || code === 1) {
    return {
      label: isDay ? "Cerah" : "Cerah Malam",
      mood: isDay ? "cerah" : "malam",
      caption: isDay ? "Langit terbuka dan terang di atas Purwokerto." : "Malam tenang dengan langit jernih di atas Purwokerto.",
      kind: isDay ? "sun" : "moon",
    };
  }
  if (code === 2 || code === 3 || code === 45 || code === 48) {
    return {
      label: code === 2 ? "Cerah Berawan" : "Berawan",
      mood: isDay ? "berawan" : "malam",
      caption: isDay ? "Awan lembut menaungi langit Purwokerto hari ini." : "Malam teduh berselimut awan di atas Purwokerto.",
      kind: isDay ? "cloud" : "cloud-moon",
    };
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return {
      label: code >= 63 || code >= 81 ? "Hujan" : "Gerimis",
      mood: "hujan",
      caption: "Rintik hujan membasahi sudut-sudut Purwokerto.",
      kind: "rain",
    };
  }
  if (code >= 95) {
    return {
      label: "Badai Petir",
      mood: "badai",
      caption: "Awan tebal disertai potensi petir di sekitar Purwokerto.",
      kind: "storm",
    };
  }
  return {
    label: "Berawan",
    mood: isDay ? "berawan" : "malam",
    caption: "Suasana langit tenang di atas Purwokerto.",
    kind: isDay ? "cloud" : "cloud-moon",
  };
}

function getWeatherSvg(kind) {
  switch (kind) {
    case "sun":
      return `<svg viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="32" r="14" fill="#fbbf24"/>
        <g stroke="#fde047" stroke-width="3.2" stroke-linecap="round">
          <line x1="32" y1="8" x2="32" y2="14"/><line x1="32" y1="50" x2="32" y2="56"/>
          <line x1="8" y1="32" x2="14" y2="32"/><line x1="50" y1="32" x2="56" y2="32"/>
          <line x1="15" y1="15" x2="19.5" y2="19.5"/><line x1="44.5" y1="44.5" x2="49" y2="49"/>
          <line x1="49" y1="15" x2="44.5" y2="19.5"/><line x1="19.5" y1="44.5" x2="15" y2="49"/>
        </g>
      </svg>`;
    case "moon":
      return `<svg viewBox="0 0 64 64" fill="none">
        <path d="M41.5 14.5A19 19 0 1 0 49.5 42 15.5 15.5 0 0 1 41.5 14.5Z" fill="#facc15"/>
      </svg>`;
    case "cloud-moon":
      return `<svg viewBox="0 0 64 64" fill="none">
        <path d="M26 11a14 14 0 1 0 12 21.3A11.5 11.5 0 0 1 26 11Z" fill="#facc15"/>
        <path d="M22 48h25a10 10 0 0 0 1.4-19.9A13 13 0 0 0 23.6 26a9.5 9.5 0 0 0-1.6 18.8V48Z" fill="#e2e8f0"/>
      </svg>`;
    case "rain":
      return `<svg viewBox="0 0 64 64" fill="none">
        <path d="M18 39h27a9.5 9.5 0 0 0 1.3-18.9A12.5 12.5 0 0 0 22.5 18a9 9 0 0 0-4.5 21Z" fill="#cbd5e1"/>
        <g stroke="#38bdf8" stroke-width="3" stroke-linecap="round">
          <line x1="23" y1="44" x2="20" y2="53"/><line x1="33" y1="44" x2="30" y2="53"/><line x1="43" y1="44" x2="40" y2="53"/>
        </g>
      </svg>`;
    case "storm":
      return `<svg viewBox="0 0 64 64" fill="none">
        <path d="M17 37h28a9.5 9.5 0 0 0 1.3-18.9A12.5 12.5 0 0 0 22.5 16a9 9 0 0 0-5.5 21Z" fill="#94a3b8"/>
        <path d="M34 39l-8 11h6l-2 9 10-12h-6l3-8h-3Z" fill="#facc15"/>
      </svg>`;
    default:
      return `<svg viewBox="0 0 64 64" fill="none">
        <path d="M18 44h28a10 10 0 0 0 1.4-19.9A13 13 0 0 0 22.6 22a9.5 9.5 0 0 0-4.6 22Z" fill="#e2e8f0"/>
      </svg>`;
  }
}

function formatWibStamp(isoOrDate) {
  const d = isoOrDate ? new Date(isoOrDate) : new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute} WIB`;
}

function formatDisplayDate(dateStr) {
  if (!dateStr) return "-";
  const [y, m, d] = dateStr.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  return `${d} ${MONTH_NAMES[m - 1]} ${y}`;
}

function applyMood(moodName) {
  const target = moodName === "realtime" ? liveMood : moodName;
  document.documentElement.setAttribute("data-mood", target);
}

function normalizeRecord(raw) {
  if (!raw || typeof raw !== "object") return null;
  const rawDate = raw.date || (raw.timestamp ? String(raw.timestamp).slice(0, 10) : "");
  const temp = Number(raw.temperature_c ?? raw.temperature ?? raw.temp);
  if (!Number.isFinite(temp)) return null;

  const humidity = Number(raw.humidity_pct ?? raw.humidity ?? raw.relative_humidity ?? 0);
  const tempMin = Number(raw.temp_min_c ?? raw.tempMin ?? raw.min_temp ?? Math.floor(temp));
  const tempMax = Number(raw.temp_max_c ?? raw.tempMax ?? raw.max_temp ?? Math.ceil(temp));
  const weatherCode = Number(raw.weather_code ?? raw.weatherCode ?? 3);
  const session = raw.session || raw.slot || "Malam";
  const condition = raw.condition || raw.label || getWeatherInfo(weatherCode, session !== "Malam").label;
  const mood = raw.mood || getWeatherInfo(weatherCode, session !== "Malam").mood;

  return {
    date: rawDate,
    timestamp: raw.timestamp || raw.fetched_at || `${rawDate}T00:00:00+07:00`,
    session,
    temp,
    humidity: Number.isFinite(humidity) ? humidity : 0,
    tempMin: Number.isFinite(tempMin) ? tempMin : Math.floor(temp),
    tempMax: Number.isFinite(tempMax) ? tempMax : Math.ceil(temp),
    weatherCode,
    condition,
    mood,
  };
}

function renderCurrentAndForecast(data) {
  const cur = data.current;
  const daily = data.daily;
  const info = getWeatherInfo(cur.weather_code, cur.is_day);

  liveMood = info.mood;
  applyMood(activePreview);

  els.currentTemp.textContent = `${Math.round(cur.temperature_2m)}°`;
  els.currentCondition.textContent = info.label;
  els.currentCaption.textContent = info.caption;
  els.currentIcon.innerHTML = getWeatherSvg(info.kind);

  els.metricFeels.textContent = `${Math.round(cur.apparent_temperature)}°C`;
  els.metricHumidity.textContent = `${Math.round(cur.relative_humidity_2m)}%`;
  els.metricWind.textContent = `${Math.round(cur.wind_speed_10m)} km/j`;
  els.metricRain.textContent = `${Math.round(daily.precipitation_probability_max?.[0] ?? 0)}%`;
  els.updatedAt.textContent = `Live ${formatWibStamp(new Date())}`;

  const mins = daily.temperature_2m_min || [];
  const maxs = daily.temperature_2m_max || [];
  const globalMin = Math.min(...mins);
  const globalMax = Math.max(...maxs);
  const span = Math.max(globalMax - globalMin, 1);

  els.forecastList.innerHTML = (daily.time || [])
    .map((dateStr, idx) => {
      const d = new Date(`${dateStr}T00:00:00+07:00`);
      const label = idx === 0 ? "Hari ini" : DAY_NAMES[d.getDay()];
      const rainPct = Math.round(daily.precipitation_probability_max?.[idx] ?? 0);
      const tMin = Math.round(mins[idx] ?? 0);
      const tMax = Math.round(maxs[idx] ?? 0);
      const left = ((mins[idx] - globalMin) / span) * 100;
      const width = Math.max(((maxs[idx] - mins[idx]) / span) * 100, 10);
      const wInfo = getWeatherInfo(daily.weather_code?.[idx] ?? 3, 1);

      return `
        <div class="forecast-row">
          <span class="forecast-day">${escapeHtml(label)}</span>
          <span class="forecast-rain">
            ${getWeatherSvg(wInfo.kind)}
            <span>${rainPct}%</span>
          </span>
          <span class="forecast-temp forecast-temp--min">${tMin}°</span>
          <div class="temp-track">
            <span class="temp-bar" style="left:${left.toFixed(1)}%;width:${Math.min(width, 100 - left).toFixed(1)}%;"></span>
          </div>
          <span class="forecast-temp forecast-temp--max">${tMax}°</span>
        </div>
      `;
    })
    .join("");
}

function renderAnalytics(records) {
  const uniqueDays = new Set(records.map((r) => r.date)).size;
  const countsByCond = new Map();
  records.forEach((r) => countsByCond.set(r.condition, (countsByCond.get(r.condition) || 0) + 1));
  const dominant = [...countsByCond.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "Belum ada";

  els.analyticsMeta.textContent = records.length ? `${records.length} sesi dalam ${uniqueDays} hari • Dominan ${dominant}` : "Belum ada arsip sesi";

  els.slotSummaryGrid.innerHTML = SLOT_META.map((slot) => {
    const items = records.filter((r) => r.session.toLowerCase() === slot.key.toLowerCase());
    if (!items.length) {
      return `
        <div class="sub-card slot-box">
          <span class="slot-box__label">${slot.label}</span>
          <span class="slot-box__temp">—</span>
          <span class="slot-box__sub">Belum ada (${slot.range})</span>
        </div>
      `;
    }
    const avgTemp = items.reduce((s, x) => s + x.temp, 0) / items.length;
    const avgHum = Math.round(items.reduce((s, x) => s + x.humidity, 0) / items.length);
    return `
      <div class="sub-card slot-box">
        <span class="slot-box__label">${slot.label}</span>
        <span class="slot-box__temp">${avgTemp.toFixed(1)}°C</span>
        <span class="slot-box__sub">${items.length}x &bull; Lembap ${avgHum}%</span>
      </div>
    `;
  }).join("");
}

function renderSessions(records) {
  const sorted = [...records].sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
  els.sessionCount.textContent = `${sorted.length} catatan tersimpan`;

  if (!sorted.length) {
    els.sessionGrid.innerHTML = `
      <div class="sub-card session-card session-card--placeholder">
        <strong>Belum ada catatan sesi</strong>
        <span>Arsip otomatis berjalan pukul 07:17, 12:17, dan 16:17 WIB via GitHub Actions.</span>
      </div>
    `;
    return;
  }

  const cardsHtml = sorted.slice(0, 12).map((item) => {
    const info = getWeatherInfo(item.weatherCode, item.session !== "Malam");
    return `
      <article class="sub-card session-card">
        <div class="session-card__top">
          <div>
            <div class="session-card__date">${escapeHtml(formatDisplayDate(item.date))}</div>
            <span class="session-badge">${escapeHtml(item.session)}</span>
          </div>
          <div class="session-card__icon" aria-hidden="true">${getWeatherSvg(info.kind)}</div>
        </div>
        <div class="session-card__temp">${Math.round(item.temp)}°C</div>
        <div class="session-card__meta">
          <span class="session-card__cond">
            <span class="session-dot" aria-hidden="true"></span>
            ${escapeHtml(item.condition)}
          </span>
          <span class="session-card__range">${Math.round(item.tempMin)}°–${Math.round(item.tempMax)}°</span>
        </div>
      </article>
    `;
  });

  // Hindari ruang kosong besar di sisi kanan saat arsip baru 1
  if (sorted.length === 1) {
    cardsHtml.push(`
      <article class="sub-card session-card session-card--placeholder">
        <strong>Menunggu arsip berikutnya</strong>
        <span>Jadwal otomatis GitHub Actions: 07:17, 12:17, dan 16:17 WIB.</span>
      </article>
    `);
  }

  els.sessionGrid.innerHTML = cardsHtml.join("");
}

async function loadHistory() {
  try {
    const res = await fetch(`./data/history.json?v=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return [];
    const payload = await res.json();
    const list = Array.isArray(payload) ? payload : payload.entries || payload.records || payload.sessions || [];
    return list.map(normalizeRecord).filter(Boolean);
  } catch {
    return [];
  }
}

function refreshTrendImage() {
  if (!els.trendChartImg) return;
  els.trendFallback.hidden = true;
  els.trendChartImg.hidden = false;
  els.trendChartImg.src = `./assets/trend-chart.svg?v=${Date.now()}`;
}

els.trendChartImg?.addEventListener("error", () => {
  els.trendChartImg.hidden = true;
  els.trendFallback.hidden = false;
});

async function loadAll() {
  els.refreshBtn.disabled = true;
  els.refreshBtn.textContent = "Memuat...";

  try {
    const [weatherRes, history] = await Promise.all([fetch(OPEN_METEO_URL, { cache: "no-store" }), loadHistory()]);
    if (!weatherRes.ok) throw new Error(`HTTP ${weatherRes.status}`);
    const weather = await weatherRes.json();

    renderCurrentAndForecast(weather);
    renderAnalytics(history);
    renderSessions(history);
    refreshTrendImage();
  } catch (err) {
    console.error("Gagal memuat cuaca:", err);
    els.updatedAt.textContent = "Gagal memuat data realtime";
  } finally {
    els.refreshBtn.disabled = false;
    els.refreshBtn.textContent = "Segarkan";
  }
}

els.refreshBtn?.addEventListener("click", loadAll);

els.moodSwitcher?.addEventListener("click", (event) => {
  const btn = event.target.closest("button[data-preview]");
  if (!btn) return;
  activePreview = btn.dataset.preview;
  els.moodSwitcher.querySelectorAll(".mood-pill").forEach((pill) => {
    pill.classList.toggle("is-active", pill === btn);
  });
  applyMood(activePreview);
});

loadAll();
