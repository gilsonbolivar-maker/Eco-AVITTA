import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createActiveSession,
  endInRoomBreak,
  evaluateOnlineChange,
  evaluateReturn,
  formatClock,
  getCurrentElapsedSeconds,
  getEncouragementMilestone,
  getRemainingSeconds,
  markAuthorizedResourceExit,
  markSessionLeft,
  startEmergencyPause,
  startInRoomBreak,
} from './sessionRules';

const T0 = 1_700_000_000_000;

test('short exit (<= 10s) warns user, keeps session alive, and does not count away time', () => {
  let session = createActiveSession({
    id: 's1',
    activity: 'Ler texto',
    mode: 'online',
    plannedMinutes: 10,
    material: null,
    nowMs: T0,
  });

  // Stay inside for 30s, then leave
  session = markSessionLeft(session, T0 + 30_000);
  assert.equal(session.elapsedSeconds, 30);

  // Return 8 seconds later
  const result = evaluateReturn(session, T0 + 38_000, true);
  assert.equal(result.session.shieldTriggered, false);
  assert.equal(result.newlyInterrupted, false);
  assert.equal(result.session.elapsedSeconds, 30); // away time did NOT advance clock
  assert.ok(result.notice?.message.includes('8 s'));
  assert.ok(result.notice?.message.includes('escudo'));
});

test('long exit (> 10s) triggers shield and interrupts session', () => {
  let session = createActiveSession({
    id: 's2',
    activity: 'Estudar PDF',
    mode: 'online',
    plannedMinutes: 15,
    material: null,
    nowMs: T0,
  });

  session = markSessionLeft(session, T0 + 20_000);
  const result = evaluateReturn(session, T0 + 35_000, true); // 15s away

  assert.equal(result.session.shieldTriggered, true);
  assert.equal(result.newlyInterrupted, true);
  assert.equal(result.session.shieldReason, 'left_too_long');
  assert.equal(result.session.shieldAwaySeconds, 15);
});

test('closing app and reopening after 1 minute enforces shield via lastSeenAt fallback', () => {
  const session = createActiveSession({
    id: 's3',
    activity: 'Assistir aula',
    mode: 'online',
    plannedMinutes: 20,
    material: null,
    nowMs: T0,
  });

  // Simulate app hard-closed without pagehide after 10s of active use
  const persisted = {
    ...session,
    lastSeenAt: T0 + 10_000,
    leftAt: null,
  };

  // Reopen 60 seconds after lastSeenAt
  const result = evaluateReturn(persisted, T0 + 70_000, true, { isAppReopen: true });
  assert.equal(result.session.shieldTriggered, true);
  assert.equal(result.newlyInterrupted, true);
  assert.equal(result.session.shieldAwaySeconds, 60);
});

test('emergency pause allows leaving for 5 minutes and resuming from exact same point', () => {
  let session = createActiveSession({
    id: 's4',
    activity: 'Ler livro',
    mode: 'online',
    plannedMinutes: 25,
    material: null,
    nowMs: T0,
  });

  // Work 120 seconds, then press emergency
  session = startEmergencyPause(session, T0 + 120_000);
  assert.equal(session.emergencyUsed, true);
  assert.equal(session.emergencyActive, true);
  assert.equal(session.elapsedSeconds, 120);

  // Leave app and return 5 minutes (300s) later
  session = markSessionLeft(session, T0 + 125_000);
  const result = evaluateReturn(session, T0 + 425_000, true);

  assert.equal(result.session.shieldTriggered, false);
  assert.equal(result.session.emergencyActive, false); // automatically resumed
  assert.equal(result.session.elapsedSeconds, 120); // exact same point
  assert.equal(getRemainingSeconds(result.session, T0 + 425_000), 25 * 60 - 120);
});

test('emergency pause exceeding 10 minutes triggers shield', () => {
  let session = createActiveSession({
    id: 's5',
    activity: 'Trabalho',
    mode: 'online',
    plannedMinutes: 30,
    material: null,
    nowMs: T0,
  });

  session = startEmergencyPause(session, T0 + 60_000);
  session = markSessionLeft(session, T0 + 62_000);

  // Return 11 minutes (660s) later
  const result = evaluateReturn(session, T0 + 722_000, true);
  assert.equal(result.session.shieldTriggered, true);
  assert.equal(result.session.shieldReason, 'emergency_expired');
});

test('authorized resource exit does NOT trigger shield, keeps clock running, and shows honest notice', () => {
  let session = createActiveSession({
    id: 's6',
    activity: 'Portal da faculdade',
    mode: 'online',
    plannedMinutes: 10,
    material: null,
    nowMs: T0,
  });

  // 20s inside, tap "Abrir fora, como recurso autorizado", then leave
  session = markAuthorizedResourceExit(session, T0 + 20_000);
  session = markSessionLeft(session, T0 + 21_000);

  // Return 45 seconds later
  const result = evaluateReturn(session, T0 + 66_000, true);
  assert.equal(result.session.shieldTriggered, false);
  assert.equal(result.session.authorizedResourcePending, false);
  // Clock kept running during authorized resource exit (66s total)
  assert.equal(Math.round(getCurrentElapsedSeconds(result.session, T0 + 66_000)), 66);
  assert.ok(result.notice?.message.includes('material autorizado'));
  assert.ok(result.notice?.message.includes('não confere'));
});

test('offline mode (Modo Avião) interrupts if internet comes back during session', () => {
  const session = createActiveSession({
    id: 's7',
    activity: 'Leitura offline',
    mode: 'offline',
    plannedMinutes: 15,
    material: null,
    nowMs: T0,
  });

  const stillOffline = evaluateOnlineChange(session, T0 + 10_000, false);
  assert.equal(stillOffline.session.shieldTriggered, false);

  const internetBack = evaluateOnlineChange(session, T0 + 15_000, true);
  assert.equal(internetBack.session.shieldTriggered, true);
  assert.equal(internetBack.session.shieldReason, 'internet_returned');
});

test('encouragement milestones trigger warmly at 25%, 50%, 75%, and 100%', () => {
  assert.equal(getEncouragementMilestone(10), null);
  assert.equal(getEncouragementMilestone(25)?.milestone, 25);
  assert.equal(getEncouragementMilestone(50)?.milestone, 50);
  assert.equal(getEncouragementMilestone(75)?.milestone, 75);
  assert.equal(getEncouragementMilestone(100)?.milestone, 100);
  assert.equal(formatClock(65), '01:05');
  assert.equal(formatClock(3661), '01:01:01');
});

test('in-room guided break pauses focus clock without consuming emergency and still enforces shield on exit', () => {
  let session = createActiveSession({
    id: 's8',
    activity: 'Estudo profundo',
    mode: 'online',
    plannedMinutes: 25,
    material: null,
    nowMs: T0,
  });

  // Focus 60s then enter guided in-room break
  session = startInRoomBreak(session, T0 + 60_000);
  assert.equal(session.inRoomBreakActive, true);
  assert.equal(session.emergencyUsed, false);
  assert.equal(getCurrentElapsedSeconds(session, T0 + 180_000), 60);

  // Resume focus from exact same point
  const resumed = endInRoomBreak(session, T0 + 180_000);
  assert.equal(resumed.inRoomBreakActive, false);
  assert.equal(getCurrentElapsedSeconds(resumed, T0 + 190_000), 70);

  // Leaving app > 10s during an in-room break still triggers the Shield
  const leftDuringBreak = markSessionLeft(session, T0 + 90_000);
  const returnedLate = evaluateReturn(leftDuringBreak, T0 + 110_000, true);
  assert.equal(returnedLate.session.shieldTriggered, true);
  assert.equal(returnedLate.session.shieldReason, 'left_too_long');
});

