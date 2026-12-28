import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const LAT = -7.4214;
const LON = 109.2344;
const TIMEZONE = "Asia/Jakarta";
const OPEN_METEO_URL =
  `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}` +
  `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m` +
  `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
  `&timezone=${encodeURIComponent(TIMEZONE)}&forecast_days=7`;

const MOOD_THEMES = {
  cerah: {
    bgStart: "#122844",
    bgMid: "#1b3b63",
    bgEnd: "#0e1c31",
    glow: "#fbbf24",
    accent: "#fbbf24",
    barTop: "#fde047",
    barBot: "#f59e0b",
  },
  berawan: {
    bgStart: "#121d2d",
    bgMid: "#1c293d",
    bgEnd: "#0c1320",
    glow: "#60a5fa",
    accent: "#38bdf8",
    barTop: "#60a5fa",
    barBot: "#3b82f6",
  },
  hujan: {
    bgStart: "#0e1929",
    bgMid: "#15263d",
    bgEnd: "#09111c",
    glow: "#38bdf8",
    accent: "#67e8f9",
    barTop: "#38bdf8",
    barBot: "#2563eb",
  },
  badai: {
    bgStart: "#101222",
    bgMid: "#1a1d35",
    bgEnd: "#090b14",
    glow: "#818cf8",
    accent: "#a5b4fc",
    barTop: "#818cf8",
    barBot: "#4f46e5",
  },
  malam: {
    bgStart: "#0d1524",
    bgMid: "#162033",
    bgEnd: "#080d17",
    glow: "#facc15",
    accent: "#7dd3fc",
    barTop: "#60a5fa",
    barBot: "#3b82f6",
  },
};

function escapeXml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function getWibParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  return Object.fromEntries(parts.map((p) => [p.type, p.value]));
}

function resolveSession(hourNum) {
  if (hourNum >= 4 && hourNum <= 10) return "Pagi";
  if (hourNum >= 11 && hourNum <= 14) return "Siang";
  if (hourNum >= 15 && hourNum <= 18) return "Sore";
  return "Malam";
}

function mapWeather(code, isDay = 1) {
  if (code === 0 || code === 1) {
    return {
      condition: isDay ? "Cerah" : "Cerah Malam",
      mood: isDay ? "cerah" : "malam",
      group: "cerah",
      caption: isDay ? "Langit terbuka dan terang di atas Purwokerto." : "Malam tenang dengan langit jernih di atas Purwokerto.",
      kind: isDay ? "sun" : "moon",
    };
  }
  if (code === 2 || code === 3 || code === 45 || code === 48) {
    return {
      condition: code === 2 ? "Cerah Berawan" : "Berawan",
      mood: isDay ? "berawan" : "malam",
      group: "berawan",
      caption: isDay ? "Awan lembut menaungi langit Purwokerto hari ini." : "Malam teduh berselimut awan di atas Purwokerto.",
      kind: isDay ? "cloud" : "cloud-moon",
    };
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return {
      condition: code >= 63 || code >= 81 ? "Hujan" : "Gerimis",
      mood: "hujan",
      group: "hujan",
      caption: "Rintik hujan membasahi sudut-sudut Purwokerto.",
      kind: "rain",
    };
  }
  if (code >= 95) {
    return {
      condition: "Badai Petir",
      mood: "badai",
      group: "hujan",
      caption: "Awan tebal disertai potensi petir di sekitar Purwokerto.",
      kind: "storm",
    };
  }
  return {
    condition: "Berawan",
    mood: isDay ? "berawan" : "malam",
    group: "berawan",
    caption: "Suasana langit tenang di atas Purwokerto.",
    kind: isDay ? "cloud" : "cloud-moon",
  };
}

function getWeatherIconInner(kind) {
  switch (kind) {
    case "sun":
      return `
        <circle cx="32" cy="32" r="14" fill="#fbbf24" />
        <g stroke="#fde047" stroke-width="3.2" stroke-linecap="round">
          <line x1="32" y1="8" x2="32" y2="14" /><line x1="32" y1="50" x2="32" y2="56" />
          <line x1="8" y1="32" x2="14" y2="32" /><line x1="50" y1="32" x2="56" y2="32" />
          <line x1="15" y1="15" x2="19.5" y2="19.5" /><line x1="44.5" y1="44.5" x2="49" y2="49" />
          <line x1="49" y1="15" x2="44.5" y2="19.5" /><line x1="19.5" y1="44.5" x2="15" y2="49" />
        </g>`;
    case "moon":
      return `<path d="M41.5 14.5A19 19 0 1 0 49.5 42 15.5 15.5 0 0 1 41.5 14.5Z" fill="#facc15" />`;
    case "cloud-moon":
      return `
        <path d="M26 11a14 14 0 1 0 12 21.3A11.5 11.5 0 0 1 26 11Z" fill="#facc15" />
        <path d="M22 48h25a10 10 0 0 0 1.4-19.9A13 13 0 0 0 23.6 26a9.5 9.5 0 0 0-1.6 18.8V48Z" fill="#e2e8f0" />`;
    case "rain":
      return `
        <path d="M18 39h27a9.5 9.5 0 0 0 1.3-18.9A12.5 12.5 0 0 0 22.5 18a9 9 0 0 0-4.5 21Z" fill="#cbd5e1" />
        <g stroke="#38bdf8" stroke-width="3" stroke-linecap="round">
          <line x1="23" y1="44" x2="20" y2="53" /><line x1="33" y1="44" x2="30" y2="53" /><line x1="43" y1="44" x2="40" y2="53" />
        </g>`;
    case "storm":
      return `
        <path d="M17 37h28a9.5 9.5 0 0 0 1.3-18.9A12.5 12.5 0 0 0 22.5 16a9 9 0 0 0-5.5 21Z" fill="#94a3b8" />
        <path d="M34 39l-8 11h6l-2 9 10-12h-6l3-8h-3Z" fill="#facc15" />`;
    default:
      return `<path d="M18 44h28a10 10 0 0 0 1.4-19.9A13 13 0 0 0 22.6 22a9.5 9.5 0 0 0-4.6 22Z" fill="#e2e8f0" />`;
  }
}

function shortDate(dateStr) {
  if (!dateStr || dateStr.length < 10) return "-";
  return dateStr.slice(5, 10);
}

function loadHistory(filePath) {
  if (!existsSync(filePath)) return [];
  try {
    const parsed = JSON.parse(readFileSync(filePath, "utf8"));
    const list = Array.isArray(parsed) ? parsed : parsed.entries || parsed.records || parsed.sessions || [];
    return list
      .map((raw) => {
        const temp = Number(raw.temperature_c ?? raw.temperature ?? raw.temp);
        if (!Number.isFinite(temp)) return null;
        const weatherCode = Number(raw.weather_code ?? raw.weatherCode ?? 3);
        const session = raw.session || raw.slot || "Malam";
        const info = mapWeather(weatherCode, session !== "Malam" ? 1 : 0);
        return {
          date: raw.date || String(raw.timestamp || "").slice(0, 10),
          timestamp: raw.timestamp || raw.fetched_at || "",
          session,
          temperature_c: temp,
          apparent_temperature_c: Number(raw.apparent_temperature_c ?? temp),
          humidity_pct: Number(raw.humidity_pct ?? raw.humidity ?? 0),
          wind_kmh: Number(raw.wind_kmh ?? 0),
          precip_prob_pct: Number(raw.precip_prob_pct ?? 0),
          temp_min_c: Number(raw.temp_min_c ?? raw.tempMin ?? Math.floor(temp)),
          temp_max_c: Number(raw.temp_max_c ?? raw.tempMax ?? Math.ceil(temp)),
          weather_code: weatherCode,
          condition: raw.condition || raw.label || info.condition,
          mood: raw.mood || info.mood,
        };
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

function buildTodayCardSvg(entry, stampLabel, isDay) {
  const info = mapWeather(entry.weather_code, isDay);
  const t = MOOD_THEMES[entry.mood] || MOOD_THEMES.berawan;

  const tempInt = Math.round(entry.temperature_c);
  const tempText = `${tempInt}°`;
  const condX = 58 + String(tempInt).length * 41 + 42;

  const metrics = [
    { label: "Terasa", value: `${Math.round(entry.apparent_temperature_c)}°C` },
    { label: "Kelembapan", value: `${Math.round(entry.humidity_pct)}%` },
    { label: "Angin", value: `${Math.round(entry.wind_kmh)} km/j` },
    { label: "Peluang Hujan", value: `${Math.round(entry.precip_prob_pct)}%` },
  ];

  const cardW = 180.5;
  const gap = 14;
  const metricMarkup = metrics
    .map((m, i) => {
      const x = 58 + i * (cardW + gap);
      return `
        <rect x="${x.toFixed(1)}" y="226" width="${cardW}" height="64" rx="14"
              fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.09)" stroke-width="1" />
        <text x="${(x + 18).toFixed(1)}" y="248" font-size="11.5" fill="#94a3b8">${m.label}</text>
        <text x="${(x + 18).toFixed(1)}" y="273" font-size="17.5" font-weight="700" fill="#f8fafc">${escapeXml(m.value)}</text>
      `;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 340" width="880" height="340" role="img" aria-label="Banner Cuaca Purwokerto Sky Mood">
  <defs>
    <linearGradient id="outerBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#070c14" />
      <stop offset="55%" stop-color="#0b121e" />
      <stop offset="100%" stop-color="#070b12" />
    </linearGradient>
    <linearGradient id="innerBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.bgStart}" stop-opacity="0.72" />
      <stop offset="100%" stop-color="${t.bgEnd}" stop-opacity="0.88" />
    </linearGradient>
    <radialGradient id="todayGlow" cx="82%" cy="22%" r="55%">
      <stop offset="0%" stop-color="${t.glow}" stop-opacity="0.20" />
      <stop offset="100%" stop-color="${t.glow}" stop-opacity="0" />
    </radialGradient>
  </defs>

  <g font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif">
    <!-- Backdrop gelap penuh -->
    <rect x="0.75" y="0.75" width="878.5" height="338.5" rx="22" fill="url(#outerBg)" stroke="rgba(255,255,255,0.08)" stroke-width="1.5" />

    <!-- Header Sky Mood -->
    <text x="30" y="34" font-size="11.5" font-weight="600" letter-spacing="1.4" fill="#94a3b8">PURWOKERTO, JAWA TENGAH</text>
    <text x="30" y="64" font-size="28" font-weight="800" letter-spacing="-0.6" fill="#f8fafc">Sky Mood</text>

    <!-- Badge LIVE & Timestamp -->
    <rect x="568" y="36" width="76" height="28" rx="14" fill="rgba(16,185,129,0.14)" stroke="rgba(52,211,153,0.36)" stroke-width="1" />
    <circle cx="586" cy="50" r="3.8" fill="#34d399" />
    <text x="598" y="54" font-size="11" font-weight="700" letter-spacing="0.6" fill="#6ee7b7">LIVE</text>
    <text x="850" y="54" text-anchor="end" font-size="12" fill="#94a3b8">Update ${escapeXml(stampLabel)}</text>

    <!-- Inner Glass Card -->
    <rect x="28" y="88" width="824" height="224" rx="20" fill="url(#innerBg)" stroke="rgba(255,255,255,0.12)" stroke-width="1.2" />
    <rect x="28" y="88" width="824" height="224" rx="20" fill="url(#todayGlow)" />

    <!-- Suhu & Kondisi -->
    <text x="58" y="168" font-size="68" font-weight="800" letter-spacing="-2.5" fill="#f8fafc">${escapeXml(tempText)}</text>
    <text x="${condX}" y="168" font-size="25" font-weight="700" fill="#f8fafc">${escapeXml(entry.condition)}</text>
    <text x="58" y="200" font-size="14.5" fill="#cbd5e1">${escapeXml(info.caption)}</text>

    <!-- Ikon Cuaca -->
    <g transform="translate(728, 112) scale(1.45)">
      ${getWeatherIconInner(info.kind)}
    </g>

    <!-- 4 Kotak Metrik -->
    ${metricMarkup}
  </g>
</svg>`;
}

function buildTrendSvg(records, stampLabel) {
  const slots = ["Pagi", "Siang", "Sore", "Malam"];
  const slotStats = slots.map((name) => {
    const items = records.filter((r) => r.session.toLowerCase() === name.toLowerCase());
    const avg = items.length ? items.reduce((sum, x) => sum + x.temperature_c, 0) / items.length : null;
    return { name, count: items.length, avg };
  });

  const dayCount = new Set(records.map((r) => r.date)).size;
  const moodCounts = new Map();
  let cerahCount = 0;
  let berawanCount = 0;
  let hujanCount = 0;

  for (const r of records) {
    moodCounts.set(r.mood, (moodCounts.get(r.mood) || 0) + 1);
    const grp = mapWeather(r.weather_code, r.session !== "Malam" ? 1 : 0).group;
    if (grp === "cerah") cerahCount += 1;
    else if (grp === "hujan") hujanCount += 1;
    else berawanCount += 1;
  }

  const dominantMood = [...moodCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "berawan";
  const t = MOOD_THEMES[dominantMood] || MOOD_THEMES.berawan;

  const total = Math.max(records.length, 1);
  const pctCerah = Math.round((cerahCount / total) * 100);
  const pctHujan = Math.round((hujanCount / total) * 100);
  const pctBerawan = records.length ? Math.max(0, 100 - pctCerah - pctHujan) : 0;

  const barTotalW = 288;
  const cerahW = records.length ? Math.round((cerahCount / total) * barTotalW) : 0;
  const hujanW = records.length ? Math.round((hujanCount / total) * barTotalW) : 0;
  const berawanW = records.length ? Math.max(0, barTotalW - cerahW - hujanW) : 0;

  const hottest = records.reduce((a, b) => (b.temperature_c > a.temperature_c ? b : a), records[0]);
  const coldest = records.reduce((a, b) => (b.temperature_c < a.temperature_c ? b : a), records[0]);
  const humidest = records.reduce((a, b) => (b.humidity_pct > a.humidity_pct ? b : a), records[0]);

  const morningAvg = slotStats[0].avg;
  const noonAvg = slotStats[1].avg;
  const deltaText = morningAvg !== null && noonAvg !== null ? `${noonAvg - morningAvg >= 0 ? "+" : ""}${(noonAvg - morningAvg).toFixed(1)}°C` : "Menunggu pagi & siang";

  const validAvgs = slotStats.map((s) => s.avg).filter((v) => v !== null);
  const minVal = validAvgs.length ? Math.floor(Math.min(...validAvgs, 20) / 2) * 2 - 2 : 18;
  const maxVal = validAvgs.length ? Math.ceil(Math.max(...validAvgs, 34) / 2) * 2 + 2 : 38;
  const midVal = Math.round((minVal + maxVal) / 2);
  const yTop = 122;
  const yBottom = 246;
  const plotH = yBottom - yTop;
  const span = Math.max(maxVal - minVal, 1);

  const barMarkup = slotStats
    .map((s, i) => {
      const center = 68 + 107 * i + 53.5;
      const barW = 54;
      const x = center - barW / 2;
      const hasData = s.avg !== null;

      let shape = "";
      if (hasData) {
        const clamped = Math.min(Math.max(s.avg, minVal), maxVal);
        const h = Math.max(((clamped - minVal) / span) * plotH, 14);
        const y = yBottom - h;
        shape = `
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${h.toFixed(1)}" rx="9" fill="url(#barGrad)" />
          <text x="${center.toFixed(1)}" y="${(y - 9).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="700" fill="#f8fafc">${s.avg.toFixed(1)}°</text>
        `;
      } else {
        shape = `
          <rect x="${x.toFixed(1)}" y="${(yBottom - 26).toFixed(1)}" width="${barW}" height="26" rx="8"
                fill="rgba(255,255,255,0.03)" stroke="rgba(148,163,184,0.28)" stroke-dasharray="4 4" stroke-width="1.2" />
        `;
      }

      return `
        ${shape}
        <text x="${center.toFixed(1)}" y="268" text-anchor="middle" font-size="12.5" font-weight="${hasData ? "700" : "600"}" fill="${hasData ? "#f1f5f9" : "#94a3b8"}">${s.name}</text>
        <text x="${center.toFixed(1)}" y="284" text-anchor="middle" font-size="10.5" fill="#94a3b8">${s.count} sesi</text>
      `;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 340" width="880" height="340" role="img" aria-label="Grafik Rata-Rata Suhu per Sesi Purwokerto">
  <defs>
    <linearGradient id="cardBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.bgStart}" />
      <stop offset="52%" stop-color="${t.bgMid}" />
      <stop offset="100%" stop-color="${t.bgEnd}" />
    </linearGradient>
    <radialGradient id="ambientGlow" cx="88%" cy="16%" r="50%">
      <stop offset="0%" stop-color="${t.glow}" stop-opacity="0.20" />
      <stop offset="100%" stop-color="${t.glow}" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="barGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${t.barTop}" />
      <stop offset="100%" stop-color="${t.barBot}" />
    </linearGradient>
    <clipPath id="propClip">
      <rect x="540" y="264" width="${barTotalW}" height="6" rx="3" />
    </clipPath>
  </defs>

  <g font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif">
    <rect x="0.75" y="0.75" width="878.5" height="338.5" rx="20" fill="url(#cardBg)" stroke="rgba(255,255,255,0.12)" stroke-width="1.5" />
    <rect x="0.75" y="0.75" width="878.5" height="338.5" rx="20" fill="url(#ambientGlow)" />

    <text x="32" y="34" font-size="11.5" font-weight="700" letter-spacing="1.1" fill="${t.accent}">JURNAL IKLIM PURWOKERTO • AUTO-ARCHIVE</text>
    <text x="848" y="34" text-anchor="end" font-size="11.5" fill="#94a3b8">${escapeXml(stampLabel)}</text>
    <text x="32" y="62" font-size="22" font-weight="700" fill="#f8fafc">Rata-Rata Suhu per Sesi</text>
    <text x="32" y="83" font-size="12.5" fill="#94a3b8">${records.length} catatan sesi tersimpan dalam ${dayCount} hari</text>

    <g stroke="rgba(255,255,255,0.08)" stroke-width="1">
      <line x1="68" y1="${yTop}" x2="496" y2="${yTop}" />
      <line x1="68" y1="${(yTop + plotH / 2).toFixed(1)}" x2="496" y2="${(yTop + plotH / 2).toFixed(1)}" stroke-dasharray="3 4" />
      <line x1="68" y1="${yBottom}" x2="496" y2="${yBottom}" />
    </g>
    <g font-size="11" fill="#94a3b8" text-anchor="end">
      <text x="58" y="${yTop + 4}">${maxVal}°</text>
      <text x="58" y="${(yTop + plotH / 2 + 4).toFixed(1)}">${midVal}°</text>
      <text x="58" y="${yBottom + 4}">${minVal}°</text>
    </g>

    ${barMarkup}

    <rect x="520" y="108" width="328" height="176" rx="16" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.11)" stroke-width="1" />
    <text x="540" y="135" font-size="13" font-weight="700" fill="#f1f5f9">Rekor Selama Pencatatan</text>

    <text x="540" y="164" font-size="12" fill="#94a3b8">Tertinggi</text>
    <text x="828" y="164" text-anchor="end" font-size="12.5" font-weight="700" fill="#fb923c">${hottest.temperature_c.toFixed(1)}°C (${escapeXml(shortDate(hottest.date))})</text>
    <line x1="540" y1="176" x2="828" y2="176" stroke="rgba(255,255,255,0.08)" />

    <text x="540" y="196" font-size="12" fill="#94a3b8">Terendah</text>
    <text x="828" y="196" text-anchor="end" font-size="12.5" font-weight="700" fill="#38bdf8">${coldest.temperature_c.toFixed(1)}°C (${escapeXml(shortDate(coldest.date))})</text>
    <line x1="540" y1="208" x2="828" y2="208" stroke="rgba(255,255,255,0.08)" />

    <text x="540" y="228" font-size="12" fill="#94a3b8">Paling lembap</text>
    <text x="828" y="228" text-anchor="end" font-size="12.5" font-weight="700" fill="#f8fafc">${Math.round(humidest.humidity_pct)}% (${escapeXml(shortDate(humidest.date))})</text>

    <text x="540" y="254" font-size="10" fill="#cbd5e1">Proporsi Kondisi (${pctCerah}% Cerah • ${pctBerawan}% Berawan • ${pctHujan}% Hujan)</text>
    <rect x="540" y="264" width="${barTotalW}" height="6" rx="3" fill="rgba(255,255,255,0.10)" />
    <g clip-path="url(#propClip)">
      <rect x="540" y="264" width="${cerahW}" height="6" fill="#fbbf24" />
      <rect x="${540 + cerahW}" y="264" width="${berawanW}" height="6" fill="#64748b" />
      <rect x="${540 + cerahW + berawanW}" y="264" width="${hujanW}" height="6" fill="#38bdf8" />
    </g>

    <line x1="32" y1="302" x2="848" y2="302" stroke="rgba(255,255,255,0.08)" />
    <text x="32" y="322" font-size="11" fill="#94a3b8">Web: cuaca realtime di browser  •  Arsip 3× sehari (07:17, 12:17, 16:17 WIB)  •  Selisih siang–pagi: ${escapeXml(deltaText)}</text>
  </g>
</svg>`;
}

function toCsv(records) {
  const header = "date,timestamp,session,temperature_c,apparent_temperature_c,humidity_pct,wind_kmh,precip_prob_pct,temp_min_c,temp_max_c,weather_code,condition,mood";
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = records.map((r) =>
    [r.date, r.timestamp, r.session, r.temperature_c, r.apparent_temperature_c, r.humidity_pct, r.wind_kmh, r.precip_prob_pct, r.temp_min_c, r.temp_max_c, r.weather_code, r.condition, r.mood].map(esc).join(","),
  );
  return [header, ...rows].join("\n") + "\n";
}

async function main() {
  const res = await fetch(OPEN_METEO_URL);
  if (!res.ok) throw new Error(`Gagal fetch Open-Meteo: HTTP ${res.status}`);
  const data = await res.json();

  const wib = getWibParts(new Date());
  const dateStr = `${wib.year}-${wib.month}-${wib.day}`;
  const stampLabel = `${dateStr} ${wib.hour}:${wib.minute} WIB`;
  const session = resolveSession(Number(wib.hour));

  const cur = data.current;
  const daily = data.daily;
  const info = mapWeather(cur.weather_code, cur.is_day);

  const entry = {
    date: dateStr,
    timestamp: `${dateStr}T${wib.hour}:${wib.minute}:00+07:00`,
    session,
    temperature_c: Number(cur.temperature_2m),
    apparent_temperature_c: Number(cur.apparent_temperature),
    humidity_pct: Math.round(Number(cur.relative_humidity_2m)),
    wind_kmh: Math.round(Number(cur.wind_speed_10m)),
    precip_prob_pct: Math.round(Number(daily.precipitation_probability_max?.[0] ?? 0)),
    temp_min_c: Math.round(Number(daily.temperature_2m_min?.[0] ?? cur.temperature_2m)),
    temp_max_c: Math.round(Number(daily.temperature_2m_max?.[0] ?? cur.temperature_2m)),
    weather_code: Number(cur.weather_code),
    condition: info.condition,
    mood: info.mood,
  };

  mkdirSync("data", { recursive: true });
  mkdirSync("assets", { recursive: true });

  const historyPath = join("data", "history.json");
  const history = loadHistory(historyPath);
  const idx = history.findIndex((r) => r.date === entry.date && r.session === entry.session);
  if (idx >= 0) history[idx] = entry;
  else history.push(entry);

  history.sort((a, b) => String(a.timestamp).localeCompare(String(b.timestamp)));

  writeFileSync(join("data", "latest.json"), JSON.stringify({ updated_at: stampLabel, ...entry }, null, 2) + "\n", "utf8");
  writeFileSync(historyPath, JSON.stringify(history, null, 2) + "\n", "utf8");
  writeFileSync(join("data", "history.csv"), toCsv(history), "utf8");
  writeFileSync(join("assets", "today-card.svg"), buildTodayCardSvg(entry, stampLabel, cur.is_day), "utf8");
  writeFileSync(join("assets", "trend-chart.svg"), buildTrendSvg(history, stampLabel), "utf8");

  console.log(`Updated Purwokerto Sky Mood (${stampLabel}) — ${history.length} total sesi.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
