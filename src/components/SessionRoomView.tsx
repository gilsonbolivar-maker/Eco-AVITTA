import React, { useEffect, useRef, useState } from 'react';
import {
  BookMarked,
  Brain,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  FileUp,
  Globe,
  HeartHandshake,
  PauseCircle,
  PenTool,
  Plane,
  PlayCircle,
  Type,
  Video,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import type {
  ActiveSession,
  AmbientSoundPreset,
  Flashcard,
  Material,
  MaterialBookmark,
  MaterialProgress,
  MaterialType,
  RoomNotice,
} from '../types';
import {
  formatClock,
  getEmergencyRemainingSeconds,
  getEncouragementMilestone,
  getProgressPercent,
  getRemainingSeconds,
} from '../utils/sessionRules';
import { getMaterialSeal } from '../utils/mediaParsers';
import { AMBIENT_SOUND_OPTIONS, ambientAudio } from '../utils/ambientAudio';
import { getDueFlashcards } from '../utils/studyTools';
import { MaterialRoomViewer } from './MaterialRoomViewer';
import { ShieldOverlay } from './ShieldOverlay';
import { HandwrittenPad } from './HandwrittenPad';
import { FlashcardStudio } from './FlashcardStudio';
import { GuidedBreakOverlay } from './GuidedBreakOverlay';

interface SessionRoomViewProps {
  session: ActiveSession;
  material: Material | null;
  materialProgress?: MaterialProgress;
  areaMaterials: Material[];
  allMaterials: Material[];
  areaName?: string;
  flashcards: Flashcard[];
  isOnline: boolean;
  notice: RoomNotice | null;
  onDismissNotice: () => void;
  onSelectRoomMaterial: (material: Material | null) => void;
  onSaveMaterialPosition: (
    materialId: string,
    patch: { lastPdfPage?: number; lastTextScrollRatio?: number }
  ) => void;
  onAddMaterialBookmark: (materialId: string, bookmark: MaterialBookmark) => void;
  onRemoveMaterialBookmark: (materialId: string, bookmarkId: string) => void;
  onUpdateNotes: (notes: string) => void;
  onUpdateSketch: (sketchDataUrl: string | undefined) => void;
  onAddFlashcard: (card: Flashcard) => void;
  onUpdateFlashcard: (card: Flashcard) => void;
  onDeleteFlashcard: (id: string) => void;
  onStartInRoomBreak: () => void;
  onEndInRoomBreak: () => void;
  onStartEmergency: () => void;
  onResumeEmergency: () => void;
  onAuthorizeExternalResource: () => void;
  onCompleteSession: () => void;
  onGiveUpSession: (feeling: string) => void;
  onAcknowledgeShield: () => void;
  onHeartbeat: (nowMs: number) => void;
}

const FEELING_SUGGESTIONS = [
  'Cansado(a)',
  'Distraído(a)',
  'Ansioso(a)',
  'Sem energia',
  'Imprevisto',
];

function ShelfItemIcon({ type }: { type: MaterialType }) {
  switch (type) {
    case 'text':
      return <FileText className="h-4 w-4 shrink-0 text-[#356343]" aria-hidden="true" />;
    case 'pdf':
      return <FileUp className="h-4 w-4 shrink-0 text-[#356343]" aria-hidden="true" />;
    case 'video':
      return <Video className="h-4 w-4 shrink-0 text-[#356343]" aria-hidden="true" />;
    case 'link':
      return <Globe className="h-4 w-4 shrink-0 text-[#8c620a]" aria-hidden="true" />;
  }
}

export const SessionRoomView: React.FC<SessionRoomViewProps> = ({
  session,
  material,
  materialProgress,
  areaMaterials,
  allMaterials,
  areaName,
  flashcards,
  isOnline,
  notice,
  onDismissNotice,
  onSelectRoomMaterial,
  onSaveMaterialPosition,
  onAddMaterialBookmark,
  onRemoveMaterialBookmark,
  onUpdateNotes,
  onUpdateSketch,
  onAddFlashcard,
  onUpdateFlashcard,
  onDeleteFlashcard,
  onStartInRoomBreak,
  onEndInRoomBreak,
  onStartEmergency,
  onResumeEmergency,
  onAuthorizeExternalResource,
  onCompleteSession,
  onGiveUpSession,
  onAcknowledgeShield,
  onHeartbeat,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [shelfOpen, setShelfOpen] = useState(() => !material && areaMaterials.length > 0);
  const [showOtherShelves, setShowOtherShelves] = useState(false);
  const [notesTab, setNotesTab] = useState<'typed' | 'handwritten'>('typed');
  const [flashcardsOpen, setFlashcardsOpen] = useState(false);
  const [soundPanelOpen, setSoundPanelOpen] = useState(false);
  const [soundPreset, setSoundPreset] = useState<AmbientSoundPreset>('off');
  const [soundVolume, setSoundVolume] = useState<number>(0.35);
  const [breakDurationMin, setBreakDurationMin] = useState<number>(3);
  const [showGiveUpModal, setShowGiveUpModal] = useState(false);
  const [selectedFeeling, setSelectedFeeling] = useState('');
  const [customFeeling, setCustomFeeling] = useState('');
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const heartbeatRef = useRef(onHeartbeat);
  heartbeatRef.current = onHeartbeat;

  // Scroll to top and request fullscreen & Wake Lock silently on room entry
  useEffect(() => {
    window.scrollTo(0, 0);
    const tryFullscreen = async () => {
      try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
      } catch {
        // Silent fallback where fullscreen is unsupported or blocked
      }
    };

    const acquireWakeLock = async () => {
      try {
        const nav = navigator as Navigator & {
          wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
        };
        if (nav.wakeLock && document.visibilityState === 'visible') {
          wakeLockRef.current = await nav.wakeLock.request('screen');
        }
      } catch {
        // Silent fallback where Wake Lock is unsupported
      }
    };

    void tryFullscreen();
    void acquireWakeLock();

    const onVisibilityForWakeLock = () => {
      if (document.visibilityState === 'visible') {
        void acquireWakeLock();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityForWakeLock);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityForWakeLock);
      ambientAudio.stop();
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          void document.exitFullscreen();
        }
      } catch {
        // Silent fallback
      }
    };
  }, []);

  // Stop ambient sound cleanly if Shield triggers
  useEffect(() => {
    if (session.shieldTriggered) {
      ambientAudio.stop();
      setSoundPreset('off');
    }
  }, [session.shieldTriggered]);

  // 1-second timer tick and heartbeat to persist lastSeenAt
  useEffect(() => {
    const interval = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      heartbeatRef.current(current);
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const remainingSeconds = getRemainingSeconds(session, nowMs);
  const progressPercent = getProgressPercent(session, nowMs);
  const milestone = getEncouragementMilestone(progressPercent);
  const emergencyRemaining = getEmergencyRemainingSeconds(session, nowMs);
  const canComplete =
    remainingSeconds === 0 && !session.emergencyActive && !session.inRoomBreakActive;

  const otherMaterials = allMaterials.filter(
    (m) => !areaMaterials.some((am) => am.id === m.id)
  );
  const visibleShelfMaterials = showOtherShelves ? allMaterials : areaMaterials;

  const activeAreaId = session.areaId ?? 'area-estudar';
  const areaFlashcards = flashcards.filter((c) => c.areaId === activeAreaId);
  const dueFlashcardsCount = getDueFlashcards(areaFlashcards, nowMs).length;

  const handleSelectSound = (preset: AmbientSoundPreset) => {
    setSoundPreset(preset);
    ambientAudio.setVolume(soundVolume);
    ambientAudio.setPreset(preset);
  };

  const handleVolumeChange = (nextVol: number) => {
    setSoundVolume(nextVol);
    ambientAudio.setVolume(nextVol);
  };

  const handleConfirmGiveUp = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = [selectedFeeling, customFeeling.trim()].filter(Boolean);
    const feelingSummary = parts.join(' — ') || 'Preferiu não responder';
    setShowGiveUpModal(false);
    ambientAudio.stop();
    onGiveUpSession(feelingSummary);
  };

  if (session.shieldTriggered) {
    return (
      <ShieldOverlay
        activity={session.activity}
        awaySeconds={session.shieldAwaySeconds}
        reason={session.shieldReason}
        onAcknowledgeReset={onAcknowledgeShield}
      />
    );
  }

  const activeSoundLabel =
    AMBIENT_SOUND_OPTIONS.find((o) => o.id === soundPreset)?.label ?? 'Silêncio';

  return (
    <main
      data-testid="session-room"
      className="avitta-sand-bg min-h-screen px-4 pb-12 pt-6 text-[#1d2921] sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-4xl space-y-5">
        {/* 1. Activity name, big countdown timer, progress bar, and ambient/break toolbar */}
        <header className="space-y-4 rounded-2xl border border-[#dcd4c3] bg-[#faf7f0]/95 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[#1d2921] sm:text-2xl">
              {session.activity}
            </h1>
            <span className="text-sm font-medium text-[#516156]">
              {session.mode === 'offline' ? (
                <span className="inline-flex items-center gap-1.5 text-[#356343]">
                  <Plane className="h-4 w-4" aria-hidden="true" />
                  Modo Avião
                </span>
              ) : (
                'Sala de Foco'
              )}
            </span>
          </div>

          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium text-[#516156]">
                {session.emergencyActive
                  ? 'Relógio pausado (emergência)'
                  : session.inRoomBreakActive
                  ? 'Relógio pausado (pausa guiada aqui dentro)'
                  : remainingSeconds === 0
                  ? 'Tempo concluído'
                  : 'Tempo restante'}
              </p>
              <p
                data-testid="room-clock"
                className="mt-1 text-5xl font-bold tracking-tight tabular-nums text-[#2c5d3b] sm:text-6xl"
              >
                {formatClock(remainingSeconds)}
              </p>
            </div>
            <p className="text-sm font-medium tabular-nums text-[#516156]">
              {Math.floor(progressPercent)}% de {session.plannedMinutes} min
            </p>
          </div>

          <div
            role="progressbar"
            aria-label="Progresso da sessão"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progressPercent)}
            className="h-3 w-full overflow-hidden rounded-full bg-[#e0e8e1]"
          >
            <div
              className="h-full rounded-full bg-[#4a7c59] transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Calm Ecosystem Study Strip: Ambient Sound + Guided In-Room Break */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e5dece] pt-3.5">
            <button
              type="button"
              aria-expanded={soundPanelOpen}
              data-testid="ambient-sound-toggle"
              onClick={() => setSoundPanelOpen((prev) => !prev)}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                soundPreset !== 'off'
                  ? 'border-[#4a7c59] bg-[#dcebe0] text-[#1c3d26]'
                  : 'border-[#d4ccb9] bg-[#f4efe4] text-[#3c4d41] hover:border-[#7da688]'
              }`}
            >
              {soundPreset === 'off' ? (
                <VolumeX className="h-4 w-4 text-[#516156]" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#2c5d3b]" aria-hidden="true" />
              )}
              <span>Som ambiente: {activeSoundLabel}</span>
            </button>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={session.emergencyActive || remainingSeconds === 0}
                data-testid="guided-break-button"
                onClick={() => {
                  setBreakDurationMin(3);
                  onStartInRoomBreak();
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#b7ccb9] bg-[#e9f1ea] px-3 py-1.5 text-xs font-semibold text-[#1f4a2d] transition-colors hover:bg-[#dcebe0] disabled:opacity-45 sm:text-sm"
              >
                <Wind className="h-4 w-4" aria-hidden="true" />
                <span>Pausa guiada aqui dentro</span>
              </button>
            </div>
          </div>

          {/* Expandable Offline Ambient Sound Panel */}
          {soundPanelOpen && (
            <div
              data-testid="ambient-sound-panel"
              className="space-y-3 rounded-xl border border-[#cde0cf] bg-[#f2f6f2] p-3.5"
            >
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {AMBIENT_SOUND_OPTIONS.map((opt) => {
                  const active = soundPreset === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectSound(opt.id)}
                      className={`min-h-[44px] rounded-xl border px-3 py-2 text-left transition-colors ${
                        active
                          ? 'border-[#4a7c59] bg-[#dcebe0] text-[#1c3d26]'
                          : 'border-[#d4ccb9] bg-[#faf7f0] text-[#2c3b30] hover:border-[#7da688]'
                      }`}
                    >
                      <span className="block text-xs font-bold">{opt.label}</span>
                      <span className="block text-[11px] text-[#516156]">{opt.description}</span>
                    </button>
                  );
                })}
              </div>

              {soundPreset !== 'off' && (
                <div className="flex items-center gap-3 pt-1">
                  <label htmlFor="ambient-volume" className="text-xs font-medium text-[#3b4c41]">
                    Volume
                  </label>
                  <input
                    id="ambient-volume"
                    type="range"
                    min={0.05}
                    max={0.85}
                    step={0.05}
                    value={soundVolume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    className="h-2 flex-1 accent-[#4a7c59]"
                  />
                  <span className="w-10 text-right text-xs font-medium tabular-nums text-[#516156]">
                    {Math.round(soundVolume * 100)}%
                  </span>
                </div>
              )}
            </div>
          )}
        </header>

        {/* 2. Welcoming encouragement at 25%, 50%, 75%, 100% */}
        {milestone && (
          <section
            aria-live="polite"
            data-testid="room-encouragement"
            className="rounded-2xl border border-[#b4cfb8] bg-[#e2efe4] px-5 py-4"
          >
            <p className="text-xs font-semibold text-[#2a5c39]">
              {milestone.milestone}% do tempo cumprido
            </p>
            <p className="mt-1 text-base leading-relaxed text-[#1b3523]">
              {milestone.text}
            </p>
          </section>
        )}

        {/* Guard Notices */}
        {notice && (
          <div
            role="status"
            data-testid="room-notice"
            className={`flex items-start justify-between gap-3 rounded-2xl border px-5 py-4 ${
              notice.tone === 'warning'
                ? 'border-[#d8b768] bg-[#f8edd4] text-[#4f3806]'
                : notice.tone === 'success'
                ? 'border-[#9fc9a7] bg-[#dff0e2] text-[#1c3d26]'
                : 'border-[#c9d7ca] bg-[#ecf3ed] text-[#1d2921]'
            }`}
          >
            <p className="text-sm leading-relaxed sm:text-base">{notice.message}</p>
            <button
              type="button"
              onClick={onDismissNotice}
              aria-label="Dispensar aviso"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-black/5"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Active Emergency Pause Banner */}
        {session.emergencyActive && (
          <section
            aria-live="polite"
            data-testid="emergency-banner"
            className="space-y-3 rounded-2xl border border-[#d8b768] bg-[#f7ebd0] p-5 text-[#3b2a05]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-base font-bold text-[#6b4c08]">
                Pausa de emergência ativa
              </p>
              <p className="text-xl font-bold tabular-nums text-[#3b2a05]">
                {formatClock(emergencyRemaining)} restantes
              </p>
            </div>
            <p className="text-sm leading-relaxed text-[#4f3806]">
              Você pode sair do app agora e resolver o que precisa. Se voltar antes de acabar os 10 minutos, sua sessão continua exatamente do mesmo ponto.
            </p>
            <button
              type="button"
              onClick={onResumeEmergency}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#4a7c59] px-5 py-2.5 text-sm font-bold text-[#faf7f0] transition-colors hover:bg-[#3d694b]"
            >
              <PlayCircle className="h-5 w-5" aria-hidden="true" />
              <span>Retomar sessão agora</span>
            </button>
          </section>
        )}

        {/* IN-ROOM ACCESS TO THE ESTANTE */}
        <section
          aria-label="Estante na sala"
          data-testid="room-shelf-panel"
          className="overflow-hidden rounded-2xl border border-[#c5d6c7] bg-[#e9f1ea]/95"
        >
          <button
            type="button"
            aria-expanded={shelfOpen}
            aria-controls="room-shelf-content"
            data-testid="room-shelf-toggle"
            onClick={() => setShelfOpen((prev) => !prev)}
            className="flex min-h-[54px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-[#dfebe1] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#4a7c59]"
          >
            <span className="flex items-center gap-2.5">
              <BookMarked className="h-5 w-5 shrink-0 text-[#356343]" aria-hidden="true" />
              <span>
                <span className="block text-sm font-bold text-[#1d3a26] sm:text-base">
                  Acessar estante{areaName ? ` de ${areaName}` : ''}
                </span>
                <span className="block text-xs text-[#47604f]">
                  {areaMaterials.length === 0
                    ? allMaterials.length > 0
                      ? `Nenhum item nesta área · ${allMaterials.length} em outras estantes`
                      : 'Nenhum material guardado na estante ainda'
                    : `${areaMaterials.length} ${
                        areaMaterials.length === 1 ? 'material disponível' : 'materiais disponíveis'
                      } para abrir aqui dentro`}
                </span>
              </span>
            </span>
            {shelfOpen ? (
              <ChevronUp className="h-5 w-5 shrink-0 text-[#356343]" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-5 w-5 shrink-0 text-[#356343]" aria-hidden="true" />
            )}
          </button>

          {shelfOpen && (
            <div
              id="room-shelf-content"
              className="space-y-3 border-t border-[#cde0cf] bg-[#f4efe4] px-5 py-4"
            >
              {otherMaterials.length > 0 && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#516156]">
                    {showOtherShelves
                      ? 'Mostrando todas as estantes'
                      : `Materiais da estante${areaName ? ` de ${areaName}` : ''}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowOtherShelves((prev) => !prev)}
                    className="text-xs font-semibold text-[#2f5d3e] underline-offset-4 hover:underline"
                  >
                    {showOtherShelves
                      ? 'Ver só esta área'
                      : `Ver também outras estantes (+${otherMaterials.length})`}
                  </button>
                </div>
              )}

              {visibleShelfMaterials.length === 0 ? (
                <p className="text-sm text-[#516156]">
                  Esta estante ainda está vazia.{' '}
                  {otherMaterials.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowOtherShelves(true)}
                      className="font-semibold text-[#2f5d3e] underline"
                    >
                      Abrir materiais de outras estantes
                    </button>
                  )}
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    aria-pressed={material === null}
                    onClick={() => {
                      onSelectRoomMaterial(null);
                      setShelfOpen(false);
                    }}
                    className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors ${
                      material === null
                        ? 'border-[#4a7c59] bg-[#dcebe0] font-semibold text-[#1c3d26]'
                        : 'border-[#dcd4c3] bg-[#faf7f0] text-[#2c3b30] hover:border-[#7da688]'
                    }`}
                  >
                    <span className="truncate">Só relógio e notas</span>
                    {material === null && (
                      <Check className="h-4 w-4 shrink-0 text-[#2f5d3e]" aria-hidden="true" />
                    )}
                  </button>

                  {visibleShelfMaterials.map((item) => {
                    const seal = getMaterialSeal(item.type);
                    const isOpen = material?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={isOpen}
                        onClick={() => {
                          onSelectRoomMaterial(item);
                          setShelfOpen(false);
                        }}
                        className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                          isOpen
                            ? 'border-[#4a7c59] bg-[#dcebe0] text-[#1c3d26]'
                            : 'border-[#dcd4c3] bg-[#faf7f0] text-[#1d2921] hover:border-[#7da688]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <ShelfItemIcon type={item.type} />
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold">
                              {item.title}
                            </span>
                            <span className="block text-[11px] text-[#516156]">
                              {seal.typeLabel} · {seal.label}
                            </span>
                          </span>
                        </span>
                        {isOpen && (
                          <Check className="h-4 w-4 shrink-0 text-[#2f5d3e]" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* 3. Material open in the middle (with resume point + bookmarks) */}
        <MaterialRoomViewer
          material={material}
          progress={materialProgress}
          isOnline={isOnline}
          remainingClock={formatClock(remainingSeconds)}
          onAuthorizeExternalResource={onAuthorizeExternalResource}
          onSavePosition={onSaveMaterialPosition}
          onAddBookmark={onAddMaterialBookmark}
          onRemoveBookmark={onRemoveMaterialBookmark}
        />

        {/* 4. Session Notes: Digitado OR Caderno à mão (handwritten pad) */}
        <section className="space-y-3 rounded-2xl border border-[#dcd4c3] bg-[#faf7f0]/95 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Tipo de anotação">
              <button
                type="button"
                role="tab"
                aria-selected={notesTab === 'typed'}
                onClick={() => setNotesTab('typed')}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-semibold transition-colors ${
                  notesTab === 'typed'
                    ? 'border-[#4a7c59] bg-[#dcebe0] text-[#1c3d26]'
                    : 'border-[#d4ccb9] bg-[#f4efe4] text-[#45564a] hover:border-[#7da688]'
                }`}
              >
                <Type className="h-4 w-4" aria-hidden="true" />
                <span>Notas digitadas</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={notesTab === 'handwritten'}
                data-testid="handwritten-tab-button"
                onClick={() => setNotesTab('handwritten')}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-semibold transition-colors ${
                  notesTab === 'handwritten'
                    ? 'border-[#4a7c59] bg-[#dcebe0] text-[#1c3d26]'
                    : 'border-[#d4ccb9] bg-[#f4efe4] text-[#45564a] hover:border-[#7da688]'
                }`}
              >
                <PenTool className="h-4 w-4" aria-hidden="true" />
                <span>Caderno à mão</span>
              </button>
            </div>

            <span className="text-xs font-medium text-[#356b44]">
              {session.notes.length > 0 || session.sketchDataUrl
                ? 'Salvo no aparelho'
                : 'Salvamento automático'}
            </span>
          </div>

          {notesTab === 'typed' ? (
            <textarea
              id="room-notes-textarea"
              aria-label="Notas digitadas da sessão"
              rows={4}
              value={session.notes}
              onChange={(e) => onUpdateNotes(e.target.value)}
              placeholder="Anote ideias, resumos ou dúvidas sem precisar sair da sala..."
              className="w-full rounded-xl border border-[#cfc7b6] bg-[#fdfbf6] px-4 py-3 text-base leading-relaxed text-[#1d2921] placeholder:text-[#7c8a80] focus:border-[#4a7c59] focus:outline-none"
            />
          ) : (
            <HandwrittenPad
              initialDataUrl={session.sketchDataUrl}
              onChangeDataUrl={onUpdateSketch}
            />
          )}
        </section>

        {/* 5. Active Recall Flashcards Panel inside the room */}
        <section
          aria-label="Revisão ativa na sala"
          data-testid="room-flashcards-panel"
          className="overflow-hidden rounded-2xl border border-[#dcd4c3] bg-[#faf7f0]/95"
        >
          <button
            type="button"
            aria-expanded={flashcardsOpen}
            aria-controls="room-flashcards-content"
            data-testid="room-flashcards-toggle"
            onClick={() => setFlashcardsOpen((prev) => !prev)}
            className="flex min-h-[54px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-[#f2ece1]"
          >
            <span className="flex items-center gap-2.5">
              <Brain className="h-5 w-5 shrink-0 text-[#356343]" aria-hidden="true" />
              <span>
                <span className="block text-sm font-bold text-[#1d2921] sm:text-base">
                  Revisão ativa (cartões de memória)
                </span>
                <span className="block text-xs text-[#516156]">
                  {dueFlashcardsCount > 0
                    ? `${dueFlashcardsCount} ${
                        dueFlashcardsCount === 1 ? 'cartão pronto' : 'cartões prontos'
                      } para revisar hoje · ${areaFlashcards.length} no total`
                    : areaFlashcards.length > 0
                    ? `${areaFlashcards.length} ${
                        areaFlashcards.length === 1 ? 'cartão guardado' : 'cartões guardados'
                      } nesta área`
                    : 'Crie perguntas rápidas para fixar o que está estudando'}
                </span>
              </span>
            </span>
            {flashcardsOpen ? (
              <ChevronUp className="h-5 w-5 shrink-0 text-[#516156]" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-5 w-5 shrink-0 text-[#516156]" aria-hidden="true" />
            )}
          </button>

          {flashcardsOpen && (
            <div
              id="room-flashcards-content"
              className="border-t border-[#e2dac9] bg-[#f4efe4] px-5 py-4"
            >
              <FlashcardStudio
                areaId={activeAreaId}
                areaName={areaName}
                materialId={material?.id}
                materialTitle={material?.title}
                sessionNotes={session.notes}
                cards={flashcards}
                onAddCard={onAddFlashcard}
                onUpdateCard={onUpdateFlashcard}
                onDeleteCard={onDeleteFlashcard}
              />
            </div>
          )}
        </section>

        {/* 6. Room Action Buttons: CONCLUIR -> EMERGÊNCIA -> DESISTIR */}
        <section aria-label="Ações da sessão" className="space-y-3 pt-1">
          <button
            type="button"
            disabled={!canComplete}
            onClick={() => {
              ambientAudio.stop();
              onCompleteSession();
            }}
            className={`flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-xl px-6 py-4 text-lg font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a7c59] ${
              canComplete
                ? 'bg-[#4a7c59] text-[#faf7f0] hover:bg-[#3d694b]'
                : 'cursor-not-allowed border border-[#d6cfc0] bg-[#e9e3d7] text-[#7b877e]'
            }`}
          >
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <span>
              {canComplete
                ? 'Concluir sessão'
                : 'Concluir (liberado quando o relógio zerar)'}
            </span>
          </button>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={session.emergencyUsed}
              onClick={onStartEmergency}
              className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl border px-4 py-3 text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a7c59] ${
                session.emergencyUsed
                  ? 'cursor-not-allowed border-[#dcd4c3] bg-[#ece6da] text-[#8b968d]'
                  : 'border-[#d8b768] bg-[#f7ebd0] text-[#5e4206] hover:bg-[#f2e2bc]'
              }`}
            >
              <PauseCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                {session.emergencyActive
                  ? 'Emergência em andamento'
                  : session.emergencyUsed
                  ? 'Emergência já usada'
                  : 'Emergência (pausa de 10 min)'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowGiveUpModal(true)}
              className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[#cfc7b6] bg-[#faf7f0] px-4 py-3 text-base font-medium text-[#3e4f43] transition-colors hover:border-[#9eb3a3] hover:bg-[#edf3ee] hover:text-[#1d2921] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a7c59]"
            >
              <HeartHandshake className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Desistir</span>
            </button>
          </div>
        </section>
      </div>

      {/* Guided In-Room Break Overlay */}
      {session.inRoomBreakActive && (
        <GuidedBreakOverlay
          durationMinutes={breakDurationMin}
          onEndBreak={onEndInRoomBreak}
        />
      )}

      {/* Welcoming Give Up Dialog */}
      {showGiveUpModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="give-up-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1d2921]/45 p-4 backdrop-blur-[2px]"
        >
          <form
            onSubmit={handleConfirmGiveUp}
            className="w-full max-w-md space-y-5 rounded-2xl border border-[#cfc7b6] bg-[#faf7f0] p-6 text-[#1d2921] shadow-2xl"
          >
            <div className="space-y-1.5">
              <h2 id="give-up-title" className="text-xl font-bold text-[#1d2921]">
                Como você está se sentindo?
              </h2>
              <p className="text-sm leading-relaxed text-[#516156]">
                Tudo bem parar quando não dá para continuar. Registrar como você está agora ajuda a entender o seu ritmo — sem julgamento.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {FEELING_SUGGESTIONS.map((item) => {
                const active = selectedFeeling === item;
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedFeeling(active ? '' : item)}
                    className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors ${
                      active
                        ? 'border-[#4a7c59] bg-[#dcebe0] text-[#1c3d26]'
                        : 'border-[#d4ccb9] bg-[#f4efe4] text-[#3e4f43] hover:border-[#7da688]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="feeling-text" className="block text-sm font-medium text-[#2f3f34]">
                Quer escrever algo mais? (opcional)
              </label>
              <textarea
                id="feeling-text"
                rows={3}
                value={customFeeling}
                onChange={(e) => setCustomFeeling(e.target.value)}
                placeholder="Ex.: Fiquei com sono e vou retomar amanhã cedo..."
                className="w-full rounded-xl border border-[#cfc7b6] bg-[#fdfbf6] px-4 py-3 text-base text-[#1d2921] placeholder:text-[#7c8a80] focus:border-[#4a7c59] focus:outline-none"
              />
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="submit"
                className="min-h-[50px] w-full rounded-xl bg-[#4a7c59] px-5 py-3 text-base font-bold text-[#faf7f0] transition-colors hover:bg-[#3d694b]"
              >
                Encerrar e guardar no histórico
              </button>
              <button
                type="button"
                onClick={() => setShowGiveUpModal(false)}
                className="min-h-[48px] w-full rounded-xl border border-[#cfc7b6] bg-[#f4efe4] px-5 py-2.5 text-sm font-semibold text-[#2c3b30] hover:bg-[#e7efe8]"
              >
                Continuar na sala
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
};
