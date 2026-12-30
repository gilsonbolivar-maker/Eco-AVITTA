import type {
  ActiveSession,
  HistoryEntry,
  Material,
  RoomNotice,
  SessionMode,
  SessionOutcome,
} from '../types';

export const SHORT_EXIT_LIMIT_SECONDS = 10;
export const EMERGENCY_LIMIT_SECONDS = 600; // 10 minutes

export interface CreateSessionInput {
  id: string;
  areaId?: string;
  activity: string;
  mode: SessionMode;
  plannedMinutes: number;
  material: Material | null;
  nowMs: number;
}

export function createActiveSession(input: CreateSessionInput): ActiveSession {
  const plannedMinutes = Math.max(1, Math.round(input.plannedMinutes));
  const plannedSeconds = plannedMinutes * 60;
  return {
    id: input.id,
    areaId: input.areaId,
    activity: input.activity.trim(),
    mode: input.mode,
    materialId: input.material ? input.material.id : null,
    materialTitle: input.material ? input.material.title : 'Sem material — só relógio e notas',
    materialType: input.material ? input.material.type : null,
    plannedMinutes,
    plannedSeconds,
    elapsedSeconds: 0,
    segmentStartedAt: input.nowMs,
    startedAt: input.nowMs,
    lastSeenAt: input.nowMs,
    leftAt: null,
    notes: '',
    emergencyUsed: false,
    emergencyActive: false,
    emergencyStartedAt: null,
    authorizedResourcePending: false,
    authorizedResourceLeftAt: null,
    totalAwaySeconds: 0,
    shieldTriggered: false,
    shieldAwaySeconds: 0,
    shieldReason: null,
    historyRecorded: false,
  };
}

export function getCurrentElapsedSeconds(session: ActiveSession, nowMs: number): number {
  if (
    session.shieldTriggered ||
    session.emergencyActive ||
    session.inRoomBreakActive ||
    session.segmentStartedAt === null
  ) {
    return Math.min(session.plannedSeconds, Math.max(0, session.elapsedSeconds));
  }
  const deltaSec = Math.max(0, (nowMs - session.segmentStartedAt) / 1000);
  return Math.min(session.plannedSeconds, Math.max(0, session.elapsedSeconds + deltaSec));
}

export function getRemainingSeconds(session: ActiveSession, nowMs: number): number {
  const elapsed = getCurrentElapsedSeconds(session, nowMs);
  return Math.max(0, Math.ceil(session.plannedSeconds - elapsed));
}

export function getProgressPercent(session: ActiveSession, nowMs: number): number {
  if (session.plannedSeconds <= 0) return 100;
  const elapsed = getCurrentElapsedSeconds(session, nowMs);
  return Math.min(100, Math.max(0, (elapsed / session.plannedSeconds) * 100));
}

export function getEmergencyRemainingSeconds(session: ActiveSession, nowMs: number): number {
  if (!session.emergencyActive || session.emergencyStartedAt === null) return 0;
  const elapsed = Math.max(0, (nowMs - session.emergencyStartedAt) / 1000);
  return Math.max(0, Math.ceil(EMERGENCY_LIMIT_SECONDS - elapsed));
}

export interface MilestoneMessage {
  milestone: 25 | 50 | 75 | 100;
  text: string;
}

export function getEncouragementMilestone(progressPercent: number): MilestoneMessage | null {
  if (progressPercent >= 100) {
    return {
      milestone: 100,
      text: 'Tempo completo. Quando quiser, toque em Concluir para registrar sua sessão.',
    };
  }
  if (progressPercent >= 75) {
    return {
      milestone: 75,
      text: 'Três quartos cumpridos. Você já percorreu quase tudo — siga no seu ritmo.',
    };
  }
  if (progressPercent >= 50) {
    return {
      milestone: 50,
      text: 'Metade do caminho feita. Que bom ver você firme no seu combinado.',
    };
  }
  if (progressPercent >= 25) {
    return {
      milestone: 25,
      text: 'Um quarto do tempo já foi. Você está presente e avançando com calma.',
    };
  }
  return null;
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function formatDurationHuman(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  if (safe < 60) {
    return `${safe} s`;
  }
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  if (seconds === 0) {
    return `${minutes} min`;
  }
  return `${minutes} min ${seconds} s`;
}

export function startEmergencyPause(session: ActiveSession, nowMs: number): ActiveSession {
  if (session.emergencyUsed || session.shieldTriggered) {
    return session;
  }
  const currentElapsed = getCurrentElapsedSeconds(session, nowMs);
  return {
    ...session,
    elapsedSeconds: currentElapsed,
    segmentStartedAt: null,
    emergencyUsed: true,
    emergencyActive: true,
    emergencyStartedAt: nowMs,
    lastSeenAt: nowMs,
  };
}

export function startInRoomBreak(session: ActiveSession, nowMs: number): ActiveSession {
  if (session.shieldTriggered || session.emergencyActive || session.inRoomBreakActive) {
    return session;
  }
  const currentElapsed = getCurrentElapsedSeconds(session, nowMs);
  return {
    ...session,
    elapsedSeconds: currentElapsed,
    segmentStartedAt: null,
    inRoomBreakActive: true,
    lastSeenAt: nowMs,
  };
}

export function endInRoomBreak(session: ActiveSession, nowMs: number): ActiveSession {
  if (!session.inRoomBreakActive || session.shieldTriggered) {
    return session;
  }
  return {
    ...session,
    inRoomBreakActive: false,
    segmentStartedAt: nowMs,
    lastSeenAt: nowMs,
  };
}

export function resumeFromEmergency(session: ActiveSession, nowMs: number): ActiveSession {
  if (!session.emergencyActive || session.shieldTriggered) {
    return session;
  }
  return {
    ...session,
    emergencyActive: false,
    emergencyStartedAt: null,
    inRoomBreakActive: false,
    segmentStartedAt: nowMs,
    leftAt: null,
    lastSeenAt: nowMs,
  };
}

export function markAuthorizedResourceExit(session: ActiveSession, nowMs: number): ActiveSession {
  if (session.shieldTriggered) return session;
  return {
    ...session,
    authorizedResourcePending: true,
    authorizedResourceLeftAt: nowMs,
    lastSeenAt: nowMs,
  };
}

export function markSessionLeft(session: ActiveSession, nowMs: number): ActiveSession {
  if (session.shieldTriggered) return session;
  // Already marked as left — preserve the earliest leave timestamp
  if (session.leftAt !== null) {
    return session;
  }

  // If leaving via authorized resource, clock keeps running per spec
  if (session.authorizedResourcePending) {
    return {
      ...session,
      leftAt: nowMs,
      lastSeenAt: nowMs,
    };
  }

  // Otherwise, clock only counts inside the room — freeze elapsedSeconds at exit moment
  const frozenElapsed = getCurrentElapsedSeconds(session, nowMs);
  return {
    ...session,
    elapsedSeconds: frozenElapsed,
    segmentStartedAt: null,
    leftAt: nowMs,
    lastSeenAt: nowMs,
  };
}

export interface GuardEvaluationResult {
  session: ActiveSession;
  notice: RoomNotice | null;
  newlyInterrupted: boolean;
}

export function evaluateOnlineChange(
  session: ActiveSession,
  nowMs: number,
  isOnline: boolean
): GuardEvaluationResult {
  if (session.shieldTriggered) {
    return { session, notice: null, newlyInterrupted: false };
  }
  if (session.mode === 'offline' && isOnline) {
    const frozenElapsed = getCurrentElapsedSeconds(session, nowMs);
    return {
      session: {
        ...session,
        elapsedSeconds: frozenElapsed,
        segmentStartedAt: null,
        emergencyActive: false,
        leftAt: null,
        lastSeenAt: nowMs,
        shieldTriggered: true,
        shieldAwaySeconds: 0,
        shieldReason: 'internet_returned',
      },
      notice: null,
      newlyInterrupted: true,
    };
  }
  return { session, notice: null, newlyInterrupted: false };
}

export function evaluateReturn(
  session: ActiveSession,
  nowMs: number,
  isOnline: boolean,
  options?: { isAppReopen?: boolean }
): GuardEvaluationResult {
  if (session.shieldTriggered) {
    return { session, notice: null, newlyInterrupted: false };
  }

  // Offline mode (Modo Avião): if internet came back while away or on reopen, interrupt
  if (session.mode === 'offline' && isOnline) {
    return evaluateOnlineChange(session, nowMs, isOnline);
  }

  // Determine how long the user was away.
  // If leftAt is recorded, use it; on app reopen (e.g. hard close without pagehide), fall back to lastSeenAt.
  const awayOrigin =
    session.leftAt ??
    (options?.isAppReopen && nowMs - session.lastSeenAt > 2000 ? session.lastSeenAt : null);

  // Check if emergency expired even while inside or away
  if (session.emergencyActive && session.emergencyStartedAt !== null) {
    const emergencyElapsedSec = Math.max(0, (nowMs - session.emergencyStartedAt) / 1000);
    const awaySec = awayOrigin !== null ? Math.max(0, (nowMs - awayOrigin) / 1000) : 0;

    if (emergencyElapsedSec > EMERGENCY_LIMIT_SECONDS) {
      const awayRounded = Math.max(1, Math.round(awaySec > 0 ? awaySec : emergencyElapsedSec));
      return {
        session: {
          ...session,
          segmentStartedAt: null,
          emergencyActive: false,
          leftAt: null,
          lastSeenAt: nowMs,
          totalAwaySeconds: session.totalAwaySeconds + awayRounded,
          shieldTriggered: true,
          shieldAwaySeconds: awayRounded,
          shieldReason: 'emergency_expired',
        },
        notice: null,
        newlyInterrupted: true,
      };
    }

    // Returned within the 10-minute emergency window -> resume from the exact same point!
    if (awayOrigin !== null && awaySec >= 1) {
      const awayRounded = Math.round(awaySec);
      const resumed = resumeFromEmergency(
        {
          ...session,
          totalAwaySeconds: session.totalAwaySeconds + awayRounded,
        },
        nowMs
      );
      return {
        session: resumed,
        notice: {
          id: `emergency-return-${nowMs}`,
          tone: 'success',
          message: `Você voltou dentro da pausa de emergência (${formatDurationHuman(
            awayRounded
          )} fora). A sessão continua do mesmo ponto.`,
        },
        newlyInterrupted: false,
      };
    }

    return {
      session: { ...session, lastSeenAt: nowMs },
      notice: null,
      newlyInterrupted: false,
    };
  }

  // No away gap detected
  if (awayOrigin === null) {
    return {
      session: {
        ...session,
        lastSeenAt: nowMs,
        segmentStartedAt: session.segmentStartedAt ?? nowMs,
      },
      notice: null,
      newlyInterrupted: false,
    };
  }

  const awaySec = Math.max(0, (nowMs - awayOrigin) / 1000);

  // Authorized resource plan B: does NOT trigger the shield; clock kept running
  if (session.authorizedResourcePending) {
    const awayRounded = Math.max(1, Math.round(awaySec));
    const updatedElapsed = getCurrentElapsedSeconds(session, nowMs);
    return {
      session: {
        ...session,
        elapsedSeconds: updatedElapsed,
        segmentStartedAt: nowMs,
        leftAt: null,
        lastSeenAt: nowMs,
        authorizedResourcePending: false,
        authorizedResourceLeftAt: null,
        totalAwaySeconds: session.totalAwaySeconds + awayRounded,
      },
      notice: {
        id: `authorized-return-${nowMs}`,
        tone: 'info',
        message:
          'Você voltou do material autorizado. O relógio correu — e o AVITTA não confere o que você fez lá fora; no app nativo, isso abrirá dentro da sala.',
      },
      newlyInterrupted: false,
    };
  }

  // Negligible blip (< 0.5s) without leaving
  if (awaySec < 0.5) {
    return {
      session: {
        ...session,
        leftAt: null,
        lastSeenAt: nowMs,
        segmentStartedAt: session.segmentStartedAt ?? nowMs,
      },
      notice: null,
      newlyInterrupted: false,
    };
  }

  // Short exit: <= 10 seconds -> warning and continue (clock did not count away time)
  if (awaySec <= SHORT_EXIT_LIMIT_SECONDS) {
    const awayRounded = Math.max(1, Math.round(awaySec));
    // Rewind elapsedSeconds if app was hard-closed without markSessionLeft running
    const safeElapsed =
      session.leftAt === null
        ? getCurrentElapsedSeconds(session, awayOrigin)
        : session.elapsedSeconds;

    return {
      session: {
        ...session,
        elapsedSeconds: safeElapsed,
        segmentStartedAt: nowMs,
        leftAt: null,
        lastSeenAt: nowMs,
        totalAwaySeconds: session.totalAwaySeconds + awayRounded,
      },
      notice: {
        id: `short-exit-${nowMs}`,
        tone: 'warning',
        message: `Você saiu por ${awayRounded} s e voltou a tempo. Na próxima, o escudo fecha.`,
      },
      newlyInterrupted: false,
    };
  }

  // Long exit: > 10 seconds -> SHIELD triggers! Session interrupted & reset to zero.
  const awayRounded = Math.round(awaySec);
  const safeElapsed =
    session.leftAt === null
      ? getCurrentElapsedSeconds(session, awayOrigin)
      : session.elapsedSeconds;

  return {
    session: {
      ...session,
      elapsedSeconds: safeElapsed,
      segmentStartedAt: null,
      leftAt: null,
      lastSeenAt: nowMs,
      totalAwaySeconds: session.totalAwaySeconds + awayRounded,
      shieldTriggered: true,
      shieldAwaySeconds: awayRounded,
      shieldReason: 'left_too_long',
    },
    notice: null,
    newlyInterrupted: true,
  };
}

export function buildHistoryEntryFromSession(
  session: ActiveSession,
  outcome: SessionOutcome,
  nowMs: number,
  feeling?: string
): HistoryEntry {
  const finalElapsed =
    outcome === 'completed'
      ? session.plannedSeconds
      : Math.round(getCurrentElapsedSeconds(session, nowMs));

  return {
    id: `${session.id}-${outcome}-${nowMs}`,
    activity: session.activity,
    mode: session.mode,
    materialTitle: session.materialTitle,
    materialType: session.materialType,
    plannedMinutes: session.plannedMinutes,
    elapsedSeconds: finalElapsed,
    outcome,
    awaySeconds: Math.max(session.totalAwaySeconds, session.shieldAwaySeconds),
    feeling: feeling?.trim() || undefined,
    notes: session.notes.trim(),
    sketchDataUrl: session.sketchDataUrl || undefined,
    startedAt: session.startedAt,
    endedAt: nowMs,
    reason: session.shieldReason ?? undefined,
  };
}
