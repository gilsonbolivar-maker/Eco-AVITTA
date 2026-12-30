import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Compass, History, WifiOff } from 'lucide-react';
import {
  APP_VERSION_LABEL,
  type ActiveSession,
  type ActivityArea,
  type Flashcard,
  type HistoryEntry,
  type MainTab,
  type Material,
  type MaterialBookmark,
  type MaterialProgress,
  type RoomNotice,
  type SessionMode,
} from './types';
import {
  buildHistoryEntryFromSession,
  createActiveSession,
  EMERGENCY_LIMIT_SECONDS,
  endInRoomBreak,
  evaluateOnlineChange,
  evaluateReturn,
  markAuthorizedResourceExit,
  markSessionLeft,
  resumeFromEmergency,
  startEmergencyPause,
  startInRoomBreak,
} from './utils/sessionRules';
import {
  generateId,
  loadActiveSession,
  loadActivities,
  loadFlashcards,
  loadHistory,
  loadMaterialProgress,
  loadMaterials,
  saveActiveSession,
  saveActivities,
  saveFlashcards,
  saveHistory,
  saveMaterialProgress,
  saveMaterials,
} from './utils/storage';
import {
  removeMaterialBookmark,
  updateMaterialPosition,
  upsertMaterialBookmark,
} from './utils/studyTools';
import { useOnlineStatus } from './utils/pwa';
import { PWAInstallButton } from './components/PWAInstallButton';
import { DialHomeView } from './components/DialHomeView';
import { AreaSpaceView } from './components/AreaSpaceView';
import { SettingsModal } from './components/SettingsModal';
import { HistoryView } from './components/HistoryView';
import { SessionRoomView } from './components/SessionRoomView';
import { SessionCompletedView } from './components/SessionCompletedView';

export default function App() {
  const isOnline = useOnlineStatus();
  const [activeTab, setActiveTab] = useState<MainTab>('ecosystem');
  const [activities, setActivities] = useState<ActivityArea[]>(() => loadActivities());
  const [dialIndex, setDialIndex] = useState<number>(0);
  const [activeAreaId, setActiveAreaId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [materials, setMaterials] = useState<Material[]>(() => loadMaterials());
  const [materialProgressMap, setMaterialProgressMap] = useState<
    Record<string, MaterialProgress>
  >(() => loadMaterialProgress());
  const [flashcards, setFlashcards] = useState<Flashcard[]>(() => loadFlashcards());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [draftActivity, setDraftActivity] = useState<string>('');
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(() => loadActiveSession());
  const [roomNotice, setRoomNotice] = useState<RoomNotice | null>(null);
  const [completedEntry, setCompletedEntry] = useState<HistoryEntry | null>(null);

  const sessionRef = useRef<ActiveSession | null>(activeSession);
  sessionRef.current = activeSession;

  const appendHistory = useCallback((entry: HistoryEntry) => {
    setHistory((prev) => {
      const next = [entry, ...prev];
      saveHistory(next);
      return next;
    });
  }, []);

  const persistSession = useCallback((next: ActiveSession | null) => {
    sessionRef.current = next;
    setActiveSession(next);
    saveActiveSession(next);
  }, []);

  // Reopen guard: evaluate any persisted active session right on app boot
  useEffect(() => {
    const stored = loadActiveSession();
    if (!stored) return;

    const nowMs = Date.now();
    const onlineNow = typeof navigator !== 'undefined' ? navigator.onLine : true;
    const evaluation = evaluateReturn(stored, nowMs, onlineNow, { isAppReopen: true });

    let finalSession = evaluation.session;
    if (finalSession.shieldTriggered && !finalSession.historyRecorded) {
      const entry = buildHistoryEntryFromSession(finalSession, 'interrupted', nowMs);
      appendHistory(entry);
      finalSession = { ...finalSession, historyRecorded: true };
    }

    persistSession(finalSession);
    if (evaluation.notice) {
      setRoomNotice(evaluation.notice);
    }
  }, [appendHistory, persistSession]);

  // Guard listeners during an active session (visibilitychange, pagehide, online)
  useEffect(() => {
    if (!activeSession) return;

    const handleLeave = () => {
      const current = loadActiveSession() ?? sessionRef.current;
      if (!current || current.shieldTriggered) return;
      const updated = markSessionLeft(current, Date.now());
      persistSession(updated);
    };

    const handleReturn = () => {
      const current = loadActiveSession() ?? sessionRef.current;
      if (!current || current.shieldTriggered) return;
      const nowMs = Date.now();
      const onlineNow = typeof navigator !== 'undefined' ? navigator.onLine : true;
      const evaluation = evaluateReturn(current, nowMs, onlineNow);

      let finalSession = evaluation.session;
      if (finalSession.shieldTriggered && !finalSession.historyRecorded) {
        const entry = buildHistoryEntryFromSession(finalSession, 'interrupted', nowMs);
        appendHistory(entry);
        finalSession = { ...finalSession, historyRecorded: true };
      }

      persistSession(finalSession);
      if (evaluation.notice) {
        setRoomNotice(evaluation.notice);
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleLeave();
      } else if (document.visibilityState === 'visible') {
        handleReturn();
      }
    };

    const onPageHide = () => {
      handleLeave();
    };

    const onOnline = () => {
      const current = sessionRef.current;
      if (!current || current.shieldTriggered) return;
      const nowMs = Date.now();
      const evaluation = evaluateOnlineChange(current, nowMs, true);
      if (evaluation.newlyInterrupted) {
        let finalSession = evaluation.session;
        if (!finalSession.historyRecorded) {
          const entry = buildHistoryEntryFromSession(finalSession, 'interrupted', nowMs);
          appendHistory(entry);
          finalSession = { ...finalSession, historyRecorded: true };
        }
        persistSession(finalSession);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('online', onOnline);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('online', onOnline);
    };
  }, [activeSession?.id, appendHistory, persistSession]);

  // Activity Areas CRUD (from Configurações -> Atividades)
  const handleAddActivity = (newArea: ActivityArea) => {
    setActivities((prev) => {
      const next = [...prev, newArea];
      saveActivities(next);
      setDialIndex(next.length - 1);
      return next;
    });
  };

  const handleRemoveActivity = (id: string) => {
    setActivities((prev) => {
      if (prev.length <= 2) return prev;
      const next = prev.filter((item) => item.id !== id);
      saveActivities(next);
      setDialIndex((idx) => Math.min(idx, next.length - 1));
      if (activeAreaId === id) {
        setActiveAreaId(null);
      }
      return next;
    });
  };

  // Material CRUD (per area Estante)
  const handleAddMaterial = (material: Material) => {
    setMaterials((prev) => {
      const next = [material, ...prev];
      saveMaterials(next);
      return next;
    });
  };

  const handleDeleteMaterial = (id: string) => {
    setMaterials((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveMaterials(next);
      return next;
    });
  };

  // Material progress & bookmarks
  const handleSaveMaterialPosition = useCallback(
    (materialId: string, patch: { lastPdfPage?: number; lastTextScrollRatio?: number }) => {
      setMaterialProgressMap((prev) => {
        const next = updateMaterialPosition(prev, materialId, patch, Date.now());
        saveMaterialProgress(next);
        return next;
      });
    },
    []
  );

  const handleAddMaterialBookmark = useCallback(
    (materialId: string, bookmark: MaterialBookmark) => {
      setMaterialProgressMap((prev) => {
        const next = upsertMaterialBookmark(prev, materialId, bookmark, Date.now());
        saveMaterialProgress(next);
        return next;
      });
    },
    []
  );

  const handleRemoveMaterialBookmark = useCallback((materialId: string, bookmarkId: string) => {
    setMaterialProgressMap((prev) => {
      const next = removeMaterialBookmark(prev, materialId, bookmarkId, Date.now());
      saveMaterialProgress(next);
      return next;
    });
  }, []);

  // Flashcards CRUD
  const handleAddFlashcard = (card: Flashcard) => {
    setFlashcards((prev) => {
      const next = [card, ...prev];
      saveFlashcards(next);
      return next;
    });
  };

  const handleUpdateFlashcard = (updated: Flashcard) => {
    setFlashcards((prev) => {
      const next = prev.map((c) => (c.id === updated.id ? updated : c));
      saveFlashcards(next);
      return next;
    });
  };

  const handleDeleteFlashcard = (id: string) => {
    setFlashcards((prev) => {
      const next = prev.filter((c) => c.id !== id);
      saveFlashcards(next);
      return next;
    });
  };

  // Session lifecycle handlers
  const handleStartSession = ({
    areaId,
    activity,
    plannedMinutes,
    material,
    mode,
  }: {
    areaId: string;
    activity: string;
    plannedMinutes: number;
    material: Material | null;
    mode: SessionMode;
  }) => {
    const newSession = createActiveSession({
      id: generateId('sess'),
      areaId,
      activity,
      mode,
      plannedMinutes,
      material,
      nowMs: Date.now(),
    });
    setDraftActivity(activity);
    setRoomNotice(null);
    setCompletedEntry(null);
    persistSession(newSession);
  };

  const handleUpdateNotes = (notes: string) => {
    const current = sessionRef.current;
    if (!current) return;
    persistSession({
      ...current,
      notes,
      lastSeenAt: Date.now(),
    });
  };

  const handleUpdateSketch = (sketchDataUrl: string | undefined) => {
    const current = sessionRef.current;
    if (!current) return;
    persistSession({
      ...current,
      sketchDataUrl,
      lastSeenAt: Date.now(),
    });
  };

  const handleSelectRoomMaterial = (nextMaterial: Material | null) => {
    const current = sessionRef.current;
    if (!current) return;
    persistSession({
      ...current,
      materialId: nextMaterial ? nextMaterial.id : null,
      materialTitle: nextMaterial
        ? nextMaterial.title
        : 'Sem material — só relógio e notas',
      materialType: nextMaterial ? nextMaterial.type : null,
      lastSeenAt: Date.now(),
    });
  };

  const handleStartInRoomBreak = () => {
    const current = sessionRef.current;
    if (!current) return;
    persistSession(startInRoomBreak(current, Date.now()));
  };

  const handleEndInRoomBreak = () => {
    const current = sessionRef.current;
    if (!current) return;
    persistSession(endInRoomBreak(current, Date.now()));
  };

  const handleStartEmergency = () => {
    const current = sessionRef.current;
    if (!current) return;
    persistSession(startEmergencyPause(current, Date.now()));
  };

  const handleResumeEmergency = () => {
    const current = sessionRef.current;
    if (!current) return;
    persistSession(resumeFromEmergency(current, Date.now()));
  };

  const handleAuthorizeExternalResource = () => {
    const current = sessionRef.current;
    if (!current) return;
    persistSession(markAuthorizedResourceExit(current, Date.now()));
  };

  const handleHeartbeat = useCallback(
    (nowMs: number) => {
      const current = sessionRef.current;
      if (!current || current.shieldTriggered) return;

      if (
        current.emergencyActive &&
        current.emergencyStartedAt !== null &&
        (nowMs - current.emergencyStartedAt) / 1000 > EMERGENCY_LIMIT_SECONDS
      ) {
        const evaluation = evaluateReturn(current, nowMs, navigator.onLine);
        let finalSession = evaluation.session;
        if (finalSession.shieldTriggered && !finalSession.historyRecorded) {
          const entry = buildHistoryEntryFromSession(finalSession, 'interrupted', nowMs);
          appendHistory(entry);
          finalSession = { ...finalSession, historyRecorded: true };
        }
        persistSession(finalSession);
        return;
      }

      const updated: ActiveSession = { ...current, lastSeenAt: nowMs };
      sessionRef.current = updated;
      saveActiveSession(updated);
    },
    [appendHistory, persistSession]
  );

  const handleCompleteSession = () => {
    const current = sessionRef.current;
    if (!current) return;
    const entry = buildHistoryEntryFromSession(current, 'completed', Date.now());
    appendHistory(entry);
    persistSession(null);
    setRoomNotice(null);
    setCompletedEntry(entry);
  };

  const handleGiveUpSession = (feeling: string) => {
    const current = sessionRef.current;
    if (!current) return;
    const entry = buildHistoryEntryFromSession(current, 'gave_up', Date.now(), feeling);
    appendHistory(entry);
    persistSession(null);
    setRoomNotice(null);
    setActiveTab('history');
  };

  const handleAcknowledgeShield = () => {
    const current = sessionRef.current;
    if (current) {
      setDraftActivity(current.activity);
      if (current.areaId) {
        setActiveAreaId(current.areaId);
      }
    }
    persistSession(null);
    setRoomNotice(null);
    setActiveTab('ecosystem');
  };

  const handleSaveTakeaway = (entryId: string, takeaway: string) => {
    const trimmed = takeaway.trim();
    setHistory((prev) => {
      const next = prev.map((item) =>
        item.id === entryId ? { ...item, takeaway: trimmed || undefined } : item
      );
      saveHistory(next);
      return next;
    });
    setCompletedEntry((prev) =>
      prev && prev.id === entryId ? { ...prev, takeaway: trimmed || undefined } : prev
    );
  };

  // Fullscreen Session Room (no nav, no bottom menu, no exit links)
  if (activeSession) {
    const roomMaterial = activeSession.materialId
      ? materials.find((m) => m.id === activeSession.materialId) ?? null
      : null;

    const sessionArea = activeSession.areaId
      ? activities.find((a) => a.id === activeSession.areaId) ?? null
      : null;

    const roomAreaMaterials = activeSession.areaId
      ? materials.filter(
          (m) =>
            m.areaId === activeSession.areaId ||
            (!m.areaId && activeSession.areaId === 'area-estudar')
        )
      : materials;

    return (
      <SessionRoomView
        session={activeSession}
        material={roomMaterial}
        materialProgress={roomMaterial ? materialProgressMap[roomMaterial.id] : undefined}
        areaMaterials={roomAreaMaterials}
        allMaterials={materials}
        areaName={sessionArea?.name}
        flashcards={flashcards}
        isOnline={isOnline}
        notice={roomNotice}
        onDismissNotice={() => setRoomNotice(null)}
        onSelectRoomMaterial={handleSelectRoomMaterial}
        onSaveMaterialPosition={handleSaveMaterialPosition}
        onAddMaterialBookmark={handleAddMaterialBookmark}
        onRemoveMaterialBookmark={handleRemoveMaterialBookmark}
        onUpdateNotes={handleUpdateNotes}
        onUpdateSketch={handleUpdateSketch}
        onAddFlashcard={handleAddFlashcard}
        onUpdateFlashcard={handleUpdateFlashcard}
        onDeleteFlashcard={handleDeleteFlashcard}
        onStartInRoomBreak={handleStartInRoomBreak}
        onEndInRoomBreak={handleEndInRoomBreak}
        onStartEmergency={handleStartEmergency}
        onResumeEmergency={handleResumeEmergency}
        onAuthorizeExternalResource={handleAuthorizeExternalResource}
        onCompleteSession={handleCompleteSession}
        onGiveUpSession={handleGiveUpSession}
        onAcknowledgeShield={handleAcknowledgeShield}
        onHeartbeat={handleHeartbeat}
      />
    );
  }

  // Session Completed Screen
  if (completedEntry) {
    return (
      <SessionCompletedView
        entry={completedEntry}
        onSaveTakeaway={handleSaveTakeaway}
        onReturnHome={() => {
          setCompletedEntry(null);
          setActiveAreaId(null);
          setActiveTab('ecosystem');
        }}
        onOpenHistory={() => {
          setCompletedEntry(null);
          setActiveTab('history');
        }}
      />
    );
  }

  const activeArea = activeAreaId
    ? activities.find((a) => a.id === activeAreaId) ?? null
    : null;

  const navItems: Array<{ id: MainTab; label: string; Icon: React.FC<{ className?: string }> }> = [
    { id: 'ecosystem', label: 'Ecossistema', Icon: Compass },
    { id: 'history', label: 'Histórico', Icon: History },
  ];

  return (
    <div className="avitta-sand-bg flex min-h-screen flex-col text-[#1d2921]">
      {/* Top Navigation Bar: strict 3-zone layout */}
      <header className="sticky top-0 z-30 border-b border-[#dcd4c3] bg-[#f2ece1]/92 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 md:h-16">
          <button
            type="button"
            onClick={() => {
              setActiveAreaId(null);
              setActiveTab('ecosystem');
            }}
            className="text-lg font-extrabold tracking-tight text-[#2e5e3d] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4a7c59]"
          >
            AVITTA
          </button>

          <nav aria-label="Navegação principal" className="hidden items-center gap-7 md:flex">
            {navItems.map(({ id, label }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    if (id === 'ecosystem') setActiveAreaId(null);
                    setActiveTab(id);
                  }}
                  className={`relative py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4a7c59] ${
                    active ? 'text-[#285637]' : 'text-[#546559] hover:text-[#1d2921]'
                  }`}
                >
                  {label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#4a7c59]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <PWAInstallButton />
          </div>
        </div>
      </header>

      {/* Honest offline info banner when device has no connection */}
      {!isOnline && (
        <div
          role="status"
          className="border-b border-[#c5d6c7] bg-[#e4eee5] px-4 py-2 text-center text-xs font-medium text-[#213d2a]"
        >
          <span className="inline-flex items-center gap-1.5">
            <WifiOff className="h-3.5 w-3.5 text-[#3b6b49]" aria-hidden="true" />
            Sem internet — textos, PDFs guardados nas estantes e histórico continuam funcionando no aparelho.
          </span>
        </div>
      )}

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 sm:px-6 md:pb-10 md:pt-7">
        {activeTab === 'ecosystem' && !activeArea && (
          <DialHomeView
            activities={activities}
            selectedIndex={Math.min(dialIndex, Math.max(0, activities.length - 1))}
            materials={materials}
            onSelectIndex={setDialIndex}
            onEnterArea={(area) => {
              setDraftActivity('');
              setActiveAreaId(area.id);
            }}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {activeTab === 'ecosystem' && activeArea && (
          <AreaSpaceView
            area={activeArea}
            materials={materials}
            materialProgressMap={materialProgressMap}
            flashcards={flashcards}
            initialActivity={draftActivity}
            isOnline={isOnline}
            onBackToDial={() => {
              setActiveAreaId(null);
              setDraftActivity('');
            }}
            onAddMaterial={handleAddMaterial}
            onDeleteMaterial={handleDeleteMaterial}
            onAddFlashcard={handleAddFlashcard}
            onUpdateFlashcard={handleUpdateFlashcard}
            onDeleteFlashcard={handleDeleteFlashcard}
            onStartSession={handleStartSession}
          />
        )}

        {activeTab === 'history' && <HistoryView history={history} />}
      </main>

      {/* Quiet Footer */}
      <footer className="hidden border-t border-[#dfd7c6] py-5 text-center text-xs text-[#607065] md:block">
        <p>
          AVITTA — Ecossistema · {APP_VERSION_LABEL} · Nenhum dado sai do seu aparelho
        </p>
      </footer>

      {/* Mobile Bottom Tab Bar (never rendered during Session Room) */}
      <nav
        aria-label="Navegação inferior"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#dcd4c3] bg-[#faf7f0]/95 backdrop-blur-md pb-safe md:hidden"
      >
        <div className="grid h-16 grid-cols-2">
          {navItems.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  if (id === 'ecosystem') setActiveAreaId(null);
                  setActiveTab(id);
                }}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-[#2e5e3d]' : 'text-[#6c7c71]'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="text-[11px] font-semibold tracking-tight">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Settings Modal */}
      {settingsOpen && (
        <SettingsModal
          activities={activities}
          onAddActivity={handleAddActivity}
          onRemoveActivity={handleRemoveActivity}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
