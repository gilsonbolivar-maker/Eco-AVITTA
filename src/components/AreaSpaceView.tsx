import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Globe,
  Plane,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  Video,
  Wifi,
} from 'lucide-react';
import {
  APP_VERSION_LABEL,
  type ActivityArea,
  type Flashcard,
  type Material,
  type MaterialProgress,
  type MaterialType,
  type SessionMode,
} from '../types';
import {
  formatFileSize,
  getMaterialSeal,
  parseVideoUrl,
  validateWebsiteUrl,
} from '../utils/mediaParsers';
import { deletePdfFile, savePdfFile } from '../utils/pdfDb';
import { generateId } from '../utils/storage';
import { getDueFlashcards } from '../utils/studyTools';
import { LockGuideCards } from './LockGuideCards';
import { FlashcardStudio } from './FlashcardStudio';

interface AreaSpaceViewProps {
  area: ActivityArea;
  materials: Material[];
  materialProgressMap: Record<string, MaterialProgress>;
  flashcards: Flashcard[];
  initialActivity?: string;
  isOnline: boolean;
  onBackToDial: () => void;
  onAddMaterial: (material: Material) => void;
  onDeleteMaterial: (id: string) => void;
  onAddFlashcard: (card: Flashcard) => void;
  onUpdateFlashcard: (card: Flashcard) => void;
  onDeleteFlashcard: (id: string) => void;
  onStartSession: (params: {
    areaId: string;
    activity: string;
    plannedMinutes: number;
    material: Material | null;
    mode: SessionMode;
  }) => void;
}

const DURATION_PRESETS = [1, 15, 25, 45, 60];

const MATERIAL_TYPES: Array<{ type: MaterialType; label: string; helper: string }> = [
  {
    type: 'pdf',
    label: 'PDF do aparelho',
    helper: 'Arquivo PDF guardado no aparelho. Abre dentro da sala, mesmo sem internet.',
  },
  {
    type: 'text',
    label: 'Texto colado',
    helper: 'Cole o conteúdo aqui para ler com letra confortável dentro da sala.',
  },
  {
    type: 'video',
    label: 'Vídeo online',
    helper: 'Link do YouTube (watch, youtu.be, shorts) ou .mp4. Reproduz online e em tela cheia.',
  },
  {
    type: 'link',
    label: 'Link de site',
    helper: 'Tentamos abrir dentro da sala. Se o site bloquear, existe o plano B autorizado.',
  },
];

function MaterialIcon({ type }: { type: MaterialType }) {
  switch (type) {
    case 'text':
      return <BookOpen className="h-4 w-4 text-[#3d704d] shrink-0" aria-hidden="true" />;
    case 'pdf':
      return <FileText className="h-4 w-4 text-[#3d704d] shrink-0" aria-hidden="true" />;
    case 'video':
      return <Video className="h-4 w-4 text-[#3d704d] shrink-0" aria-hidden="true" />;
    case 'link':
      return <Globe className="h-4 w-4 text-[#9a6f0c] shrink-0" aria-hidden="true" />;
  }
}

export const AreaSpaceView: React.FC<AreaSpaceViewProps> = ({
  area,
  materials,
  materialProgressMap,
  flashcards,
  initialActivity,
  isOnline,
  onBackToDial,
  onAddMaterial,
  onDeleteMaterial,
  onAddFlashcard,
  onUpdateFlashcard,
  onDeleteFlashcard,
  onStartSession,
}) => {
  const areaMaterials = materials.filter(
    (m) => m.areaId === area.id || (!m.areaId && area.id === 'area-estudar')
  );
  const areaFlashcards = flashcards.filter((c) => c.areaId === area.id);
  const dueFlashcardsCount = getDueFlashcards(areaFlashcards, Date.now()).length;

  const [activityName, setActivityName] = useState(initialActivity || area.name);
  const [minutesInput, setMinutesInput] = useState('25');
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('');
  const [mode, setMode] = useState<SessionMode>('online');
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [showAreaFlashcards, setShowAreaFlashcards] = useState(false);

  const initialFormType: MaterialType =
    area.defaultMaterialType === 'none' ? 'text' : area.defaultMaterialType;
  const [showAddForm, setShowAddForm] = useState(
    areaMaterials.length === 0 && area.defaultMaterialType !== 'none'
  );
  const [materialType, setMaterialType] = useState<MaterialType>(initialFormType);
  const [matTitle, setMatTitle] = useState('');
  const [matText, setMatText] = useState('');
  const [matUrl, setMatUrl] = useState('');
  const [matPdf, setMatPdf] = useState<File | null>(null);
  const [matError, setMatError] = useState<string | null>(null);
  const [matFeedback, setMatFeedback] = useState<string | null>(null);
  const [savingMat, setSavingMat] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setActivityName(initialActivity || area.name);
    setSelectedMaterialId('');
    setSessionError(null);
    const nextType: MaterialType =
      area.defaultMaterialType === 'none' ? 'text' : area.defaultMaterialType;
    setMaterialType(nextType);
  }, [area.id, area.name, area.defaultMaterialType, initialActivity]);

  const selectedMaterial =
    areaMaterials.find((m) => m.id === selectedMaterialId) ?? null;

  const currentTypeMeta = MATERIAL_TYPES.find((item) => item.type === materialType)!;
  const currentSeal = getMaterialSeal(materialType);

  const resetMaterialForm = () => {
    setMatTitle('');
    setMatText('');
    setMatUrl('');
    setMatPdf(null);
    setMatError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMatError(null);
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setMatPdf(null);
      return;
    }
    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setMatError('Escolha um arquivo no formato PDF (.pdf).');
      setMatPdf(null);
      return;
    }
    setMatPdf(file);
    if (!matTitle.trim()) {
      setMatTitle(file.name.replace(/\.pdf$/i, ''));
    }
  };

  const handleAddMaterialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMatError(null);
    setMatFeedback(null);

    const cleanTitle = matTitle.trim();
    if (!cleanTitle) {
      setMatError('Dê um título para colocar este material na estante.');
      return;
    }

    if (materialType === 'text') {
      if (!matText.trim()) {
        setMatError('Cole ou escreva o texto que vai ficar na estante.');
        return;
      }
      const created: Material = {
        id: generateId('mat'),
        areaId: area.id,
        title: cleanTitle,
        type: 'text',
        content: matText.trim(),
        createdAt: Date.now(),
      };
      onAddMaterial(created);
      setSelectedMaterialId(created.id);
      resetMaterialForm();
      setMatFeedback(`"${created.title}" entrou na estante de ${area.name}.`);
      setShowAddForm(false);
      return;
    }

    if (materialType === 'pdf') {
      if (!matPdf) {
        setMatError('Escolha um arquivo PDF do seu aparelho antes de guardar.');
        return;
      }
      setSavingMat(true);
      try {
        const id = generateId('mat');
        await savePdfFile(id, matPdf, matPdf.name);
        const created: Material = {
          id,
          areaId: area.id,
          title: cleanTitle,
          type: 'pdf',
          fileName: matPdf.name,
          fileSize: matPdf.size,
          createdAt: Date.now(),
        };
        onAddMaterial(created);
        setSelectedMaterialId(created.id);
        resetMaterialForm();
        setMatFeedback(`PDF "${created.title}" guardado na estante de ${area.name}.`);
        setShowAddForm(false);
      } catch (err) {
        setMatError(
          err instanceof Error
            ? err.message
            : 'Não foi possível guardar este PDF no seu aparelho.'
        );
      } finally {
        setSavingMat(false);
      }
      return;
    }

    if (materialType === 'video') {
      const parsed = parseVideoUrl(matUrl);
      if (parsed.kind === 'invalid') {
        setMatError(parsed.error);
        return;
      }
      const created: Material = {
        id: generateId('mat'),
        areaId: area.id,
        title: cleanTitle,
        type: 'video',
        url: parsed.normalizedUrl,
        createdAt: Date.now(),
      };
      onAddMaterial(created);
      setSelectedMaterialId(created.id);
      resetMaterialForm();
      setMatFeedback(`Vídeo "${created.title}" colocado na estante de ${area.name}.`);
      setShowAddForm(false);
      return;
    }

    if (materialType === 'link') {
      const validated = validateWebsiteUrl(matUrl);
      if (validated.valid === false) {
        setMatError(validated.error);
        return;
      }
      const created: Material = {
        id: generateId('mat'),
        areaId: area.id,
        title: cleanTitle,
        type: 'link',
        url: validated.url,
        createdAt: Date.now(),
      };
      onAddMaterial(created);
      setSelectedMaterialId(created.id);
      resetMaterialForm();
      setMatFeedback(`Link "${created.title}" colocado na estante de ${area.name}.`);
      setShowAddForm(false);
    }
  };

  const handleDeleteFromShelf = async (material: Material) => {
    if (material.type === 'pdf') {
      try {
        await deletePdfFile(material.id);
      } catch {
        // Ignore
      }
    }
    if (selectedMaterialId === material.id) {
      setSelectedMaterialId('');
    }
    onDeleteMaterial(material.id);
  };

  const handleStartSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSessionError(null);

    const cleanActivity = activityName.trim();
    if (!cleanActivity) {
      setSessionError('Escreva o nome da atividade que você vai cumprir.');
      return;
    }

    const parsedMinutes = Number(minutesInput);
    if (!Number.isFinite(parsedMinutes) || parsedMinutes < 1 || parsedMinutes > 360) {
      setSessionError('Escolha uma duração entre 1 e 360 minutos.');
      return;
    }

    if (mode === 'offline' && isOnline) {
      setSessionError(
        'Para entrar no Modo Avião, desligue a internet ou ative o Modo Avião do aparelho primeiro.'
      );
      return;
    }

    onStartSession({
      areaId: area.id,
      activity: cleanActivity,
      plannedMinutes: Math.round(parsedMinutes),
      material: selectedMaterial,
      mode,
    });
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToDial}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#cfc7b6] bg-[#faf7f0] px-3.5 py-2 text-sm font-semibold text-[#2c3b30] transition-colors hover:border-[#4a7c59] hover:bg-[#e7efe8] hover:text-[#1d3a26]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Voltar ao seletor</span>
          </button>

          <p className="text-xs font-medium text-[#516156]">
            AVITTA — Ecossistema · <span className="font-semibold text-[#3a6847]">{APP_VERSION_LABEL}</span>
          </p>
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#1d2921] sm:text-3xl">
            Espaço: <span className="text-[#2f5d3e]">{area.name}</span>
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#516156] sm:text-base">
            {area.subtitle} Organize sua estante abaixo — você também poderá acessar e trocar os materiais da estante depois de entrar na sala.
          </p>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* LEFT COLUMN: A ESTANTE */}
        <section
          aria-labelledby="area-shelf-heading"
          className="space-y-4 rounded-2xl border border-[#dcd4c3] bg-[#faf7f0]/95 p-5 sm:p-6 lg:col-span-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="area-shelf-heading" className="text-lg font-bold text-[#1d2921]">
                Estante de {area.name}
              </h2>
              <p className="text-xs text-[#516156]">
                Escolha um material na estante ou traga novos do aparelho e da internet.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowAddForm((prev) => !prev);
                setMatError(null);
                setMatFeedback(null);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#4a7c59]/45 bg-[#e3efe5] px-3.5 py-2 text-sm font-semibold text-[#1f4a2d] transition-colors hover:bg-[#d5e8d9]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{showAddForm ? 'Fechar cadastro' : 'Trazer material'}</span>
            </button>
          </div>

          {matFeedback && (
            <p
              role="status"
              className="rounded-xl border border-[#9fc9a7] bg-[#dff0e2] px-4 py-3 text-sm font-medium text-[#1d4d2a]"
            >
              {matFeedback}
            </p>
          )}

          {showAddForm && (
            <form
              onSubmit={(e) => void handleAddMaterialSubmit(e)}
              className="space-y-4 rounded-xl border border-[#c9d7ca] bg-[#f2ece1] p-4"
              noValidate
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#1d2921]">
                  Trazer para a estante
                </span>
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${
                    currentSeal.tone === 'green'
                      ? 'border-[#9fc9a7] bg-[#dff0e2] text-[#1d4d2a]'
                      : 'border-[#d8b768] bg-[#f7ebd0] text-[#6b4c08]'
                  }`}
                >
                  {currentSeal.label}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {MATERIAL_TYPES.map((opt) => {
                  const active = materialType === opt.type;
                  return (
                    <button
                      key={opt.type}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setMaterialType(opt.type);
                        setMatError(null);
                      }}
                      className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                        active
                          ? 'border-[#4a7c59] bg-[#dcebe0] text-[#1c3d26]'
                          : 'border-[#d4ccb9] bg-[#faf7f0] text-[#3e4f43] hover:border-[#7da688]'
                      }`}
                    >
                      <MaterialIcon type={opt.type} />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              <p className="text-xs leading-relaxed text-[#516156]">{currentTypeMeta.helper}</p>

              <div className="space-y-1.5">
                <label htmlFor="shelf-mat-title" className="block text-sm font-medium text-[#2f3f34]">
                  Título do material
                </label>
                <input
                  id="shelf-mat-title"
                  type="text"
                  value={matTitle}
                  onChange={(e) => setMatTitle(e.target.value)}
                  placeholder={
                    materialType === 'video'
                      ? 'Ex.: Aula 01 — Introdução'
                      : materialType === 'pdf'
                      ? 'Ex.: Apostila do módulo'
                      : materialType === 'text'
                      ? 'Ex.: Capítulo 2'
                      : 'Ex.: Portal de estudo'
                  }
                  className="min-h-[46px] w-full rounded-xl border border-[#cfc7b6] bg-[#faf7f0] px-3.5 py-2.5 text-sm text-[#1d2921] placeholder:text-[#7c8a80] focus:border-[#4a7c59] focus:outline-none"
                />
              </div>

              {materialType === 'text' && (
                <div className="space-y-1.5">
                  <label htmlFor="shelf-mat-text" className="block text-sm font-medium text-[#2f3f34]">
                    Conteúdo do texto
                  </label>
                  <textarea
                    id="shelf-mat-text"
                    rows={4}
                    value={matText}
                    onChange={(e) => setMatText(e.target.value)}
                    placeholder="Cole o texto ou trecho que você quer ler dentro da sala..."
                    className="w-full rounded-xl border border-[#cfc7b6] bg-[#faf7f0] px-3.5 py-2.5 text-sm leading-relaxed text-[#1d2921] placeholder:text-[#7c8a80] focus:border-[#4a7c59] focus:outline-none"
                  />
                </div>
              )}

              {materialType === 'pdf' && (
                <div className="space-y-1.5">
                  <label htmlFor="shelf-mat-pdf" className="block text-sm font-medium text-[#2f3f34]">
                    Arquivo PDF do aparelho
                  </label>
                  <label
                    htmlFor="shelf-mat-pdf"
                    className="flex min-h-[84px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#9ab8a0] bg-[#faf7f0] px-4 py-4 text-center transition-colors hover:border-[#4a7c59]"
                  >
                    <Upload className="h-5 w-5 text-[#4a7c59]" aria-hidden="true" />
                    {matPdf ? (
                      <p className="text-sm font-medium text-[#1f4d2d]">
                        {matPdf.name} ({formatFileSize(matPdf.size)})
                      </p>
                    ) : (
                      <p className="text-sm text-[#2f3f34]">
                        Toque para escolher um PDF guardado no aparelho
                      </p>
                    )}
                  </label>
                  <input
                    ref={fileInputRef}
                    id="shelf-mat-pdf"
                    type="file"
                    accept="application/pdf"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </div>
              )}

              {(materialType === 'video' || materialType === 'link') && (
                <div className="space-y-1.5">
                  <label htmlFor="shelf-mat-url" className="block text-sm font-medium text-[#2f3f34]">
                    {materialType === 'video'
                      ? 'Link do vídeo (YouTube ou .mp4)'
                      : 'Link do site na internet'}
                  </label>
                  <input
                    id="shelf-mat-url"
                    type="url"
                    value={matUrl}
                    onChange={(e) => setMatUrl(e.target.value)}
                    placeholder={
                      materialType === 'video'
                        ? 'https://www.youtube.com/watch?v=... ou https://.../aula.mp4'
                        : 'https://www.exemplo.com.br'
                    }
                    className="min-h-[46px] w-full rounded-xl border border-[#cfc7b6] bg-[#faf7f0] px-3.5 py-2.5 text-sm text-[#1d2921] placeholder:text-[#7c8a80] focus:border-[#4a7c59] focus:outline-none"
                  />
                </div>
              )}

              {matError && (
                <p
                  role="alert"
                  className="rounded-xl border border-[#d8b768] bg-[#f8edd4] px-3.5 py-2.5 text-xs font-medium text-[#6b4c08]"
                >
                  {matError}
                </p>
              )}

              <button
                type="submit"
                disabled={savingMat}
                className="min-h-[48px] w-full rounded-xl bg-[#4a7c59] px-4 py-2.5 text-sm font-bold text-[#faf7f0] transition-colors hover:bg-[#3d694b] disabled:opacity-60"
              >
                {savingMat ? 'Guardando na estante...' : 'Guardar na estante'}
              </button>
            </form>
          )}

          {/* Option: No material */}
          <div className="space-y-2.5">
            <button
              type="button"
              aria-pressed={selectedMaterialId === ''}
              onClick={() => setSelectedMaterialId('')}
              className={`flex min-h-[54px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                selectedMaterialId === ''
                  ? 'border-[#4a7c59] bg-[#e2efe4]'
                  : 'border-[#dcd4c3] bg-[#f4efe4] hover:border-[#8fb096]'
              }`}
            >
              <div>
                <p className="text-sm font-semibold text-[#1d2921]">
                  Sem material — só relógio e notas
                </p>
                <p className="text-xs text-[#516156]">
                  Ideal para meditar, ler livro físico ou escolher da estante já dentro da sala.
                </p>
              </div>
              {selectedMaterialId === '' && (
                <Check className="h-5 w-5 shrink-0 text-[#356343]" aria-hidden="true" />
              )}
            </button>

            {areaMaterials.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#c9d7ca] bg-[#f4efe4] px-5 py-6 text-center">
                <p className="text-sm font-medium text-[#1d2921]">
                  A estante de {area.name} ainda está vazia
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#516156]">
                  Use &ldquo;Trazer material&rdquo; acima para colocar PDFs do aparelho, textos, vídeos ou links nesta estante — ou entre só com relógio e notas.
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5" data-testid="area-shelf-list">
                {areaMaterials.map((item) => {
                  const seal = getMaterialSeal(item.type);
                  const isChosen = selectedMaterialId === item.id;
                  const itemProgress = materialProgressMap[item.id];
                  const bookmarkCount = itemProgress?.bookmarks?.length ?? 0;
                  return (
                    <li
                      key={item.id}
                      className={`rounded-xl border transition-colors ${
                        isChosen
                          ? 'border-[#4a7c59] bg-[#e2efe4]'
                          : 'border-[#dcd4c3] bg-[#f4efe4] hover:border-[#8fb096]'
                      }`}
                    >
                      <div className="flex items-start gap-2 p-3.5">
                        <button
                          type="button"
                          aria-pressed={isChosen}
                          onClick={() => setSelectedMaterialId(item.id)}
                          className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a7c59]"
                        >
                          <div className="flex items-center gap-2">
                            <MaterialIcon type={item.type} />
                            <span className="truncate text-sm font-semibold text-[#1d2921]">
                              {item.title}
                            </span>
                            {isChosen && (
                              <Check
                                className="ml-auto h-4 w-4 shrink-0 text-[#356343]"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#516156]">
                            <span>{seal.typeLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-semibold ${
                                seal.tone === 'green'
                                  ? 'border-[#9fc9a7] bg-[#dff0e2] text-[#1d4d2a]'
                                  : 'border-[#d8b768] bg-[#f7ebd0] text-[#6b4c08]'
                              }`}
                            >
                              {seal.label}
                            </span>
                            {item.fileSize ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{formatFileSize(item.fileSize)}</span>
                              </>
                            ) : null}
                            {item.type === 'pdf' && itemProgress?.lastPdfPage && itemProgress.lastPdfPage > 1 ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-medium text-[#2f5d3e]">
                                  Retoma na pág. {itemProgress.lastPdfPage}
                                </span>
                              </>
                            ) : null}
                            {bookmarkCount > 0 ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-medium text-[#2f5d3e]">
                                  {bookmarkCount} {bookmarkCount === 1 ? 'marcação' : 'marcações'}
                                </span>
                              </>
                            ) : null}
                          </div>
                        </button>

                        <button
                          type="button"
                          aria-label={`Apagar material "${item.title}"`}
                          onClick={() => void handleDeleteFromShelf(item)}
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-transparent text-[#6a7a6f] transition-colors hover:border-[#c98b8b] hover:bg-[#faecec] hover:text-[#8c2d2d]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Active Recall Flashcards Drawer for this Area */}
          <div className="overflow-hidden rounded-2xl border border-[#c5d6c7] bg-[#e9f1ea]/90">
            <button
              type="button"
              aria-expanded={showAreaFlashcards}
              onClick={() => setShowAreaFlashcards((prev) => !prev)}
              className="flex min-h-[54px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#dfebe1]"
            >
              <span className="flex items-center gap-2.5">
                <Brain className="h-5 w-5 shrink-0 text-[#356343]" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-bold text-[#1d3a26]">
                    Cartões de revisão ativa ({area.name})
                  </span>
                  <span className="block text-xs text-[#47604f]">
                    {dueFlashcardsCount > 0
                      ? `${dueFlashcardsCount} ${
                          dueFlashcardsCount === 1 ? 'cartão pronto' : 'cartões prontos'
                        } para revisar hoje`
                      : areaFlashcards.length > 0
                      ? `${areaFlashcards.length} guardados · tudo em dia`
                      : 'Crie perguntas para fixar o conteúdo aqui ou dentro da sala'}
                  </span>
                </span>
              </span>
              {showAreaFlashcards ? (
                <ChevronUp className="h-5 w-5 shrink-0 text-[#356343]" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-5 w-5 shrink-0 text-[#356343]" aria-hidden="true" />
              )}
            </button>

            {showAreaFlashcards && (
              <div className="border-t border-[#cde0cf] bg-[#f4efe4] p-4">
                <FlashcardStudio
                  areaId={area.id}
                  areaName={area.name}
                  cards={flashcards}
                  onAddCard={onAddFlashcard}
                  onUpdateCard={onUpdateFlashcard}
                  onDeleteCard={onDeleteFlashcard}
                />
              </div>
            )}
          </div>
        </section>

        {/* RIGHT COLUMN: Session Setup + Contrato da Sala + Entrar na Sala */}
        <div className="space-y-6 lg:col-span-6">
          <form
            onSubmit={handleStartSubmit}
            className="space-y-4 rounded-2xl border border-[#dcd4c3] bg-[#faf7f0]/95 p-5 sm:p-6"
            noValidate
          >
            <h2 className="text-lg font-bold text-[#1d2921]">
              Preparar sessão em {area.name}
            </h2>

            <div className="space-y-1.5">
              <label htmlFor="area-session-activity" className="block text-sm font-semibold text-[#2f3f34]">
                Atividade desta sessão
              </label>
              <input
                id="area-session-activity"
                type="text"
                value={activityName}
                onChange={(e) => {
                  setActivityName(e.target.value);
                  if (sessionError) setSessionError(null);
                }}
                placeholder={`Ex.: ${area.name} — Capítulo 1`}
                className="min-h-[48px] w-full rounded-xl border border-[#cfc7b6] bg-[#f4efe4] px-4 py-2.5 text-base text-[#1d2921] placeholder:text-[#7c8a80] focus:border-[#4a7c59] focus:bg-[#faf7f0] focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="area-session-duration" className="block text-sm font-semibold text-[#2f3f34]">
                Duração (em minutos)
              </label>
              <div className="flex flex-wrap gap-2">
                {DURATION_PRESETS.map((preset) => {
                  const active = Number(minutesInput) === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setMinutesInput(String(preset));
                        if (sessionError) setSessionError(null);
                      }}
                      className={`min-h-[44px] min-w-[58px] rounded-xl border px-3 py-2 text-sm font-semibold tabular-nums transition-colors ${
                        active
                          ? 'border-[#4a7c59] bg-[#dcebe0] text-[#1c3d26]'
                          : 'border-[#d4ccb9] bg-[#f4efe4] text-[#3e4f43] hover:border-[#7da688]'
                      }`}
                    >
                      {preset} min
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-3 pt-0.5">
                <input
                  id="area-session-duration"
                  type="number"
                  min={1}
                  max={360}
                  inputMode="numeric"
                  value={minutesInput}
                  onChange={(e) => {
                    setMinutesInput(e.target.value);
                    if (sessionError) setSessionError(null);
                  }}
                  className="min-h-[46px] w-28 rounded-xl border border-[#cfc7b6] bg-[#f4efe4] px-4 py-2 text-base font-semibold tabular-nums text-[#1d2921] focus:border-[#4a7c59] focus:bg-[#faf7f0] focus:outline-none"
                />
                <span className="text-sm text-[#516156]">minutos na sala</span>
              </div>
            </div>

            <div className="rounded-xl border border-[#c9d7ca] bg-[#ecf3ed] px-4 py-3 text-sm">
              <p className="text-xs text-[#47604f]">Material inicial escolhido na estante</p>
              <p className="mt-0.5 font-semibold text-[#1d2921]">
                {selectedMaterial
                  ? selectedMaterial.title
                  : 'Sem material — só relógio e notas'}
              </p>
              <p className="mt-1 text-xs text-[#3a6847]">
                {selectedMaterial?.type === 'video'
                  ? 'Dentro da sala você poderá assistir online, abrir em tela cheia e acessar outros materiais da estante.'
                  : 'Você também poderá abrir ou trocar qualquer material da estante depois de entrar na sala.'}
              </p>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-[#2f3f34]">Modo da sessão</legend>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  aria-pressed={mode === 'online'}
                  onClick={() => {
                    setMode('online');
                    if (sessionError) setSessionError(null);
                  }}
                  className={`flex min-h-[64px] flex-col items-start justify-center gap-0.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                    mode === 'online'
                      ? 'border-[#4a7c59] bg-[#e2efe4]'
                      : 'border-[#d4ccb9] bg-[#f4efe4] hover:border-[#7da688]'
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-semibold text-[#1d2921]">
                    <Wifi
                      className={`h-4 w-4 ${mode === 'online' ? 'text-[#356343]' : 'text-[#66766b]'}`}
                      aria-hidden="true"
                    />
                    <span>Modo Foco Online</span>
                  </span>
                  <span className="text-xs text-[#516156]">
                    Internet liberada. Sair é proibido.
                  </span>
                </button>

                <button
                  type="button"
                  aria-pressed={mode === 'offline'}
                  onClick={() => {
                    setMode('offline');
                    if (sessionError) setSessionError(null);
                  }}
                  className={`flex min-h-[64px] flex-col items-start justify-center gap-0.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                    mode === 'offline'
                      ? 'border-[#4a7c59] bg-[#e2efe4]'
                      : 'border-[#d4ccb9] bg-[#f4efe4] hover:border-[#7da688]'
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-semibold text-[#1d2921]">
                    <Plane
                      className={`h-4 w-4 ${mode === 'offline' ? 'text-[#356343]' : 'text-[#66766b]'}`}
                      aria-hidden="true"
                    />
                    <span>Modo Avião (Offline)</span>
                  </span>
                  <span className="text-xs text-[#516156]">
                    Só sem internet. Voltou, interrompe.
                  </span>
                </button>
              </div>
            </fieldset>

            {/* Contrato da sala */}
            <div className="space-y-1.5 rounded-xl border border-[#b9cfb9] bg-[#e8f1e9] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#254d32]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#4a7c59]" aria-hidden="true" />
                <span>Contrato da sala</span>
              </div>
              <p className="text-sm leading-relaxed text-[#26382c]">
                Neste espaço valem estas regras: o relógio só conta aqui dentro; se você sair por mais de 10 segundos, a sessão é interrompida e volta a zero; no fim, você conclui e registra aqui dentro.
              </p>
            </div>

            {sessionError && (
              <p
                role="alert"
                className="rounded-xl border border-[#d8b768] bg-[#f8edd4] px-4 py-3 text-sm font-medium text-[#6b4c08]"
              >
                {sessionError}
              </p>
            )}

            <button
              type="submit"
              className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#4a7c59] px-6 py-3.5 text-lg font-bold text-[#faf7f0] transition-colors hover:bg-[#3d694b] active:scale-[0.99]"
            >
              <span>Entrar na sala</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>

          <LockGuideCards />
        </div>
      </div>
    </div>
  );
};
