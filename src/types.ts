export const APP_VERSION = '0.4.0';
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

export interface MaterialBookmark {
  id: string;
  label: string;
  note: string;
  pdfPage?: number;
  textScrollRatio?: number;
  createdAt: number;
}

export interface MaterialProgress {
  materialId: string;
  lastPdfPage?: number;
  lastTextScrollRatio?: number;
  bookmarks: MaterialBookmark[];
  updatedAt: number;
}

export type FlashcardRating = 'again' | 'good' | 'easy';

export interface Flashcard {
  id: string;
  areaId: string;
  materialId?: string;
  materialTitle?: string;
  question: string;
  answer: string;
  intervalDays: number;
  repetitions: number;
  nextReviewAt: number;
  createdAt: number;
  lastReviewedAt?: number;
}

export type AmbientSoundPreset = 'off' | 'rain' | 'brown' | 'breeze';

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
  sketchDataUrl?: string;
  inRoomBreakActive?: boolean;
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
  takeaway?: string;
  notes: string;
  sketchDataUrl?: string;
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
