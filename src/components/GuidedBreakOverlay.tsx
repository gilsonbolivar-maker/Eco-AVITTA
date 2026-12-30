import React, { useEffect, useState } from 'react';
import { PlayCircle, Wind } from 'lucide-react';
import { formatClock } from '../utils/sessionRules';
import { getBreathingPhase } from '../utils/studyTools';

interface GuidedBreakOverlayProps {
  durationMinutes: number;
  onEndBreak: () => void;
}

export const GuidedBreakOverlay: React.FC<GuidedBreakOverlayProps> = ({
  durationMinutes,
  onEndBreak,
}) => {
  const totalSeconds = Math.max(60, durationMinutes * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        if (prev + 1 >= totalSeconds) {
          return totalSeconds;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [totalSeconds]);

  const remaining = Math.max(0, totalSeconds - elapsedSeconds);
  const phase = getBreathingPhase(elapsedSeconds);
  const finished = remaining === 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guided-break-title"
      data-testid="guided-break-overlay"
      className="avitta-sand-bg fixed inset-0 z-50 flex flex-col items-center justify-center px-5 py-8 text-[#1d2921]"
    >
      <div className="w-full max-w-md space-y-7 rounded-3xl border border-[#c5d6c7] bg-[#faf7f0]/95 p-7 text-center shadow-xl">
        <div className="space-y-1.5">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#356343]">
            <Wind className="h-4 w-4" aria-hidden="true" />
            <span>Pausa guiada dentro do Ecossistema</span>
          </p>
          <h2 id="guided-break-title" className="text-2xl font-bold tracking-tight text-[#1d2921]">
            {finished ? 'Pausa concluída' : 'Recarregue sem sair da sala'}
          </h2>
          <p className="text-sm leading-relaxed text-[#516156]">
            Seu relógio de foco está pausado com segurança aqui dentro. Evite sair do app para não ativar o escudo.
          </p>
        </div>

        {/* Serene Animated Breathing Circle */}
        <div className="flex flex-col items-center justify-center py-4">
          <div className="relative flex h-44 w-44 items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute inset-4 rounded-full bg-[#cfe3d3]/75 transition-transform duration-1000 ease-in-out"
              style={{ transform: `scale(${finished ? 1 : phase.scale})` }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-8 rounded-full border-2 border-[#4a7c59]/50 bg-[#e6f0e8] transition-transform duration-1000 ease-in-out"
              style={{ transform: `scale(${finished ? 1 : phase.scale * 0.96})` }}
            />
            <div className="relative z-10 space-y-0.5 px-3">
              <p className="text-base font-bold text-[#1f4a2d]">
                {finished ? 'Pronto!' : phase.label}
              </p>
              {!finished && (
                <p className="text-xs font-semibold tabular-nums text-[#3b6b49]">
                  {phase.secondsRemainingInPhase}s
                </p>
              )}
            </div>
          </div>

          <p className="mt-3 text-sm text-[#425548]">
            {finished
              ? 'Sua mente descansou. Quando quiser, retome o foco do ponto exato.'
              : phase.guidance}
          </p>
        </div>

        <div className="rounded-xl border border-[#d6decb] bg-[#edf3ee] px-4 py-3">
          <p className="text-xs text-[#47604f]">Tempo restante do descanso</p>
          <p className="mt-0.5 text-3xl font-bold tabular-nums text-[#254d32]">
            {formatClock(remaining)}
          </p>
        </div>

        <button
          type="button"
          onClick={onEndBreak}
          className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#4a7c59] px-5 py-3 text-base font-bold text-[#faf7f0] transition-colors hover:bg-[#3d694b]"
        >
          <PlayCircle className="h-5 w-5" aria-hidden="true" />
          <span>Voltar ao foco agora</span>
        </button>
      </div>
    </div>
  );
};
