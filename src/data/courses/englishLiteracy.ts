import type { CourseCategory } from '@/lib/types';

export const SAMPLE_ENG_CATEGORIES: CourseCategory[] = [
  {
    id: 'cat-eng-01',
    course_id: 'course-eng-01',
    title: 'Analisis Wacana & Retorika Teks Akademik',
    description: 'Strategi membaca kritis tingkat tinggi untuk mengidentifikasi gagasan utama, organisasi teks, nada penulis, dan penalaran kontekstual.',
    order_index: 1,
    chapters: [
      {
        id: 'chap-eng-101',
        category_id: 'cat-eng-01',
        title: 'Chapter 1: Discursive Structure & Main Idea Synthesis',
        description: 'Teknik dekonstruksi argumen ilmiah, sintesis ide pokok, dan identifikasi kalimat topik pada wacana sains terapan.',
        order_index: 1,
        subchapters: [
          {
            id: 'sub-eng-101-1',
            chapter_id: 'chap-eng-101',
            title: 'Reading 1: Marine Tidal Energy & Oceanic Engineering',
            description: 'Analisis komprehensif wacana sains terapan mengenai energi pasang surut air laut dan dampak ekologinya.',
            order_index: 1,
            materials: [
              {
                id: 'mat-eng-101-1-1',
                subchapter_id: 'sub-eng-101-1',
                title: 'Discourse Analysis: Ocean Tidal Energy',
                content: `# Discourse Analysis: Ocean Tidal Energy
Ocean tidal energy represents one of the most reliable and geographically predictable sources of renewable power in modern marine engineering. Unlike atmospheric solar and wind systems—whose energy yields fluctuate drastically depending on shifting meteorological conditions—ocean tides are dictated by the predictable celestial gravitational dynamics between the Earth, Moon, and Sun.

> [!NOTE] Celestial Determinism
> The fundamental advantage of tidal generation lies in astronomical predictability: power utilities can forecast kilowatt-hour outputs months or years in advance with high mathematical precision.

---page: Fluid Dynamics & Technological Frontiers---
### Mechanical Thrust & Density Multiplication
Hydrokinetic marine turbines leverage the tremendous physical density of liquid water compared to air. At standard atmospheric temperature and pressure:
$$\\rho_{\\text{water}} \\approx 1025 \\text{ kg/m}^3 \\quad \\text{vs.} \\quad \\rho_{\\text{air}} \\approx 1.225 \\text{ kg/m}^3$$
Because seawater is approximately 830 times denser than terrestrial air, the kinetic energy flux passing through a submerged rotor disc is substantially larger:
$$P = \\frac{1}{2} C_p \\rho A v^3$$
Consequently, an underwater turbine with a rotor diameter of just 15 meters can generate equivalent mechanical power to a terrestrial wind turbine with a 60-meter rotor.

> [!TIP] Engineering Bottlenecks
> The primary obstacles confronting marine power commercialization include seawater biofouling, cavitation erosion on hydrodynamic foils, and severe hyper-saline corrosion.

---page: Synthesis & Reading Strategies---
### Critical Analysis Matrix
When analyzing advanced academic passages in UTBK SNBT, apply the following two-phase reading framework:

1. **Top-Down Syntactic Skimming:**
   Locate discourse signposts (*Furthermore*, *In contrast*, *Nevertheless*, *Consequently*) to track the author's logical trajectory without getting bogged down by hyper-specific technical jargon.

2. **Semantic Verification:**
   Cross-examine the author's tone: notice whether the author remains **objective and pragmatic** by balancing remarkable physical efficiencies with real-world ecological and capital expenditure constraints.`,
                order_index: 1,
                estimated_read_minutes: 8
              }
            ],
            exercises: [
              {
                id: 'ex-eng-101-1-1',
                subchapter_id: 'sub-eng-101-1',
                title: 'Latihan Analisis Wacana Energi Kelautan',
                material_content: 'Gunakan teknik scanning untuk mengidentifikasi keuntungan mekanis densitas air laut dan konsep prediktabilitas astronomis.',
                question_ids: ['q-bank-031', 'q-bank-032', 'q-bank-033'],
                order_index: 1
              }
            ],
            quizzes: [
              {
                id: 'quiz-eng-101-1-1',
                subchapter_id: 'sub-eng-101-1',
                title: 'Kuis Evaluasi Kritis & Sikap Penulis',
                question_ids: ['q-bank-034', 'q-bank-035', 'q-bank-eng-multi-1'],
                passing_score: 70,
                order_index: 1
              }
            ]
          },
          {
            id: 'sub-eng-101-2',
            chapter_id: 'chap-eng-101',
            title: 'Reading 2: Syntactic Inversion & Contextual Lexicon',
            description: 'Penguasaan struktur kalimat lanjutan (conditional inversion, subject-verb agreement) dan inferensi kosa kata akademis.',
            order_index: 2,
            materials: [
              {
                id: 'mat-eng-101-2-1',
                subchapter_id: 'sub-eng-101-2',
                title: 'Advanced Syntactic Structures in Academic Prose',
                content: `# Advanced Syntactic Structures
Academic prose frequently utilizes inverted syntactic constructions to emphasize hypothetical conditions and elevate rhetorical formality.

### Inverted Third Conditionals
In standard English, unreal past conditions follow the schema:
$$\\text{If} + S + \\text{had} + V_3, \\quad S + \\text{would have} + V_3$$
In formal academic discourse, the subordinating conjunction *if* is omitted, triggering subject-auxiliary inversion:
$$\\text{Had} + S + V_3, \\quad S + \\text{would have} + V_3$$
*Example:* Had the warning been transmitted earlier, the fleet would have remained docked in the harbor.

---page: Subject-Verb Agreement & Modifiers---
### Collective Nouns & Dangling Modifiers
1. **Collective Noun Entities:** When a collective group acts as a unified singular agent (*The team of aerospace engineers*), the predicate verb must agree in singular number (*has completed*).
2. **Dangling Participial Modifiers:** An introductory participial phrase must logically modify the immediate grammatical subject of the main clause.`,
                order_index: 1,
                estimated_read_minutes: 6
              }
            ],
            exercises: [
              {
                id: 'ex-eng-101-2-1',
                subchapter_id: 'sub-eng-101-2',
                title: 'Latihan Struktur Kalimat & Gramatika Tingkat Lanjut',
                material_content: 'Perhatikan inversi had + subject + past participle dan identifikasi modifikator menggantung.',
                question_ids: ['q-bank-036', 'q-bank-037', 'q-bank-038'],
                order_index: 1
              }
            ],
            quizzes: [
              {
                id: 'quiz-eng-101-2-1',
                subchapter_id: 'sub-eng-101-2',
                title: 'Kuis Presisi Tata Bahasa & Idiom Akademik',
                question_ids: ['q-bank-039', 'q-bank-040'],
                passing_score: 70,
                order_index: 1
              }
            ]
          }
        ]
      }
    ]
  }
];
