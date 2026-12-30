import React from 'react';
import { ShieldAlert } from 'lucide-react';
import type { ShieldReason } from '../types';
import { formatDurationHuman } from '../utils/sessionRules';

interface ShieldOverlayProps {
  activity: string;
  awaySeconds: number;
  reason: ShieldReason | null;
  onAcknowledgeReset: () => void;
}

export const ShieldOverlay: React.FC<ShieldOverlayProps> = ({
  activity,
  awaySeconds,
  reason,
  onAcknowledgeReset,
}) => {
  const explanation =
    reason === 'internet_returned'
      ? 'A internet voltou durante uma sessão em Modo Avião. Por isso, o escudo fechou e encerrou esta tentativa.'
      : reason === 'emergency_expired'
      ? `Você ficou fora por ${formatDurationHuman(awaySeconds)}, passando do limite de 10 minutos da pausa de emergência.`
      : `Você ficou fora da sala por ${formatDurationHuman(awaySeconds)} (o limite sem pausa de emergência é 10 segundos).`;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="shield-heading"
      data-testid="avitta-shield"
      className="fixed inset-0 z-50 flex min-h-screen flex-col items-center justify-center bg-[#3a2c05] px-6 py-10 text-[#fef3c7]"
    >
      <div className="w-full max-w-lg space-y-7 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#f2c618]/40 bg-[#4e3b08]">
          <ShieldAlert className="h-9 w-9 text-[#f2c618]" aria-hidden="true" />
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-[#f7dc6f]">
            O escudo fechou · {activity}
          </p>
          <h1 id="shield-heading" className="text-3xl font-bold tracking-tight text-[#fffbeb] sm:text-4xl">
            Sessão interrompida
          </h1>
          <p className="text-lg leading-relaxed text-[#fef3c7]">
            {explanation}
          </p>
        </div>

        <div className="rounded-2xl border border-[#f2c618]/35 bg-[#2d2204] px-5 py-4">
          <p className="text-base font-bold tracking-wide text-[#f2c618]">
            VOLTOU A ZERO · FICOU PENDENTE · SEM COMPROVANTE
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#f7e7a9]">
            O registro dessa interrupção já foi guardado no seu histórico. Quando quiser tentar de novo, comece uma nova sessão do zero.
          </p>
        </div>

        <button
          type="button"
          onClick={onAcknowledgeReset}
          className="min-h-[56px] w-full rounded-xl bg-[#f2c618] px-6 py-4 text-lg font-bold text-[#0b0f0c] transition-colors hover:bg-[#fad234] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fef3c7]"
        >
          Entendi — recomeçar do zero
        </button>
      </div>
    </div>
  );
};
