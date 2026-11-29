'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EditorialToast } from '@/components/ui/editorial-toast';
import { Columns, LineChart, ArrowLeft } from 'lucide-react';
import type { ItemAnalysis } from '@/viewmodels/useAnalyticsVM';

interface AnalyticsTabProps {
  analysis: ItemAnalysis[];
  loading: boolean;
  error: string | null;
  onBackToTests: () => void;
}

function getDifficultyBadge(status: ItemAnalysis['status']) {
  switch (status) {
    case 'too_hard':
      return <Badge variant="destructive" className="font-semibold text-[10px] rounded-md px-1.5 py-0.5">Sangat Sulit</Badge>;
    case 'too_easy':
      return <Badge variant="outline" className="border-[#23533B]/30 text-[#1F5138] bg-[#E6F2EC] font-semibold text-[10px] rounded-md px-1.5 py-0.5">Terlalu Mudah</Badge>;
    case 'ideal':
      return <Badge variant="secondary" className="font-semibold text-[10px] rounded-md px-1.5 py-0.5">Ideal</Badge>;
  }
}

function getDiscriminationBadge(status: ItemAnalysis['discriminationStatus']) {
  switch (status) {
    case 'excellent':
      return <Badge className="bg-[#23533B] text-white font-semibold text-[10px] rounded-md px-1.5 py-0.5">Pembeda Prima</Badge>;
    case 'good':
      return <Badge variant="secondary" className="font-semibold text-[10px] rounded-md px-1.5 py-0.5">Pembeda Baik</Badge>;
    case 'marginal':
      return <Badge variant="outline" className="border-[#E6E4DD] text-muted-foreground bg-[#F8F7F4] font-semibold text-[10px] rounded-md px-1.5 py-0.5">Pembeda Cukup</Badge>;
    case 'poor':
      return <Badge variant="destructive" className="font-semibold text-[10px] rounded-md px-1.5 py-0.5">Pembeda Buruk</Badge>;
  }
}

export function AnalyticsTab({
  analysis,
  loading,
  error,
  onBackToTests,
}: AnalyticsTabProps) {
  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-3 duration-300 pb-20 text-left">
      {/* Standardized Editorial Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#E6E4DD]">
        <div className="flex items-center">
          <h1 className="text-xl font-serif font-bold tracking-tight text-foreground whitespace-nowrap">
            Analisis Butir Soal (Psikometri CTT)
          </h1>
          <span className="font-mono text-xs text-muted-foreground ml-2">
            ({analysis.length} Butir Soal)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={onBackToTests}
            variant="outline"
            className="h-8 gap-1.5 text-xs rounded-lg border-[#E6E4DD] hover:bg-[#F1EFEA] text-foreground"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Daftar
          </Button>
        </div>
      </div>

      <EditorialToast
        message={error}
        isError={true}
        onClear={() => {}}
      />

      {loading ? (
        <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed border-[#E6E4DD] rounded-xl bg-card animate-pulse">
          <Columns className="w-12 h-12 text-muted-foreground/40 mb-3" />
          <h3 className="text-base font-serif font-bold text-foreground">Menganalisis Pola Respons...</h3>
        </div>
      ) : analysis.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed border-[#E6E4DD] rounded-xl bg-card">
          <LineChart className="w-12 h-12 text-muted-foreground/40 mb-3" />
          <h3 className="text-base font-serif font-bold text-foreground">Data Belum Mencukupi</h3>
          <p className="text-xs text-muted-foreground">Belum ada populasi percobaan yang memadai untuk menghitung tingkat kesukaran dan daya pembeda.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {analysis.map((item, idx) => (
            <Card key={item.questionId} className="border border-[#E6E4DD] bg-card rounded-xl shadow-2xs hover:shadow-xs hover:border-[#23533B]/40 transition-all duration-200 overflow-hidden flex flex-col justify-between">
              <CardHeader className="p-3.5 border-b border-[#E6E4DD] bg-[#F8F7F4] pb-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Butir Soal</span>
                    <CardTitle className="text-base font-serif font-bold text-foreground">Q{idx + 1}</CardTitle>
                  </div>
                  {getDifficultyBadge(item.status)}
                </div>
              </CardHeader>

              <CardContent className="p-3.5 flex-1 flex flex-col justify-center gap-3 bg-card">
                <div className="grid grid-cols-2 gap-2.5 w-full">
                  <div className="flex flex-col items-center justify-center p-2.5 rounded-lg border border-[#E6E4DD] bg-[#F8F7F4]">
                    <span className="text-2xl font-bold font-mono tracking-tight text-foreground">
                      {Number.isFinite(Number(item.p)) ? Number(item.p).toFixed(2) : '0.00'}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mt-0.5">Kesukaran ($p$)</span>
                  </div>
                  <div className="flex flex-col items-center justify-center p-2.5 rounded-lg border border-[#E6E4DD] bg-[#F8F7F4]">
                    <span className="text-2xl font-bold font-mono tracking-tight text-foreground">
                      {Number.isFinite(Number(item.d)) ? Number(item.d).toFixed(2) : '0.00'}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mt-0.5">Pembeda ($D$)</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E6E4DD]/60 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground text-[11px]">Kualitas Pembeda:</span>
                  {getDiscriminationBadge(item.discriminationStatus)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
