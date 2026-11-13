import type { CourseChapter } from '@/lib/types';

export const CHAPTER_4: CourseChapter = {
  id: 'chap-ai-104',
  category_id: 'cat-ai-core',
  title: 'Bab 4: Arsitektur Agenik Inti: ReAct, Reflection, & Self-Correction',
  description: 'Pondasi sistem otonom: loop observasi, evaluasi diri, kritik reflektif, dan perbaikan kesalahan mandiri tanpa bantuan manusia.',
  order_index: 4,
  subchapters: [
    {
      id: 'sub-ai-104-1',
      chapter_id: 'chap-ai-104',
      title: 'The Agentic Loop: State Machines & Transition Dynamics',
      description: 'Merancang siklus hidup agen cerdas menggunakan finite state machine (FSM) yang deterministik dan tahan crash.',
      order_index: 1,
      materials: [
        {
          id: 'mat-sub-ai-104-1-1',
          subchapter_id: 'sub-ai-104-1',
          title: 'The Autonomous Agentic Loop & FSM',
          content: `# The Autonomous Agentic Loop & FSM
Chatbot hanya memetakan input $X$ ke output $Y$ dalam satu langkah ($Y = f(X)$).
Agen AI memiliki **state internal**, kemampuan mengambil tindakan di lingkungan, mengamati hasil, dan menentukan langkah berikutnya secara berulang hingga tujuan tercapai.

---page: Siklus Dasar: Perceive, Deliberate, Act---
Arsitektur agen klasik (Russell & Norvig):
1. **Perceive:** Membaca pesan pengguna, status sistem, atau sinyal lingkungan.
2. **Deliberate:** Memikirkan rencana, memilih alat, dan merumuskan argumen.
3. **Act:** Mengeksekusi aksi nyata di lingkungan fisik atau digital.

---page: Memodelkan Agen sebagai Finite State Machine (FSM)---
Status FSM Agen:
- \`IDLE\` $\to$ \`PLANNING\`
- \`PLANNING\` $\to$ \`EXECUTING_TOOL\`
- \`EXECUTING_TOOL\` $\to$ \`EVALUATING_RESULT\`
- \`EVALUATING_RESULT\` $\to$ \`COMPLETED\` atau kembali ke \`PLANNING\`.

---page: State Persistence & Crash Recovery---
Jika proses server mati di tengah eksekusi langkah 4 dari 10, agen tidak boleh mengulang dari awal!
Simpan state agen (riwayat pesan, status tool, variabel kerja) ke database (seperti Dexie / PostgreSQL) setiap kali terjadi transisi status.

---page: Mencegah Infinite Runaway Loops---
Setiap loop agenik wajib memiliki batasan mutlak:
- \`max_iterations\` (misal: 10 langkah)
- \`execution_timeout_ms\` (misal: 60 detik)
- \`budget_spend_limit_usd\` (misal: $0.50 per task).

---page: Human-in-the-Loop (HITL) Interrupt Gates---
Ketika agen mendeteksi aksi berisiko tinggi (seperti menghapus tabel, mengirim email massal, atau memotong saldo), status FSM berpindah ke \`WAITING_USER_CONFIRMATION\`.

---page: Handling Partial Tool Failures---
Bagaimana jika dari 5 panggilan tool paralel, 1 gagal karena timeout jaringan? Agen harus memiliki logika fallback untuk mencoba ulang panggilan yang gagal tanpa membatalkan hasil yang sukses.

---page: Observability: Event Sourcing pada Agen---
Simpan setiap event agen sebagai log yang tidak dapat diubah (*immutable append-only log*). Hal ini mempermudah audit investigasi jika agen mengambil keputusan yang tidak lazim.

---page: Arsitektur LangGraph & StateGraph---
Pola modern mendefinisikan alur agen sebagai Graf Berarah Terarah (*Directed Graph*): node merepresentasikan fungsi komputasi, edge merepresentasikan transisi bersyarat.

---page: Rangkuman Agentic Loop FSM---
Membangun agen yang tangguh menuntut disiplin rekayasa perangkat lunak tradisional: state machines, batas komputasi, dan persistensi data.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
    },
    {
      id: 'sub-ai-104-2',
      chapter_id: 'chap-ai-104',
      title: 'Reflection & Self-Correction (Reflexion Architecture)',
      description: 'Menerapkan evaluasi diri verbal, memori kegagalan, dan perbaikan performa otonom (Shinn et al., 2023).',
      order_index: 2,
      materials: [
        {
          id: 'mat-sub-ai-104-2-1',
          subchapter_id: 'sub-ai-104-2',
          title: 'Reflexion: Autonomous Self-Correction Loops',
          content: `# Reflexion: Autonomous Self-Correction Loops
Ketika model diminta memeriksa pekerjaannya sendiri dalam konteks yang sama, bias konfirmasi sering membuat model menganggap jawabannya sudah benar. Dibutuhkan persona pengkritik (*Critic*) yang terisolasi.

---page: Kerangka Kerja Reflexion (Shinn et al., 2023)---
Reflexion menambahkan tiga komponen kunci:
1. **Actor:** Agen pembuat solusi.
2. **Evaluator:** Menguji solusi terhadap tes unit atau kriteria objektif.
3. **Self-Reflection:** Agen penganalisa kegagalan yang menghasilkan *verbal reinforcement* untuk dimasukkan ke memori jangka panjang.

---page: Formulasi Verbal Self-Reflection---
Ketika solusi gagal, refleksi diformulasikan dalam 4 bagian:
- Apa yang dicoba?
- Di mana letak kegagalan?
- Mengapa pendekatan tersebut salah?
- Strategi apa yang harus diambil pada percobaan berikutnya?

---page: Pemisahan Persona: Generator vs Critic---
Gunakan dua model atau dua system prompt berbeda:
- Generator: Diarahkan untuk berpikir kreatif dan cepat.
- Critic: Diarahkan untuk skeptis, teliti, dan bertindak sebagai auditor keras.

---page: Empirical Verification Gates---
Kritik yang paling efektif bukanlah kritik berbasis teks spekulatif, melainkan **hasil verifikasi empiris**: compiler trace, linter error, atau output unit test yang nyata.

---page: Mencegah Osilasi (Oscillation Traps)---
Osilasi terjadi ketika agen memperbaiki Bug A namun menimbulkan Bug B, lalu pada iterasi berikutnya memperbaiki Bug B namun memicu kembali Bug A. Solusinya: simpan riwayat semua kegagalan sebelumnya dalam *Mistake Ledger*.

---page: Self-Correction pada Kode Pemrograman---
Bagaimana model dapat mendiagnosis stack trace TypeScript, membaca pesan compiler, dan menghasilkan diff bedah minimal (*surgical edits*) untuk menyelesaikan masalah.

---page: Mengevaluasi Kualitas Refleksi---
Apakah refleksi model benar-benar bermakna atau hanya sekadar pengulangan alasan klise? Metrik *Reflection Specificity Index* mengukur kedalaman analisis model.

---page: Studi Kasus: Silent Failure Hunting---
Mendeteksi kegagalan tersembunyi (*swallowed errors*, blok \`catch {}\` kosong) menggunakan agen pemeriksa reflektif independen.

---page: Rangkuman Pola Reflexion---
Refleksi diri mengubah kegagalan dari hambatan menjadi data pelatihan kontekstual yang membuat agen semakin cerdas dari waktu ke waktu.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
    },
    {
      id: 'sub-ai-104-3',
      chapter_id: 'chap-ai-104',
      title: 'Verifikasi Tanpa Kepercayaan (Zero-Trust Verification)',
      description: 'Prinsip Popperian falsification, pengujian seam API, anti-ghost features, dan audit regresi otomatis.',
      order_index: 3,
      materials: [
        {
          id: 'mat-sub-ai-104-3-1',
          subchapter_id: 'sub-ai-104-3',
          title: 'Zero-Trust Engineering & Popperian Falsification',
          content: `# Zero-Trust Engineering & Popperian Falsification
Jangan pernah mempercayai klaim sukses dari model AI tanpa bukti komputasi yang terverifikasi. Semboyan kita: *"Verify, Never Assume"* (Verifikasi, Jangan Berasumsi).

---page: Prinsip Falsifikasi Karl Popper---
Sebuah hipotesis hanya bermakna jika dapat diuji dan berpotensi untuk dibantahkan (falsifiable).
Agen AI harus secara aktif mencoba membatalkan hipotesisnya sendiri dengan mencari kasus batas (*edge cases*) dan masukan yang merusak.

---page: Doktrin Anti-Ghost Feature---
Model AI sering kali yakin bahwa sebuah fungsi sudah dibuat hanya karena fungsi tersebut disebutkan dalam rencana tertulis. Verifikasi keberadaan file fisik dan AST fungsi secara langsung di sistem berkas!

---page: Pengujian pada Sambungan (Testing at Seams)---
Uji sistem pada antarmuka publik dan batas API, bukan pada detail implementasi variabel privat yang mudah berubah saat refaktorisasi.

---page: Goodhart's Law & Larangan Pelemahan Tes---
*"Ketika sebuah ukuran menjadi target, ukuran tersebut kehilangan sifat baiknya."*
Agen DILARANG mengubah asersi tes atau menambahkan \`skip\` hanya agar tes lulus. Kode yang harus diperbaiki, bukan tesnya!

---page: Pemeriksaan Test Mutation Diffs---
Setiap kali agen mengklaim pekerjaan selesai, bandingkan perubahan pada file tes (\`git diff tests/\`). Jika ada pelemahan asersi, tolak perubahan secara otomatis.

---page: Defensive Typing & Invariant Assertions---
Gunakan type guards TypeScript dan runtime assertion untuk menegakkan asumsi sistem di batas antarmuka komponen.

---page: Chaos Engineering untuk Agen AI---
Uji ketahanan agen dengan menyuntikkan kegagalan acak: respons API lambat, format JSON terpotong, atau kunci database tidak ditemukan.

---page: The 5-Strike Cognitive Circuit Breaker---
Jika kegagalan yang sama terjadi 5 kali berturut-turut, hentikan sistem secara darurat (\`[SYS_HALT]\`), catat ke file \`MISTAKES.md\`, dan eskalasi ke operator manusia.

---page: Rangkuman Zero-Trust Verification---
Zero-trust verification adalah pilar keandalan enterprise yang memisahkan mainan AI dari sistem infrastruktur misi kritis.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
      exercises: [
        {
          id: 'ex-sub-ai-104-3-1',
          subchapter_id: 'sub-ai-104-3',
          title: 'Latihan Audit Integritas Tes: Deteksi Test Weakening',
          material_content: 'Periksa riwayat diff kode pengujian dan identifikasi apakah ada upaya pelemahan asersi oleh agen otomatis.',
          question_ids: ['q-sub-ai-104-3-ex-1'],
          order_index: 1
        }
      ],
      quizzes: [
        {
          id: 'quiz-sub-ai-104-3-1',
          subchapter_id: 'sub-ai-104-3',
          title: 'Kuis Evaluasi: Zero-Trust Verification & Popperian Falsification',
          question_ids: ['q-sub-ai-104-3-quiz-1'],
          passing_score: 70,
          order_index: 1
        }
      ]
    }
  ]
};
