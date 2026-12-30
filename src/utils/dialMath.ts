import type { ActivityArea } from '../types';

export const DEFAULT_ACTIVITIES: ActivityArea[] = [
  {
    id: 'area-estudar',
    name: 'Estudar',
    subtitle: 'Apostilas, aulas e resumos na sua estante de estudo.',
    defaultMaterialType: 'pdf',
    isCustom: false,
    createdAt: 1,
  },
  {
    id: 'area-leitura',
    name: 'Leitura',
    subtitle: 'Livros em PDF, artigos e textos colados para ler com calma.',
    defaultMaterialType: 'text',
    isCustom: false,
    createdAt: 2,
  },
  {
    id: 'area-video',
    name: 'Assistir vídeo',
    subtitle: 'Aulas e vídeos online dentro da sala, com opção de tela cheia.',
    defaultMaterialType: 'video',
    isCustom: false,
    createdAt: 3,
  },
  {
    id: 'area-meditacao',
    name: 'Meditação',
    subtitle: 'Silêncio, respiração guiada ou só relógio e presença.',
    defaultMaterialType: 'none',
    isCustom: false,
    createdAt: 4,
  },
];

/**
 * Returns the angle in degrees (0° = 12 o'clock / top, increasing clockwise)
 * for an activity slot around the rotary selector dial.
 */
export function getActivityAngle(index: number, total: number): number {
  if (total <= 0) return 0;
  const safeIndex = ((index % total) + total) % total;
  return (safeIndex * 360) / total;
}

/**
 * Converts a pointer angle in degrees (0° = top, clockwise 0..360)
 * into the closest activity index around the dial.
 */
export function angleToActivityIndex(angleDeg: number, total: number): number {
  if (total <= 1) return 0;
  const normalized = ((angleDeg % 360) + 360) % 360;
  const step = 360 / total;
  const snapped = Math.round(normalized / step) % total;
  return snapped;
}

/**
 * Computes clockwise angle in degrees from 12 o'clock given dx, dy from dial center.
 */
export function pointerToClockAngle(dx: number, dy: number): number {
  const rad = Math.atan2(dy, dx);
  const degFrom3OClock = (rad * 180) / Math.PI;
  const degFrom12OClock = (degFrom3OClock + 90 + 360) % 360;
  return degFrom12OClock;
}

/**
 * Steps the selected activity index forward or backward with circular wrap-around.
 */
export function stepActivityIndex(currentIndex: number, delta: number, total: number): number {
  if (total <= 0) return 0;
  return (((currentIndex + delta) % total) + total) % total;
}

/**
 * Computes shortest signed angular rotation to move smoothly from previousAngle to targetAngle.
 */
export function shortestRotationAngle(currentContinuousDeg: number, targetModDeg: number): number {
  const currentMod = ((currentContinuousDeg % 360) + 360) % 360;
  let diff = targetModDeg - currentMod;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return currentContinuousDeg + diff;
}

export function validateNewActivity(
  rawName: string,
  existing: ActivityArea[]
): { valid: true; name: string } | { valid: false; error: string } {
  const name = rawName.trim();
  if (!name) {
    return { valid: false, error: 'Escreva o nome da nova atividade.' };
  }
  if (name.length < 2) {
    return { valid: false, error: 'Use pelo menos 2 letras para o nome da atividade.' };
  }
  if (name.length > 32) {
    return { valid: false, error: 'Use um nome mais curto (até 32 letras) para caber bem no seletor.' };
  }
  const exists = existing.some(
    (item) => item.name.trim().toLowerCase() === name.toLowerCase()
  );
  if (exists) {
    return { valid: false, error: 'Já existe uma atividade com esse nome no seletor.' };
  }
  return { valid: true, name };
}
