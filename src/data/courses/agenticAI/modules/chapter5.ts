import type { CourseChapter } from '@/lib/types';

export const CHAPTER_5: CourseChapter = {
  id: 'chap-ai-105',
  category_id: 'cat-ai-core',
  title: 'Bab 5: Sistem Memori Agenik: Short-Term, Long-Term, Vector RAG, & Graph Memory',
  description: 'Membangun ingatan persisten untuk agen AI: buffer percakapan, vector embeddings, hybrid search, dan knowledge graphs terstruktur.',
  order_index: 5,
  subchapters: [
    {
      id: 'sub-ai-105-1',
      chapter_id: 'chap-ai-105',
      title: 'Taksonomi Memori AI: Dari RAM hingga Persistent Disk',
      description: 'Memahami spektrum memori: In-Context buffer, episodic memory, procedural memory, dan semantic store.',
      order_index: 1,
      materials: [
        {
          id: 'mat-sub-ai-105-1-1',
          subchapter_id: 'sub-ai-105-1',
          title: 'Taksonomi Memori AI & Hirarki Penyimpanan',
          content: `# Taksonomi Memori AI & Hirarki Penyimpanan
Setiap pemanggilan API bersifat stateless. Tanpa sistem memori eksternal, model tidak mengingat siapa Anda, apa yang dibahas 5 menit lalu, atau keputusan arsitektur yang diambil kemarin.

---page: 4 Kategori Memori Agenik---
1. **Short-Term Memory:** Pesan dalam context window saat ini.
2. **Episodic Memory:** Rekaman pengalaman spesifik masa lalu (kejadian waktu tertentu).
3. **Semantic Memory:** Pengetahuan fakta umum tentang dunia dan konsep.
4. **Procedural Memory:** Kumpulan keterampilan dan instruksi cara menjalankan tugas.

---page: Short-Term Memory Management Strategies---
Strategi membatasi pesan short-term:
- Window Buffer (K pesan terakhir)
- Token Buffer (Maksimal N token)
- Summary Buffer (Ringkasan dinamis percakapan lama + K pesan terbaru).

---page: State Externalization: File-Based Memory---
Menyimpan memori ke dalam sistem berkas markdown terstruktur:
- \`INDEX.md\`: Peta arsitektur proyek.
- \`CHANGELOG.md\`: Riwayat perubahan penting.
- \`MISTAKES.md\`: Catatan kegagalan dan cara pencegahannya.

---page: Obsidian Graph Webbing dengan Wikilinks---
Menghubungkan catatan memori menggunakan format \`[[NamaCatatan]]\`. Hal ini memungkinkan agen menavigasi jaringan pengetahuan layaknya hypertext.

---page: Client-Side Database: Dexie IndexedDB Memory---
Pada aplikasi web frontend (seperti ExamPreparer), riwayat belajar siswa disimpan di IndexedDB lokal menggunakan Dexie.js agar tetap dapat diakses saat offline.

---page: Memory Consolidation (Tidur & Pemadatan Memori)---
Mirip dengan proses tidur pada otak manusia, agen dapat menjalankan rutinitas pemadatan berkala di latar belakang untuk merangkum dan mengarsipkan log mentah menjadi intisari permanen.

---page: Privacy & Memory Expiration (TTL)---
Tidak semua memori boleh disimpan selamanya. Terapkan Time-to-Live (TTL) dan mekanisme pembersihan data pribadi untuk mematuhi regulasi privasi (GDPR).

---page: Memory Retrieval Ranking Formula---
Formula skoring pengambilan memori (Generative Agents, Park et al., 2023):

$$\text{Score} = \alpha \cdot \text{Recency} + \beta \cdot \text{Importance} + \gamma \cdot \text{Relevance}$$

---page: Rangkuman Taksonomi Memori---
Kunci agen cerdas bukanlah context window tanpa batas, melainkan sistem memori berlapis yang tahu apa yang harus disimpan dan apa yang harus dilupakan.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
    },
    {
      id: 'sub-ai-105-2',
      chapter_id: 'chap-ai-105',
      title: 'Retrieval-Augmented Generation (RAG) & Vector Databases',
      description: 'Membangun pipeline RAG modern: chunking strategies, dense embeddings, hybrid search BM25, dan cross-encoder reranking.',
      order_index: 2,
      materials: [
        {
          id: 'mat-sub-ai-105-2-1',
          subchapter_id: 'sub-ai-105-2',
          title: 'Modern RAG Pipelines & Vector Embeddings',
          content: `# Modern RAG Pipelines & Vector Embeddings
RAG dasar (Naive RAG: Chunking $\to$ Embedding $\to$ Cosine Similarity) sering gagal di dunia nyata karena hilangnya konteks global dan ketidakcocokan terminologi pencarian.

---page: Strategi Chunking Tingkat Lanjut---
Chunking bukan sekadar memotong setiap 500 karakter!
- Fixed-size dengan Overlap
- Sentence-window Chunking
- Document Structure / Markdown Header Chunking
- Semantic Chunking berbasis jarak embedding kalimat.

---page: Model Embedding & Jarak Ruang Vektor---
Embedding mengubah teks menjadi vektor $d$-dimensi (misal 1536 dimensi). Jarak kemiripan dihitung dengan Cosine Similarity:

$$\cos(\theta) = \frac{\mathbf{u} \cdot \mathbf{v}}{\|\mathbf{u}\| \|\mathbf{v}\|}$$

---page: Pencarian Hybrid: Dense Vektor + Sparse BM25---
Vektor sangat baik untuk kemiripan makna konseptual, tetapi buruk untuk mencari nomor seri atau nama eksak. Gabungkan dengan BM25 menggunakan algoritma **Reciprocal Rank Fusion (RRF)**.

---page: Tahap Reranking dengan Cross-Encoder---
Bi-Encoder (embedding) cepat tetapi kurang presisi. Cross-Encoder memproses pasangan kueri dan dokumen secara bersamaan untuk menghasilkan skor relevansi yang jauh lebih akurat.

---page: Query Transformation & Hypothetical Document Embeddings (HyDE)---
Ubah kueri pengguna yang samar menjadi dokumen hipotetis sebelum pencarian, atau pecah kueri kompleks menjadi beberapa sub-kueri spesifik.

---page: Contextual Retrieval (Anthropic 2024)---
Sebelum membuat embedding untuk sebuah chunk, tambahkan beberapa kalimat penjelasan konteks global dokumen di awal chunk untuk mempertahankan keutuhan makna informasi.

---page: Vector Database Benchmarking---
Membandingkan performa, latensi HNSW index, dan skalabilitas antara Qdrant, Pinecone, Milvus, dan pgvector (PostgreSQL).

---page: Evaluasi Kualitas RAG dengan RAGAS---
Ukur 4 pilar kualitas RAG:
1. Faithfulness (Kesesuaian dengan sumber rujukan)
2. Answer Relevance (Kerelevanan jawaban terhadap pertanyaan)
3. Context Precision (Ketepatan konteks yang diambil)
4. Context Recall (Kelengkapan informasi konteks).

---page: Rangkuman RAG Tingkat Lanjut---
RAG modern adalah orkestrasi canggih dari chunking struktural, pencarian hybrid, reranking, dan verifikasi faktual.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
    },
    {
      id: 'sub-ai-105-3',
      chapter_id: 'chap-ai-105',
      title: 'Graph Memory & GraphRAG (Microsoft Architecture)',
      description: 'Membangun representasi pengetahuan berbasis relasi entitas graf untuk pemahaman lintas dokumen komprehensif.',
      order_index: 3,
      materials: [
        {
          id: 'mat-sub-ai-105-3-1',
          subchapter_id: 'sub-ai-105-3',
          title: 'GraphRAG: Knowledge Graphs for AI Reasoning',
          content: `# GraphRAG: Knowledge Graphs for AI Reasoning
Vektor RAG sangat payah saat ditanya pertanyaan berskala luas seperti: *"Apa tema utama dari seluruh laporan keuangan perusahaan tahun ini?"* karena tidak ada satu chunk pun yang memuat jawaban lengkap.

---page: Apa itu GraphRAG (Edge & Node Representation)?---
GraphRAG mengekstrak Entitas (Node), Relasi (Edge), dan Klaim Faktual (Claims) dari teks, lalu menyusunnya menjadi graf pengetahuan raksasa.

---page: Ekstraksi Komunitas dengan Algoritma Leiden---
Graf dibagi menjadi klaster-klaster komunitas hirarkis menggunakan algoritma deteksi komunitas Leiden, memungkinkan peringkasan informasi pada level makro dan mikro.

---page: Global Search vs Local Search pada GraphRAG---
- **Global Search:** Menggunakan ringkasan komunitas tingkat tinggi untuk menjawab pertanyaan tema holistik.
- **Local Search:** Menelusuri tetangga entitas langsung pada graf untuk menjawab fakta spesifik.

---page: Struktur Data Graph: Neo4j & In-Memory Graphology---
Menyimpan graf dalam basis data relasional grafik seperti Neo4j (menggunakan bahasa query Cypher) atau library in-memory untuk runtime yang cepat.

---page: Mereduksi Halusinasi Relasional---
Graf membatasi inferensi model hanya pada relasi yang benar-benar ada di antara node, mencegah pencampuran fakta antar entitas yang berbeda.

---page: Cost-Benefit Analysis GraphRAG---
GraphRAG membutuhkan biaya token ekstraksi yang tinggi di awal, tetapi menghasilkan kualitas penalaran yang jauh melampaui RAG tradisional untuk kasus korpus besar.

---page: Integrasi Graph Memory pada Siswa Sem---
Memodelkan peta konsep penguasaan materi siswa: relasi prasyarat antar topik belajar dan riwayat retensi ingatan.

---page: Tooling: Microsoft GraphRAG & LlamaIndex KnowledgeGraphIndex---
Implementasi praktis menggunakan framework Python dan adapter TypeScript untuk menghubungkan graf dengan antarmuka web.

---page: Rangkuman GraphRAG & Masa Depan Memori---
Penggabungan vektor dan graf adalah standar emas representasi pengetahuan masa depan untuk agen AI enterprise.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
      exercises: [
        {
          id: 'ex-sub-ai-105-3-1',
          subchapter_id: 'sub-ai-105-3',
          title: 'Latihan Ekstraksi Entitas-Relasi dan Pemodelan Graf',
          material_content: 'Ekstrak entitas dan relasi dari satu paragraf teks teknis menjadi format tuple (Subjek, Predikat, Objek).',
          question_ids: ['q-sub-ai-105-3-ex-1'],
          order_index: 1
        }
      ],
      quizzes: [
        {
          id: 'quiz-sub-ai-105-3-1',
          subchapter_id: 'sub-ai-105-3',
          title: 'Kuis Evaluasi: GraphRAG & Knowledge Graphs',
          question_ids: ['q-sub-ai-105-3-quiz-1'],
          passing_score: 70,
          order_index: 1
        }
      ]
    }
  ]
};
