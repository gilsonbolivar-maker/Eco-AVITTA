import React from 'react';
import { CheckCircle2, Clock, HeartHandshake, PenTool, ShieldAlert, Sparkles } from 'lucide-react';
import type { HistoryEntry } from '../types';
import { formatDurationHuman } from '../utils/sessionRules';

interface HistoryViewProps {
  history: HistoryEntry[];
}

function formatDatePtBr(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return new Date(timestamp).toLocaleString();
  }
}

function getOutcomeDisplay(outcome: HistoryEntry['outcome']) {
  switch (outcome) {
    case 'completed':
      return {
        label: 'Concluída',
        colorClass: 'text-[#285e38]',
        Icon: CheckCircle2,
      };
    case 'interrupted':
      return {
        label: 'Interrompida',
        colorClass: 'text-[#8c620a]',
        Icon: ShieldAlert,
      };
    case 'gave_up':
      return {
        label: 'Desistência',
        colorClass: 'text-[#4e5f54]',
        Icon: HeartHandshake,
      };
  }
}

function getReasonLabel(reason?: HistoryEntry['reason']): string | null {
  switch (reason) {
    case 'left_too_long':
      return 'Saiu da sala por mais de 10 segundos';
    case 'emergency_expired':
      return 'A pausa de emergência passou de 10 minutos';
    case 'internet_returned':
      return 'A internet voltou durante o Modo Avião';
    default:
      return null;
  }
}

export const HistoryView: React.FC<HistoryViewProps> = ({ history }) => {
  const completedCount = history.filter((h) => h.outcome === 'completed').length;
  const interruptedCount = history.filter((h) => h.outcome === 'interrupted').length;
  const gaveUpCount = history.filter((h) => h.outcome === 'gave_up').length;

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-[#1d2921] sm:text-3xl">
          Histórico de sessões
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-[#516156]">
          Cada sessão registrada fica guardada apenas no seu aparelho — vitórias, aprendizados, pausas e desistências fazem parte do seu caminho.
        </p>
      </header>

      <div className="grid grid-cols-3 gap-4 rounded-2xl border border-[#dcd4c3] bg-[#faf7f0]/95 p-5">
        <div className="space-y-1">
          <p className="text-sm text-[#516156]">Concluídas</p>
          <p className="text-2xl font-bold tabular-nums text-[#2d663f] sm:text-3xl">
            {completedCount}
          </p>
        </div>
        <div className="space-y-1 border-l border-[#e2dac9] pl-4">
          <p className="text-sm text-[#516156]">Interrompidas</p>
          <p className="text-2xl font-bold tabular-nums text-[#8c620a] sm:text-3xl">
            {interruptedCount}
          </p>
        </div>
        <div className="space-y-1 border-l border-[#e2dac9] pl-4">
          <p className="text-sm text-[#516156]">Desistências</p>
          <p className="text-2xl font-bold tabular-nums text-[#3f5045] sm:text-3xl">
            {gaveUpCount}
          </p>
        </div>
      </div>

      {history.length === 0 ? (
        <div className="rounded-2xl border border-[#dcd4c3] bg-[#faf7f0]/95 p-10 text-center">
          <Clock className="mx-auto h-8 w-8 text-[#7d9182]" aria-hidden="true" />
          <p className="mt-3 text-base font-semibold text-[#1d2921]">
            Nenhuma sessão registrada ainda
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#516156]">
            Quando você concluir, interromper ou encerrar uma sessão, o registro aparece aqui.
          </p>
        </div>
      ) : (
        <ul className="space-y-3.5">
          {history.map((entry) => {
            const { label, colorClass, Icon } = getOutcomeDisplay(entry.outcome);
            const reasonText = getReasonLabel(entry.reason);

            return (
              <li
                key={entry.id}
                className="space-y-3 rounded-2xl border border-[#dcd4c3] bg-[#faf7f0]/95 p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h2 className="text-lg font-semibold text-[#1d2921]">
                      {entry.activity}
                    </h2>
                    <p className="text-sm text-[#516156]">
                      <span>{formatDatePtBr(entry.endedAt)}</span>
                      <span aria-hidden="true" className="mx-2 text-[#c4bca9]">
                        ·
                      </span>
                      <span className="tabular-nums">
                        Previsto: {entry.plannedMinutes} min
                      </span>
                      <span aria-hidden="true" className="mx-2 text-[#c4bca9]">
                        ·
                      </span>
                      <span>
                        {entry.mode === 'offline' ? 'Modo Avião' : 'Foco Online'}
                      </span>
                    </p>
                  </div>

                  <div className={`inline-flex items-center gap-1.5 text-sm font-semibold ${colorClass}`}>
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#3d4d42]">
                  <span>Material: {entry.materialTitle}</span>
                  {entry.awaySeconds > 0 && (
                    <span className="tabular-nums font-medium text-[#8c620a]">
                      Tempo fora: {formatDurationHuman(entry.awaySeconds)}
                    </span>
                  )}
                </div>

                {reasonText && (
                  <p className="text-sm text-[#8c620a]">{reasonText}</p>
                )}

                {entry.takeaway && (
                  <div className="rounded-xl border border-[#b4cfb8] bg-[#e6f1e7] px-4 py-3">
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#245534]">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>O que ficou dessa sessão</span>
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[#1d2921]">
                      {entry.takeaway}
                    </p>
                  </div>
                )}

                {entry.feeling && (
                  <div className="rounded-xl border border-[#d6decb] bg-[#edf3ee] px-4 py-3">
                    <p className="text-xs font-medium text-[#47604f]">
                      Como você estava se sentindo
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#1d2921]">
                      {entry.feeling}
                    </p>
                  </div>
                )}

                {entry.notes && (
                  <details className="rounded-xl border border-[#dcd4c3] bg-[#f4efe4] px-4 py-2.5">
                    <summary className="cursor-pointer text-sm font-medium text-[#2f3f34]">
                      Ver notas digitadas da sessão
                    </summary>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#2d3d32]">
                      {entry.notes}
                    </p>
                  </details>
                )}

                {entry.sketchDataUrl && (
                  <details className="rounded-xl border border-[#dcd4c3] bg-[#f4efe4] px-4 py-2.5">
                    <summary className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-[#2f3f34]">
                      <PenTool className="h-3.5 w-3.5 text-[#356343]" aria-hidden="true" />
                      <span>Ver caderno à mão</span>
                    </summary>
                    <img
                      src={entry.sketchDataUrl}
                      alt={`Caderno manuscrito de ${entry.activity}`}
                      className="mt-2.5 w-full rounded-lg border border-[#d5cdbd] bg-[#fdfbf6]"
                    />
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
