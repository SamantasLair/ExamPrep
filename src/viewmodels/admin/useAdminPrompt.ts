import { useState, useMemo } from 'react';
import type { LabelTaxonomy } from '@/components/exam/LabelSelector';
import {
  type PromptPreset,
  buildQuestionsPrompt,
  buildStimulusPrompt,
  buildCourseBlueprintPrompt,
} from './promptStudioTemplates';

export function useAdminPrompt() {
  const [preset, setPreset] = useState<PromptPreset>('questions');
  const [promptType, setPromptType] = useState('Pilihan Ganda (PILGAN)');
  const [promptCount, setPromptCount] = useState('10');
  const [promptLang, setPromptLang] = useState('Indonesia');
  const [promptLevel, setPromptLevel] = useState('SMA');
  const [promptContext, setPromptContext] = useState('');
  const [promptOther, setPromptOther] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [promptLabels, setPromptLabels] = useState<LabelTaxonomy>({ difficulty: [], ageRange: [], subject: [] });
  const [tipsRange, setTipsRange] = useState('0-1');
  const [isCustomTips, setIsCustomTips] = useState(false);

  const generatedPrompt = useMemo(() => {
    const config = {
      preset,
      promptType,
      promptCount,
      promptLang,
      promptLevel,
      promptContext,
      promptOther,
      tipsRange,
      difficulty: promptLabels.difficulty || [],
      subjects: promptLabels.subject || [],
      ageRanges: promptLabels.ageRange || [],
    };

    if (preset === 'stimulus') {
      return buildStimulusPrompt(config);
    }
    if (preset === 'course') {
      return buildCourseBlueprintPrompt(config);
    }
    return buildQuestionsPrompt(config);
  }, [preset, promptType, promptCount, promptLang, promptLevel, promptContext, promptOther, promptLabels, tipsRange]);

  const handleCopyPrompt = () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(generatedPrompt).catch(() => {});
      }
    } catch {
      /* ignore clipboard permission errors */
    }
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2500);
  };

  return {
    preset,
    setPreset,
    promptType,
    setPromptType,
    promptCount,
    setPromptCount,
    promptLang,
    setPromptLang,
    promptLevel,
    setPromptLevel,
    promptContext,
    setPromptContext,
    promptOther,
    setPromptOther,
    promptLabels,
    setPromptLabels,
    tipsRange,
    setTipsRange,
    isCustomTips,
    setIsCustomTips,
    copiedPrompt,
    generatedPrompt,
    handleCopyPrompt,
  };
}
