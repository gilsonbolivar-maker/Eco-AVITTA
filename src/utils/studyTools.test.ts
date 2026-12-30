import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createFlashcard,
  DAY_MS,
  formatNextReviewLabel,
  getBreathingPhase,
  getDueFlashcards,
  removeMaterialBookmark,
  reviewFlashcard,
  updateMaterialPosition,
  upsertMaterialBookmark,
} from './studyTools';

test('flashcard spaced repetition advances 1 -> 3 -> 7 -> 14 -> 30 days on good ratings', () => {
  const t0 = 1_700_000_000_000;
  let card = createFlashcard({
    id: 'fc-1',
    areaId: 'area-estudar',
    question: 'Qual a função do hipocampo?',
    answer: 'Consolidação da memória de longo prazo.',
    nowMs: t0,
  });

  assert.equal(card.intervalDays, 0);
  assert.equal(getDueFlashcards([card], t0).length, 1);

  card = reviewFlashcard(card, 'good', t0);
  assert.equal(card.intervalDays, 1);
  assert.equal(card.nextReviewAt, t0 + 1 * DAY_MS);
  assert.equal(getDueFlashcards([card], t0 + 1000).length, 0);
  assert.equal(formatNextReviewLabel(card.nextReviewAt, t0), 'Próxima revisão em 1 dia');

  card = reviewFlashcard(card, 'good', t0 + 1 * DAY_MS);
  assert.equal(card.intervalDays, 3);
  assert.equal(formatNextReviewLabel(card.nextReviewAt, t0 + 1 * DAY_MS), 'Próxima revisão em 3 dias');

  card = reviewFlashcard(card, 'good', t0 + 4 * DAY_MS);
  assert.equal(card.intervalDays, 7);

  card = reviewFlashcard(card, 'again', t0 + 11 * DAY_MS);
  assert.equal(card.intervalDays, 0);
  assert.equal(card.repetitions, 0);
  assert.equal(formatNextReviewLabel(card.nextReviewAt, t0 + 11 * DAY_MS), 'Pronto para revisar hoje');
});

test('flashcard easy rating jumps ahead smoothly', () => {
  const t0 = 1_700_000_000_000;
  const card = createFlashcard({
    id: 'fc-2',
    areaId: 'area-estudar',
    question: 'O que é revisão ativa?',
    answer: 'Testar a própria memória em vez de só reler.',
    nowMs: t0,
  });

  const reviewed = reviewFlashcard(card, 'easy', t0);
  assert.equal(reviewed.intervalDays, 3);
  assert.equal(reviewed.repetitions, 1);
});

test('breathing cycle phases progress smoothly through inhale, hold, exhale, rest', () => {
  assert.equal(getBreathingPhase(0).key, 'inhale');
  assert.equal(getBreathingPhase(3).secondsRemainingInPhase, 1);
  assert.equal(getBreathingPhase(4).key, 'hold');
  assert.equal(getBreathingPhase(8).key, 'exhale');
  assert.equal(getBreathingPhase(12).key, 'rest');
  assert.equal(getBreathingPhase(16).key, 'inhale');
});

test('material progress saves PDF page, scroll ratio, and bookmarks cleanly', () => {
  const t0 = 1_700_000_000_000;
  let progress = updateMaterialPosition({}, 'mat-1', { lastPdfPage: 7 }, t0);
  assert.equal(progress['mat-1'].lastPdfPage, 7);

  progress = updateMaterialPosition(progress, 'mat-1', { lastTextScrollRatio: 0.4521 }, t0 + 100);
  assert.equal(progress['mat-1'].lastTextScrollRatio, 0.452);

  progress = upsertMaterialBookmark(
    progress,
    'mat-1',
    {
      id: 'bm-1',
      label: 'Página 7',
      note: 'Conceito-chave sobre sinapses',
      pdfPage: 7,
      createdAt: t0 + 200,
    },
    t0 + 200
  );
  assert.equal(progress['mat-1'].bookmarks.length, 1);
  assert.equal(progress['mat-1'].bookmarks[0].pdfPage, 7);

  progress = removeMaterialBookmark(progress, 'mat-1', 'bm-1', t0 + 300);
  assert.equal(progress['mat-1'].bookmarks.length, 0);
});
