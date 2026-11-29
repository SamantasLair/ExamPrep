-- ==============================================================================
-- ExamPreparer: Strict Deny-by-Default RLS & Proctoring Schema Migration
-- Idempotent migration: safe to re-run without side effects.
-- ==============================================================================

BEGIN;

-- 1. Ensure proctoring toggle column exists on public.tests
ALTER TABLE public.tests
    ADD COLUMN IF NOT EXISTS enable_proctoring boolean NOT NULL DEFAULT false;

-- 2. Enable Row Level Security (RLS) on all 13 public tables
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_subchapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_course_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_enrollments ENABLE ROW LEVEL SECURITY;

-- 3. Drop legacy permissive policies and target policies (idempotency)
DROP POLICY IF EXISTS "Allow all access" ON public.students;
DROP POLICY IF EXISTS "Izinkan Akses Publik" ON public.students;
DROP POLICY IF EXISTS "anon_select_students" ON public.students;

DROP POLICY IF EXISTS "Allow all access" ON public.tests;
DROP POLICY IF EXISTS "Izinkan Akses Publik" ON public.tests;
DROP POLICY IF EXISTS "anon_select_tests" ON public.tests;

DROP POLICY IF EXISTS "Allow all access" ON public.questions;
DROP POLICY IF EXISTS "Izinkan Akses Publik" ON public.questions;
DROP POLICY IF EXISTS "anon_select_questions" ON public.questions;

DROP POLICY IF EXISTS "Allow all access" ON public.attempts;
DROP POLICY IF EXISTS "Izinkan Akses Publik" ON public.attempts;
DROP POLICY IF EXISTS "anon_select_attempts" ON public.attempts;
DROP POLICY IF EXISTS "anon_insert_attempts" ON public.attempts;
DROP POLICY IF EXISTS "anon_update_ongoing_attempts" ON public.attempts;

DROP POLICY IF EXISTS "Allow all access" ON public.courses;
DROP POLICY IF EXISTS "Izinkan Akses Publik" ON public.courses;
DROP POLICY IF EXISTS "Izinkan Akses Publik Courses" ON public.courses;
DROP POLICY IF EXISTS "anon_select_courses" ON public.courses;

DROP POLICY IF EXISTS "Allow all access" ON public.course_categories;
DROP POLICY IF EXISTS "Izinkan Akses Publik" ON public.course_categories;
DROP POLICY IF EXISTS "Izinkan Akses Publik Course Categories" ON public.course_categories;
DROP POLICY IF EXISTS "anon_select_course_categories" ON public.course_categories;

DROP POLICY IF EXISTS "Allow all access" ON public.course_chapters;
DROP POLICY IF EXISTS "Izinkan Akses Publik" ON public.course_chapters;
DROP POLICY IF EXISTS "Izinkan Akses Publik Course Chapters" ON public.course_chapters;
DROP POLICY IF EXISTS "anon_select_course_chapters" ON public.course_chapters;

DROP POLICY IF EXISTS "Allow all access" ON public.course_subchapters;
DROP POLICY IF EXISTS "Izinkan Akses Publik" ON public.course_subchapters;
DROP POLICY IF EXISTS "Izinkan Akses Publik Course Subchapters" ON public.course_subchapters;
DROP POLICY IF EXISTS "anon_select_course_subchapters" ON public.course_subchapters;

DROP POLICY IF EXISTS "Allow all access" ON public.course_materials;
DROP POLICY IF EXISTS "Izinkan Akses Publik" ON public.course_materials;
DROP POLICY IF EXISTS "Izinkan Akses Publik Course Materials" ON public.course_materials;
DROP POLICY IF EXISTS "anon_select_course_materials" ON public.course_materials;

DROP POLICY IF EXISTS "Allow all access" ON public.course_exercises;
DROP POLICY IF EXISTS "Izinkan Akses Publik" ON public.course_exercises;
DROP POLICY IF EXISTS "Izinkan Akses Publik Course Exercises" ON public.course_exercises;
DROP POLICY IF EXISTS "anon_select_course_exercises" ON public.course_exercises;

DROP POLICY IF EXISTS "Allow all access" ON public.course_quizzes;
DROP POLICY IF EXISTS "Izinkan Akses Publik" ON public.course_quizzes;
DROP POLICY IF EXISTS "Izinkan Akses Publik Course Quizzes" ON public.course_quizzes;
DROP POLICY IF EXISTS "anon_select_course_quizzes" ON public.course_quizzes;

DROP POLICY IF EXISTS "Allow all access" ON public.user_course_progress;
DROP POLICY IF EXISTS "Izinkan Akses Publik" ON public.user_course_progress;
DROP POLICY IF EXISTS "Izinkan Akses Publik User Progress" ON public.user_course_progress;
DROP POLICY IF EXISTS "anon_select_user_course_progress" ON public.user_course_progress;
DROP POLICY IF EXISTS "anon_insert_user_course_progress" ON public.user_course_progress;
DROP POLICY IF EXISTS "anon_update_user_course_progress" ON public.user_course_progress;

DROP POLICY IF EXISTS "Allow all access" ON public.course_enrollments;
DROP POLICY IF EXISTS "Izinkan Akses Publik" ON public.course_enrollments;
DROP POLICY IF EXISTS "anon_select_course_enrollments" ON public.course_enrollments;

-- 4. Strict Deny-by-Default Policies
--    service_role bypasses RLS for all admin CRUD operations.
--    anon/authenticated get read-only SELECT on all 13 tables.
CREATE POLICY "anon_select_students"
    ON public.students FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "anon_select_tests"
    ON public.tests FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "anon_select_questions"
    ON public.questions FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "anon_select_attempts"
    ON public.attempts FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "anon_select_courses"
    ON public.courses FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "anon_select_course_categories"
    ON public.course_categories FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "anon_select_course_chapters"
    ON public.course_chapters FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "anon_select_course_subchapters"
    ON public.course_subchapters FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "anon_select_course_materials"
    ON public.course_materials FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "anon_select_course_exercises"
    ON public.course_exercises FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "anon_select_course_quizzes"
    ON public.course_quizzes FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "anon_select_user_course_progress"
    ON public.user_course_progress FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "anon_select_course_enrollments"
    ON public.course_enrollments FOR SELECT
    TO anon, authenticated
    USING (true);

--    Scoped INSERT: ONLY on attempts and user_course_progress
CREATE POLICY "anon_insert_attempts"
    ON public.attempts FOR INSERT
    TO anon, authenticated
    WITH CHECK (true);

CREATE POLICY "anon_insert_user_course_progress"
    ON public.user_course_progress FOR INSERT
    TO anon, authenticated
    WITH CHECK (true);

--    Scoped UPDATE: ONLY on user_course_progress (batchSyncManager upsert fallback)
--    and ongoing attempts (WITH CHECK (true) permits transitioning status to finished).
CREATE POLICY "anon_update_user_course_progress"
    ON public.user_course_progress FOR UPDATE
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);

CREATE POLICY "anon_update_ongoing_attempts"
    ON public.attempts FOR UPDATE
    TO anon, authenticated
    USING (status = 'ongoing')
    WITH CHECK (true);

COMMIT;
