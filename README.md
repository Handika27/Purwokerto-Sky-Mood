# Purwokerto Sky Mood

Aplikasi cuaca visual **Purwokerto** dengan dua peran terpisah agar tidak tumpang tindih:

- **Website (Realtime di Browser):** Mengambil cuaca terkini & prakiraan 7 hari langsung dari **Open-Meteo** setiap kali dibuka (dengan `data/latest.json` hanya sebagai cadangan offline).
- **GitHub Actions (Auto-Archive 3× Sehari):** Berjalan otomatis setiap **Pagi (`07:17 WIB`), Siang (`12:17 WIB`), dan Sore (`16:17 WIB`)** untuk mencatat jurnal sesi historis, menghitung rata-rata & rekor suhu, serta menggambar ulang grafik tren SVG.

**Live Website:** https://handika27.github.io/Purwokerto-Sky-Mood/
![Banner Cuaca Purwokerto Sky Mood](./assets/today-card.svg)

## Jurnal & Statistik Iklim

<!-- SKYMOOD:START -->

![Jurnal & Statistik Iklim Purwokerto](./assets/trend-chart.svg)

| Terakhir Dicatat   | Total Sesi | Hari Terekam | Rata² Pagi | Rata² Siang | Rata² Sore | Dominasi |
| :----------------- | :--------: | :----------: | :--------: | :---------: | :--------: | :------: |
| 2026-12-28 (Malam) |     1      |      1       |     —      |      —      |     —      | Berawan  |

<!-- SKYMOOD:END -->

## Dataset & Aset Otomatis

- `data/sessions.json` & `data/sessions.csv` — jurnal historis per sesi (`pagi`, `siang`, `sore`, `malam`; maks. 1.095 catatan).
- `data/stats.json` — analitik otomatis (rata-rata per sesi, rekor suhu tertinggi/terendah, kelembapan tertinggi, distribusi kondisi cuaca).
- `data/history.json` & `data/history.csv` — ringkasan harian (1 baris per hari; maks. 365 hari).
- `data/latest.json` — cache cadangan jika API di browser sedang gangguan.
- `assets/trend-chart.svg` — grafik tren & rekor iklim otomatis untuk `README.md` dan website.

## Cara Menjalankan Lokal (VS Code)

1. Jalankan sekali untuk membentuk dataset sesi, statistik, dan grafik SVG:
   ```bash
   npm run update
   ```
   _(Tidak perlu `npm install`, murni memakai API bawaan Node.js 18+.)_
2. Buka `index.html` dengan ekstensi **Live Server** untuk mencoba mode cuaca realtime dan analitik arsipnya.
