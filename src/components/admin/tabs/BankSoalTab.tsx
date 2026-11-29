import React, { useState } from 'react';
import { useBankSoalVM } from '@/viewmodels/useBankSoalVM';
import { BankSoalToolbar } from '@/components/admin/bankSoal/BankSoalToolbar';
import { BankSoalHeader } from '@/components/admin/bankSoal/BankSoalHeader';
import { BankSoalFeedList } from '@/components/admin/bankSoal/BankSoalFeedList';
import { BankSoalInspector } from '@/components/admin/bankSoal/BankSoalInspector';
import {
  BankSoalFilterModal,
  BankSoalBulkModal,
  BankSoalImportModal,
} from '@/components/admin/bankSoal/BankSoalModals';
import { BankSoalQuestionModal } from '@/components/admin/bankSoal/BankSoalQuestionModal';
import { EditorialToast } from '@/components/ui/editorial-toast';
import type { QuestionRow } from '@/lib/types';
import type { QuestionInputDTO } from '@/lib/questionSerializer';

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

  const totalPages = Math.max(1, Math.ceil(totalQuestions / itemsPerPage));

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-3 duration-300 pb-20 text-left">
      {/* Unboxed Warm Academic Editorial Header */}
      <BankSoalHeader
        totalQuestions={totalQuestions}
        selectedCount={selectedIds.length}
        onOpenCreateModal={handleOpenCreateModal}
        onOpenImportModal={() => setImportModalOpen(true)}
        onOpenTaxonomyModal={() => setFilterModalOpen(true)}
        onOpenBulkModal={() => setBulkModalOpen(true)}
        onBulkDelete={handleBulkDelete}
      />

      {/* Ephemeral Non-Blocking Editorial Toast (Zero CLS) */}
      <EditorialToast
        message={errorMsg || null}
        onClear={() => setErrorMsg('')}
        isError={true}
      />

      {/* Filter and Search Sub-bar */}
      <BankSoalToolbar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        filterType={filterType}
        onFilterTypeChange={setFilterType}
        selectedCount={selectedIds.length}
        isAllVisibleSelected={isAllVisibleSelected}
        onSelectAllVisible={selectAllVisible}
        onOpenBulkModal={() => setBulkModalOpen(true)}
        onBulkDelete={handleBulkDelete}
      />

      {/* Cockpit Architecture: Full Width Grid or Split Feed & Inspector */}
      <div className="flex flex-col lg:flex-row gap-4 h-[740px]">
        <BankSoalFeedList
          questionsList={questionsList}
          loading={loading}
          selectedIds={selectedIds}
          activeQuestionId={activeQuestionId}
          isInspectorOpen={Boolean(activeQuestion)}
          currentPage={currentPage}
          totalPages={totalPages}
          totalQuestions={totalQuestions}
          itemsPerPage={itemsPerPage}
          onSetItemsPerPage={setItemsPerPage}
          onPrevPage={handlePrevPage}
          onNextPage={handleNextPage}
          onToggleSelect={toggleSelection}
          onSelectActive={setActiveQuestionId}
          onDeleteQuestion={handleDeleteQuestion}
          onOpenEditModal={handleOpenEditModal}
        />

        {activeQuestion && (
          <div className="lg:w-[42%] h-full animate-in fade-in zoom-in-95 duration-150">
            <BankSoalInspector
              activeQuestionRow={activeQuestion}
              onCloseActive={() => setActiveQuestionId(null)}
              onDeleteActive={handleDeleteQuestion}
              onEditActive={handleOpenEditModal}
            />
          </div>
        )}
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
