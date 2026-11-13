import type { CourseChapter } from '@/lib/types';

export const CHAPTER_9: CourseChapter = {
  id: 'chap-ai-109',
  category_id: 'cat-ai-core',
  title: 'Bab 9: Evaluasi Sistem Agenik, Telemetri, & Benchmarking Industri',
  description: 'Metodologi evaluasi kinerja agen: benchmark SWE-bench, GAIA, LLM-as-a-Judge, unit testing, dan observabilitas OpenTelemetry.',
  order_index: 9,
  subchapters: [
    {
      id: 'sub-ai-109-1',
      chapter_id: 'chap-ai-109',
      title: 'Benchmark Standar Industri: SWE-bench, GAIA, & WebArena',
      description: 'Menganalisis tolak ukur kemampuan agen dunia nyata: penyelesaian issue GitHub, asisten web otonom, dan tugas multi-modal.',
      order_index: 1,
      materials: [
        {
          id: 'mat-sub-ai-109-1-1',
          subchapter_id: 'sub-ai-109-1',
          title: 'Benchmark Agen Dunia Nyata',
          content: `# Benchmark Agen Dunia Nyata
Benchmark pilihan ganda seperti MMLU tidak mencerminkan kemampuan agen dalam memecahkan masalah rekayasa dunia nyata yang menuntut navigasi multi-file dan perbaikan kode nyata.

---page: SWE-bench: Standar Emas Coding Agent---
SWE-bench mengevaluasi agen pada ribuan issue GitHub nyata dari repositori populer (seperti Django, SymPy, scikit-learn). Agen harus membaca issue, menemukan file yang relevan, menulis patch, dan lulus uji unit test repositori.

---page: GAIA: General AI Assistants Benchmark---
Menguji kemampuan asisten dalam memecahkan masalah multi-modal yang membutuhkan penalaran multi-langkah, penelusuran web, dan manipulasi spreadsheet/file.

---page: WebArena: Pengujian Navigasi Browser Otonom---
Mengukur kemampuan agen berinteraksi dengan website nyata: berbelanja di e-commerce, mengelola issue GitLab, dan memposting artikel forum.

---page: Data Contamination & Benchmark Leakage---
Bahaya data uji bocor ke dalam data pre-training model. Pengujian harus menggunakan data privat atau *dynamic synthetic benchmarks* yang selalu diperbarui.

---page: Metrik Evaluasi: Pass@1, Pass@k, & Execution Cost---
Evaluasi agen bukan hanya persentase sukses (Pass@1), melainkan efisiensi: berapa token yang dihabiskan dan berapa lama waktu yang dibutuhkan untuk menyelesaikan tugas?

---page: Synthetic Test Fixtures untuk Agen---
Membuat lingkungan simulasi tertutup yang dapat di-reset secara instan untuk menguji agen secara berulang dan terisolasi.

---page: Ablation Studies: Menguji Pengaruh Komponen---
Uji sistem dengan mematikan salah satu komponen (misal: hilangkan tahap refleksi atau ganti database vektor) untuk mengukur kontribusi nyata komponen tersebut.

---page: Membangun Benchmark Internal Perusahaan---
Cara merancang kumpulan soal evaluasi (*evaluation suite*) berbasis data operasional nyata organisasi Anda sendiri.

---page: Rangkuman Benchmark Industri---
Benchmark yang kredibel memberikan panduan objektif tentang kesiapan agen sebelum diterjunkan ke lingkungan produksi.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
    },
    {
      id: 'sub-ai-109-2',
      chapter_id: 'chap-ai-109',
      title: 'LLM-as-a-Judge & Kalibrasi Penilaian Otomatis',
      description: 'Menggunakan model bahasa untuk mengevaluasi kualitas output agen: rubric scoring, pairwise comparison, dan mitigasi bias posisi.',
      order_index: 2,
      materials: [
        {
          id: 'mat-sub-ai-109-2-1',
          subchapter_id: 'sub-ai-109-2',
          title: 'LLM-as-a-Judge & Metrik Evaluasi Kualitatif',
          content: `# LLM-as-a-Judge & Metrik Evaluasi Kualitatif
Metrik BLEU dan ROUGE hanya mengukur kesamaan kata per kata (*n-gram overlap*), mengabaikan makna semantik, kelogisan penalaran, dan nada kesopanan.

---page: Konsep LLM-as-a-Judge (Zheng et al., 2023)---
Memanfaatkan model frontier berkemampuan tinggi (seperti GPT-4 atau Claude 3.5 Sonnet) untuk menilai jawaban model lain berdasarkan rubrik penilaian eksplisit.

---page: Tiga Modus Penilaian---
1. **Single-Answer Grading:** Memberikan skor 1-5 berdasarkan rubrik.
2. **Pairwise Comparison:** Membandingkan Output A vs Output B untuk memilih yang terbaik.
3. **Reference-Guided Grading:** Menilai dengan mencocokkan terhadap kunci jawaban emas (*Gold Standard*).

---page: Tiga Bias Utama LLM Judge & Cara Menghilangkannya---
- **Position Bias:** Model cenderung memilih jawaban pertama $\to$ Acak urutan masukan.
- **Verbosity Bias:** Model menyukai jawaban panjang $\to$ Berikan penalti pada token basa-basi.
- **Self-Enhancement Bias:** Model menyukai output buatannya sendiri $\to$ Samarkan identitas asal model.

---page: Merancang Rubrik Penilaian Deterministik---
Rubrik yang baik mendefinisikan kriteria spesifik untuk setiap tingkatan skor:

\`\`\`markdown
Skor 5: Akurat secara faktual, mencakup semua 3 syarat, format JSON valid.
Skor 3: Akurat tetapi kehilangan 1 syarat wajib.
Skor 1: Mengandung halusinasi atau format tidak valid.
\`\`\`

---page: Human-Judge Agreement Rate (Cohen's Kappa)---
Ukur keselarasan antara penilaian juri AI dan penilaian evaluator manusia menggunakan koefisien statistik Cohen's Kappa ($> 0.8$ menunjukkan korelasi sangat kuat).

---page: Cost Optimization: Sampling & Tiering Judges---
Tidak perlu menilai 100% dari jutaan transaksi harian dengan juri mahal. Gunakan sampling 5% atau gunakan model kecil untuk penyaringan awal.

---page: Penerapan pada Penilaian Ujian Otomatis ExamPreparer---
Bagaimana ExamPreparer menggunakan LLM-as-a-Judge untuk mengoreksi jawaban essay siswa secara adil, objektif, dan instan.

---page: Automated Feedback Generation untuk Siswa---
Juri AI tidak hanya memberikan angka nilai, melainkan menghasilkan catatan umpan balik formatif yang memandu perbaikan belajar siswa Sem.

---page: Rangkuman LLM-as-a-Judge---
LLM-as-a-judge adalah pilar otomatisasi QA modern yang menjamin kualitas sistem AI dalam skala masif.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
    },
    {
      id: 'sub-ai-109-3',
      chapter_id: 'chap-ai-109',
      title: 'Observabilitas, Distributed Tracing, & OpenTelemetry',
      description: 'Memantau sistem agenik di produksi: trace pohon eksekusi, latensi langkah, penggunaan token, dan alerting otomatis.',
      order_index: 3,
      materials: [
        {
          id: 'mat-sub-ai-109-3-1',
          subchapter_id: 'sub-ai-109-3',
          title: 'Observabilitas & Distributed Tracing untuk AI',
          content: `# Observabilitas & Distributed Tracing untuk AI
Ketika agen berjalan melalui 20 langkah dan memanggil 15 tool, mencari tahu di langkah mana terjadi kesalahan logika tanpa jejak telemetri adalah hal yang mustahil.

---page: Primitif Observabilitas: Spans, Traces, & Logs---
- **Trace:** Seluruh perjalanan eksekusi satu tugas pengguna dari awal hingga selesai.
- **Span:** Satu unit kerja tunggal dalam trace (misal: satu panggilan API LLM, satu query database).
- **Attributes:** Metadata yang melekat pada span (token count, model, cost).

---page: Ekosistem OpenTelemetry (OTel) untuk AI---
Standar terbuka industri untuk instrumentasi telemetri tanpa terikat pada vendor tertentu (*vendor-agnostic*).

---page: Platform Spesialis: Langfuse, Arize Phoenix, & Helicone---
Visualisasi pohon eksekusi agenik: melihat pesan prompt lengkap, argumen tool calling, dan latensi per langkah dalam antarmuka web interaktif.

---page: Merekam Input & Output Tanpa Melanggar Privasi---
Masking data pribadi pengguna pada layer telemetri sebelum trace dikirim ke server monitoring.

---page: Alerting: Mendeteksi Anomali Biaya & Token Spikes---
Pasang peringatan otomatis jika ada satu pengguna yang memicu loop tak berhingga dan menghabiskan lebih dari 100.000 token dalam 1 menit.

---page: User Feedback Collection (Thumbs Up / Down Loop)---
Hubungkan feedback klik jempol dari antarmuka pengguna langsung ke span trace terkait untuk mempermudah investigasi bug.

---page: Continuous Evaluation di Produksi---
Jalankan evaluator otomatis secara asinkron di latar belakang pada sampel trace produksi untuk mendeteksi penurunan kualitas model (*drift*).

---page: Instrumentasi TypeScript Sederhana pada Agen---
Contoh pembungkusan panggilan API model dengan helper span tracing manual menggunakan decorator atau wrapper function.

---page: Rangkuman Observabilitas Agenik---
Sistem agen yang dapat diobservasi dengan transparan adalah sistem yang dapat dipercaya untuk mengelola operasi bisnis kritis.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
      exercises: [
        {
          id: 'ex-sub-ai-109-3-1',
          subchapter_id: 'sub-ai-109-3',
          title: 'Latihan Analisis Trace Eksekusi Agen yang Mengalami Loop',
          material_content: 'Analisis visual trace pohon eksekusi untuk mengidentifikasi tool mana yang menyebabkan timeout pada langkah ke-7.',
          question_ids: ['q-sub-ai-109-3-ex-1'],
          order_index: 1
        }
      ],
      quizzes: [
        {
          id: 'quiz-sub-ai-109-3-1',
          subchapter_id: 'sub-ai-109-3',
          title: 'Kuis Evaluasi: Observabilitas & Tracing OpenTelemetry',
          question_ids: ['q-sub-ai-109-3-quiz-1'],
          passing_score: 70,
          order_index: 1
        }
      ]
    }
  ]
};
