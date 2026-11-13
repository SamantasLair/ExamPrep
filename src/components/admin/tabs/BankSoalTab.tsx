import React, { useState } from 'react';
import { useBankSoalVM } from '@/viewmodels/useBankSoalVM';
import { BankSoalToolbar } from '@/components/admin/bankSoal/BankSoalToolbar';
import { BankSoalQuestionCard } from '@/components/admin/bankSoal/BankSoalQuestionCard';
import { BankSoalInspector } from '@/components/admin/bankSoal/BankSoalInspector';
import {
  BankSoalFilterModal,
  BankSoalBulkModal,
  BankSoalImportModal,
} from '@/components/admin/bankSoal/BankSoalModals';
import { BankSoalQuestionModal } from '@/components/admin/bankSoal/BankSoalQuestionModal';
import type { QuestionRow } from '@/lib/types';
import type { QuestionInputDTO } from '@/lib/questionSerializer';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, X, AlertCircle } from 'lucide-react';

export function BankSoalTab() {
  const {
    questionsList,
    loading,
    errorMsg,
    setErrorMsg,
    currentPage,
    totalQuestions,
    itemsPerPage,
    setItemsPerPage,
    handleNextPage,
    handlePrevPage,
    searchTerm,
    setSearchTerm,
    filterType,
    setFilterType,
    filterDate,
    setFilterDate,
    filterLabels,
    setFilterLabels,
    selectedIds,
    toggleSelection,
    selectAllVisible,
    activeQuestionId,
    setActiveQuestionId,
    activeQuestion,
    importModalOpen,
    setImportModalOpen,
    importText,
    setImportText,
    parsedImport,
    activeImportIdx,
    setActiveImportIdx,
    handleParseImport,
    handleCommitImport,
    handleUpdateImportLabel,
    handleBulkApplyLabels,
    handleDeleteQuestion,
    handleBulkDelete,
    handleCreateQuestion,
    handleUpdateQuestion,
  } = useBankSoalVM();

  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [editingQuestionRow, setEditingQuestionRow] = useState<QuestionRow | null>(null);

  const handleOpenCreateModal = () => {
    setEditingQuestionRow(null);
    setQuestionModalOpen(true);
  };

  const handleOpenEditModal = (row: QuestionRow) => {
    setEditingQuestionRow(row);
    setQuestionModalOpen(true);
  };

  const handleSaveQuestionModal = async (dto: QuestionInputDTO): Promise<boolean> => {
    if (editingQuestionRow) {
      return await handleUpdateQuestion(editingQuestionRow.id, dto);
    }
    return await handleCreateQuestion(dto);
  };

  const isAllVisibleSelected =
    questionsList.length > 0 && questionsList.every((q) => selectedIds.includes(q.id));

  const removeFilterLabel = (category: string, value: string) => {
    setFilterLabels((prev) => ({
      ...prev,
      [category]: ((prev as Record<string, string[]>)[category] || []).filter((v: string) => v !== value),
    }));
  };

  const totalPages = Math.max(1, Math.ceil(totalQuestions / itemsPerPage));

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-3 duration-300 pb-20 text-left">
      {/* Unified Command & Filter Toolbar */}
      <BankSoalToolbar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        filterType={filterType}
        onFilterTypeChange={setFilterType}
        selectedCount={selectedIds.length}
        totalVisible={totalQuestions}
        isAllVisibleSelected={isAllVisibleSelected}
        onSelectAllVisible={selectAllVisible}
        onOpenCreateModal={handleOpenCreateModal}
        onOpenImportModal={() => setImportModalOpen(true)}
        onOpenTaxonomyModal={() => setFilterModalOpen(true)}
        onOpenBulkModal={() => setBulkModalOpen(true)}
        onBulkDelete={handleBulkDelete}
      />

      {/* Dismissible Error Alert */}
      {errorMsg && (
        <div className="p-3 bg-destructive/10 text-destructive border border-destructive/20 rounded-xl flex items-center justify-between text-xs font-medium">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => setErrorMsg('')}
            className="h-6 w-6 p-0 rounded-lg hover:bg-destructive/20"
          >
            <X className="w-3.5 h-3.5" />
          </Button>
        </div>
      )}

      {/* 2-Column Cockpit Architecture (Left: 58% Smart Feed, Right: 42% Live Inspector) */}
      <div className="flex flex-col lg:flex-row gap-4 h-[740px]">
        {/* Left Column: Smart Question Feed */}
        <div className="lg:w-[58%] flex flex-col border border-border/70 rounded-xl bg-card overflow-hidden shadow-xs">
          {/* Scrollable Questions List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 custom-scrollbar">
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
              questionsList.map((q) => (
                <BankSoalQuestionCard
                  key={q.id}
                  questionRow={q}
                  isSelected={selectedIds.includes(q.id)}
                  isActive={activeQuestionId === q.id}
                  onToggleSelect={toggleSelection}
                  onSelectActive={setActiveQuestionId}
                  onDelete={handleDeleteQuestion}
                  onEdit={handleOpenEditModal}
                />
              ))
            )}
          </div>

          {/* Feed Pagination Command Bar */}
          <div className="px-4 py-2.5 border-t border-border/60 bg-muted/20 flex flex-wrap items-center justify-between gap-2 text-xs">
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
                  className="bg-background border border-border/60 rounded-md px-1.5 py-0.5 text-xs font-mono focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                  value={itemsPerPage}
                  onChange={(e) => setItemsPerPage(Number(e.target.value))}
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
                onClick={handlePrevPage}
                disabled={currentPage === 1}
                className="h-7 px-2.5 rounded-lg border-border/60 font-semibold gap-1 text-xs"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </Button>
              <Button
                variant="outline"
                size="xs"
                onClick={handleNextPage}
                disabled={currentPage >= totalPages}
                className="h-7 px-2.5 rounded-lg border-border/60 font-semibold gap-1 text-xs"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Right Column: Live Inspector & Cockpit */}
        <div className="lg:w-[42%] h-full">
          <BankSoalInspector
            activeQuestionRow={activeQuestion}
            onCloseActive={() => setActiveQuestionId(null)}
            onDeleteActive={handleDeleteQuestion}
            onEditActive={handleOpenEditModal}
            totalQuestions={totalQuestions}
            selectedCount={selectedIds.length}
            filterLabels={filterLabels}
            onRemoveFilterLabel={removeFilterLabel}
            onOpenTaxonomyModal={() => setFilterModalOpen(true)}
            onOpenBulkModal={() => setBulkModalOpen(true)}
            onBulkDelete={handleBulkDelete}
          />
        </div>
      </div>

      {/* Modals */}
      <BankSoalFilterModal
        open={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        filterDate={filterDate}
        onFilterDateChange={setFilterDate}
        filterLabels={filterLabels}
        onFilterLabelsChange={setFilterLabels}
      />

      <BankSoalBulkModal
        open={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        selectedCount={selectedIds.length}
        loading={loading}
        onExecute={handleBulkApplyLabels}
      />

      <BankSoalImportModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        loading={loading}
        importText={importText}
        onImportTextChange={setImportText}
        parsedImport={parsedImport}
        activeImportIdx={activeImportIdx}
        onSelectImportIdx={setActiveImportIdx}
        onParseImport={handleParseImport}
        onCommitImport={handleCommitImport}
        onUpdateImportLabel={handleUpdateImportLabel}
      />

      <BankSoalQuestionModal
        open={questionModalOpen}
        onClose={() => {
          setQuestionModalOpen(false);
          setEditingQuestionRow(null);
        }}
        onSave={handleSaveQuestionModal}
        initialData={editingQuestionRow}
      />
    </div>
  );
}
