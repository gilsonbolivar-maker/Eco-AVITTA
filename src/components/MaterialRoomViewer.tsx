import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Maximize2, Minimize2, Minus, Plus, Wifi, WifiOff } from 'lucide-react';
import type { Material } from '../types';
import { getMaterialSeal, parseVideoUrl } from '../utils/mediaParsers';
import { PdfRoomViewer } from './PdfRoomViewer';

interface MaterialRoomViewerProps {
  material: Material | null;
  isOnline: boolean;
  remainingClock: string;
  onAuthorizeExternalResource: () => void;
}

export const MaterialRoomViewer: React.FC<MaterialRoomViewerProps> = ({
  material,
  isOnline,
  remainingClock,
  onAuthorizeExternalResource,
}) => {
  const [fontSize, setFontSize] = useState(18);
  const [videoExpanded, setVideoExpanded] = useState(false);
  const videoContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && videoExpanded) {
        setVideoExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [videoExpanded]);

  const handleToggleVideoFullscreen = () => {
    if (!videoExpanded) {
      setVideoExpanded(true);
      try {
        const el = videoContainerRef.current;
        if (el && !document.fullscreenElement && el.requestFullscreen) {
          void el.requestFullscreen();
        }
      } catch {
        // In-app fullscreen theater overlay stays active
      }
    } else {
      setVideoExpanded(false);
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          void document.exitFullscreen();
        }
      } catch {
        // Silent fallback
      }
    }
  };

  if (!material) {
    return (
      <section
        aria-label="Espaço da atividade"
        className="rounded-2xl border border-[#dcd4c3] bg-[#faf7f0]/95 p-6 text-center"
      >
        <p className="text-base font-semibold text-[#1d2921]">
          Sessão sem material aberto no momento
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-[#516156]">
          Você pode abrir qualquer item da sua estante acima a qualquer momento, ou manter apenas o relógio e as notas abaixo.
        </p>
      </section>
    );
  }

  const seal = getMaterialSeal(material.type);

  return (
    <section
      aria-labelledby="room-material-title"
      className="space-y-4 rounded-2xl border border-[#dcd4c3] bg-[#faf7f0]/95 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <p className="text-xs font-medium text-[#516156]">{seal.typeLabel}</p>
          <h2 id="room-material-title" className="truncate text-lg font-semibold text-[#1d2921]">
            {material.title}
          </h2>
        </div>

        <span
          className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-semibold ${
            seal.tone === 'green'
              ? 'border-[#9fc9a7] bg-[#dff0e2] text-[#1d4d2a]'
              : 'border-[#d8b768] bg-[#f7ebd0] text-[#6b4c08]'
          }`}
        >
          {seal.label}
        </span>
      </div>

      {/* TEXT READER */}
      {material.type === 'text' && (
        <div className="space-y-3">
          <div className="flex items-center justify-end gap-2">
            <span className="text-xs text-[#516156]">Tamanho da letra</span>
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.max(14, s - 2))}
              aria-label="Diminuir tamanho da letra"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[#cfc7b6] bg-[#f4efe4] text-[#1d2921] hover:border-[#4a7c59] hover:bg-[#e7efe8]"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.min(28, s + 2))}
              aria-label="Aumentar tamanho da letra"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[#cfc7b6] bg-[#f4efe4] text-[#1d2921] hover:border-[#4a7c59] hover:bg-[#e7efe8]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <article
            className="max-h-[480px] overflow-y-auto rounded-xl border border-[#ded6c6] bg-[#fdfbf6] p-5 sm:p-7"
            style={{ fontSize: `${fontSize}px`, lineHeight: 1.78 }}
          >
            <div className="mx-auto max-w-[68ch] whitespace-pre-wrap text-[#1e2a22]">
              {material.content}
            </div>
          </article>
        </div>
      )}

      {/* PDF VIEWER */}
      {material.type === 'pdf' && (
        <PdfRoomViewer materialId={material.id} title={material.title} />
      )}

      {/* VIDEO PLAYER (Online playback + Fullscreen option inside the ecosystem) */}
      {material.type === 'video' && material.url && (() => {
        const parsed = parseVideoUrl(material.url);
        if (parsed.kind === 'invalid') {
          return (
            <p className="rounded-xl border border-[#d8b768] bg-[#f8edd4] p-4 text-sm text-[#6b4c08]">
              Não foi possível abrir este endereço de vídeo dentro da sala.
            </p>
          );
        }

        return (
          <div
            ref={videoContainerRef}
            data-testid="video-player-container"
            data-fullscreen={videoExpanded ? 'true' : 'false'}
            className={
              videoExpanded
                ? 'fixed inset-0 z-40 flex flex-col bg-[#111813] p-3 sm:p-5'
                : 'space-y-3'
            }
          >
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${
                videoExpanded
                  ? 'border-[#2c3c31] bg-[#19231c] text-[#edf2ee]'
                  : 'border-[#c9d7ca] bg-[#ecf3ed] text-[#1d2921]'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-medium">
                {isOnline ? (
                  <>
                    <Wifi
                      className={`h-4 w-4 ${videoExpanded ? 'text-[#8fe388]' : 'text-[#356b44]'}`}
                      aria-hidden="true"
                    />
                    <span>Reprodução online dentro da sala</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="h-4 w-4 text-[#9a6f0c]" aria-hidden="true" />
                    <span>Sem internet — conecte-se para reproduzir este vídeo online</span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-3">
                {videoExpanded && (
                  <span className="text-sm font-bold tabular-nums text-[#8fe388]">
                    {remainingClock}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleToggleVideoFullscreen}
                  data-testid="video-fullscreen-toggle"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#4a7c59] px-3.5 py-1.5 text-xs font-semibold text-[#faf7f0] transition-colors hover:bg-[#3d694b] sm:text-sm"
                >
                  {videoExpanded ? (
                    <>
                      <Minimize2 className="h-4 w-4" aria-hidden="true" />
                      <span>Sair da tela cheia</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-4 w-4" aria-hidden="true" />
                      <span>Abrir em tela cheia</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div
              className={
                videoExpanded
                  ? 'mt-3 flex flex-1 items-center justify-center overflow-hidden rounded-xl border border-[#2c3c31] bg-black'
                  : 'overflow-hidden rounded-xl border border-[#d5cdbd] bg-black'
              }
            >
              {parsed.kind === 'youtube' ? (
                <div
                  className={
                    videoExpanded
                      ? 'relative h-full w-full'
                      : 'relative aspect-video w-full'
                  }
                >
                  <iframe
                    src={parsed.embedUrl}
                    title={`Vídeo na sala: ${material.title}`}
                    className="absolute inset-0 h-full w-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <video
                  src={parsed.mediaUrl}
                  controls
                  playsInline
                  className={
                    videoExpanded
                      ? 'h-full max-h-full w-full object-contain'
                      : 'aspect-video w-full'
                  }
                >
                  Seu navegador não suporta a reprodução deste vídeo.
                </video>
              )}
            </div>
          </div>
        );
      })()}

      {/* WEBSITE LINK + HONEST PLAN B */}
      {material.type === 'link' && material.url && (
        <div className="space-y-4">
          <div className="space-y-3 rounded-xl border border-[#d8b768] bg-[#f8edd4] p-4">
            <p className="text-sm leading-relaxed text-[#4f3806]">
              Tentamos abrir o site no quadro abaixo. Sites grandes e portais com login (como Amazon ou portal da faculdade) bloqueiam a abertura dentro de outro app — se o quadro ficar branco ou com erro de conexão, use o botão abaixo.
            </p>
            <a
              href={material.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onAuthorizeExternalResource}
              className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#4a7c59] px-4 py-3 text-center text-base font-bold text-[#faf7f0] transition-colors hover:bg-[#3d694b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a7c59]"
            >
              <ExternalLink className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Não abriu aqui dentro? Abrir fora, como recurso autorizado</span>
            </a>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#d5cdbd] bg-white">
            <iframe
              src={material.url}
              title={`Site na sala: ${material.title}`}
              className="h-[420px] w-full border-0"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      )}
    </section>
  );
};
