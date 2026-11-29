import type { Course, CourseCategory, CourseMaterial, CourseExercise, CourseQuiz } from '@/lib/types';

export function findNodeInfoForDelete(
  course: Course | null,
  type: string,
  id: string
): { title: string; childrenCount: number } {
  let title = `${type} #${id}`;
  let childrenCount = 0;
  const cat = course?.categories?.find(x => x.id === id);
  if (type === 'category' && cat) {
    return { title: cat.title, childrenCount: cat.chapters?.length || 0 };
  }
  course?.categories?.forEach(c => {
    const ch = c.chapters?.find(x => x.id === id);
    if (type === 'chapter' && ch) {
      title = ch.title;
      childrenCount = ch.subchapters?.length || 0;
    }
    c.chapters?.forEach(chap => {
      const s = chap.subchapters?.find(x => x.id === id);
      if (type === 'subchapter' && s) {
        title = s.title;
        childrenCount = (s.materials?.length || 0) + (s.exercises?.length || 0) + (s.quizzes?.length || 0);
      }
      chap.subchapters?.forEach(sub => {
        const u = sub.materials?.find(x => x.id === id) || sub.exercises?.find(x => x.id === id) || sub.quizzes?.find(x => x.id === id);
        if (u) title = u.title;
      });
    });
  });
  return { title, childrenCount };
}

export function deleteNodeFromCategories(
  categories: CourseCategory[],
  type: string,
  id: string
): CourseCategory[] {
  if (type === 'category') {
    return categories.filter(c => c.id !== id);
  }
  categories.forEach(c => {
    if (type === 'chapter') {
      c.chapters = c.chapters?.filter(ch => ch.id !== id);
    }
    c.chapters?.forEach(ch => {
      if (type === 'subchapter') {
        ch.subchapters = ch.subchapters?.filter(s => s.id !== id);
      }
      ch.subchapters?.forEach(s => {
        if (type === 'material') s.materials = s.materials?.filter(m => m.id !== id);
        else if (type === 'exercise') s.exercises = s.exercises?.filter(ex => ex.id !== id);
        else if (type === 'quiz') s.quizzes = s.quizzes?.filter(q => q.id !== id);
      });
    });
  });
  return categories;
}

export function saveUnitInCategories(
  categories: CourseCategory[],
  unitType: 'material' | 'exercise' | 'quiz',
  subId: string,
  unitId: string | undefined,
  defaultObj: Record<string, unknown>,
  data: Record<string, unknown>
): string {
  let createdId = '';
  categories.forEach(c => c.chapters?.forEach(ch => ch.subchapters?.forEach(sub => {
    if (sub.id !== subId) return;
    const listKey = unitType === 'material' ? 'materials' : unitType === 'exercise' ? 'exercises' : 'quizzes';
    const items = (sub[listKey] || []) as unknown as Array<Record<string, unknown>>;
    sub[listKey] = items as unknown as (CourseMaterial[] & CourseExercise[] & CourseQuiz[]);
    const item = unitId ? items.find(x => x.id === unitId) : null;
    if (item) {
      Object.assign(item, data);
    } else {
      createdId = `${unitType.slice(0, 3)}-${Date.now()}`;
      items.push({ ...defaultObj, ...data, id: createdId, subchapter_id: subId, order_index: items.length + 1 });
    }
  })));
  return createdId;
}
