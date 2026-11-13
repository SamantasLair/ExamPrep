# VERTICAL SLICE ARCHITECTURE & ANTI-GOD-COMPONENT RULE

Dokumen ini memuat aturan arsitektur wajib untuk seluruh AI agent guna mencegah kembalinya pola monolitik (*God-Components / God-Hooks*) dan menjamin efisiensi *context window* (Token Hygiene).

---

## 1. DOKTRIN ARSITEKTUR VERTICAL SLICE (VSA)
- **Batasan (Constraint):** Agen DILARANG mengimplementasikan pola horizontal MVVM klasik di mana seluruh *state* dan *event handlers* ditumpuk ke dalam satu custom hook raksasa (*God-Hook* > 150 baris), atau menggabungkan seluruh UI, modal, toolbar, dan listener ke dalam satu file komponen raksasa (*God-Component* > 350 baris).
- **Struktur Direktori Atomik Wajib:**
  1. **Exam Runner Studio:** Seluruh sub-elemen ujian WAJIB berada di `src/components/exam/parts/` (`ExamCommandBar`, `ExamPaletteModal`, `ExamScratchpadModal`, `ExamSubmitDialog`, `ExamBottomBar`, `useExamShortcuts`).
  2. **Exam Review Studio:** Seluruh sub-elemen review hasil ujian WAJIB berada di `src/components/exam/review/` (`ReviewCommandBar`, `ReviewBottomToolbar`, `ReviewMatrixDialog`, `ReviewStimulusPane`, `useReviewKeyboardShortcuts`, `useReviewTopicClusters`).
  3. **Admin Dashboard:** Seluruh logika admin WAJIB dipecah ke dalam domain sub-hooks terisolasi di `src/viewmodels/admin/` (`useAdminTests`, `useAdminStudents`, `useAdminAttempts`, `useAdminEditor`, `useAdminPrint`, `useAdminPrompt`). `useAdminDashboardVM.ts` hanya bertindak sebagai *Thin Orchestrator Facade*.
  4. **Course Learning Studio:** Seluruh sub-elemen pembelajaran WAJIB berada di `src/components/course/learn/` (`LearnFocusWorkspace`, `LearnSplitWorkspace`, `useSubChapterProgress`, `useSubChapterNavigation`, `SubChapterFallbackGenerator`).
  5. **Course Quiz Assessment:** State dan evaluasi kuis WAJIB diisolasi ke dalam composable hook di `src/components/course/hooks/useQuizSession.ts`.

---

## 2. LINE-COUNT CEILING & TOKEN HYGIENE MANDATE
- **Batas Baris Subkomponen:** Setiap file subkomponen presentasi baru MAKSIMAL **< 200 baris**.
- **Batas Baris Composable Hook:** Setiap custom hook baru MAKSIMAL **< 150 baris**.
- **Orkestrator Ramping:** File induk (`page.tsx` atau `ExamRunner.tsx`) hanya bertindak sebagai orkestrator deklaratif yang mengomposisikan subkomponen di atas.
- **Surgical Context Retrieval (Anti-Token-Burn):** Saat diminta memperbaiki suatu tombol, modal, atau logika spesifik, agen WAJIB langsung membaca berkas subkomponen target (`view_file` pada `ExamPaletteModal.tsx`, `useAdminPrint.ts`, dsb.), dan DILARANG membaca keseluruhan berkas orkestrator induk.

---

## 3. TEST AST ANCHORS PRESERVATION PROTOCOL
- **Batasan Kritis:** Agen DILARANG mengubah, memindahkan, atau menghapus jangkar AST sintaksis yang menjadi target asersi pengujian regresi di `tests/`:
  - `singleStimulusBlocks = useMemo(` dan `const stimulusBlocks = singleStimulusBlocks;` di `src/app/exam/[id]/review/page.tsx` (diuji oleh `tests/m1_challenger2_stress.test.tsx`).
  - Kelas CSS `exam-viewport-transition` pada kontainer utama (diuji oleh `tests/m2_challenger2_vestibular_typography.test.tsx`).
  - Kelas CSS `[content-visibility:auto]`, `[contain-intrinsic-size:auto_320px]`, dan `scroll-mt-6` pada kartu soal Mode All.
  - Atribut identitas `id={`review-q-${q.id}`}` pada kartu soal review.
  - Implementasi fungsi `navigateToQuestion` yang menyertakan `document.getElementById(`review-q-${qId}`)` dan `setActiveFilter('all')`.

---

## 4. LANDASAN & REFERENSI STANDAR (5W1H)
- **What:** Vertical Slice Architecture & Composable Sub-Hooks Doctrine.
- **Why:** Mencegah degradasi penalaran AI akibat *"Lost in the Middle"* (Liu et al., 2023) dan mengeliminasi *re-render cascades* React 19.
- **Who/When/Where:** Seluruh pengembang dan AI agent yang beroperasi pada direktori `src/` di ExamPreparer.
- **How:** Dekomposisi fitur berbasis domain slice mandiri, selektor presisi, dan isolasi Dexie IndexedDB.
- **SOURCE:** 
  - Official React Documentation (Composition vs Inheritance, Extracting Custom Hooks).
  - Jimmy Bogard, *"Vertical Slice Architecture"*, 2018-2024.
  - Next.js 16 App Router Architecture Guide (Colocation-First Principle).
  - TACL 2023: *"Lost in the Middle: How Language Models Use Long Contexts"*.
