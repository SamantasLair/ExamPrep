# 🧩 Vertical Slice Architecture & Composable Sub-Hooks di Frontend Enterprise

*Konteks: Bagian dari [[00_FONDASI_INDEX]]*

Dokumen ini mendefinisikan standar arsitektur frontend sistem ExamPreparer Enterprise pada ekosistem React 19 dan Next.js 16. Standar ini memformalkan transisi dari pola horizontal monolitik MVVM (*God-Hooks*) menuju **Vertical Feature Slices** dan **Composable Domain Sub-Hooks**.

---

## 1. Latar Belakang & Masalah Horizontal MVVM God-Hooks

Pada implementasi awal (lihat catatan historis di [[01_MVVM_CLEAN_ARCHITECTURE]]), sistem mengadopsi pola horizontal MVVM klasik dengan memusatkan seluruh logika bisnis satu halaman ke dalam satu *Custom Hook* tunggal (misal: `useAdminDashboardVM.ts` ~700 baris atau komponen monolitik `ExamRunner.tsx` ~1.645 baris).

### Gejala Kegagalan Skalabilitas (Architectural Anti-Patterns):
1. **God-Hook & Mega-State Antipathies:**
   Satu hook mengelola belasan domain sekaligus (manajemen tes, siswa, editor markdown, pratinjau cetak, prompt AI, riwayat attempts).
2. **Re-render Cascading & Unnecessary Invalidation:**
   Perubahan pada satu state lokal (misal: pengetikan di editor markdown atau detak timer) memicu re-evaluasi seluruh hook dan memoized handler yang tidak terkait.
3. **AI Token Ergonomics & Lost-in-the-Middle Degradation:**
   Dalam kolaborasi berbasis agen AI (Multi-Agent Swarm / Pair Programming), membaca file hook monolitik 1.000+ baris menguras *context window* secara berlebihan, memicu halusinasi, dan meningkatkan probabilitas konflik pengeditan antar-agen secara drastis.

---

## 2. Prinsip Vertical Slice Architecture (VSA)

Berdasarkan formulasi Jimmy Bogard (*Vertical Slice Architecture*) dan adaptasi modern pada arsitektur komponen React 19:

> *"Sistem dibagi berdasarkan fitur fungsional vertikal (Vertical Slices), bukan berdasarkan lapisan teknis horizontal murni (Controllers, Models, Hooks monolitik)."*

Setiap slice merangkum state, operasi data, listener event, dan antarmuka visual yang secara kohesif menyelesaikan satu kapabilitas bisnis terisolasi.

```mermaid
graph TD
    subgraph Legacy Horizontal Monolith
        V1[View: AdminDashboard]
        V2[View: ExamRunner]
        GH1[God-Hook: useAdminDashboardVM 700 LoC]
        GH2[Mega-Component: ExamRunner 1645 LoC]
        V1 --> GH1
        V2 --> GH2
    end

    subgraph Modern Vertical Slice Architecture
        subgraph Admin Slice Domain
            T[useAdminTests]
            S[useAdminStudents]
            A[useAdminAttempts]
            E[useAdminEditor]
            P[useAdminPrint]
            PR[useAdminPrompt]
            AVM[useAdminDashboardVM Orchestrator 150 LoC]
            AVM --> T
            AVM --> S
            AVM --> A
            AVM --> E
            AVM --> P
            AVM --> PR
        end

        subgraph Exam Studio Slice Domain
            ECB[ExamCommandBar]
            EPM[ExamPaletteModal]
            ESM[ExamScratchpadModal]
            ESD[ExamSubmitDialog]
            EBB[ExamBottomBar]
            EHD[ExamHelpDialog]
            ECPD[ExamCommandPaletteDialog]
            UES[useExamShortcuts]
            ER[ExamRunner Orchestrator < 750 LoC]
            ER --> ECB
            ER --> EPM
            ER --> ESM
            ER --> ESD
            ER --> EBB
            ER --> EHD
            ER --> ECPD
            ER --> UES
        end
    end
```

---

## 3. Dekomposisi Domain Sub-Hooks & Orchestrator Pattern

### A. Sub-Hooks Terisolasi (`src/viewmodels/admin/`)
Setiap domain memiliki sub-hook dengan *Single Responsibility Principle* (SRP):
- `useAdminTests`: Mengisolasi pemuatan paket ujian, mutasi status publikasi, dan aksi simpan/hapus.
- `useAdminStudents`: Mengisolasi pemuatan direktori profil siswa dan riwayat pengerjaan.
- `useAdminAttempts`: Mengisolasi query dan peninjauan lembar hasil ujian.
- `useAdminEditor`: Mengisolasi state pengeditan teks markdown, durasi, passing grade, dan parsing butir soal JIT.
- `useAdminPrint`: Mengisolasi konfigurasi cetak naskah soal fisik dan modal pratinjau.
- `useAdminPrompt`: Mengisolasi antarmuka prompt rekayasa soal dan parameter model.

### B. Thin Orchestrator Hook (`useAdminDashboardVM.ts`)
Hook utama bertindak sebagai orkestrator tipis (*thin coordinator*) yang mengomposisikan sub-hooks, menghubungkan transisi tab, dan menyalurkan delegasi aksi antar-slice tanpa memuat state internal masing-masing sub-hook secara langsung.

### C. Composed UI Parts (`src/components/exam/parts/`)
Pada modul pengerjaan ujian, antarmuka dipecah menjadi komponen independen:
- `ExamCommandBar`: Bilah atas 56px (`h-14`) dengan timer, indikator sinkronisasi, dan aksi HUD.
- `ExamPaletteModal`: Grid 50 butir soal dengan filter status dan aksesibilitas keyboard.
- `ExamScratchpadModal`: Lembar coretan matematis mengapung (*Picture-in-Picture*) terisolasi.
- `ExamSubmitDialog`: Konfirmasi pengumpulan aman (*Zero-X-Button*).
- `ExamBottomBar`: Bilah navigasi bawah persisten.
- `useExamShortcuts`: Enkapsulasi global listener pintasan keyboard fisik (`A-E`, `1-5`, `F`, `S`, panah navigasi).

---

## 4. Landasan Keilmuan & Landasan Referensi Resmi

1. **React Core Team & React 19 State Colocation:**
   React Core Team merekomendasikan penempatan state sedekat mungkin dengan konsumennya (*State Colocation*). Memindahkan state lokal dari hook induk ke subkomponen independen menghentikan *wasteful re-renders* tanpa memerlukan `useMemo`/`useCallback` defensif berlebihan.
2. **Clean Architecture & Single Responsibility Principle (Robert C. Martin):**
   Memecah modul berdasarkan batas-batas perubahan bisnis (*Axis of Change*). Perubahan pada logika cetak soal fisik (`useAdminPrint`) tidak menyentuh kode otentikasi siswa maupun state parsing markdown.
3. **Vertical Slice Architecture (Jimmy Bogard, 2018):**
   Mengurangi *coupling* antar-lapisan horizontal dan meningkatkan kohesi fitur fungsional.
4. **AI Token Ergonomics & Context Hygiene (2024–2026):**
   Mendukung protokol multi-agen otonom. File dengan rentang ukuran 80–250 baris memberikan rasio *signal-to-noise* optimal bagi LLM/subagen koding, meminimalkan token overhead, dan meniadakan tabrakan merge (*merge conflicts*) saat eksekusi swarm paralel.

---

## 5. Hubungan dengan Dokumen Lain
- Menggantikan (supersede) rekomendasi monolitik hook di [[01_MVVM_CLEAN_ARCHITECTURE]].
- Terintegrasi dengan ketahanan jaringan luring di [[03_OFFLINE_FIRST_RESILIENCE]].
- Menopang doktrin antarmuka pengguna di [[06_PLAYFUL_CLEAN_UI]].
- Terhubung dengan arsitektur memori di [[INDEX]] dan riwayat refactoring di [[CHANGELOG]].
