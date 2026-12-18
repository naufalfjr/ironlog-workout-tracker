import type { ExerciseLog, SetEntry, WorkoutSession } from '../types/workout';

export function calcSetVolume(set: Pick<SetEntry, 'weight' | 'reps' | 'isUnilateral'>): number {
  return set.weight * set.reps * (set.isUnilateral ? 2 : 1);
}

export function calcExerciseVolume(sets: SetEntry[], onlyCompleted = true): number {
  return sets.reduce((sum, s) => {
    if (onlyCompleted && !s.completed) return sum;
    return sum + calcSetVolume(s);
  }, 0);
}

export function calcExerciseMaxWeight(sets: SetEntry[], onlyCompleted = true): number {
  const filtered = onlyCompleted ? sets.filter((s) => s.completed) : sets;
  if (filtered.length === 0) return 0;
  return Math.max(...filtered.map((s) => s.weight));
}

export function calcSessionStats(session: WorkoutSession) {
  let totalSets = 0;
  let totalVolume = 0;
  let totalReps = 0;

  for (const ex of session.exercises) {
    const validSets = ex.sets.filter((s) => s.completed && s.reps > 0);
    totalSets += validSets.length;
    for (const s of validSets) {
      totalVolume += calcSetVolume(s);
      totalReps += s.reps * (s.isUnilateral ? 2 : 1);
    }
  }

  return { totalSets, totalVolume, totalReps };
}

export function sortSessionsDesc(sessions: WorkoutSession[]): WorkoutSession[] {
  return [...sessions].sort((a, b) => {
    const dateCmp = b.dateISO.localeCompare(a.dateISO);
    if (dateCmp !== 0) return dateCmp;
    return b.completedAt.localeCompare(a.completedAt);
  });
}

export function getLatestExerciseLog(
  sessions: WorkoutSession[],
  exerciseId: string,
  beforeSession?: WorkoutSession
): { log: ExerciseLog; session: WorkoutSession } | null {
  const sorted = sortSessionsDesc(sessions);
  for (const session of sorted) {
    if (beforeSession) {
      if (session.id === beforeSession.id) continue;
      const isOlder =
        session.dateISO < beforeSession.dateISO ||
        (session.dateISO === beforeSession.dateISO && session.completedAt < beforeSession.completedAt);
      if (!isOlder) continue;
    }
    const found = session.exercises.find((e) => e.exerciseId === exerciseId && e.sets.length > 0);
    if (found) {
      return { log: found, session };
    }
  }
  return null;
}

export interface ExerciseProgressComparison {
  status: 'up' | 'same' | 'down' | 'new';
  currMaxWeight: number;
  prevMaxWeight: number | null;
  weightDelta: number;
  currVolume: number;
  prevVolume: number | null;
  volumeDelta: number;
}

export function compareExerciseWithPrevious(
  sessions: WorkoutSession[],
  currentSession: WorkoutSession,
  currentLog: ExerciseLog
): ExerciseProgressComparison {
  const currMaxWeight = calcExerciseMaxWeight(currentLog.sets, true);
  const currVolume = calcExerciseVolume(currentLog.sets, true);
  const prev = getLatestExerciseLog(sessions, currentLog.exerciseId, currentSession);

  if (!prev) {
    return {
      status: 'new',
      currMaxWeight,
      prevMaxWeight: null,
      weightDelta: 0,
      currVolume,
      prevVolume: null,
      volumeDelta: 0,
    };
  }

  const prevMaxWeight = calcExerciseMaxWeight(prev.log.sets, true);
  const prevVolume = calcExerciseVolume(prev.log.sets, true);
  const weightDelta = Number((currMaxWeight - prevMaxWeight).toFixed(2));
  const volumeDelta = Number((currVolume - prevVolume).toFixed(2));

  let status: 'up' | 'same' | 'down' = 'same';
  if (weightDelta > 0) status = 'up';
  else if (weightDelta < 0) status = 'down';
  else if (volumeDelta > 0) status = 'up';
  else if (volumeDelta < 0) status = 'down';

  return {
    status,
    currMaxWeight,
    prevMaxWeight,
    weightDelta,
    currVolume,
    prevVolume,
    volumeDelta,
  };
}

export function formatNumber(n: number): string {
  if (Number.isInteger(n)) return n.toLocaleString('id-ID');
  return Number(n.toFixed(1)).toLocaleString('id-ID');
}

export function formatDateIndo(dateISO: string): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  if (!y || !m || !d) return dateISO;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
