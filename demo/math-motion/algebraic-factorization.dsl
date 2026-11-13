# Demo: Faktorisasi Aljabar Bertahap (Step-by-Step Algebraic Expansion)
# Engine: ExaPrep Math-Motion DSL v1.0
# Deskripsi: Menampilkan transformasi aljabar ekspansi binomial (x + 2)(x + 3) menjadi bentuk kuadratik.

CANVAS {
  width: 550
  height: 250
  grid: false
  background: "transparent"
}

LAYOUT {
  flow: vertical
  align: center
}

STEP step_1 {
  katex: "(x + 2)(x + 3)"
  highlight: [1, 2]
  duration: 600ms
}

STEP step_2 {
  katex: "= x(x + 3) + 2(x + 3)"
  highlight_terms: ["x(x+3)", "2(x+3)"]
  duration: 900ms
  easing: easeOutQuad
}

STEP step_3 {
  katex: "= (x^2 + 3x) + (2x + 6)"
  duration: 900ms
}

STEP step_4 {
  katex: "= x^2 + (3x + 2x) + 6"
  highlight_combine: ["3x", "2x"]
  duration: 800ms
}

STEP step_final {
  katex: "= x^2 + 5x + 6"
  box_result: true
  color: "#10b981"
  duration: 1000ms
}
