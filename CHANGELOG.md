# CHANGELOG - ExamPreparer

Semua pembaruan arsitektural, perbaikan cacat kritis, dan penambahan fitur dicatat secara kronologis dalam dokumen ini.

---

## [2026-09-30] - Teamwork Swarm: Stepped Paging, Split Directives & Anime.js v4 Simulation Engine

### 1. AST Lexer, Parser & Grammar Slice
- **Stepped Delimiter & Multi-Page AST (`src/lib/courseParser.ts`, `src/lib/types.ts`)**:
  - Menambahkan tipe AST `CoursePageStep`, `SplitBlockPayload`, dan `SimulationBlockPayload`.
  - Mengimplementasikan `parseSteppedCourseMarkdown(content: string): CoursePageStep[]` yang membagi materi melalui delimiter `\n---page(?::\s*([^\n]+))?---\n` secara zero-DB migration.
  - Menambahkan dukungan kontainer split 2-kolom `:::split[ratio=60:40] ... :::left ... :::right ... :::` dengan fallback aman untuk unclosed tag.
  - Mendukung blok direktif `:::simulation[title=..., type=...]` dan `:::interactive[...]`.
  - Mengeliminasi kata direktif dari perhitungan estimasi waktu baca (`extractReadingTimeMinutes`).

### 2. Multi-Page Stepper UI & Reading Tracker Slice
- **Stepped Reading Hook & Pill Stepper (`src/components/course/theory/`)**:
  - `useSteppedTheoryTracker.ts` (128 LoC, < 150): Mengelola state `currentPageIndex`, `visitedPages`, pelacakan dwell time per slide, animasi arah (`direction`), dan listener keyboard `ArrowLeft`/`ArrowRight` berpenjaga input form.
  - `TheoryPillStepper.tsx` (93 LoC, < 200): Komponen segmented pill bar taktil dengan nomor slide, judul tooltip, status checkmark, dan ring indikator.
  - `TheoryActionBar.tsx` (164 LoC, < 200): Ekstraksi bilah aksi dan tombol navigasi taktil ([Halaman Sebelumnya], [Halaman Berikutnya], [Tandai Selesai Dibaca]) dengan dukungan parameter `force` saat kondisi multi-halaman terpenuhi.
  - `TheoryCanvas.tsx` (95 LoC, < 150): Orkestrator kanvas teori yang memanfaatkan Framer Motion `AnimatePresence` untuk transisi slide horizontal berarah.

### 3. Responsive Split Container & Interactive Simulation Engine
- **Simulasi Anime.js v4 & Split Layout (`src/components/course/interactive/`, `src/components/course/theory/`)**:
  - `AnimeSimulationEngine.tsx` (160 LoC, < 200): Komponen simulasi kinetik rotasi vektor 3D interaktif berbasis Canvas 2D yang ditenagai Anime.js v4, kontrol slider parameter taktil, tombol putar/jeda, reset, kompensasi Retina 2x DPI, vestibular hygiene (*prefers-reduced-motion*), proteksi pembatalan instance `anim.cancel()` saat scrubbing, dan isolasi unmount React 19.
  - `TheorySplitBlock.tsx` (41 LoC, < 200): Tata letak responsif 2-kolom desktop CSS Grid (`lg:grid-cols-12`) dengan sticky container pada kolom kanan (`lg:sticky lg:top-20 lg:self-start`), dan fallback tumpuk vertikal di layar mobile (< 1024px).
  - `TheorySimulationBlock.tsx` (64 LoC, < 200): Pembungkus blok simulasi dengan skeleton loader terlindungi (`embedUrl && isLoading`) dan sandbox iframe embed untuk PhET/GeoGebra/Desmos.
  - `TheoryMarkdownRenderer.tsx` (150 LoC, < 180): Integrasi pendelegasian blok `split` dan `simulation` tanpa circular ESM dependency.

### 4. OpenBook Synchronization & Demo Material
- **OpenBook Studio Paritas (`src/components/course/openbook/OpenBookGuideDrawer.tsx`)**:
  - Menyelaraskan drawer "Materi Rujukan" agar merender `TheoryMarkdownRenderer` dan `parseCourseMarkdown` lengkap dengan KaTeX, diagram, dan split layout, serta proteksi whitespace string.
- **Materi Demo Geometri Ruang 3D (`src/data/mockData.ts`, `src/lib/coursesMockData.ts`)**:
  - Menambahkan modul materi 3-halaman yang mengilustrasikan formula analitis vektor, tata letak split 2-kolom berdampingan dengan simulasi rotasi vektor 3D interaktif, dan rangkuman konklusi.

### 5. Multi-Agent Swarm & Verification Metrics
- **Subagents Deployed**:
  - Worker 1: AST Lexer & Parser Slice (`a92bad1f...`, Model: flash)
  - Worker 2: Stepped Paging Hook & UI (`8ec39a4f...`, Model: flash)
  - Worker 3: Split Layout & Simulation Engine (`e18c3ce5...`, Model: flash)
  - Worker 4: OpenBook Sync & Course Demo Content (`f5e563da...`, Model: flash)
  - Gate 2 Auditor 1: `silent-failure-hunter` (`e1d37ba4...`, Model: flash)
  - Gate 2 Auditor 2: `consistency-auditor` (`9fd674d7...`, Model: flash)
- **Programmatic Zero-Token Test Passes**:
  - `tests/courseParserStepped.test.ts` (10/10 passed)
  - `tests/steppedTheoryTrackerAndCanvas.test.tsx` (6/6 passed)
  - `tests/theorySplitAndSimulation.test.tsx` (7/7 passed)
  - `tests/theoryCanvasSlices.test.tsx` (17/17 passed)
  - `tests/openBookSlices.test.tsx` (9/9 passed)
  - Total 49/49 targeted tests passed 100%, `npx tsc --noEmit` exit code 0.

---

## [2026-09-29] - Teamwork Swarm: Stress Testing & Bottleneck Remediation

### 1. Air-Gapped Build Fortress & Offline Font Decoupling
- **Layout & CSS Font Standardization (`src/app/layout.tsx`)**:
  - Mengeliminasi ketergantungan eksternal `next/font/google` (`Inter`) saat proses build, menghentikan kegagalan build offline pada lingkungan air-gapped / UTBK lokal.
  - Memanfaatkan semantic system font stack `--font-sans` di `src/app/globals.css` dengan properti tipografi `font-size-adjust: from-font` dan `display: "swap"`.
  - Next.js Turbopack build (`next build`) terverifikasi 100% lulus tanpa koneksi internet luar (Exit code 0).

### 2. KaTeX Render Pipeline Optimization & Negative Caching
- **MathRenderer Fortress (`src/components/exam/MathRenderer.tsx`)**:
  - Mempertahankan format cache key `'i:'` dan `'d:'` serta batas `MAX_CACHE_SIZE = 1000` dengan FIFO eviction.
  - Menyamakan konsistensi `mathContent.trim()` antara pengecekan cache key dan komputasi `katex.renderToString()`.
  - Menerapkan *Negative Caching* dengan token sentinel `__KATEX_ERR__` untuk mencegah re-parsing berulang pada formula rusak saat event scrolling virtualizer.

### 3. Dexie Storage Integrity, Clean Slate & Multi-Tenant Isolation
- **11-Table Full Clean Slate (`src/lib/cleanSlate.ts`)**:
  - Menambahkan pembersihan tabel ke-11 `db.questions.clear()` ke dalam `Promise.all` di `clearAllLocalExamData()`.
- **Review Studio Multi-Tenant Isolation & Session Fallback (`src/viewmodels/useExamReviewVM.ts`)**:
  - Menambahkan filter `studentId` pada pembacaan `offlineSubmissions` Dexie dan local storage untuk mencegah kebocoran data antar-siswa pada perangkat laboratorium bersama.
  - Menambahkan fallback pembacaan `db.sessions.get(examId)` sebelum menetapkan status `accessDenied` agar sesi ujian aktif di IndexedDB tidak terblokir salah.
  - Mengeliminasi silent catch pada `parseMarkdown` dan menjaga panjang baris hook tetap patuh (< 150 baris, tepat 149 baris).

### 4. Zero-Regression Dual-Gate Verification
- **Gate 1 (Zero-Token Programmatic Harness)**:
  - `npx tsc --noEmit`: 0 tipe error (Exit code 0).
  - `npx vitest run`: 38 test suites, 365 tests PASS 100%.
  - `npx next build`: Turbopack build clean (Exit code 0).
- **Gate 2 (Multi-Auditor Cohort)**:
  - `silent-failure-hunter` dan `consistency-auditor` terverifikasi bersih tanpa silent swallow errors pada patch yang diterapkan.

---

## [2026-09-28] - Klaster B & Klaster C Swarm Finalization

### 1. Klaster B: Penilaian Multi-Tipe & Analitik Psikometri CTT
- **Multi-Type Scoring Engine (`src/lib/scoring.ts` & `src/viewmodels/useExamRunnerVM.ts`)**:
  - Mengimplementasikan `isAnswerCorrect()` yang mendukung evaluasi otomatis untuk tipe `MCQ`, `MULTI`, `FILL_BLANK`, `MATCHING`, dan `ESSAY`.
  - Menerapkan `calculateExamScore()` yang mengagregasikan seluruh butir soal yang memiliki kunci jawaban (bukan hanya MCQ).
  - Melindungi penilaian `MATCHING` dari bypass spoofing kunci (`keysA !== keysB`, string coercion `"undefined"`, dan array/object mismatch).
- **Tip Penalty Sanitizer (`src/lib/parser.ts`)**:
  - Menjepit (*clamp*) kalkulasi penalti tips pada rentang `[0, 100]`.
  - Mencegah progresi penurunan penalti ekstrapolasi (`diff = Math.max(0, lastNum - prevNum)`), memastikan tips tambahan tidak pernah menurunkan beban penalti.
  - Memperluas `QUESTION_HEADER_RE` di parser markdown agar mengenali seluruh 5 tipe soal (`PILGAN`, `MCQ`, `ESSAY`, `MULTI`, `MATCHING`, `FILL_BLANK`).
- **CTT Psychometrics & Item Discrimination (`src/lib/psychometrics.ts`, `src/lib/mockSupabase.ts`, `src/viewmodels/useAnalyticsVM.ts`, `src/components/admin/AnalyticsTab.tsx`)**:
  - Mengoreksi penyebut tingkat kesukaran item ($p$) menggunakan $N_{\text{reached}}$ (jumlah peserta yang mencapai butir soal terkait) menggantikan total seluruh sesi.
  - Mengimplementasikan Indeks Daya Beda CTT ($D = p_{\text{upper}} - p_{\text{lower}}$) berbasis aturan Kelly 27% (kelompok skor atas vs bawah).
  - Mengintegrasikan fungsi klasifikasi daya beda (`excellent`, `good`, `marginal`, `poor`) dan badge visual pada `AnalyticsTab.tsx`.
  - Menghubungkan evaluasi butir CTT dengan `isAnswerCorrect` agar butir non-MCQ dan variasi whitespace/casing tidak terdiskriminasi salah.

---

### 2. Klaster C: Studio Bank Soal & Sinkronisasi Silabus Kursus
- **Bank Soal Search & Bulk Labels (`src/viewmodels/useBankSoalVM.ts`)**:
  - Menerapkan debouncing 300ms pada `searchTerm` sebelum memicu `loadQuestions(1)`, mengeliminasi query spam pada setiap ketukan keyboard.
  - Mengoreksi `handleBulkApplyLabels`: kini melakukan query langsung ke database menggunakan filter `.in('id', selectedIds)`, menjamin label diaplikasikan ke seluruh butir soal yang dipilih lintas halaman pagination.
  - Menambahkan sanitasi parsing tanggal `filterDate` untuk mencegah unhandled `RangeError: Invalid time value`.
  - Menambahkan diagnostik logging pada kegagalan deserialisasi JSON label.
- **Harmonisasi Silabus & Pohon Kurikulum (`src/components/course/parts/curriculumTreeUtils.ts` & `src/components/course/syllabus/useSyllabusMetrics.ts`)**:
  - Menyelaraskan predikat `hasActivity` pada latihan kuis: memeriksa `exerciseScores[id] !== undefined` di kedua modul sehingga pengerjaan latihan dengan skor 0 tetap diakui sebagai aktivitas yang membuka kunci kelanjutan bab.
  - Menyeragamkan passing grade kelulusan: `useSyllabusMetrics` kini merujuk pada `course.settings?.passingGrade` (dengan fallback 70) selaras dengan `curriculumTreeUtils`.

---

### 3. Verification & Compliance
- **TypeScript Typecheck (`npx tsc --noEmit`)**: 0 Error (Exit Code 0).
- **Vitest Full Regression**: 37 test files lulus, 360 unit & integration tests hijau (100% PASS).
- **UI Matrix Compliance**: Skor 1.0 (100% kepatuhan pada Rule Y, Z, H, P, K).
- **Gate 2 Audit Status**: Seluruh temuan batas keamanan dan silent failure telah diselesaikan secara tuntas.
