---
name: uiAudit
description: Siklus audit mandiri (Self-Healing Loop) untuk mencari dan langsung memperbaiki dead code, tombol/fungsi rusak, redundansi pill/badge kontekstual, duplikasi informasi, dan warna UI yang berantakan menggunakan Knip, Playwright MCP, dan Impeccable.
---

# Autonomous UI & Dead-Code Audit (`/uiAudit`)

Setiap kali `/uiAudit` dipanggil atau setelah kamu selesai membuat/mengubah halaman UI, jalankan siklus **Find -> Feedback -> Fix -> Verify** ini secara mandiri tanpa menyuruh user menunjuk masalah satu per satu:

## Langkah 1: Bersihkan Dead Code & Broken Handlers (Static Audit)
1. Jalankan `npx knip` di terminal untuk menemukan unused files, functions, components, props, dan exports. Hapus kode mati yang berkaitan dengan fitur tersebut.
2. Periksa source code komponen halaman yang sedang diuji: cari semua `<button>`, `<a>`, atau elemen interaktif. Pastikan tidak ada `onClick={() => {}}` kosong, fungsi stub yang belum selesai, atau `href="#"`.

## Langkah 2: Inspeksi Live Browser via Playwright MCP (Dynamic & Contextual Audit)
Buka URL lokal halaman di Playwright MCP. Jalankan script deteksi berikut melalui `browser_evaluate` untuk mendapatkan data terstruktur mengenai masalah UI:

```javascript
(() => {
  const headingContext = Array.from(document.querySelectorAll('h1, h2, title, [aria-current="page"]'))
    .map(el => el.innerText.trim().toLowerCase())
    .filter(Boolean)
    .join(' | ');

  // 1. Tombol / Link Mati atau Tanpa Label
  const suspiciousButtons = Array.from(document.querySelectorAll('button, a, [role="button"]'))
    .filter(el => {
      const isDeadHref = el.tagName === 'A' && (!el.getAttribute('href') || el.getAttribute('href') === '#' || el.getAttribute('href').startsWith('javascript:'));
      const hasNoLabel = !el.innerText.trim() && !el.getAttribute('aria-label') && !el.getAttribute('title');
      return isDeadHref || hasNoLabel;
    })
    .map(el => ({ tag: el.tagName, text: el.innerText.trim() || '[UNLABELED]', className: el.className }));

  // 2. Overuse of Pills & Redundansi Konteks Halaman
  const pills = Array.from(document.querySelectorAll('[class*="rounded-full"], [class*="badge"], [class*="pill"], [class*="chip"]'))
    .filter(el => {
      const t = el.innerText.trim();
      return t.length > 0 && t.length < 30 && el.children.length <= 2;
    });
  const pillTexts = pills.map(el => el.innerText.trim());
  const redundantContextPills = pillTexts.filter(txt => headingContext.includes(txt.toLowerCase()));

  // 3. Duplikasi Informasi di Dalam Container yang Sama
  const duplicateTexts = [];
  document.querySelectorAll('section, article, tr, [class*="card"]').forEach(box => {
    const leafTexts = Array.from(box.querySelectorAll('span, p, div, h3, h4, td'))
      .filter(el => el.children.length === 0 && el.innerText.trim().length > 2)
      .map(el => el.innerText.trim());
    const seen = new Set();
    leafTexts.forEach(t => {
      if (seen.has(t)) duplicateTexts.push(t);
      seen.add(t);
    });
  });

  // 4. Deteksi Warna Berlebihan (Saturasi Tinggi / Warna Acak)
  const saturatedColors = new Set();
  document.querySelectorAll('*').forEach(el => {
    const s = window.getComputedStyle(el);
    [s.backgroundColor, s.color, s.borderColor].forEach(c => {
      if (!c || c === 'rgba(0, 0, 0, 0)' || c === 'transparent') return;
      const m = c.match(/\d+/g);
      if (m && m.length >= 3) {
        const [r, g, b] = m.map(Number);
        if (Math.max(r, g, b) - Math.min(r, g, b) > 25) saturatedColors.add(c);
      }
    });
  });

  return {
    pageHeadingContext: headingContext,
    totalPillsRendered: pills.length,
    allPillLabels: pillTexts,
    redundantPillsMatchingPageContext: [...new Set(redundantContextPills)],
    duplicateTextInSameContainer: [...new Set(duplicateTexts)],
    suspiciousOrDeadButtons: suspiciousButtons,
    distinctSaturatedColorsCount: saturatedColors.size,
    saturatedColorsSample: Array.from(saturatedColors).slice(0, 15)
  };
})();
```

## Langkah 3: Tes Klik Interaktif & Console Error
1. Gunakan Playwright MCP untuk mengambil **Accessibility Snapshot** dan mencoba klik tombol/fitur utama di halaman tersebut.
2. Cek `browser_console_messages` dan `browser_network_requests`. Jika ada tombol yang diklik menyebabkan error atau tidak bereaksi sama sekali, lacak ke source code dan perbaiki logikanya.

## Langkah 4: Auto-Fix Semua Temuan & Verifikasi Ulang
Berdasarkan hasil Langkah 1, 2, dan 3 (ditambah `npx impeccable detect`), langsung modifikasi kode untuk:
1. Menghapus semua `redundantPillsMatchingPageContext` (misal: hapus pill "Admin" jika halaman sudah jelas halaman Admin).
2. Mengurangi jumlah pill jika berlebihan (ubah info statis menjadi teks biasa `text-muted-foreground`).
3. Menghapus `duplicateTextInSameContainer` dan elemen pembungkus (nested cards) yang redundan.
4. Merapikan warna jika `distinctSaturatedColorsCount` terlalu tinggi (gunakan palet netral + 1 warna aksen).
5. Menyambungkan atau menghapus `suspiciousOrDeadButtons` serta menghapus dead code dari laporan `knip`.
6. Jalankan ulang pemeriksaan di Playwright MCP dan `npx knip` sampai hasilnya benar-benar bersih.
