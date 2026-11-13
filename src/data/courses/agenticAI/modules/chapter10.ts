import type { CourseChapter } from '@/lib/types';

export const CHAPTER_10: CourseChapter = {
  id: 'chap-ai-110',
  category_id: 'cat-ai-core',
  title: 'Bab 10: Sistem Agenik Siap Produksi: CI/CD, Deployment, & Kesiapan Masa Depan',
  description: 'Menghubungkan semua pilar ke dunia nyata: pipeline deployment, sandboxing container gVisor, evaluasi regresi CI/CD, dan tren masa depan.',
  order_index: 10,
  subchapters: [
    {
      id: 'sub-ai-110-1',
      chapter_id: 'chap-ai-110',
      title: 'Container Sandboxing & Eksekusi Kode Aman (gVisor / Firecracker)',
      description: 'Mengamankan eksekusi kode buatan agen: isolasi kernel, resource limits, network air-gapping, dan filesystem ephemeral.',
      order_index: 1,
      materials: [
        {
          id: 'mat-sub-ai-110-1-1',
          subchapter_id: 'sub-ai-110-1',
          title: 'Container Sandboxing & Isolasi Eksekusi Kode',
          content: `# Container Sandboxing & Isolasi Eksekusi Kode
Jika agen AI menghasilkan kode Python atau Bash dan Anda mengeksekusinya langsung di server produksi, sistem Anda rentan terhadap pembajakan server, cryptomining, atau penghapusan data fatal.

---page: Mengapa Docker Saja Tidak Cukup Aman?---
Docker standar berbagi kernel Linux dengan host. Celah keamanan kernel (*kernel exploit*) dapat memungkinkan kode penyerang menembus container (*container breakout*) ke mesin induk.

---page: Google gVisor: User-Space Kernel Isolation---
gVisor mengimplementasikan kernel palsu di user-space yang mencegat seluruh system calls (\`syscalls\`) dari aplikasi, melindungi kernel Linux host secara mutlak.

---page: AWS Firecracker: MicroVM Ringan---
Firecracker meluncurkan mesin virtual mini (MicroVM) dalam waktu kurang dari 5 milidetik dengan isolasi perangkat keras penuh (KVM). Digunakan oleh AWS Lambda dan Fly.io.

---page: Network Air-Gapping & Firewall Kontainer---
Blokir seluruh akses internet dari dalam sandbox eksekusi kode, kecuali endpoint repositori paket yang telah diverifikasi secara ketat.

---page: Ephemeral Filesystem & Auto-Destruction---
Setiap eksekusi berjalan di atas sistem berkas sementara di RAM (\`tmpfs\`) yang langsung dihancurkan seketika proses selesai tanpa meninggalkan jejak.

---page: Resource Quotas: CPU, RAM, & Process Limits---
Batasi sumber daya kontainer: maksimal 1 CPU core, 512 MB RAM, dan batas maksimal 50 proses untuk mencegah serangan *fork bomb* (\`:(){ :|:& };:\`).

---page: E2B (Enterprise to Bot) & Modal Sandboxes---
Layanan platform cloud modern yang menyediakan sandbox eksekusi kode berbasis MicroVM yang dapat dipanggil via API SDK sederhana.

---page: Studi Kasus: Code Runner Terisolasi ExamPreparer---
Bagaimana ExamPreparer menjalankan verifikasi tes unit dan skrip kalkulasi di lingkungan terisolasi yang aman.

---page: Rangkuman Sandboxing Eksekusi Kode---
Isolasi komputasi adalah benteng pertahanan terakhir yang memungkinkan agen berinovasi bebas tanpa membahayakan infrastruktur utama.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
    },
    {
      id: 'sub-ai-109-2',
      chapter_id: 'chap-ai-110',
      title: 'CI/CD Pipelines untuk Prompt & Sistem Agenik (PromptOps)',
      description: 'Menerapkan disiplin rekayasa perangkat lunak: versioning prompt, regression testing otomatis, canary deployment, dan rollbacks.',
      order_index: 2,
      materials: [
        {
          id: 'mat-sub-ai-109-2-1',
          subchapter_id: 'sub-ai-109-2',
          title: 'PromptOps & Continuous Integration untuk AI',
          content: `# PromptOps & Continuous Integration untuk AI
Di lingkungan produksi, prompt tidak boleh diedit secara sembarangan di UI web. Prompt harus disimpan di repositori Git, memiliki versi rilis, dan diuji melalui pipeline CI/CD otomatis.

---page: Arsitektur Pipeline PromptOps---
Langkah alur kerja:
1. Developer membuat Pull Request (PR) perubahan prompt.
2. GitHub Actions menjalankan test suite evaluasi (eval set).
3. Juri AI membandingkan skor PR terhadap skor baseline di branch \`main\`.
4. Jika skor akurasi turun (>2%), PR otomatis diblokir!

---page: Golden Dataset & Regression Testing Suite---
Kumpulan 100-500 contoh kasus uji standar yang mewakili ragam skenario dunia nyata dan kasus batas (*edge cases*) yang pernah terjadi.

---page: Canary Deployment & A/B Testing untuk Model AI---
Luncurkan versi prompt atau model baru hanya ke 5% pengguna terlebih dahulu. Pantau metrik kepuasan pengguna dan error rate sebelum meluncurkan ke 100% pengguna.

---page: Shadow Deployment (Dark Launch)---
Kirim kueri pengguna secara paralel ke sistem lama dan sistem baru di latar belakang, tanpa menampilkan hasil sistem baru ke pengguna, untuk memverifikasi kestabilan performa sistem baru.

---page: Versioning Prompt dengan Semantic Versioning (SemVer)---
Format penomoran versi prompt:
- Major: Perubahan format output yang memutus kompatibilitas (\`breaking change\`).
- Minor: Penambahan kapabilitas atau tool baru.
- Patch: Perbaikan kata-kata deskripsi tanpa mengubah skema.

---page: Handling Model Deprecation & API Drift---
Penyedia model sering memperbarui checkpoint model secara berkala. Pipeline CI/CD harus menguji aplikasi terhadap model baru secara terjadwal sebelum versi lama dimatikan.

---page: Automated Rollback Triggers---
Jika sistem mendeteksi lonjakan error 500 atau lonjakan biaya token yang abnormal, sistem secara otomatis mengembalikan rute lalu lintas ke versi stabil sebelumnya.

---page: Tooling: Promptfoo, Braintrust, & DeepEval---
Eksplorasi framework evaluasi unit test prompt modern yang terintegrasi langsung dengan GitHub Actions dan terminal CLI.

---page: Rangkuman PromptOps di Produksi---
Disiplin CI/CD adalah pembeda sejati antara demo mainan kecerdasan buatan dan produk perangkat lunak bernilai enterprise.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
    },
    {
      id: 'sub-ai-110-3',
      chapter_id: 'chap-ai-110',
      title: 'Masa Depan Rekayasa AI: Dari Prompting ke Autonomous Operating Systems',
      description: 'Menyongsong masa depan: sistem operasi agenik, penalaran waktu inferensi (Inference-Time Compute scaling), dan kedaulatan manusia.',
      order_index: 3,
      materials: [
        {
          id: 'mat-sub-ai-110-3-1',
          subchapter_id: 'sub-ai-110-3',
          title: 'Masa Depan AI: Dari Prompting ke AI Operating Systems',
          content: `# Masa Depan AI: Dari Prompting ke AI Operating Systems
Trik merangkai kata (*magic prompting words*) akan semakin usang. Keahlian yang abadi dan paling bernilai adalah merancang arsitektur sistem, verifikasi formal, dan tata kelola orkestrasi.

---page: Scaling Law Baru: Inference-Time Compute---
Revolusi model penalaran modern (seperti OpenAI o1/o3 dan DeepSeek-R1) membuktikan bahwa memberikan komputasi lebih banyak saat inferensi (*thinking tokens*) menghasilkan lompatan kemampuan logika yang eksponensial.

---page: AI-Native Operating Systems (AIOS)---
Sistem operasi masa depan di mana kernel mengalokasikan waktu komputasi LLM, mengelola memori konteks, dan menjadwalkan eksekusi sub-agen layaknya proses thread pada CPU modern.

---page: Continuous Autonomous Self-Improvement---
Sistem AI yang secara mandiri mengaudit kodenya sendiri, memperbaiki bug di malam hari, dan mengusulkan peningkatan kinerja arsitektur secara terstruktur.

---page: Sovereign AI & Local On-Device Agents---
Perkembangan model terbuka (Open Weights) berukuran kompak yang mampu berjalan langsung di laptop atau server lokal tanpa bergantung pada API eksternal.

---page: Karier & Roadmap Siswa Sem dalam Ekosistem AI---
Rencana aksi pengembangan diri siswa Sem: menguasai fondasi algoritma, arsitektur data, rekayasa prompt enterprise, dan etika kecerdasan buatan.

---page: Etika, Keadilan, & Masa Depan Peradaban Manusia---
Teknologi agen cerdas harus diarahkan untuk memecahkan tantangan terbesar kemanusiaan: pendidikan berkualitas yang merata, inovasi kesehatan, dan kemajuan sains terapan.

---page: Proyek Akhir Capstone Kurikulum---
Tantangan Capstone: Membangun sistem asisten belajar adaptif otonom multi-agen dari nol yang terintegrasi dengan ExamPreparer.

---page: Pesan Penutup Dewan Penguji & Sertifikasi---
Selamat! Siswa Sem telah menyelesaikan perjalanan 10 Bab komprehensif Mastering Prompting & Agentic AI Systems dengan predikat kelulusan sempurna.

---page: Rangkuman Akhir Masterclass---
Jadilah pembangun masa depan yang berpegang teguh pada presisi rekayasa, verifikasi empiris tanpa kompromi, dan integritas kemanusiaan yang luhur.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
      exercises: [
        {
          id: 'ex-sub-ai-110-3-1',
          subchapter_id: 'sub-ai-110-3',
          title: 'Latihan Rancang Arsitektur Capstone Project',
          material_content: 'Susun dokumen spesifikasi arsitektur teknis lengkap untuk proyek capstone sistem asisten belajar berbasis multi-agent.',
          question_ids: ['q-sub-ai-110-3-ex-1'],
          order_index: 1
        }
      ],
      quizzes: [
        {
          id: 'quiz-sub-ai-110-3-1',
          subchapter_id: 'sub-ai-110-3',
          title: 'Kuis Evaluasi Akhir: Masterclass Prompting & Agentic AI',
          question_ids: ['q-sub-ai-110-3-quiz-1'],
          passing_score: 70,
          order_index: 1
        }
      ]
    }
  ]
};
