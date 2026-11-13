# Demo: Lintasan Parabola Kuadrat & Titik Puncak (Quadratic Curve & Moving Vertex)
# Engine: ExaPrep Math-Motion DSL v1.0
# Deskripsi: Visualisasi grafik fungsi kuadrat f(x) = a(x - h)^2 + k dengan pergeseran titik puncak secara dinamis.

CANVAS {
  width: 600
  height: 400
  grid: true
  origin: center
  axes: true
  scale: 30
}

LAYOUT {
  equation: top-left
  vertex_info: top-right
  viewport: center
}

// Persamaan Standar Parabola
STATE init {
  function: "f(x) = x^2"
  vertex: [0, 0]
  color: "#6366f1"
  domain: [-4, 4]
}

// Langkah 1: Pergeseran Horizontal (h = 2)
ANIMATE shift_horizontal {
  target: vertex
  from: [0, 0]
  to: [2, 0]
  equation_transition: "f(x) = (x - 2)^2"
  duration: 1200ms
  easing: easeInOutQuad
}

// Langkah 2: Pergeseran Vertikal (k = 3)
ANIMATE shift_vertical {
  target: vertex
  from: [2, 0]
  to: [2, 3]
  equation_transition: "f(x) = (x - 2)^2 + 3"
  duration: 1200ms
  easing: easeInOutQuad
  highlight_vertex: true
}

// State Akhir
STATE final {
  equation: "f(x) = x^2 - 4x + 7"
  vertex: [2, 3]
  label: "Titik Puncak P(2, 3)"
  color: "#ec4899"
}
