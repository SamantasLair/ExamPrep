# Demo Grafik: Recharts Bar & Line Chart
# Engine: ExaPrep Smart-Parser & Lean DSL Engine

Contoh diagram batang evaluasi performa belajar siswa:

[CHART:BAR]
{
  "title": "Perbandingan Rata-rata Skor per Topik Ujian",
  "data": [
    { "name": "Aljabar", "value": 78 },
    { "name": "Geometri", "value": 65 },
    { "name": "Kalkulus", "value": 85 },
    { "name": "Statistika", "value": 92 },
    { "name": "Logika", "value": 88 }
  ],
  "xKey": "name",
  "dataKey": "value",
  "color": "#6366f1"
}
[/CHART]

Contoh grafik tren perkembangan akurasi pengerjaan:

[CHART:LINE]
{
  "title": "Tren Skor Latihan Mingguan Siswa",
  "data": [
    { "minggu": "M1", "skor": 60 },
    { "minggu": "M2", "skor": 68 },
    { "minggu": "M3", "skor": 75 },
    { "minggu": "M4", "skor": 89 }
  ],
  "xKey": "minggu",
  "dataKey": "skor",
  "color": "#10b981"
}
[/CHART]
