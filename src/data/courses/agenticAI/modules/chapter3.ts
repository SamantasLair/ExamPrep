import type { CourseChapter } from '@/lib/types';

export const CHAPTER_3: CourseChapter = {
  id: 'chap-ai-103',
  category_id: 'cat-ai-core',
  title: 'Bab 3: Structured Outputs, JSON Schema Enforcement, & Tool Calling',
  description: 'Menguasai pemanggilan fungsi (Function Calling), validasi skema runtime (Zod), grammar-based decoding, dan error recovery.',
  order_index: 3,
  subchapters: [
    {
      id: 'sub-ai-103-1',
      chapter_id: 'chap-ai-103',
      title: 'Mekanika Tool Calling & Function Calling API',
      description: 'Bagaimana model menghasilkan pemanggilan fungsi terstruktur, parsing argumen JSON, dan eksekusi payload.',
      order_index: 1,
      materials: [
        {
          id: 'mat-sub-ai-103-1-1',
          subchapter_id: 'sub-ai-103-1',
          title: 'Mekanika Tool Calling & API Contracts',
          content: `# Mekanika Tool Calling & API Contracts
Model bahasa secara alami memprediksi teks berikutnya. Namun, untuk berinteraksi dengan API, basis data, atau lingkungan OS, model harus menghasilkan instruksi terstruktur yang dapat dipahami oleh runtime eksekusi.

---page: Spesifikasi OpenAPI & JSON Schema---
Penyedia LLM menerima definisi tool dalam format JSON Schema standar:

\`\`\`json
{
  "name": "search_database",
  "description": "Mencari data transaksi siswa berdasarkan ID",
  "parameters": {
    "type": "object",
    "properties": {
      "student_id": { "type": "string" },
      "limit": { "type": "integer", "default": 10 }
    },
    "required": ["student_id"]
  }
}
\`\`\`

---page: Grammar-Based Constrained Decoding---
Bagaimana menjamin model tidak pernah menghasilkan JSON yang rusak (\`SyntaxError\`)?

Teknik modern seperti **Outlines**, **Guidance**, dan native constrained decoding memodifikasi masker logit pada saat sampling: hanya token yang mematuhi tata bahasa formal (Context-Free Grammar / CFG) yang diperbolehkan dipilih.

---page: Siklus Eksekusi Tool Calling---
Langkah operasional tool calling:
1. Klien mengirim prompt + daftar alat (*tools*).
2. Model mengembalikan pesan khusus berisi \`tool_calls\` dengan ID dan argumen.
3. Runtime lokal mengeksekusi fungsi di lingkungan aman.
4. Klien mengembalikan pesan dengan role \`tool\` berisi output hasil eksekusi.
5. Model menghasilkan jawaban final berdasarkan hasil tool.

---page: Parallel Tool Calling---
Model mutakhir dapat memanggil beberapa tool sekaligus dalam satu turn interaksi:

\`\`\`json
[
  { "name": "get_weather", "args": { "city": "Jakarta" } },
  { "name": "get_weather", "args": { "city": "Surabaya" } }
]
\`\`\`

Runtime klien dapat mengeksekusi kedua panggilan secara paralel via \`Promise.all()\`.

---page: Validasi Runtime dengan Zod (TypeScript)---
Jangan pernah mempercayai JSON yang dihasilkan LLM begitu saja. Selalu validasi dengan skema runtime:

\`\`\`typescript
import { z } from 'zod';
const ToolSchema = z.object({
  student_id: z.string().min(3),
  limit: z.number().int().positive().max(100)
});
const parsed = ToolSchema.safeParse(rawJson);
\`\`\`

---page: Error Recovery & Self-Healing Schemas---
Jika parsing gagal, kirim kembali pesan error validasi ke model:

\`\`\`text
Error: Field 'email' tidak valid (bukan format email yang benar).
Tolong perbaiki JSON sesuai skema.
\`\`\`
Model akan memperbaiki kesalahan pada turn berikutnya.

---page: Security: Tool Sandboxing & Principle of Least Privilege---
Berikan izin tool sekecil mungkin. Jangan pernah memberikan tool \`execute_raw_sql\` atau \`run_shell_command\` tanpa pembatasan ketat (*whitelisting*) dan konfirmasi manusia (*Human confirmation*).

---page: Desain Deskripsi Tool yang Efektif---
Deskripsi tool adalah prompt untuk pemilihan alat. Tuliskan deskripsi yang eksplisit mengenai kapan alat HARUS digunakan dan kapan TIDAK BOLEH digunakan.

---page: Rangkuman Tool Calling Modern---
Tool calling mentransformasi model percakapan menjadi motor eksekusi sistem.
- Selalu gunakan JSON schema formal.
- Terapkan constrained decoding dan validasi Zod.
- Tangani kegagalan dengan loop self-healing.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
    },
    {
      id: 'sub-ai-103-2',
      chapter_id: 'chap-ai-103',
      title: 'Structured Output Enforcement & Mode Pydantic/Zod',
      description: 'Mengekstrak data kompleks ke dalam skema bertingkat dengan jaminan determinisme tipe data.',
      order_index: 2,
      materials: [
        {
          id: 'mat-sub-ai-103-2-1',
          subchapter_id: 'sub-ai-103-2',
          title: 'Structured Outputs & Pydantic Guarantees',
          content: `# Structured Outputs & Pydantic Guarantees
Di lingkungan aplikasi web (seperti ExamPreparer), antarmuka membutuhkan objek TypeScript yang terdefinisi ketat, bukan sekadar string teks yang harus ditebak strukturnya.

---page: Mode json_object vs json_schema---
Perbedaan mendasar:
- \`response_format: { type: "json_object" }\`: Menjamin sintaks JSON valid, tetapi field bisa saja meleset dari yang diharapkan.
- \`response_format: { type: "json_schema" }\`: Menjamin 100% kesesuaian dengan skema yang didefinisikan (termasuk tipe field dan properti wajib).

---page: Mendefinisikan Skema Bertingkat (Nested Schemas)---
Struktur data dunia nyata memiliki relasi hierarkis:

\`\`\`typescript
interface ExamGenerationSchema {
  examTitle: string;
  durationMinutes: number;
  questions: Array<{
    id: string;
    prompt: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
  }>;
}
\`\`\`

---page: Penanganan Nullable Fields & Enums---
Gunakan enum eksplisit untuk status atau kategori. Hindari string bebas jika pilihan terbatas pada opsi tertentu (misal: \`["EASY", "MEDIUM", "HARD"]\`).

---page: Pencegahan Halusinasi Nilai Default---
Jika model tidak menemukan informasi dalam teks sumber, pastikan skema mendukung nilai \`null\` eksplisit daripada membiarkan model mengarang data fiktif.

---page: Parsing Resilience: Regex Fallback Extractor---
Jika model menghasilkan teks pengantar sebelum blok JSON, gunakan parser defensif:

\`\`\`typescript
function extractJson(text: string) {
  const match = text.match(/\`\`\`(?:json)?\s*([\s\S]*?)\s*\`\`\`/) || [null, text];
  return JSON.parse(match[1].trim());
}
\`\`\`

---page: Streaming Structured Output Parsers---
Dengan menggunakan library seperti \`partial-json-parser\`, aplikasi dapat merender komponen antarmuka secara progresif saat JSON masih dalam proses streaming!

---page: Benchmark Akurasi Ekstraksi Entitas---
Bandingkan akurasi ekstraksi informasi dari dokumen PDF/faktur dengan variasi skema datar (*flat*) vs skema hierarkis.

---page: Studi Kasus: Parser Soal Ujian ExamPreparer---
Bagaimana ExamPreparer mem-parse format teks PILGAN/ESSAY menjadi objek soal Dexie menggunakan kombinasi aturan regex dan validasi skema terstruktur.

---page: Rangkuman Structured Output---
Structured Output mengubah LLM menjadi parser data universal yang andal dan aman untuk diintegrasikan dengan frontend React.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
    },
    {
      id: 'sub-ai-103-3',
      chapter_id: 'chap-ai-103',
      title: 'MCP (Model Context Protocol) & Ekosistem Terdesentralisasi',
      description: 'Standar protokol terbuka Anthropic untuk menghubungkan LLM dengan tools, resources, dan prompts eksternal.',
      order_index: 3,
      materials: [
        {
          id: 'mat-sub-ai-103-3-1',
          subchapter_id: 'sub-ai-103-3',
          title: 'Arsitektur Model Context Protocol (MCP)',
          content: `# Arsitektur Model Context Protocol (MCP)
Sebelum ada MCP, setiap pengembang membuat adapter integrasi sendiri untuk database, GitHub, Slack, dan Figma. Hal ini memicu duplikasi kode yang sangat masif.

---page: Tiga Primitif Utama MCP---
Protokol MCP mendefinisikan tiga kemampuan utama:
1. **Tools:** Fungsi yang dapat dieksekusi oleh model.
2. **Resources:** Data pasif seperti file, log, atau database record yang dapat dibaca oleh model.
3. **Prompts:** Templat prompt terstandarisasi yang diekspos oleh server.

---page: Arsitektur Client-Host-Server MCP---
Komponen MCP:
- **Host:** Aplikasi utama (misal: Claude Desktop, Antigravity IDE).
- **Client:** Modul perantara yang menjaga koneksi 1:1 dengan server.
- **Server:** Proses terisolasi yang menyediakan kapabilitas spesifik.

---page: Transport Layer: Stdio vs SSE---
MCP mendukung dua protokol transmisi utama:
- **Stdio Transport:** Komunikasi melalui standar input/output proses lokal (sangat cepat dan aman untuk tool lokal).
- **SSE Transport:** Komunikasi HTTP Server-Sent Events untuk server jarak jauh (*remote servers*).

---page: Eager vs Lazy Tool Loading---
Jika agen memiliki 100 tool, memasukkan semua skema tool ke dalam prompt akan menghabiskan kuota token!
MCP mendukung **Lazy Loading**: model hanya memuat deskripsi ringkas, dan skema penuh baru dimuat saat tool dipanggil.

---page: Membangun MCP Server Pertama dengan TypeScript---
Contoh kerangka MCP Server sederhana:

\`\`\`typescript
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
// Definisikan server dan daftarkan list_tools handler
\`\`\`

---page: Keamanan: Context Isolation & Sandboxing---
Server MCP berjalan dalam proses terpisah (*out-of-process*), melindungi host dari *arbitrary code execution* atau pembajakan memori.

---page: Integrasi MCP pada ExamPreparer---
Bagaimana sistem ExamPreparer memanfaatkan MCP server lokal (Figma bridge, kalkulator saintifik, dan simulator psikometrik IRT).

---page: Ekosistem Komunitas MCP Global---
Eksplorasi server MCP publik yang siap pakai: PostgreSQL MCP, Filesystem MCP, Git MCP, dan Browser-Use MCP.

---page: Rangkuman & Visi Masa Depan MCP---
MCP adalah 'USB-C' untuk model kecerdasan buatan, memungkinkan interoperabilitas mulus antar penyedia AI dan tool eksternal.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
      exercises: [
        {
          id: 'ex-sub-ai-103-3-1',
          subchapter_id: 'sub-ai-103-3',
          title: 'Latihan Pembuatan Skema MCP Server Kustom',
          material_content: 'Rancang definisi alat dan resource untuk MCP server manajemen database siswa.',
          question_ids: ['q-sub-ai-103-3-ex-1'],
          order_index: 1
        }
      ],
      quizzes: [
        {
          id: 'quiz-sub-ai-103-3-1',
          subchapter_id: 'sub-ai-103-3',
          title: 'Kuis Evaluasi: Protokol MCP & Desain Tools',
          question_ids: ['q-sub-ai-103-3-quiz-1'],
          passing_score: 70,
          order_index: 1
        }
      ]
    }
  ]
};
