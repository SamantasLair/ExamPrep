'use client';

import { useParams, useRouter } from 'next/navigation';
import { useStudentDashboardVM } from '@/viewmodels/useStudentDashboardVM';
import dynamic from 'next/dynamic';
import { StudentSidebar } from '@/components/student/portal/StudentSidebar';
import { StudentTopHeader } from '@/components/student/portal/StudentTopHeader';
import { StudentAttemptHistory } from '@/components/student/StudentAttemptHistory';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TrendingUp, Calendar, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { CourseBento } from '@/components/student/CourseBento';

const StudentTrendChart = dynamic(
  () => import('@/components/student/StudentTrendChart').then((mod) => mod.StudentTrendChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-[340px] w-full flex flex-col items-center justify-center bg-[#F1EFEA] rounded-xl animate-pulse">
        <span className="text-xs text-zinc-500 font-sans">Memuat tren belajar...</span>
      </div>
    ),
  }
);

export default function StudentDashboardPage() {
  const params = useParams();
  const studentId = params.id as string;
  const router = useRouter();
  const { student, attempts, loading, error } = useStudentDashboardVM(studentId);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#F8F7F4]">
        <div className="animate-pulse text-zinc-500 font-sans text-xs">Memuat Data Portofolio...</div>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 bg-[#F8F7F4]">
        <p className="text-red-700 font-serif font-bold text-lg">{error || 'Siswa tidak ditemukan'}</p>
        <Button onClick={() => router.push('/')} variant="outline" className="border-[#E6E4DD] text-zinc-700 hover:bg-[#F1EFEA] rounded-lg">
          Kembali ke Beranda
        </Button>
      </div>
    );
  }

  const chartData = attempts.map((a, idx) => ({
    name: `Ujian ${idx + 1}`,
    attempt: `Ujian ${idx + 1}`,
    label: a.tests?.title || 'Unknown',
    score: a.score,
    testName: a.tests?.title || 'Unknown',
    date: a.finished_at ? new Date(a.finished_at).toLocaleDateString('id-ID') : 'N/A'
  }));

  const averageScore = attempts.length > 0
    ? Math.round(attempts.reduce((acc, curr) => acc + curr.score, 0) / attempts.length)
    : 0;

  return (
    <div className="flex h-screen w-full bg-[#F8F7F4] text-zinc-900 font-sans overflow-hidden">
      <StudentSidebar
        studentId={studentId}
        activeNav="analisis"
        className="hidden lg:flex"
      />

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Unified 56px Header Anchor: <header className="h-14"> */}
        <StudentTopHeader
          activeSectionLabel="Analisis Rapor"
          studentName={student.name}
          studentId={student.id}
        />

        <main className="flex-1 overflow-y-auto px-6 py-6 md:px-8 md:py-8 space-y-6 custom-scrollbar">
          <div className="space-y-1">
            <h1 className="font-serif text-2xl font-bold tracking-tight text-zinc-900">
              Analisis Rapor & Portofolio Akademik
            </h1>
            <p className="text-xs text-zinc-600 mt-1">
              Evaluasi capaian skor IRT, riwayat pengerjaan simulasi, dan progres ketuntasan materi.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <Card className="shadow-2xs border border-[#E6E4DD] bg-white rounded-xl">
                  <CardContent className="p-4 flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-[#E6F2EC] flex items-center justify-center text-[#1F5138] shrink-0">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] text-zinc-500 font-semibold uppercase tracking-wider truncate">Ujian Selesai</p>
                      <p className="text-xl font-mono font-bold tabular-nums leading-tight text-zinc-900">{attempts.length}</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-2xs border border-[#E6E4DD] bg-white rounded-xl">
                  <CardContent className="p-4 flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-[#E6F2EC] flex items-center justify-center text-[#1F5138] shrink-0">
                      <TrendingUp className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] text-zinc-500 font-semibold uppercase tracking-wider truncate">Rata-Rata Skor</p>
                      <p className="text-xl font-mono font-bold tabular-nums leading-tight text-zinc-900">{averageScore}</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-2xs border border-[#E6E4DD] bg-white rounded-xl">
                  <CardContent className="p-4 flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-[#F1EFEA] flex items-center justify-center text-zinc-600 shrink-0">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] text-zinc-500 font-semibold uppercase tracking-wider truncate">Bergabung</p>
                      <p className="text-xs font-mono font-bold leading-tight text-zinc-900 truncate">
                        {new Date(student.created_at).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card className="shadow-2xs border border-[#E6E4DD] bg-white rounded-xl overflow-hidden">
                <CardHeader className="bg-[#F1EFEA] border-b border-[#E6E4DD] p-3.5 sm:p-4 flex flex-row items-center justify-between">
                  <CardTitle className="font-serif text-sm font-bold flex items-center gap-2 text-zinc-900">
                    <TrendingUp className="w-4 h-4 text-[#23533B]" /> Tren Perkembangan Belajar
                  </CardTitle>
                  <Badge variant="outline" className="text-[11px] font-mono font-semibold border-[#23533B]/20 text-[#1F5138] bg-[#E6F2EC] rounded-md">
                    {attempts.length} Titik Evaluasi
                  </Badge>
                </CardHeader>
                <CardContent className="p-4 pt-6 h-[340px]">
                  {attempts.length > 0 ? (
                    <StudentTrendChart chartData={chartData} />
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-center text-zinc-500 text-sm font-sans">
                      <TrendingUp className="w-8 h-8 mb-2 opacity-30 text-[#23533B]" />
                      Selesaikan ujian pertama Anda untuk melihat grafik perkembangan belajar di sini.
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-5">
              <StudentAttemptHistory attempts={attempts} />
            </div>
          </div>

          <div className="mt-8">
            <CourseBento studentId={studentId} />
          </div>
        </main>
      </div>
    </div>
  );
}
