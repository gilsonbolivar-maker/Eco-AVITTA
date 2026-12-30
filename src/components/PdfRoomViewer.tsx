import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { getPdfFile } from '../utils/pdfDb';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

interface PdfRoomViewerProps {
  materialId: string;
  title: string;
  initialPage?: number;
  jumpToPageRequest?: { page: number; seq: number } | null;
  onPageChange?: (page: number) => void;
}

export const PdfRoomViewer: React.FC<PdfRoomViewerProps> = ({
  materialId,
  title,
  initialPage,
  jumpToPageRequest,
  onPageChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const onPageChangeRef = useRef(onPageChange);
  onPageChangeRef.current = onPageChange;

  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [pageNumber, setPageNumber] = useState(1);
  const [resumedFromPage, setResumedFromPage] = useState<number | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1.25);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;

    async function loadPdf() {
      setStatus('loading');
      setErrorMessage('');
      setResumedFromPage(null);
      try {
        const blob = await getPdfFile(materialId);
        if (cancelled) return;
        if (!blob) {
          setStatus('error');
          setErrorMessage(
            'Não encontramos este arquivo PDF guardado no aparelho. Tente cadastrá-lo novamente na estante.'
          );
          return;
        }

        objectUrl = URL.createObjectURL(blob);
        setFallbackUrl(objectUrl);

        try {
          const data = await blob.arrayBuffer();
          if (cancelled) return;
          loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(data) });
          const doc = await loadingTask.promise;
          if (cancelled) {
            await loadingTask.destroy();
            return;
          }
          pdfDocRef.current = doc;
          setNumPages(doc.numPages);
          const restored =
            initialPage && initialPage > 1
              ? Math.min(doc.numPages, Math.max(1, initialPage))
              : 1;
          setPageNumber(restored);
          if (restored > 1) {
            setResumedFromPage(restored);
          }
          onPageChangeRef.current?.(restored);
          setStatus('ready');
        } catch {
          if (!cancelled) {
            setStatus('fallback');
          }
        }
      } catch {
        if (!cancelled) {
          setStatus('error');
          setErrorMessage('Não foi possível abrir o PDF salvo neste aparelho.');
        }
      }
    }

    void loadPdf();

    return () => {
      cancelled = true;
      pdfDocRef.current = null;
      if (loadingTask) {
        void loadingTask.destroy().catch(() => {});
      }
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
    // Only reload document when materialId changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [materialId]);

  useEffect(() => {
    if (!jumpToPageRequest || numPages <= 0) return;
    const clamped = Math.min(numPages, Math.max(1, jumpToPageRequest.page));
    setPageNumber(clamped);
    onPageChangeRef.current?.(clamped);
  }, [jumpToPageRequest, numPages]);

  const changePage = (next: number) => {
    const clamped = Math.min(Math.max(1, numPages), Math.max(1, next));
    setPageNumber(clamped);
    onPageChangeRef.current?.(clamped);
  };

  useEffect(() => {
    if (status !== 'ready' || !pdfDocRef.current || !canvasRef.current) return;

    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    async function renderPage() {
      const doc = pdfDocRef.current;
      const canvas = canvasRef.current;
      if (!doc || !canvas) return;

      try {
        const page = await doc.getPage(pageNumber);
        if (cancelled) return;
        const viewport = page.getViewport({ scale });
        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        renderTask = page.render({
          canvasContext: context,
          canvas,
          viewport,
        });
        await renderTask.promise;
      } catch {
        // Ignore cancelled render task errors
      }
    }

    void renderPage();

    return () => {
      cancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch {
          // Ignore cancel error
        }
      }
    };
  }, [status, pageNumber, scale]);

  if (status === 'loading') {
    return (
      <div className="flex min-h-[260px] items-center justify-center rounded-xl border border-[#dcd4c3] bg-[#f4efe4] p-6 text-base text-[#516156]">
        Abrindo o PDF guardado no aparelho...
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="rounded-xl border border-[#d8b768] bg-[#f8edd4] p-5 text-sm leading-relaxed text-[#6b4c08]">
        {errorMessage}
      </div>
    );
  }

  if (status === 'fallback' && fallbackUrl) {
    return (
      <div className="space-y-2">
        <object
          data={fallbackUrl}
          type="application/pdf"
          aria-label={`Leitor de PDF: ${title}`}
          className="h-[460px] w-full rounded-xl border border-[#dcd4c3] bg-white"
        >
          <p className="p-4 text-sm text-[#2c3b30]">
            Seu navegador não conseguiu exibir este PDF diretamente aqui dentro.
          </p>
        </object>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {resumedFromPage && (
        <p className="rounded-xl border border-[#b4cfb8] bg-[#e2efe4] px-3.5 py-2 text-xs font-medium text-[#1e4b2b]">
          Retomado automaticamente de onde você parou: página {resumedFromPage}.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d5cdbd] bg-[#f2ece1] px-3 py-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={pageNumber <= 1}
            onClick={() => changePage(pageNumber - 1)}
            aria-label="Página anterior do PDF"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[#cfc7b6] bg-[#faf7f0] text-[#1d2921] transition-colors hover:border-[#4a7c59] hover:bg-[#e7efe8] disabled:opacity-40"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <span className="px-2 text-sm font-medium tabular-nums text-[#2c3b30]">
            Página {pageNumber} de {numPages}
          </span>
          <button
            type="button"
            disabled={pageNumber >= numPages}
            onClick={() => changePage(pageNumber + 1)}
            aria-label="Próxima página do PDF"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[#cfc7b6] bg-[#faf7f0] text-[#1d2921] transition-colors hover:border-[#4a7c59] hover:bg-[#e7efe8] disabled:opacity-40"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.75, Number((s - 0.25).toFixed(2))))}
            aria-label="Diminuir zoom do PDF"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[#cfc7b6] bg-[#faf7f0] text-[#1d2921] transition-colors hover:border-[#4a7c59] hover:bg-[#e7efe8]"
          >
            <ZoomOut className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="min-w-[48px] text-center text-xs font-medium tabular-nums text-[#516156]">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.5, Number((s + 0.25).toFixed(2))))}
            aria-label="Aumentar zoom do PDF"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[#cfc7b6] bg-[#faf7f0] text-[#1d2921] transition-colors hover:border-[#4a7c59] hover:bg-[#e7efe8]"
          >
            <ZoomIn className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="max-h-[540px] overflow-auto rounded-xl border border-[#d5cdbd] bg-[#e9e3d5] p-3">
        <canvas
          ref={canvasRef}
          aria-label={`Página ${pageNumber} do PDF ${title}`}
          className="mx-auto block max-w-full rounded bg-white shadow-sm"
        />
      </div>
    </div>
  );
};
