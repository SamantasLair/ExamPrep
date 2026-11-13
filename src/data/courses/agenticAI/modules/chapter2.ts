import type { CourseChapter } from '@/lib/types';

export const CHAPTER_2: CourseChapter = {
  id: 'chap-ai-102',
  category_id: 'cat-ai-core',
  title: 'Bab 2: Manajemen Konteks, Window Saturation, & Token Economics',
  description: 'Strategi pengelolaan KV cache, kompresi konteks, penanganan lost-in-the-middle, dan optimasi biaya inferensi LLM.',
  order_index: 2,
  subchapters: [
    {
      id: 'sub-ai-102-1',
      chapter_id: 'chap-ai-102',
      title: 'Dinamika Context Window & Fenomena Lost-in-the-Middle',
      description: 'Menganalisis kurva atensi U-shaped, degradasi recall informasi di tengah konteks, dan teknik penempatan dokumen.',
      order_index: 1,
      materials: [
        {
          id: 'mat-sub-ai-102-1-1',
          subchapter_id: 'sub-ai-102-1',
          title: 'Dinamika Context Window & Kurva Atensi U-Shaped',
          content: `# Dinamika Context Window & Kurva Atensi U-Shaped
Konteks panjang (128k hingga 1M+ token) sering disalahartikan sebagai memori sempurna. Faktanya, efektivitas pencarian jarum dalam tumpukan jerami (*Needle in a Haystack*) tidak selalu bernilai 100% pada semua posisi.

Dalam modul ini, siswa Sem akan mempelajari bagaimana mengukur dan mengoptimalkan atensi LLM pada dokumen berskala besar.

---page: Kurva Atensi U-Shaped (Liu et al., 2023)---
Penelitian empiris menunjukkan bahwa model transformer cenderung memperhatikan informasi yang berada di **awal** konteks (Primacy Bias) dan **akhir** konteks (Recency Bias), sementara informasi di tengah mengalami atenuasi atensi.

$$\text{Recall}(pos) \approx \alpha \cdot \exp(-\beta \cdot pos) + \gamma \cdot \exp(-\delta \cdot (L - pos))$$

> [!IMPORTANT] Rekomendasi Penempatan Instruksi
> Tempatkan instruksi kritis dan batasan invariant pada 10% awal atau 10% akhir prompt, jangan menguburnya di tengah data mentah.

---page: Needle in a Haystack (NIAH) Benchmark Test---
Pengujian NIAH menyisipkan satu kalimat fakta spesifik di kedalaman $d \in [0, 100\%]$ pada dokumen dengan panjang $L$ token. Metrik evaluasi mengukur persentase keberhasilan model menemukan fakta tersebut.

:::split[ratio=60:40]
:::left
#### Faktor yang Mempengaruhi NIAH
1. Tingkat kemiripan semantik antara 'jarum' dan konteks pengeliling.
2. Posisi layer atensi pada arsitektur model.
3. Implementasi RoPE scaling atau positional interpolation.
:::
:::right
:::simulation[title="Peta Panas Atensi NIAH", type=anime]
:::
:::

---page: KV Cache Memory Overhead Calculation---
Berapa VRAM yang dibutuhkan untuk menyimpan KV cache? Untuk model dengan $L$ layer, dimensi embedding $d$, $H$ attention heads, dan panjang konteks $T$ token:

$$\text{Mem}_{KV} = 2 \times L \times d \times T \times \text{precision (bytes)}$$

Untuk model 70B FP16 dengan $T=128\text{k}$, KV cache membutuhkan puluhan gigabyte VRAM, melebihi bobot model itu sendiri!

---page: PagedAttention & vLLM Architecture---
Teknologi PagedAttention (Kwon et al., 2023) memecah KV cache menjadi halaman-halaman virtual di memori GPU, mirip dengan virtual memory pada sistem operasi.

Hal ini mengeliminasi fragmentasi memori hingga 96% dan memungkinkan peningkatan batch size inferensi secara drastis.

---page: Prompt Caching (Prefix Caching)---
Penyedia LLM modern (Anthropic, OpenAI, DeepSeek) menyediakan fitur **Prompt Caching**.

Jika prefix prompt (seperti System Prompt, Tool Definition, dan Dokumen Rujukan) identik antar permintaan, model dapat langsung memuat KV cache dari cache tanpa menghitung ulang pre-fill.

> [!TIP] Diskon Biaya Hingga 90%
> Prompt Caching memangkas biaya token input hingga 75-90% dan memangkas Time-to-First-Token (TTFT) hingga 80%.

---page: Context Compression: AutoCompressor & LLMLingua---
Ketika konteks terlalu panjang untuk di-cache, kita dapat menggunakan teknik kompresi semantik seperti **LLMLingua**.

LLMLingua menggunakan model kecil (seperti Llama-7B) untuk menghitung *perplexity* dari setiap token, lalu memangkas token yang memiliki *low information density* tanpa merusak pemahaman model target.

---page: Sliding Window Attention & StreamingLLM---
Untuk agen yang berjalan berhari-hari tanpa henti, kita tidak bisa mempertahankan seluruh riwayat percakapan. **StreamingLLM** mempertahankan:
1. 4 token awal (*Attention Sinks*) untuk stabilitas numerik Softmax.
2. $W$ token terbaru (*Sliding Window*) untuk konteks percakapan terkini.

---page: Auditing Tool & Token Counter Integrasi---
Selalu gunakan library token counter resmi (seperti \`tiktoken\` atau tokenizers HuggingFace) di sisi server sebelum mengirim payload ke API.

\`\`\`typescript
import { encoding_for_model } from 'tiktoken';
const enc = encoding_for_model('gpt-4');
const count = enc.encode(userPrompt).length;
if (count > MAX_SAFE_TOKENS) {
  triggerContextSummarizer();
}
\`\`\`

---page: Rangkuman & Strategi Praktis Konteks---
Ringkasan aturan emas penataan konteks:
- Jangan mengubur instruksi vital di tengah-tengah dokumen raksasa.
- Manfaatkan Prefix Caching dengan menata instruksi statis di urutan teratas.
- Terapkan sliding window dengan attention sink untuk sesi interaktif panjang.

> [!NOTE] Kategori Selanjutnya
> Kita akan membahas Token Economics, estimasi biaya inferensi, dan pemilihan model berbasis latensi vs kapabilitas.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
    },
    {
      id: 'sub-ai-102-2',
      chapter_id: 'chap-ai-102',
      title: 'Token Economics & Model Routing Architecture',
      description: 'Menghitung Total Cost of Ownership (TCO), latency budgets, serta merancang sistem Model Cascading/Routing.',
      order_index: 2,
      materials: [
        {
          id: 'mat-sub-ai-102-2-1',
          subchapter_id: 'sub-ai-102-2',
          title: 'Token Economics & Model Cascading',
          content: `# Token Economics & Model Cascading
Token output umumnya dihargai 3 hingga 5 kali lipat lebih mahal daripada token input karena sifat komputasinya yang autoregresif (memory-bandwidth bound per generated token).

$$\text{Total Cost} = (N_{in} \times P_{in}) + (N_{out} \times P_{out})$$

Merancang sistem agenik yang hemat menuntut minimisasi token output yang tidak perlu.

---page: Hierarki Model (Model Tiering)---
Tidak semua sub-tugas membutuhkan model berbiaya mahal (Tier-1 seperti Claude 3.7 Sonnet atau GPT-4.5).

- **Tier-1 (Frontier/Architect):** Perencanaan arsitektur, penalaran abstrak, sintesis multi-domain.
- **Tier-2 (Worker/Flash):** Ekstraksi data, filtering teks, klasifikasi intent.
- **Tier-3 (Micro/Edge):** Pengecekan sintaks, token counting, routing awal.

---page: Model Router & Semantic Classifier---
Sistem router mengevaluasi kompleksitas input sebelum menentukan model target.

:::split[ratio=50:50]
:::left
#### Kueri Ringan (Route to Flash)
*"Berapa ibu kota Prancis?"*
*"Format JSON berikut menjadi snake_case"*
:::right
#### Kueri Berat (Route to Frontier)
*"Audit bug konkurensi pada kode Go berikut"*
*"Buktikan teorema matematika berikut"*
:::

> [!TIP] Penghematan Biaya 85%
> Routing yang efektif menurunkan biaya operasional sistem hingga 85% dengan akurasi akhir yang setara.

---page: Speculative Decoding & Draft Models---
Speculative Decoding menggunakan model kecil (*Draft Model*) untuk menghasilkan kandidat token dengan cepat, lalu model besar memverifikasi seluruh kandidat dalam satu kali forward-pass paralel.

Jika akurasi penerimaan (*acceptance rate*) tinggi, kecepatan generasi meningkat 2x hingga 3x tanpa kehilangan kualitas output model besar.

---page: Latency Budget & Time-to-First-Token (TTFT)---
Dalam antarmuka interaktif, *perceived latency* ditentukan oleh TTFT dan *Inter-Token Latency* (ITL).

Untuk mencapai respon yang terasa instan bagi pengguna:
- TTFT ideal: $\le 800\text{ ms}$
- Throughput output: $\ge 30\text{ tokens/detik}$

---page: Streaming Responses & Server-Sent Events (SSE)---
Jangan menunggu seluruh output selesai di-generate sebelum mengirim respons ke klien. Gunakan protokol SSE (Server-Sent Events) untuk streaming token secara real-time.

Hal ini meningkatkan kepuasan pengguna (*UX*) karena feedback langsung terlihat dalam pecahan detik pertama.

---page: Batching Inference & Asynchronous Queues---
Untuk pekerjaan analitik latar belakang (*offline jobs* seperti evaluasi bank soal atau audit kode otomatis), gunakan OpenAI/Anthropic **Batch API**.

Batch API memberikan diskon harga 50% dengan jendela penyelesaian 24 jam.

---page: Token Frugality: Anti-Verbosity Prompts---
Model frontier cenderung sangat ramah dan panjang lebar (*chatty*). Gunakan instruksi tegas untuk memangkas token basa-basi:

\`\`\`markdown
Aturan Format: Dilarang menyertakan salam pembuka, pengantar, atau penutup sopan.
Langsung berikan jawaban atau kode pada baris pertama.
\`\`\`

Instruksi ini menghemat 50-100 token output per request.

---page: Monitoring & Token Cost Telemetry---
Setiap pemanggilan model harus dicatat dalam sistem observability (seperti Langfuse atau OpenTelemetry) mencakup:
- Model ID & Latensi total (ms)
- Jumlah Prompt Tokens & Completion Tokens
- Estimasi biaya USD per transaksi

---page: Rangkuman Manajemen Biaya & Latensi---
Penguasaan token economics membedakan engineer prototipe dari engineer produksi.

- Gunakan tiering model (Frontier vs Flash).
- Terapkan prompt caching dan streaming SSE.
- Awasi metrik TTFT dan terapkan anti-verbosity constraints.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
    },
    {
      id: 'sub-ai-102-3',
      chapter_id: 'chap-ai-102',
      title: 'Kompresi Konteks & Ringkasan Berjenjang (Hierarchical Summarization)',
      description: 'Metodologi meringkas dokumen buku/repo besar dengan pola Map-Reduce dan Recursive Tree Summarization.',
      order_index: 3,
      materials: [
        {
          id: 'mat-sub-ai-102-3-1',
          subchapter_id: 'sub-ai-102-3',
          title: 'Hierarchical Summarization & Map-Reduce Context',
          content: `# Hierarchical Summarization & Map-Reduce Context
Bagaimana cara memasukkan seluruh kode repositori atau buku teks 500 halaman ke dalam model tanpa meledakkan context window atau mengalami atenuasi atensi?

Jawabannya adalah **Hierarchical Summarization** (Ringkasan Berjenjang).

---page: Pola Map-Reduce untuk Dokumen Masif---
Dokumen besar dipecah menjadi $K$ chunk berukuran proporsional (misal 2.000 token per chunk).

1. **Map Phase:** Setiap chunk diproses secara paralel oleh sub-agen (menggunakan model Flash) untuk mengekstrak poin kunci.
2. **Reduce Phase:** Hasil ringkasan dari semua chunk digabungkan dan disintesis oleh model utama menjadi ringkasan akhir.

---page: Refine Pattern: Akumulasi Konteks Bertahap---
Berbeda dari Map-Reduce, pola **Refine** memproses chunk secara sekuensial:

$$\text{Summary}_k = f(\text{Summary}_{k-1}, \text{Chunk}_k)$$

Kelebihan: Koherensi narasi lebih terjaga.
Kekurangan: Proses berjalan linear (tidak dapat diparalelkan).

---page: Hierarchical Tree Summarization (Tree-Index)---
Membangun pohon representasi dari bawah ke atas (*Bottom-Up*):
- Level 0: Teks mentah per sub-bab.
- Level 1: Ringkasan per bab.
- Level 2: Ringkasan per tema/bagian.
- Root: Intisari eksekutif seluruh karya.

---page: Information Density & Salience Scoring---
Saat meringkas, model harus mengevaluasi *salience* (keutamaan informasi). Informasi faktual, angka metrik, dan keputusan arsitektur dipertahankan, sementara contoh pengulangan dibuang.

---page: Entity Extraction & Knowledge Graph Seeding---
Meringkas teks bukan hanya menghasilkan paragraf baru, melainkan mengekstrak entitas dan relasi:

\`\`\`json
[
  {"subject": "Transformer", "predicate": "uses", "object": "Self-Attention"},
  {"subject": "Self-Attention", "predicate": "complexity", "object": "O(N^2)"}
]
\`\`\`

---page: Handling Code Repositories: AST-Based Folding---
Untuk codebase perangkat lunak, jangan meringkas kode seperti teks naratif biasa. Gunakan parsing Abstract Syntax Tree (AST) untuk mempertahankan:
- Definisi Interface, Type, dan Class
- Tanda tangan fungsi (*Function Signatures*)
- Menghilangkan implementasi internal body (\`{ ... }\`).

---page: Verification Loop: Anti-Loss Auditor---
Setelah ringkasan dibuat, sub-agen auditor memverifikasi ringkasan terhadap teks asli untuk memastikan tidak ada invariant atau angka penting yang terdistorsi atau hilang.

---page: Tooling: LlamaIndex & LangChain Hierarchical Chains---
Struktur data \`DocumentSummaryIndex\` pada LlamaIndex memungkinkan agen melakukan query awal pada ringkasan dokumen, lalu melakukan drill-down ke chunk mentah hanya jika diperlukan.

---page: Rangkuman & Pedoman Ringkasan Berjenjang---
Ringkasan adalah mekanisme transmisi informasi antar skala waktu dan konteks.
- Gunakan Map-Reduce untuk kecepatan paralel.
- Gunakan AST folding untuk kode repositori.
- Simpan ringkasan terstruktur dalam database relasional atau file markdown persistens.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
      exercises: [
        {
          id: 'ex-sub-ai-102-3-1',
          subchapter_id: 'sub-ai-102-3',
          title: 'Latihan Perancangan Pipeline Map-Reduce Summarizer',
          material_content: 'Rancang alur kerja kompresi untuk memproses dokumen PDF 300 halaman menjadi laporan 3 halaman.',
          question_ids: ['q-sub-ai-102-3-ex-1'],
          order_index: 1
        }
      ],
      quizzes: [
        {
          id: 'quiz-sub-ai-102-3-1',
          subchapter_id: 'sub-ai-102-3',
          title: 'Kuis Evaluasi: Kompresi Konteks & Map-Reduce',
          question_ids: ['q-sub-ai-102-3-quiz-1'],
          passing_score: 70,
          order_index: 1
        }
      ]
    }
  ]
};
