import {
  AlertTriangle,
  ArrowLeftRight,
  Calendar,
  Check,
  CheckCircle2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type {
  AppState,
  DayKey,
  ElbowRiskType,
  ExerciseLog,
  SetEntry,
  TemplateSlot,
  WorkoutSession,
} from '../types/workout';
import {
  calcExerciseVolume,
  formatDateIndo,
  formatNumber,
  getLatestExerciseLog,
  getTodayISO,
} from '../utils/calculations';
import { SwapExerciseModal } from './SwapExerciseModal';

interface WorkoutViewProps {
  state: AppState;
  rightElbowPain: boolean;
  onSwapSlotExercise: (dayKey: DayKey, slotId: string, newExerciseId: string) => void;
  onAddAlternativeExercise: (
    dayKey: DayKey,
    slotId: string,
    name: string,
    elbowRisk: ElbowRiskType
  ) => string;
  onSaveSession: (session: WorkoutSession) => void;
  onGoToHistory: () => void;
}

const DAY_ORDER: DayKey[] = ['senin', 'rabu', 'kamis'];

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function buildPrefilledSets(
  state: AppState,
  exerciseId: string
): { sets: SetEntry[]; lastDateISO: string | null; lastSummary: string | null } {
  const latest = getLatestExerciseLog(state.sessions, exerciseId);
  if (latest && latest.log.sets.length > 0) {
    const sets: SetEntry[] = latest.log.sets.map((s, idx) => ({
      id: makeId(`set-${idx}`),
      weight: s.weight,
      reps: s.reps,
      isUnilateral: s.isUnilateral,
      completed: true,
    }));
    const lastSummary = latest.log.sets
      .map((s) => `${formatNumber(s.weight)}×${s.reps}${s.isUnilateral ? ' UNI' : ''}`)
      .join(', ');
    return { sets, lastDateISO: latest.session.dateISO, lastSummary };
  }

  const def = state.exercises[exerciseId];
  const defaultUni = def?.defaultUnilateral ?? false;
  return {
    sets: [
      { id: makeId('set-0'), weight: 10, reps: 12, isUnilateral: defaultUni, completed: true },
      { id: makeId('set-1'), weight: 10, reps: 12, isUnilateral: defaultUni, completed: true },
      { id: makeId('set-2'), weight: 10, reps: 12, isUnilateral: defaultUni, completed: true },
    ],
    lastDateISO: null,
    lastSummary: null,
  };
}

export function WorkoutView({
  state,
  rightElbowPain,
  onSwapSlotExercise,
  onAddAlternativeExercise,
  onSaveSession,
  onGoToHistory,
}: WorkoutViewProps) {
  // Default to 'rabu' if today is Wednesday, else Senin/Rabu/Kamis smartly, or 'rabu' so seeded data is immediately visible
  const [selectedDay, setSelectedDay] = useState<DayKey>('rabu');
  const [sessionDate, setSessionDate] = useState<string>(getTodayISO());
  const [logsBySlot, setLogsBySlot] = useState<Record<string, ExerciseLog>>({});
  const [lastInfoBySlot, setLastInfoBySlot] = useState<
    Record<string, { lastDateISO: string | null; lastSummary: string | null }>
  >({});
  const [swapSlot, setSwapSlot] = useState<TemplateSlot | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  const template = state.templates[selectedDay];

  // Prefill from last session whenever selectedDay or template slots change
  useEffect(() => {
    const nextLogs: Record<string, ExerciseLog> = {};
    const nextInfo: Record<string, { lastDateISO: string | null; lastSummary: string | null }> = {};

    for (const slot of template.slots) {
      const exDef = state.exercises[slot.activeExerciseId];
      const { sets, lastDateISO, lastSummary } = buildPrefilledSets(state, slot.activeExerciseId);
      nextLogs[slot.id] = {
        slotId: slot.id,
        exerciseId: slot.activeExerciseId,
        exerciseName: exDef?.name ?? slot.activeExerciseId,
        sets,
      };
      nextInfo[slot.id] = { lastDateISO, lastSummary };
    }

    setLogsBySlot(nextLogs);
    setLastInfoBySlot(nextInfo);
  }, [selectedDay, template, state.exercises, state.sessions]);

  const updateSet = (slotId: string, setId: string, patch: Partial<SetEntry>) => {
    setLogsBySlot((prev) => {
      const log = prev[slotId];
      if (!log) return prev;
      return {
        ...prev,
        [slotId]: {
          ...log,
          sets: log.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
        },
      };
    });
  };

  const addSet = (slotId: string) => {
    setLogsBySlot((prev) => {
      const log = prev[slotId];
      if (!log) return prev;
      const lastSet = log.sets[log.sets.length - 1];
      const newSet: SetEntry = {
        id: makeId('set'),
        weight: lastSet ? lastSet.weight : 10,
        reps: lastSet ? lastSet.reps : 12,
        isUnilateral: lastSet ? lastSet.isUnilateral : false,
        completed: true,
      };
      return {
        ...prev,
        [slotId]: {
          ...log,
          sets: [...log.sets, newSet],
        },
      };
    });
  };

  const removeSet = (slotId: string, setId: string) => {
    setLogsBySlot((prev) => {
      const log = prev[slotId];
      if (!log || log.sets.length <= 1) return prev;
      return {
        ...prev,
        [slotId]: {
          ...log,
          sets: log.sets.filter((s) => s.id !== setId),
        },
      };
    });
  };

  const handleResetPrefill = () => {
    const nextLogs: Record<string, ExerciseLog> = {};
    for (const slot of template.slots) {
      const exDef = state.exercises[slot.activeExerciseId];
      const { sets } = buildPrefilledSets(state, slot.activeExerciseId);
      nextLogs[slot.id] = {
        slotId: slot.id,
        exerciseId: slot.activeExerciseId,
        exerciseName: exDef?.name ?? slot.activeExerciseId,
        sets,
      };
    }
    setLogsBySlot(nextLogs);
  };

  const totals = useMemo(() => {
    let totalSets = 0;
    let totalVolume = 0;
    for (const slot of template.slots) {
      const log = logsBySlot[slot.id];
      if (!log) continue;
      const completedSets = log.sets.filter((s) => s.completed && s.reps > 0);
      totalSets += completedSets.length;
      totalVolume += calcExerciseVolume(log.sets, true);
    }
    return { totalSets, totalVolume };
  }, [template.slots, logsBySlot]);

  const handleSave = () => {
    const exercises: ExerciseLog[] = template.slots
      .map((slot) => logsBySlot[slot.id])
      .filter((log): log is ExerciseLog => Boolean(log))
      .map((log) => ({
        ...log,
        sets: log.sets.filter((s) => s.completed && s.reps > 0),
      }))
      .filter((log) => log.sets.length > 0);

    if (exercises.length === 0) return;

    const nowISO = new Date().toISOString();
    const newSession: WorkoutSession = {
      id: makeId(`session-${selectedDay}`),
      dayKey: selectedDay,
      dayLabel: template.dayLabel,
      workoutTitle: template.title,
      dateISO: sessionDate,
      startedAt: nowISO,
      completedAt: nowISO,
      rightElbowPain,
      exercises,
    };

    onSaveSession(newSession);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3500);
  };

  return (
    <div className="mx-auto max-w-lg px-4 pt-3 pb-36">
      {/* Day Template Selector */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#131922] p-1.5 border border-slate-800/80">
        {DAY_ORDER.map((dayKey) => {
          const tpl = state.templates[dayKey];
          const active = selectedDay === dayKey;
          return (
            <button
              key={dayKey}
              type="button"
              onClick={() => setSelectedDay(dayKey)}
              className={`rounded-xl px-2 py-2.5 text-center transition-all active:scale-97 ${
                active
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/60'
              }`}
            >
              <div className="text-sm font-bold leading-tight">{tpl.dayLabel}</div>
              <div
                className={`mt-0.5 truncate text-[10px] font-medium ${
                  active ? 'text-slate-900/80' : 'text-slate-400'
                }`}
              >
                {tpl.title}
              </div>
            </button>
          );
        })}
      </div>

      {/* Session Meta Bar */}
      <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[#131922] px-3.5 py-2.5 border border-slate-800/80">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-emerald-400">
            {template.dayLabel} • {template.title}
          </div>
          <div className="truncate text-[11px] text-slate-400">{template.subtitle}</div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <label className="flex items-center gap-1.5 rounded-lg bg-slate-800/90 px-2.5 py-1.5 text-xs text-slate-200 border border-slate-700/70">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <input
              type="date"
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              className="bg-transparent text-xs font-medium text-slate-100 focus:outline-none w-[105px]"
            />
          </label>
          <button
            type="button"
            onClick={handleResetPrefill}
            title="Muat ulang prefill sesi terakhir"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800/90 text-slate-300 border border-slate-700/70 active:scale-95"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Saved Toast */}
      {savedToast && (
        <div className="mt-3 flex items-center justify-between rounded-xl bg-emerald-500/15 px-4 py-3 text-xs font-medium text-emerald-300 ring-1 ring-emerald-500/40">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>Sesi {template.dayLabel} tersimpan!</span>
          </div>
          <button
            type="button"
            onClick={onGoToHistory}
            className="font-bold text-emerald-400 underline underline-offset-2"
          >
            Lihat Riwayat
          </button>
        </div>
      )}

      {/* Exercise Cards */}
      <div className="mt-3 space-y-3.5">
        {template.slots.map((slot, slotIdx) => {
          const log = logsBySlot[slot.id];
          const exDef = state.exercises[slot.activeExerciseId];
          const lastInfo = lastInfoBySlot[slot.id];
          if (!log || !exDef) return null;

          const exVolume = calcExerciseVolume(log.sets, true);
          const showElbowWarning = rightElbowPain && exDef.elbowRisk !== 'none';

          return (
            <section
              key={slot.id}
              className="rounded-2xl border border-slate-800/90 bg-[#131922] p-3.5 shadow-sm"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      #{slotIdx + 1} {slot.label}
                    </span>
                    <span className="font-mono-num text-[11px] font-semibold text-emerald-400">
                      Vol {formatNumber(exVolume)} kg
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-bold text-slate-100 leading-snug">
                    {exDef.name}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setSwapSlot(slot)}
                  className="flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-800/90 px-3 py-2 text-xs font-semibold text-slate-200 ring-1 ring-slate-700/80 transition-colors hover:bg-slate-700 active:scale-95"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Swap Latihan</span>
                </button>
              </div>

              {/* Prefill / Last Session Hint */}
              {lastInfo?.lastSummary ? (
                <p className="mt-1.5 text-[11px] text-slate-400 leading-relaxed">
                  <span className="text-slate-500">Terakhir ({formatDateIndo(lastInfo.lastDateISO ?? '')}):</span>{' '}
                  <span className="font-mono-num text-slate-300">{lastInfo.lastSummary}</span>
                </p>
              ) : (
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Belum ada histori — set awal diisi otomatis.
                </p>
              )}

              {/* Gentle Elbow Warning */}
              {showElbowWarning && (
                <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-amber-500/10 px-3 py-2.5 text-xs text-amber-200 ring-1 ring-amber-500/30">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <div className="min-w-0 flex-1 leading-relaxed">
                    <span className="font-semibold text-amber-300">Peringatan Nyeri Siku Kanan: </span>
                    {exDef.elbowNote ??
                      'Gerakan overhead/push-up memberi beban di siku. Kontrol tempo atau swap jika terasa nyeri.'}
                  </div>
                </div>
              )}

              {/* Set Rows (One-Handed Mobile Layout) */}
              <div className="mt-3 space-y-2">
                {log.sets.map((set, setIdx) => (
                  <div
                    key={set.id}
                    className={`flex items-center gap-1.5 rounded-xl px-2 py-2 transition-colors ${
                      set.completed
                        ? 'bg-slate-900/90 ring-1 ring-slate-800'
                        : 'bg-slate-900/40 opacity-60 ring-1 ring-slate-800/50'
                    }`}
                  >
                    {/* Set Number & Complete Check */}
                    <button
                      type="button"
                      onClick={() => updateSet(slot.id, set.id, { completed: !set.completed })}
                      title="Tandai set selesai"
                      className={`flex h-10 w-9 shrink-0 flex-col items-center justify-center rounded-lg text-[11px] font-bold transition-colors active:scale-95 ${
                        set.completed
                          ? 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/40'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      <span>S{setIdx + 1}</span>
                      {set.completed && <Check className="h-3 w-3 stroke-[3]" />}
                    </button>

                    {/* Weight Input (kg) */}
                    <div className="flex h-10 w-[76px] shrink-0 items-center rounded-lg bg-slate-800/90 px-2 ring-1 ring-slate-700/70 focus-within:ring-emerald-500">
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        min="0"
                        value={set.weight}
                        onChange={(e) =>
                          updateSet(slot.id, set.id, {
                            weight: Math.max(0, parseFloat(e.target.value) || 0),
                          })
                        }
                        aria-label={`Beban set ${setIdx + 1}`}
                        className="font-mono-num w-full bg-transparent text-center text-sm font-bold text-slate-100 focus:outline-none"
                      />
                      <span className="text-[10px] font-semibold text-slate-400 ml-0.5">kg</span>
                    </div>

                    {/* Reps Stepper (- / reps / +) */}
                    <div className="flex h-10 flex-1 items-center justify-between rounded-lg bg-slate-800/90 px-1 ring-1 ring-slate-700/70">
                      <button
                        type="button"
                        onClick={() =>
                          updateSet(slot.id, set.id, { reps: Math.max(0, set.reps - 1) })
                        }
                        aria-label="Kurangi reps"
                        className="flex h-8 w-9 items-center justify-center rounded-md bg-slate-700/80 text-base font-bold text-slate-200 active:scale-90 active:bg-slate-600"
                      >
                        −
                      </button>
                      <div className="flex items-baseline gap-0.5 px-1">
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          value={set.reps}
                          onChange={(e) =>
                            updateSet(slot.id, set.id, {
                              reps: Math.max(0, parseInt(e.target.value, 10) || 0),
                            })
                          }
                          aria-label={`Reps set ${setIdx + 1}`}
                          className="font-mono-num w-8 bg-transparent text-center text-sm font-bold text-slate-100 focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => updateSet(slot.id, set.id, { reps: set.reps + 1 })}
                        aria-label="Tambah reps"
                        className="flex h-8 w-9 items-center justify-center rounded-md bg-slate-700/80 text-base font-bold text-slate-200 active:scale-90 active:bg-slate-600"
                      >
                        +
                      </button>
                    </div>

                    {/* UNI Chip */}
                    <button
                      type="button"
                      onClick={() =>
                        updateSet(slot.id, set.id, { isUnilateral: !set.isUnilateral })
                      }
                      aria-pressed={set.isUnilateral}
                      title="Unilateral (volume dikali 2)"
                      className={`flex h-10 shrink-0 items-center justify-center rounded-lg px-2.5 text-[11px] font-bold tracking-wide transition-all active:scale-95 ${
                        set.isUnilateral
                          ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/50'
                          : 'bg-slate-800/70 text-slate-500 ring-1 ring-slate-700/60'
                      }`}
                    >
                      UNI
                    </button>

                    {/* Delete Set */}
                    {log.sets.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeSet(slot.id, set.id)}
                        aria-label="Hapus set"
                        className="flex h-10 w-7 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:text-rose-400 active:scale-90"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Add Set Button */}
              <button
                type="button"
                onClick={() => addSet(slot.id)}
                className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-700/80 py-2.5 text-xs font-semibold text-slate-300 transition-colors hover:border-emerald-500/50 hover:text-emerald-400 active:scale-[0.99]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Set</span>
              </button>
            </section>
          );
        })}
      </div>

      {/* Sticky Bottom Save Bar */}
      <div className="fixed bottom-[68px] left-0 right-0 z-20 px-4 pointer-events-none">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3 rounded-2xl border border-slate-700/80 bg-[#131922]/95 px-4 py-2.5 shadow-xl backdrop-blur-md pointer-events-auto">
          <div>
            <div className="text-[11px] font-medium text-slate-400">Ringkasan Sesi</div>
            <div className="font-mono-num text-sm font-bold text-slate-100">
              {totals.totalSets} Set •{' '}
              <span className="text-emerald-400">{formatNumber(totals.totalVolume)} kg</span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={totals.totalSets === 0}
            className="flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 shadow-md transition-all hover:bg-emerald-400 disabled:opacity-40 active:scale-95"
          >
            <Save className="h-4 w-4" />
            <span>Simpan Sesi</span>
          </button>
        </div>
      </div>

      {/* Swap Exercise Bottom Sheet */}
      {swapSlot && (
        <SwapExerciseModal
          slot={swapSlot}
          exercises={state.exercises}
          rightElbowPain={rightElbowPain}
          onSelectExercise={(exerciseId) => {
            onSwapSlotExercise(selectedDay, swapSlot.id, exerciseId);
            setSwapSlot(null);
          }}
          onAddAlternative={(name, elbowRisk) => {
            const newId = onAddAlternativeExercise(selectedDay, swapSlot.id, name, elbowRisk);
            onSwapSlotExercise(selectedDay, swapSlot.id, newId);
            setSwapSlot(null);
          }}
          onClose={() => setSwapSlot(null)}
        />
      )}
    </div>
  );
}
