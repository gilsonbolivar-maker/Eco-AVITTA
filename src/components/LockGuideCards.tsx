import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Smartphone } from 'lucide-react';

export const LockGuideCards: React.FC = () => {
  const [iosOpen, setIosOpen] = useState(false);
  const [androidOpen, setAndroidOpen] = useState(false);

  return (
    <section aria-labelledby="lock-guides-heading" className="space-y-3">
      <div className="space-y-1">
        <h2 id="lock-guides-heading" className="text-base font-semibold text-[#1d2921]">
          Quer travar a tela no próprio celular?
        </h2>
        <p className="text-sm leading-relaxed text-[#516156]">
          O AVITTA não bloqueia outros aplicativos sozinho, mas o seu aparelho já tem uma trava nativa. Toque abaixo para ver o passo a passo.
        </p>
      </div>

      {/* Card 1: iPhone / iPad — Acesso Guiado */}
      <div className="overflow-hidden rounded-2xl border border-[#dfcb83] bg-[#f5e8b5] text-[#1c1604]">
        <button
          type="button"
          aria-expanded={iosOpen}
          aria-controls="ios-guided-access-steps"
          onClick={() => setIosOpen((prev) => !prev)}
          className="flex min-h-[56px] w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-[#efe0a3] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1c1604]"
        >
          <span className="flex items-center gap-3">
            <Smartphone className="h-5 w-5 shrink-0 text-[#5c4704]" aria-hidden="true" />
            <span className="text-base font-semibold leading-snug">
              iPhone / iPad — Acesso Guiado
            </span>
          </span>
          {iosOpen ? (
            <ChevronUp className="h-5 w-5 shrink-0 text-[#5c4704]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-5 w-5 shrink-0 text-[#5c4704]" aria-hidden="true" />
          )}
        </button>

        {iosOpen && (
          <div id="ios-guided-access-steps" className="border-t border-[#1c1604]/15 px-5 pb-5 pt-4">
            <ol className="space-y-2.5 text-[15px] leading-relaxed">
              <li className="flex gap-2.5">
                <span className="font-bold text-[#5c4704]">1.</span>
                <span>
                  Vá em <strong>Ajustes</strong> → <strong>Acessibilidade</strong> →{' '}
                  <strong>Acesso Guiado</strong> e ligue a chave.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-bold text-[#5c4704]">2.</span>
                <span>
                  Em <strong>Ajustes de Código</strong>, defina um código que você vai usar para destravar.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-bold text-[#5c4704]">3.</span>
                <span>
                  <strong>Para começar:</strong> dentro do AVITTA, dê <strong>3 toques</strong> no botão lateral (ou de cima) e toque em <strong>Iniciar</strong>.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-bold text-[#5c4704]">4.</span>
                <span>
                  <strong>Para sair:</strong> dê <strong>3 toques</strong> no mesmo botão, digite o código e toque em <strong>Encerrar</strong>.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-bold text-[#5c4704]">5.</span>
                <span>
                  Se os 3 toques não chamarem a trava, volte em <strong>Acessibilidade</strong> →{' '}
                  <strong>Atalho de Acessibilidade</strong> e marque <strong>Acesso Guiado</strong>.
                </span>
              </li>
            </ol>
          </div>
        )}
      </div>

      {/* Card 2: Android — Fixar app */}
      <div className="overflow-hidden rounded-2xl border border-[#dfcb83] bg-[#f5e8b5] text-[#1c1604]">
        <button
          type="button"
          aria-expanded={androidOpen}
          aria-controls="android-pin-app-steps"
          onClick={() => setAndroidOpen((prev) => !prev)}
          className="flex min-h-[56px] w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-[#efe0a3] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1c1604]"
        >
          <span className="flex items-center gap-3">
            <Smartphone className="h-5 w-5 shrink-0 text-[#5c4704]" aria-hidden="true" />
            <span className="text-base font-semibold leading-snug">
              Android — Fixar app
            </span>
          </span>
          {androidOpen ? (
            <ChevronUp className="h-5 w-5 shrink-0 text-[#5c4704]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-5 w-5 shrink-0 text-[#5c4704]" aria-hidden="true" />
          )}
        </button>

        {androidOpen && (
          <div id="android-pin-app-steps" className="border-t border-[#1c1604]/15 px-5 pb-5 pt-4">
            <ol className="space-y-2.5 text-[15px] leading-relaxed">
              <li className="flex gap-2.5">
                <span className="font-bold text-[#5c4704]">1.</span>
                <span>
                  Vá em <strong>Configurações</strong> → <strong>Segurança</strong> →{' '}
                  <strong>Fixar app</strong> (no Samsung: <strong>Biometria e segurança</strong> →{' '}
                  <strong>Outras configurações de segurança</strong> → <strong>Fixar janela</strong>).
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-bold text-[#5c4704]">2.</span>
                <span>
                  Ative a opção junto com <strong>&ldquo;Pedir PIN para desafixar&rdquo;</strong>.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-bold text-[#5c4704]">3.</span>
                <span>
                  <strong>Para começar:</strong> abra os <strong>apps recentes</strong>, toque no ícone do AVITTA e escolha <strong>Fixar</strong>.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-bold text-[#5c4704]">4.</span>
                <span>
                  <strong>Para sair:</strong> segure os botões <strong>Voltar + Recentes</strong> e digite o seu PIN.
                </span>
              </li>
            </ol>
          </div>
        )}
      </div>
    </section>
  );
};
