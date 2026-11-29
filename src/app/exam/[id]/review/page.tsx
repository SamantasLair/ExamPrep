'use client';

import { useState, useMemo, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { runSafeViewTransition, focusQuestionCard } from '@/lib/viewTransitions';
import { QuestionRenderer } from '@/components/exam/QuestionRenderer';
import { parseMarkdown } from '@/lib/parser';
import { Button } from '@/components/ui/button';
import { AnimeBox } from '@/components/ui/AnimeBox';
import { useExamReviewVM } from '@/viewmodels/useExamReviewVM';
import { ReviewCommandBar } from '@/components/exam/review/ReviewCommandBar';
import { ReviewBottomToolbar } from '@/components/exam/review/ReviewBottomToolbar';
import { ReviewMatrixDialog } from '@/components/exam/review/ReviewMatrixDialog';
import { ReviewStimulusPane } from '@/components/exam/review/ReviewStimulusPane';
import { useReviewKeyboardShortcuts } from '@/components/exam/review/useReviewKeyboardShortcuts';
import { useReviewTopicClusters } from '@/components/exam/review/useReviewTopicClusters';
import { ExamReviewLoadingGuard, ExamReviewErrorGuard } from '@/components/exam/review/ExamReviewStateGuards';
import { buildBatchReviewItems, ExamReviewBatchMode } from '@/components/exam/review/ExamReviewQuestionList';

export default function ReviewPage() {
  const params = useParams();
  const examId = params.id as string;
  const { test, attempt, questions, loading, accessDenied, error, responses, feedbackMode, router } =
    useExamReviewVM(examId);

  const [activeFilter, setActiveFilter] = useState<'all' | 'correct' | 'wrong' | 'unanswered'>('all');
  const [displayMode, setDisplayMode] = useState<'1' | '5' | 'all'>('1');
  const [currentSingleIdx, setCurrentSingleIdx] = useState<number>(0);
  const [currentBatchPage, setCurrentBatchPage] = useState<number>(1);
  const [textSize, setTextSize] = useState<'normal' | 'medium' | 'large'>('normal');
  const [matrixModalOpen, setMatrixModalOpen] = useState<boolean>(false);
  const [matrixViewMode, setMatrixViewMode] = useState<'grid' | 'clusters'>('grid');
  const [splitRatio, setSplitRatio] = useState<'50' | '60' | '40'>('50');

  const { correctCount, wrongCount, unansweredCount, questionStatusMap, topicClusters } =
    useReviewTopicClusters(questions, responses);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const status = questionStatusMap[q.id];
      if (activeFilter === 'correct') return status === 'correct';
      if (activeFilter === 'wrong') return status === 'wrong';
      if (activeFilter === 'unanswered') return status === 'unanswered';
      return true;
    });
  }, [questions, questionStatusMap, activeFilter]);

  const handleFilterChange = (filter: 'all' | 'correct' | 'wrong' | 'unanswered') => {
    setActiveFilter(filter);
    setCurrentSingleIdx(0);
    setCurrentBatchPage(1);
  };

  const totalBatchPages = Math.ceil(filteredQuestions.length / 5) || 1;

  const syncActiveQuestion = useCallback((qIdOrIdx: string | number) => {
    let idx = filteredQuestions.findIndex(q => q.id === qIdOrIdx || String(q.id) === String(qIdOrIdx));
    if (idx === -1 && typeof qIdOrIdx === 'number' && qIdOrIdx >= 0 && qIdOrIdx < filteredQuestions.length) {
      idx = qIdOrIdx;
    }
    if (idx !== -1) {
      setCurrentSingleIdx(idx);
      setCurrentBatchPage(Math.floor(idx / 5) + 1);
    }
  }, [filteredQuestions]);

  const handleModeChange = (newMode: '1' | '5' | 'all') => {
    let targetSingle = currentSingleIdx;
    let targetBatch = currentBatchPage;

    if (newMode === '5') {
      targetBatch = Math.floor(currentSingleIdx / 5) + 1;
    } else if (newMode === '1') {
      const batchStart = (currentBatchPage - 1) * 5;
      const batchEnd = Math.min(filteredQuestions.length - 1, batchStart + 4);
      if (currentSingleIdx < batchStart || currentSingleIdx > batchEnd) {
        targetSingle = Math.min(filteredQuestions.length - 1, Math.max(0, batchStart));
      }
    }

    runSafeViewTransition(
      () => {
        if (newMode === '5') setCurrentBatchPage(targetBatch);
        if (newMode === '1') setCurrentSingleIdx(targetSingle);
        setDisplayMode(newMode);
      },
      () => {
        if (newMode === 'all') {
          const targetQ = filteredQuestions[targetSingle];
          if (targetQ) {
            const el = document.getElementById(`review-q-${targetQ.id}`);
            el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
        const activeId = filteredQuestions[targetSingle]?.id;
        if (activeId !== undefined) {
          focusQuestionCard(activeId);
        }
      }
    );
  };

  const navigateToQuestion = (qId: string | number) => {
    let targetList = filteredQuestions;
    const foundInFiltered = filteredQuestions.findIndex(q => q.id === qId);
    if (foundInFiltered === -1) {
      setActiveFilter('all');
      targetList = questions;
    }

    const idx = targetList.findIndex(q => q.id === qId);
    if (idx !== -1) {
      setCurrentSingleIdx(idx);
      setCurrentBatchPage(Math.floor(idx / 5) + 1);

      if (displayMode === 'all') {
        setTimeout(() => {
          const el = document.getElementById(`review-q-${qId}`);
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          focusQuestionCard(qId);
        }, 50);
      } else {
        setTimeout(() => {
          focusQuestionCard(qId);
        }, 50);
      }
    }
  };

  const jumpToFirstWrong = () => {
    const firstWrong = questions.find((q) => questionStatusMap[q.id] === 'wrong');
    if (firstWrong) navigateToQuestion(firstWrong.id);
  };

  const jumpToNextWrong = () => {
    const currentQ = filteredQuestions[currentSingleIdx];
    const currentFullIdx = questions.findIndex(q => q.id === currentQ?.id);
    const nextWrong = questions.slice(currentFullIdx + 1).find(q => questionStatusMap[q.id] === 'wrong')
      || questions.find(q => questionStatusMap[q.id] === 'wrong');
    if (nextWrong) navigateToQuestion(nextWrong.id);
  };

  const batchReviewItems = useMemo(
    () => buildBatchReviewItems(filteredQuestions, currentBatchPage),
    [filteredQuestions, currentBatchPage]
  );

  const singleStimulusBlocks = useMemo(() => {
    const q = filteredQuestions[currentSingleIdx];
    if (!q?.stimulus_content) return [];
    return parseMarkdown(`# Q1 (ESSAY)\n${q.stimulus_content}`)[0]?.body || [];
  }, [filteredQuestions, currentSingleIdx]);

  useReviewKeyboardShortcuts({
    matrixModalOpen, setMatrixModalOpen, setSplitRatio, displayMode,
    filteredQuestionsLength: filteredQuestions.length, totalBatchPages,
    currentBatchPage, setCurrentSingleIdx, setCurrentBatchPage,
  });

  if (loading) return <ExamReviewLoadingGuard />;

  if (accessDenied || error || !test) {
    return (
      <ExamReviewErrorGuard
        error={
          error ||
          (accessDenied
            ? 'Pembahasan untuk ujian ini belum dibuka atau telah dibatasi oleh pengajar. Silakan hubungi admin ujian jika ada pertanyaan.'
            : null)
        }
        onBackToHome={() => router.push('/')}
      />
    );
  }

  const sideWidth = splitRatio === '60' ? 'w-full lg:w-[40%]' : splitRatio === '40' ? 'w-full lg:w-[60%]' : 'w-full lg:w-1/2';

  return (
    <AnimeBox className="h-full flex flex-col overflow-hidden w-full bg-background select-none">
      <ReviewCommandBar
        test={test} attempt={attempt} displayMode={displayMode} currentSingleIdx={currentSingleIdx}
        filteredQuestionsLength={filteredQuestions.length} currentBatchPage={currentBatchPage}
        totalBatchPages={totalBatchPages} correctCount={correctCount} wrongCount={wrongCount}
        unansweredCount={unansweredCount} textSize={textSize} onBack={() => router.push('/')}
        onOpenMatrix={() => setMatrixModalOpen(true)} onModeChange={handleModeChange}
        onToggleTextSize={() => setTextSize(prev => prev === 'normal' ? 'medium' : prev === 'medium' ? 'large' : 'normal')}
        onFinish={() => router.push('/')}
      />

      <div className="flex-1 flex overflow-hidden w-full relative">
        <div className="flex-1 flex flex-col min-w-0 bg-background relative overflow-hidden">
          {activeFilter !== 'all' && (
            <div className="px-4 py-2 bg-primary/10 border-b border-primary/20 flex items-center justify-between text-xs text-primary font-medium shrink-0">
              <span>Menampilkan {filteredQuestions.length} butir soal ({activeFilter === 'correct' ? 'Hanya Jawaban Benar' : activeFilter === 'wrong' ? 'Hanya Jawaban Salah' : 'Hanya Soal Kosong'})</span>
              <Button variant="ghost" size="sm" onClick={() => handleFilterChange('all')} className="h-6 text-xs text-primary hover:bg-primary/20 rounded-md">
                Reset Filter
              </Button>
            </div>
          )}

          <div className="flex-1 overflow-y-auto custom-scrollbar exam-viewport-transition">
            {filteredQuestions.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground border border-dashed rounded-2xl max-w-lg mx-auto my-12 text-xs">
                Tidak ada butir soal yang cocok dengan filter yang dipilih.
                <div className="mt-3">
                  <Button size="sm" variant="outline" onClick={() => handleFilterChange('all')} className="rounded-xl">Tampilkan Semua Soal</Button>
                </div>
              </div>
            ) : displayMode === '1' ? (
              (() => {
                const q = filteredQuestions[currentSingleIdx];
                if (!q) return null;

                if (q.stimulus_content) {
                  const stimulusBlocks = singleStimulusBlocks;
                  return (
                    <div className="min-h-full flex flex-col lg:flex-row overflow-hidden w-full">
                      <ReviewStimulusPane
                        stimulusBlocks={stimulusBlocks}
                        splitRatio={splitRatio}
                        setSplitRatio={setSplitRatio}
                        textSize={textSize}
                      />
                      <div className={`${sideWidth} p-6 md:p-8 pb-24 lg:overflow-y-auto custom-scrollbar bg-background transition-all duration-200`}>
                        <div className="max-w-xl mx-auto">
                          <QuestionRenderer
                            question={q} answer={responses[q.id]} showDiscussion showCorrectAnswer
                            feedbackMode={feedbackMode} disabled textSize={textSize} borderless
                          />
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="max-w-3xl xl:max-w-4xl mx-auto py-6 sm:py-8 pb-24 px-4 sm:px-6">
                    <div className="rounded-2xl border border-border/60 bg-card p-6 sm:p-8 shadow-xs">
                      <QuestionRenderer
                        question={q} answer={responses[q.id]} showDiscussion showCorrectAnswer
                        feedbackMode={feedbackMode} disabled textSize={textSize} borderless
                      />
                    </div>
                  </div>
                );
              })()
            ) : displayMode === '5' ? (
              <ExamReviewBatchMode
                filteredQuestions={filteredQuestions} currentBatchPage={currentBatchPage}
                responses={responses} feedbackMode={feedbackMode} textSize={textSize}
                syncActiveQuestion={syncActiveQuestion} batchReviewItems={batchReviewItems}
              />
            ) : (
              <div className="max-w-3xl xl:max-w-4xl mx-auto space-y-6 py-6 px-4 sm:px-6">
                {filteredQuestions.map((q) => (
                  <div
                    key={q.id}
                    id={`review-q-${q.id}`}
                    className="scroll-mt-6 [content-visibility:auto] [contain-intrinsic-size:auto_320px]"
                    onClick={() => syncActiveQuestion(q.id)}
                    onFocusCapture={() => syncActiveQuestion(q.id)}
                  >
                    <QuestionRenderer
                      question={q} answer={responses[q.id]} showDiscussion showCorrectAnswer
                      feedbackMode={feedbackMode} disabled textSize={textSize}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <ReviewBottomToolbar
            displayMode={displayMode} correctCount={correctCount} totalQuestions={questions.length}
            wrongCount={wrongCount} currentSingleIdx={currentSingleIdx} filteredQuestionsLength={filteredQuestions.length}
            currentBatchPage={currentBatchPage} totalBatchPages={totalBatchPages}
            onOpenMatrix={() => setMatrixModalOpen(true)} onJumpToNextWrong={jumpToNextWrong}
            onSinglePrev={() => setCurrentSingleIdx(prev => Math.max(0, prev - 1))}
            onSingleNext={() => setCurrentSingleIdx(prev => Math.min(filteredQuestions.length - 1, prev + 1))}
            onBatchPrev={() => { const p = Math.max(1, currentBatchPage - 1); setCurrentBatchPage(p); setCurrentSingleIdx((p - 1) * 5); }}
            onBatchNext={() => { const p = Math.min(totalBatchPages, currentBatchPage + 1); setCurrentBatchPage(p); setCurrentSingleIdx((p - 1) * 5); }}
            onFinish={() => router.push('/')}
          />
        </div>
      </div>

      <ReviewMatrixDialog
        open={matrixModalOpen} onOpenChange={setMatrixModalOpen} questions={questions}
        filteredQuestions={filteredQuestions} currentSingleIdx={currentSingleIdx} displayMode={displayMode}
        correctCount={correctCount} wrongCount={wrongCount} unansweredCount={unansweredCount}
        questionStatusMap={questionStatusMap} topicClusters={topicClusters} matrixViewMode={matrixViewMode}
        setMatrixViewMode={setMatrixViewMode} activeFilter={activeFilter} onFilterChange={handleFilterChange}
        onNavigateToQuestion={navigateToQuestion} onJumpToFirstWrong={jumpToFirstWrong}
      />
    </AnimeBox>
  );
}
