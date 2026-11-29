-- ==============================================================================
-- ExamPreparer: P2 Lock Answer Keys & Server-Mediated Attempts RLS Migration
-- Idempotent migration: safe to re-run without side effects.
-- ==============================================================================

BEGIN;

-- 1. Revoke direct client writes on public.attempts (server-mediated via /api/exam/submit)
--    SELECT remains granted to anon, authenticated for / and /student/[id].
DROP POLICY IF EXISTS "anon_insert_attempts" ON public.attempts;
DROP POLICY IF EXISTS "anon_update_ongoing_attempts" ON public.attempts;
DROP POLICY IF EXISTS "strict_insert_attempts" ON public.attempts;
DROP POLICY IF EXISTS "strict_update_attempts_ongoing" ON public.attempts;

REVOKE INSERT, UPDATE, DELETE ON public.attempts FROM anon, authenticated;

-- 2. Lock answer-bearing columns (raw_markdown, correct_answers) on public.tests
REVOKE SELECT ON public.tests FROM anon, authenticated;

GRANT SELECT (
    id,
    title,
    description,
    duration_minutes,
    start_at,
    end_at,
    passing_grade,
    show_answer,
    enable_proctoring,
    immediate_feedback,
    enable_tip_penalty,
    penalty_theory_config,
    penalty_practice_config,
    created_by,
    created_at
) ON public.tests TO anon, authenticated;

-- 3. Lock public.questions (admin reads/writes go via server routes / service_role)
REVOKE SELECT ON public.questions FROM anon, authenticated;

COMMIT;

-- 4. Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
