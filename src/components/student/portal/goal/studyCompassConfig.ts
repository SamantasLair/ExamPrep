import { useSyncExternalStore } from 'react';

export type PaceMode = 'light' | 'focus' | 'deep';

export interface GoalPreset {
  id: string;
  title: string;
  targetScore: number;
  readinessPct: number;
  badge: string;
}

export const GOAL_PRESETS: GoalPreset[] = [
  { id: 'fk-ui', title: 'Kedokteran UI', targetScore: 740, readinessPct: 68, badge: 'UI' },
  { id: 'stei-itb', title: 'STEI ITB', targetScore: 725, readinessPct: 72, badge: 'ITB' },
  { id: 'ilkom-ugm', title: 'Ilmu Komputer UGM', targetScore: 710, readinessPct: 75, badge: 'UGM' },
  { id: 'osn-sains', title: 'Olimpiade Sains', targetScore: 800, readinessPct: 60, badge: 'OSN' },
];

export const PACE_LABELS: Record<PaceMode, string> = {
  light: 'Ringan • 10m', focus: 'Fokus • 25m', deep: 'Simulasi • 60m',
};

export interface SteppingStoneItem {
  id: string; title: string; impactLabel: string; href: string; pace: PaceMode; isAdminRecommended?: boolean;
}

export const STEPPING_STONES: SteppingStoneItem[] = [
  { id: 's1', title: 'Vektor & Geometri Ruang 3D', impactLabel: '+3.5% proyeksi kesiapan', href: '/course/geo-3d', pace: 'focus', isAdminRecommended: true },
  { id: 's2', title: 'Suku Banyak & Teorema Sisa', impactLabel: '+2.8% proyeksi kesiapan', href: '/course/alg-poly', pace: 'focus' },
  { id: 's3', title: 'Aplikasi Turunan & Titik Kritis', impactLabel: '+4.0% proyeksi kesiapan', href: '/course/calc-diff', pace: 'focus', isAdminRecommended: true },
  { id: 's4', title: 'Latihan Penalaran Logika 101', impactLabel: '+2.0% kalibrasi skor', href: '/exam/test-logic-101', pace: 'light' },
  { id: 's5', title: 'Simulasi UTBK TPS Lengkap', impactLabel: '+5.2% kalibrasi akurasi', href: '/exam/test-utbk-2026', pace: 'deep', isAdminRecommended: true },
];

export interface StudyCompassState {
  goalTitle: string; targetScore: number; readinessPct: number; pace: PaceMode; stepIndex: number;
}

export const DEFAULT_COMPASS_STATE: StudyCompassState = {
  goalTitle: 'Kedokteran UI', targetScore: 740, readinessPct: 68, pace: 'focus', stepIndex: 0,
};

let cachedRaw = '';
let cachedState: StudyCompassState = DEFAULT_COMPASS_STATE;

export function getStudyCompassSnapshot(): StudyCompassState {
  if (typeof window === 'undefined') return DEFAULT_COMPASS_STATE;
  try {
    const raw = localStorage.getItem('exaprep_study_compass') || '';
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedState = raw ? { ...DEFAULT_COMPASS_STATE, ...JSON.parse(raw) } : DEFAULT_COMPASS_STATE;
    }
    return cachedState;
  } catch { return DEFAULT_COMPASS_STATE; }
}

const listeners = new Set<() => void>();
export function notifyCompassChange() { listeners.forEach((l) => l()); }

export function subscribeCompass(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => { listeners.delete(listener); window.removeEventListener('storage', listener); };
}

export function updateStudyCompass(partial: Partial<StudyCompassState>) {
  if (typeof window === 'undefined') return;
  try {
    const current = getStudyCompassSnapshot();
    const next = { ...current, ...partial };
    const serialized = JSON.stringify(next);
    localStorage.setItem('exaprep_study_compass', serialized);
    cachedRaw = serialized;
    cachedState = next;
    notifyCompassChange();
  } catch { /* ignore */ }
}

export function useStudyCompassStore(): StudyCompassState {
  return useSyncExternalStore(subscribeCompass, getStudyCompassSnapshot, () => DEFAULT_COMPASS_STATE);
}