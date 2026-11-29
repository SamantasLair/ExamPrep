import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useBankSoalVM } from '@/viewmodels/useBankSoalVM';
import { Button } from '@/components/ui/button';
import { Database, X, ChevronLeft, ChevronRight, Sparkles, BookOpen } from 'lucide-react';
import type { QuestionRow } from '@/lib/types';
import { supabase, isLocalLanMode, isMockMode } from '@/lib/supabase';
import { PickerQuestionCard } from './modals/PickerQuestionCard';
import { PickerQuickImportTab } from './modals/PickerQuickImportTab';
import { PickerFilterModal } from './modals/PickerFilterModal';
import { PickerBrowseToolbar } from './modals/PickerBrowseToolbar';

export interface BankSoalPickerModalProps {
  onClose: () => void;
  onAddSelected: (questions: QuestionRow[]) => void;
  existingIds?: string[];
  contextTitle?: string;
}

export function BankSoalPickerModal({
  onClose,
  onAddSelected,
  existingIds = [],
  contextTitle,
}: BankSoalPickerModalProps) {
  const {
    questionsList, loading, errorMsg,
    currentPage, totalQuestions, itemsPerPage,
    handleNextPage, handlePrevPage,
    searchTerm, setSearchTerm,
    filterDate, setFilterDate,
    filterLabels, setFilterLabels,
    selectedIds, toggleSelection, selectAllVisible,
  } = useBankSoalVM();

  const [activeTab, setActiveTab] = useState<'browse' | 'quick-import'>('browse');
  const [mounted, setMounted] = useState(false);
  const mountedRef = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);
  const inFlightRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    return () => {
      mountedRef.current = false;
      abortControllerRef.current?.abort();
    };
  }, []);

  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [randomCount, setRandomCount] = useState<string>('10');
  const [isRandomizing, setIsRandomizing] = useState(false);

  if (!mounted) return null;

  const handleRandomInject = async () => {
    const count = parseInt(randomCount, 10);
    if (isNaN(count) || count <= 0) return alert('Jumlah butir soal tidak valid.');
    if (inFlightRef.current) return;

    inFlightRef.current = true;
    const reqId = ++requestIdRef.current;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsRandomizing(true);
    try {
      const diff = (filterLabels?.difficulty || []).filter(Boolean);
      const age = (filterLabels?.ageRange || []).filter(Boolean);
      const subj = (filterLabels?.subject || []).filter(Boolean);
      let rows: QuestionRow[] = [];

      if (!isLocalLanMode && !isMockMode) {
        const params = new URLSearchParams();
        if (searchTerm.trim()) params.set('search', searchTerm.trim());
        params.set('limit', '200');

        const res = await fetch(`/api/admin/questions?${params.toString()}`, {
          signal: controller.signal,
        });
        const text = await res.text();
        let parsed: { data?: unknown; error?: unknown } = {};
        try {
          parsed = text ? (JSON.parse(text) as { data?: unknown; error?: unknown }) : {};
        } catch {
          parsed = {};
        }
        if (!res.ok) {
          const msg = typeof parsed.error === 'string' && parsed.error
            ? parsed.error
            : `Gagal memuat butir soal (${res.status})`;
          throw new Error(msg);
        }
        if (reqId !== requestIdRef.current || !mountedRef.current) return;

        const rawRows = Array.isArray(parsed.data) ? (parsed.data as QuestionRow[]) : [];
        rows = rawRows.filter((q) => {
          const qLabels = q.labels && typeof q.labels === 'object' ? q.labels : {};
          if (diff.length > 0) {
            const qDiff = Array.isArray(qLabels.difficulty) ? qLabels.difficulty : [];
            if (!diff.every((d) => qDiff.includes(d))) return false;
          }
          if (age.length > 0) {
            const qAge = Array.isArray(qLabels.ageRange) ? qLabels.ageRange : [];
            if (!age.every((a) => qAge.includes(a))) return false;
          }
          if (subj.length > 0) {
            const qSubj = Array.isArray(qLabels.subject) ? qLabels.subject : [];
            if (!subj.every((s) => qSubj.includes(s))) return false;
          }
          if (filterDate) {
            const startIso = `${filterDate}T00:00:00.000Z`;
            const endIso = `${filterDate}T23:59:59.999Z`;
            if (!q.created_at || q.created_at < startIso || q.created_at > endIso) return false;
          }
          return true;
        });
      } else {
        let query = supabase.from('questions').select('*');
        if (searchTerm.trim()) query = query.ilike('body', `%${searchTerm.trim()}%`);
        if (diff.length > 0) query = query.contains('labels', { difficulty: diff });
        if (age.length > 0) query = query.contains('labels', { ageRange: age });
        if (subj.length > 0) query = query.contains('labels', { subject: subj });
        if (filterDate) query = query.gte('created_at', `${filterDate}T00:00:00.000Z`).lte('created_at', `${filterDate}T23:59:59.999Z`);
        const { data, error } = await query;
        if (reqId !== requestIdRef.current || !mountedRef.current) return;
        if (error) throw new Error(error.message || 'Gagal memuat butir soal.');
        rows = Array.isArray(data) ? (data as QuestionRow[]) : [];
      }

      if (rows.length === 0) {
        return alert('Tidak ditemukan butir soal yang cocok dengan filter aktif.');
      }
      const candidateRows = rows.filter(q => !existingIds.includes(q.id));
      if (candidateRows.length === 0) {
        return alert('Seluruh butir soal yang memenuhi filter sudah ada di dalam latihan/kuis ini.');
      }
      const shuffled = [...candidateRows].sort(() => 0.5 - Math.random());
      onAddSelected(shuffled.slice(0, count));
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      if (reqId !== requestIdRef.current || !mountedRef.current) return;
      alert(err instanceof Error ? `Gagal: ${err.message}` : 'Gagal memuat butir soal.');
    } finally {
      inFlightRef.current = false;
      if (reqId === requestIdRef.current && mountedRef.current) {
        setIsRandomizing(false);
      }
    }
  };

  const isAllSelected = questionsList.length > 0 && questionsList.every(q => selectedIds.includes(q.id));

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-background/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
      <div className="bg-card border border-[#E6E4DD] shadow-2xl rounded-xl w-full max-w-5xl h-[88vh] max-h-[88vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E6E4DD] bg-[#F8F7F4] shrink-0">
          <div>
            <h3 className="font-serif text-lg font-bold text-foreground flex items-center gap-2">
              <Database className="w-4 h-4 text-[#1F5138]" /> Pustaka &amp; Injeksi Butir Soal
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {contextTitle ? `Menautkan butir soal ke: ${contextTitle}` : 'Pilih dari pustaka terpusat atau impor cepat butir soal baru.'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center p-0.5 bg-background rounded-lg border border-[#E6E4DD]">
              <button
                type="button"
                onClick={() => setActiveTab('browse')}
                className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-md text-xs font-medium transition-colors ${
                  activeTab === 'browse' ? 'bg-[#23533B] text-white shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <BookOpen className="size-3.5" /> Pustaka Bank Soal
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('quick-import')}
                className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-md text-xs font-medium transition-colors ${
                  activeTab === 'quick-import' ? 'bg-[#23533B] text-white shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Sparkles className="size-3.5" /> Impor Cepat (Markdown / AI)
              </button>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {activeTab === 'quick-import' ? (
          <PickerQuickImportTab contextTitle={contextTitle} onAddSelected={onAddSelected} onClose={onClose} />
        ) : (
          <>
            <PickerBrowseToolbar
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              isAllSelected={isAllSelected}
              onSelectAllVisible={selectAllVisible}
              onOpenFilter={() => setFilterModalOpen(true)}
              filterLabels={filterLabels}
              filterDate={filterDate}
              randomCount={randomCount}
              setRandomCount={setRandomCount}
              isRandomizing={isRandomizing}
              totalQuestions={totalQuestions}
              onRandomInject={handleRandomInject}
              selectedCount={selectedIds.length}
              onAddSelected={() => onAddSelected(questionsList.filter(q => selectedIds.includes(q.id)))}
            />

            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-[#F8F7F4]/30 relative min-h-0">
              {loading && (
                <div className="absolute inset-0 bg-background/60 backdrop-blur-2xs z-10 flex flex-col items-center justify-center">
                  <div className="w-7 h-7 border-3 border-[#23533B] border-t-transparent rounded-full animate-spin" />
                  <p className="mt-3 text-xs font-medium text-muted-foreground">Memuat butir soal...</p>
                </div>
              )}
              {errorMsg && (
                <div className="p-3 mb-3 bg-destructive/10 text-destructive border border-destructive/20 rounded-lg text-xs font-medium">
                  Error: {errorMsg}
                </div>
              )}
              {!loading && questionsList.length === 0 && !errorMsg ? (
                <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground p-8">
                  <Database className="w-10 h-10 mb-2 opacity-20" />
                  <p className="text-xs font-semibold">Tidak ada soal yang ditemukan.</p>
                  <p className="text-[11px] opacity-70 mt-0.5">Ubah kata kunci pencarian atau gunakan tab &apos;Impor Cepat&apos;.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {questionsList.map(q => (
                    <PickerQuestionCard
                      key={q.id}
                      question={q}
                      isSelected={selectedIds.includes(q.id)}
                      isExisting={existingIds.includes(q.id)}
                      onToggle={toggleSelection}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="p-3 border-t border-[#E6E4DD] bg-card flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground font-medium shrink-0">
              <div className="bg-[#F8F7F4] px-3 py-1.5 rounded-lg border border-[#E6E4DD] font-mono text-xs tabular-nums text-muted-foreground">
                Menampilkan <strong className="text-foreground font-semibold">{(currentPage - 1) * itemsPerPage + (questionsList.length > 0 ? 1 : 0)}</strong> - <strong className="text-foreground font-semibold">{Math.min(currentPage * itemsPerPage, totalQuestions)}</strong> dari <strong className="text-foreground font-semibold">{totalQuestions}</strong> soal
              </div>
              <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums">
                <Button variant="outline" size="sm" onClick={handlePrevPage} disabled={currentPage === 1 || loading} className="h-8 px-3.5 rounded-lg border-[#E6E4DD] text-xs gap-1 font-mono">
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </Button>
                <Button variant="outline" size="sm" onClick={handleNextPage} disabled={currentPage * itemsPerPage >= totalQuestions || loading} className="h-8 px-3.5 rounded-lg border-[#E6E4DD] text-xs gap-1 font-mono">
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      <PickerFilterModal
        isOpen={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        filterDate={filterDate}
        setFilterDate={setFilterDate}
        filterLabels={filterLabels}
        setFilterLabels={setFilterLabels}
      />
    </div>
  , document.body);
}
