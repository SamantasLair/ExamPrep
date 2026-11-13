import type { CourseChapter } from '@/lib/types';

export const CHAPTER_6: CourseChapter = {
  id: 'chap-ai-106',
  category_id: 'cat-ai-core',
  title: 'Bab 6: Perencanaan & Eksplorasi Dinamis: Tree-of-Thoughts & MCTS',
  description: 'Algoritma pencarian heuristik untuk penalaran tingkat tinggi: branching, pruning, Monte Carlo Tree Search, dan eksplorasi terpandu.',
  order_index: 6,
  subchapters: [
    {
      id: 'sub-ai-106-1',
      chapter_id: 'chap-ai-106',
      title: 'Tree-of-Thoughts (ToT) & Graph-of-Thoughts (GoT)',
      description: 'Melampaui penalaran linear CoT dengan percabangan pohon pemikiran, evaluasi heuristik, dan backtracking cerdas.',
      order_index: 1,
      materials: [
        {
          id: 'mat-sub-ai-106-1-1',
          subchapter_id: 'sub-ai-106-1',
          title: 'Tree-of-Thoughts & Heuristic Exploration',
          content: `# Tree-of-Thoughts & Heuristic Exploration
CoT bergerak maju secara linear tanpa kemampuan membatalkan langkah jika ternyata menemui jalan buntu. Jika langkah ke-2 salah, seluruh langkah ke-3 hingga 10 pasti keliru.

---page: Kerangka Tree-of-Thoughts (Yao et al., 2023)---
ToT memformulasikan pemecahan masalah sebagai pencarian di atas pohon state:
1. **Thought Generator:** Menghasilkan $k$ kandidat langkah berikutnya.
2. **State Evaluator:** Menilai nilai heuristik dari setiap kandidat.
3. **Search Algorithm:** Menelusuri pohon dengan BFS atau DFS.

---page: Fungsi Evaluasi Heuristik State---
Bagaimana model mengevaluasi status parsial? Model diminta memberikan skor atau klasifikasi: \`SURE\`, \`MAYBE\`, atau \`IMPOSSIBLE\` terhadap kelayakan solusi yang sedang dirintis.

---page: Mekanisme Backtracking Cerdas---
Jika cabang saat ini dievaluasi sebagai \`IMPOSSIBLE\`, algoritma memotong cabang tersebut (*pruning*) dan mundur kembali ke simpul induk untuk mencoba cabang alternatif.

---page: Graph-of-Thoughts (Besta et al., 2024)---
GoT memperluas ToT menjadi graf terarah: pemikiran tidak hanya bisa bercabang, tetapi juga bisa digabungkan kembali (*aggregation*) atau disintesis dari berbagai jalur yang berbeda.

---page: Studi Kasus: Game of 24 & Puzzle Pemrograman---
Pada permainan logika 4 angka menjadi 24, akurasi melonjak dari 4% (CoT) menjadi 74% (ToT) karena kemampuan backtracking yang sistematis.

---page: Token Overhead & Strategi Pemangkasan Awal (Early Pruning)---
Pencarian pohon dapat memicu ledakan kombinatorial token. Terapkan batas branching factor $b \le 3$ dan pangkas simpul dengan skor di bawah ambang batas.

---page: Implementasi Algoritma ToT di TypeScript---
Arsitektur loop antrean simpul BFS dengan evaluasi skema terstruktur untuk memilih cabang pemikiran optimal.

---page: Perbandingan ToT vs Self-Consistency---
Self-consistency mengambil sampel acak independen tanpa membedah struktur internal, sedangkan ToT mengintervensi struktur langkah demi langkah.

---page: Rangkuman Tree-of-Thoughts---
ToT adalah lompatan besar dari pemikiran instinktif (System 1) menuju pemikiran deliberatif dan terencana (System 2).`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
    },
    {
      id: 'sub-ai-106-2',
      chapter_id: 'chap-ai-106',
      title: 'Monte Carlo Tree Search (MCTS) & Q-Learning untuk LLM',
      description: 'Menerapkan 4 fase MCTS (Selection, Expansion, Simulation, Backpropagation) untuk keputusan sistem agenik.',
      order_index: 2,
      materials: [
        {
          id: 'mat-sub-ai-106-2-1',
          subchapter_id: 'sub-ai-106-2',
          title: 'Monte Carlo Tree Search & Policy Optimization',
          content: `# Monte Carlo Tree Search & Policy Optimization
MCTS memungkinkan sistem menemukan strategi optimal dalam ruang pencarian yang teramat luas dengan menyeimbangkan eksplorasi (*exploration*) dan eksploitasi (*exploitation*).

---page: Formula Upper Confidence Bound (UCT)---
Simpul yang akan dieksplorasi dipilih berdasarkan formula UCT:

$$\text{UCT}(s, a) = Q(s, a) + c \sqrt{\frac{\ln N(s)}{N(s, a)}}$$

Di mana $Q(s, a)$ adalah rata-rata reward dan $N$ adalah jumlah kunjungan.

---page: Fase 1: Selection (Pemilihan Simpul)---
Menavigasi dari simpul akar hingga mencapai simpul daun yang belum sepenuhnya diperluas menggunakan kriteria UCT.

---page: Fase 2: Expansion (Perluasan Cabang)---
LLM menghasilkan satu atau beberapa aksi baru yang mungkin diambil dari simpul daun saat ini.

---page: Fase 3: Simulation / Rollout (Simulasi Cepat)---
Menjalankan langkah cepat (rollout policy menggunakan model kecil atau heuristik) hingga mencapai kondisi akhir tugas untuk mendapatkan nilai reward terminal.

---page: Fase 4: Backpropagation (Pembaruan Nilai)---
Nilai reward hasil simulasi disebarkan kembali ke atas sepanjang jalur simpul leluhur hingga ke akar, memperbarui statistik $Q$ dan $N$.

---page: MCTS untuk Debugging Kode Otomatis---
Setiap simpul mewakili versi patch kode. Reward diperoleh dari persentase tes unit yang berhasil lulus.

---page: Reward Modeling: Merancang Nilai Hadiah Objektif---
Reward harus objektif dan dapat diukur secara komputasi: kecepatan eksekusi, penggunaan memori, atau kelulusan uji static analysis.

---page: Tantangan Komputasi MCTS di Lingkungan Produksi---
Biaya komputasi MCTS sangat tinggi. Umumnya digunakan untuk tugas-tugas berisiko tinggi seperti verifikasi formal perangkat keras atau sintesis kimia.

---page: Rangkuman MCTS untuk Agentic AI---
MCTS menyatukan kecerdasan bahasa LLM dengan ketelitian algoritma pencarian matematis klasik.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
    },
    {
      id: 'sub-ai-106-3',
      chapter_id: 'chap-ai-106',
      title: 'Dream-RSI & Self-Improving World Models (DeepMind 2026)',
      description: 'Mekanisme eksplorasi rekursif menggunakan riwayat uji coba sebagai simulator dunia tanpa token burn langsung.',
      order_index: 3,
      materials: [
        {
          id: 'mat-sub-ai-106-3-1',
          subchapter_id: 'sub-ai-106-3',
          title: 'Dream-RSI: Recursive Self-Improvement Exploration',
          content: `# Dream-RSI: Recursive Self-Improvement Exploration
Mencoba berulang kali secara linear tanpa strategi (trial-and-error acak) adalah pemborosan token yang fatal. Dream-RSI memisahkan kebijakan pencarian dari agen eksekusi.

---page: History as Replay Simulator (World Model)---
Setiap percobaan kode yang gagal, error log, dan metrik kinerja disimpan ke dalam pohon penemuan (*discovery tree*) yang bertindak sebagai model dunia statis.

---page: Zero-Cost Off-Policy Optimization ("Dreaming")---
Sebelum menjalankan komputasi nyata yang mahal, agen 'bermimpi' dengan mengevaluasi kebijakan di atas riwayat pohon penemuan tanpa memanggil LLM berbayar.

---page: Aksi Navigasi Struktural: OPEN_ROOT & REFINE---
Kontrol eksplorasi dilakukan lewat aksi eksplisit:
- \`OPEN_ROOT\`: Membuka hipotesis baru yang fundamental.
- \`REFINE\`: Memperbaiki parameter pada simpul yang menjanjikan.

---page: Aksi BATCH & STOP (Early-Pruning)---
- \`BATCH\`: Menjalankan beberapa variasi secara paralel jika terjadi stagnasi lokal.
- \`STOP\`: Menghentikan cabang yang terbukti buntu berdasarkan bukti empiris masa lalu.

---page: Penerapan pada Optimasi Kernel & Algoritma Rumit---
Dream-RSI sangat efektif untuk penulisan shader GPU, modifikasi binary, dan debugging multi-file kompleks.

---page: Struktur Discovery Tree di Basis Data---
Menyimpan struktur pohon pencarian ke SQLite atau format file terstruktur untuk persistensi lintas sesi eksekusi.

---page: Mencegah Modifikasi Aturan Konstitusi---
Agen dilarang memodifikasi batasan konstitusional sistem dalam proses perbaikan dirinya sendiri (*Safety Alignment Invariant*).

---page: Integrasi dengan Protokol Sovereign Antigravity---
Bagaimana protokol Antigravity mengadopsi prinsip Dream-RSI untuk menyelesaikan tugas rekayasa berhorizon panjang.

---page: Rangkuman Dream-RSI & Rekursi Cerdas---
Masa depan rekayasa AI bukan terletak pada prompt yang semakin panjang, melainkan pada arsitektur eksplorasi yang mampu belajar dari riwayat kegagalannya sendiri.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
      exercises: [
        {
          id: 'ex-sub-ai-106-3-1',
          subchapter_id: 'sub-ai-106-3',
          title: 'Latihan Pemodelan Discovery Tree Dream-RSI',
          material_content: 'Susun skema JSON untuk merekam node eksplorasi, metrik hasil, dan aksi navigasi struktural.',
          question_ids: ['q-sub-ai-106-3-ex-1'],
          order_index: 1
        }
      ],
      quizzes: [
        {
          id: 'quiz-sub-ai-106-3-1',
          subchapter_id: 'sub-ai-106-3',
          title: 'Kuis Evaluasi: Dream-RSI & Evolving World Models',
          question_ids: ['q-sub-ai-106-3-quiz-1'],
          passing_score: 70,
          order_index: 1
        }
      ]
    }
  ]
};
