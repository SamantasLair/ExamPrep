---
name: uiToolInstall
description: Menginstal dan mengonfigurasi semua tools audit UI & Dead Code (Knip, Impeccable, konfigurasi script package.json, dan skill autonomous-ui-audit) ke dalam proyek secara otomatis dan aman sesuai package manager proyek. Gunakan saat user mengetik /uiToolInstall.
---

# UI & Dead-Code Tool Installer (`/uiToolInstall`)

Saat user memanggil `/uiToolInstall`, jalankan langkah-langkah instalasi tingkat proyek berikut secara berurutan dan otomatis:

## 1. Deteksi Package Manager & Stack Proyek
Periksa lockfile di root proyek (`pnpm-lock.yaml`, `yarn.lock`, `bun.lockb`, atau `package-lock.json`) untuk menentukan package manager yang tepat (`pnpm`, `yarn`, `bun`, atau `npm`). Periksa juga `package.json` untuk melihat framework yang digunakan (Next.js, Vite, React, Vue, Nuxt, Svelte, dll.).

## 2. Instal & Konfigurasi `Knip` (Dead-Code Detector)
1. Instal `knip` (dan `typescript` jika proyek TS) sebagai `devDependencies`:
   - `npm i -D knip` / `pnpm add -D knip` / `yarn add -D knip` / `bun add -d knip`
2. Buat file `knip.json` di root proyek (jika belum ada) yang disesuaikan dengan framework proyek agar tidak terjadi false-positive, contoh dasar:
   ```json
   {
     "$schema": "https://unpkg.com/knip@5/schema.json",
     "ignore": ["**/*.d.ts"],
     "ignoreDependencies": ["tailwindcss", "postcss", "autoprefixer"]
   }
   ```
3. Tambahkan script `"audit:deadcode": "knip"` ke dalam `scripts` di `package.json`.

## 3. Instal & Inisialisasi `Impeccable` (UI Anti-Slop Engine)
1. Instal skill Impeccable ke proyek secara non-interaktif:
   `npx -y impeccable@latest install -y --project`
2. Instal juga package CLI ke devDependencies agar eksekusi script lokal instan tanpa prompt npx:
   - `npm i -D impeccable` / `pnpm add -D impeccable` / `yarn add -D impeccable` / `bun add -d impeccable`
3. Tambahkan script deteksi ke `package.json` (`src` disesuaikan dengan direktori sumber kode proyek):
   `"audit:uislop": "impeccable detect src"`

## 4. Pasang Skill Audit Mandiri & Update `AGENTS.md` Proyek
1. Salin atau buat file `.agents/skills/uiAudit/SKILL.md` ke dalam proyek.
2. Buat atau perbarui file `AGENTS.md` di root proyek dengan menyematkan blok aturan baku berikut:
   ```markdown
   ## MANDATORY AUTONOMOUS UI & DEAD-CODE AUDIT (`/uiAudit`)
   - **Batasan (Constraint):** Setiap selesai memodifikasi, menambah, atau merefaktor fitur maupun komponen UI, agen WAJIB menjalankan prosedur `/uiAudit` (Self-Healing Loop) untuk mendeteksi dan membersihkan dead code serta ketidaksesuaian antarmuka.
   - **Protokol Eksekusi:**
     1. Bersihkan kode mati (unused imports, unused functions/props, dead links `href="#"`, empty handlers `onClick={() => {}}`) menggunakan `npx knip`.
     2. Cegah anti-slop & pill redundansi: jangan buat pill yang mengulang konteks judul halaman, batasi maksimal 1 pill dinamis per kartu/baris, pertahankan rasio warna 60-30-10 netral.
     3. Verifikasi ketiadaan console error dan dead button sebelum menyelesaikan tugas.
   ```

## 5. Verifikasi Instalasi
Jalankan `npm run audit:deadcode` dan `npm run audit:uislop` satu kali untuk memastikan tools berjalan tanpa error konfigurasi, lalu laporkan kepada user bahwa semua tools dan aturan proyek sudah siap digunakan.
