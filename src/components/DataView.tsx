import {
  CheckCircle2,
  Download,
  RotateCcw,
  Scale,
  Upload,
  AlertCircle,
} from 'lucide-react';
import { useRef, useState } from 'react';
import type { AppState, UserProfile } from '../types/workout';
import { exportAppStateJSON, parseImportedJSON } from '../utils/storage';

interface DataViewProps {
  state: AppState;
  onUpdateProfile: (profile: UserProfile) => void;
  onImportState: (newState: AppState) => void;
  onResetSeed: () => void;
}

export function DataView({
  state,
  onUpdateProfile,
  onImportState,
  onResetSeed,
}: DataViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [currentKg, setCurrentKg] = useState(String(state.profile.currentWeightKg));
  const [targetMinKg, setTargetMinKg] = useState(String(state.profile.targetWeightMinKg));
  const [targetMaxKg, setTargetMaxKg] = useState(String(state.profile.targetWeightMaxKg));
  const [elbowDefault, setElbowDefault] = useState(state.profile.rightElbowPainDefault);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const showFeedback = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      currentWeightKg: parseFloat(currentKg) || 58,
      targetWeightMinKg: parseFloat(targetMinKg) || 64,
      targetWeightMaxKg: parseFloat(targetMaxKg) || 65,
      rightElbowPainDefault: elbowDefault,
    });
    showFeedback('ok', 'Profil target berat badan berhasil diperbarui.');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedJSON(text);
      onImportState(imported);
      setCurrentKg(String(imported.profile.currentWeightKg));
      setTargetMinKg(String(imported.profile.targetWeightMinKg));
      setTargetMaxKg(String(imported.profile.targetWeightMaxKg));
      setElbowDefault(imported.profile.rightElbowPainDefault);
      showFeedback('ok', `Berhasil import ${imported.sessions.length} sesi dari JSON.`);
    } catch (err) {
      showFeedback(
        'err',
        err instanceof Error ? err.message : 'Gagal membaca file JSON.'
      );
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 pt-3 pb-28 space-y-4">
      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-medium ring-1 ${
            feedback.type === 'ok'
              ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/40'
              : 'bg-rose-500/15 text-rose-300 ring-rose-500/40'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Profile & Target BB */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#131922] p-4">
        <div className="flex items-center gap-2 mb-3">
          <Scale className="h-4 w-4 text-emerald-400" />
          <h2 className="text-base font-bold text-slate-100">Target Profil</h2>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                BB Saat Ini (kg)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={currentKg}
                onChange={(e) => setCurrentKg(e.target.value)}
                className="font-mono-num w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm font-bold text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                Target Min (kg)
              </label>
              <input
                type="number"
                step="0.5"
                value={targetMinKg}
                onChange={(e) => setTargetMinKg(e.target.value)}
                className="font-mono-num w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm font-bold text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                Target Max (kg)
              </label>
              <input
                type="number"
                step="0.5"
                value={targetMaxKg}
                onChange={(e) => setTargetMaxKg(e.target.value)}
                className="font-mono-num w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm font-bold text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center justify-between rounded-xl bg-slate-900/70 px-3.5 py-3 border border-slate-800">
            <div>
              <div className="text-xs font-semibold text-slate-200">
                Default Flag "Nyeri siku kanan"
              </div>
              <div className="text-[11px] text-slate-400">
                Tampilkan peringatan ringan di gerakan overhead / push-up
              </div>
            </div>
            <input
              type="checkbox"
              checked={elbowDefault}
              onChange={(e) => setElbowDefault(e.target.checked)}
              className="h-5 w-5 accent-amber-500 rounded"
            />
          </label>

          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400 active:scale-[0.99]"
          >
            Simpan Profil
          </button>
        </form>
      </section>

      {/* Export / Import JSON */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#131922] p-4 space-y-3">
        <div>
          <h2 className="text-base font-bold text-slate-100">Backup & Restore (JSON)</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Semua data tersimpan otomatis di <code className="text-slate-300">localStorage</code>{' '}
            browser HP ini. Export secara berkala agar aman.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              exportAppStateJSON(state);
              showFeedback('ok', 'File JSON backup berhasil diunduh.');
            }}
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-800 py-3 text-xs font-bold text-slate-100 ring-1 ring-slate-700 hover:bg-slate-700 active:scale-95"
          >
            <Download className="h-4 w-4 text-emerald-400" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-800 py-3 text-xs font-bold text-slate-100 ring-1 ring-slate-700 hover:bg-slate-700 active:scale-95"
          >
            <Upload className="h-4 w-4 text-sky-400" />
            <span>Import JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </section>

      {/* Reset Seed */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#131922] p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-200">Reset ke Data Seed Awal</h3>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Mengembalikan template & riwayat Rabu awal.
            </p>
          </div>
          {confirmReset ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onResetSeed();
                  setConfirmReset(false);
                  showFeedback('ok', 'Data dikembalikan ke seed awal.');
                }}
                className="rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-bold text-white"
              >
                Ya, Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300"
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-semibold text-rose-300 ring-1 ring-slate-700 active:scale-95"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
