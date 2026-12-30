import React, { useMemo, useState } from 'react';
import { Brain, Check, Eye, Plus, RotateCw, Sparkles, Trash2 } from 'lucide-react';
import type { Flashcard, FlashcardRating } from '../types';
import {
  createFlashcard,
  formatNextReviewLabel,
  getDueFlashcards,
  reviewFlashcard,
} from '../utils/studyTools';
import { generateId } from '../utils/storage';

interface FlashcardStudioProps {
  areaId: string;
  areaName?: string;
  materialId?: string | null;
  materialTitle?: string;
  sessionNotes?: string;
  cards: Flashcard[];
  onAddCard: (card: Flashcard) => void;
  onUpdateCard: (card: Flashcard) => void;
  onDeleteCard: (id: string) => void;
}

export const FlashcardStudio: React.FC<FlashcardStudioProps> = ({
  areaId,
  areaName,
  materialId,
  materialTitle,
  sessionNotes,
  cards,
  onAddCard,
  onUpdateCard,
  onDeleteCard,
}) => {
  const [mode, setMode] = useState<'review' | 'create' | 'list'>('review');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const areaCards = useMemo(
    () => cards.filter((c) => c.areaId === areaId),
    [cards, areaId]
  );

  const dueCards = useMemo(
    () => getDueFlashcards(areaCards, nowMs),
    [areaCards, nowMs]
  );

  const currentDueCard = dueCards[0] ?? null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    const a = answer.trim();
    if (!q || !a) {
      setFormError('Preencha a pergunta e a resposta do cartão.');
      return;
    }
    const createdAt = Date.now();
    const card = createFlashcard({
      id: generateId('card'),
      areaId,
      materialId: materialId || undefined,
      materialTitle: materialTitle && materialId ? materialTitle : undefined,
      question: q,
      answer: a,
      nowMs: createdAt,
    });
    onAddCard(card);
    setQuestion('');
    setAnswer('');
    setFormError(null);
    setNowMs(createdAt);
    setFeedback('Cartão guardado para revisão ativa.');
    setMode('review');
    setShowAnswer(false);
  };

  const handleRate = (rating: FlashcardRating) => {
    if (!currentDueCard) return;
    const t = Date.now();
    const updated = reviewFlashcard(currentDueCard, rating, t);
    onUpdateCard(updated);
    setNowMs(t);
    setShowAnswer(false);
    setFeedback(
      rating === 'again'
        ? 'Sem pressa — esse cartão voltará hoje para fixar melhor.'
        : formatNextReviewLabel(updated.nextReviewAt, t)
    );
  };

  const handlePullFromNotes = () => {
    if (!sessionNotes?.trim()) return;
    const trimmed = sessionNotes.trim();
    const lines = trimmed.split('\n').filter((l) => l.trim().length > 0);
    if (lines.length >= 2 && !question.trim()) {
      setQuestion(lines[0].trim());
      setAnswer(lines.slice(1).join('\n').trim());
    } else {
      setAnswer(trimmed);
    }
  };

  return (
    <div data-testid="flashcard-studio" className="space-y-4">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            aria-pressed={mode === 'review'}
            onClick={() => {
              setMode('review');
              setNowMs(Date.now());
              setShowAnswer(false);
            }}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
              mode === 'review'
                ? 'border-[#4a7c59] bg-[#dcebe0] text-[#1c3d26]'
                : 'border-[#d4ccb9] bg-[#faf7f0] text-[#45564a] hover:border-[#7da688]'
            }`}
          >
            <Brain className="h-4 w-4" aria-hidden="true" />
            <span>Revisar ({dueCards.length})</span>
          </button>

          <button
            type="button"
            aria-pressed={mode === 'create'}
            onClick={() => {
              setMode('create');
              setFormError(null);
            }}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
              mode === 'create'
                ? 'border-[#4a7c59] bg-[#dcebe0] text-[#1c3d26]'
                : 'border-[#d4ccb9] bg-[#faf7f0] text-[#45564a] hover:border-[#7da688]'
            }`}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Novo cartão</span>
          </button>

          <button
            type="button"
            aria-pressed={mode === 'list'}
            onClick={() => setMode('list')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
              mode === 'list'
                ? 'border-[#4a7c59] bg-[#dcebe0] text-[#1c3d26]'
                : 'border-[#d4ccb9] bg-[#faf7f0] text-[#45564a] hover:border-[#7da688]'
            }`}
          >
            <span>Todos ({areaCards.length})</span>
          </button>
        </div>

        {areaName && (
          <span className="text-xs font-medium text-[#516156]">
            Baralho de {areaName}
          </span>
        )}
      </div>

      {feedback && (
        <p
          role="status"
          className="rounded-xl border border-[#b4cfb8] bg-[#e2efe4] px-3.5 py-2 text-xs font-medium text-[#1e4b2b]"
        >
          {feedback}
        </p>
      )}

      {/* REVIEW MODE */}
      {mode === 'review' && (
        <div>
          {currentDueCard ? (
            <div className="space-y-4 rounded-2xl border border-[#cfc7b6] bg-[#fdfbf6] p-5">
              <div className="flex items-center justify-between gap-2 text-xs text-[#516156]">
                <span>Pergunta para recordar</span>
                {currentDueCard.materialTitle && (
                  <span className="truncate font-medium text-[#356343]">
                    {currentDueCard.materialTitle}
                  </span>
                )}
              </div>

              <p className="text-lg font-semibold leading-relaxed text-[#1d2921]">
                {currentDueCard.question}
              </p>

              {!showAnswer ? (
                <button
                  type="button"
                  onClick={() => setShowAnswer(true)}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#4a7c59] px-4 py-2.5 text-sm font-bold text-[#faf7f0] transition-colors hover:bg-[#3d694b]"
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  <span>Mostrar resposta</span>
                </button>
              ) : (
                <div className="space-y-4 border-t border-[#e2dac9] pt-4">
                  <div className="rounded-xl border border-[#c9d7ca] bg-[#ecf3ed] p-4">
                    <p className="text-xs font-semibold text-[#356343]">Resposta</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[#1d2921] sm:text-base">
                      {currentDueCard.answer}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-medium text-[#516156]">
                      Como foi para você lembrar?
                    </p>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <button
                        type="button"
                        onClick={() => handleRate('again')}
                        className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#d8b768] bg-[#f8edd4] px-3 py-2 text-xs font-semibold text-[#5e4206] hover:bg-[#f2e2bc]"
                      >
                        <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Rever hoje</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRate('good')}
                        className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-[#4a7c59] px-3 py-2 text-xs font-bold text-[#faf7f0] hover:bg-[#3d694b]"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Lembrei bem</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRate('easy')}
                        className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#8fb096] bg-[#dcebe0] px-3 py-2 text-xs font-semibold text-[#1c3d26] hover:bg-[#cde3d3]"
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Muito fácil</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3 rounded-2xl border border-[#d5cdbd] bg-[#faf7f0] p-5 text-center">
              <p className="text-sm font-semibold text-[#1d2921]">
                {areaCards.length === 0
                  ? 'Nenhum cartão de revisão criado nesta área ainda'
                  : 'Todos os cartões de hoje foram revisados!'}
              </p>
              <p className="text-xs leading-relaxed text-[#516156]">
                Transformar pontos-chave do seu estudo em perguntas rápidas é uma das formas mais eficientes de fixar o conteúdo na memória.
              </p>
              <button
                type="button"
                onClick={() => setMode('create')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#4a7c59] px-4 py-2 text-sm font-bold text-[#faf7f0] hover:bg-[#3d694b]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Criar primeiro cartão</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* CREATE MODE */}
      {mode === 'create' && (
        <form
          onSubmit={handleCreate}
          className="space-y-3 rounded-2xl border border-[#cfc7b6] bg-[#faf7f0] p-4"
        >
          {sessionNotes && sessionNotes.trim().length > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handlePullFromNotes}
                className="text-xs font-semibold text-[#2f5d3e] underline-offset-4 hover:underline"
              >
                Puxar texto das notas da sessão
              </button>
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="fc-question" className="block text-xs font-semibold text-[#2f3f34]">
              Pergunta (frente do cartão)
            </label>
            <input
              id="fc-question"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ex.: O que diferencia memória de curto e longo prazo?"
              className="min-h-[44px] w-full rounded-xl border border-[#cfc7b6] bg-[#fdfbf6] px-3.5 py-2 text-sm text-[#1d2921] placeholder:text-[#7c8a80] focus:border-[#4a7c59] focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="fc-answer" className="block text-xs font-semibold text-[#2f3f34]">
              Resposta (verso do cartão)
            </label>
            <textarea
              id="fc-answer"
              rows={3}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Escreva a resposta de forma clara e direta..."
              className="w-full rounded-xl border border-[#cfc7b6] bg-[#fdfbf6] px-3.5 py-2.5 text-sm text-[#1d2921] placeholder:text-[#7c8a80] focus:border-[#4a7c59] focus:outline-none"
            />
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-[#8c620a]">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="min-h-[46px] w-full rounded-xl bg-[#4a7c59] px-4 py-2.5 text-sm font-bold text-[#faf7f0] transition-colors hover:bg-[#3d694b]"
          >
            Guardar cartão para revisão
          </button>
        </form>
      )}

      {/* LIST MODE */}
      {mode === 'list' && (
        <div className="space-y-2">
          {areaCards.length === 0 ? (
            <p className="rounded-xl border border-[#dcd4c3] bg-[#faf7f0] p-4 text-center text-sm text-[#516156]">
              Nenhum cartão salvo nesta área ainda.
            </p>
          ) : (
            <ul className="space-y-2">
              {areaCards.map((card) => (
                <li
                  key={card.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#dcd4c3] bg-[#faf7f0] px-4 py-3"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-semibold text-[#1d2921]">{card.question}</p>
                    <p className="text-xs text-[#47584c]">{card.answer}</p>
                    <p className="text-[11px] font-medium text-[#356343]">
                      {formatNextReviewLabel(card.nextReviewAt, nowMs)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteCard(card.id)}
                    aria-label={`Apagar cartão "${card.question}"`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#6c7c71] hover:bg-[#f2e2bc] hover:text-[#6b4c08]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
