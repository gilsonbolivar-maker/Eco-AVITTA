import React, { useState } from 'react';
import { CheckCircle2, Sparkles } from 'lucide-react';
import type { HistoryEntry } from '../types';

interface SessionCompletedViewProps {
  entry: HistoryEntry;
  onSaveTakeaway: (entryId: string, takeaway: string) => void;
  onReturnHome: () => void;
  onOpenHistory: () => void;
}

export const SessionCompletedView: React.FC<SessionCompletedViewProps> = ({
  entry,
  onSaveTakeaway,
  onReturnHome,
  onOpenHistory,
}) => {
  const [takeaway, setTakeaway] = useState(entry.takeaway ?? '');
  const [savedFlag, setSavedFlag] = useState(Boolean(entry.takeaway));

  const handleTakeawayChange = (value: string) => {
    setTakeaway(value);
    onSaveTakeaway(entry.id, value);
    setSavedFlag(value.trim().length > 0);
  };

  return (
    <main className="avitta-sand-bg flex min-h-screen flex-col items-center justify-center px-5 py-10 text-[#1d2921]">
      <div className="w-full max-w-lg space-y-6 rounded-2xl border border-[#b7ccb9] bg-[#faf7f0] p-7 text-center shadow-lg">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#9fc9a7] bg-[#dff0e2]">
          <CheckCircle2 className="h-9 w-9 text-[#2e6840]" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#2e6840]">Sessão concluída</p>
          <h1 className="text-3xl font-bold tracking-tight text-[#1d2921]">
            Você cumpriu o seu combinado
          </h1>
          <p className="text-base leading-relaxed text-[#516156]">
            <strong className="text-[#1d2921]">{entry.activity}</strong> foi registrada no histórico deste aparelho.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#d6decb] bg-[#edf3ee] p-4 text-left">
          <div>
            <p className="text-xs text-[#47604f]">Duração cumprida</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-[#254d32]">
              {entry.plannedMinutes} min
            </p>
          </div>
          <div>
            <p className="text-xs text-[#47604f]">Material</p>
            <p className="mt-1 truncate text-sm font-medium text-[#1d2921]">
              {entry.materialTitle}
            </p>
          </div>
        </div>

        {/* Closing Reflection ("O que ficou hoje?") */}
        <section
          aria-labelledby="closing-reflection-heading"
          className="space-y-2 rounded-xl border border-[#b4cfb8] bg-[#e9f2ea] p-4 text-left"
        >
          <div className="flex items-center justify-between gap-2">
            <label
              id="closing-reflection-heading"
              htmlFor="closing-takeaway-input"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1d4429]"
            >
              <Sparkles className="h-4 w-4 text-[#356b44]" aria-hidden="true" />
              <span>Síntese de fechamento: o que ficou hoje?</span>
            </label>
            {savedFlag && (
              <span className="text-[11px] font-semibold text-[#2d663f]">
                Guardado no histórico
              </span>
            )}
          </div>
          <p className="text-xs leading-relaxed text-[#435b4a]">
            Em 1 ou 2 frases, escreva a principal ideia que você leva desta sessão — isso ajuda a consolidar o aprendizado.
          </p>
          <textarea
            id="closing-takeaway-input"
            data-testid="closing-takeaway-input"
            rows={2}
            value={takeaway}
            onChange={(e) => handleTakeawayChange(e.target.value)}
            placeholder="Ex.: Entendi como a revisão ativa fixa melhor o conteúdo do que apenas reler..."
            className="w-full rounded-xl border border-[#b7ccb9] bg-[#fdfbf6] px-3.5 py-2.5 text-sm leading-relaxed text-[#1d2921] placeholder:text-[#7c8a80] focus:border-[#4a7c59] focus:outline-none"
          />
        </section>

        {entry.notes && (
          <div className="rounded-xl border border-[#dcd4c3] bg-[#f4efe4] p-4 text-left">
            <p className="text-xs font-medium text-[#516156]">Suas notas desta sessão</p>
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#26382c]">
              {entry.notes}
            </p>
          </div>
        )}

        {entry.sketchDataUrl && (
          <div className="rounded-xl border border-[#dcd4c3] bg-[#f4efe4] p-4 text-left">
            <p className="text-xs font-medium text-[#516156]">Seu caderno à mão</p>
            <img
              src={entry.sketchDataUrl}
              alt="Anotações manuscritas da sessão"
              className="mt-2 w-full rounded-lg border border-[#d5cdbd] bg-[#fdfbf6]"
            />
          </div>
        )}

        <div className="space-y-3 pt-1">
          <button
            type="button"
            onClick={onReturnHome}
            className="min-h-[54px] w-full rounded-xl bg-[#4a7c59] px-5 py-3.5 text-base font-bold text-[#faf7f0] transition-colors hover:bg-[#3d694b]"
          >
            Voltar para o seletor
          </button>
          <button
            type="button"
            onClick={onOpenHistory}
            className="min-h-[48px] w-full rounded-xl border border-[#cfc7b6] bg-[#f4efe4] px-5 py-3 text-sm font-semibold text-[#2c3b30] transition-colors hover:border-[#4a7c59] hover:bg-[#e7efe8]"
          >
            Ver no histórico
          </button>
        </div>
      </div>
    </main>
  );
};
