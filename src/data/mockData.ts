/**
 * Mock Data Compatibility Module & Stepped Course Demo
 * Re-exports primary test and course mock data with stepped theory material demonstration.
 */
export * from '../lib/mockData';
export * from '../lib/coursesMockData';

export const DEMO_3D_VECTOR_STEPPED_MATERIAL = {
  id: 'MAT-3D-VEC',
  subchapter_id: 'sub-geom-101-1',
  title: 'Pengantar Vektor dan Geometri Ruang 3D',
  content: `# Pengantar Vektor dan Geometri Ruang 3D
Vektor dalam ruang $\\mathbb{R}^3$ dinyatakan dalam tiga komponen basis:
$$\\mathbf{v} = v_x \\mathbf{i} + v_y \\mathbf{j} + v_z \\mathbf{k}$$
Penjelasan konsep panjang vektor dan vektor satuan...

---page: Simulasi Rotasi & Proyeksi Vektor 3D---
### Visualisasi Interaktif & Analisis
:::split[ratio=60:40]
:::left
#### Perkalian Titik (Dot Product)
Sudut apit antara dua vektor $\\mathbf{a}$ dan $\\mathbf{b}$ dirumuskan sebagai:
$$\\cos \\theta = \\frac{\\mathbf{a} \\cdot \\mathbf{b}}{\\|\\mathbf{a}\\| \\|\\mathbf{b}\\|}$$
> [!TIP] Konsep Ortogonalitas
> Dua vektor saling tegak lurus jika dan hanya jika perkalian titiknya bernilai nol ($\\mathbf{a} \\cdot \\mathbf{b} = 0$).
:::
:::right
:::simulation[title="Rotasi Vektor 3D", type=anime]
:::
:::

---page: Rangkuman & Konsep Kunci---
### Ringkasan Materi Ruang 3D
1. Komponen vektor pada sumbu X, Y, Z.
2. Besaran panjang vektor: $\\|\\mathbf{v}\\| = \\sqrt{v_x^2 + v_y^2 + v_z^2}$.
> [!IMPORTANT] Kesiapan Ujian
> Pastikan memahami proyeksi skalar sebelum melanjutkan ke latihan soal.`,
  order_index: 1,
  estimated_read_minutes: 8,
};
