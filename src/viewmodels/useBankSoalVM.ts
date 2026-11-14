'use client';

import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import type { Question, QuestionRow } from '@/lib/types';
import type { LabelTaxonomy } from '@/components/exam/LabelSelector';
import { parseMarkdown } from '@/lib/parser';
import { QuestionInputDTO } from '@/lib/questionSerializer';
import {
  prepareImportRows,
  bulkApplyLabelsToSupabase,
  deleteQuestionFromSupabase,
  bulkDeleteQuestionsFromSupabase,
  createQuestionInSupabase,
  updateQuestionInSupabase,
} from './admin/bankSoalOperations';

export function useBankSoalVM() {
  const [questionsList, setQuestionsList] = useState<QuestionRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'MCQ' | 'ESSAY'>('ALL');
  const [filterDate, setFilterDate] = useState('');
  const [filterLabels, setFilterLabels] = useState<{ difficulty: string[]; ageRange: string[]; subject: string[] }>({
    difficulty: [],
    ageRange: [],
    subject: [],
  });

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(null);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [parsedImport, setParsedImport] = useState<Question[]>([]);
  const [activeImportIdx, setActiveImportIdx] = useState<number | null>(null);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const loadQuestions = useCallback(async (page: number = 1, searchOverride?: string) => {
    setLoading(true);
    const from = (page - 1) * itemsPerPage;
    const to = from + itemsPerPage - 1;

    let query = supabase.from('questions').select('*', { count: 'exact' });

    const effectiveSearch = (searchOverride !== undefined ? searchOverride : debouncedSearchTerm).trim();
    if (effectiveSearch) {
      query = query.ilike('body', `%${effectiveSearch}%`);
    }

    if (filterType !== 'ALL') {
      query = query.eq('type', filterType);
    }

    if (filterLabels?.difficulty && filterLabels.difficulty.length > 0) {
      const cleaned = filterLabels.difficulty.filter(Boolean);
      if (cleaned.length > 0) {
        query = query.contains('labels', { difficulty: cleaned });
      }
    }
    if (filterLabels?.ageRange && filterLabels.ageRange.length > 0) {
      const cleaned = filterLabels.ageRange.filter(Boolean);
      if (cleaned.length > 0) {
        query = query.contains('labels', { ageRange: cleaned });
      }
    }
    if (filterLabels?.subject && filterLabels.subject.length > 0) {
      const cleaned = filterLabels.subject.filter(Boolean);
      if (cleaned.length > 0) {
        query = query.contains('labels', { subject: cleaned });
      }
    }

    if (filterDate) {
      const startDate = new Date(`${filterDate}T00:00:00`);
      const endDate = new Date(`${filterDate}T23:59:59.999`);
      if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
        query = query.gte('created_at', startDate.toISOString()).lte('created_at', endDate.toISOString());
      }
    }

    query = query.order('created_at', { ascending: false }).range(from, to);

    const { data, error, count } = await query;
    setLoading(false);
    if (error) {
      setErrorMsg(error.message);
    } else {
      if (data) setQuestionsList(data);
      if (count !== null) setTotalQuestions(count);
      setCurrentPage(page);
    }
  }, [itemsPerPage, debouncedSearchTerm, filterType, filterLabels, filterDate]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadQuestions(1);
  }, [loadQuestions]);

  const handleNextPage = () => {
    if (currentPage * itemsPerPage < totalQuestions) loadQuestions(currentPage + 1);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) loadQuestions(currentPage - 1);
  };

  const toggleSelection = (id: string) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const selectAllVisible = () => {
    const visibleIds = questionsList.map(q => q.id);
    const allSelected = visibleIds.every(id => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds(prev => prev.filter(id => !visibleIds.includes(id)));
    } else {
      setSelectedIds(prev => {
        const next = new Set([...prev, ...visibleIds]);
        return Array.from(next);
      });
    }
  };

  const handleParseImport = () => {
    try {
      const q = parseMarkdown(importText);
      setParsedImport(q);
    } catch (e: unknown) {
      setErrorMsg('Gagal parsing markdown: ' + (e instanceof Error ? e.message : String(e)));
    }
  };

  const handleCommitImport = async () => {
    if (parsedImport.length === 0) return;
    setLoading(true);
    const rowsToInsert = prepareImportRows(parsedImport);
    const { error } = await supabase.from('questions').insert(rowsToInsert);
    setLoading(false);

    if (error) {
      setErrorMsg(error.message);
    } else {
      setImportModalOpen(false);
      setImportText('');
      setParsedImport([]);
      setActiveImportIdx(null);
      loadQuestions(1);
    }
  };

  const handleUpdateImportLabel = (idx: number, newLabels: LabelTaxonomy | Record<string, string[]>) => {
    setParsedImport(prev => {
      const copy = [...prev];
      const flatLabels: string[] = [];
      Object.entries(newLabels).forEach(([key, arr]) => {
        if (Array.isArray(arr)) {
          arr.forEach(val => flatLabels.push(`${key}=${val}`));
        }
      });
      copy[idx] = { ...copy[idx], labels: flatLabels };
      return copy;
    });
  };

  const handleBulkApplyLabels = async (labelObj: LabelTaxonomy | Record<string, string[]>) => {
    setLoading(true);
    const res = await bulkApplyLabelsToSupabase(selectedIds, labelObj);
    if (!res.success && res.error) {
      setErrorMsg('Gagal melakukan bulk update: ' + res.error);
    }
    setLoading(false);
    setSelectedIds([]);
    await loadQuestions(currentPage);
  };

  const handleDeleteQuestion = async (id: string): Promise<boolean> => {
    setLoading(true);
    const res = await deleteQuestionFromSupabase(id);
    setLoading(false);
    if (!res.success) {
      setErrorMsg('Gagal menghapus butir soal: ' + (res.error || 'Unknown error'));
      return false;
    }
    if (activeQuestionId === id) setActiveQuestionId(null);
    setSelectedIds(prev => prev.filter(x => x !== id));
    loadQuestions(currentPage);
    return true;
  };

  const handleBulkDelete = async (): Promise<boolean> => {
    if (selectedIds.length === 0) return false;
    setLoading(true);
    const res = await bulkDeleteQuestionsFromSupabase(selectedIds);
    setLoading(false);
    if (!res.success) {
      setErrorMsg('Gagal menghapus soal terpilih: ' + (res.error || 'Unknown error'));
      return false;
    }
    if (activeQuestionId && selectedIds.includes(activeQuestionId)) {
      setActiveQuestionId(null);
    }
    setSelectedIds([]);
    loadQuestions(currentPage);
    return true;
  };

  const handleUpdateSingleQuestionLabels = async (id: string, labels: Record<string, string[]>): Promise<boolean> => {
    const target = questionsList.find(q => q.id === id);
    if (!target) return false;
    const rest = { ...target } as QuestionRow & { count?: unknown };
    delete rest.count;
    const { error } = await supabase.from('questions').upsert([{ ...rest, labels }]);
    if (error) {
      setErrorMsg('Gagal memperbarui label soal: ' + error.message);
      return false;
    }
    setQuestionsList(prev => prev.map(q => (q.id === id ? { ...q, labels } : q)));
    return true;
  };

  const handleCreateQuestion = async (dto: QuestionInputDTO): Promise<boolean> => {
    setLoading(true);
    const res = await createQuestionInSupabase(dto);
    setLoading(false);
    if (!res.success) {
      setErrorMsg('Gagal membuat butir soal: ' + (res.error || 'Unknown error'));
      return false;
    }
    loadQuestions(1);
    return true;
  };

  const handleUpdateQuestion = async (id: string, dto: QuestionInputDTO): Promise<boolean> => {
    setLoading(true);
    const res = await updateQuestionInSupabase(id, dto);
    setLoading(false);
    if (!res.success) {
      setErrorMsg('Gagal memperbarui butir soal: ' + (res.error || 'Unknown error'));
      return false;
    }
    loadQuestions(currentPage);
    return true;
  };

  const activeQuestion = questionsList.find(q => q.id === activeQuestionId) || null;

  return {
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
    debouncedSearchTerm,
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
    handleUpdateSingleQuestionLabels,
    handleCreateQuestion,
    handleUpdateQuestion,
    loadQuestions,
  };
}
