import React, { useMemo, useState } from 'react';
import { Flame, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { MuscleGroup, WorkoutLogDoc } from '../../../types/fitness';

interface MuscleHeatMapCardProps {
  logs: WorkoutLogDoc[];
}

interface MuscleStats {
  sets: number;
  volumeKg: number;
  sessions: number;
}

const HEAT_MUSCLES: MuscleGroup[] = [
  'Göğüs',
  'Sırt',
  'Omuz',
  'Bacak',
  'Kol',
  'Karın / Core',
];

function getCutoffDateStr(daysAgo: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getHeatLevel(sets: number): {
  fill: string;
  stroke: string;
  badgeClass: string;
  labelTr: string;
  labelEn: string;
} {
  if (sets === 0) {
    return {
      fill: '#27272a',
      stroke: '#3f3f46',
      badgeClass: 'bg-zinc-800 text-zinc-400 border-zinc-700',
      labelTr: 'Dinlenmiş',
      labelEn: 'Recovered',
    };
  }
  if (sets <= 6) {
    return {
      fill: '#065f46',
      stroke: '#10b981',
      badgeClass: 'bg-emerald-950/60 text-emerald-300 border-emerald-700/60',
      labelTr: 'Hafif Yük',
      labelEn: 'Light Load',
    };
  }
  if (sets <= 12) {
    return {
      fill: '#b45309',
      stroke: '#f59e0b',
      badgeClass: 'bg-amber-950/60 text-amber-300 border-amber-700/60',
      labelTr: 'Orta Yorgunluk',
      labelEn: 'Moderate Fatigue',
    };
  }
  return {
    fill: '#991b1b',
    stroke: '#ef4444',
    badgeClass: 'bg-red-950/60 text-red-300 border-red-700/60',
    labelTr: 'Yüksek Yorgunluk',
    labelEn: 'High Fatigue',
  };
}

export default function MuscleHeatMapCard({ logs }: MuscleHeatMapCardProps) {
  const { i18n } = useTranslation();
  const isEn = i18n.language.startsWith('en');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup>('Göğüs');

  const statsByMuscle = useMemo(() => {
    const cutoff = getCutoffDateStr(6);
    const map = new Map<MuscleGroup, MuscleStats>();
    for (const m of HEAT_MUSCLES) {
      map.set(m, { sets: 0, volumeKg: 0, sessions: 0 });
    }

    for (const log of logs) {
      if (!log.performedDate || log.performedDate < cutoff) continue;
      const mg = log.muscleGroup;
      if (!mg) continue;
      if (mg === 'Kardiyo / Tüm Vücut') {
        for (const m of HEAT_MUSCLES) {
          const cur = map.get(m)!;
          cur.sets += Math.max(1, Math.round((log.completedSets || 1) / 3));
          cur.volumeKg += Math.round(((log.completedSets || 0) * (log.weightKg || 0)) / 3);
          cur.sessions += 1;
        }
        continue;
      }
      const cur = map.get(mg);
      if (!cur) continue;
      cur.sets += log.completedSets || 0;
      cur.volumeKg += (log.completedSets || 0) * (log.weightKg || 0);
      cur.sessions += 1;
    }
    return map;
  }, [logs]);

  const activeStats = statsByMuscle.get(selectedMuscle) ?? {
    sets: 0,
    volumeKg: 0,
    sessions: 0,
  };
  const activeHeat = getHeatLevel(activeStats.sets);

  const colorFor = (mg: MuscleGroup) => {
    const s = statsByMuscle.get(mg)?.sets ?? 0;
    return getHeatLevel(s);
  };

  const regionProps = (mg: MuscleGroup) => {
    const h = colorFor(mg);
    const isSelected = selectedMuscle === mg;
    return {
      fill: h.fill,
      stroke: isSelected ? '#ffffff' : h.stroke,
      strokeWidth: isSelected ? 2.2 : 1.2,
      className: 'cursor-pointer transition-all duration-200 hover:opacity-90',
      onClick: () => setSelectedMuscle(mg),
    };
  };

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-400" />
            {isEn
              ? '7-Day Muscle Fatigue & Volume Map'
              : '7 Günlük Kas Yorgunluğu & Hacim Haritası'}
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            {isEn
              ? 'Tap any muscle group to inspect sets and volume from the last 7 days.'
              : 'Son 7 gündeki set ve hacmi görmek için bir kas grubuna dokunun.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 text-zinc-400">
            <span className="w-2.5 h-2.5 rounded-full bg-zinc-700 inline-block" />
            {isEn ? 'Rested' : 'Dinlenmiş'}
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-300">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
            1–6 set
          </span>
          <span className="inline-flex items-center gap-1 text-amber-300">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" />
            7–12 set
          </span>
          <span className="inline-flex items-center gap-1 text-red-300">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" />
            13+ set
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* SVG Front & Back Body */}
        <div className="md:col-span-7 flex items-center justify-center gap-6 bg-zinc-950/60 border border-zinc-800/80 rounded-xl p-4">
          {/* FRONT VIEW */}
          <div className="flex flex-col items-center">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
              {isEn ? 'Front' : 'Ön'}
            </span>
            <svg
              viewBox="0 0 140 240"
              className="w-32 h-52 select-none"
              role="img"
              aria-label={isEn ? 'Front muscle map' : 'Ön kas haritası'}
            >
              {/* Head & Neck */}
              <circle cx="70" cy="22" r="13" fill="#18181b" stroke="#3f3f46" strokeWidth="1.2" />
              <rect x="64" y="35" width="12" height="8" rx="3" fill="#18181b" stroke="#3f3f46" strokeWidth="1" />

              {/* Shoulders (Omuz) */}
              <ellipse cx="42" cy="54" rx="11" ry="9" {...regionProps('Omuz')} />
              <ellipse cx="98" cy="54" rx="11" ry="9" {...regionProps('Omuz')} />

              {/* Chest (Göğüs) */}
              <path
                d="M49 46 Q70 50 91 46 L89 72 Q70 76 51 72 Z"
                {...regionProps('Göğüs')}
              />

              {/* Arms (Kol) */}
              <rect x="26" y="62" width="12" height="36" rx="5" {...regionProps('Kol')} />
              <rect x="102" y="62" width="12" height="36" rx="5" {...regionProps('Kol')} />
              <rect x="24" y="100" width="11" height="28" rx="4" {...regionProps('Kol')} />
              <rect x="105" y="100" width="11" height="28" rx="4" {...regionProps('Kol')} />

              {/* Core (Karın / Core) */}
              <rect x="53" y="75" width="34" height="44" rx="6" {...regionProps('Karın / Core')} />

              {/* Legs (Bacak) */}
              <rect x="48" y="123" width="19" height="52" rx="7" {...regionProps('Bacak')} />
              <rect x="73" y="123" width="19" height="52" rx="7" {...regionProps('Bacak')} />
              <rect x="50" y="178" width="15" height="46" rx="6" {...regionProps('Bacak')} />
              <rect x="75" y="178" width="15" height="46" rx="6" {...regionProps('Bacak')} />
            </svg>
          </div>

          {/* BACK VIEW */}
          <div className="flex flex-col items-center">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
              {isEn ? 'Back' : 'Arka'}
            </span>
            <svg
              viewBox="0 0 140 240"
              className="w-32 h-52 select-none"
              role="img"
              aria-label={isEn ? 'Back muscle map' : 'Arka kas haritası'}
            >
              {/* Head & Neck */}
              <circle cx="70" cy="22" r="13" fill="#18181b" stroke="#3f3f46" strokeWidth="1.2" />
              <rect x="64" y="35" width="12" height="8" rx="3" fill="#18181b" stroke="#3f3f46" strokeWidth="1" />

              {/* Rear Shoulders (Omuz) */}
              <ellipse cx="42" cy="54" rx="11" ry="9" {...regionProps('Omuz')} />
              <ellipse cx="98" cy="54" rx="11" ry="9" {...regionProps('Omuz')} />

              {/* Back (Sırt) */}
              <path
                d="M48 46 L92 46 L86 108 L54 108 Z"
                {...regionProps('Sırt')}
              />

              {/* Triceps / Arms (Kol) */}
              <rect x="26" y="62" width="12" height="36" rx="5" {...regionProps('Kol')} />
              <rect x="102" y="62" width="12" height="36" rx="5" {...regionProps('Kol')} />
              <rect x="24" y="100" width="11" height="28" rx="4" {...regionProps('Kol')} />
              <rect x="105" y="100" width="11" height="28" rx="4" {...regionProps('Kol')} />

              {/* Glutes & Hamstrings & Calves (Bacak) */}
              <rect x="48" y="114" width="20" height="60" rx="7" {...regionProps('Bacak')} />
              <rect x="72" y="114" width="20" height="60" rx="7" {...regionProps('Bacak')} />
              <rect x="50" y="178" width="15" height="46" rx="6" {...regionProps('Bacak')} />
              <rect x="75" y="178" width="15" height="46" rx="6" {...regionProps('Bacak')} />
            </svg>
          </div>
        </div>

        {/* Selected Muscle Details */}
        <div className="md:col-span-5 space-y-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-sm font-bold text-white">{selectedMuscle}</span>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${activeHeat.badgeClass}`}
              >
                {isEn ? activeHeat.labelEn : activeHeat.labelTr}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-3 text-center">
              <div className="rounded-lg bg-zinc-900/90 border border-zinc-800 p-2">
                <div className="text-lg font-extrabold text-white">
                  {activeStats.sets}
                </div>
                <div className="text-[11px] text-zinc-400">
                  {isEn ? 'Sets' : 'Set'}
                </div>
              </div>
              <div className="rounded-lg bg-zinc-900/90 border border-zinc-800 p-2">
                <div className="text-lg font-extrabold text-white">
                  {activeStats.volumeKg.toLocaleString('tr-TR')}
                </div>
                <div className="text-[11px] text-zinc-400">kg</div>
              </div>
              <div className="rounded-lg bg-zinc-900/90 border border-zinc-800 p-2">
                <div className="text-lg font-extrabold text-white">
                  {activeStats.sessions}
                </div>
                <div className="text-[11px] text-zinc-400">
                  {isEn ? 'Sessions' : 'Antrenman'}
                </div>
              </div>
            </div>
          </div>

          {/* Quick muscle selector pills */}
          <div className="flex flex-wrap gap-1.5">
            {HEAT_MUSCLES.map((mg) => {
              const s = statsByMuscle.get(mg)?.sets ?? 0;
              const isSelected = selectedMuscle === mg;
              return (
                <button
                  key={mg}
                  type="button"
                  onClick={() => setSelectedMuscle(mg)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                    isSelected
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {mg} ({s})
                </button>
              );
            })}
          </div>

          <p className="text-[11px] text-zinc-500 flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-zinc-400" />
            {isEn
              ? 'Based on your logged workouts over the last 7 days.'
              : 'Son 7 günde kaydettiğin antrenman günlüklerine göre hesaplanır.'}
          </p>
        </div>
      </div>
    </div>
  );
}
