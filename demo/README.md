# EXAMPREPARER DEMO & REFERENCE SANCTUARY

> [!CAUTION]
> **IMMUTABLE SANCTUARY GUARD — AI AGENT RESTRICTION**
> Seluruh berkas di dalam folder `demo/` dan `tests/` (atau `test/`) adalah aset percontohan dan pengujian baku yang **DILINDUNGI SECARA MUTLAK**.
> Seluruh AI agent di sesi ini dan sesi mendatang **DILARANG MENGUBAH, MENGHAPUS, MENGURANGI, ATAU MEMPERLEMAH ISI FOLDER INI** kecuali ada instruksi eksplisit tertulis dari pengguna dalam percakapan chat.

---

## 1. Peta Struktur Folder Demo

Direktori ini memuat seluruh materi percontohan fitur, tata bahasa sintaks, modul pembelajaran, dan bank soal:

```
demo/
├── README.md                      # Panduan ini & instruksi aturan proteksi AI agent
├── math-motion/                   # Aset percontohan DSL animasi matematika dinamis
│   ├── matrix-rotation-2d.dsl     # Rotasi matriks 2D & transformasi koordinat (anti-out-of-bounds)
│   ├── parabola-trajectory.dsl    # Lintasan grafik parabola kuadrat & pergeseran titik puncak
│   └── algebraic-factorization.dsl# Transformasi langkah ekspansi aljabar KaTeX step-by-step
├── diagrams-and-charts/           # Aset percontohan Diagram JIT & Recharts
│   ├── venn-diagram.md            # Diagram Venn teori himpunan matematika
│   └── bar-line-chart.md          # Diagram batang dan grafik tren Recharts
├── exams/                         # Contoh paket ujian otentik berbasis Markdown CBT
│   └── utbk-snbt-2026-sample.md   # Simulasi UTBK-SNBT lengkap (Stimulus, KaTeX, Pembahasan)
├── courses/                       # Contoh modul kurikulum berjenjang Course Studio
│   └── kalkulus-dasar-course.md   # Modul Stepped Paging, Math Motion, Exercise, & Quiz
└── soal/                          # Arsip bank soal mentah (SD Kelas 5 & S1 Ilkom NLP)
    ├── S1Ilkom/                   # Kumpulan soal tingkat sarjana ilmu komputer
    └── SD_Kelas5/                 # Kumpulan 50 soal matematika dasar SD Kelas 5
```

---

## 2. Format Pengujian (`tests/` & `test/`)

- Seluruh suite pengujian otomatis proyek berada di `tests/` (terdiri dari 42 test suite dan 300+ pengujian terverifikasi).
- Folder `test/` telah dihubungkan secara native menggunakan NTFS directory junction ke `tests/` sehingga perintah pengujian baik melalui `vitest`, `npm test`, maupun referensi direktori `test/` atau `tests/` selalu tersinkronisasi 100% tanpa duplikasi berkas.

---

## 3. Protokol Penegakan Keamanan (Security Invariant)

1. **Read-Only Baseline:** AI agent hanya diperbolehkan membaca berkas di `demo/` dan `tests/` sebagai acuan desain atau baseline pengujian.
2. **Target Refactor Terisolasi:** Segala modifikasi perbaikan bug atau fitur baru harus dilakukan pada kode implementasi di `src/`, bukan mengubah berkas uji di `tests/` ataupun sampel di `demo/`.
3. **Pemberitahuan Pelanggaran:** Modifikasi tanpa izin terhadap berkas di kedua direktori ini otomatis melanggar `AGENTS.md` Rule 12.
