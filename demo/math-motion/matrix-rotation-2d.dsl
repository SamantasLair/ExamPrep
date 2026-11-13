# Demo: Rotasi Matriks 2D (Matrix Rotation & Coordinate Transform)
# Engine: ExaPrep Math-Motion DSL v1.0
# Deskripsi: Demonstrasi perputaran vektor posisi melalui perkalian matriks rotasi R(theta).
# Format ini menjamin koordinat dan layout matriks tetap terkunci di kanvas tanpa melompat/menghilang.

CANVAS {
  width: 600
  height: 400
  grid: true
  origin: center
  scale: 40
}

LAYOUT {
  equation: top-left
  matrix: top-right
  viewport: center
}

// 1. Inisialisasi Elemen Matriks dan Vektor Awal
STATE init {
  vector: [2, 1]
  angle: 0
  label: "v = (2, 1)"
  color: "#3b82f6"
}

// 2. Tampilkan Matriks Rotasi R(90°)
STEP show_matrix {
  katex: "R(90^\\circ) = \\begin{pmatrix} \\cos(90^\\circ) & -\\sin(90^\\circ) \\\\ \\sin(90^\\circ) & \\cos(90^\\circ) \\end{pmatrix} = \\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}"
  duration: 800ms
  easing: easeInOutQuad
}

// 3. Eksekusi Animasi Perputaran Terarah (90 Derajat Berlawanan Arah Jarum Jam)
ANIMATE rotate_90 {
  target: vector
  from_angle: 0
  to_angle: 90
  matrix_transform: [
    [0, -1],
    [1, 0]
  ]
  duration: 1500ms
  easing: easeInOutCubic
  show_arc: true
  arc_color: "#10b981"
}

// 4. Hasil Transformasi Akhir
STATE final {
  vector: [-1, 2]
  katex: "v' = R(90^\\circ) \\cdot v = \\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix} \\begin{pmatrix} 2 \\\\ 1 \\end{pmatrix} = \\begin{pmatrix} -1 \\\\ 2 \\end{pmatrix}"
  label: "v' = (-1, 2)"
  color: "#8b5cf6"
}
