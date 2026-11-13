export type SubjectDomain = 'ALJABAR' | 'KALKULUS' | 'GEOMETRI' | 'BAHASA_INGGRIS' | 'PENALARAN_UMUM';

interface RawFallbackQuestion {
  prompt: string;
  options: { key: string; text: string }[];
  correctAnswer: string;
  discussion: string;
  theoryTip?: string;
  practiceTip?: string;
}

export const DOMAIN_QUESTION_BANK: Record<SubjectDomain, RawFallbackQuestion[]> = {
  ALJABAR: [
    {
      prompt: 'Diberikan sistem persamaan linear dua variabel:\n$$\\begin{aligned} 2x + 3y &= 12 \\\\ x - y &= 1 \\end{aligned}$$\nNilai dari $x + 2y$ adalah...',
      options: [
        { key: 'A', text: '5' },
        { key: 'B', text: '7' },
        { key: 'C', text: '8' },
        { key: 'D', text: '9' },
        { key: 'E', text: '11' }
      ],
      correctAnswer: 'B',
      discussion: 'Dari persamaan kedua, $x = y + 1$. Substitusikan ke persamaan pertama: $2(y + 1) + 3y = 12 \\Rightarrow 5y + 2 = 12 \\Rightarrow 5y = 10 \\Rightarrow y = 2$. Maka $x = 3$. Nilai $x + 2y = 3 + 2(2) = 7$.',
      theoryTip: 'Metode substitusi atau eliminasi efektif menyelesaikan SPLDV terikat.',
      practiceTip: 'Cari variabel dengan koefisien 1 untuk disubstitusikan terlebih dahulu.'
    },
    {
      prompt: 'Akar-akar persamaan kuadrat $x^2 - 5x + 6 = 0$ adalah $\\alpha$ dan $\\beta$. Persamaan kuadrat baru yang akar-akarnya $(\\alpha + 2)$ dan $(\\beta + 2)$ adalah...',
      options: [
        { key: 'A', text: '$x^2 - 9x + 20 = 0$' },
        { key: 'B', text: '$x^2 + 9x + 20 = 0$' },
        { key: 'C', text: '$x^2 - 9x + 14 = 0$' },
        { key: 'D', text: '$x^2 - 5x + 10 = 0$' },
        { key: 'E', text: '$x^2 + 5x + 6 = 0$' }
      ],
      correctAnswer: 'A',
      discussion: 'Akar dari $x^2 - 5x + 6 = 0$ adalah $x = 2$ dan $x = 3$. Akar-akar baru: $2 + 2 = 4$ dan $3 + 2 = 5$. Persamaan kuadrat baru: $(x - 4)(x - 5) = x^2 - 9x + 20 = 0$.',
      theoryTip: 'Gunakan teorema Vieta atau translasi $x \\to x - 2$.',
      practiceTip: 'Substitusi $y = x + 2 \\iff x = y - 2$ langsung ke persamaan awal.'
    },
    {
      prompt: 'Faktorisasi penuh dari polinomial $P(x) = x^3 - 4x^2 - 7x + 10$ adalah...',
      options: [
        { key: 'A', text: '$(x + 1)(x - 2)(x + 5)$' },
        { key: 'B', text: '$(x - 1)(x + 2)(x - 5)$' },
        { key: 'C', text: '$(x - 1)(x - 2)(x + 5)$' },
        { key: 'D', text: '$(x + 1)(x + 2)(x - 5)$' },
        { key: 'E', text: '$(x - 2)(x + 1)(x - 5)$' }
      ],
      correctAnswer: 'B',
      discussion: 'Perhatikan jumlah koefisien: $1 - 4 - 7 + 10 = 0$, sehingga $x = 1$ adalah akar. Dengan pembagian sintetis Horner: $x^3 - 4x^2 - 7x + 10 = (x - 1)(x^2 - 3x - 10) = (x - 1)(x + 2)(x - 5)$.',
      theoryTip: 'Jika jumlah semua koefisien suku polinomial sama dengan 0, maka $(x - 1)$ adalah faktor.',
      practiceTip: 'Uji nilai pembagi konstanta ekor $\\pm 1, \\pm 2, \\pm 5, \\pm 10$.'
    },
    {
      prompt: 'Himpunan penyelesaian dari pertidaksamaan rasional $\\frac{x - 3}{x + 2} \\le 0$ adalah...',
      options: [
        { key: 'A', text: '$-2 \\le x \\le 3$' },
        { key: 'B', text: '$-2 < x < 3$' },
        { key: 'C', text: '$-2 < x \\le 3$' },
        { key: 'D', text: '$x < -2$ atau $x \\ge 3$' },
        { key: 'E', text: '$x \\le -2$ atau $x > 3$' }
      ],
      correctAnswer: 'C',
      discussion: 'Pembuat nol pembilang $x = 3$ (termasuk solusi karena $\\le 0$). Pembuat nol penyebut $x = -2$ (syarat penyebut $\\neq 0$, sehingga terbuka). Garis bilangan menghasilkan tanda negatif pada interval $-2 < x \\le 3$.',
      theoryTip: 'Penyebut pecahan aljabar tidak boleh nol, sehingga tanda interval pada pembuat nol penyebut selalu terbuka (< atau >).',
      practiceTip: 'Gunakan titik uji $x = 0$ untuk memverifikasi tanda daerah.'
    }
  ],
  KALKULUS: [
    {
      prompt: 'Turunan pertama dari $f(x) = (3x^2 - 2x + 1)^4$ adalah $f\'(x) = ...$',
      options: [
        { key: 'A', text: '$4(6x - 2)(3x^2 - 2x + 1)^3$' },
        { key: 'B', text: '$4(3x^2 - 2x + 1)^3$' },
        { key: 'C', text: '$(6x - 2)(3x^2 - 2x + 1)^3$' },
        { key: 'D', text: '$8(3x - 1)(3x^2 - 2x + 1)^4$' },
        { key: 'E', text: '$12x(3x^2 - 2x + 1)^3$' }
      ],
      correctAnswer: 'A',
      discussion: 'Berdasarkan aturan rantai (*chain rule*): $\\frac{d}{dx}[u(x)^n] = n \\cdot u(x)^{n-1} \\cdot u\'(x)$. Di sini $u(x) = 3x^2 - 2x + 1$ dan $u\'(x) = 6x - 2$, sehingga $f\'(x) = 4(6x - 2)(3x^2 - 2x + 1)^3$.',
      theoryTip: 'Turunan fungsi komposisi: $(f \\circ g)\'(x) = f\'(g(x)) \\cdot g\'(x)$.',
      practiceTip: 'Identifikasi fungsi luar dan fungsi dalam terlebih dahulu.'
    },
    {
      prompt: 'Hasil dari $\\int 2x \\sqrt{x^2 + 5}\\, dx$ adalah...',
      options: [
        { key: 'A', text: '$\\frac{1}{3}(x^2 + 5)^{3/2} + C$' },
        { key: 'B', text: '$\\frac{2}{3}(x^2 + 5)^{3/2} + C$' },
        { key: 'C', text: '$\\frac{3}{2}(x^2 + 5)^{3/2} + C$' },
        { key: 'D', text: '$(x^2 + 5)^{3/2} + C$' },
        { key: 'E', text: '$\\frac{4}{3}(x^2 + 5)^{1/2} + C$' }
      ],
      correctAnswer: 'B',
      discussion: 'Gunakan substitusi $u = x^2 + 5$, sehingga $du = 2x\\, dx$. Integral menjadi $\\int u^{1/2}\\, du = \\frac{u^{3/2}}{3/2} + C = \\frac{2}{3}(x^2 + 5)^{3/2} + C$.',
      theoryTip: 'Metode substitusi digunakan ketika integran memuat fungsi dan kelipatan konstanta dari turunannya.',
      practiceTip: 'Cari pasangan $g(x)$ dan $g\'(x)\\,dx$ di dalam integral.'
    },
    {
      prompt: 'Nilai dari $\\lim_{x \\to 0} \\frac{\\sin(6x)}{2x \\cos(3x)}$ adalah...',
      options: [
        { key: 'A', text: '1' },
        { key: 'B', text: '2' },
        { key: 'C', text: '3' },
        { key: 'D', text: '6' },
        { key: 'E', text: '0' }
      ],
      correctAnswer: 'C',
      discussion: 'Gunakan limit dasar trigonometri $\\lim_{x \\to 0} \\frac{\\sin(ax)}{bx} = \\frac{a}{b}$. Karena $\\lim_{x \\to 0} \\cos(3x) = \\cos(0) = 1$, maka limit bernilai $\\frac{6}{2 \\cdot 1} = 3$.',
      theoryTip: 'Limit trigonometri standar $\\lim_{x \\to 0} \\frac{\\sin ax}{ax} = 1$.',
      practiceTip: 'Pisahkan faktor yang tidak menghasilkan bentuk tak tentu ($0/0$).'
    },
    {
      prompt: 'Nilai dari $\\lim_{x \\to 4} \\frac{x^2 - 16}{\\sqrt{x} - 2}$ adalah...',
      options: [
        { key: 'A', text: '16' },
        { key: 'B', text: '24' },
        { key: 'C', text: '32' },
        { key: 'D', text: '8' },
        { key: 'E', text: '4' }
      ],
      correctAnswer: 'C',
      discussion: 'Faktorkan pembilang: $x^2 - 16 = (x - 4)(x + 4) = (\\sqrt{x} - 2)(\\sqrt{x} + 2)(x + 4)$. Bagi dengan penyebut $(\\sqrt{x} - 2)$, diperoleh $(\\sqrt{x} + 2)(x + 4)$. Untuk $x \\to 4$: $(2 + 2)(4 + 4) = 4 \\times 8 = 32$.',
      theoryTip: 'Bentuk tak tentu $0/0$ pada fungsi irasional dapat diselesaikan dengan rasionalisasi atau faktorisasi selisih kuadrat bertingkat.',
      practiceTip: 'Ingat identitas $a - b = (\\sqrt{a} - \\sqrt{b})(\\sqrt{a} + \\sqrt{b})$.'
    }
  ],
  GEOMETRI: [
    {
      prompt: 'Diberikan vektor $\\vec{u} = \\langle 2, -1, 3 \\rangle$ dan $\\vec{v} = \\langle 1, 4, k \\rangle$. Jika kedua vektor saling tegak lurus (ortogonal), maka nilai $k$ adalah...',
      options: [
        { key: 'A', text: '$\\frac{2}{3}$' },
        { key: 'B', text: '$-\\frac{2}{3}$' },
        { key: 'C', text: '$\\frac{3}{2}$' },
        { key: 'D', text: '-2' },
        { key: 'E', text: '2' }
      ],
      correctAnswer: 'A',
      discussion: 'Dua vektor tegak lurus jika hasil kali titiknya nol: $\\vec{u} \\cdot \\vec{v} = 0 \\iff (2)(1) + (-1)(4) + (3)(k) = 0 \\iff 2 - 4 + 3k = 0 \\iff 3k = 2 \\iff k = \\frac{2}{3}$.',
      theoryTip: 'Kondisi ortogonalitas pada ruang Euclid $\\mathbb{R}^n$ adalah $\\vec{u} \\cdot \\vec{v} = 0$.',
      practiceTip: 'Kalikan komponen yang bersesuaian lalu jumlahkan.'
    },
    {
      prompt: 'Diketahui kubus $ABCD.EFGH$ dengan panjang rusuk $6\\text{ cm}$. Jarak titik $E$ ke bidang $BDG$ adalah...',
      options: [
        { key: 'A', text: '$2\\sqrt{3}\\text{ cm}$' },
        { key: 'B', text: '$3\\sqrt{3}\\text{ cm}$' },
        { key: 'C', text: '$4\\sqrt{3}\\text{ cm}$' },
        { key: 'D', text: '$2\\sqrt{6}\\text{ cm}$' },
        { key: 'E', text: '$3\\sqrt{2}\\text{ cm}$' }
      ],
      correctAnswer: 'C',
      discussion: 'Diagonal ruang $EC = 6\\sqrt{3}\\text{ cm}$. Bidang $BDG$ dan $AFH$ membagi diagonal ruang $EC$ menjadi tiga bagian sama panjang. Jarak titik $E$ ke bidang $BDG$ adalah $\\frac{2}{3}$ dari panjang diagonal ruang $EC$: $\\frac{2}{3} \\times 6\\sqrt{3} = 4\\sqrt{3}\\text{ cm}$.',
      theoryTip: 'Diagonal ruang kubus terbagi menjadi tiga segmen sama panjang oleh bidang $AFH$ dan bidang $BDG$.',
      practiceTip: 'Gunakan perbandingan diagonal ruang kubus untuk menghemat waktu perhitungan luas segitiga pembantu.'
    },
    {
      prompt: 'Titik $P(3, -2)$ dicerminkan terhadap garis $y = x$, kemudian dilanjutkan dengan rotasi $90^\\circ$ berlawanan arah jarum jam terhadap pusat $(0,0)$. Koordinat bayangan akhir titik $P$ adalah...',
      options: [
        { key: 'A', text: '$(3, 2)$' },
        { key: 'B', text: '$(2, 3)$' },
        { key: 'C', text: '$(-3, -2)$' },
        { key: 'D', text: '$(-2, -3)$' },
        { key: 'E', text: '$(3, -2)$' }
      ],
      correctAnswer: 'C',
      discussion: 'Refleksi terhadap garis $y = x$: $(x, y) \\to (y, x)$, sehingga $P(3, -2) \\to P\'(-2, 3)$. Rotasi $90^\\circ$ berlawanan arah jarum jam: $(x\', y\') \\to (-y\', x\')$, sehingga $(-2, 3) \\to (-3, -2)$.',
      theoryTip: 'Matriks komposisi transformasi dapat dikalikan dari kanan ke kiri.',
      practiceTip: 'Uji satu per satu pemetaan koordinat langkah demi langkah.'
    },
    {
      prompt: 'Panjang proyeksi skalar ortogonal vektor $\\vec{a} = \\langle 3, -2, 4 \\rangle$ pada arah vektor $\\vec{b} = \\langle 2, 1, 2 \\rangle$ adalah...',
      options: [
        { key: 'A', text: '2' },
        { key: 'B', text: '3' },
        { key: 'C', text: '$\\frac{10}{3}$' },
        { key: 'D', text: '4' },
        { key: 'E', text: '5' }
      ],
      correctAnswer: 'D',
      discussion: 'Proyeksi skalar ortogonal vektor $\\vec{a}$ pada $\\vec{b}$ dirumuskan dengan $|c| = \\frac{\\vec{a} \\cdot \\vec{b}}{\\|\\vec{b}\\|}$. Menghitung dot product: $3(2) + (-2)(1) + 4(2) = 6 - 2 + 8 = 12$. Panjang vektor $\\vec{b}$ adalah $\\sqrt{2^2 + 1^2 + 2^2} = 3$. Hasil akhir: $12 / 3 = 4$.',
      theoryTip: 'Proyeksi skalar menghasilkan nilai bilangan (skalar), berbeda dari proyeksi vektor yang menghasilkan vektor.',
      practiceTip: 'Pembagi pada proyeksi skalar selalu panjang vektor tujuan/tumpuan.'
    }
  ],
  BAHASA_INGGRIS: [
    {
      prompt: 'Read the sentence below:\n"The researcher\'s hypothesis was initially met with skepticism, yet subsequent empirical data corroborated her revolutionary findings."\n\nThe word **"corroborated"** in the sentence is closest in meaning to...',
      options: [
        { key: 'A', text: 'contradicted' },
        { key: 'B', text: 'confirmed' },
        { key: 'C', text: 'questioned' },
        { key: 'D', text: 'overshadowed' },
        { key: 'E', text: 'dismissed' }
      ],
      correctAnswer: 'B',
      discussion: 'The word "corroborate" means to confirm or give support to a statement, theory, or finding with evidence. The conjunction "yet" indicates a contrast between initial skepticism and subsequent empirical validation.',
      theoryTip: 'Context clues such as contrast words (yet, however, although) help determine unknown vocabulary meanings.',
      practiceTip: 'Substitute each option into the sentence to see which preserves logical coherence.'
    },
    {
      prompt: 'Which of the following sentences exhibits the correct use of a conditional sentence type 3?',
      options: [
        { key: 'A', text: 'If she studies harder, she would pass the national certification test.' },
        { key: 'B', text: 'If we had left earlier, we would not have missed the connecting flight.' },
        { key: 'C', text: 'If they arrived on time, the lecture will begin promptly as scheduled.' },
        { key: 'D', text: 'Had he known the truth, he will definitely inform the committee.' },
        { key: 'E', text: 'If I were you, I would have accept the overseas fellowship offer.' }
      ],
      correctAnswer: 'B',
      discussion: 'Third conditional express past unreal situations: "If + past perfect (had + V3), would have + past participle (V3)". Sentence B strictly adheres to this grammatical formula.',
      theoryTip: 'Third conditional pattern: If + S + had + V3, S + would + have + V3.',
      practiceTip: 'Check auxiliary verb harmony between the if-clause and the main result clause.'
    },
    {
      prompt: 'Passage:\n"Artificial intelligence models are increasingly adopted in clinical diagnostics. While their predictive accuracy frequently rivals seasoned pathologists, physicians emphasize that automated tools should augment, rather than supplant, human clinical judgment."\n\nWhat is the author\'s main purpose in this passage?',
      options: [
        { key: 'A', text: 'To argue that human doctors should be replaced by advanced diagnostic AI models.' },
        { key: 'B', text: 'To prove that artificial intelligence is incapable of analyzing medical imagery.' },
        { key: 'C', text: 'To highlight AI\'s complementary role alongside medical professionals rather than a total replacement.' },
        { key: 'D', text: 'To criticise healthcare facilities for delaying AI clinical implementation.' },
        { key: 'E', text: 'To discuss the financial costs of adopting algorithms in healthcare.' }
      ],
      correctAnswer: 'C',
      discussion: 'The phrase "augment, rather than supplant, human clinical judgment" explicitly stresses that AI serves as a complementary support tool rather than a full replacement for physicians.',
      theoryTip: 'The main idea is often found in sentences containing contrast markers or qualifying conclusions.',
      practiceTip: 'Beware of extreme answer choices using words like "completely", "never", or "totally replace".'
    },
    {
      prompt: 'Identify the sentence that contains NO grammatical error regarding subject-verb agreement:',
      options: [
        { key: 'A', text: 'Neither the principal nor the teachers was present during the symposium.' },
        { key: 'B', text: 'A series of innovative workshops were organized by the student council.' },
        { key: 'C', text: 'The collection of rare manuscripts was donated to the national library.' },
        { key: 'D', text: 'Every student and instructor have received the updated academic schedule.' },
        { key: 'E', text: 'The committee have decided to postpone the final examination date.' }
      ],
      correctAnswer: 'C',
      discussion: 'In sentence C, the singular subject "The collection" correctly agrees with the singular verb "was donated". Prepositional phrases such as "of rare manuscripts" do not change the number of the head noun.',
      theoryTip: 'Ignore intervening prepositional phrases when matching a subject with its verb.',
      practiceTip: 'Identify the true head noun before determining singular or plural verb conjugation.'
    }
  ],
  PENALARAN_UMUM: [
    {
      prompt: 'Semua ilmuwan data menguasai logika pemrograman. Sebagian analis bisnis adalah ilmuwan data.\n\nKesimpulan yang paling tepat dan logis adalah...',
      options: [
        { key: 'A', text: 'Semua analis bisnis menguasai logika pemrograman.' },
        { key: 'B', text: 'Sebagian analis bisnis menguasai logika pemrograman.' },
        { key: 'C', text: 'Semua yang menguasai logika pemrograman adalah analis bisnis.' },
        { key: 'D', text: 'Tidak ada analis bisnis yang menguasai logika pemrograman.' },
        { key: 'E', text: 'Sebagian ilmuwan data bukan analis bisnis dan tidak menguasai logika pemrograman.' }
      ],
      correctAnswer: 'B',
      discussion: 'Premis 1: Ilmuwan data $\\subset$ Logika pemrograman. Premis 2: Sebagian Analis bisnis = Ilmuwan data. Maka irisan antara Analis bisnis dan Ilmuwan data pasti berada di dalam himpunan yang menguasai logika pemrograman.',
      theoryTip: 'Silogisme kategorik: Premis Universal + Premis Partikular menghasilkan kesimpulan Partikular.',
      practiceTip: 'Visualisasikan dengan diagram Venn lingkaran himpunan.'
    },
    {
      prompt: 'Perhatikan deret angka berikut:\n$$3,\\quad 5,\\quad 9,\\quad 17,\\quad 33,\\quad \\dots$$\nAngka berikutnya pada deret tersebut adalah...',
      options: [
        { key: 'A', text: '49' },
        { key: 'B', text: '55' },
        { key: 'C', text: '63' },
        { key: 'D', text: '65' },
        { key: 'E', text: '67' }
      ],
      correctAnswer: 'D',
      discussion: 'Perhatikan selisih antar suku: $5 - 3 = 2$, $9 - 5 = 4$, $17 - 9 = 8$, $33 - 17 = 16$. Selisih berikutnya berlipat dua: $16 \\times 2 = 32$. Maka suku berikutnya adalah $33 + 32 = 65$. Pola lainnya adalah $U_n = 2 U_{n-1} - 1$.',
      theoryTip: 'Analisis beda tingkat pertama atau rasio kelipatan pola deret bertingkat.',
      practiceTip: 'Hitung selisih antar dua suku berurutan untuk melihat keteraturan.'
    },
    {
      prompt: 'Jika hari ini hujan lebat, maka debit sungai meningkat. Jika debit sungai meningkat, maka pintu air utama dibuka.\nFakta di lapangan menunjukkan pintu air utama TIDAK dibuka.\nKesimpulan yang sah adalah...',
      options: [
        { key: 'A', text: 'Hari ini hujan lebat tetapi pintu air rusak.' },
        { key: 'B', text: 'Debit sungai meningkat tetapi pintu air tidak dibuka.' },
        { key: 'C', text: 'Hari ini tidak hujan lebat.' },
        { key: 'D', text: 'Pintu air dibuka besok pagi.' },
        { key: 'E', text: 'Debit sungai tetap tinggi meskipun tidak hujan.' }
      ],
      correctAnswer: 'C',
      discussion: 'Silogisme hipotesis: $p \\to q$ dan $q \\to r \\implies p \\to r$. Diketahui $\\sim r$ (pintu air tidak dibuka). Menggunakan kaidah modus tollens: $(p \\to r) \\land \\sim r \\implies \\sim p$ (Hari ini tidak hujan lebat).',
      theoryTip: 'Modus Tollens: $[(p \\to q) \\land \\sim q] \\implies \\sim p$.',
      practiceTip: 'Ubah kalimat ke dalam simbol logika proposisi untuk menghindari jebakan interpretasi bahasa.'
    },
    {
      prompt: 'Sebuah proyek konstruksi dapat diselesaikan oleh 12 pekerja dalam waktu 30 hari. Jika setelah 10 hari bekerja proyek terhenti selama 5 hari karena cuaca buruk, berapa tambahan pekerja yang diperlukan agar proyek tetap selesai tepat waktu sesuai rencana?',
      options: [
        { key: 'A', text: '3 pekerja' },
        { key: 'B', text: '4 pekerja' },
        { key: 'C', text: '6 pekerja' },
        { key: 'D', text: '8 pekerja' },
        { key: 'E', text: '10 pekerja' }
      ],
      correctAnswer: 'B',
      discussion: 'Total beban pekerjaan awal: $12 \\times 30 = 360$ orang-hari. Pekerjaan yang telah selesai 10 hari: $12 \\times 10 = 120$ orang-hari. Sisa pekerjaan: $360 - 120 = 240$ orang-hari. Sisa waktu kerja: $30 - 10 - 5 = 15$ hari. Pekerja yang dibutuhkan: $\\frac{240}{15} = 16$ pekerja. Tambahan pekerja yang diperlukan: $16 - 12 = 4$ pekerja.',
      theoryTip: 'Konsep beban kerja konstan (Man-Days = Jumlah Pekerja $\\times$ Durasi Hari Kerja).',
      practiceTip: 'Hitung sisa beban kerja lalu bagi dengan sisa hari kerja efektif.'
    }
  ]
};
