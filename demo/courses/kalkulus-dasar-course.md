# Demo Modul Kurikulum: Kalkulus Dasar & Laju Perubahan
# Engine: ExaPrep Course Studio (Stepped Paging, Math Motion & Gated Quiz)

[CHAPTER: Konsep Turunan & Garis Singgung]
[SUBCHAPTER: Laju Perubahan Sesaat (Instantaneous Rate of Change)]

[THEORY]
[STEP]
### 1. Intuisi Kecepatan Rata-Rata vs Kecepatan Sesaat
Bayangkan sebuah kendaraan yang melaju dari kota A ke kota B. Jika jarak $120\text{ km}$ ditempuh dalam $2\text{ jam}$, maka kecepatan rata-ratanya adalah $60\text{ km/jam}$.
Namun, speedometer kendaraan tentu tidak selalu menunjuk angka 60 tepat sepanjang perjalanan.

Laju perubahan sesaat pada waktu $t_0$ didefinisikan sebagai limit dari laju perubahan rata-rata ketika selang waktu $\Delta t$ mendekati nol:
$$v(t_0) = \lim_{\Delta t \to 0} \frac{s(t_0 + \Delta t) - s(t_0)}{\Delta t}$$
[/STEP]

[STEP]
### 2. Definisi Formal Turunan Pertama
Secara umum untuk fungsi $f(x)$, turunan pertama di titik $x$ dinyatakan sebagai:
$$f'(x) = \lim_{h \to 0} \frac{f(x + h) - f(x)}{h}$$

Secara geometris, nilai $f'(x_0)$ ini merepresentasikan kemiringan (*gradien / slope*) garis singgung kurva di titik $(x_0, f(x_0))$.

```math-motion
CANVAS {
  width: 500
  height: 250
  grid: true
}
STATE init {
  curve: "f(x) = x^2"
  point: [1, 1]
  secant_to: [2, 4]
}
ANIMATE limit_approach {
  target: secant_to
  from: [2, 4]
  to: [1, 1]
  duration: 1500ms
  label: "Delta x -> 0: Garis Sekan Menjadi Garis Singgung"
}
```
[/STEP]
[/THEORY]

[EXERCISE]
Tentukan turunan pertama dari fungsi $f(x) = 3x^2 + 4x - 5$.
Ketikkan jawaban Anda:
KUNCI: 6x + 4
HINT: Gunakan aturan pangkat $\frac{d}{dx}[x^n] = n x^{n-1}$.
PEMBAHASAN:
$\frac{d}{dx}[3x^2] = 3 \cdot 2x = 6x$.
$\frac{d}{dx}[4x] = 4$.
$\frac{d}{dx}[-5] = 0$.
Hasil akhirnya adalah $6x + 4$.
[/EXERCISE]

[QUIZ]
### SOAL 1
Jika $f(x) = x^3 - 3x$, berapakah nilai gradien garis singgung di titik $x = 2$?

A. 3
B. 6
C. 9
D. 12
E. 15
KUNCI: C
PEMBAHASAN:
$f'(x) = 3x^2 - 3$.
Untuk $x = 2 \implies f'(2) = 3(2^2) - 3 = 3(4) - 3 = 12 - 3 = 9$.
[/QUIZ]
