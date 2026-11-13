import type { CourseChapter } from '@/lib/types';

export const CHAPTER_7: CourseChapter = {
  id: 'chap-ai-107',
  category_id: 'cat-ai-core',
  title: 'Bab 7: Kolaborasi Multi-Agent & Sistem Orkestrasi Kompleks',
  description: 'Arsitektur tim agen: topologi hierarkis, peer-to-peer swarms, konsensus debat adversial, dan protokol komunikasi inter-agent.',
  order_index: 7,
  subchapters: [
    {
      id: 'sub-ai-107-1',
      chapter_id: 'chap-ai-107',
      title: 'Topologi Multi-Agent: Hierarchical vs Swarm vs P2P',
      description: 'Menganalisis pola organisasi tim agen: Commander-Worker, Router-Worker, Peer Consensus, dan Pipeline Sequential.',
      order_index: 1,
      materials: [
        {
          id: 'mat-sub-ai-107-1-1',
          subchapter_id: 'sub-ai-107-1',
          title: 'Topologi Multi-Agent & Pola Komunikasi',
          content: `# Topologi Multi-Agent & Pola Komunikasi
Ketika kompleksitas tugas meningkat (misal: membangun aplikasi web lengkap dari nol), satu context window agen tunggal akan cepat mengalami kejenuhan dan kehilangan fokus arsitektur.

---page: Topologi Hierarkis: Commander & Specialized Workers---
Pola hierarki militer:
- **Commander / Master Agent:** Memecah tujuan besar menjadi subtugas, mengalokasikan pekerjaan, dan mengevaluasi hasil akhir.
- **Specialized Workers:** Agen terfokus yang hanya memiliki tool spesifik (misal: Git Worker, Database Worker, UI Worker).

---page: Topologi Swarm (Desentralisasi & Kolaborasi)---
Banyak agen homogen bekerja secara mandiri pada antrean tugas bersama (*task queue*), cocok untuk web scraping massal, evaluasi data, atau pengujian penetrasi keamanan.

---page: Topologi Pipeline Sekuensial (Assembly Line)---
Output agen pertama menjadi input agen kedua:
Researcher $\to$ Writer $\to$ Fact-Checker $\to$ Formatter. Pola ini sangat stabil dan mudah diaudit.

---page: Protokol Pesan Inter-Agent (Agent-to-Agent RPC)---
Bagaimana agen saling berbicara? Gunakan format pesan terstruktur dengan identifikasi jelas:

\`\`\`json
{
  "from": "agent_architect",
  "to": "agent_backend_coder",
  "message_type": "CONTRACT_SPECIFICATION",
  "payload": { "endpoint": "/api/v1/students" }
}
\`\`\`

---page: Silent Worker Protocol (Quota Preservation)---
Sub-agen dilarang mengirim obrolan basa-basi kembali ke agen utama. Sub-agen hanya boleh mengembalikan data hasil esensial (*pure output payload*) guna menghemat kuota context window agen induk.

---page: Penanganan Deadlock & Message Storms---
Jika dua agen saling menunggu jawaban satu sama lain, atau saling membantah tanpa henti, sistem akan membeku. Gunakan TTL percakapan dan peran arbiter penentu.

---page: Model Tiering dalam Swarm: Quota Optimization---
Gunakan model mahal (Pro/Frontier) hanya untuk Commander/Arbiter, dan gunakan model hemat (Flash/Flash-Lite) untuk seluruh Worker bawahan.

---page: Studi Kasus: Blitz-Swarm Multi-Agent Protocol---
Bagaimana protokol Blitz-Swarm mengorganisir puluhan sub-agen untuk menyelesaikan audit codebase raksasa dalam hitungan menit.

---page: Rangkuman Topologi Multi-Agent---
Desain topologi yang tepat mencegah pemborosan token dan memaksimalkan kekuatan spesialisasi tim agen.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
    },
    {
      id: 'sub-ai-107-2',
      chapter_id: 'chap-ai-107',
      title: 'Adversarial Debate & Synod Consensus Engine (/council)',
      description: 'Mencapai keputusan optimal melalui perdebatan antagonistik multi-agen, scoring Borda, dan falsifikasi simetris.',
      order_index: 2,
      materials: [
        {
          id: 'mat-sub-ai-107-2-1',
          subchapter_id: 'sub-ai-107-2',
          title: 'Adversarial Debate & Synod Consensus',
          content: `# Adversarial Debate & Synod Consensus
Model AI memiliki kecenderungan bawaan untuk menyetujui pendapat pengguna atau agen lain, bahkan ketika pendapat tersebut keliru atau mengandung bug.

---page: Prinsip Adversarial Synod Debate---
Setiap anggota dewan (*council*) diberikan persona dan sudut pandang yang saling berlawanan secara ekstrem (misal: Performance Zealot vs Simplicity Purist vs Security Hardener).

---page: Fase 1: Thesis, Antithesis, Synthesis---
Mengadopsi dialektika Hegel:
- Agen A mengajukan proposal arsitektur.
- Agen B secara agresif mencari celah keamanan dan kegagalan skalabilitas.
- Agen C merumuskan sintesis yang mempertahankan keunggulan A namun menutup kelemahan yang ditemukan B.

---page: Epistemic-Borda Falsification Scoring (EBFS)---
Setiap usulan dinilai bukan dengan voting suara terbanyak sederhana, melainkan dengan pembobotan skor bukti empiris dan ketahanan terhadap pengujian falsifikasi.

---page: Micro-Semantic RFC-2119 Deconstruction---
Menganalisis proposal hingga ke tingkatan kata kunci standar: \`MUST\`, \`MUST NOT\`, \`REQUIRED\`, \`SHALL\`, \`SHOULD\`, dan \`MAY\`.

---page: Evidence-Carrying Termination (ECT)---
Perdebatan dewan tidak boleh dihentikan hanya karena batas waktu, melainkan saat tercapai konvergensi matematis di mana tidak ada lagi bukti empiris baru yang mampu meruntuhkan konsensus.

---page: Mereduksi Bias Konfirmasi Dewan---
Terapkan teknik *Zero-Bias Context Sanitization*: hilangkan nama atau identitas pembuat usulan asli saat proses review berlangsung.

---page: Implementasi /council pada ExamPreparer---
Bagaimana ExamPreparer menggunakan sistem 20-agen dewan untuk merancang kurikulum dan mereview bank soal secara objektif.

---page: Biaya vs Kualitas: Kapan Harus Menggunakan Council?---
Pola dewan debat memiliki biaya komputasi tinggi. Gunakan hanya untuk keputusan arsitektur strategis tingkat tinggi, bukan untuk tugas perbaikan typo sepele.

---page: Rangkuman Adversarial Debate Engine---
Kebenaran teknis terbaik lahir dari gesekan argumen yang keras, teliti, dan berbasis fakta empiris.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
    },
    {
      id: 'sub-ai-107-3',
      chapter_id: 'chap-ai-107',
      title: 'Framework Multi-Agent: CrewAI, AutoGen, LangGraph, & Hermes',
      description: 'Perbandingan komprehensif arsitektur framework industri, evaluasi kelebihan, dan implementasi kustom.',
      order_index: 3,
      materials: [
        {
          id: 'mat-sub-ai-107-3-1',
          subchapter_id: 'sub-ai-107-3',
          title: 'Eksplorasi Framework Multi-Agent Modern',
          content: `# Eksplorasi Framework Multi-Agent Modern
Pasar framework agen berkembang pesat: dari sistem berbasis obrolan (AutoGen), sistem berbasis peran (CrewAI), sistem berbasis graf deterministik (LangGraph), hingga sistem virtual office (Hermes).

---page: CrewAI: Role-Based & Process Management---
Kelebihan CrewAI terletak pada pemodelan berbasis peran yang mudah dipahami: \`Agent\`, \`Task\`, dan \`Crew\`, dengan dukungan proses sekuensial dan hierarkis.

---page: Microsoft AutoGen: Conversational Multi-Agent---
Fokus pada dialog multi-pihak: agen dapat saling bertukar pesan dalam satu ruang obrolan (*GroupChat*) dengan pemilih giliran bicara (*speaker selection*).

---page: LangGraph: Cyclic Graph & Deterministic Flow---
Pilihan utama untuk aplikasi enterprise yang membutuhkan kontrol deterministik mutlak: state dikelola secara eksplisit dengan dukungan percabangan bersyarat dan human-in-the-loop bawaan.

---page: Hermes Agent Crew & 3D Virtual Workspace---
Integrasi unik agen otonom dengan representasi ruang virtual 3D dan multi-routing backend untuk kolaborasi tim tingkat lanjut.

---page: Framework vs Solusi Native TypeScript/Python---
Kapan sebaiknya menggunakan framework dan kapan sebaiknya membangun orkestrasi sendiri dari nol menggunakan fungsi standar (*Vanilla implementation*)?

---page: Debugging & Telemetry pada Framework Multi-Agent---
Melacak alur pesan lintas agen menggunakan LangSmith, Phoenix Arize, atau OpenTelemetry trace.

---page: Benchmarking Kinerja & Token Latency---
Mengukur overhead memori dan latency penundaan yang ditimbulkan oleh abstraksi masing-masing framework.

---page: Arsitektur Produksi Skala Besar---
Menjalankan tim agen di atas container Docker, Kubernetes, dan antrean pesan Redis/RabbitMQ untuk pemrosesan asinkron.

---page: Rangkuman Pemilihan Framework---
Pilihlah framework yang paling sesuai dengan kebutuhan kontrol: graf deterministik untuk kepatuhan ketat, sistem percakapan untuk eksplorasi kreatif.`,
          order_index: 1,
          estimated_read_minutes: 10
        }
      ],
      exercises: [
        {
          id: 'ex-sub-ai-107-3-1',
          subchapter_id: 'sub-ai-107-3',
          title: 'Latihan Matriks Pemilihan Framework Multi-Agent',
          material_content: 'Buat tabel perbandingan antara LangGraph dan CrewAI untuk kasus sistem verifikasi klaim asuransi.',
          question_ids: ['q-sub-ai-107-3-ex-1'],
          order_index: 1
        }
      ],
      quizzes: [
        {
          id: 'quiz-sub-ai-107-3-1',
          subchapter_id: 'sub-ai-107-3',
          title: 'Kuis Evaluasi: Framework Multi-Agent Modern',
          question_ids: ['q-sub-ai-107-3-quiz-1'],
          passing_score: 70,
          order_index: 1
        }
      ]
    }
  ]
};
