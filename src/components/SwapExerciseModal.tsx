import { AlertTriangle, Check, Plus, X } from 'lucide-react';
import { useState } from 'react';
import type { ElbowRiskType, ExerciseDefinition, TemplateSlot } from '../types/workout';

interface SwapExerciseModalProps {
  slot: TemplateSlot;
  exercises: Record<string, ExerciseDefinition>;
  rightElbowPain: boolean;
  onSelectExercise: (exerciseId: string) => void;
  onAddAlternative: (name: string, elbowRisk: ElbowRiskType) => void;
  onClose: () => void;
}

export function SwapExerciseModal({
  slot,
  exercises,
  rightElbowPain,
  onSelectExercise,
  onAddAlternative,
  onClose,
}: SwapExerciseModalProps) {
  const [newName, setNewName] = useState('');
  const [newRisk, setNewRisk] = useState<ElbowRiskType>('none');

  const optionIds = Array.from(new Set([slot.activeExerciseId, ...slot.alternativeIds]));

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddAlternative(trimmed, newRisk);
    setNewName('');
    setNewRisk('none');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-xs sm:items-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl border border-slate-800 bg-[#131922] p-5 pb-safe shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Swap Latihan • {slot.label}
            </p>
            <h2 className="text-lg font-bold text-slate-100">Pilih Gerakan Alternatif</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-slate-300 active:scale-95"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-3 text-xs text-slate-400">
          Menukar gerakan hanya mengubah template slot ini. Histori sesi lama tetap tersimpan utuh.
        </p>

        <div className="max-h-[45vh] space-y-2 overflow-y-auto pr-1">
          {optionIds.map((id) => {
            const ex = exercises[id];
            if (!ex) return null;
            const isActive = id === slot.activeExerciseId;
            const hasRisk = rightElbowPain && ex.elbowRisk !== 'none';

            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectExercise(id)}
                className={`flex w-full items-center justify-between rounded-xl px-4 py-3.5 text-left transition-all active:scale-[0.99] ${
                  isActive
                    ? 'bg-emerald-500/15 ring-1 ring-emerald-500/50'
                    : 'bg-slate-800/60 hover:bg-slate-800'
                }`}
              >
                <div className="min-w-0 pr-3">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-semibold text-slate-100">{ex.name}</span>
                    {hasRisk && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        <AlertTriangle className="h-3 w-3" />
                        Siku
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">{ex.muscleGroup}</p>
                </div>
                {isActive && (
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950">
                    <Check className="h-4 w-4 stroke-[2.5]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleAdd} className="mt-4 border-t border-slate-800 pt-4">
          <label className="block text-xs font-semibold text-slate-300 mb-2">
            Tambah Opsi Alternatif Baru
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Contoh: Machine Chest Press"
              className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newName.trim()}
              className="flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-40 active:scale-95"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah</span>
            </button>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-[11px] text-slate-400">Beban siku kanan:</span>
            {(['none', 'overhead', 'pushup'] as ElbowRiskType[]).map((risk) => (
              <button
                key={risk}
                type="button"
                onClick={() => setNewRisk(risk)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  newRisk === risk
                    ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {risk === 'none' ? 'Aman' : risk === 'overhead' ? 'Overhead' : 'Push-Up'}
              </button>
            ))}
          </div>
        </form>
      </div>
    </div>
  );
}
