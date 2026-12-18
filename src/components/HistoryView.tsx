import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Calendar,
  Minus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AppState, DayKey } from '../types/workout';
import {
  calcExerciseVolume,
  calcSessionStats,
  compareExerciseWithPrevious,
  formatDateIndo,
  formatNumber,
  sortSessionsDesc,
} from '../utils/calculations';

interface HistoryViewProps {
  state: AppState;
  onDeleteSession: (sessionId: string) => void;
}

type FilterDay = 'all' | DayKey;
type HistoryTab = 'sessions' | 'progress';

export function HistoryView({ state, onDeleteSession }: HistoryViewProps) {
  const [filterDay, setFilterDay] = useState<FilterDay>('all');
  const [tab, setTab] = useState<HistoryTab>('sessions');
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('chest-fly-machine');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sortedSessions = useMemo(() => sortSessionsDesc(state.sessions), [state.sessions]);

  const filteredSessions = useMemo(() => {
    if (filterDay === 'all') return sortedSessions;
    return sortedSessions.filter((s) => s.dayKey === filterDay);
  }, [sortedSessions, filterDay]);

  const loggedExercises = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of sortedSessions) {
      for (const ex of s.exercises) {
        if (!map.has(ex.exerciseId)) {
          map.set(ex.exerciseId, ex.exerciseName);
        }
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [sortedSessions]);

  const activeProgressExerciseId = useMemo(() => {
    if (loggedExercises.some((e) => e.id === selectedExerciseId)) return selectedExerciseId;
    return loggedExercises[0]?.id ?? '';
  }, [loggedExercises, selectedExerciseId]);

  const exerciseTimeline = useMemo(() => {
    if (!activeProgressExerciseId) return [];
    const items: Array<{
      sessionId: string;
      dateISO: string;
      dayLabel: string;
      setsCount: number;
      maxWeight: number;
      volume: number;
      weightDelta: number;
      volumeDelta: number;
      status: 'up' | 'same' | 'down' | 'new';
      setsSummary: string;
    }> = [];

    for (const session of sortedSessions) {
      const log = session.exercises.find((e) => e.exerciseId === activeProgressExerciseId);
      if (!log) continue;
      const cmp = compareExerciseWithPrevious(state.sessions, session, log);
      const validSets = log.sets.filter((s) => s.completed && s.reps > 0);
      items.push({
        sessionId: session.id,
        dateISO: session.dateISO,
        dayLabel: session.dayLabel,
        setsCount: validSets.length,
        maxWeight: cmp.currMaxWeight,
        volume: cmp.currVolume,
        weightDelta: cmp.weightDelta,
        volumeDelta: cmp.volumeDelta,
        status: cmp.status,
        setsSummary: validSets
          .map((s) => `${formatNumber(s.weight)}×${s.reps}${s.isUnilateral ? ' UNI' : ''}`)
          .join(' • '),
      });
    }
    return items;
  }, [sortedSessions, state.sessions, activeProgressExerciseId]);

  return (
    <div className="mx-auto max-w-lg px-4 pt-3 pb-28">
      {/* Sub-navigation: Riwayat Sesi vs Progres Gerakan */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#131922] p-1.5 border border-slate-800/80">
        <button
          type="button"
          onClick={() => setTab('sessions')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-all ${
            tab === 'sessions'
              ? 'bg-emerald-500 text-slate-950'
              : 'text-slate-300 hover:bg-slate-800/60'
          }`}
        >
          <Calendar className="h-3.5 w-3.5" />
          <span>Riwayat Sesi ({state.sessions.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('progress')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-all ${
            tab === 'progress'
              ? 'bg-emerald-500 text-slate-950'
              : 'text-slate-300 hover:bg-slate-800/60'
          }`}
        >
          <BarChart3 className="h-3.5 w-3.5" />
          <span>Progres Gerakan</span>
        </button>
      </div>

      {/* Info note on Unilateral 2x calculation */}
      <div className="mt-3 rounded-xl bg-sky-500/10 px-3.5 py-2 text-[11px] text-sky-200 ring-1 ring-sky-500/25">
        Volume dihitung <span className="font-semibold">kg × reps</span>. Set dengan chip{' '}
        <span className="font-bold text-sky-300">UNI</span> otomatis dikali{' '}
        <span className="font-bold text-sky-300">2</span>.
      </div>

      {tab === 'sessions' ? (
        <>
          {/* Day Filter Chips */}
          <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
            {(['all', 'senin', 'rabu', 'kamis'] as FilterDay[]).map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setFilterDay(day)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  filterDay === day
                    ? 'bg-slate-100 text-slate-950'
                    : 'bg-[#131922] text-slate-400 border border-slate-800'
                }`}
              >
                {day === 'all'
                  ? 'Semua'
                  : day === 'senin'
                    ? 'Senin'
                    : day === 'rabu'
                      ? 'Rabu'
                      : 'Kamis'}
              </button>
            ))}
          </div>

          {/* Sessions List */}
          {filteredSessions.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-slate-800 p-8 text-center">
              <p className="text-sm font-medium text-slate-300">Belum ada riwayat latihan.</p>
              <p className="mt-1 text-xs text-slate-500">
                Catat latihan di tab Latihan untuk melihat progres volume dan beban.
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-4">
              {filteredSessions.map((session) => {
                const stats = calcSessionStats(session);
                return (
                  <article
                    key={session.id}
                    className="rounded-2xl border border-slate-800/90 bg-[#131922] p-4 shadow-sm"
                  >
                    {/* Session Header */}
                    <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-400">
                            {session.dayLabel}
                          </span>
                          <span className="text-xs font-medium text-slate-400">
                            {formatDateIndo(session.dateISO)}
                          </span>
                          {session.rightElbowPain && (
                            <span
                              title="Flag nyeri siku kanan aktif saat sesi ini"
                              className="inline-flex items-center gap-0.5 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300"
                            >
                              <AlertTriangle className="h-3 w-3" />
                              Siku
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1 text-base font-bold text-slate-100">
                          {session.workoutTitle}
                        </h3>
                      </div>

                      {confirmDeleteId === session.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteSession(session.id);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded-lg bg-rose-500 px-2.5 py-1 text-[11px] font-bold text-white"
                          >
                            Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-300"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(session.id)}
                          aria-label="Hapus sesi"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {/* Session Totals */}
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <div className="rounded-xl bg-slate-900/80 px-3 py-2 border border-slate-800/70">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Total Set
                        </div>
                        <div className="font-mono-num mt-0.5 text-lg font-bold text-slate-100">
                          {stats.totalSets} <span className="text-xs font-normal text-slate-400">set</span>
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-900/80 px-3 py-2 border border-slate-800/70">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Total Volume
                        </div>
                        <div className="font-mono-num mt-0.5 text-lg font-bold text-emerald-400">
                          {formatNumber(stats.totalVolume)}{' '}
                          <span className="text-xs font-normal text-slate-400">kg</span>
                        </div>
                      </div>
                    </div>

                    {/* Exercises Breakdown */}
                    <div className="mt-3 space-y-2.5">
                      {session.exercises.map((ex) => {
                        const validSets = ex.sets.filter((s) => s.completed && s.reps > 0);
                        const exVol = calcExerciseVolume(validSets, true);
                        const cmp = compareExerciseWithPrevious(state.sessions, session, ex);

                        return (
                          <div
                            key={`${session.id}-${ex.slotId}-${ex.exerciseId}`}
                            className="rounded-xl bg-slate-900/60 p-3 border border-slate-800/60"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h4 className="text-sm font-bold text-slate-100 truncate">
                                  {ex.exerciseName}
                                </h4>
                                <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                                  <span className="font-mono-num">{validSets.length} set</span>
                                  <span>•</span>
                                  <span className="font-mono-num text-emerald-400 font-semibold">
                                    {formatNumber(exVol)} kg
                                  </span>
                                </div>
                              </div>

                              {/* Progression Badge */}
                              <ProgressBadge
                                status={cmp.status}
                                weightDelta={cmp.weightDelta}
                                volumeDelta={cmp.volumeDelta}
                              />
                            </div>

                            {/* Set Chips */}
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {validSets.map((s) => (
                                <span
                                  key={s.id}
                                  className={`font-mono-num inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold ${
                                    s.isUnilateral
                                      ? 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30'
                                      : 'bg-slate-800 text-slate-200'
                                  }`}
                                >
                                  {formatNumber(s.weight)}×{s.reps}
                                  {s.isUnilateral && (
                                    <span className="text-[9px] font-extrabold text-sky-400">
                                      UNI
                                    </span>
                                  )}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Exercise Progress View */
        <div className="mt-3">
          <label className="block text-xs font-semibold text-slate-400 mb-1.5">
            Pilih Gerakan
          </label>
          <select
            value={activeProgressExerciseId}
            onChange={(e) => setSelectedExerciseId(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-[#131922] px-3.5 py-3 text-sm font-semibold text-slate-100 focus:border-emerald-500 focus:outline-none"
          >
            {loggedExercises.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>

          <div className="mt-3 space-y-2.5">
            {exerciseTimeline.map((item) => (
              <div
                key={item.sessionId}
                className="rounded-2xl border border-slate-800/90 bg-[#131922] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-emerald-400">{item.dayLabel}</span>
                    <span className="mx-1.5 text-slate-600">•</span>
                    <span className="text-xs text-slate-400">{formatDateIndo(item.dateISO)}</span>
                  </div>
                  <ProgressBadge
                    status={item.status}
                    weightDelta={item.weightDelta}
                    volumeDelta={item.volumeDelta}
                  />
                </div>

                <div className="mt-2 flex items-baseline gap-4">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-slate-500">
                      Top Beban
                    </span>
                    <div className="font-mono-num text-base font-bold text-slate-100">
                      {formatNumber(item.maxWeight)} kg
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-slate-500">
                      Volume
                    </span>
                    <div className="font-mono-num text-base font-bold text-emerald-400">
                      {formatNumber(item.volume)} kg
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-slate-500">
                      Set
                    </span>
                    <div className="font-mono-num text-base font-bold text-slate-300">
                      {item.setsCount}
                    </div>
                  </div>
                </div>

                <p className="font-mono-num mt-2 text-[11px] text-slate-400">{item.setsSummary}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ProgressBadge({
  status,
  weightDelta,
  volumeDelta,
}: {
  status: 'up' | 'same' | 'down' | 'new';
  weightDelta: number;
  volumeDelta: number;
}) {
  if (status === 'new') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-1 text-[10px] font-bold text-sky-300 ring-1 ring-sky-500/30">
        <Sparkles className="h-3 w-3" />
        Sesi Awal
      </span>
    );
  }

  if (status === 'up') {
    const label =
      weightDelta > 0
        ? `+${formatNumber(weightDelta)} kg`
        : `+${formatNumber(volumeDelta)} kg vol`;
    return (
      <span className="font-mono-num inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-500/35">
        <ArrowUpRight className="h-3 w-3" />
        {label}
      </span>
    );
  }

  if (status === 'down') {
    const label =
      weightDelta < 0
        ? `${formatNumber(weightDelta)} kg`
        : `${formatNumber(volumeDelta)} kg vol`;
    return (
      <span className="font-mono-num inline-flex shrink-0 items-center gap-0.5 rounded-full bg-rose-500/15 px-2.5 py-1 text-[10px] font-bold text-rose-300 ring-1 ring-rose-500/30">
        <ArrowDownRight className="h-3 w-3" />
        {label}
      </span>
    );
  }

  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-800 px-2.5 py-1 text-[10px] font-semibold text-slate-400">
      <Minus className="h-3 w-3" />
      Sama
    </span>
  );
}
