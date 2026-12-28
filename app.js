const MOODS = {
  sunny: {
    start: '#0ea5e9',
    end: '#bae6fd',
    theme: 'light',
    dot: '#f59e0b',
    label: 'Cerah',
    moodText: 'Langit bersih, cahaya hangat — pas buat aktivitas luar.',
  },
  'partly-cloudy': {
    start: '#38bdf8',
    end: '#e2e8f0',
    theme: 'light',
    dot: '#0ea5e9',
    label: 'Cerah Berawan',
    moodText: 'Awan tipis melintas, cuaca terasa cukup bersahabat.',
  },
  cloudy: {
    start: '#94a3b8',
    end: '#e2e8f0',
    theme: 'light',
    dot: '#64748b',
    label: 'Berawan',
    moodText: 'Langit teduh berawan, cocok untuk fokus di depan layar.',
  },
  fog: {
    start: '#cbd5e1',
    end: '#f1f5f9',
    theme: 'light',
    dot: '#94a3b8',
    label: 'Berkabut',
    moodText: 'Udara lembap dan jarak pandang sedikit terbatas.',
  },
  drizzle: {
    start: '#475569',
    end: '#94a3b8',
    theme: 'dark',
    dot: '#7dd3fc',
    label: 'Gerimis',
    moodText: 'Rintik ringan turun perlahan, suasana terasa adem.',
  },
  rain: {
    start: '#1e3a5f',
    end: '#475569',
    theme: 'dark',
    dot: '#38bdf8',
    label: 'Hujan',
    moodText: 'Hujan membasahi jalanan — enak ditemani minuman hangat.',
  },
  thunderstorm: {
    start: '#0f172a',
    end: '#334155',
    theme: 'dark',
    dot: '#facc15',
    label: 'Badai Petir',
    moodText: 'Hujan disertai petir, lebih aman beraktivitas di dalam.',
  },
  'night-clear': {
    start: '#0f172a',
    end: '#1e3a8a',
    theme: 'dark',
    dot: '#fde68a',
    label: 'Malam Cerah',
    moodText: 'Langit malam bersih dan tenang untuk beristirahat.',
  },
  'night-cloudy': {
    start: '#0f172a',
    end: '#334155',
    theme: 'dark',
    dot: '#cbd5e1',
    label: 'Malam Berawan',
    moodText: 'Malam teduh berselimut awan di atas Purwokerto.',
  },
};

function iconSvg(moodKey) {
  let inner = '';
  switch (moodKey) {
    case 'sunny':
      inner = `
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
      break;
    case 'partly-cloudy':
      inner = `
        <circle cx="46" cy="44" r="18" fill="#facc15" />
        <path d="M38 86h46a16 16 0 0 0 2-31.9A22 22 0 0 0 43.2 48 15 15 0 0 0 38 86Z" fill="#ffffff" />`;
      break;
    case 'fog':
      inner = `
        <path d="M30 58h60a14 14 0 0 0 1-27.9A20 20 0 0 0 51 28a14 14 0 0 0-21 30Z" fill="#ffffff" opacity="0.92" />
        <line x1="24" y1="72" x2="96" y2="72" stroke="#64748b" stroke-width="6" stroke-linecap="round" opacity="0.55" />
        <line x1="34" y1="86" x2="88" y2="86" stroke="#64748b" stroke-width="6" stroke-linecap="round" opacity="0.4" />`;
      break;
    case 'drizzle':
      inner = `
        <path d="M30 66h58a15 15 0 0 0 2-29.9A21 21 0 0 0 49.5 32 14 14 0 0 0 30 66Z" fill="#e2e8f0" />
        <circle cx="42" cy="82" r="3.5" fill="#bae6fd" />
        <circle cx="60" cy="88" r="3.5" fill="#bae6fd" />
        <circle cx="78" cy="82" r="3.5" fill="#bae6fd" />`;
      break;
    case 'rain':
      inner = `
        <path d="M30 64h58a15 15 0 0 0 2-29.9A21 21 0 0 0 49.5 30 14 14 0 0 0 30 64Z" fill="#e2e8f0" />
        <g stroke="#7dd3fc" stroke-width="5" stroke-linecap="round">
          <line x1="42" y1="76" x2="36" y2="92" />
          <line x1="60" y1="76" x2="54" y2="96" />
          <line x1="78" y1="76" x2="72" y2="92" />
        </g>`;
      break;
    case 'thunderstorm':
      inner = `
        <path d="M30 62h58a15 15 0 0 0 2-29.9A21 21 0 0 0 49.5 28 14 14 0 0 0 30 62Z" fill="#cbd5e1" />
        <polygon points="62,64 48,84 59,84 53,104 75,78 63,78" fill="#facc15" />`;
      break;
    case 'night-clear':
      inner = `
        <path d="M72 26a28 28 0 1 0 24 44 22 22 0 1 1-24-44Z" fill="#fde68a" />
        <circle cx="88" cy="30" r="3" fill="#fef3c7" />
        <circle cx="96" cy="44" r="2" fill="#fef3c7" />`;
      break;
    case 'night-cloudy':
      inner = `
        <path d="M52 24a18 18 0 1 0 15 28 14 14 0 1 1-15-28Z" fill="#fde68a" />
        <path d="M34 84h54a14 14 0 0 0 2-27.9A20 20 0 0 0 51.5 52 13 13 0 0 0 34 84Z" fill="#cbd5e1" />`;
      break;
    default:
      inner = `<path d="M30 74h58a16 16 0 0 0 2-31.9A22 22 0 0 0 47.5 38 15 15 0 0 0 30 74Z" fill="#ffffff" />`;
  }
  return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatDayShort(dateStr, index) {
  if (index === 0) return 'Hari ini';
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(`${dateStr}T12:00:00+07:00`));
}

function formatArchiveDate(dateStr) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(`${dateStr}T12:00:00+07:00`));
}

function applyMoodTheme(moodKey, label, moodText, isPreview = false) {
  const mood = MOODS[moodKey] ?? MOODS.cloudy;
  const root = document.documentElement;
  root.style.setProperty('--bg-start', mood.start);
  root.style.setProperty('--bg-end', mood.end);
  document.body.setAttribute('data-theme', mood.theme);

  document.getElementById('heroIcon').innerHTML = iconSvg(moodKey);
  document.getElementById('heroCondition').textContent = label ?? mood.label;
  document.getElementById('heroMood').textContent = moodText ?? mood.moodText;
  document.getElementById('previewBadge').classList.toggle('hidden', !isPreview);
}

function renderLatest(data) {
  const c = data.current;
  const today = data.daily?.[0];

  document.getElementById('updatedAt').textContent = `Diperbarui ${data.updatedAtWIB}`;
  document.getElementById('heroTemp').textContent = `${Math.round(c.tempC)}°`;
  document.getElementById('statFeels').textContent = `${Math.round(c.feelsLikeC)}°C`;
  document.getElementById('statHumidity').textContent = `${Math.round(c.humidityPct)}%`;
  document.getElementById('statWind').textContent = `${Math.round(c.windKmh)} km/j`;
  document.getElementById('statRainProb').textContent = `${Math.round(today?.precipProbPct ?? 0)}%`;

  applyMoodTheme(c.moodKey, c.condition, c.moodText, false);

  const forecastList = document.getElementById('forecastList');
  const days = data.daily ?? [];
  if (!days.length) return;

  const globalMin = Math.min(...days.map((d) => d.tempMinC));
  const globalMax = Math.max(...days.map((d) => d.tempMaxC));
  const span = Math.max(1, globalMax - globalMin);

  forecastList.innerHTML = days
    .map((d, idx) => {
      const leftPct = Math.max(0, ((d.tempMinC - globalMin) / span) * 100);
      const rawWidth = ((d.tempMaxC - d.tempMinC) / span) * 100;
      const widthPct = Math.min(100 - leftPct, Math.max(8, rawWidth));
      return `
        <div class="forecast-row">
          <span class="fc-day">${escapeHtml(formatDayShort(d.date, idx))}</span>
          <div class="fc-icon-wrap">
            <div class="fc-icon">${iconSvg(d.moodKey)}</div>
            <span class="fc-rain">${Math.round(d.precipProbPct)}%</span>
          </div>
          <span class="fc-min">${Math.round(d.tempMinC)}°</span>
          <div class="bar-track">
            <div class="bar-fill" style="left:${leftPct.toFixed(1)}%;width:${widthPct.toFixed(1)}%"></div>
          </div>
          <span class="fc-max">${Math.round(d.tempMaxC)}°</span>
        </div>`;
    })
    .join('');
}

function renderArchive(history) {
  const countEl = document.getElementById('archiveCount');
  const gridEl = document.getElementById('archiveGrid');
  countEl.textContent = `${history.length} catatan tersimpan`;

  if (!history.length) {
    gridEl.innerHTML = `<p class="panel-sub">Belum ada arsip tersimpan.</p>`;
    return;
  }

  gridEl.innerHTML = history
    .slice(0, 12)
    .map((item) => {
      const dot = (MOODS[item.moodKey] ?? MOODS.cloudy).dot;
      return `
        <article class="archive-item">
          <div class="archive-top">
            <span class="archive-date">${escapeHtml(formatArchiveDate(item.dateWIB))}</span>
            <div class="archive-icon">${iconSvg(item.moodKey)}</div>
          </div>
          <div class="archive-temp">${Math.round(item.tempC)}°C</div>
          <div class="archive-meta">
            <span class="archive-cond">
              <span class="archive-dot" style="background:${dot}"></span>
              ${escapeHtml(item.condition)}
            </span>
            <span>${Math.round(item.tempMinC)}°–${Math.round(item.tempMaxC)}°</span>
          </div>
        </article>`;
    })
    .join('');
}

let liveSnapshot = null;

document.querySelectorAll('.preview-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.preview-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const selected = btn.dataset.mood;

    if (selected === 'live') {
      if (liveSnapshot) {
        applyMoodTheme(
          liveSnapshot.current.moodKey,
          liveSnapshot.current.condition,
          liveSnapshot.current.moodText,
          false
        );
      } else {
        applyMoodTheme(
          'partly-cloudy',
          'Cerah Berawan',
          'Tampilan sementara sebelum data cuaca pertama diambil.',
          true
        );
      }
      return;
    }

    const mood = MOODS[selected] ?? MOODS.sunny;
    applyMoodTheme(selected, mood.label, mood.moodText, true);
  });
});

async function init() {
  const stamp = Date.now();
  try {
    const [latestRes, historyRes] = await Promise.all([
      fetch(`./data/latest.json?v=${stamp}`),
      fetch(`./data/history.json?v=${stamp}`),
    ]);

    if (!latestRes.ok) throw new Error('latest.json belum ada');
    liveSnapshot = await latestRes.json();
    renderLatest(liveSnapshot);

    const history = historyRes.ok ? await historyRes.json() : [];
    renderArchive(Array.isArray(history) ? history : []);
  } catch {
    document.getElementById('errorBanner').classList.remove('hidden');
    document.getElementById('updatedAt').textContent = 'Menunggu update pertama';
    applyMoodTheme('partly-cloudy', 'Cerah Berawan', 'Tampilan sementara sebelum data cuaca pertama diambil.', true);
  }
}

init();
