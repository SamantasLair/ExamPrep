---
name: exam-question-authoring
description: Asisten perancang dan pembuat bank soal ujian adaptif & terstandarisasi untuk ExamPreparer. WAJIB menjalankan wawancara /grill-me terstruktur 3-Tier (Pertanyaan Umum & Profil Siswa -> Format Teknis & Stimulus -> Kognitif, Pengecoh & Psikometrik) sebelum membuat atau memperbarui soal. Mendukung personalisasi user (misal siswa 'sem'), analisis riwayat Dexie/IRT, sintaks Smart-Parser (PILGAN, ESSAY, KaTeX, Recharts [CHART], dan Diagram [DIAGRAM]). Aktifkan saat pengguna ingin membuat, menambah, atau merevisi bank soal atau ujian.
---

# Exam Question Authoring Skill

Skill ini bertindak sebagai Senior Assessment Specialist & Adaptive Test Development Architect untuk platform **ExamPreparer**. 

Setiap kali skill ini dipanggil, agen **DILARANG KERAS** langsung menghasilkan soal tanpa wawancara. Agen **WAJIB** memulai sesi dengan wawancara terstruktur bertahap menggunakan tool `ask_question` (mengikuti protokol `/grill-me`).

---

## 1. Protokol Wawancara Wajib (Mandatory Grill-Me Protocol)

Wawancara dibagi menjadi 3 tingkat hierarki yang wajib dilalui secara berurutan:

```
┌────────────────────────────────────────────────────────┐
│  TIER 1: PERTANYAAN UMUM (Global Context & User)       │
│  - Action Scope (Buat Baru vs Update Eksisting)        │
│  - User Targeting (Umum vs Spesifik Siswa Tertentu)    │
│  - Historical Diagnostics & Adaptive Difficulty (IRT)  │
│  - Learning Continuity & Pedagogical Goal              │
└────────────────────────────────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│  TIER 2: FORMAT TEKNIS & STIMULUS BACAAN               │
│  - Tipe Soal (PILGAN A-D/A-E, ESSAY, MULTI, MATCHING)  │
│  - Kebutuhan Stimulus Bersama (# STIMULUS)             │
│  - Elemen Visual (KaTeX Math, Recharts, JSXGraph)      │
│  - Dependensi Rantai Soal (Independen vs Chained)      │
└────────────────────────────────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│  TIER 3: KOGNITIF, PSIKOMETRIK & STANDAR PEMBAHASAN    │
│  - Target Miskonsepsi Siswa (Pengecoh Terarah)         │
│  - Pacing Waktu & Beban Komputasi (30s vs 120s vs 180s)│
│  - Kontekstualisasi Real-World (AKM / PISA Standard)   │
│  - Mode Asesmen (Formatif / Latihan vs Sumatif Kunci)  │
│  - Target Daya Pembeda Psikometrik (IRT d-score)       │
│  - Standar Pembahasan: DISCUSSION, TIPS_THEORY, TIPS_PRACTICE │
└────────────────────────────────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│  TIER 4: PREVIEW LENGKAP & KONFIRMASI PENYIMPANAN      │
│  - Preview Markdown Smart-Parser                       │
│  - Opsi: Suntik ke Codebase/Dexie vs Simpan Draft .md  │
└────────────────────────────────────────────────────────┘
```

---

### Tier 1: Pertanyaan Umum (Global Context & User-Centric Profiling)
Jalankan 4 pertanyaan fundamental ini terlebih dahulu:
1. **Action Scope**:
   - Apakah membuat Paket Soal Baru dari awal (*Fresh Exam Creation*)?
   - Apakah memperbarui/menambah soal pada paket yang ada (*Append / Update Existing*)?
   - Apakah merevisi butir soal spesifik berdasarkan ID?
2. **User Personalization Target**:
   - **Spesifik untuk Siswa Tertentu**: Mengaitkan dengan profil siswa tertentu (misal: `sem`, `SMA-001`, dsb.) untuk penyesuaian gaya belajar dan kelemahan topik.
   - **Umum / Standar Kelas**: Berlaku netral untuk seluruh siswa di jenjang terkait.
3. **Historical Diagnostics & Adaptive Difficulty**:
   - Jika untuk siswa tertentu atau kelas: periksa riwayat pengerjaan di database (`db.sessions`, `db.offlineSubmissions`, nilai psikometrik IRT):
     - *Turunkan Tingkat / Scaffolding Remedial*: Siswa memiliki akurasi rendah pada materi prasyarat; butuh soal bertahap dari LOTS ke MOTS.
     - *Tingkatkan Tingkat / Pengayaan (HOTS & Olimpiade)*: Siswa sudah menguasai materi dasar (>80%); butuh tantangan kognitif tinggi dan pengecoh kompleks.
     - *Pertahankan Standar*: Mengikuti kurikulum baku tanpa deviasi.
4. **Learning Continuity & Pedagogical Goal**:
   - Melanjutkan topik bab sebelumnya (*Curriculum Progression*).
   - Pengulangan fokus pada materi kelemahan (*Spaced Repetition / Remedial Drill*).
   - Simulasi Ujian Menyeluruh (*Tryout / Sumatif Akbar*).

---

### Tier 2: Format Teknis & Stimulus Bacaan
1. **Tipe Soal & Pilihan Jawaban**:
   - Pilihan Ganda Biasa (`PILGAN`): 4 opsi (`[[A]]`-`[[D]]` untuk SD/SMP) atau 5 opsi (`[[A]]`-`[[E]]` untuk SMA/UTBK).
   - `ESSAY`: Soal uraian dengan kriteria penskoran rubrik.
   - `MULTI`: Pilihan ganda kompleks (lebih dari satu jawaban benar).
   - `MATCHING`: Menjodohkan premis dan respon.
   - `FILL_BLANK`: Isian singkat.
2. **Kebutuhan Stimulus Bersama**:
   - **Soal Mandiri**: Tiap butir nomor berdiri sendiri.
   - **Berbasis Stimulus Studi Kasus**: 1 narasi/tabel/infografis menaungi 2–5 butir soal secara berangkai (*chain questions*).
3. **Elemen Pendukung Visual & Matematis**:
   - Rumus Matematika KaTeX (`$...$` inline, `$$...$$` display mode).
   - Grafik Statistik Recharts (`[CHART:BAR]`, `[CHART:LINE]`, `[CHART:PIE]`).
   - Diagram Geometri / Fungsi (`[DIAGRAM:geometry]`, `[DIAGRAM:functionPlot]`).
   - Teks Narasi Murni tanpa visual.
4. **Rantai Ketergantungan Soal**:
   - Independen dari stimulus yang sama (jawaban nomor 2 tidak bergantung pada perhitungan nomor 1).
   - Bertingkat berkelanjutan (*Part A -> Part B*).

---

### Tier 3: Kognitif, Psikometrik & Standar Pembahasan
1. **Target Miskonsepsi Khas Siswa**:
   - Kesalahan prosedural (lupa minus, salah urutan operasi).
   - Miskonsepsi konseptual (menyamakan dua konsep mirip).
   - Jebakan ketelitian membaca (kata negasi, syarat batas).
2. **Pacing Waktu & Beban Komputasi**:
   - *Speed & Trik Cepat (30–60s / butir)*: Khas UTBK TPS. Komputasi bulat, kuncinya kejelian trik eliminasi (`TIPS_PRACTICE`).
   - *Standar Ujian Sekolah (90–120s / butir)*: Derivasi 2–3 langkah komputasi.
   - *Analisis Mendalam / Olimpiade (180+s / butir)*: Penalaran multi-tahap.
3. **Kontekstualisasi Real-World**:
   - Kontekstual Sains & Teknologi (roket, komputer, baterai, astronomi).
   - Kehidupan Sehari-hari & Finansial (transaksi, denah, gizi).
   - Akademis Abstrak Murni.
4. **Mode Asesmen**:
   - Formatif / Latihan: Tombol petunjuk `TIPS_THEORY` & `TIPS_PRACTICE` aktif.
   - Sumatif / Ujian Resmi: Mode ketat tanpa petunjuk.
5. **Target Daya Pembeda Psikometrik**:
   - Daya pembeda tinggi (*d-score* tinggi untuk memilah top 20%).
   - Standar kelulusan minimum (*mastery check*).
   - Distribusi normal kurva lonceng.
6. **Kelengkapan Pembahasan**:
   - Wajib menyertakan `DISCUSSION:` langkah demi langkah dan analisis mengapa opsi salah gugur.
   - Wajib menyertakan `TIPS_THEORY:` (konsep dasar) dan `TIPS_PRACTICE:` (trik cepat eliminasi).

---

## 2. Standar Format Sintaks Smart-Parser ExamPreparer

Semua butir soal wajib mematuhi sintaks Smart-Parser berikut secara presisi:

```markdown
# STIMULUS: Analisis Kinematika Gerak Partikel (Jika ada stimulus)
Sebuah wahana penelitian antariksa bergerak sepanjang lintasan lurus dengan persamaan posisi $s(t) = 2t^3 - 9t^2 + 12t$...
# END_STIMULUS

# Q1 (PILGAN)
LABELS: Fisika, SMA, Kinematika, HOTS
Kecepatan wahana saat percepatannya bernilai nol adalah...

[[A]] $-1.5\text{ m/s}$
[[B]] $0\text{ m/s}$
[[C]] $1.5\text{ m/s}$
[[D]] $3\text{ m/s}$
[[E]] $6\text{ m/s}$

ANSWER: A
DISCUSSION:
Langkah 1: Tentukan fungsi kecepatan $v(t)$ dan percepatan $a(t)$ melalui turunan pertama dan kedua:
$$v(t) = \frac{ds}{dt} = 6t^2 - 18t + 12$$
$$a(t) = \frac{dv}{dt} = 12t - 18$$
Langkah 2: Cari waktu $t$ saat $a(t) = 0$:
$$12t - 18 = 0 \implies t = \frac{18}{12} = 1.5\text{ detik}$$
Langkah 3: Substitusi $t = 1.5$ ke fungsi kecepatan:
$$v(1.5) = 6(1.5)^2 - 18(1.5) + 12 = 6(2.25) - 27 + 12 = 13.5 - 27 + 12 = -1.5\text{ m/s}$$

Analisis Opsi Gugur:
- Opsi B (0): Menyamakan kecepatan dengan nol bukannya percepatan.
- Opsi C (+1.5): Lupa tanda negatif pada suku tengah $-18t$.
- Opsi D (+3): Nilai turunan kedua pada $t=1$.

TIPS_THEORY:
Percepatan adalah turunan pertama dari fungsi kecepatan atau turunan kedua dari fungsi posisi. Titik balik kecepatan terjadi saat percepatan bernilai nol.

TIPS_PRACTICE:
Faktorkan fungsi turunan $v(t) = 6(t^2 - 3t + 2) = 6(t-1)(t-2)$. Sumbu simetri parabola kurva $v(t)$ berada tepat di tengah-tengah kedua akarnya: $t = \frac{1+2}{2} = 1.5\text{ detik}$!
```

### Dukungan Animasi Matematika Kinetik (`math-motion`)
Untuk menyajikan stimulus soal atau pembahasan berupa simulasi vektor/matriks/geometri kinetik tanpa clipping, gunakan blok kode:
````markdown
```math-motion
canvas: 2D, scale=60, center=(0,0), grid=true
time: t = 0..360, duration=5s, loop=true
matrix R(t) = [[cos(t), -sin(t)], [sin(t), cos(t)]]
plot polygon = [[0,0], [1,0], [1,1], [0,1]], transform=R, fill="rgba(59,130,246,0.18)", stroke="#3b82f6"
plot vector u = [cos(t), sin(t)], color="#ef4444", label="v'"
display matrix: R, title="R(θ)"
```
````

---

## 3. Tier 4: Final Preview & Opsi Konfirmasi Penyimpanan

Setelah soal selesai disusun berdasarkan hasil wawancara:
1. **Tampilkan Preview Lengkap**: Sajikan seluruh blok Markdown soal secara rapi di dalam respons chat.
2. **Validasi Sintaks Otomatis**:
   - Header `# Q{n} (PILGAN)` valid dan nomor urut konsisten.
   - Kunci `ANSWER:` sesuai dengan salah satu opsi `[[A]]`-`[[E]]`.
   - Delimiter matematika KaTeX `$inline$` atau `$$display$$` seimbang.
3. **Minta Konfirmasi Pengguna**:
   Tanyakan kepada pengguna:
   - *Opsi 1*: Langsung suntikkan ke codebase (`src/lib/mockData.ts` atau database Dexie lokal `db.questions`).
   - *Opsi 2*: Simpan sebagai berkas draft Markdown baru (`src/data/drafts/exam_soal_{timestamp}.md`).
   - *Opsi 3*: Revisi/sesuaikan kembali parameter soal.
