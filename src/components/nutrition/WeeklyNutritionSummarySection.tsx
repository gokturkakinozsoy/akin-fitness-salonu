import React, { useMemo } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Download,
  Droplets,
  FileText,
  Flame,
  TrendingUp,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DietaryFilterTag } from '../../types/fitness';
import {
  getLocalizedShortDayLabel,
  type MacroTargetsValues,
  type WeeklyNutritionSummary,
} from '../../utils/nutritionHelpers';
import {
  computeWeeklyNutritionAnalytics,
  downloadWeeklyNutritionCsv,
  downloadWeeklyNutritionReportPdf,
} from '../../utils/weeklyNutritionReportPdf';

interface WeeklyNutritionSummarySectionProps {
  summary: WeeklyNutritionSummary;
  targets: MacroTargetsValues;
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  memberName?: string;
  dietaryTags?: DietaryFilterTag[];
  allergyNotes?: string;
}

export default function WeeklyNutritionSummarySection({
  summary,
  targets,
  selectedDate,
  onSelectDate,
  memberName = 'Üye',
  dietaryTags = [],
  allergyNotes = '',
}: WeeklyNutritionSummarySectionProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith('en') ? 'en-US' : 'tr-TR';

  const analytics = useMemo(
    () => computeWeeklyNutritionAnalytics(summary, targets),
    [summary, targets]
  );

  const maxChartCalories = Math.max(
    targets.dailyCalorieTarget * 1.15,
    ...summary.days.map((d) => d.calories),
    1000
  );
  const targetLineBottomPct = Math.min(
    95,
    Math.max(5, Math.round((targets.dailyCalorieTarget / maxChartCalories) * 100))
  );

  const adherenceBars = [
    {
      label: 'Kalori Uyumu',
      pct: analytics.calorieAdherencePct,
      detail: `${summary.avgCalories} / ${targets.dailyCalorieTarget} kcal`,
      barClass: 'bg-[#00ff66]',
    },
    {
      label: 'Protein Uyumu',
      pct: analytics.proteinAdherencePct,
      detail: `${summary.avgProteinG} / ${targets.proteinTargetG} g`,
      barClass: 'bg-emerald-400',
    },
    {
      label: 'Karbonhidrat Uyumu',
      pct: analytics.carbsAdherencePct,
      detail: `${summary.avgCarbsG} / ${targets.carbsTargetG} g`,
      barClass: 'bg-cyan-400',
    },
    {
      label: 'Yağ Uyumu',
      pct: analytics.fatAdherencePct,
      detail: `${summary.avgFatG} / ${targets.fatTargetG} g`,
      barClass: 'bg-amber-400',
    },
    {
      label: 'Hidrasyon Uyumu',
      pct: analytics.waterAdherencePct,
      detail: `${(summary.avgWaterMl / 1000).toFixed(2)} / ${(targets.waterTargetMl / 1000).toFixed(1)} L`,
      barClass: 'bg-sky-400',
    },
  ];

  return (
    <section className="space-y-5">
      {/* Haftalık Rapor Üst Eylem Şeridi */}
      <div className="bg-[#16191c] border border-white/10 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#e2e8f0]">
            Haftalık Beslenme Raporu & Uyum Analizi
          </h2>
          <p className="text-xs text-[#94a3b8] mt-0.5 tabular-nums">
            Haftalık genel uyum skoru:{' '}
            <span className="text-[#00ff66] font-semibold">
              {analytics.overallScore}/100
            </span>{' '}
            · Son 7 günlük kalori, makro ve su özeti
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => downloadWeeklyNutritionCsv(summary)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#121416] border border-white/12 text-xs font-semibold text-[#e2e8f0] hover:border-[#00ff66]/45 hover:text-[#00ff66] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV İndir</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadWeeklyNutritionReportPdf({
                memberName,
                summary,
                targets,
                dietaryTags,
                allergyNotes,
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-semibold hover:bg-[#10b981] transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Haftalık PDF Rapor İndir</span>
          </button>
        </div>
      </div>

      {/* 4'lü Haftalık Özet Metrikleri */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#16191c] border border-white/10 rounded-xl p-4">
          <div className="flex items-center gap-2 text-xs text-[#94a3b8]">
            <Flame className="w-4 h-4 text-[#00ff66]" />
            <span>{t('nutrition.weeklyAvgCalories')}</span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#e2e8f0] tabular-nums">
            {summary.avgCalories.toLocaleString(locale)} kcal
          </p>
          <p className="text-xs text-[#94a3b8] mt-1 tabular-nums">
            {t('nutrition.weeklyTargetPrefix', {
              calories: targets.dailyCalorieTarget.toLocaleString(locale),
            })}
          </p>
        </div>

        <div className="bg-[#16191c] border border-white/10 rounded-xl p-4">
          <div className="flex items-center gap-2 text-xs text-[#94a3b8]">
            <TrendingUp className="w-4 h-4 text-[#00ff66]" />
            <span>{t('nutrition.weeklyAvgMacro')}</span>
          </div>
          <p className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#e2e8f0] tabular-nums">
            {summary.avgProteinG}g · {summary.avgCarbsG}g · {summary.avgFatG}g
          </p>
          <p className="text-xs text-[#94a3b8] mt-1 tabular-nums">
            {t('nutrition.weeklyLoggedDays', { count: summary.loggedDaysCount })}
          </p>
        </div>

        <div className="bg-[#16191c] border border-white/10 rounded-xl p-4">
          <div className="flex items-center gap-2 text-xs text-[#94a3b8]">
            <Droplets className="w-4 h-4 text-cyan-400" />
            <span>{t('nutrition.weeklyWaterIntake')}</span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#e2e8f0] tabular-nums">
            {(summary.totalWaterMl / 1000).toFixed(1)} L
          </p>
          <p className="text-xs text-[#94a3b8] mt-1 tabular-nums">
            {t('nutrition.weeklyDailyAvgWater', {
              liters: (summary.avgWaterMl / 1000).toFixed(2),
            })}
          </p>
        </div>

        <div className="bg-[#16191c] border border-white/10 rounded-xl p-4">
          <div className="flex items-center gap-2 text-xs text-[#94a3b8]">
            <CheckCircle2 className="w-4 h-4 text-[#00ff66]" />
            <span>{t('nutrition.weeklyTargetCompliance')}</span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#00ff66] tabular-nums">
            {t('nutrition.weeklyOnTargetDays', { count: summary.onTargetDaysCount })}
          </p>
          <p className="text-xs text-[#94a3b8] mt-1">
            {t('nutrition.weeklyTargetBand')}
          </p>
        </div>
      </div>

      {/* Makro Hedef Uyum Çubukları & Haftalık Değerlendirme */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-[#16191c] border border-white/10 rounded-xl p-5 space-y-3.5">
          <h3 className="text-sm font-semibold text-[#e2e8f0]">
            Makro ve Hidrasyon Hedef Uyumu
          </h3>
          <div className="space-y-3">
            {adherenceBars.map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="text-[#cbd5e1] font-medium">{item.label}</span>
                  <span className="text-[#94a3b8]">
                    {item.detail}{' '}
                    <strong className="text-[#e2e8f0]">%{item.pct}</strong>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${item.barClass}`}
                    style={{ width: `${Math.min(100, item.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#16191c] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#e2e8f0]">
              Haftalık Öne Çıkan Bulgular
            </h3>
            <ul className="space-y-2 text-xs text-[#cbd5e1] leading-relaxed">
              {analytics.insights.map((line, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00ff66] shrink-0 mt-1.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
          {analytics.bestDayLabel && (
            <p className="text-[11px] text-[#94a3b8] pt-2 border-t border-white/[0.06] tabular-nums">
              Hedefe en yakın gün:{' '}
              <strong className="text-[#00ff66]">
                {getLocalizedShortDayLabel(analytics.bestDayLabel, locale)}
              </strong>
            </p>
          )}
        </div>
      </div>

      {/* 7 Günlük Kalori Grafiği */}
      <div className="bg-[#16191c] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#e2e8f0] flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[#00ff66]" />
              <span>{t('nutrition.weeklyChartTitle')}</span>
            </h2>
            <p className="text-xs text-[#94a3b8] mt-0.5">
              {t('nutrition.weeklyChartHint')}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#94a3b8] tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-[#00ff66] inline-block" />
              <span>
                {t('nutrition.weeklyChartLegendTarget', {
                  calories: targets.dailyCalorieTarget,
                })}
              </span>
            </span>
          </div>
        </div>

        <div className="relative h-52 pt-6 pb-2 border-b border-white/10">
          {/* Hedef Çizgisi */}
          <div
            className="absolute inset-x-0 border-t border-dashed border-[#00ff66]/55 pointer-events-none z-10"
            style={{ bottom: `${targetLineBottomPct}%` }}
          />

          <div className="relative z-20 h-full grid grid-cols-7 gap-2 sm:gap-4 items-end">
            {summary.days.map((day) => {
              const barHeightPct =
                day.calories > 0
                  ? Math.max(
                      6,
                      Math.min(100, Math.round((day.calories / maxChartCalories) * 100))
                    )
                  : 4;
              const isSelected = day.dateStr === selectedDate;
              return (
                <button
                  key={day.dateStr}
                  type="button"
                  onClick={() => onSelectDate(day.dateStr)}
                  className="h-full flex flex-col justify-end items-center gap-1.5 group cursor-pointer"
                >
                  <span className="text-[11px] font-medium text-[#94a3b8] group-hover:text-[#e2e8f0] tabular-nums">
                    {day.calories > 0 ? day.calories : '—'}
                  </span>
                  <div className="w-full max-w-[44px] flex-1 flex items-end justify-center">
                    <div
                      className={`w-full rounded-t-md transition-all duration-200 ${
                        day.calories === 0
                          ? 'bg-white/[0.06]'
                          : day.onCalorieTarget
                            ? 'bg-[#00ff66]'
                            : 'bg-cyan-400/80'
                      } ${
                        isSelected
                          ? 'ring-2 ring-white/70 ring-offset-2 ring-offset-[#16191c]'
                          : 'opacity-85 group-hover:opacity-100'
                      }`}
                      style={{ height: `${barHeightPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-4 text-center">
          {summary.days.map((day) => (
            <button
              key={day.dateStr}
              type="button"
              onClick={() => onSelectDate(day.dateStr)}
              className={`text-[11px] font-medium tabular-nums cursor-pointer ${
                day.dateStr === selectedDate
                  ? 'text-[#00ff66] font-semibold'
                  : 'text-[#94a3b8] hover:text-[#e2e8f0]'
              }`}
            >
              {getLocalizedShortDayLabel(day.dateStr, locale)}
            </button>
          ))}
        </div>
      </div>

      {/* 7 Günlük Detay Tablosu */}
      <div className="bg-[#16191c] border border-white/10 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.08]">
          <h3 className="text-sm font-semibold text-[#e2e8f0]">
            {t('nutrition.weeklyTableTitle')}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] text-[#94a3b8]">
                <th className="py-2.5 px-4 font-medium">{t('nutrition.colDay')}</th>
                <th className="py-2.5 px-4 font-medium text-right">
                  {t('nutrition.colMeal')}
                </th>
                <th className="py-2.5 px-4 font-medium text-right">
                  {t('nutrition.colCalories')}
                </th>
                <th className="py-2.5 px-4 font-medium text-right">
                  {t('nutrition.colProtein')}
                </th>
                <th className="py-2.5 px-4 font-medium text-right">
                  {t('nutrition.colCarb')}
                </th>
                <th className="py-2.5 px-4 font-medium text-right">
                  {t('nutrition.colFat')}
                </th>
                <th className="py-2.5 px-4 font-medium text-right">
                  {t('nutrition.colWater')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] tabular-nums">
              {summary.days.map((day) => (
                <tr
                  key={day.dateStr}
                  onClick={() => onSelectDate(day.dateStr)}
                  className={`cursor-pointer transition-colors ${
                    day.dateStr === selectedDate
                      ? 'bg-[#00ff66]/10'
                      : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <td className="py-2.5 px-4 font-medium text-[#e2e8f0]">
                    {getLocalizedShortDayLabel(day.dateStr, locale)}
                  </td>
                  <td className="py-2.5 px-4 text-right text-[#94a3b8]">
                    {day.mealCount}
                  </td>
                  <td className="py-2.5 px-4 text-right font-semibold text-[#e2e8f0]">
                    {day.calories} kcal
                  </td>
                  <td className="py-2.5 px-4 text-right text-[#00ff66]">
                    {day.proteinG} g
                  </td>
                  <td className="py-2.5 px-4 text-right text-cyan-300">
                    {day.carbsG} g
                  </td>
                  <td className="py-2.5 px-4 text-right text-amber-300">
                    {day.fatG} g
                  </td>
                  <td className="py-2.5 px-4 text-right text-[#e2e8f0]">
                    {(day.waterMl / 1000).toFixed(2)} L
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

