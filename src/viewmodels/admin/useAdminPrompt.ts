import { useState, useMemo } from 'react';
import type { LabelTaxonomy } from '@/components/exam/LabelSelector';

export function useAdminPrompt() {
  const [promptType, setPromptType] = useState('Pilihan Ganda (PILGAN)');
  const [promptCount, setPromptCount] = useState('10');
  const [promptLang, setPromptLang] = useState('Indonesia');
  const [promptLevel, setPromptLevel] = useState('SMA');
  const [promptContext, setPromptContext] = useState('');
  const [promptOther, setPromptOther] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [promptLabels, setPromptLabels] = useState<LabelTaxonomy>({ difficulty: [], ageRange: [], subject: [] });
  const [tipsRange, setTipsRange] = useState('0-1');
  const [isCustomTips, setIsCustomTips] = useState(false);

  const generatedPrompt = useMemo(() => {
    const systemRules = `Kamu adalah "ExaPrep Question Generator" — pembuat soal ujian profesional untuk platform ExaPrep. Sistem ExaPrep memiliki kemampuan rendering berikut yang WAJIB kamu gunakan:

═══════════════════════════════════════════
KEMAMPUAN RENDERING SISTEM EXAPREP
═══════════════════════════════════════════

1. MATEMATIKA (KaTeX)
   - Inline: $...$  → contoh: $f(x) = 2x^2 + 3x$
   - Blok: $$...$$ → contoh: $$\\int_0^1 x^2 \\, dx = \\frac{1}{3}$$

2. GRAFIK DATA (Recharts)
   - Format: [CHART:TIPE] { JSON data } [/CHART]
   - Tipe: BAR, LINE, PIE
   - Contoh: [CHART:BAR] {"labels":["Jan","Feb","Mar"],"data":[10,25,15]} [/CHART]

3. DIAGRAM INTERAKTIF (JSXGraph) ← SUPER MODE
   - Format: [DIAGRAM] { JSON konfigurasi } [/DIAGRAM]
   - Gunakan \`type: "geometry"\` untuk kebutuhan apapun (Aljabar, Geometri, Kalkulus).
   - Elemen: \`point\`, \`line\`, \`circle\`, \`polygon\`, \`angle\`, \`text\`, \`functionGraph\` (grafik f(x)), \`integral\` (arsiran area).
   - Aturan Penting:
     * Berikan properti \`name\` pada elemen agar bisa direferensikan oleh elemen lain (misal: \`integral\` butuh \`curve1\`).
     * Gunakan \`axis: true\` dan \`grid: true\` untuk grafik fungsi/koordinat.
     * \`boundingBox\`: \`[xMin, yMax, xMax, yMin]\` krusial agar diagram tidak terpotong.
   - Contoh Kalkulus (Luas Daerah):
     [DIAGRAM] {
       "type": "geometry",
       "axis": true, "grid": true, "boundingBox": [-1, 5, 4, -1],
       "elements": [
         { "type": "functionGraph", "name": "f", "fn": "x*x", "strokeColor": "blue" },
         { "type": "functionGraph", "name": "g", "fn": "2*x", "strokeColor": "red" },
         { "type": "integral", "curve1": "f", "curve2": "g", "range": [0, 2], "fillColor": "purple", "fillOpacity": 0.3 },
         { "type": "text", "coords": [1, 2.5], "text": "Luas L", "color": "purple" }
       ]
     } [/DIAGRAM]

4. BLOK KODE
   - Format: \`\`\`bahasa ... \`\`\` 

5. GAMBAR
   - Format: ![alt](url)

═══════════════════════════════════════════
FORMAT SOAL EXAPREP
═══════════════════════════════════════════

# Q[Nomor] (PILGAN) atau # Q[Nomor] (ESSAY)
[[A]] teks opsi A
[[B]] teks opsi B ...

Jawaban: ANSWER: [Huruf opsi / ESSAY]
Pembahasan: DISCUSSION: [Teks pembahasan lengkap]

═══════════════════════════════════════════
ATURAN KRITIS (TIDAK BOLEH DILANGGAR)
═══════════════════════════════════════════
1. SELURUH output soal WAJIB dibungkus dalam SATU blok kode markdown: \`\`\`text ... \`\`\`
2. Jika perlu ilustrasi grafis/geometri: WAJIB gunakan tag [DIAGRAM] dengan konfigurasi JSON.
3. Gunakan KaTeX ($...$ dan $$...$$) untuk semua ekspresi matematika secara disiplin.
4. HASILKAN DISCUSSION YANG LENGKAP & PROFESIONAL.
5. JIKA TERJADI KESALAHAN/TERPOTONG: Ketik tag "[Delete this]" pada soal tersebut, lalu ulangi pembuatan soal dengan nomor yang sama di bawahnya.
7. SISTEM TIPS (TIPS BANTUAN)
   - Rentang Bantuan Tips yang diminta: ${tipsRange} tips per soal.
   - JIKA 0-0, JANGAN BUAT TIPS SAMA SEKALI. JIKA > 0, WAJIB BERIKAN TIPS YANG BENAR-BENAR MEMBANTU.
   - Bedakan tipe tips dengan format di BAWAH baris DISCUSSION:
     TIPS_THEORY: [Berisi rumus yang dipakai, konsep dasar, atau ide krusial]
     TIPS_PRACTICE: [Berisi bocoran langkah pengerjaan, substitusi angka, atau clue praktis]
   - Contoh: Jika rentang 0-1, buatkan maksimal 1 TIPS_THEORY. Jika 2-4, buatkan kombinasi THEORY dan PRACTICE. Pastikan tidak terlalu ambigu.
   
═══════════════════════════════════════════`;

    const requestDetails = `Saya butuh soal ujian baru dengan spesifikasi berikut:\n\n` +
      `- Tipe Soal: ${promptType}\n` +
      `- Jumlah Soal: ${promptCount}\n` +
      `- Bahasa: ${promptLang}\n` +
      `- Tingkat / Level: ${promptLevel}\n`;
    
    const ctx = promptContext.trim() ? `- Konteks Penting:\n  ${promptContext}\n` : '';
    const oth = promptOther.trim() ? `- Catatan Tambahan:\n  ${promptOther}\n` : '';
    
    const formatAgeRange = (selected: string[]) => {
      const nums: number[] = [];
      const others: string[] = [];
      for (const val of selected) {
        if (val.startsWith("Kelas ")) {
          const n = parseInt(val.replace("Kelas ", ""), 10);
          if (!isNaN(n)) nums.push(n);
          else others.push(val);
        } else {
          others.push(val);
        }
      }
      nums.sort((a, b) => a - b);
      const ranges: string[] = [];
      if (nums.length > 0) {
        let start = nums[0];
        let prev = nums[0];
        for (let i = 1; i <= nums.length; i++) {
          if (nums[i] === prev + 1) {
            prev = nums[i];
          } else {
            if (start === prev) ranges.push(`Kelas ${start}`);
            else ranges.push(`Kelas ${start}-${prev}`);
            if (i < nums.length) { start = nums[i]; prev = nums[i]; }
          }
        }
      }
      return [...ranges, ...others].join(', ');
    };

    const ageStr = promptLabels.ageRange.length > 0 ? `RangeUmur=${formatAgeRange(promptLabels.ageRange)}` : '';
    const subjectStr = promptLabels.subject.length > 0 ? `Subject=${promptLabels.subject.join(', ')}` : '';
    const diffStr = promptLabels.difficulty.length > 0 ? `Difficulty=${promptLabels.difficulty.join(', ')}` : 'Difficulty=Sedang';
    
    const requiredLabels = [diffStr, ageStr, subjectStr].filter(Boolean).join(', ');

    const criticalDirective = `
<CRITICAL_DIRECTIVE>
WARNING: KEGAGALAN MENYERTAKAN LABEL AKAN MENYEBABKAN SISTEM GAGAL MEMBACA SOAL ANDA.
PADA SETIAP SOAL YANG ANDA BUAT, SETELAH BARIS \`DISCUSSION:\` (ATAU SETELAH TIPS JIKA ADA), ANDA **WAJIB SECARA ABSOLUT** MENAMBAHKAN SATU BARIS BARU DENGAN FORMAT BERIKUT:
LABELS: ${requiredLabels ? requiredLabels : 'Subject=General, Difficulty=Medium'}

JANGAN MENGUBAH NAMA KEY LABEL. GUNAKAN FORMAT EXACT SEPERTI CONTOH DI ATAS.
</CRITICAL_DIRECTIVE>
`;
    
    return systemRules + "\n\n" + requestDetails + ctx + oth + criticalDirective + `\nSilakan buatkan soal sesuai panduan di atas.`;
  }, [promptType, promptCount, promptLang, promptLevel, promptContext, promptOther, promptLabels, tipsRange]);

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(generatedPrompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  return {
    promptType,
    setPromptType,
    promptCount,
    setPromptCount,
    promptLang,
    setPromptLang,
    promptLevel,
    setPromptLevel,
    promptContext,
    setPromptContext,
    promptOther,
    setPromptOther,
    copiedPrompt,
    setCopiedPrompt,
    promptLabels,
    setPromptLabels,
    tipsRange,
    setTipsRange,
    isCustomTips,
    setIsCustomTips,
    generatedPrompt,
    handleCopyPrompt,
  };
}
