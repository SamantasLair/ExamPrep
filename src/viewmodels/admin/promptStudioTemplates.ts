export type PromptPreset = 'questions' | 'stimulus' | 'course';

export interface PromptConfig {
  preset: PromptPreset;
  promptType: string;
  promptCount: string;
  promptLang: string;
  promptLevel: string;
  promptContext: string;
  promptOther: string;
  tipsRange: string;
  difficulty: string[];
  subjects: string[];
  ageRanges: string[];
}

export function buildQuestionsPrompt(config: PromptConfig): string {
  return `Kamu adalah "ExaPrep Master Question Author" untuk model AI (Gemini 2.5/Pro, NotebookLM, Claude 3.7). Hasilkan bank soal terstandarisasi dengan spesifikasi:

SPESIFIKASI SOAL:
- Tipe Soal: ${config.promptType} (PILGAN, MULTI, atau ESSAY)
- Jumlah Soal: ${config.promptCount} butir
- Tingkat Kesulitan: ${config.promptLevel} ${config.difficulty.length ? `(${config.difficulty.join(', ')})` : ''}
- Topik / Subjek: ${config.subjects.length ? config.subjects.join(', ') : 'Umum / Akademik'}
- Bahasa: ${config.promptLang}
${config.promptContext ? `- Konteks Materi: ${config.promptContext}` : ''}
${config.promptOther ? `- Catatan Khusus: ${config.promptOther}` : ''}

ATURAN STRUKTUR OUTPUT (MANDATORY MARKDOWN):
Seluruh output WAJIB berada dalam format ExaPrep Markdown berikut:

# Q1 (PILGAN)
[Teks pertanyaan yang jelas. Gunakan KaTeX $...$ untuk inline math dan $$...$$ untuk display math]

[[A]] Opsi A
[[B]] Opsi B
[[C]] Opsi C
[[D]] Opsi D
[[E]] Opsi E

ANSWER: [Huruf Opsi Benar, misal: C, atau untuk MULTI: A, C]
TIPS_THEORY:
[Konsep dasar, formula, atau dalil krusial yang mendasari soal]
TIPS_PRACTICE:
[Petunjuk taktis eliminasi pengecoh atau langkah pengerjaan awal]
DISCUSSION:
[Pembahasan komprehensif langkah demi langkah menuju jawaban benar]
LABELS: ${config.subjects.join(', ') || 'Akademik'}, ${config.promptLevel}

Bungkus seluruh hasil dalam satu blok markdown code.`;
}

export function buildStimulusPrompt(config: PromptConfig): string {
  return `Kamu adalah "ExaPrep Academic Stimulus & Reading Comprehension Author" (dioptimalkan untuk NotebookLM & Gemini). Rancang satu wacana berantai (Chained Reading Passage) akademis tingkat tinggi diikuti 3-5 butir soal analitis.

SPESIFIKASI WACANA:
- Tema Wacana: ${config.promptContext || 'Sains Terapan / Literasi Kritis Abad 21 / Filsafat Ilmu'}
- Target Audiens: ${config.promptLevel}
- Bahasa: ${config.promptLang}
${config.promptOther ? `- Petunjuk Khusus: ${config.promptOther}` : ''}

ATURAN STRUKTUR OUTPUT (STIMULUS PROTOCOL):
STIMULUS: wacana-${Date.now().toString().slice(-4)}
**[Judul Wacana yang Ilmiah dan Padat]**

[Paragraf 1: Pengantar fenomena, tesis dasar, atau latar belakang masalah.]

[Paragraf 2: Analisis data numerik, kontradiksi, atau eksperimen pendukung dengan peristilahan akademis yang presisi.]

[Paragraf 3: Sintesis, implikasi etis/kebijakan, dan pandangan prospektif penulis.]
END_STIMULUS

# Q1 (PILGAN)
Berdasarkan paragraf pertama, apakah gagasan utama wacana di atas?
[[A]] ...
[[B]] ...
[[C]] ...
[[D]] ...
[[E]] ...
ANSWER: A
TIPS_THEORY:
Gagasan utama paragraf dapat dilacak dari kalimat topik dan kata kunci yang berulang.
TIPS_PRACTICE:
Eliminasi opsi yang memuat detail terlalu spesifik atau berada di luar cakupan paragraf 1.
DISCUSSION:
...
LABELS: Analisis Wacana, Gagasan Utama, ${config.promptLevel}

# Q2 (PILGAN)
...
ANSWER: ...
DISCUSSION: ...
LABELS: ...`;
}

export function buildCourseBlueprintPrompt(config: PromptConfig): string {
  return `Kamu adalah "ExaPrep Curriculum Architect" untuk merancang Blueprint Silabus Kursus Pembelajaran Adaptif (dioptimalkan untuk 1-klik impor pada CourseBlueprintModal).

SPESIFIKASI KURSUS:
- Topik / Judul: ${config.promptContext || 'Mastery Course'}
- Target Jenjang: ${config.promptLevel}
- Bahasa: ${config.promptLang}
${config.promptOther ? `- Catatan Silabus: ${config.promptOther}` : ''}

FORMAT OUTPUT (HARUS 100% VALID JSON TANPA PROSE):
Hasilkan JSON murni dengan skema berikut:

{
  "title": "[Judul Kursus]",
  "slug": "[slug-ramah-url]",
  "description": "[Deskripsi komprehensif kursus]",
  "level": "${config.promptLevel}",
  "tags": ["${config.subjects.join('", "') || 'Kurikulum'}"],
  "estimated_hours": 12,
  "categories": [
    {
      "id": "cat-01",
      "title": "Kategori 1: Fondasi",
      "description": "Deskripsi kategori",
      "order_index": 1,
      "chapters": [
        {
          "id": "chap-101",
          "title": "Bab 1: Konsep Kunci",
          "description": "Deskripsi bab",
          "order_index": 1,
          "subchapters": [
            {
              "id": "sub-101-1",
              "title": "Sub-bab 1.1: Pengantar",
              "description": "Deskripsi sub-bab",
              "order_index": 1,
              "materials": [
                {
                  "id": "mat-101-1-1",
                  "title": "Materi Pengantar",
                  "content": "# Pengantar\\nTeori dasar...\\n\\n---page: Langkah Lanjut---\\n### Pembahasan...",
                  "estimated_read_minutes": 5,
                  "order_index": 1
                }
              ]
            }
          ]
        }
      ]
    }
  ]
}`;
}
