import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function toUuid(id) {
  if (!id) return crypto.randomUUID();
  const str = String(id).trim();
  if (UUID_RE.test(str)) return str.toLowerCase();
  const hash = crypto.createHash('sha1').update(`exaprep-local-migration:${str}`).digest();
  hash[6] = (hash[6] & 0x0f) | 0x50;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.toString('hex').slice(0, 32);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function dedupeByKey(rows, getKey) {
  const map = new Map();
  for (const row of rows) {
    map.set(getKey(row), row);
  }
  return Array.from(map.values());
}

async function upsertBatch(supabase, table, rows, onConflict = 'id') {
  if (!rows.length) {
    console.log(`[SKIP] ${table}: 0 rows`);
    return;
  }
  const chunkSize = 100;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const { error } = await supabase.from(table).upsert(chunk, { onConflict });
    if (error) {
      throw new Error(`Upsert failed on '${table}' (batch ${i / chunkSize + 1}): ${error.message}`);
    }
  }
  console.log(`[OK]   ${table}: ${rows.length} rows migrated`);
}

async function main() {
  const rootDir = process.cwd();
  loadEnvFile(path.join(rootDir, '.env.local'));

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const apiKey = serviceKey || anonKey;

  if (!supabaseUrl || !apiKey) {
    console.error('Missing NEXT_PUBLIC_SUPABASE_URL or API key in .env.local');
    process.exit(1);
  }

  console.log(`Connecting to Supabase using ${serviceKey ? 'SECRET / SERVICE_ROLE key' : 'ANON / PUBLISHABLE key'}...`);
  const supabase = createClient(supabaseUrl, apiKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const dbPath = process.env.LOCAL_DB_PATH
    ? (path.isAbsolute(process.env.LOCAL_DB_PATH)
        ? process.env.LOCAL_DB_PATH
        : path.join(rootDir, process.env.LOCAL_DB_PATH))
    : path.join(rootDir, 'data', 'lexe-local.json');

  const resolvedDbPath = fs.existsSync(dbPath) && fs.statSync(dbPath).isDirectory()
    ? path.join(dbPath, 'lexe-local.json')
    : dbPath;

  if (!fs.existsSync(resolvedDbPath)) {
    console.error(`Local DB file not found: ${resolvedDbPath}`);
    process.exit(1);
  }

  const raw = JSON.parse(fs.readFileSync(resolvedDbPath, 'utf8'));
  const now = new Date().toISOString();

  // Extract any nested course entities in case courses[] holds nested categories
  const extraCategories = [];
  const extraChapters = [];
  const extraSubchapters = [];
  const extraMaterials = [];
  const extraExercises = [];
  const extraQuizzes = [];

  for (const c of raw.courses || []) {
    for (const cat of c.categories || []) {
      extraCategories.push({ ...cat, course_id: c.id });
      for (const ch of cat.chapters || []) {
        extraChapters.push({ ...ch, category_id: cat.id });
        for (const s of ch.subchapters || []) {
          extraSubchapters.push({ ...s, chapter_id: ch.id });
          for (const m of s.materials || []) extraMaterials.push({ ...m, subchapter_id: s.id });
          for (const ex of s.exercises || []) extraExercises.push({ ...ex, subchapter_id: s.id });
          for (const qz of s.quizzes || []) extraQuizzes.push({ ...qz, subchapter_id: s.id });
        }
      }
    }
  }

  const students = dedupeByKey(
    (raw.students || []).map((s) => ({
      id: String(s.id),
      name: s.name,
      birthday: s.birthday ?? null,
      avatar_url: s.avatar_url ?? null,
      created_at: s.created_at || now,
    })),
    (r) => r.id
  );
  const studentIds = new Set(students.map((s) => s.id));

  const tests = dedupeByKey(
    (raw.tests || []).map((t) => ({
      id: toUuid(t.id),
      title: t.title,
      description: t.description ?? null,
      raw_markdown: t.raw_markdown || '',
      duration_minutes: Number(t.duration_minutes ?? 60),
      start_at: t.start_at ?? null,
      end_at: t.end_at ?? null,
      passing_grade: Number(t.passing_grade ?? 70),
      show_answer: t.show_answer ?? true,
      immediate_feedback: t.immediate_feedback ?? false,
      enable_tip_penalty: t.enable_tip_penalty ?? false,
      penalty_theory_config: t.penalty_theory_config ?? '10, 15, 20, 22',
      penalty_practice_config: t.penalty_practice_config ?? '15, 20, 25, 28',
      correct_answers: t.correct_answers ?? {},
      created_by: t.created_by ?? null,
      created_at: t.created_at || now,
    })),
    (r) => r.id
  );
  const testIds = new Set(tests.map((t) => t.id));

  const questions = dedupeByKey(
    (raw.questions || []).map((q) => ({
      id: toUuid(q.id),
      stimulus_id: q.stimulus_id ?? null,
      chain_index: q.chain_index ?? null,
      body: q.body || '',
      type: q.type || 'MCQ',
      labels: q.labels ?? {},
      created_at: q.created_at || now,
    })),
    (r) => r.id
  );

  const courses = dedupeByKey(
    (raw.courses || []).map((c) => {
      const mergedLabels = {
        ...(c.labels && typeof c.labels === 'object' ? c.labels : {}),
        ...(c.slug ? { slug: c.slug } : {}),
        ...(c.level ? { level: c.level } : {}),
        ...(c.tags ? { tags: c.tags } : {}),
        ...(c.estimated_hours !== undefined ? { estimated_hours: c.estimated_hours } : {}),
      };
      return {
        id: toUuid(c.id),
        title: c.title,
        description: c.description ?? null,
        cover_url: c.cover_url ?? null,
        labels: mergedLabels,
        created_at: c.created_at || now,
      };
    }),
    (r) => r.id
  );
  const courseIds = new Set(courses.map((c) => c.id));

  const courseCategories = dedupeByKey(
    [...(raw.course_categories || []), ...extraCategories]
      .map((cat) => ({
        id: toUuid(cat.id),
        course_id: toUuid(cat.course_id),
        title: cat.title,
        order_index: Number(cat.order_index ?? 0),
        created_at: cat.created_at || now,
      }))
      .filter((cat) => courseIds.has(cat.course_id)),
    (r) => r.id
  );
  const categoryIds = new Set(courseCategories.map((c) => c.id));

  const courseChapters = dedupeByKey(
    [...(raw.course_chapters || []), ...extraChapters]
      .map((ch) => ({
        id: toUuid(ch.id),
        category_id: toUuid(ch.category_id),
        title: ch.title,
        order_index: Number(ch.order_index ?? 0),
        created_at: ch.created_at || now,
      }))
      .filter((ch) => categoryIds.has(ch.category_id)),
    (r) => r.id
  );
  const chapterIds = new Set(courseChapters.map((c) => c.id));

  const courseSubchapters = dedupeByKey(
    [...(raw.course_subchapters || []), ...extraSubchapters]
      .map((s) => ({
        id: toUuid(s.id),
        chapter_id: toUuid(s.chapter_id),
        title: s.title,
        order_index: Number(s.order_index ?? 0),
        created_at: s.created_at || now,
      }))
      .filter((s) => chapterIds.has(s.chapter_id)),
    (r) => r.id
  );
  const subchapterIds = new Set(courseSubchapters.map((s) => s.id));

  const courseMaterials = dedupeByKey(
    [...(raw.course_materials || []), ...extraMaterials]
      .map((m) => ({
        id: toUuid(m.id),
        subchapter_id: toUuid(m.subchapter_id),
        title: m.title,
        content: m.content || '',
        order_index: Number(m.order_index ?? 0),
        created_at: m.created_at || now,
      }))
      .filter((m) => subchapterIds.has(m.subchapter_id)),
    (r) => r.id
  );

  const courseExercises = dedupeByKey(
    [...(raw.course_exercises || []), ...extraExercises]
      .map((ex) => ({
        id: toUuid(ex.id),
        subchapter_id: toUuid(ex.subchapter_id),
        title: ex.title,
        material_content: ex.material_content ?? null,
        question_ids: Array.isArray(ex.question_ids) ? ex.question_ids.map(toUuid) : [],
        order_index: Number(ex.order_index ?? 0),
        created_at: ex.created_at || now,
      }))
      .filter((ex) => subchapterIds.has(ex.subchapter_id)),
    (r) => r.id
  );

  const courseQuizzes = dedupeByKey(
    [...(raw.course_quizzes || []), ...extraQuizzes]
      .map((qz) => ({
        id: toUuid(qz.id),
        subchapter_id: toUuid(qz.subchapter_id),
        title: qz.title,
        question_ids: Array.isArray(qz.question_ids) ? qz.question_ids.map(toUuid) : [],
        passing_score: Number(qz.passing_score ?? 70),
        order_index: Number(qz.order_index ?? 0),
        created_at: qz.created_at || now,
      }))
      .filter((qz) => subchapterIds.has(qz.subchapter_id)),
    (r) => r.id
  );

  const attempts = dedupeByKey(
    (raw.attempts || [])
      .map((a) => ({
        id: toUuid(a.id),
        test_id: toUuid(a.test_id),
        student_id: String(a.student_id),
        responses: a.responses ?? {},
        tips_used: a.tips_used ?? {},
        score: Number(a.score ?? 0),
        status: a.status || 'ongoing',
        started_at: a.started_at || a.created_at || now,
        finished_at: a.finished_at ?? null,
        violation_count: Number(a.violation_count ?? 0),
        offline_sync_at: a.offline_sync_at ?? null,
      }))
      .filter((a) => testIds.has(a.test_id) && studentIds.has(a.student_id)),
    (r) => r.id
  );

  const courseEnrollments = dedupeByKey(
    (raw.course_enrollments || [])
      .map((en) => ({
        id: toUuid(en.id),
        user_id: String(en.user_id),
        course_id: toUuid(en.course_id),
        status: en.status || 'active',
        policy: en.policy || 'mandatory',
        assigned_at: en.assigned_at || now,
        due_date: en.due_date ?? null,
        completed_at: en.completed_at ?? null,
        progress_pct: Number(en.progress_pct ?? 0),
      }))
      .filter((en) => studentIds.has(en.user_id) && courseIds.has(en.course_id)),
    (r) => `${r.user_id}::${r.course_id}`
  );

  const userCourseProgress = dedupeByKey(
    (raw.user_course_progress || [])
      .map((p) => {
        const mappedExerciseScores = {};
        if (p.exercise_scores && typeof p.exercise_scores === 'object') {
          for (const [k, v] of Object.entries(p.exercise_scores)) {
            mappedExerciseScores[toUuid(k)] = v;
          }
        }
        const mappedQuizScores = {};
        if (p.quiz_scores && typeof p.quiz_scores === 'object') {
          for (const [k, v] of Object.entries(p.quiz_scores)) {
            mappedQuizScores[toUuid(k)] = v;
          }
        }
        return {
          id: toUuid(p.id),
          user_id: String(p.user_id),
          course_id: toUuid(p.course_id),
          completed_materials: Array.isArray(p.completed_materials) ? p.completed_materials.map(toUuid) : [],
          exercise_scores: mappedExerciseScores,
          quiz_scores: mappedQuizScores,
          overall_progress: Number(p.overall_progress ?? 0),
          updated_at: p.updated_at || p.created_at || now,
        };
      })
      .filter((p) => studentIds.has(p.user_id) && courseIds.has(p.course_id)),
    (r) => `${r.user_id}::${r.course_id}`
  );

  await upsertBatch(supabase, 'students', students, 'id');
  await upsertBatch(supabase, 'tests', tests, 'id');
  await upsertBatch(supabase, 'questions', questions, 'id');
  await upsertBatch(supabase, 'courses', courses, 'id');
  await upsertBatch(supabase, 'course_categories', courseCategories, 'id');
  await upsertBatch(supabase, 'course_chapters', courseChapters, 'id');
  await upsertBatch(supabase, 'course_subchapters', courseSubchapters, 'id');
  await upsertBatch(supabase, 'course_materials', courseMaterials, 'id');
  await upsertBatch(supabase, 'course_exercises', courseExercises, 'id');
  await upsertBatch(supabase, 'course_quizzes', courseQuizzes, 'id');
  await upsertBatch(supabase, 'attempts', attempts, 'id');
  await upsertBatch(supabase, 'course_enrollments', courseEnrollments, 'user_id,course_id');
  await upsertBatch(supabase, 'user_course_progress', userCourseProgress, 'user_id,course_id');

  console.log('\nMigration completed successfully!');
}

main().catch((err) => {
  console.error('\nMigration failed:', err.message || err);
  process.exit(1);
});
