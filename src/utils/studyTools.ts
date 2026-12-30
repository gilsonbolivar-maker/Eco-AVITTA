import type {
  Flashcard,
  FlashcardRating,
  MaterialBookmark,
  MaterialProgress,
} from '../types';

export const DAY_MS = 24 * 60 * 60 * 1000;
export const SPACED_INTERVALS_DAYS = [1, 3, 7, 14, 30] as const;

export interface CreateFlashcardInput {
  id: string;
  areaId: string;
  materialId?: string;
  materialTitle?: string;
  question: string;
  answer: string;
  nowMs: number;
}

export function createFlashcard(input: CreateFlashcardInput): Flashcard {
  return {
    id: input.id,
    areaId: input.areaId,
    materialId: input.materialId,
    materialTitle: input.materialTitle,
    question: input.question.trim(),
    answer: input.answer.trim(),
    intervalDays: 0,
    repetitions: 0,
    nextReviewAt: input.nowMs,
    createdAt: input.nowMs,
  };
}

export function reviewFlashcard(
  card: Flashcard,
  rating: FlashcardRating,
  nowMs: number
): Flashcard {
  if (rating === 'again') {
    return {
      ...card,
      intervalDays: 0,
      repetitions: 0,
      nextReviewAt: nowMs,
      lastReviewedAt: nowMs,
    };
  }

  const nextStepIndex =
    rating === 'easy'
      ? Math.min(SPACED_INTERVALS_DAYS.length - 1, card.repetitions + 1)
      : Math.min(SPACED_INTERVALS_DAYS.length - 1, card.repetitions);

  const nextIntervalDays = SPACED_INTERVALS_DAYS[nextStepIndex];
  return {
    ...card,
    intervalDays: nextIntervalDays,
    repetitions: card.repetitions + 1,
    nextReviewAt: nowMs + nextIntervalDays * DAY_MS,
    lastReviewedAt: nowMs,
  };
}

export function getDueFlashcards(cards: Flashcard[], nowMs: number): Flashcard[] {
  return cards
    .filter((card) => card.nextReviewAt <= nowMs)
    .sort((a, b) => a.nextReviewAt - b.nextReviewAt);
}

export function formatNextReviewLabel(nextReviewAt: number, nowMs: number): string {
  const diffMs = nextReviewAt - nowMs;
  if (diffMs <= 0) {
    return 'Pronto para revisar hoje';
  }
  const days = Math.max(1, Math.round(diffMs / DAY_MS));
  if (days === 1) {
    return 'Próxima revisão em 1 dia';
  }
  return `Próxima revisão em ${days} dias`;
}

export interface BreathingPhase {
  key: 'inhale' | 'hold' | 'exhale' | 'rest';
  label: string;
  guidance: string;
  scale: number;
  secondsRemainingInPhase: number;
}

const BREATHING_CYCLE: Array<{
  key: BreathingPhase['key'];
  label: string;
  guidance: string;
  durationSec: number;
  scale: number;
}> = [
  {
    key: 'inhale',
    label: 'Inspire devagar',
    guidance: 'Puxe o ar pelo nariz com calma.',
    durationSec: 4,
    scale: 1.16,
  },
  {
    key: 'hold',
    label: 'Segure suave',
    guidance: 'Solte os ombros e relaxe o maxilar.',
    durationSec: 4,
    scale: 1.16,
  },
  {
    key: 'exhale',
    label: 'Expire devagar',
    guidance: 'Solte o ar pela boca sem pressa.',
    durationSec: 4,
    scale: 0.86,
  },
  {
    key: 'rest',
    label: 'Descanse o olhar',
    guidance: 'Olhe para um ponto distante por alguns segundos.',
    durationSec: 4,
    scale: 0.86,
  },
];

export function getBreathingPhase(elapsedSeconds: number): BreathingPhase {
  const totalCycle = BREATHING_CYCLE.reduce((acc, item) => acc + item.durationSec, 0);
  const safeSec = Math.max(0, Math.floor(elapsedSeconds)) % totalCycle;

  let cursor = 0;
  for (const phase of BREATHING_CYCLE) {
    if (safeSec < cursor + phase.durationSec) {
      return {
        key: phase.key,
        label: phase.label,
        guidance: phase.guidance,
        scale: phase.scale,
        secondsRemainingInPhase: cursor + phase.durationSec - safeSec,
      };
    }
    cursor += phase.durationSec;
  }

  const fallback = BREATHING_CYCLE[0];
  return {
    key: fallback.key,
    label: fallback.label,
    guidance: fallback.guidance,
    scale: fallback.scale,
    secondsRemainingInPhase: fallback.durationSec,
  };
}

export function upsertMaterialBookmark(
  progressMap: Record<string, MaterialProgress>,
  materialId: string,
  bookmark: MaterialBookmark,
  nowMs: number
): Record<string, MaterialProgress> {
  const existing = progressMap[materialId] ?? {
    materialId,
    bookmarks: [],
    updatedAt: nowMs,
  };
  return {
    ...progressMap,
    [materialId]: {
      ...existing,
      bookmarks: [bookmark, ...existing.bookmarks],
      updatedAt: nowMs,
    },
  };
}

export function removeMaterialBookmark(
  progressMap: Record<string, MaterialProgress>,
  materialId: string,
  bookmarkId: string,
  nowMs: number
): Record<string, MaterialProgress> {
  const existing = progressMap[materialId];
  if (!existing) return progressMap;
  return {
    ...progressMap,
    [materialId]: {
      ...existing,
      bookmarks: existing.bookmarks.filter((b) => b.id !== bookmarkId),
      updatedAt: nowMs,
    },
  };
}

export function updateMaterialPosition(
  progressMap: Record<string, MaterialProgress>,
  materialId: string,
  patch: { lastPdfPage?: number; lastTextScrollRatio?: number },
  nowMs: number
): Record<string, MaterialProgress> {
  const existing = progressMap[materialId] ?? {
    materialId,
    bookmarks: [],
    updatedAt: nowMs,
  };
  return {
    ...progressMap,
    [materialId]: {
      ...existing,
      ...(patch.lastPdfPage !== undefined
        ? { lastPdfPage: Math.max(1, Math.round(patch.lastPdfPage)) }
        : {}),
      ...(patch.lastTextScrollRatio !== undefined
        ? {
            lastTextScrollRatio: Math.min(1, Math.max(0, Number(patch.lastTextScrollRatio.toFixed(3)))),
          }
        : {}),
      updatedAt: nowMs,
    },
  };
}
