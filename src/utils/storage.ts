import { INITIAL_APP_STATE } from '../data/seed';
import type { AppState } from '../types/workout';

const STORAGE_KEY = 'ironlog_workout_tracker_v1';

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_APP_STATE));
      return structuredClone(INITIAL_APP_STATE);
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || !parsed.templates || !parsed.exercises || !Array.isArray(parsed.sessions)) {
      return structuredClone(INITIAL_APP_STATE);
    }
    return {
      version: parsed.version ?? 1,
      profile: {
        ...INITIAL_APP_STATE.profile,
        ...(parsed.profile ?? {}),
      },
      exercises: {
        ...INITIAL_APP_STATE.exercises,
        ...parsed.exercises,
      },
      templates: {
        ...INITIAL_APP_STATE.templates,
        ...parsed.templates,
      },
      sessions: parsed.sessions,
    };
  } catch {
    return structuredClone(INITIAL_APP_STATE);
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Gagal menyimpan ke localStorage:', err);
  }
}

export function resetAppState(): AppState {
  const fresh = structuredClone(INITIAL_APP_STATE);
  saveAppState(fresh);
  return fresh;
}

export function exportAppStateJSON(state: AppState): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'IronLog Workout Tracker',
    data: state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `ironlog-backup-${today}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedJSON(rawText: string): AppState {
  const parsed = JSON.parse(rawText);
  const candidate = parsed?.data ? parsed.data : parsed;

  if (
    !candidate ||
    typeof candidate !== 'object' ||
    !candidate.templates ||
    !candidate.exercises ||
    !Array.isArray(candidate.sessions)
  ) {
    throw new Error('Format JSON tidak valid. Pastikan file berasal dari export IronLog.');
  }

  return {
    version: candidate.version ?? 1,
    profile: {
      ...INITIAL_APP_STATE.profile,
      ...(candidate.profile ?? {}),
    },
    exercises: {
      ...INITIAL_APP_STATE.exercises,
      ...candidate.exercises,
    },
    templates: {
      ...INITIAL_APP_STATE.templates,
      ...candidate.templates,
    },
    sessions: candidate.sessions,
  };
}
