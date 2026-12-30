export const APP_VERSION = '0.3.0';
export const APP_VERSION_LABEL = `Protótipo ${APP_VERSION}`;

export type MaterialType = 'text' | 'pdf' | 'video' | 'link';

export interface ActivityArea {
  id: string;
  name: string;
  subtitle: string;
  defaultMaterialType: MaterialType | 'none';
  isCustom?: boolean;
  createdAt: number;
}

export interface Material {
  id: string;
  areaId?: string;
  title: string;
  type: MaterialType;
  content?: string;
  url?: string;
  fileName?: string;
  fileSize?: number;
  createdAt: number;
}

export type SessionMode = 'online' | 'offline';

export type ShieldReason = 'left_too_long' | 'emergency_expired' | 'internet_returned';

export interface ActiveSession {
  id: string;
  areaId?: string;
  activity: string;
  mode: SessionMode;
  materialId: string | null;
  materialTitle: string;
  materialType: MaterialType | null;
  plannedMinutes: number;
  plannedSeconds: number;
  elapsedSeconds: number;
  segmentStartedAt: number | null;
  startedAt: number;
  lastSeenAt: number;
  leftAt: number | null;
  notes: string;
  emergencyUsed: boolean;
  emergencyActive: boolean;
  emergencyStartedAt: number | null;
  authorizedResourcePending: boolean;
  authorizedResourceLeftAt: number | null;
  totalAwaySeconds: number;
  shieldTriggered: boolean;
  shieldAwaySeconds: number;
  shieldReason: ShieldReason | null;
  historyRecorded: boolean;
}

export type SessionOutcome = 'completed' | 'interrupted' | 'gave_up';

export interface HistoryEntry {
  id: string;
  activity: string;
  mode: SessionMode;
  materialTitle: string;
  materialType: MaterialType | null;
  plannedMinutes: number;
  elapsedSeconds: number;
  outcome: SessionOutcome;
  awaySeconds: number;
  feeling?: string;
  notes: string;
  startedAt: number;
  endedAt: number;
  reason?: ShieldReason;
}

export interface RoomNotice {
  id: string;
  tone: 'warning' | 'info' | 'success';
  message: string;
}

export type MainTab = 'ecosystem' | 'history';
