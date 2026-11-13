import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { mockSupabaseClient, resetMockData } from '../src/lib/mockSupabase';
import {
  db,
  saveCourseEnrollmentsLocal,
  getCourseEnrollmentsLocal,
  type CourseEnrollmentRecord,
} from '../src/lib/db';
import type { Course, CourseEnrollment } from '../src/lib/types';

describe('Course Admin & Assignment Test Suite (Worker 4.1)', () => {
  beforeEach(async () => {
    resetMockData();
    await db.courseEnrollments.clear();
  });

  /* ==============================================================================
   * Test 1: Pembuatan kursus baru & mutasi metadata (title, slug, level, tags, hours)
   * ============================================================================== */
  it('1. should create a new course and mutate metadata in mock storage correctly', async () => {
    const newCoursePayload: Partial<Course> = {
      id: 'course-fis-01',
      title: 'Fisika Kuantum Dasar',
      slug: 'fisika-kuantum-dasar',
      description: 'Pengenalan mekanika gelombang dan fungsi Schrödinger.',
      level: 'SMA',
      tags: ['Fisika', 'Sains', 'UTBK'],
      estimated_hours: 8,
      categories: [],
    };

    // Insert course
    const { data: created, error: createError } = await mockSupabaseClient
      .from('courses')
      .insert(newCoursePayload)
      .select()
      .single();

    expect(createError).toBeNull();
    expect(created).toBeDefined();
    expect(created.id).toBe('course-fis-01');
    expect(created.title).toBe('Fisika Kuantum Dasar');
    expect(created.slug).toBe('fisika-kuantum-dasar');
    expect(created.level).toBe('SMA');
    expect(created.tags).toEqual(['Fisika', 'Sains', 'UTBK']);
    expect(created.estimated_hours).toBe(8);

    // Mutasi metadata (update title, slug, level, tags, hours)
    const updatedMetadata = {
      title: 'Fisika Kuantum Lanjut & Relativitas Khusus',
      slug: 'fisika-kuantum-lanjut',
      level: 'KULIAH' as const,
      tags: ['Fisika Modern', 'Relativitas', 'Olimpiade'],
      estimated_hours: 14,
    };

    const { error: updateError } = await mockSupabaseClient
      .from('courses')
      .update(updatedMetadata)
      .eq('id', 'course-fis-01');

    expect(updateError).toBeNull();

    // Verifikasi data di mock storage
    const { data: fetched, error: fetchError } = await mockSupabaseClient
      .from('courses')
      .select('*')
      .eq('id', 'course-fis-01')
      .single();

    expect(fetchError).toBeNull();
    expect(fetched).toBeDefined();
    expect(fetched.id).toBe('course-fis-01');
    expect(fetched.title).toBe('Fisika Kuantum Lanjut & Relativitas Khusus');
    expect(fetched.slug).toBe('fisika-kuantum-lanjut');
    expect(fetched.level).toBe('KULIAH');
    expect(fetched.tags).toEqual(['Fisika Modern', 'Relativitas', 'Olimpiade']);
    expect(fetched.estimated_hours).toBe(14);
  });

  /* ==============================================================================
   * Test 2: Penugasan siswa unik (assign 'SMA-001' ke kursus 'mandatory' dengan due date)
   * ============================================================================== */
  it('2. should assign unique student (SMA-001) to course with mandatory policy and due date in course_enrollments', async () => {
    const dueDate = '2026-04-15T23:59:59.000Z';
    const assignmentPayload = {
      id: 'enroll-sma001-geom01',
      user_id: 'SMA-001',
      course_id: 'course-geom-01',
      status: 'active' as const,
      policy: 'mandatory' as const,
      due_date: dueDate,
      assigned_at: new Date().toISOString(),
      progress_pct: 0,
    };

    const { data: inserted, error: insertError } = await mockSupabaseClient
      .from('course_enrollments')
      .upsert(assignmentPayload, { onConflict: 'user_id,course_id' });

    expect(insertError).toBeNull();
    expect(inserted).toBeDefined();

    // Verifikasi query spesifik dari mockSupabase
    const { data: record, error: selectError } = await mockSupabaseClient
      .from('course_enrollments')
      .select('*')
      .eq('user_id', 'SMA-001')
      .eq('course_id', 'course-geom-01')
      .single();

    expect(selectError).toBeNull();
    expect(record).toBeDefined();
    expect(record.user_id).toBe('SMA-001');
    expect(record.course_id).toBe('course-geom-01');
    expect(record.policy).toBe('mandatory');
    expect(record.status).toBe('active');
    expect(record.due_date).toBe(dueDate);
    expect(record.progress_pct).toBe(0);
  });

  /* ==============================================================================
   * Test 3: Isolasi enrollment antarsiswa: Siswa A memiliki kursus wajib yang
   *         tidak terlihat oleh Siswa B kecuali jika di-assign juga.
   * ============================================================================== */
  it('3. should enforce strict student enrollment isolation between Student A and Student B', async () => {
    const studentA = 'SMA-001';
    const studentB = 'SMA-002';
    const courseMandatoryA = 'course-snbt-special-a';

    // Siswa A di-assign ke kursus wajib khusus
    await mockSupabaseClient.from('course_enrollments').upsert([
      {
        id: `enroll-${studentA}-${courseMandatoryA}`,
        user_id: studentA,
        course_id: courseMandatoryA,
        status: 'active',
        policy: 'mandatory',
        assigned_at: new Date().toISOString(),
        due_date: '2026-05-01T00:00:00.000Z',
        progress_pct: 0,
      },
    ]);

    // Siswa A query enrollments miliknya
    const { data: enrollmentsA } = await mockSupabaseClient
      .from('course_enrollments')
      .select('*')
      .eq('user_id', studentA);

    expect(enrollmentsA).toBeDefined();
    const hasCourseForA = enrollmentsA.some(
      (e: CourseEnrollment) => e.course_id === courseMandatoryA
    );
    expect(hasCourseForA).toBe(true);

    // Siswa B query enrollments miliknya
    const { data: enrollmentsB } = await mockSupabaseClient
      .from('course_enrollments')
      .select('*')
      .eq('user_id', studentB);

    expect(enrollmentsB).toBeDefined();
    const hasCourseForBBefore = enrollmentsB.some(
      (e: CourseEnrollment) => e.course_id === courseMandatoryA
    );
    // Kursus tidak boleh terlihat oleh Siswa B
    expect(hasCourseForBBefore).toBe(false);

    // Sekarang assign Siswa B ke kursus yang sama
    await mockSupabaseClient.from('course_enrollments').upsert([
      {
        id: `enroll-${studentB}-${courseMandatoryA}`,
        user_id: studentB,
        course_id: courseMandatoryA,
        status: 'active',
        policy: 'mandatory',
        assigned_at: new Date().toISOString(),
        due_date: '2026-05-01T00:00:00.000Z',
        progress_pct: 0,
      },
    ]);

    // Verifikasi setelah di-assign, Siswa B sekarang dapat melihatnya
    const { data: enrollmentsBAfter } = await mockSupabaseClient
      .from('course_enrollments')
      .select('*')
      .eq('user_id', studentB);

    const hasCourseForBAfter = enrollmentsBAfter.some(
      (e: CourseEnrollment) => e.course_id === courseMandatoryA
    );
    expect(hasCourseForBAfter).toBe(true);
  });

  /* ==============================================================================
   * Test 4: Verifikasi status policy ('mandatory' vs 'elective') dan transisi status ('active' -> 'completed')
   * ============================================================================== */
  it('4. should verify policy distinction (mandatory vs elective) and status transition (active -> completed)', async () => {
    const enrollments = [
      {
        id: 'enroll-pol-01',
        user_id: 'SMA-003',
        course_id: 'course-wajib-01',
        status: 'active' as const,
        policy: 'mandatory' as const,
        assigned_at: '2026-03-01T00:00:00.000Z',
        due_date: '2026-03-31T00:00:00.000Z',
        completed_at: null,
        progress_pct: 30,
      },
      {
        id: 'enroll-pol-02',
        user_id: 'SMA-003',
        course_id: 'course-pilihan-01',
        status: 'active' as const,
        policy: 'elective' as const,
        assigned_at: '2026-03-01T00:00:00.000Z',
        due_date: null,
        completed_at: null,
        progress_pct: 0,
      },
    ];

    await mockSupabaseClient.from('course_enrollments').upsert(enrollments);

    // Verifikasi pembedaan policy
    const { data: student3Enrollments } = await mockSupabaseClient
      .from('course_enrollments')
      .select('*')
      .eq('user_id', 'SMA-003');

    const mandatoryList = student3Enrollments.filter((e: any) => e.policy === 'mandatory');
    const electiveList = student3Enrollments.filter((e: any) => e.policy === 'elective');

    expect(mandatoryList.length).toBe(1);
    expect(mandatoryList[0].course_id).toBe('course-wajib-01');
    expect(electiveList.length).toBe(1);
    expect(electiveList[0].course_id).toBe('course-pilihan-01');

    // Transisi status: Siswa menyelesaikan kursus wajib ('active' -> 'completed')
    const completedTimestamp = new Date().toISOString();
    const { error: transitionError } = await mockSupabaseClient
      .from('course_enrollments')
      .update({
        status: 'completed',
        progress_pct: 100,
        completed_at: completedTimestamp,
      })
      .eq('id', 'enroll-pol-01');

    expect(transitionError).toBeNull();

    // Verifikasi mutasi status & timestamp selesai
    const { data: completedEnrollment } = await mockSupabaseClient
      .from('course_enrollments')
      .select('*')
      .eq('id', 'enroll-pol-01')
      .single();

    expect(completedEnrollment.status).toBe('completed');
    expect(completedEnrollment.progress_pct).toBe(100);
    expect(completedEnrollment.completed_at).toBe(completedTimestamp);

    // Kursus elektif tetap active
    const { data: electiveEnrollment } = await mockSupabaseClient
      .from('course_enrollments')
      .select('*')
      .eq('id', 'enroll-pol-02')
      .single();

    expect(electiveEnrollment.status).toBe('active');
    expect(electiveEnrollment.progress_pct).toBe(0);
    expect(electiveEnrollment.completed_at).toBeNull();
  });

  /* ==============================================================================
   * Test 5: Verifikasi Dexie cache offline helper saveCourseEnrollmentsLocal & getCourseEnrollmentsLocal
   * ============================================================================== */
  it('5. should verify Dexie cache offline helpers saveCourseEnrollmentsLocal and getCourseEnrollmentsLocal', async () => {
    const sampleEnrollments: CourseEnrollmentRecord[] = [
      {
        id: 'dexie-enroll-001',
        userId: 'SMA-004',
        courseId: 'course-geom-01',
        status: 'active',
        policy: 'mandatory',
        assignedAt: '2026-03-20T08:00:00.000Z',
        dueDate: '2026-03-27T08:00:00.000Z',
        completedAt: null,
        progressPct: 45,
        courseTitle: 'Geometri Analitik Tiga Dimensi',
      },
      {
        id: 'dexie-enroll-002',
        userId: 'SMA-004',
        courseId: 'course-alj-01',
        status: 'completed',
        policy: 'elective',
        assignedAt: '2026-03-10T08:00:00.000Z',
        dueDate: null,
        completedAt: '2026-03-18T14:00:00.000Z',
        progressPct: 100,
        courseTitle: 'Aljabar Linear & Matriks',
      },
      {
        id: 'dexie-enroll-003',
        userId: 'SMA-001',
        courseId: 'course-stat-01',
        status: 'active',
        policy: 'mandatory',
        assignedAt: '2026-03-20T08:00:00.000Z',
        dueDate: '2026-04-01T00:00:00.000Z',
        completedAt: null,
        progressPct: 10,
        courseTitle: 'Statistika Inferensial',
      },
    ];

    // Simpan ke Dexie menggunakan helper
    await saveCourseEnrollmentsLocal(sampleEnrollments);

    // Ambil cache offline untuk SMA-004
    const cachedSMA004 = await getCourseEnrollmentsLocal('SMA-004');
    expect(cachedSMA004).toBeDefined();
    expect(cachedSMA004.length).toBe(2);

    const mandatory = cachedSMA004.find((c) => c.policy === 'mandatory');
    const elective = cachedSMA004.find((c) => c.policy === 'elective');

    expect(mandatory).toBeDefined();
    expect(mandatory?.courseId).toBe('course-geom-01');
    expect(mandatory?.status).toBe('active');
    expect(mandatory?.progressPct).toBe(45);
    expect(mandatory?.courseTitle).toBe('Geometri Analitik Tiga Dimensi');

    expect(elective).toBeDefined();
    expect(elective?.courseId).toBe('course-alj-01');
    expect(elective?.status).toBe('completed');
    expect(elective?.progressPct).toBe(100);

    // Ambil cache offline untuk SMA-001
    const cachedSMA001 = await getCourseEnrollmentsLocal('SMA-001');
    expect(cachedSMA001).toBeDefined();
    expect(cachedSMA001.length).toBe(1);
    expect(cachedSMA001[0].courseId).toBe('course-stat-01');

    // Pastikan user tanpa enrollment mengembalikan array kosong
    const cachedEmpty = await getCourseEnrollmentsLocal('SMA-999');
    expect(cachedEmpty).toEqual([]);

    // Verifikasi bulk update / idempotency saat data enrollment lokal diperbarui
    const updatedSMA004: CourseEnrollmentRecord[] = [
      {
        ...mandatory!,
        status: 'completed',
        progressPct: 100,
        completedAt: '2026-03-25T10:00:00.000Z',
      },
    ];
    await saveCourseEnrollmentsLocal(updatedSMA004);

    const reFetchedSMA004 = await getCourseEnrollmentsLocal('SMA-004');
    expect(reFetchedSMA004.length).toBe(2);
    const updatedMandatory = reFetchedSMA004.find((c) => c.id === 'dexie-enroll-001');
    expect(updatedMandatory?.status).toBe('completed');
    expect(updatedMandatory?.progressPct).toBe(100);
  });
});
