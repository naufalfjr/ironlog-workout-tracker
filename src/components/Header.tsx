import { AlertTriangle, Dumbbell, Scale, ShieldCheck } from 'lucide-react';
import type { UserProfile } from '../types/workout';

interface HeaderProps {
  profile: UserProfile;
  rightElbowPain: boolean;
  onToggleElbowPain: () => void;
  onOpenProfile: () => void;
}

export function Header({
  profile,
  rightElbowPain,
  onToggleElbowPain,
  onOpenProfile,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0B0F14]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-lg items-center justify-between gap-2 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <Dumbbell className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-100 leading-none">
              IronLog
            </h1>
            <button
              type="button"
              onClick={onOpenProfile}
              className="mt-1 flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-emerald-400 transition-colors"
              title="Ubah target berat badan"
            >
              <Scale className="h-3 w-3 text-emerald-400" />
              <span>
                BB ~{profile.currentWeightKg} kg →{' '}
                <span className="text-emerald-400 font-semibold">
                  {profile.targetWeightMinKg}-{profile.targetWeightMaxKg} kg
                </span>
              </span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleElbowPain}
          aria-pressed={rightElbowPain}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
            rightElbowPain
              ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/35'
              : 'bg-slate-800/80 text-slate-400 ring-1 ring-slate-700/80'
          }`}
        >
          {rightElbowPain ? (
            <>
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
              <span>Siku Kanan</span>
            </>
          ) : (
            <>
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>Siku Aman</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
