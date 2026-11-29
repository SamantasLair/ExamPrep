export type StudentPortalTab = 'all' | 'daily' | 'practice' | 'upcoming' | 'completed';

export interface ExamPackageItem {
  id: string;
  title: string;
  description: string;
  badgeLabel: string;
  badgeType: 'public' | 'scheduled';
  durationMinutes: number;
  totalQuestions: number;
  tags: string[];
  kkm: number;
  state: 'not_started' | 'in_progress' | 'completed';
  answeredCount?: number;
  remainingMinutes?: number;
  progressPercent?: number;
}

export const FALLBACK_EXAMS: ExamPackageItem[] = [
  {
    id: 'quiz-logika-01',
    title: 'Kuis Penalaran Umum & Logika Proposisional',
    description: 'Uji kemampuan silogisme, deduksi logis, dan penalaran analitis untuk pemecahan masalah kompleks.',
    badgeLabel: 'Latihan Publik',
    badgeType: 'public',
    durationMinutes: 60,
    totalQuestions: 50,
    tags: ['Penalaran Matematika & Logika', 'Mode Santai'],
    kkm: 65,
    state: 'not_started',
    progressPercent: 0,
    answeredCount: 0,
  },
  {
    id: 'simulasi-utbk-2026',
    title: 'Simulasi Akbar UTBK SNBT 2026',
    description: 'Simulasi nasional lengkap mencakup Penalaran Skolastik, Literasi Bahasa, dan Penalaran Matematika.',
    badgeLabel: 'Simulasi Terjadwal',
    badgeType: 'scheduled',
    durationMinutes: 105,
    totalQuestions: 75,
    tags: ['Tryout Nasional', 'Sistem IRT Terkalibrasi'],
    kkm: 70,
    state: 'in_progress',
    progressPercent: 40,
    answeredCount: 30,
    remainingMinutes: 62,
  },
];
