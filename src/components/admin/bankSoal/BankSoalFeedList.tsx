import React from 'react';
import type { QuestionRow } from '@/lib/types';
import { BankSoalQuestionCard } from './BankSoalQuestionCard';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface BankSoalFeedListProps {
  questionsList: QuestionRow[];
  loading: boolean;
  selectedIds: string[];
  activeQuestionId: string | null;
  isInspectorOpen?: boolean;
  currentPage: number;
  totalPages: number;
  totalQuestions: number;
  itemsPerPage: number;
  onSetItemsPerPage: (val: number) => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  onToggleSelect: (id: string) => void;
  onSelectActive: (id: string) => void;
  onDeleteQuestion: (id: string) => void;
  onOpenEditModal: (row: QuestionRow) => void;
}

export function BankSoalFeedList({
  questionsList,
  loading,
  selectedIds,
  activeQuestionId,
  isInspectorOpen = Boolean(activeQuestionId),
  currentPage,
  totalPages,
  totalQuestions,
  itemsPerPage,
  onSetItemsPerPage,
  onPrevPage,
  onNextPage,
  onToggleSelect,
  onSelectActive,
  onDeleteQuestion,
  onOpenEditModal,
}: BankSoalFeedListProps) {
  return (
    <div className={`flex flex-col border border-[#E6E4DD] rounded-xl bg-card overflow-hidden shadow-2xs ${isInspectorOpen ? 'lg:w-[58%]' : 'w-full'}`}>
      {/* Scrollable Questions List */}
      <div className="flex-1 overflow-y-auto p-3 custom-scrollbar">
        {loading && questionsList.length === 0 ? (
          <div className="space-y-2.5 p-1">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-28 rounded-xl bg-muted/30 border border-border/40 animate-pulse"
              />
            ))}
          </div>
        ) : questionsList.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground text-xs font-medium">
            Tidak ada butir soal yang sesuai dengan kueri atau filter taksonomi.
          </div>
        ) : (
          <div className={isInspectorOpen ? "space-y-2.5" : "grid grid-cols-1 md:grid-cols-2 gap-2.5"}>
            {questionsList.map((q) => (
              <BankSoalQuestionCard
                key={q.id}
                questionRow={q}
                isSelected={selectedIds.includes(q.id)}
                isActive={activeQuestionId === q.id}
                onToggleSelect={onToggleSelect}
                onSelectActive={onSelectActive}
                onDelete={onDeleteQuestion}
                onEdit={onOpenEditModal}
              />
            ))}
          </div>
        )}
      </div>

      {/* Feed Pagination Command Bar */}
      <div className="px-4 py-2.5 border-t border-[#E6E4DD] bg-[#F8F7F4] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-muted-foreground">
          <span className="font-mono">
            Hal {currentPage} / {totalPages}
          </span>
          <span className="text-muted-foreground/40">•</span>
          <span className="font-mono">Total {totalQuestions} soal</span>
          <span className="text-muted-foreground/40">•</span>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <span>Per Hal:</span>
            <select
              className="bg-background border border-[#E6E4DD] rounded-md px-1.5 py-0.5 text-xs font-mono focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
              value={itemsPerPage}
              onChange={(e) => onSetItemsPerPage(Number(e.target.value))}
            >
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
            </select>
          </label>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="xs"
            onClick={onPrevPage}
            disabled={currentPage === 1}
            className="h-7 px-2.5 rounded-lg border-[#E6E4DD] font-semibold gap-1 text-xs hover:bg-[#F1EFEA]"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Prev
          </Button>
          <Button
            variant="outline"
            size="xs"
            onClick={onNextPage}
            disabled={currentPage >= totalPages}
            className="h-7 px-2.5 rounded-lg border-[#E6E4DD] font-semibold gap-1 text-xs hover:bg-[#F1EFEA]"
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
