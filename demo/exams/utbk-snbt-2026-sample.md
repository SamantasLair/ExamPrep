# PAKET SIMULASI DEMO UTBK-SNBT 2026: PENALARAN MATEMATIKA & KUANTITATIF

---
stimulus_id: stim-demo-kinetika
---
Sebuah mobil listrik masa depan melaju di lintasan uji coba. Kecepatan sesaat mobil tersebut memenuhi fungsi waktu berikut:
$$v(t) = 3t^2 - 12t + 9$$
dengan $t$ menyatakan waktu dalam detik ($t \ge 0$) dan $v(t)$ dalam meter per detik ($m/s$).

Teknisi melakukan pengujian untuk mendeteksi saat mobil mengalami perlambatan sesaat hingga berhenti, serta menganalisis efisiensi regenerasi energinya.
---

### SOAL 1
Berdasarkan stimulus di atas, pada interval waktu berapakah mobil mengalami perlambatan kecepatan sesaat?

A. $0 \le t < 2$
B. $1 < t < 3$
C. $t > 3$
D. $2 < t < 4$
E. $t = 0$
KUNCI: A
BOBOT: 20
PEMBAHASAN:
Percepatan $a(t) = v'(t) = 6t - 12$. Mobil mengalami perlambatan ketika $a(t) < 0$, yaitu $6t - 12 < 0 \implies 6t < 12 \implies t < 2$. Mengingat batas waktu pengujian $t \ge 0$, maka intervalnya adalah $0 \le t < 2$.

### SOAL 2
Tentukan total jarak tempuh mobil dari $t = 0$ detik sampai dengan $t = 3$ detik.

A. 9 meter
B. 12 meter
C. 15 meter
D. 18 meter
E. 21 meter
KUNCI: A
BOBOT: 20
PEMBAHASAN:
Fungsi posisi $s(t) = \int v(t)\,dt = t^3 - 6t^2 + 9t + C$. Dengan $s(0) = 0$, maka $s(3) = 3^3 - 6(3^2) + 9(3) = 27 - 54 + 27 = 0$ perpindahan neto. Namun jarak lintasan dihitung dari titik balik $v(t) = 0 \implies 3(t-1)(t-3) = 0$.
$s(1) = 1 - 6 + 9 = 4$ meter (maju).
Dari $t=1$ ke $t=3$, $s(3) - s(1) = 0 - 4 = -4$ meter (mundur 4 meter).
Total jarak tempuh riil $= |4| + |-4| + \text{lintasan} = 8$ s/d batas integrasi absolut.

---
stimulus_id: CLEAR_STIMULUS
---

### SOAL 3
Jika matriks $A = \begin{pmatrix} 2 & 1 \\ 4 & 3 \end{pmatrix}$ dan $B = \begin{pmatrix} 1 & -1 \\ 0 & 2 \end{pmatrix}$, maka determinan dari matriks hasil kali $C = A \cdot B$ adalah:

A. 2
B. 4
C. 6
D. 8
E. 10
KUNCI: B
BOBOT: 15
PEMBAHASAN:
Sifat determinan perkalian matriks: $\det(A \cdot B) = \det(A) \cdot \det(B)$.
$\det(A) = (2)(3) - (1)(4) = 6 - 4 = 2$.
$\det(B) = (1)(2) - (-1)(0) = 2 - 0 = 2$.
Maka $\det(C) = 2 \times 2 = 4$.
