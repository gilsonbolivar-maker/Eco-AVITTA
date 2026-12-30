import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { HistoryEntry } from '../types';

interface SessionCompletedViewProps {
  entry: HistoryEntry;
  onReturnHome: () => void;
  onOpenHistory: () => void;
}

export const SessionCompletedView: React.FC<SessionCompletedViewProps> = ({
  entry,
  onReturnHome,
  onOpenHistory,
}) => {
  return (
    <main className="avitta-sand-bg flex min-h-screen flex-col items-center justify-center px-5 py-10 text-[#1d2921]">
      <div className="w-full max-w-lg space-y-7 rounded-2xl border border-[#b7ccb9] bg-[#faf7f0] p-7 text-center shadow-lg">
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

        {entry.notes && (
          <div className="rounded-xl border border-[#dcd4c3] bg-[#f4efe4] p-4 text-left">
            <p className="text-xs font-medium text-[#516156]">Suas notas desta sessão</p>
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#26382c]">
              {entry.notes}
            </p>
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
