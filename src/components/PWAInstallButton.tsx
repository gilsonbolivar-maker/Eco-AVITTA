import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../utils/pwa';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#4a7c59]/40 bg-[#e3efe5] px-4 py-2 text-sm font-semibold text-[#244e32] transition-colors hover:bg-[#d5e8d9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a7c59] whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Instalar app</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#cfc7b6] bg-[#faf7f0] px-4 py-2 text-sm font-medium text-[#2c3b30] transition-colors hover:border-[#4a7c59] hover:bg-[#e7efe8] hover:text-[#1d3a26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a7c59] whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4 shrink-0 text-[#4a7c59]" aria-hidden="true" />
        <span>Adicionar à tela inicial</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1d2921]/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#cfc7b6] bg-[#faf7f0] p-6 text-[#1d2921] shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <h2 id="install-guide-title" className="text-lg font-bold text-[#254d32]">
                Adicionar o AVITTA à tela inicial
              </h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Fechar instruções de instalação"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-[#516156] transition-colors hover:bg-[#e7efe8] hover:text-[#1d2921]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-3 text-base leading-relaxed text-[#2f3f34]">
                <li className="flex gap-3">
                  <span className="font-semibold text-[#3d6b4b]">1.</span>
                  <span>
                    No Safari, toque no botão <strong>Compartilhar</strong>{' '}
                    <Share className="inline h-4 w-4 align-text-bottom text-[#3d6b4b]" aria-hidden="true" /> na barra inferior.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="font-semibold text-[#3d6b4b]">2.</span>
                  <span>
                    Role a lista e toque em <strong>Adicionar à Tela de Início</strong>.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="font-semibold text-[#3d6b4b]">3.</span>
                  <span>
                    Toque em <strong>Adicionar</strong>. O AVITTA abrirá em tela cheia, como um aplicativo.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-3 text-base leading-relaxed text-[#2f3f34]">
                <li className="flex gap-3">
                  <span className="font-semibold text-[#3d6b4b]">1.</span>
                  <span>
                    Abra o menu do navegador (três pontinhos no canto da tela ou botão de compartilhar no iPhone).
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="font-semibold text-[#3d6b4b]">2.</span>
                  <span>
                    Escolha <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="font-semibold text-[#3d6b4b]">3.</span>
                  <span>
                    Depois de instalado, o AVITTA funciona até sem internet, com tudo guardado no seu aparelho.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 min-h-[48px] w-full rounded-xl bg-[#4a7c59] px-5 py-3 text-base font-semibold text-[#faf7f0] transition-colors hover:bg-[#3d694b]"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
};
