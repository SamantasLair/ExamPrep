import { db } from './db';
import { clearFallbackCache } from '@/components/course/learn/SubChapterFallbackGenerator';
import { clearSubChapterContextCache } from '@/lib/coursesMockData';
import { resetMockData } from '@/lib/mockSupabase';

export async function clearAllLocalExamData(): Promise<void> {
  try {
    await Promise.all([
      db.sessions.clear(),
      db.answersQueue.clear(),
      db.scratchpads.clear(),
      db.flagged.clear(),
      db.testsCache.clear(),
      db.offlineSubmissions.clear(),
      db.courseProgress.clear(),
      db.progressDeltas.clear(),
      db.courseEnrollments.clear(),
      db.coursesCache.clear(),
      db.questions.clear(),
    ]);
  } catch (error) {
    console.error('Failed to clear some Dexie tables:', error);
  }

  if (typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined') {
    try {
      sessionStorage.clear();
    } catch (error) {
      console.error('Failed to clear sessionStorage:', error);
    }
  }

  clearFallbackCache();
  clearSubChapterContextCache();

  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('exaprep_') || key.startsWith('exam_session_'))) {
          keysToRemove.push(key);
        }
      }
      for (const k of keysToRemove) {
        localStorage.removeItem(k);
      }
    } catch (error) {
      console.error('Failed to clear matching localStorage keys:', error);
    }
  }

  resetMockData();
}
