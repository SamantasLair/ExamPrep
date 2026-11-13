'use client';

import React, { use, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CourseCommandBar } from '@/components/course/CourseCommandBar';
import { useSubChapterProgress } from '@/components/course/learn/useSubChapterProgress';
import { useSubChapterNavigation } from '@/components/course/learn/useSubChapterNavigation';
import { useSubChapterGating } from '@/components/course/learn/useSubChapterGating';
import { useSubChapterStudioState } from '@/components/course/learn/useSubChapterStudioState';
import { LearnUnitPills } from '@/components/course/learn/LearnUnitPills';
import { LearnSidebarDrawer } from '@/components/course/learn/LearnSidebarDrawer';
import { LearnWorkspaceRouter } from '@/components/course/learn/LearnWorkspaceRouter';
import { LearnCommandBarControls } from '@/components/course/learn/LearnCommandBarControls';
import { LearnLoadingState, LearnNotFoundState } from '@/components/course/learn/LearnGuards';

interface PageProps {
  params: Promise<{ id: string; subChapterId: string }> | { id: string; subChapterId: string };
}

function SubChapterLearningContent(props: PageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const materialParam = searchParams.get('m');
  const resolvedParams = props.params instanceof Promise ? use(props.params) : props.params;
  const { id: courseId, subChapterId } = resolvedParams;
  const containerRef = useRef<HTMLDivElement>(null);

  const {
    course, activeCategory, activeChapter, activeSubChapter,
    sidebarOpen, setSidebarOpen, layoutMode, setLayoutMode,
    activeTab, setActiveTab, splitRatio, setSplitRatio,
    practiceMode, setPracticeMode, activeMaterialIndex,
    activePracticeIndex, setActivePracticeIndex, materials,
    activeMaterial, currentPracticeList, enrichedExercise, enrichedQuiz,
    hasExercises, hasQuizzes, totalPracticeUnits,
    handleSelectMaterialIndex, resetTabState
  } = useSubChapterStudioState({ courseId, subChapterId, materialParam });

  const canonicalCourseId = course?.id || courseId;

  const {
    student, progress, loading, subChapterMastery, settings: courseSettings,
    handleMaterialCompleted, handleExerciseCompleted, handleQuizPassed
  } = useSubChapterProgress({ courseId: canonicalCourseId, subChapterId, activeSubChapter });

  const { isCurrentSubChapterLocked, targetUnlockedSubChapterId, isQuizGated } = useSubChapterGating({
    course, activeSubChapter, progress, loading, courseId: canonicalCourseId, subChapterId
  });

  const { handleSelectSubChapter, handleNextSubChapter } = useSubChapterNavigation({
    courseId: canonicalCourseId, subChapterId, course, onTabReset: resetTabState
  });

  const hasNextMaterial = activeMaterialIndex < materials.length - 1;
  const handleNextMaterial = () => {
    if (hasNextMaterial) {
      handleSelectMaterialIndex(activeMaterialIndex + 1);
      setActiveTab('theory');
    } else {
      handleNextSubChapter();
    }
  };

  if (loading) return <LearnLoadingState />;
  if (!course || !activeSubChapter) return <LearnNotFoundState courseId={canonicalCourseId} subChapterId={subChapterId} />;

  if (isCurrentSubChapterLocked) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background text-foreground space-y-4">
        <Card className="p-8 max-w-md w-full text-center space-y-4 rounded-2xl border-border/70">
          <div className="w-12 h-12 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-foreground">Modul Masih Terkunci</h2>
            <p className="text-xs text-muted-foreground">
              Selesaikan materi, latihan, dan kuis evaluasi pada sub-bab sebelumnya untuk membuka modul ini.
            </p>
          </div>
          <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
            {targetUnlockedSubChapterId && (
              <Button
                variant="default" size="sm" className="text-xs rounded-lg cursor-pointer"
                onClick={() => router.push(`/course/${canonicalCourseId}/learn/${targetUnlockedSubChapterId}`)}
              >
                Buka Sub-Bab Terbuka
              </Button>
            )}
            <Button
              variant="outline" size="sm" className="text-xs rounded-lg cursor-pointer"
              onClick={() => router.push(`/course/${canonicalCourseId}`)}
            >
              Kembali ke Silabus
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-background text-foreground overflow-hidden">
      <CourseCommandBar
        courseTitle={course.title}
        courseId={canonicalCourseId}
        categoryTitle={activeCategory?.title}
        chapterTitle={activeChapter?.title}
        subChapterTitle={activeSubChapter.title}
        masteryPercentage={subChapterMastery}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        backHref={`/course/${canonicalCourseId}`}
        rightSlot={
          <div className="flex items-center gap-2">
            <LearnUnitPills
              layoutMode={layoutMode} activeTab={activeTab} practiceMode={practiceMode}
              materials={materials} currentPracticeList={currentPracticeList}
              safeMaterialIndex={activeMaterialIndex} safePracticeIndex={activePracticeIndex}
              onSelectMaterialIndex={handleSelectMaterialIndex} onSelectPracticeIndex={setActivePracticeIndex}
            />
            <LearnCommandBarControls
              activeTab={activeTab} setActiveTab={setActiveTab} layoutMode={layoutMode} setLayoutMode={setLayoutMode}
              practiceMode={practiceMode}
              setPracticeMode={(mode) => {
                if (mode === 'quiz' && isQuizGated) return;
                setPracticeMode(mode);
                setActivePracticeIndex(0);
              }}
              totalPracticeUnits={totalPracticeUnits} hasExercises={hasExercises} hasQuizzes={hasQuizzes} isQuizLocked={isQuizGated}
            />
          </div>
        }
      />
      <div className="flex-1 flex min-h-0 overflow-hidden relative" ref={containerRef}>
        <LearnSidebarDrawer
          isOpen={sidebarOpen} course={course} progress={progress} subChapterId={subChapterId}
          activeMaterialId={activeMaterial?.id} materials={materials}
          onSelectSubChapter={handleSelectSubChapter} onSelectMaterialIndex={handleSelectMaterialIndex}
          onSelectTab={setActiveTab}
        />
        <LearnWorkspaceRouter
          layoutMode={layoutMode} course={course} activeSubChapter={activeSubChapter}
          activeMaterial={activeMaterial} materials={materials} activeMaterialIndex={activeMaterialIndex}
          onSelectMaterialIndex={handleSelectMaterialIndex} activePracticeIndex={activePracticeIndex}
          onSelectPracticeIndex={setActivePracticeIndex} practiceMode={practiceMode} setPracticeMode={setPracticeMode}
          splitRatio={splitRatio} setSplitRatio={setSplitRatio} containerRef={containerRef}
          enrichedExercise={enrichedExercise} enrichedQuiz={enrichedQuiz}
          student={student} progress={progress} settings={courseSettings}
          hasExercises={hasExercises} hasQuizzes={hasQuizzes} isQuizLocked={isQuizGated}
          onMaterialCompleted={handleMaterialCompleted} onExerciseCompleted={handleExerciseCompleted}
          onQuizPassed={handleQuizPassed} onNextSubChapter={handleNextSubChapter}
          onNextMaterial={handleNextMaterial} hasNextMaterial={hasNextMaterial}
          activeTab={activeTab} onSelectTab={setActiveTab}
        />
      </div>
    </div>
  );
}

export default function SubChapterLearningPage(props: {
  params: Promise<{ id: string; subChapterId: string }>;
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<LearnLoadingState />}>
      <SubChapterLearningContent {...props} />
    </Suspense>
  );
}
