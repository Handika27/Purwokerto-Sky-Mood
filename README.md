# Purwokerto Sky Mood

Mini web cuaca visual untuk Purwokerto yang suasana warna, ikon SVG, prakiraan 7 hari, dan arsip hariannya diperbarui otomatis setiap pagi via **GitHub Actions** & **Open-Meteo**.

**Live Website:** https://handika27.github.io/purwokerto-sky-mood/

## Cuaca Hari Ini

<!-- SKYMOOD:START -->
![Suasana Langit Purwokerto](./assets/today-card.svg)

| Terakhir Diperbarui | Kondisi | Suhu | Min / Maks | Kelembapan | Peluang Hujan |
| :--- | :---: | :---: | :---: | :---: | :---: |
| 2026-12-28 20:10 WIB | Gerimis Ringan | 25.9°C | 23.4°C / 30.7°C | 89% | 93% |
<!-- SKYMOOD:END -->

## Dataset Harian
* `data/latest.json` — snapshot kondisi saat ini & prakiraan 7 hari.
* `data/history.json` & `data/history.csv` — arsip harian yang terus bertambah (maks. 365 hari).
* `assets/today-card.svg` — kartu visual cuaca otomatis.

## Cara Menjalankan Lokal (VS Code)
1. Buka terminal di folder proyek, lalu ambil data cuaca pertama:
   ```bash
   npm run update
   ```
   *(Tidak perlu `npm install` karena skrip 100% memakai API bawaan Node.js 18+.)*
2. Buka `index.html` memakai ekstensi **Live Server** (atau server lokal lain) agar `fetch()` bisa membaca folder `data/`.

## Checklist Setup GitHub
1. Buat repositori publik baru bernama `purwokerto-sky-mood`, lalu push seluruh isi folder ini ke branch `main`.
2. **Settings → Actions → General → Workflow permissions** → pilih **Read and write permissions** → **Save**.
3. **Settings → Secrets and variables → Actions** → tambahkan:
   * `COMMIT_NAME` = `handika27`
   * `COMMIT_EMAIL` = email terverifikasi akun GitHub (atau email *noreply* dari **Settings → Emails**).
4. **Settings → Pages** → **Source**: `Deploy from a branch`, **Branch**: `main`, folder `/ (root)` → **Save**.
5. Buka tab **Actions → Daily Sky Mood Update → Run workflow** untuk pengujian pertama.
