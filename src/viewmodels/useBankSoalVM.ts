'use client';

import { useState, useCallback, useEffect } from 'react';
import { supabase, isLocalLanMode, isMockMode } from '@/lib/supabase';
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

  const [requestState] = useState(() => ({
    requestId: 0,
    abortController: null as AbortController | null,
    mounted: true,
  }));

  useEffect(() => {
    requestState.mounted = true;
    return () => {
      requestState.mounted = false;
      requestState.abortController?.abort();
    };
  }, [requestState]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const loadQuestions = useCallback(async (page: number = 1, searchOverride?: string) => {
    requestState.abortController?.abort();
    const controller = new AbortController();
    requestState.abortController = controller;
    const requestId = ++requestState.requestId;

    setLoading(true);
    const from = (page - 1) * itemsPerPage;
    const to = from + itemsPerPage - 1;
    const effectiveSearch = (searchOverride !== undefined ? searchOverride : debouncedSearchTerm).trim();

    try {
      if (!isLocalLanMode && !isMockMode) {
        const params = new URLSearchParams();
        if (filterType !== 'ALL') {
          params.set('type', filterType);
        }
        if (effectiveSearch) {
          params.set('search', effectiveSearch);
        }
        params.set('offset', String(from));
        params.set('limit', String(itemsPerPage));
        params.set('count', 'exact');

        const res = await fetch(`/api/admin/questions?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!requestState.mounted || requestId !== requestState.requestId) return;

        const text = await res.text();
        let json: { data?: unknown; count?: number | null; error?: string | null } | null = null;
        if (text) {
          try {
            json = JSON.parse(text) as { data?: unknown; count?: number | null; error?: string | null };
          } catch {
            json = null;
          }
        }

        if (!res.ok || json?.error) {
          setErrorMsg(json?.error || `HTTP ${res.status}`);
          return;
        }

        const rows = Array.isArray(json?.data) ? (json.data as QuestionRow[]) : [];
        setQuestionsList(rows);
        setTotalQuestions(typeof json?.count === 'number' ? json.count : rows.length);
        setCurrentPage(page);
        return;
      }

      let query = supabase.from('questions').select('*', { count: 'exact' });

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
      if (!requestState.mounted || requestId !== requestState.requestId) return;

      if (error) {
        setErrorMsg(error.message);
      } else {
        setQuestionsList(Array.isArray(data) ? data : []);
        if (count !== null) setTotalQuestions(count);
        setCurrentPage(page);
      }
    } catch (e: unknown) {
      if (e instanceof Error && e.name === 'AbortError') return;
      if (!requestState.mounted || requestId !== requestState.requestId) return;
      setErrorMsg(e instanceof Error ? e.message : String(e));
    } finally {
      if (requestState.mounted && requestId === requestState.requestId) {
        setLoading(false);
      }
    }
  }, [itemsPerPage, debouncedSearchTerm, filterType, filterLabels, filterDate, requestState]);

  useEffect(() => {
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
    try {
      const res = await fetch('/api/admin/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: rowsToInsert }),
      });
      const json = (await res.json().catch(() => null)) as { error?: string | null } | null;
      setLoading(false);

      if (!res.ok || json?.error) {
        setErrorMsg(json?.error || `HTTP ${res.status}`);
      } else {
        setImportModalOpen(false);
        setImportText('');
        setParsedImport([]);
        setActiveImportIdx(null);
        loadQuestions(1);
      }
    } catch (e: unknown) {
      setLoading(false);
      setErrorMsg(e instanceof Error ? e.message : String(e));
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
    try {
      const res = await fetch('/api/admin/questions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, labels }),
      });
      const json = (await res.json().catch(() => null)) as { error?: string | null } | null;
      if (!res.ok || json?.error) {
        setErrorMsg('Gagal memperbarui label soal: ' + (json?.error || `HTTP ${res.status}`));
        return false;
      }
      setQuestionsList(prev => prev.map(q => (q.id === id ? { ...q, labels } : q)));
      return true;
    } catch (e: unknown) {
      setErrorMsg('Gagal memperbarui label soal: ' + (e instanceof Error ? e.message : String(e)));
      return false;
    }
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
