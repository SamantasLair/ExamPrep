# WORKSPACE AGENTS RULES & DOCTRINES (EXAMPREPARER)

Dokumen ini memuat aturan perilaku, batasan arsitektur, dan protokol pencegahan bug yang wajib dipatuhi oleh seluruh AI agent yang beroperasi di workspace ini.

---

## 1. CSS TRANSFORM CONTAINING BLOCK & FIXED OVERLAY GUARD
- **Batasan (Constraint):** Setiap elemen antarmuka yang dirancang sebagai modal layar penuh, animasi pembuka/selamat datang, toast, atau backdrop (menggunakan `position: fixed` / `inset-0`) WAJIB di-mount menggunakan React Portal (`createPortal(content, document.body)`) jika ada kemungkinan elemen induk memiliki properti CSS `transform`, `filter`, atau animasi perpindahan.
- **Spesifikasi Teknis:** Berdasarkan *W3C CSS Transforms Module Level 1*, properti `transform` pada elemen induk menciptakan *containing block* lokal baru yang membajak koordinat `position: fixed` dari viewport jendela browser.
- **Scroll Locking:** Saat overlay layar penuh aktif, komponen wajib menerapkan penguncian scroll sementara (`document.body.style.overflow = 'hidden'`) dan merestorasinya saat unmount.

---

## 2. REACT PORTAL MOUNT LIFECYCLE & ZERO-FREEZE PROTOCOL
- **Batasan (Constraint):** Agen DILARANG mengeksekusi animasi imperatif berbasis DOM Ref di dalam `useEffect` mount jika komponen menggunakan guarded mounting (`if (!mounted) return null;`) pada render pertama.
- **Pemisahan Siklus (Separation of Concerns):**
  1. Pisahkan state `setMounted(true)` ke dalam satu `useEffect` pemula tanpa dependensi.
  2. Tempatkan eksekusi animasi imperatif (Anime.js, GSAP, dsb.) ke dalam `useEffect` kedua dengan dependensi `[mounted]` agar seluruh DOM Ref dipastikan sudah melekat pada elemen nyata di dokumen.
- **Unconditional Failsafe Timer:** Setiap animasi transisi layar penuh yang memblokir navigasi pengguna WAJIB menyertakan timer pengaman (`setTimeout(..., maxDurationMs)`) untuk menjamin pemanggilan callback `onComplete()` dan pemulihan scroll layar secara mutlak dalam segala kondisi (misal: throttling browser, tab berganti).

---

## 3. SUBAGENT REGISTRY LOOKUP FAILURE AUTONOMOUS FALLBACK
- **Batasan (Constraint):** Jika pemanggilan subagent via `invoke_subagent` menghasilkan error runtime lingkungan eksekusi (seperti kegagalan plugin container atau `skill_search` missing), agen UTAMA WAJIB langsung mengambil alih tugas secara otonom (*Solo Routine*).
- **Protokol:** Agen DILARANG menghentikan pekerjaan atau meminta pengguna membetulkan registri internal. Agen utama harus langsung membaca file, menerapkan perubahan, dan menjalankan verifikasi empiris mandiri.

---

## 4. EXAM STUDIO COCKPIT ERGONOMICS & ANTI-STACK SPRAWL
- **Batasan (Constraint):** Antarmuka pengerjaan ujian dilarang menggunakan kontainer tunggal sempit (`max-w-3xl`) yang mengapung di tengah layar hampa (*barren wasteland*), dan dilarang menumpuk lebih dari satu bilah navigasi vertikal (*stack sprawl*).
- **Unified Studio Command Bar:** Judul ujian, indikator waktu (*Countdown Timer*), bar kemajuan, dan tombol aksi QoL wajib disatukan ke dalam satu bilah atas setinggi 56px (`h-14`).
- **Arsitektur Dua Kolom:** Pada layar desktop (`lg:`), antarmuka wajib menerapkan tata letak dua kolom: Kanvas Baca Soal (70%) dan panel *Cockpit Inspector* persisten (30%) yang memuat matriks nomor soal dan KPI status pengerjaan real-time.
- **Tactile Keycap Badges:** Pilihan ganda wajib menggunakan lencana tombol taktil (`[A]`, `[B]`, `[C]`, `[D]`, `[E]`) dengan efek visual dopamin instan saat dipilih (*primary border ring*, *subtle lift*, *check icon*), dilengkapi listener navigasi keyboard fisik (`A-E`, `1-5`, `F` untuk ragu, `Panah Kanan/Kiri` untuk navigasi).

---

## 5. VERTICAL SLICE ARCHITECTURE & ANTI-GOD-COMPONENT PROTOCOL (TOKEN HYGIENE)
- **Batasan (Constraint):** Agen DILARANG membangun atau mengembalikan pola monolitik (*God-Components* > 350 baris atau *God-Hooks* > 150 baris dengan puluhan `useState`). Seluruh fitur wajib menerapkan pola **Vertical Feature Slices & Composable Sub-Hooks**:
  - `src/components/exam/parts/`: Sub-elemen pengerjaan ujian atomik.
  - `src/components/exam/review/`: Sub-elemen review studio atomik.
  - `src/viewmodels/admin/`: Domain sub-hooks admin terisolasi.
  - `src/components/course/learn/`: Sub-elemen learning studio atomik.
  - `src/components/course/hooks/`: Composable hook kuis (`useQuizSession.ts`).
- **Line-Count Ceiling:** Setiap file sub-komponen presentasi baru wajib **< 200 baris**, dan setiap custom hook baru wajib **< 150 baris**.
- **Surgical Context Retrieval:** Saat memodifikasi fitur tertentu, agen WAJIB langsung membaca berkas subkomponen atomik terkait (`view_file` pada target slice), dan DILARANG membaca keseluruhan file orkestrator induk guna menghemat kuota *context window*.
- **Test AST Anchors Protection:** Dilarang menghapus atau mengubah jangkar AST uji statis pada `review/page.tsx` (`singleStimulusBlocks`, `exam-viewport-transition`, `[content-visibility:auto]`, `review-q-${q.id}`).

---

## 6. IN-SITU HUD OVERLAY & NON-DISRUPTIVE CONTEXT PROTOCOL
- **Batasan (Constraint):** Agen DILARANG membangun antarmuka bantuan, palet perintah, pencarian cepat, atau lembar coretan yang menggunakan modal penutup layar penuh (*blocking full-screen modal*) yang memutus pandangan siswa dari teks stimulus atau soal pengerjaan.
- **In-Situ Principle & Working Memory Preservation:** Komponen aksi kontekstual wajib menerapkan pola *In-Situ Non-Disruptive HUD* (mengapung, semi-transparan dengan `backdrop-blur`, atau ter-dock di sisi tepi seperti PiP Scratchpad dan Universal HUD `Ctrl+K`) sehingga stimulus bacaan dan nomor soal tetap berada dalam rentang persepsi periferal visual siswa (Ref: *arXiv:2604.14668* & *arXiv:2607.19941*).
- **Zero-Disruption Navigation:** Pembukaan HUD atau drawer aksi cepat tidak boleh mereset posisi scroll kanvas baca, dan wajib mendukung penutupan instan via tombol `Escape` dengan pemulihan fokus navigasi keyboard tanpa lag.

---

## 7. QUICK ACTION HUDS & COMMAND PALETTES (RULE Y)
- **Batasan (Constraint):** Agen DILARANG menampilkan quick action HUD atau command palette ketika state `ExamZenFocus` aktif, serta dilarang menggunakan *unescaped full-screen blocking modal* untuk fitur pencarian cepat saat pengerjaan tes.
- **In-Situ Requirements:** Palet perintah atau quick action HUD WAJIB mengapung di atas kanvas baca (`top-16`) dengan latar semi-transparan (`backdrop-blur-xs` atau `backdrop-blur-md`) agar konteks stimulus soal tetap terlihat. Penutupan instan wajib didukung via tombol `Escape`.

---

## 8. BACKGROUND THEMES & SURFACE TOKENS PROTOCOL (RULE Z)
- **Batasan (Constraint):** Agen DILARANG menggunakan hardcoded color tokens grayscale statis (seperti `bg-zinc-900`, `bg-zinc-100`, `bg-slate-800`, `text-indigo-600`, `border-gray-200`) pada komponen inti aplikasi.
- **Semantic Tokens Requirement:** Seluruh styling wajib merujuk pada W3C DTCG 2025.10 Semantic Tokens yang terikat pada CSS variables: `bg-background`, `bg-card`, `bg-muted`, `bg-accent`, `text-foreground`, `text-card-foreground`, `text-muted-foreground`, `text-primary`, dan `border-border`.

---

## 9. UNIFIED HEADER HEIGHT & LAYOUT CONTAINMENT (RULE H)
- **Batasan (Constraint):** Agen DILARANG menggunakan variasi tinggi header acak (`52px`, `64px`, atau padding vertikal `py-3` tanpa batas tinggi pasti) yang memicu pergeseran tata letak (*layout shift* / CLS) saat transisi antar halaman.
- **Standardized Dimension:** Seluruh bilah atas (Top Command Bar) pada Exam Runner, Review Studio, Course Learner, dan Admin Dashboard WAJIB diseragamkan setinggi tepat **56px (`h-14`)**.

---

## 10. STRICT REACT PORTAL & HYDRATION GUARDS (RULE P)
- **Batasan (Constraint):** Agen DILARANG me-render elemen fixed overlay (`position: fixed` / `inset-0`) langsung di dalam komponen anak tanpa React Portal, dan DILARANG melakukan mount tanpa *mounted hydration guard*.
- **Implementation Standard:** Seluruh modal, dialog, backdrop, dan floating action HUD wajib di-mount dengan `createPortal(content, document.body)` disertai state `mounted` terisolasi untuk menjamin kompatibilitas Next.js SSR. Inisialisasi animasi imperatif (Anime.js) wajib dipisahkan ke `useEffect` terpisah dengan dependensi `[mounted]`.

---

## 11. TACTILE KEYCAPS [A-E] SPECIFICATION (RULE K)
- **Batasan (Constraint):** Agen DILARANG merender pilihan ganda tanpa badge taktil atau menggunakan dimensi lencana yang tidak terstandarisasi.
- **Ergonomic Specifications:** Pilihan ganda wajib menyertakan lencana tombol taktil dengan spesifikasi baku: `w-8 h-8 rounded-xl font-mono text-xs font-bold` dan efek mikro-interaksi `animate-keycap-pop` saat dipilih/aktif, serta terhubung dengan listener navigasi keyboard fisik (`A-E`, `1-5`).

---

## 12. DEMO & TEST SANCTUARY PROTOCOL (IMMUTABLE GUARD)
- **Batasan Mutlak (Absolute Invariant):** Seluruh berkas di dalam direktori `demo/` dan `tests/` (serta alias `test/`) adalah aset percontohan dan pengujian baku yang berstatus **IMMUTABLE SANCTUARY**.
- **Larangan Modifikasi Mandiri:** AI agent di sesi ini maupun di sesi-sesi mendatang **SECARA MUTLAK DILARANG** mengedit, memodifikasi, memperlemah asersi pengujian, merombak struktur, atau menghapus berkas apapun di dalam folder `demo/` dan `tests/` (`test/`) kecuali pengguna secara eksplisit memberikan instruksi tertulis langsung dalam percakapan chat (misal: "ubah test X", "tambahkan demo Y", "perbaiki asersi test Z").
- **Seam & Implementation Refactoring Only:** Ketika terjadi kegagalan tes atau penambahan fitur baru, AI agent WAJIB membetulkan kode implementasi di `src/` hingga lulus uji. Mengubah atau menghapus pengujian agar lulus semata (*test weakening / Goodhart's curse*) adalah pelanggaran berat level merah.
- **Read-Only Baseline:** AI agent hanya diperbolehkan membaca (`view_file`, pencarian) pada `demo/` dan `tests/` sebagai acuan desain arsitektur dan tolok ukur verifikasi empiris.

---

## 13. MANDATORY AUTONOMOUS UI & DEAD-CODE AUDIT (`/uiAudit`)
- **Batasan (Constraint):** Setiap selesai memodifikasi, menambah, atau merefaktor fitur maupun komponen UI, agen WAJIB menjalankan prosedur `/uiAudit` (Self-Healing Loop) untuk mendeteksi dan membersihkan dead code serta ketidaksesuaian antarmuka.
- **Protokol Eksekusi:**
  1. Bersihkan kode mati (unused imports, unused functions/props, dead links `href="#"`, empty handlers `onClick={() => {}}`) menggunakan `npx knip`.
  2. Cegah anti-slop & pill redundansi: jangan buat pill yang mengulang konteks judul halaman, batasi maksimal 1 pill dinamis per kartu/baris, pertahankan rasio warna 60-30-10 netral.
  3. Verifikasi ketiadaan console error dan dead button sebelum menyelesaikan tugas.




