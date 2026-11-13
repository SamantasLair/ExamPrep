'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ContentBlockList } from '@/components/exam/ContentBlockRenderer';
import { CheckCircle2, XCircle, RotateCcw, Award, ArrowRight, Sparkles, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getMasteryBadgeClass, type MasteryRating, type QuizResultModalProps } from './types';

const MASTERY_LEVELS: { rating: MasteryRating; range: string }[] = [
  { rating: 'Novice', range: '< 50%' },
  { rating: 'Competent', range: '50 - 69%' },
  { rating: 'Proficient', range: '70 - 89%' },
  { rating: 'Master', range: '90 - 100%' },
];

export function QuizResultModal({
  quizTitle,
  passingScore,
  evaluationResult,
  totalQuestions,
  questions,
  answers,
  onRetry,
  onNextSubChapter,
  onBackToTheory,
  className,
}: QuizResultModalProps) {
  const { score, correctCount, passed, rating } = evaluationResult;
  const ratingBadgeClass = getMasteryBadgeClass(rating);

  return (
    <div className={cn('max-w-3xl mx-auto py-8 px-4 sm:px-6 space-y-6 animate-in fade-in duration-200', className)}>
      <Card className="border-border/80 shadow-sm overflow-hidden">
        <div className={cn('h-2 w-full', passed ? 'bg-emerald-500' : 'bg-rose-500')} />
        <CardContent className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className={cn('text-xs font-semibold px-2.5 py-0.5 border', ratingBadgeClass)}>Mastery: {rating}</Badge>
                <Badge variant={passed ? 'default' : 'destructive'} className="text-xs font-semibold px-2.5 py-0.5">{passed ? 'Sub-bab Tuntas!' : 'Belum Memenuhi Syarat'}</Badge>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-foreground pt-1">Hasil Evaluasi: {quizTitle || 'Kuis Penentu Progres'}</h2>
              <p className="text-xs text-muted-foreground">Batas Kelulusan: {passingScore}% (Skor Anda: {score}%)</p>
            </div>
            <div className={cn('flex flex-col items-center justify-center min-w-[90px] h-[90px] rounded-2xl border px-4 shadow-2xs', passed ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400' : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-400')}>
              <span className="text-3xl font-black tracking-tight">{score}</span>
              <span className="text-[10px] font-semibold uppercase tracking-wider opacity-80">Skor Akhir</span>
            </div>
          </div>
          <Separator />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
            {[
              { label: 'Total Soal', value: totalQuestions, cls: 'text-foreground' },
              { label: 'Jawaban Benar', value: correctCount, cls: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Jawaban Salah', value: totalQuestions - correctCount, cls: 'text-rose-600 dark:text-rose-400' },
            ].map((stat) => (
              <div key={stat.label} className="p-3.5 rounded-xl bg-muted/40 border border-border/70">
                <span className="text-xs text-muted-foreground font-medium block">{stat.label}</span>
                <span className={cn('text-lg font-bold', stat.cls)}>{stat.value}</span>
              </div>
            ))}
          </div>
          <div className="p-4 rounded-xl bg-muted/30 border border-border/70 text-xs space-y-2">
            <div className="font-semibold text-foreground flex items-center gap-1.5"><Award className="w-4 h-4 text-primary" /><span>Skala Penilaian Mastery:</span></div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-muted-foreground">
              {MASTERY_LEVELS.map((lvl) => (
                <div key={lvl.rating} className={cn('p-2 rounded-lg border text-center', rating === lvl.rating && 'border-primary font-semibold text-foreground bg-primary/5')}>
                  <div>{lvl.rating}</div>
                  <div className="text-[11px]">{lvl.range}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
            {!passed && onBackToTheory && (
              <Button type="button" variant="outline" onClick={onBackToTheory} className="w-full sm:w-auto text-xs font-semibold gap-2 h-9 border-border/80">
                <BookOpen className="w-3.5 h-3.5" />Kembali ke Materi Teori
              </Button>
            )}
            <Button type="button" variant={!passed && onBackToTheory ? 'default' : 'outline'} onClick={onRetry} className="w-full sm:w-auto text-xs font-semibold gap-2 h-9 border-border/80">
              <RotateCcw className="w-3.5 h-3.5" />Ulangi Kuis
            </Button>
            {passed && onNextSubChapter && (
              <Button type="button" onClick={onNextSubChapter} className="w-full sm:w-auto text-xs font-semibold gap-2 h-9 shadow-xs">
                Lanjut ke Materi Berikutnya<ArrowRight className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
      <div className="space-y-4 pt-2">
        <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-primary" />Tinjauan Jawaban & Pembahasan
        </h3>
        <div className="space-y-4">
          {questions.map((q, idx) => {
            const userAns = answers[String(q.id)];
            const isCorrect = userAns === q.correctAnswer;
            const hasAnswered = !!userAns;
            return (
              <Card key={q.id} className="border-border/70">
                <CardContent className="p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs font-semibold px-2 py-0.5">Soal {idx + 1}</Badge>
                      <span className="text-xs text-muted-foreground">{q.type === 'MCQ' ? 'Pilihan Ganda' : 'Esai'}</span>
                    </div>
                    <Badge variant={isCorrect ? 'default' : 'destructive'} className={cn('text-xs font-semibold px-2 py-0.5', isCorrect ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white')}>
                      {isCorrect ? 'Benar' : hasAnswered ? 'Salah' : 'Tidak Dijawab'}
                    </Badge>
                  </div>
                  <div className="text-sm text-foreground/90 font-normal leading-relaxed"><ContentBlockList blocks={q.body} /></div>
                  {q.type === 'MCQ' && q.options && (
                    <div className="space-y-1.5 pt-1">
                      {q.options.map((opt) => {
                        const isOptCorrect = opt.key === q.correctAnswer;
                        const isOptPicked = userAns === opt.key;
                        const isWrongPick = isOptPicked && !isOptCorrect;
                        return (
                          <div key={opt.key} className={cn('flex items-start gap-3 p-2.5 rounded-lg border text-xs leading-relaxed transition-colors', isOptCorrect && 'bg-emerald-500/10 border-emerald-500/30 text-emerald-950 dark:text-emerald-200', isWrongPick && 'bg-rose-500/10 border-rose-500/30 text-rose-950 dark:text-rose-200', !isOptCorrect && !isWrongPick && 'bg-card border-border/60 text-muted-foreground')}>
                            <div className={cn('w-5 h-5 rounded text-[11px] font-bold flex items-center justify-center shrink-0 border mt-0.5', isOptCorrect ? 'bg-emerald-600 text-white border-emerald-600' : isWrongPick ? 'bg-rose-600 text-white border-rose-600' : 'bg-muted/70 text-muted-foreground border-border/80')}>{opt.key}</div>
                            <div className="flex-1"><ContentBlockList blocks={opt.body} /></div>
                            <div className="shrink-0 flex items-center pt-0.5">
                              {isOptCorrect && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                              {isWrongPick && <XCircle className="w-3.5 h-3.5 text-rose-600" />}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {q.discussion && q.discussion.length > 0 && (
                    <div className="p-3 rounded-lg bg-muted/40 border border-border/60 text-xs space-y-1.5 mt-2">
                      <div className="font-semibold text-primary flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5" /><span>Pembahasan Soal {idx + 1}:</span></div>
                      <div className="text-muted-foreground leading-relaxed"><ContentBlockList blocks={q.discussion} /></div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
