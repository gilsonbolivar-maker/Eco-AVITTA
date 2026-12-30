import type {
  ActiveSession,
  ActivityArea,
  Flashcard,
  HistoryEntry,
  Material,
  MaterialProgress,
} from '../types';
import { DEFAULT_ACTIVITIES } from './dialMath';

const MATERIALS_KEY = 'avitta_materials_v1';
const ACTIVE_SESSION_KEY = 'avitta_active_session_v1';
const HISTORY_KEY = 'avitta_history_v1';
const ACTIVITIES_KEY = 'avitta_activities_v1';
const FLASHCARDS_KEY = 'avitta_flashcards_v1';
const MATERIAL_PROGRESS_KEY = 'avitta_material_progress_v1';

export function loadActivities(): ActivityArea[] {
  try {
    const raw = window.localStorage.getItem(ACTIVITIES_KEY);
    if (!raw) return DEFAULT_ACTIVITIES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as ActivityArea[];
    }
    return DEFAULT_ACTIVITIES;
  } catch {
    return DEFAULT_ACTIVITIES;
  }
}

export function saveActivities(activities: ActivityArea[]): void {
  try {
    window.localStorage.setItem(ACTIVITIES_KEY, JSON.stringify(activities));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadMaterials(): Material[] {
  try {
    const raw = window.localStorage.getItem(MATERIALS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMaterials(materials: Material[]): void {
  try {
    window.localStorage.setItem(MATERIALS_KEY, JSON.stringify(materials));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadActiveSession(): ActiveSession | null {
  try {
    const raw = window.localStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.id) return null;
    return parsed as ActiveSession;
  } catch {
    return null;
  }
}

export function saveActiveSession(session: ActiveSession | null): void {
  try {
    if (!session) {
      window.localStorage.removeItem(ACTIVE_SESSION_KEY);
    } else {
      window.localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors silently
  }
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(entries: HistoryEntry[]): void {
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage errors silently
  }
}

export function loadFlashcards(): Flashcard[] {
  try {
    const raw = window.localStorage.getItem(FLASHCARDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Flashcard[]) : [];
  } catch {
    return [];
  }
}

export function saveFlashcards(cards: Flashcard[]): void {
  try {
    window.localStorage.setItem(FLASHCARDS_KEY, JSON.stringify(cards));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadMaterialProgress(): Record<string, MaterialProgress> {
  try {
    const raw = window.localStorage.getItem(MATERIAL_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, MaterialProgress>;
    }
    return {};
  } catch {
    return {};
  }
}

export function saveMaterialProgress(progress: Record<string, MaterialProgress>): void {
  try {
    window.localStorage.setItem(MATERIAL_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
