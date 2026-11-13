import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';

export function LearnLoadingState() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        <span className="text-xs text-muted-foreground font-medium">Memuat Studio Belajar...</span>
      </div>
    </div>
  );
}

interface LearnNotFoundStateProps {
  courseId: string;
  subChapterId: string;
}

export function LearnNotFoundState({ courseId, subChapterId }: LearnNotFoundStateProps) {
  const router = useRouter();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background text-foreground space-y-4">
      <Card className="p-8 max-w-md w-full text-center space-y-4 rounded-2xl border-border/70">
        <div className="w-12 h-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h2 className="text-base font-bold text-foreground">Sub-bab Tidak Ditemukan</h2>
          <p className="text-xs text-muted-foreground">
            Modul kurikulum dengan ID <span className="font-mono font-semibold">&quot;{subChapterId}&quot;</span> tidak tersedia dalam kursus ini.
          </p>
        </div>
        <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
          <Button variant="outline" size="sm" onClick={() => router.push(`/course/${courseId}`)} className="text-xs rounded-lg cursor-pointer">
            Kembali ke Silabus
          </Button>
          <Button size="sm" onClick={() => router.push('/course')} className="text-xs rounded-lg cursor-pointer">
            Katalog Kursus
          </Button>
        </div>
      </Card>
    </div>
  );
}
