import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'data');
const ASSETS_DIR = path.join(ROOT, 'assets');
const LATEST_PATH = path.join(DATA_DIR, 'latest.json');
const HISTORY_JSON_PATH = path.join(DATA_DIR, 'history.json');
const HISTORY_CSV_PATH = path.join(DATA_DIR, 'history.csv');
const CARD_SVG_PATH = path.join(ASSETS_DIR, 'today-card.svg');
const README_PATH = path.join(ROOT, 'README.md');

const LAT = -7.4244;
const LON = 109.2396;
const LOCATION_LABEL = 'Purwokerto, Jawa Tengah';
const MAX_HISTORY_DAYS = 365;

const API_URL =
  `https://api.open-meteo.com/v1/forecast` +
  `?latitude=${LAT}&longitude=${LON}` +
  `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m` +
  `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max` +
  `&timezone=Asia%2FJakarta` +
  `&forecast_days=7`;

const MOOD_THEMES = {
  sunny: {
    label: 'Cerah',
    moodText: 'Langit bersih, cahaya hangat — pas buat aktivitas luar.',
    gradStart: '#0ea5e9',
    gradEnd: '#bae6fd',
    textPrimary: '#0f172a',
    textSecondary: 'rgba(15, 23, 42, 0.72)',
    pillBg: 'rgba(255, 255, 255, 0.45)',
    trackBg: 'rgba(15, 23, 42, 0.14)',
    barColor: '#0284c7',
    accent: '#f59e0b',
  },
  'partly-cloudy': {
    label: 'Cerah Berawan',
    moodText: 'Awan tipis melintas, cuaca terasa cukup bersahabat.',
    gradStart: '#38bdf8',
    gradEnd: '#e2e8f0',
    textPrimary: '#0f172a',
    textSecondary: 'rgba(15, 23, 42, 0.72)',
    pillBg: 'rgba(255, 255, 255, 0.5)',
    trackBg: 'rgba(15, 23, 42, 0.14)',
    barColor: '#0369a1',
    accent: '#f59e0b',
  },
  cloudy: {
    label: 'Berawan',
    moodText: 'Langit teduh berawan, cocok untuk fokus di depan layar.',
    gradStart: '#94a3b8',
    gradEnd: '#e2e8f0',
    textPrimary: '#0f172a',
    textSecondary: 'rgba(15, 23, 42, 0.72)',
    pillBg: 'rgba(255, 255, 255, 0.48)',
    trackBg: 'rgba(15, 23, 42, 0.16)',
    barColor: '#334155',
    accent: '#475569',
  },
  fog: {
    label: 'Berkabut',
    moodText: 'Udara lembap dan jarak pandang sedikit terbatas.',
    gradStart: '#cbd5e1',
    gradEnd: '#f1f5f9',
    textPrimary: '#0f172a',
    textSecondary: 'rgba(15, 23, 42, 0.7)',
    pillBg: 'rgba(255, 255, 255, 0.55)',
    trackBg: 'rgba(15, 23, 42, 0.14)',
    barColor: '#475569',
    accent: '#64748b',
  },
  drizzle: {
    label: 'Gerimis',
    moodText: 'Rintik ringan turun perlahan, suasana terasa adem.',
    gradStart: '#475569',
    gradEnd: '#94a3b8',
    textPrimary: '#f8fafc',
    textSecondary: 'rgba(248, 250, 252, 0.8)',
    pillBg: 'rgba(15, 23, 42, 0.25)',
    trackBg: 'rgba(255, 255, 255, 0.22)',
    barColor: '#bae6fd',
    accent: '#7dd3fc',
  },
  rain: {
    label: 'Hujan',
    moodText: 'Hujan membasahi jalanan — enak ditemani minuman hangat.',
    gradStart: '#1e3a5f',
    gradEnd: '#475569',
    textPrimary: '#f8fafc',
    textSecondary: 'rgba(248, 250, 252, 0.82)',
    pillBg: 'rgba(15, 23, 42, 0.28)',
    trackBg: 'rgba(255, 255, 255, 0.2)',
    barColor: '#7dd3fc',
    accent: '#38bdf8',
  },
  thunderstorm: {
    label: 'Badai Petir',
    moodText: 'Hujan disertai petir, lebih aman beraktivitas di dalam.',
    gradStart: '#0f172a',
    gradEnd: '#334155',
    textPrimary: '#f8fafc',
    textSecondary: 'rgba(248, 250, 252, 0.8)',
    pillBg: 'rgba(255, 255, 255, 0.12)',
    trackBg: 'rgba(255, 255, 255, 0.2)',
    barColor: '#fde047',
    accent: '#facc15',
  },
  'night-clear': {
    label: 'Malam Cerah',
    moodText: 'Langit malam bersih dan tenang untuk beristirahat.',
    gradStart: '#0f172a',
    gradEnd: '#1e3a8a',
    textPrimary: '#f8fafc',
    textSecondary: 'rgba(248, 250, 252, 0.8)',
    pillBg: 'rgba(255, 255, 255, 0.12)',
    trackBg: 'rgba(255, 255, 255, 0.2)',
    barColor: '#93c5fd',
    accent: '#fde68a',
  },
  'night-cloudy': {
    label: 'Malam Berawan',
    moodText: 'Malam teduh berselimut awan di atas Purwokerto.',
    gradStart: '#0f172a',
    gradEnd: '#334155',
    textPrimary: '#f8fafc',
    textSecondary: 'rgba(248, 250, 252, 0.78)',
    pillBg: 'rgba(255, 255, 255, 0.12)',
    trackBg: 'rgba(255, 255, 255, 0.2)',
    barColor: '#cbd5e1',
    accent: '#e2e8f0',
  },
};

function resolveMoodKey(code, isDay) {
  if (code === 0) return isDay ? 'sunny' : 'night-clear';
  if (code === 1 || code === 2) return isDay ? 'partly-cloudy' : 'night-cloudy';
  if (code === 3) return isDay ? 'cloudy' : 'night-cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if (code >= 95 && code <= 99) return 'thunderstorm';
  return isDay ? 'cloudy' : 'night-cloudy';
}

function describeWmoCode(code, isDay = 1) {
  const map = {
    0: isDay ? 'Cerah' : 'Malam Cerah',
    1: isDay ? 'Cerah Sebagian' : 'Cerah Berawan',
    2: 'Berawan Sebagian',
    3: 'Berawan',
    45: 'Berkabut',
    48: 'Kabut Tebal',
    51: 'Gerimis Ringan',
    53: 'Gerimis Sedang',
    55: 'Gerimis Lebat',
    56: 'Gerimis Dingin',
    57: 'Gerimis Dingin Lebat',
    61: 'Hujan Ringan',
    63: 'Hujan Sedang',
    65: 'Hujan Lebat',
    66: 'Hujan Dingin',
    67: 'Hujan Dingin Lebat',
    80: 'Hujan Lokal Ringan',
    81: 'Hujan Lokal Sedang',
    82: 'Hujan Lokal Lebat',
    95: 'Badai Petir',
    96: 'Badai Petir & Es',
    99: 'Badai Petir Lebat',
  };
  return map[code] ?? 'Berawan';
}

function getWibParts(date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const pick = (type) => parts.find((p) => p.type === type)?.value ?? '00';
  const dateWIB = `${pick('year')}-${pick('month')}-${pick('day')}`;
  const timeWIB = `${pick('hour')}:${pick('minute')}`;
  return { dateWIB, timeWIB, updatedAtWIB: `${dateWIB} ${timeWIB} WIB` };
}

function shortDayName(isoDate) {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(`${isoDate}T12:00:00+07:00`));
}

function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function escapeCsv(value) {
  return `"${String(value ?? '').replaceAll('"', '""')}"`;
}

function buildHeroIconInner(moodKey) {
  switch (moodKey) {
    case 'sunny':
      return `
        <circle cx="60" cy="60" r="22" fill="#facc15" />
        <g stroke="#fde047" stroke-width="5" stroke-linecap="round">
          <line x1="60" y1="16" x2="60" y2="27" />
          <line x1="60" y1="93" x2="60" y2="104" />
          <line x1="16" y1="60" x2="27" y2="60" />
          <line x1="93" y1="60" x2="104" y2="60" />
          <line x1="29" y1="29" x2="37" y2="37" />
          <line x1="83" y1="83" x2="91" y2="91" />
          <line x1="91" y1="29" x2="83" y2="37" />
          <line x1="37" y1="83" x2="29" y2="91" />
        </g>`;
    case 'partly-cloudy':
      return `
        <circle cx="46" cy="44" r="18" fill="#facc15" />
        <path d="M38 86h46a16 16 0 0 0 2-31.9A22 22 0 0 0 43.2 48 15 15 0 0 0 38 86Z" fill="#ffffff" />`;
    case 'fog':
      return `
        <path d="M30 58h60a14 14 0 0 0 1-27.9A20 20 0 0 0 51 28a14 14 0 0 0-21 30Z" fill="#ffffff" opacity="0.92" />
        <line x1="24" y1="72" x2="96" y2="72" stroke="#64748b" stroke-width="6" stroke-linecap="round" opacity="0.55" />
        <line x1="34" y1="86" x2="88" y2="86" stroke="#64748b" stroke-width="6" stroke-linecap="round" opacity="0.4" />`;
    case 'drizzle':
      return `
        <path d="M30 66h58a15 15 0 0 0 2-29.9A21 21 0 0 0 49.5 32 14 14 0 0 0 30 66Z" fill="#e2e8f0" />
        <circle cx="42" cy="82" r="3.5" fill="#bae6fd" />
        <circle cx="60" cy="88" r="3.5" fill="#bae6fd" />
        <circle cx="78" cy="82" r="3.5" fill="#bae6fd" />`;
    case 'rain':
      return `
        <path d="M30 64h58a15 15 0 0 0 2-29.9A21 21 0 0 0 49.5 30 14 14 0 0 0 30 64Z" fill="#e2e8f0" />
        <g stroke="#7dd3fc" stroke-width="5" stroke-linecap="round">
          <line x1="42" y1="76" x2="36" y2="92" />
          <line x1="60" y1="76" x2="54" y2="96" />
          <line x1="78" y1="76" x2="72" y2="92" />
        </g>`;
    case 'thunderstorm':
      return `
        <path d="M30 62h58a15 15 0 0 0 2-29.9A21 21 0 0 0 49.5 28 14 14 0 0 0 30 62Z" fill="#cbd5e1" />
        <polygon points="62,64 48,84 59,84 53,104 75,78 63,78" fill="#facc15" />`;
    case 'night-clear':
      return `
        <path d="M72 26a28 28 0 1 0 24 44 22 22 0 1 1-24-44Z" fill="#fde68a" />
        <circle cx="88" cy="30" r="3" fill="#fef3c7" />
        <circle cx="96" cy="44" r="2" fill="#fef3c7" />`;
    case 'night-cloudy':
      return `
        <path d="M52 24a18 18 0 1 0 15 28 14 14 0 1 1-15-28Z" fill="#fde68a" />
        <path d="M34 84h54a14 14 0 0 0 2-27.9A20 20 0 0 0 51.5 52 13 13 0 0 0 34 84Z" fill="#cbd5e1" />`;
    default:
      return `
        <path d="M30 74h58a16 16 0 0 0 2-31.9A22 22 0 0 0 47.5 38 15 15 0 0 0 30 74Z" fill="#ffffff" />`;
  }
}

function generateCardSvg(snapshot) {
  const theme = MOOD_THEMES[snapshot.current.moodKey] ?? MOOD_THEMES.cloudy;
  const width = 760;
  const height = 286;
  const padX = 36;
  const usableW = width - padX * 2;
  const colW = usableW / snapshot.daily.length;

  const mins = snapshot.daily.map((d) => d.tempMinC);
  const maxs = snapshot.daily.map((d) => d.tempMaxC);
  const globalMin = Math.min(...mins);
  const globalMax = Math.max(...maxs);
  const span = Math.max(1, globalMax - globalMin);

  const trackTop = 216;
  const trackBottom = 244;
  const trackH = trackBottom - trackTop;

  const dayColumns = snapshot.daily
    .map((d, i) => {
      const cx = padX + colW * i + colW / 2;
      const topRatio = (d.tempMaxC - globalMin) / span;
      const botRatio = (d.tempMinC - globalMin) / span;
      let barTop = trackBottom - topRatio * trackH;
      const barBot = trackBottom - botRatio * trackH;
      const barH = Math.max(6, barBot - barTop);
      barTop = Math.min(barTop, trackBottom - barH);

      const dayLabel = i === 0 ? 'Hari ini' : shortDayName(d.date);
      return `
        <text x="${cx.toFixed(1)}" y="206" text-anchor="middle" font-size="11.5" font-weight="600" fill="${theme.textSecondary}">${escapeXml(dayLabel)}</text>
        <rect x="${(cx - 4).toFixed(1)}" y="${trackTop}" width="8" height="${trackH}" rx="4" fill="${theme.trackBg}" />
        <rect x="${(cx - 4).toFixed(1)}" y="${barTop.toFixed(1)}" width="8" height="${barH.toFixed(1)}" rx="4" fill="${theme.barColor}" />
        <text x="${cx.toFixed(1)}" y="264" text-anchor="middle" font-size="11.5" font-weight="600" fill="${theme.textPrimary}">${Math.round(d.tempMinC)}°–${Math.round(d.tempMaxC)}°</text>`;
    })
    .join('\n');

  const metaLine = `Terasa ${Math.round(snapshot.current.feelsLikeC)}°C  •  Kelembapan ${Math.round(snapshot.current.humidityPct)}%  •  Angin ${Math.round(snapshot.current.windKmh)} km/j  •  Peluang hujan ${Math.round(snapshot.daily[0]?.precipProbPct ?? 0)}%`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif">
  <defs>
    <linearGradient id="sky" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${theme.gradStart}" />
      <stop offset="100%" stop-color="${theme.gradEnd}" />
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" rx="22" fill="url(#sky)" />
  <text x="${padX}" y="42" font-size="12" font-weight="700" letter-spacing="1.2" fill="${theme.textSecondary}">${escapeXml(LOCATION_LABEL.toUpperCase())}</text>
  <text x="${width - padX}" y="42" text-anchor="end" font-size="11.5" fill="${theme.textSecondary}">Diperbarui ${escapeXml(snapshot.updatedAtWIB)}</text>
  <text x="${padX}" y="114" font-size="64" font-weight="700" fill="${theme.textPrimary}">${Math.round(snapshot.current.tempC)}°</text>
  <text x="166" y="88" font-size="22" font-weight="700" fill="${theme.textPrimary}">${escapeXml(snapshot.current.condition)}</text>
  <text x="166" y="112" font-size="13" fill="${theme.textSecondary}">${escapeXml(snapshot.current.moodText)}</text>
  <rect x="${padX}" y="135" width="540" height="30" rx="15" fill="${theme.pillBg}" />
  <text x="${padX + 16}" y="155" font-size="12" font-weight="600" fill="${theme.textPrimary}">${escapeXml(metaLine)}</text>
  <g transform="translate(604, 48) scale(0.95)">
    ${buildHeroIconInner(snapshot.current.moodKey)}
  </g>
  <line x1="${padX}" y1="184" x2="${width - padX}" y2="184" stroke="${theme.trackBg}" stroke-width="1" />
  ${dayColumns}
</svg>
`;
}

async function loadHistory() {
  try {
    const raw = await fs.readFile(HISTORY_JSON_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeCsv(history) {
  const headers = [
    'date_wib',
    'updated_at_wib',
    'temp_c',
    'feels_like_c',
    'temp_min_c',
    'temp_max_c',
    'humidity_pct',
    'wind_kmh',
    'precip_mm',
    'precip_prob_pct',
    'weather_code',
    'condition',
    'mood_key',
    'is_day',
  ];
  const lines = [headers.join(',')];
  for (const h of history) {
    lines.push(
      [
        h.dateWIB,
        h.updatedAtWIB,
        h.tempC,
        h.feelsLikeC,
        h.tempMinC,
        h.tempMaxC,
        h.humidityPct,
        h.windKmh,
        h.precipMm,
        h.precipProbPct,
        h.weatherCode,
        h.condition,
        h.moodKey,
        h.isDay,
      ]
        .map(escapeCsv)
        .join(',')
    );
  }
  await fs.writeFile(HISTORY_CSV_PATH, lines.join('\n') + '\n', 'utf8');
}

async function updateReadme(snapshot) {
  const block = [
    '<!-- SKYMOOD:START -->',
    '![Suasana Langit Purwokerto](./assets/today-card.svg)',
    '',
    '| Terakhir Diperbarui | Kondisi | Suhu | Min / Maks | Kelembapan | Peluang Hujan |',
    '| :--- | :---: | :---: | :---: | :---: | :---: |',
    `| ${snapshot.updatedAtWIB} | ${snapshot.current.condition} | ${snapshot.current.tempC.toFixed(1)}°C | ${snapshot.daily[0].tempMinC.toFixed(1)}°C / ${snapshot.daily[0].tempMaxC.toFixed(1)}°C | ${Math.round(snapshot.current.humidityPct)}% | ${Math.round(snapshot.daily[0].precipProbPct)}% |`,
    '<!-- SKYMOOD:END -->',
  ].join('\n');

  let content = '';
  try {
    content = await fs.readFile(README_PATH, 'utf8');
  } catch {
    content = '# Purwokerto Sky Mood\n\n<!-- SKYMOOD:START -->\n<!-- SKYMOOD:END -->\n';
  }

  const pattern = /<!-- SKYMOOD:START -->[\s\S]*?<!-- SKYMOOD:END -->/;
  const updated = pattern.test(content)
    ? content.replace(pattern, block)
    : `${content.trimEnd()}\n\n${block}\n`;

  await fs.writeFile(README_PATH, updated, 'utf8');
}

async function main() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(ASSETS_DIR, { recursive: true });

  const response = await fetch(API_URL, {
    headers: { 'User-Agent': 'purwokerto-sky-mood/1.0' },
  });
  if (!response.ok) {
    throw new Error(`Open-Meteo HTTP ${response.status}: ${await response.text()}`);
  }
  const api = await response.json();
  const { dateWIB, updatedAtWIB } = getWibParts(new Date());

  const c = api.current;
  const d = api.daily;
  const isDay = Number(c.is_day) === 1;
  const moodKey = resolveMoodKey(Number(c.weather_code), isDay);
  const theme = MOOD_THEMES[moodKey] ?? MOOD_THEMES.cloudy;

  const daily = d.time.map((dateStr, idx) => ({
    date: dateStr,
    weatherCode: Number(d.weather_code[idx]),
    condition: describeWmoCode(Number(d.weather_code[idx]), 1),
    moodKey: resolveMoodKey(Number(d.weather_code[idx]), true),
    tempMinC: Number(d.temperature_2m_min[idx]),
    tempMaxC: Number(d.temperature_2m_max[idx]),
    precipMm: Number(d.precipitation_sum?.[idx] ?? 0),
    precipProbPct: Number(d.precipitation_probability_max?.[idx] ?? 0),
  }));

  const snapshot = {
    location: { name: LOCATION_LABEL, latitude: LAT, longitude: LON, timezone: 'Asia/Jakarta' },
    dateWIB,
    updatedAtWIB,
    current: {
      tempC: Number(c.temperature_2m),
      feelsLikeC: Number(c.apparent_temperature),
      humidityPct: Number(c.relative_humidity_2m),
      windKmh: Number(c.wind_speed_10m),
      precipMm: Number(c.precipitation ?? 0),
      weatherCode: Number(c.weather_code),
      isDay,
      moodKey,
      condition: describeWmoCode(Number(c.weather_code), isDay ? 1 : 0),
      moodText: theme.moodText,
    },
    daily,
  };

  const history = await loadHistory();
  const entry = {
    dateWIB,
    updatedAtWIB,
    tempC: snapshot.current.tempC,
    feelsLikeC: snapshot.current.feelsLikeC,
    tempMinC: daily[0].tempMinC,
    tempMaxC: daily[0].tempMaxC,
    humidityPct: snapshot.current.humidityPct,
    windKmh: snapshot.current.windKmh,
    precipMm: daily[0].precipMm,
    precipProbPct: daily[0].precipProbPct,
    weatherCode: snapshot.current.weatherCode,
    condition: snapshot.current.condition,
    moodKey: snapshot.current.moodKey,
    isDay,
  };

  const filtered = history.filter((item) => item.dateWIB !== dateWIB);
  const nextHistory = [entry, ...filtered]
    .sort((a, b) => b.dateWIB.localeCompare(a.dateWIB))
    .slice(0, MAX_HISTORY_DAYS);

  await fs.writeFile(LATEST_PATH, JSON.stringify(snapshot, null, 2) + '\n', 'utf8');
  await fs.writeFile(HISTORY_JSON_PATH, JSON.stringify(nextHistory, null, 2) + '\n', 'utf8');
  await writeCsv(nextHistory);
  await fs.writeFile(CARD_SVG_PATH, generateCardSvg(snapshot), 'utf8');
  await updateReadme(snapshot);

  const summary = `sky(${dateWIB}): ${snapshot.current.condition} ${Math.round(snapshot.current.tempC)}C | Hujan ${Math.round(daily[0].precipProbPct)}%`;
  console.log(summary);

  if (process.env.GITHUB_OUTPUT) {
    await fs.appendFile(process.env.GITHUB_OUTPUT, `summary=${summary}\n`, 'utf8');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
