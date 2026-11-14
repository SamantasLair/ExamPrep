// Smart-parser types

export type ChartType = 'BAR' | 'LINE' | 'PIE';

export interface SplitBlockPayload {
  leftBlocks: ContentBlock[];
  rightBlocks: ContentBlock[];
  ratio?: '50:50' | '60:40' | '40:60' | '70:30';
}

export interface SimulationBlockPayload {
  simulationType: 'anime' | 'phet' | 'geogebra' | 'desmos' | 'interactive' | 'custom' | 'math-motion';
  title?: string;
  config?: Record<string, unknown>;
  ariaDescription?: string;
}

export interface CoursePageStep {
  pageIndex: number;
  pageTitle?: string;
  rawMarkdown: string;
  blocks: ContentBlock[];
  estimatedMinutes: number;
}

export interface ContentBlock {
  type: 'text' | 'math-inline' | 'math-block' | 'chart' | 'image' | 'code-block' | 'diagram' | 'callout' | 'split' | 'simulation';
  content: string;
  language?: string;
  altText?: string;
  chartType?: ChartType;
  chartData?: { labels: string[]; datasets: { label?: string; data: number[] }[] };
  diagramType?: 'functionPlot' | 'geometry' | '3d';
  diagramConfig?: Record<string, unknown>;
  calloutType?: 'NOTE' | 'TIP' | 'WARNING' | 'IMPORTANT' | 'CAUTION';
  calloutTitle?: string;
  calloutBlocks?: ContentBlock[];
  splitData?: SplitBlockPayload;
  simulationData?: SimulationBlockPayload;
}

export interface Option {
  key: string;
  body: ContentBlock[];
}

export interface Tip {
  type: 'THEORY' | 'PRACTICE';
  content: ContentBlock[];
}

export interface Question {
  id: string | number; // Updated to support UUIDs from DB
  stimulus_id?: string; // Links to Case Study
  stimulus_content?: string; // Markdown content of the Case Study
  chain_index?: number; // Ordering for chain questions
  type: 'MCQ' | 'ESSAY' | 'MULTI' | 'MATCHING' | 'FILL_BLANK';
  labels?: string[]; // E.g., ['OSN', 'Kelas 5', 'Matematika']
  body: ContentBlock[];
  options?: Option[];
  correctAnswer?: string;
  discussion?: ContentBlock[];
  tips?: Tip[];
}

export interface ExamRunnerProps {
  testTitle?: string;
  questions: Question[];
  durationMinutes: number;
  examId: string;
  studentId?: string;
  onSubmit: (answers: Record<string, string>, score: number, tipsUsedData: Record<string, { theory: number; practice: number }>, violations: number, startedAt?: number) => void;
  immediateFeedback?: boolean;
  enableTipPenalty?: boolean;
  penaltyTheoryConfig?: string;
  penaltyPracticeConfig?: string;
}

// Database row types

export interface TestRow {
  id: string;
  title: string;
  description: string | null;
  raw_markdown: string; // Restored as single source of truth for the Editor
  duration_minutes: number;
  start_at: string | null;
  end_at: string | null;
  passing_grade: number;
  show_answer: boolean;
  immediate_feedback?: boolean;
  enable_tip_penalty?: boolean;
  penalty_theory_config?: string;
  penalty_practice_config?: string;
  created_by: string | null;
  created_at: string;
}

export interface StimulusRow {
  id: string;
  content: string; // Markdown content for case study
}

export interface QuestionRow {
  id: string;
  stimulus_id: string | null;
  chain_index: number | null;
  body: string; // Markdown specific to this question
  type: 'MCQ' | 'ESSAY' | 'MULTI' | 'MATCHING' | 'FILL_BLANK';
  labels: Record<string, string[]>; // e.g. { difficulty: ['OSN'], age: ['Kelas 5'] }
  created_at: string;
}

export interface TestQuestionsRow {
  test_id: string;
  question_id: string;
  order: number;
}

export interface AttemptRow {
  id: string;
  test_id: string;
  student_id: string | null;
  user_id?: string;
  responses: Record<string, string>;
  tips_used?: Record<string, { theory: number; practice: number }>;
  score: number;
  status: 'ongoing' | 'finished' | 'in_progress';
  started_at?: string;
  finished_at: string | null;
  violation_count?: number;
  offline_sync_at?: string;
}

export interface StudentRow {
  id: string; // Ex: SMA-001
  name: string;
  birthday: string | null;
  avatar_url: string | null;
  created_at: string;
}

// Course system types

export type CourseLevel = 'SD' | 'SMP' | 'SMA' | 'UTBK' | 'OLIMPIADE' | 'UMUM' | 'KULIAH';

export interface CourseLearningSettings {
  retryPolicy: 'best_attempt' | 'latest_attempt' | 'average';
  gatingPolicy: 'strict_linear' | 'open' | 'advisory';
  passingGrade: number; // default: 70
  readDwellSeconds?: number; // default: 30
  minScrollDepthPct?: number; // default: 80
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  description: string;
  cover_url?: string;
  level: CourseLevel;
  tags: string[];
  estimated_hours: number;
  created_at: string;
  updated_at: string;
  categories?: CourseCategory[];
  settings?: CourseLearningSettings;
}

export interface CourseCategory {
  id: string;
  course_id: string;
  title: string;
  description?: string;
  order_index: number;
  chapters?: CourseChapter[];
}

export interface CourseChapter {
  id: string;
  category_id: string;
  title: string;
  description?: string;
  order_index: number;
  subchapters?: CourseSubChapter[];
}

export interface CourseSubChapter {
  id: string;
  chapter_id: string;
  title: string;
  description?: string;
  order_index: number;
  materials?: CourseMaterial[];
  exercises?: CourseExercise[];
  quizzes?: CourseQuiz[];
}

export interface CourseMaterial {
  id: string;
  subchapter_id: string;
  title: string;
  content: string;
  order_index: number;
  estimated_read_minutes?: number;
}

export interface CourseExercise {
  id: string;
  subchapter_id: string;
  title: string;
  material_content?: string;
  question_ids: string[];
  questions?: Question[];
  order_index: number;
}

export interface CourseQuiz {
  id: string;
  subchapter_id: string;
  title: string;
  question_ids: string[];
  questions?: Question[];
  passing_score: number;
  order_index: number;
}

export type CourseDeltaType =
  | 'MATERIAL_READ'
  | 'MATERIAL_UNREAD'
  | 'EXERCISE_ANSWER'
  | 'EXERCISE_SUBMITTED'
  | 'QUIZ_SUBMIT'
  | 'material_read'
  | 'material_unread'
  | 'exercise_answer'
  | 'exercise_submitted'
  | 'quiz_submit';

export interface CourseDeltaPayload {
  userId?: string;
  courseId?: string;
  entityId?: string;
  type?: CourseDeltaType;
  entityType?: CourseDeltaType;
  score?: number;
  payload?: unknown;
  timestamp?: number;
  [key: string]: unknown;
}

export interface UserCourseProgress {
  id: string;
  user_id: string;
  course_id: string;
  completed_materials: string[];
  exercise_scores: Record<string, number>;
  quiz_scores: Record<string, number>;
  overall_progress: number;
  updated_at: string;
}

export interface CourseEnrollment {
  id: string;
  user_id: string; // ID Siswa, misal 'SMA-001'
  course_id: string; // UUID Kursus
  status: 'active' | 'completed' | 'suspended';
  policy: 'mandatory' | 'elective';
  assigned_at: string;
  due_date?: string | null;
  completed_at?: string | null;
  progress_pct?: number;
  course?: Course;
  student?: StudentRow;
}

