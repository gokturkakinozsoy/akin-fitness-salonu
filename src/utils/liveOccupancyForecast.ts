import type {
  GroupClassDoc,
  GymCheckInDoc,
  GymOccupancyDoc,
} from '../types/fitness';
import { getTurkeyDateStr, getTurkeyTimeStr } from './membershipHelpers';

export const ALLOWED_OCCUPANCY_HOURS = [
  '06',
  '07',
  '08',
  '09',
  '10',
  '11',
  '12',
  '13',
  '14',
  '15',
  '16',
  '17',
  '18',
  '19',
  '20',
  '21',
  '22',
  '23',
] as const;

const ALLOWED_HOUR_SET = new Set<string>(ALLOWED_OCCUPANCY_HOURS);

/**
 * QR geçmişi henüz azken tahminleri dengeli tutan saatlik taban yoğunluk katsayıları (0..1).
 * Gerçek QR giriş sayısı arttıkça saatlik dağılım otomatik olarak QR verisine ağırlık verir.
 */
const BASELINE_HOURLY_RATIO: Record<string, number> = {
  '06': 0.16,
  '07': 0.22,
  '08': 0.28,
  '09': 0.34,
  '10': 0.4,
  '11': 0.45,
  '12': 0.52,
  '13': 0.48,
  '14': 0.36,
  '15': 0.42,
  '16': 0.56,
  '17': 0.72,
  '18': 0.86,
  '19': 0.88,
  '20': 0.74,
  '21': 0.52,
  '22': 0.3,
  '23': 0.14,
};

const DISPLAY_SLOTS = [
  '08',
  '10',
  '12',
  '14',
  '16',
  '18',
  '20',
  '22',
] as const;

export function getTurkeyClockParts(now: Date = new Date()): {
  dateStr: string;
  timeStr: string;
  hour: number;
  minute: number;
  hourKey: string;
  nextHourKey: string;
} {
  const dateStr = getTurkeyDateStr(now);
  const timeStr = getTurkeyTimeStr(now);
  const [hStr, mStr] = timeStr.split(':');
  const hour = Math.max(0, Math.min(23, Number(hStr) || 0));
  const minute = Math.max(0, Math.min(59, Number(mStr) || 0));
  const hourKey = String(hour).padStart(2, '0');
  const nextHourKey = String((hour + 1) % 24).padStart(2, '0');
  return { dateStr, timeStr, hour, minute, hourKey, nextHourKey };
}

export function clampHourKey(rawHour: string): string | null {
  const normalized = rawHour.trim().slice(0, 2).padStart(2, '0');
  return ALLOWED_HOUR_SET.has(normalized) ? normalized : null;
}

export function sanitizeHourlyCountsMap(
  raw?: Record<string, number>
): Record<string, number> {
  const clean: Record<string, number> = {};
  if (!raw || typeof raw !== 'object') return clean;
  for (const key of ALLOWED_OCCUPANCY_HOURS) {
    const val = Number(raw[key]);
    if (Number.isFinite(val) && val > 0) {
      clean[key] = Math.min(10000, Math.round(val));
    }
  }
  return clean;
}

function parseTimeToMinutes(timeStr: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec((timeStr || '').trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

/**
 * Gerçek QR giriş/çıkış kayıtlarından anlık salondaki kişi sayısını, bugünkü toplam QR girişini
 * ve saatlik QR giriş histogramını (06..23) hesaplar.
 * Çıkış kaydı unutulmuş çok eski girişlerin (3 saatten eski) anlık sayacı şişirmesini önler.
 */
export function computeQrOccupancySnapshotFromCheckIns(
  checkIns: GymCheckInDoc[],
  maxCapacity: number,
  now: Date = new Date()
): {
  currentCount: number;
  activeQrSessions: number;
  todayDate: string;
  todayQrCheckIns: number;
  hourlyCounts: Record<string, number>;
  lastQrEventAt?: string;
} {
  const safeMax = Math.max(10, Math.min(500, Math.round(maxCapacity || 80)));
  const clock = getTurkeyClockParts(now);
  const nowMinutes = clock.hour * 60 + clock.minute;
  const ACTIVE_WINDOW_MINUTES = 180; // 3 saat içinde çıkış yapılmamış QR girişleri aktif sayılır

  const hourlyCounts: Record<string, number> = {};
  let todayQrCheckIns = 0;
  let activeCount = 0;
  let lastQrEventAt: string | undefined;

  for (const item of checkIns) {
    const hKey = clampHourKey(item.checkInTime || '');
    if (hKey) {
      hourlyCounts[hKey] = Math.min(10000, (hourlyCounts[hKey] || 0) + 1);
    }

    if (item.checkInDate === clock.dateStr) {
      todayQrCheckIns += 1;
      const latestStamp = item.checkOutTime || item.checkInTime;
      if (latestStamp && (!lastQrEventAt || latestStamp > lastQrEventAt)) {
        lastQrEventAt = latestStamp;
      }

      if (!item.checkOutTime) {
        const entryMinutes = parseTimeToMinutes(item.checkInTime);
        if (
          entryMinutes !== null &&
          entryMinutes <= nowMinutes + 5 &&
          nowMinutes - entryMinutes <= ACTIVE_WINDOW_MINUTES
        ) {
          activeCount += 1;
        }
      }
    }
  }

  const clampedActive = Math.max(0, Math.min(safeMax, activeCount));
  return {
    currentCount: clampedActive,
    activeQrSessions: clampedActive,
    todayDate: clock.dateStr,
    todayQrCheckIns: Math.min(5000, todayQrCheckIns),
    hourlyCounts,
    lastQrEventAt,
  };
}

export type ForecastLevel = 'sakin' | 'orta' | 'yoğun';
export type ForecastTrend = 'artıyor' | 'dengeli' | 'azalıyor';

export interface HourlyBarItem {
  hour: string;
  hourKey: string;
  pct: number;
  qrSamples: number;
  isCurrent: boolean;
  isNextHour: boolean;
}

export interface LiveOccupancyForecast {
  currentCount: number;
  maxCapacity: number;
  currentPct: number;
  projectedCount: number;
  projectedPct: number;
  projectedDelta: number;
  nextHourLevel: ForecastLevel;
  nextHourLabel: 'Sakin' | 'Orta Yoğunluk' | 'Yoğun';
  nextHourAccent: string;
  trend: ForecastTrend;
  nextHourWindowLabel: string;
  headlineText: string;
  detailNote: string;
  upcomingClassInflow: number;
  upcomingClassCount: number;
  todayQrCheckIns: number;
  lastQrEventAt?: string;
  isQrLive: boolean;
  hasLiveQrHistogram: boolean;
  quietestUpcomingWindow: string | null;
  hourlyBars: HourlyBarItem[];
}

function getEffectiveHourRatio(
  hourKey: string,
  hourlyCounts: Record<string, number>,
  maxQrCount: number,
  totalQrSamples: number
): number {
  const base = BASELINE_HOURLY_RATIO[hourKey] ?? 0.25;
  if (totalQrSamples < 3 || maxQrCount <= 0) {
    return base;
  }
  const qrVal = hourlyCounts[hourKey] ?? 0;
  const qrRatio = Math.min(0.95, (qrVal / maxQrCount) * 0.88);
  // Gerçek QR örnek sayısı arttıkça (20+ girişte %80 ağırlık) gerçek salon verisine geç
  const qrWeight = Math.min(0.8, totalQrSamples / 25);
  return base * (1 - qrWeight) + qrRatio * qrWeight;
}

export function computeNextHourOccupancyForecast(
  occupancy: GymOccupancyDoc,
  upcomingClasses: GroupClassDoc[] = [],
  now: Date = new Date()
): LiveOccupancyForecast {
  const maxCapacity = Math.max(10, Number(occupancy.maxCapacity) || 80);
  const currentCount = Math.max(
    0,
    Math.min(maxCapacity, Math.round(Number(occupancy.currentCount) || 0))
  );
  const currentPct = Math.min(100, Math.round((currentCount / maxCapacity) * 100));
  const clock = getTurkeyClockParts(now);
  const nowMinutes = clock.hour * 60 + clock.minute;

  const hourlyCounts = sanitizeHourlyCountsMap(occupancy.hourlyCounts);
  const qrValues = Object.values(hourlyCounts);
  const totalQrSamples = qrValues.reduce((sum, v) => sum + v, 0);
  const maxQrCount = qrValues.length > 0 ? Math.max(...qrValues) : 0;

  // Önümüzdeki 60 dakika içinde başlayacak aktif grup derslerinin kayıtlı katılımcı akışı
  let upcomingClassInflow = 0;
  let upcomingClassCount = 0;
  for (const cls of upcomingClasses) {
    if (!cls.isActive || cls.classDate !== clock.dateStr) continue;
    const startMin = parseTimeToMinutes(cls.startTime);
    if (startMin === null) continue;
    const diffMin = startMin - nowMinutes;
    if (diffMin >= 0 && diffMin <= 60) {
      upcomingClassCount += 1;
      upcomingClassInflow += Math.max(0, Number(cls.enrolledCount) || 0);
    }
  }

  const currRatio = getEffectiveHourRatio(
    clock.hourKey,
    hourlyCounts,
    maxQrCount,
    totalQrSamples
  );
  const nextRatio = getEffectiveHourRatio(
    clock.nextHourKey,
    hourlyCounts,
    maxQrCount,
    totalQrSamples
  );

  // Ortalama antrenman süresi ~65 dk olduğu için mevcut kişilerin ~%70'i 1 saat içinde içeride kalır,
  // kalan kısım saatlik QR giriş eğilimi + yaklaşan grup derslerinden gelir.
  const expectedNextFromFlow = Math.round(nextRatio * maxCapacity * 0.55);
  const ratioShift = nextRatio - currRatio;
  const flowBasedProjection = Math.round(
    currentCount * 0.72 +
      expectedNextFromFlow * 0.35 +
      ratioShift * maxCapacity * 0.32 +
      upcomingClassInflow * 0.75
  );

  const projectedCount = Math.max(0, Math.min(maxCapacity, flowBasedProjection));
  const projectedPct = Math.min(100, Math.round((projectedCount / maxCapacity) * 100));
  const projectedDelta = projectedCount - currentCount;

  const nextHourLevel: ForecastLevel =
    projectedPct < 45 ? 'sakin' : projectedPct < 75 ? 'orta' : 'yoğun';
  const nextHourLabel =
    nextHourLevel === 'sakin'
      ? 'Sakin'
      : nextHourLevel === 'orta'
      ? 'Orta Yoğunluk'
      : 'Yoğun';
  const nextHourAccent =
    nextHourLevel === 'sakin'
      ? '#00ff66'
      : nextHourLevel === 'orta'
      ? '#38bdf8'
      : '#f59e0b';

  const trend: ForecastTrend =
    projectedDelta >= 4
      ? 'artıyor'
      : projectedDelta <= -4
      ? 'azalıyor'
      : 'dengeli';

  const nextHourWindowLabel = `${clock.hourKey}:00–${clock.nextHourKey}:00`;
  const nextHourPhrase =
    nextHourLevel === 'sakin'
      ? 'sakin'
      : nextHourLevel === 'orta'
      ? 'orta yoğunlukta'
      : 'yoğun';
  const headlineText = `Şu an ${currentCount} kişi var, önümüzdeki 1 saat ${nextHourPhrase}`;

  const detailParts: string[] = [];
  if (upcomingClassCount > 0 && upcomingClassInflow > 0) {
    detailParts.push(
      `Yaklaşan ${upcomingClassCount} grup dersinden +${upcomingClassInflow} kayıtlı üye bekleniyor.`
    );
  }
  if (trend === 'artıyor') {
    detailParts.push(
      `QR giriş trendine göre ${nextHourWindowLabel} aralığında ~${projectedCount} kişi öngörülüyor.`
    );
  } else if (trend === 'azalıyor') {
    detailParts.push(
      `Çıkışların artmasıyla ${nextHourWindowLabel} aralığında ~${projectedCount} kişiye düşmesi bekleniyor.`
    );
  } else {
    detailParts.push(
      `${nextHourWindowLabel} aralığında salon akışı dengeli (~${projectedCount} kişi).`
    );
  }

  const todayQrCheckIns =
    occupancy.todayDate === clock.dateStr
      ? Math.max(0, Number(occupancy.todayQrCheckIns) || 0)
      : 0;

  // Günün kalan saatlerindeki en sakin pencereyi bul
  let quietestUpcomingWindow: string | null = null;
  let lowestRatio = Number.POSITIVE_INFINITY;
  for (const hKey of ALLOWED_OCCUPANCY_HOURS) {
    const hNum = Number(hKey);
    if (hNum <= clock.hour || hNum > 22) continue;
    const ratio = getEffectiveHourRatio(
      hKey,
      hourlyCounts,
      maxQrCount,
      totalQrSamples
    );
    if (ratio < lowestRatio) {
      lowestRatio = ratio;
      const nextH = String((hNum + 1) % 24).padStart(2, '0');
      quietestUpcomingWindow = `${hKey}:00–${nextH}:00`;
    }
  }

  const hourlyBars: HourlyBarItem[] = DISPLAY_SLOTS.map((slotKey) => {
    const slotHour = Number(slotKey);
    const nextSlotKey = String(slotHour + 1).padStart(2, '0');
    const ratioA = getEffectiveHourRatio(
      slotKey,
      hourlyCounts,
      maxQrCount,
      totalQrSamples
    );
    const ratioB = getEffectiveHourRatio(
      nextSlotKey,
      hourlyCounts,
      maxQrCount,
      totalQrSamples
    );
    const isCurrent = clock.hour === slotHour || clock.hour === slotHour + 1;
    const isNextHour =
      (clock.hour + 1) % 24 === slotHour || (clock.hour + 1) % 24 === slotHour + 1;
    const combinedPct = Math.max(
      8,
      Math.min(100, Math.round(((ratioA + ratioB) / 2) * 100))
    );
    const qrSamples = (hourlyCounts[slotKey] || 0) + (hourlyCounts[nextSlotKey] || 0);
    return {
      hour: `${slotKey}:00`,
      hourKey: slotKey,
      pct: isCurrent && currentCount > 0 ? Math.max(combinedPct, currentPct) : combinedPct,
      qrSamples,
      isCurrent,
      isNextHour: !isCurrent && isNextHour,
    };
  });

  return {
    currentCount,
    maxCapacity,
    currentPct,
    projectedCount,
    projectedPct,
    projectedDelta,
    nextHourLevel,
    nextHourLabel,
    nextHourAccent,
    trend,
    nextHourWindowLabel,
    headlineText,
    detailNote: detailParts.join(' '),
    upcomingClassInflow,
    upcomingClassCount,
    todayQrCheckIns,
    lastQrEventAt:
      occupancy.todayDate === clock.dateStr ? occupancy.lastQrEventAt : undefined,
    isQrLive: occupancy.sourceMode === 'qr_live' || todayQrCheckIns > 0,
    hasLiveQrHistogram: totalQrSamples >= 3,
    quietestUpcomingWindow,
    hourlyBars,
  };
}
