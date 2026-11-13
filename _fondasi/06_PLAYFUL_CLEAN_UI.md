# 🎨 Desain Sistem: Playful Clean UI & Interaksi Kognitif

*Konteks: Bagian dari [[00_FONDASI_INDEX]]*

Berlawanan dengan arsitektur UI konvensional pada aplikasi akademik yang kaku atau membosankan, ExamPreparer dibangun dengan pedoman ketat yang dituangkan ke dalam doktrin antarmuka `PLAYFUL_CLEAN_UI_DOCTRINE`.

## 1. Landasan Cognitive Load Theory (Teori Beban Kognitif)

Mengerjakan ujian—terutama di hadapan layar komputer selama lebih dari 60 menit—menyedot *Working Memory Capacity* siswa, menghasilkan kelelahan kognitif (*Cognitive Fatigue*). 

Jika antarmuka memiliki *Visual Noise* yang tinggi (banyak warna yang tumpang tindih secara tidak beraturan, tata letak acak, atau penanda tombol yang ambigu), siswa harus melakukan proses ganda:
1. Menavigasi tata letak layar.
2. Menyelesaikan soal matematika.

Oleh karena itu, sistem ini menuntut tata letak (*Layout*) dan ruang putih (*White Space*) yang luas dan bersih, membebaskan ruang memori otak siswa murni untuk memproses permasalahan di *Viewport* utama.

## 2. Paradigma Playful Clean UI (Aestetik Modern)

Tidak hanya bersih, UI harus "Hidup". Di dalam `PLAYFUL_CLEAN_UI_DOCTRINE`, kita mengintegrasikan elemen *Playful* melalui umpan balik animasi responsif dan taktil:

- **Warna Penuh Makna (Semantic Colors):** Pemilihan gradien warna halus (seperti Biru Elegan, Merah Hukuman/Neo-Brutal, dan Hijau Validasi) yang sangat tajam tanpa menyakiti retina mata. (Berbeda dengan desain Neobrutalism yang seringkali kasar dan memiliki bayangan solid/keras).
- **Glassmorphism & Micro-Interactions:** Menggunakan *blur* (efek kaca) dan gerak mikro (Animasi framer-motion saat modal/dialog muncul, transisi bayangan ketika kursor melayang di atas *Badge* nilai). Hal ini merangsang rilis dopamin halus yang membuat pengerjaan ujian terasa seperti permainan edukatif (*Gamification* ringan).

## 3. Diagram Hierarki Perhatian Mata

\`\`\`mermaid
graph TD
    subgraph Viewport Siswa
        Header[Header Kontras & Minimalis: Waktu Sisa Ujian]
        AreaSoal[Bidang Putih Luas: Merender Markdown & Soal]
        Navigasi[Panel Kiri/Bawah: Blok Navigasi Dinamis & State Jawaban]
    end

    Header -->|Atensi Rendah / Sesekali| AreaSoal
    AreaSoal -->|Atensi Tinggi / Memori Kerja Aktif| AreaSoal
    AreaSoal -->|Interaksi Taktil Tuntas| Navigasi
    Navigasi -.-> AreaSoal
\`\`\`

## 4. Spatialized Hierarchy & In-Situ HUD (Riset ArXiv 2025–2026)

Integrasi temuan riset mutakhir dalam disiplin Human-Computer Interaction (HCI) memperkaya ergonomi sistem:

- **Spatialized Document Layouts & Gestalt Proximity (arXiv:2606.28081):**
  Pengelompokan spasial 2D berbasis kedekatan Gestalt dan rasio kanvas asimetris (Kanvas Baca 70% dengan *measure* Bringhurst 65–75 karakter per baris, dan Panel Cockpit Inspector 30%) secara empiris menurunkan kelelahan navigasi visual (*saccadic eye strain*) hingga lebih dari 20% dibanding kontainer monolitik sempit di tengah layar hampa (*barren wasteland*).
- **In-Situ Interface Transformation (arXiv:2604.14668 & arXiv:2607.19941):**
  Menghilangkan modal dialog penutup penuh yang memotong aliran kerja (*blocking modals*). Fitur aksi cepat seperti Command Palette (`Ctrl+K` / `K`), bantuan pintasan keyboard (`?`), dan lembar coretan PiP (`ExamScratchpadModal`) dihadirkan secara *in-situ* mengapung dengan `backdrop-blur` semi-transparan, menjaga jejak memori kerja (*working memory preservation*) siswa saat melakukan kalkulasi atau pencarian navigasi.
- **Preference-Guided Multi-Objective UI Adaptation (arXiv:2509.18960):**
  Menyeimbangkan kepadatan informasi dengan kecepatan navigasi melalui *unified top command bar* setinggi 56px (`h-14`), mengeliminasi penumpukan bar vertikal (*anti-stack sprawl*).

## 5. Adaptive Pacing Cadence & Tactile Keycaps (Neuro-Ergonomics)

Mekanisme interaksi taktil dan psikologi waktu bertekanan tinggi diformalkan ke dalam dua pilar:

- **Formulasi Matematis Irama Pengerjaan ($R_{\text{pace}}$):**
  Untuk mencegah lonjakan kecemasan amigdala (*test anxiety*) akibat detak detik digital:
  $$\text{IdealSecPerQ} = \frac{T_{\text{total}}}{N_{\text{total}}}, \quad \text{RemainingSecPerQ} = \frac{T_{\text{left}}}{N_{\text{unanswered}}}, \quad R_{\text{pace}} = \frac{\text{RemainingSecPerQ}}{\text{IdealSecPerQ}}$$
  - $R_{\text{pace}} \ge 1.15$: **Irama Santai** (surplus waktu terdistribusi tenang).
  - $0.80 \le R_{\text{pace}} < 1.15$: **Irama Pas** (keseimbangan ritme pengerjaan).
  - $R_{\text{pace}} < 0.80$: **Irama Kritis** (peringatan lembut tanpa sirene pemicu panik).
  - Dilengkapi fitur *Anti-Anxiety Timer Toggle* (`[T]`) untuk menyembunyikan detik digital saat dibutuhkan.
- **Tactile Keycap Affordance & Dopamine Selection (arXiv:2605.15124):**
  Lencana keycap taktil bersudut lembut (`[A]`, `[B]`, `[C]`, `[D]`, `[E]`) dengan kurva elastis pop 150ms (`scale(0.92)` ke `scale(1.05)` lalu netral) serta listener navigasi keyboard fisik (`A-E`, `1-5`, `F` ragu) memberikan konfirmasi aksi motorik deterministik (*zero sensory ambiguity*).

---

Desain visual dalam sistem ini bukanlah sekadar seni estetika, melainkan instrumen *Human-Computer Interaction (HCI)* yang telah disetrika menggunakan pertimbangan saintifik ketat agar ujian tidak menjadi beban mental yang berlebih.

