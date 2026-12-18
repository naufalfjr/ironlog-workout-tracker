import { Database, Dumbbell, History } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DataView } from './components/DataView';
import { Header } from './components/Header';
import { HistoryView } from './components/HistoryView';
import { WorkoutView } from './components/WorkoutView';
import type { AppState, DayKey, ElbowRiskType, UserProfile, WorkoutSession } from './types/workout';
import { loadAppState, resetAppState, saveAppState } from './utils/storage';

type ActiveTab = 'workout' | 'history' | 'data';

export function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('workout');
  const [rightElbowPain, setRightElbowPain] = useState<boolean>(
    () => loadAppState().profile.rightElbowPainDefault
  );

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const handleSwapSlotExercise = (dayKey: DayKey, slotId: string, newExerciseId: string) => {
    setState((prev) => {
      const tpl = prev.templates[dayKey];
      const nextSlots = tpl.slots.map((slot) => {
        if (slot.id !== slotId) return slot;
        const altSet = new Set([slot.activeExerciseId, ...slot.alternativeIds]);
        altSet.delete(newExerciseId);
        return {
          ...slot,
          activeExerciseId: newExerciseId,
          alternativeIds: Array.from(altSet),
        };
      });

      return {
        ...prev,
        templates: {
          ...prev.templates,
          [dayKey]: {
            ...tpl,
            slots: nextSlots,
          },
        },
      };
    });
  };

  const handleAddAlternativeExercise = (
    dayKey: DayKey,
    slotId: string,
    name: string,
    elbowRisk: ElbowRiskType
  ): string => {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const id = `custom-${slug}-${Date.now().toString(36)}`;

    setState((prev) => {
      const tpl = prev.templates[dayKey];
      const targetSlot = tpl.slots.find((s) => s.id === slotId);
      const nextExercises = {
        ...prev.exercises,
        [id]: {
          id,
          name,
          muscleGroup: targetSlot?.label ?? 'Custom',
          defaultUnilateral: false,
          elbowRisk,
          elbowNote:
            elbowRisk === 'overhead'
              ? 'Gerakan overhead dapat memicu nyeri siku kanan. Kontrol beban dan tempo.'
              : elbowRisk === 'pushup'
                ? 'Gerakan push-up memberi beban tekan di siku kanan. Perhatikan sudut siku.'
                : undefined,
        },
      };

      const nextSlots = tpl.slots.map((slot) =>
        slot.id === slotId
          ? { ...slot, alternativeIds: [...slot.alternativeIds, id] }
          : slot
      );

      return {
        ...prev,
        exercises: nextExercises,
        templates: {
          ...prev.templates,
          [dayKey]: {
            ...tpl,
            slots: nextSlots,
          },
        },
      };
    });

    return id;
  };

  const handleSaveSession = (session: WorkoutSession) => {
    setState((prev) => ({
      ...prev,
      sessions: [session, ...prev.sessions],
    }));
  };

  const handleDeleteSession = (sessionId: string) => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== sessionId),
    }));
  };

  const handleUpdateProfile = (profile: UserProfile) => {
    setState((prev) => ({ ...prev, profile }));
    setRightElbowPain(profile.rightElbowPainDefault);
  };

  const handleImportState = (imported: AppState) => {
    setState(imported);
    setRightElbowPain(imported.profile.rightElbowPainDefault);
  };

  const handleResetSeed = () => {
    const fresh = resetAppState();
    setState(fresh);
    setRightElbowPain(fresh.profile.rightElbowPainDefault);
  };

  return (
    <div className="min-h-dvh bg-[#0B0F14] text-slate-100">
      <Header
        profile={state.profile}
        rightElbowPain={rightElbowPain}
        onToggleElbowPain={() => setRightElbowPain((v) => !v)}
        onOpenProfile={() => setActiveTab('data')}
      />

      <main>
        {activeTab === 'workout' && (
          <WorkoutView
            state={state}
            rightElbowPain={rightElbowPain}
            onSwapSlotExercise={handleSwapSlotExercise}
            onAddAlternativeExercise={handleAddAlternativeExercise}
            onSaveSession={handleSaveSession}
            onGoToHistory={() => setActiveTab('history')}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView state={state} onDeleteSession={handleDeleteSession} />
        )}

        {activeTab === 'data' && (
          <DataView
            state={state}
            onUpdateProfile={handleUpdateProfile}
            onImportState={handleImportState}
            onResetSeed={handleResetSeed}
          />
        )}
      </main>

      {/* Bottom Mobile Navigation */}
      <nav
        aria-label="Navigasi utama"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-800/90 bg-[#0B0F14]/95 backdrop-blur-md pb-safe"
      >
        <div className="mx-auto grid max-w-lg grid-cols-3">
          <button
            type="button"
            onClick={() => setActiveTab('workout')}
            className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'workout' ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Dumbbell className="h-5 w-5" />
            <span>Latihan</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'history' ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="h-5 w-5" />
            <span>Riwayat</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('data')}
            className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'data' ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Database className="h-5 w-5" />
            <span>Data</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

export default App;
