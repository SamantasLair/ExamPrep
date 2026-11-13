import { useMemo } from 'react';
import type { Question } from '@/lib/types';

export interface TopicCluster {
  topic: string;
  total: number;
  wrong: number;
  correct: number;
  questions: {
    q: Question;
    index: number;
    status: 'correct' | 'wrong' | 'unanswered';
  }[];
}

export function useReviewTopicClusters(
  questions: Question[],
  responses: Record<string | number, string>
) {
  return useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let unanswered = 0;
    const statusMap: Record<string, 'correct' | 'wrong' | 'unanswered'> = {};
    const clusterMap: Record<string, TopicCluster> = {};

    questions.forEach((q, idx) => {
      const userAns = responses[q.id];
      let st: 'correct' | 'wrong' | 'unanswered' = 'unanswered';
      if (userAns === undefined || userAns === '') {
        unanswered++;
        statusMap[q.id] = 'unanswered';
        st = 'unanswered';
      } else if (q.correctAnswer && userAns === q.correctAnswer) {
        correct++;
        statusMap[q.id] = 'correct';
        st = 'correct';
      } else {
        wrong++;
        statusMap[q.id] = 'wrong';
        st = 'wrong';
      }

      const primaryTopic = (
        q.labels && q.labels.length > 0
          ? q.labels[0]
          : q.stimulus_id
            ? 'Pemahaman Teks'
            : q.type === 'MCQ'
              ? 'Pilihan Ganda Umum'
              : q.type === 'ESSAY'
                ? 'Analisis & Esai'
                : 'Penalaran Umum'
      ).trim();

      if (!clusterMap[primaryTopic]) {
        clusterMap[primaryTopic] = { topic: primaryTopic, total: 0, wrong: 0, correct: 0, questions: [] };
      }
      clusterMap[primaryTopic].total++;
      if (st === 'wrong') clusterMap[primaryTopic].wrong++;
      if (st === 'correct') clusterMap[primaryTopic].correct++;
      clusterMap[primaryTopic].questions.push({ q, index: idx + 1, status: st });
    });

    const topicClusters = Object.values(clusterMap).sort((a, b) => b.wrong - a.wrong);

    return {
      correctCount: correct,
      wrongCount: wrong,
      unansweredCount: unanswered,
      questionStatusMap: statusMap,
      topicClusters
    };
  }, [questions, responses]);
}
