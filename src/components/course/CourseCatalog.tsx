'use client';

import { useState, useMemo, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import type { Course } from '@/lib/types';
import { INITIAL_COURSES, getLiveCourses } from '@/lib/coursesMockData';
import type { CourseEnrollmentRecord } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import { loadStudentCourseData } from '@/components/student/bento/bentoDataDefaults';
import { Search } from 'lucide-react';
import { CourseCatalogFilterBar, type AssignmentFilter } from './catalog/CourseCatalogFilterBar';
import { CourseCatalogCard } from './catalog/CourseCatalogCard';

interface CourseCatalogProps {
  studentId?: string | null;
}

export function CourseCatalog({ studentId }: CourseCatalogProps) {
  const [courses, setCourses] = useState<Course[]>(() => getLiveCourses());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua Kategori');
  const [selectedLevel, setSelectedLevel] = useState<string>('ALL');
  const [assignmentFilter, setAssignmentFilter] = useState<AssignmentFilter>('ALL');
  const [progressMap, setProgressMap] = useState<Record<string, number>>({});
  const [enrollments, setEnrollments] = useState<CourseEnrollmentRecord[]>([]);

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        const { data } = await supabase.from('courses').select('*').order('created_at', { ascending: false });
        if (!active) return;
        if (data && data.length > 0) {
          const courseMap = new Map<string, Course>();
          INITIAL_COURSES.forEach((c) => courseMap.set(c.id, c));
          (data as Course[]).forEach((c) => courseMap.set(c.id, c));
          setCourses(Array.from(courseMap.values()));
        } else {
          setCourses(getLiveCourses());
        }
      } catch {
        if (active) setCourses(getLiveCourses());
      }

      try {
        const { progressRecords, enrollments: studentEnrollments } = await loadStudentCourseData(studentId);
        if (!active) return;
        const map: Record<string, number> = {};
        progressRecords.forEach((rec) => {
          map[rec.courseId] = rec.overallProgress;
        });
        setProgressMap(map);
        setEnrollments(studentEnrollments);
      } catch {
        if (active) {
          setProgressMap({});
          setEnrollments([]);
        }
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, [studentId]);

  const enrollmentMap = useMemo(() => {
    const map = new Map<string, CourseEnrollmentRecord>();
    enrollments.forEach((e) => map.set(e.courseId, e));
    return map;
  }, [enrollments]);

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const matchSearch =
        searchQuery.trim() === '' ||
        course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchCategory =
        selectedCategory === 'Semua Kategori' ||
        course.tags.some((tag) => tag.toLowerCase().includes(selectedCategory.toLowerCase())) ||
        course.title.toLowerCase().includes(selectedCategory.toLowerCase());

      const matchLevel = selectedLevel === 'ALL' || course.level === selectedLevel;

      const enrollment = enrollmentMap.get(course.id);
      let matchAssignment = true;
      if (assignmentFilter === 'ASSIGNED') {
        matchAssignment = enrollment?.policy === 'mandatory';
      } else if (assignmentFilter === 'ELECTIVE') {
        matchAssignment = !enrollment || enrollment.policy === 'elective';
      }

      return matchSearch && matchCategory && matchLevel && matchAssignment;
    });
  }, [courses, searchQuery, selectedCategory, selectedLevel, assignmentFilter, enrollmentMap]);

  return (
    <div className="space-y-6">
      <CourseCatalogFilterBar
        assignmentFilter={assignmentFilter}
        setAssignmentFilter={setAssignmentFilter}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedLevel={selectedLevel}
        setSelectedLevel={setSelectedLevel}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
      />

      {filteredCourses.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredCourses.map((course) => (
            <CourseCatalogCard
              key={course.id}
              course={course}
              progress={progressMap[course.id] ?? 0}
              enrollment={enrollmentMap.get(course.id)}
            />
          ))}
        </div>
      ) : (
        <div className="p-12 text-center border border-dashed border-[#E6E4DD] rounded-xl space-y-3 bg-white">
          <div className="w-10 h-10 rounded-lg bg-[#F1EFEA] flex items-center justify-center mx-auto text-zinc-500">
            <Search className="w-5 h-5 text-[#23533B]" />
          </div>
          <div className="space-y-1">
            <h4 className="font-serif text-sm font-bold text-zinc-900">Tidak ada kursus yang sesuai</h4>
            <p className="text-xs text-zinc-600 max-w-sm mx-auto font-sans">
              Cobalah ubah kata kunci pencarian atau pilih filter kategori keilmuan yang berbeda.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('Semua Kategori');
              setSelectedLevel('ALL');
            }}
            className="text-xs h-8 border-[#E6E4DD] text-[#23533B] hover:bg-[#F1EFEA] font-semibold rounded-lg"
          >
            Reset Filter
          </Button>
        </div>
      )}
    </div>
  );
}
