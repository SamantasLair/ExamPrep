import type { CourseLevel, CourseSubChapter } from '@/lib/types';

export const toRoman = (num: number): string => {
  const romanMap: [number, string][] = [
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let result = '';
  let n = num;
  for (const [val, letter] of romanMap) {
    while (n >= val) {
      result += letter;
      n -= val;
    }
  }
  return result || String(num);
};

export const LEVEL_CONFIG: Record<
  CourseLevel,
  { label: string; badgeClass: string; borderClass: string; bgClass: string }
> = {
  SD: {
    label: 'Sekolah Dasar (SD)',
    badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
    borderClass: 'border-emerald-500/30',
    bgClass: 'from-emerald-500/10 to-transparent'
  },
  SMP: {
    label: 'Sekolah Menengah Pertama (SMP)',
    badgeClass: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20',
    borderClass: 'border-blue-500/30',
    bgClass: 'from-blue-500/10 to-transparent'
  },
  SMA: {
    label: 'Sekolah Menengah Atas (SMA)',
    badgeClass: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20',
    borderClass: 'border-indigo-500/30',
    bgClass: 'from-indigo-500/10 to-transparent'
  },
  UTBK: {
    label: 'Persiapan SNBT & UTBK',
    badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
    borderClass: 'border-amber-500/30',
    bgClass: 'from-amber-500/10 to-transparent'
  },
  OLIMPIADE: {
    label: 'Olimpiade Sains Nasional (OSN)',
    badgeClass: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20',
    borderClass: 'border-purple-500/30',
    bgClass: 'from-purple-500/10 to-transparent'
  },
  UMUM: {
    label: 'Umum & Profesional',
    badgeClass: 'bg-muted text-muted-foreground border-border',
    borderClass: 'border-border',
    bgClass: 'from-muted/40 to-transparent'
  },
  KULIAH: {
    label: 'Tingkat Kuliah & Mahasiswa',
    badgeClass: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20',
    borderClass: 'border-violet-500/30',
    bgClass: 'from-violet-500/10 to-transparent'
  }
};

export const TARGET_AUDIENCES: Record<CourseLevel, string> = {
  SD: 'Siswa kelas 4-6 SD, calon peserta OSN-K Matematika/IPA SD, dan pengajar olimpiade dasar.',
  SMP: 'Siswa kelas 7-9 SMP, persiapan asesmen bakat minat, serta pemantapan aljabar & geometri dasar.',
  SMA: 'Siswa kelas 10-12 SMA/MA/SMK, peminatan MIPA, serta persiapan ujian semester & asesmen nasional.',
  UTBK: 'Siswa kelas 12 dan gap-year yang mempersiapkan seleksi UTBK SNBT, Ujian Mandiri PTN, dan kedinasan.',
  OLIMPIADE: 'Peserta pemusatan latihan OSN tingkat Kota, Provinsi, Nasional, dan kompetisi sains internasional.',
  UMUM: 'Mahasiswa tahun pertama, pengajar, mentor edukasi, dan pembelajar mandiri seumur hidup.',
  KULIAH: 'Mahasiswa, akademisi, peneliti, dan profesional yang mendalami kurikulum perguruan tinggi.'
};

export interface SubChapterStatus {
  isCompleted: boolean;
  completedUnits: number;
  totalUnits: number;
}

export interface SyllabusMetrics {
  totalSubChapters: number;
  completedSubChapters: number;
  totalMaterialsCount: number;
  totalExercisesCount: number;
  totalQuizzesCount: number;
  totalEstimatedMinutes: number;
  progressPercentage: number;
}

export interface FlattenedSubChapter {
  subChapter: CourseSubChapter;
  categoryTitle: string;
  chapterTitle: string;
}
