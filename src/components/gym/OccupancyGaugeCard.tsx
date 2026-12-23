import React, { useMemo } from 'react';
import {
  Activity,
  ArrowRight,
  Clock,
  QrCode,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { GroupClassDoc, GymOccupancyDoc } from '../../types/fitness';
import { getOccupancyStatusMeta } from '../../services/gymClassService';
import { computeNextHourOccupancyForecast } from '../../utils/liveOccupancyForecast';
import { getPrefetchHandlers } from '../../utils/routePrefetch';

interface OccupancyGaugeCardProps {
  occupancy: GymOccupancyDoc;
  upcomingClasses?: GroupClassDoc[];
  variant?: 'full' | 'compact';
  onOpenClasses?: () => void;
}

export default function OccupancyGaugeCard({
  occupancy,
  upcomingClasses = [],
  variant = 'full',
  onOpenClasses,
}: OccupancyGaugeCardProps) {
  const { t } = useTranslation();
  const meta = getOccupancyStatusMeta(occupancy.currentCount, occupancy.maxCapacity);
  const forecast = useMemo(
    () => computeNextHourOccupancyForecast(occupancy, upcomingClasses),
    [occupancy, upcomingClasses]
  );

  if (variant === 'compact') {
    return (
      <div className="bg-[#1a1d20] border border-white/[0.08] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2.5 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#e2e8f0]">
              <QrCode className="w-3.5 h-3.5 text-[#00ff66]" />
              {t('classes.occupancyCompactTitle')}
            </span>
            <span className="text-white/20" aria-hidden="true">
              ·
            </span>
            <span
              className="font-semibold tabular-nums"
              style={{ color: meta.accentColor }}
            >
              {t(`admin.classes.occupancyStatus.${meta.label}`, {
                defaultValue: meta.label,
              })}{' '}
              %{meta.pct}
            </span>
            {forecast.isQrLive && (
              <>
                <span className="text-white/20" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#94a3b8] tabular-nums">
                  QR canlı{forecast.todayQrCheckIns > 0 ? ` · Bugün ${forecast.todayQrCheckIns} giriş` : ''}
                </span>
              </>
            )}
          </div>

          <p className="text-sm sm:text-[15px] font-semibold text-[#e2e8f0] tabular-nums">
            <span>Şu an </span>
            <span style={{ color: meta.accentColor }}>{forecast.currentCount} kişi</span>
            <span> var, önümüzdeki 1 saat </span>
            <span style={{ color: forecast.nextHourAccent }}>
              {forecast.nextHourLevel === 'sakin'
                ? 'sakin'
                : forecast.nextHourLevel === 'orta'
                ? 'orta yoğunlukta'
                : 'yoğun'}
            </span>
          </p>

          <div className="w-full h-2.5 rounded-full bg-[#121416] border border-white/[0.06] overflow-hidden">
            <div
              className="h-full transition-all duration-500 rounded-full"
              style={{
                width: `${Math.max(4, meta.pct)}%`,
                backgroundColor: meta.accentColor,
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#94a3b8]">
            <span className="tabular-nums">
              {forecast.nextHourWindowLabel}: ~{forecast.projectedCount}/{forecast.maxCapacity} kişi
              {forecast.upcomingClassInflow > 0
                ? ` · Yaklaşan ders +${forecast.upcomingClassInflow}`
                : ''}
            </span>
            {forecast.lastQrEventAt && (
              <span className="tabular-nums">
                Son QR: {forecast.lastQrEventAt}
              </span>
            )}
          </div>
        </div>

        {onOpenClasses && (
          <button
            type="button"
            onClick={onOpenClasses}
            {...getPrefetchHandlers('classes')}
            className="min-h-[40px] px-4 py-2 text-xs font-semibold bg-[#121416] text-[#e2e8f0] border border-white/[0.12] rounded-lg hover:border-[#00ff66] hover:text-[#00ff66] transition-colors inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span>{t('nav.classes')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-[#1a1d20] border border-white/[0.08] rounded-xl p-6 sm:p-7 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
        <div className="space-y-3.5 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#00ff66]">
              <Activity className="w-4 h-4" />
              {t('classes.occupancyFullTitle')}
            </span>
            <span className="text-white/20" aria-hidden="true">
              ·
            </span>
            <span
              className="font-semibold"
              style={{ color: meta.accentColor }}
            >
              {t(`admin.classes.occupancyStatus.${meta.label}`, {
                defaultValue: meta.label,
              })}
            </span>
            <span className="text-white/20" aria-hidden="true">
              ·
            </span>
            <span className="text-[#94a3b8] inline-flex items-center gap-1 tabular-nums">
              <QrCode className="w-3.5 h-3.5 text-[#00ff66]" />
              {forecast.isQrLive
                ? `QR girişlerden anlık${forecast.todayQrCheckIns > 0 ? ` (Bugün ${forecast.todayQrCheckIns} giriş)` : ''}`
                : 'Salon kapasite göstergesi'}
            </span>
          </div>

          {/* Ana Canlı + 1 Saatlik Tahmin Başlığı */}
          <div className="space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#e2e8f0] tracking-tight tabular-nums">
              Şu an{' '}
              <span style={{ color: meta.accentColor }}>
                {forecast.currentCount} kişi
              </span>{' '}
              var, önümüzdeki 1 saat{' '}
              <span style={{ color: forecast.nextHourAccent }}>
                {forecast.nextHourLevel === 'sakin'
                  ? 'sakin'
                  : forecast.nextHourLevel === 'orta'
                  ? 'orta yoğunlukta'
                  : 'yoğun'}
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-[#94a3b8] leading-relaxed">
              {forecast.detailNote}
            </p>
          </div>

          {/* Doluluk Çubuğu ve Temel Metrikler */}
          <div className="space-y-2 pt-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2.5">
                <span
                  className="font-display text-3xl sm:text-4xl font-bold tabular-nums"
                  style={{ color: meta.accentColor }}
                >
                  %{meta.pct}
                </span>
                <span className="text-xs sm:text-sm text-[#94a3b8] tabular-nums">
                  {t('classes.occupancyCapacity', {
                    current: forecast.currentCount,
                    max: forecast.maxCapacity,
                  })}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-medium tabular-nums" style={{ color: forecast.nextHourAccent }}>
                {forecast.trend === 'artıyor' ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : forecast.trend === 'azalıyor' ? (
                  <TrendingDown className="w-3.5 h-3.5" />
                ) : (
                  <Clock className="w-3.5 h-3.5" />
                )}
                <span>
                  {forecast.nextHourWindowLabel}: ~{forecast.projectedCount} kişi ({forecast.nextHourLabel})
                </span>
              </div>
            </div>

            <div className="w-full h-3 rounded-full bg-[#121416] border border-white/[0.06] overflow-hidden">
              <div
                className="h-full transition-all duration-500 rounded-full"
                style={{
                  width: `${Math.max(4, meta.pct)}%`,
                  backgroundColor: meta.accentColor,
                }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-[#94a3b8]">
            {forecast.quietestUpcomingWindow && (
              <span className="tabular-nums">
                En sakin yaklaşan saat:{' '}
                <strong className="text-[#e2e8f0] font-semibold">
                  {forecast.quietestUpcomingWindow}
                </strong>
              </span>
            )}
            {forecast.lastQrEventAt && (
              <span className="tabular-nums">
                Son QR hareketi:{' '}
                <strong className="text-[#e2e8f0] font-semibold">
                  {forecast.lastQrEventAt}
                </strong>
              </span>
            )}
            {occupancy.peakHoursNote && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#00ff66] shrink-0" />
                <span>
                  {occupancy.peakHoursNote ===
                  'Hafta içi 18:00–21:00 saatleri arası yoğunluk artışı beklenir.'
                    ? t('classes.defaultPeakHoursNote')
                    : occupancy.peakHoursNote}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Saatlik QR Yoğunluk Dağılımı */}
        <div className="w-full lg:w-[340px] bg-[#121416] border border-white/[0.06] rounded-xl p-4 space-y-3 shrink-0">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#e2e8f0] inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#00ff66]" />
              {forecast.hasLiveQrHistogram
                ? 'Saatlik QR Yoğunluk Grafiği'
                : t('classes.occupancyHourlyTitle')}
            </span>
            <span className="text-[11px] text-[#94a3b8] tabular-nums">TRT</span>
          </div>

          <div className="grid grid-cols-8 gap-2 items-end h-24 pt-2">
            {forecast.hourlyBars.map((bar) => {
              const barColor =
                bar.pct >= 75 ? '#f59e0b' : bar.pct >= 45 ? '#38bdf8' : '#00ff66';
              return (
                <div
                  key={bar.hour}
                  className="flex flex-col items-center gap-1 h-full justify-end"
                >
                  <div
                    className={`w-full rounded-t flex-1 flex items-end overflow-hidden ${
                      bar.isCurrent
                        ? 'bg-white/[0.1] ring-1 ring-[#00ff66]/60'
                        : bar.isNextHour
                        ? 'bg-white/[0.07] ring-1 ring-sky-400/40'
                        : 'bg-white/[0.04]'
                    }`}
                  >
                    <div
                      className="w-full rounded-t transition-all"
                      style={{ height: `${bar.pct}%`, backgroundColor: barColor }}
                      title={`${bar.hour} — %${bar.pct}${
                        bar.qrSamples > 0 ? ` (${bar.qrSamples} QR girişi)` : ''
                      }`}
                    />
                  </div>
                  <span
                    className={`text-[10px] tabular-nums ${
                      bar.isCurrent
                        ? 'text-[#00ff66] font-bold'
                        : bar.isNextHour
                        ? 'text-sky-300 font-semibold'
                        : 'text-[#94a3b8]'
                    }`}
                  >
                    {bar.hour.slice(0, 2)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#94a3b8] pt-1 border-t border-white/[0.06]">
            <span>Yeşil çerçeve: Şu an</span>
            <span>Mavi çerçeve: +1 saat</span>
          </div>
        </div>
      </div>
    </div>
  );
}
