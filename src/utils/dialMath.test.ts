import test from 'node:test';
import assert from 'node:assert/strict';
import {
  angleToActivityIndex,
  DEFAULT_ACTIVITIES,
  getActivityAngle,
  pointerToClockAngle,
  shortestRotationAngle,
  stepActivityIndex,
  validateNewActivity,
} from './dialMath';

test('default activities contain the 4 requested ecosystem areas in order', () => {
  assert.deepEqual(
    DEFAULT_ACTIVITIES.map((a) => a.name),
    ['Estudar', 'Leitura', 'Assistir vídeo', 'Meditação']
  );
});

test('getActivityAngle spaces items evenly clockwise starting at top (0 deg)', () => {
  assert.equal(getActivityAngle(0, 4), 0);
  assert.equal(getActivityAngle(1, 4), 90);
  assert.equal(getActivityAngle(2, 4), 180);
  assert.equal(getActivityAngle(3, 4), 270);
  assert.equal(getActivityAngle(1, 5), 72);
});

test('angleToActivityIndex snaps pointer angles cleanly to nearest activity slot', () => {
  assert.equal(angleToActivityIndex(0, 4), 0);
  assert.equal(angleToActivityIndex(350, 4), 0);
  assert.equal(angleToActivityIndex(85, 4), 1);
  assert.equal(angleToActivityIndex(175, 4), 2);
  assert.equal(angleToActivityIndex(265, 4), 3);
});

test('pointerToClockAngle maps cardinal vectors to 0, 90, 180, 270 degrees', () => {
  assert.equal(Math.round(pointerToClockAngle(0, -10)), 0); // top
  assert.equal(Math.round(pointerToClockAngle(10, 0)), 90); // right
  assert.equal(Math.round(pointerToClockAngle(0, 10)), 180); // bottom
  assert.equal(Math.round(pointerToClockAngle(-10, 0)), 270); // left
});

test('stepActivityIndex wraps smoothly in both directions', () => {
  assert.equal(stepActivityIndex(0, -1, 4), 3);
  assert.equal(stepActivityIndex(3, 1, 4), 0);
  assert.equal(stepActivityIndex(1, 1, 5), 2);
});

test('shortestRotationAngle avoids 270-degree backward jumps across 0/360 boundary', () => {
  assert.equal(shortestRotationAngle(270, 0), 360);
  assert.equal(shortestRotationAngle(0, 270), -90);
});

test('validateNewActivity rejects empty, duplicate, and overly long names', () => {
  assert.equal(validateNewActivity('   ', DEFAULT_ACTIVITIES).valid, false);
  assert.equal(validateNewActivity('estudar', DEFAULT_ACTIVITIES).valid, false);
  assert.equal(validateNewActivity('A'.repeat(40), DEFAULT_ACTIVITIES).valid, false);
  const ok = validateNewActivity('Escrever', DEFAULT_ACTIVITIES);
  assert.equal(ok.valid, true);
  if (ok.valid) assert.equal(ok.name, 'Escrever');
});
