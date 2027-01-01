import React from 'react';
import { Footprints, Plus, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface DailyGoalRingsCardProps {
  calories: number;
  calorieTarget: number;
  proteinG: number;
  proteinTargetG: number;
  waterMl: number;
  waterTargetMl: number;
  steps?: number;
  stepTarget?: number;
  onQuickAddWater?: (ml: number) => void;
  isPreview?: boolean;
}

interface RingSpec {
  id: string;
  label: string;
  valueLabel: string;
  pct: number;
  radius: number;
  color: string;
  trackColor: string;
}

export default function DailyGoalRingsCard({
  calories,
  calorieTarget,
  proteinG,
  proteinTargetG,
  waterMl,
  waterTargetMl,
  steps = 6400,
  stepTarget = 10000,
  onQuickAddWater,
  isPreview = false,
}: DailyGoalRingsCardProps) {
  const { i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');

  const safeCalTarget = Math.max(1, calorieTarget || 2200);
  const safeProtTarget = Math.max(1, proteinTargetG || 140);
  const safeWaterTarget = Math.max(1, waterTargetMl || 2500);
  const safeStepTarget = Math.max(1, stepTarget || 10000);

  const calPct = Math.min(100, Math.round((calories / safeCalTarget) * 100));
  const protPct = Math.min(100, Math.round((proteinG / safeProtTarget) * 100));
  const waterPct = Math.min(100, Math.round((waterMl / safeWaterTarget) * 100));
  const stepPct = Math.min(100, Math.round((steps / safeStepTarget) * 100));

  const rings: RingSpec[] = [
    {
      id: 'calories',
      label: isEn ? 'Calories' : 'Kalori',
      valueLabel: `${calories} / ${safeCalTarget} kcal`,
      pct: calPct,
      radius: 56,
      color: '#f43f5e',
      trackColor: '#3f1d28',
    },
    {
      id: 'protein',
      label: isEn ? 'Protein' : 'Protein',
      valueLabel: `${Math.round(proteinG)} / ${safeProtTarget} g`,
      pct: protPct,
      radius: 42,
      color: '#00ff66',
      trackColor: '#133824',
    },
    {
      id: 'water',
      label: isEn ? 'Water' : 'Su Tüketimi',
      valueLabel: `${waterMl} / ${safeWaterTarget} ml`,
      pct: waterPct,
      radius: 28,
      color: '#38bdf8',
      trackColor: '#123244',
    },
  ];

  return (
    <div className="bg-[#1a1d20] border border-white/[0.08] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[#00ff66] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {isEn ? 'Daily Goal Rings' : 'Günlük Hedef Halkaları'}
            </span>
          </p>
          <h3 className="font-display text-base font-bold text-[#e2e8f0] mt-0.5">
            {isEn
              ? 'Calories, Protein, Water & Steps'
              : 'Kalori, Protein, Su ve Adım Özeti'}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {isPreview && (
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700">
              {isEn ? 'Sample Preview' : 'Örnek Görünüm'}
            </span>
          )}
          {onQuickAddWater && (
            <button
              type="button"
              onClick={() => onQuickAddWater(250)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500/15 border border-sky-500/35 text-sky-300 text-xs font-semibold hover:bg-sky-500/25 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+250 ml {isEn ? 'Water' : 'Su'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
        {/* Concentric Activity Rings SVG */}
        <div className="sm:col-span-5 flex items-center justify-center">
          <svg
            viewBox="0 0 140 140"
            className="w-36 h-36 -rotate-90"
            role="img"
            aria-label={isEn ? 'Daily activity rings' : 'Günlük hedef halkaları'}
          >
            {rings.map((ring) => {
              const circumference = 2 * Math.PI * ring.radius;
              const offset = circumference * (1 - ring.pct / 100);
              return (
                <g key={ring.id}>
                  <circle
                    cx="70"
                    cy="70"
                    r={ring.radius}
                    fill="none"
                    stroke={ring.trackColor}
                    strokeWidth="10"
                  />
                  <circle
                    cx="70"
                    cy="70"
                    r={ring.radius}
                    fill="none"
                    stroke={ring.color}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    className="transition-all duration-500"
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {/* Ring Breakdown */}
        <div className="sm:col-span-7 grid grid-cols-1 gap-2.5">
          {rings.map((ring) => (
            <div
              key={ring.id}
              className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.06]"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: ring.color }}
                />
                <div>
                  <p className="text-xs font-semibold text-[#e2e8f0]">{ring.label}</p>
                  <p className="text-[11px] text-[#94a3b8] tabular-nums">
                    {ring.valueLabel}
                  </p>
                </div>
              </div>
              <span
                className="text-xs font-bold tabular-nums"
                style={{ color: ring.color }}
              >
                %{ring.pct}
              </span>
            </div>
          ))}

          {/* Daily Steps Row */}
          <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.06]">
            <div className="flex items-center gap-2.5">
              <Footprints className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-[#e2e8f0]">
                  {isEn ? 'Daily Steps' : 'Günlük Adım'}
                </p>
                <p className="text-[11px] text-[#94a3b8] tabular-nums">
                  {steps.toLocaleString('tr-TR')} / {safeStepTarget.toLocaleString('tr-TR')}
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-amber-400 tabular-nums">
              %{stepPct}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
