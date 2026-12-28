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
    return { condition: isDay ? "Cerah" : "Cerah Malam", mood: isDay ? "cerah" : "malam", group: "cerah" };
  }
  if (code === 2 || code === 3 || code === 45 || code === 48) {
    return { condition: code === 2 ? "Cerah Berawan" : "Berawan", mood: isDay ? "berawan" : "malam", group: "berawan" };
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return { condition: code >= 63 || code >= 81 ? "Hujan" : "Gerimis", mood: "hujan", group: "hujan" };
  }
  if (code >= 95) {
    return { condition: "Badai Petir", mood: "badai", group: "hujan" };
  }
  return { condition: "Berawan", mood: isDay ? "berawan" : "malam", group: "berawan" };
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
    <!-- Background bergaya Today Card -->
    <rect x="0.75" y="0.75" width="878.5" height="338.5" rx="20" fill="url(#cardBg)" stroke="rgba(255,255,255,0.12)" stroke-width="1.5" />
    <rect x="0.75" y="0.75" width="878.5" height="338.5" rx="20" fill="url(#ambientGlow)" />

    <!-- Header -->
    <text x="32" y="34" font-size="11.5" font-weight="700" letter-spacing="1.1" fill="${t.accent}">JURNAL IKLIM PURWOKERTO • AUTO-ARCHIVE</text>
    <text x="848" y="34" text-anchor="end" font-size="11.5" fill="#94a3b8">${escapeXml(stampLabel)}</text>
    <text x="32" y="62" font-size="22" font-weight="700" fill="#f8fafc">Rata-Rata Suhu per Sesi</text>
    <text x="32" y="83" font-size="12.5" fill="#94a3b8">${records.length} catatan sesi tersimpan dalam ${dayCount} hari</text>

    <!-- Gridlines & Y-Axis -->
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

    <!-- Bars -->
    ${barMarkup}

    <!-- Panel Kaca Rekor -->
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

    <!-- Footer SVG -->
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
  writeFileSync(join("assets", "trend-chart.svg"), buildTrendSvg(history, stampLabel), "utf8");

  console.log(`Updated Purwokerto Sky Mood (${stampLabel}) — ${history.length} total sesi.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
