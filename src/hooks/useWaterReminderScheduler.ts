import { useCallback, useEffect, useState } from 'react';
import type { WaterReminderSettings } from '../types/fitness';
import { getTurkeyClockParts } from '../utils/liveOccupancyForecast';
import { toast } from 'sonner';

const LAST_SENT_KEY = 'akin_water_reminder_last_sent_v1';

export function useWaterReminderScheduler(params: {
  settings: WaterReminderSettings;
  dailyWaterMl: number;
  waterTargetMl: number;
  onQuickAddWater?: (ml: number) => Promise<boolean>;
}) {
  const { settings, dailyWaterMl, waterTargetMl, onQuickAddWater } = params;
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  });

  const remainingMl = Math.max(0, waterTargetMl - dailyWaterMl);

  const fireWaterNotification = useCallback(
    (isTest: boolean = false) => {
      const title = 'Su İçme Hatırlatıcısı';
      const body =
        remainingMl > 0
          ? `Günlük hedefe ${remainingMl} ml kaldı. Şimdi bir bardak (250 ml) su içmeye ne dersin?`
          : 'Harika gidiyorsun! Günlük su hedefine ulaştın, hidrasyonunu korumaya devam et.';

      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(title, {
            body,
            icon: '/favicon.svg',
            tag: isTest ? 'akin-water-test' : 'akin-water-reminder',
          });
        } catch {
          // Tarayıcı bildirim izni desteklenmezse toast fallback kullan
        }
      }

      toast.info(title, {
        description: body,
        action: onQuickAddWater
          ? {
              label: '+250 ml Ekle',
              onClick: () => {
                void onQuickAddWater(250);
              },
            }
          : undefined,
      });
    },
    [remainingMl, onQuickAddWater]
  );

  const requestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return 'unsupported' as const;
    }
    try {
      const result = await Notification.requestPermission();
      setNotificationPermission(result);
      return result;
    } catch {
      return notificationPermission;
    }
  }, [notificationPermission]);

  useEffect(() => {
    if (!settings.enabled || remainingMl <= 0) return;

    const checkAndNotify = () => {
      const clock = getTurkeyClockParts();
      if (clock.hour < settings.startHour || clock.hour > settings.endHour) {
        return;
      }

      const intervalMs = Math.max(30, settings.intervalMin) * 60 * 1000;
      const nowMs = Date.now();
      let lastSentMs = 0;
      try {
        lastSentMs = Number(localStorage.getItem(LAST_SENT_KEY) || '0') || 0;
      } catch {
        lastSentMs = 0;
      }

      if (nowMs - lastSentMs >= intervalMs) {
        try {
          localStorage.setItem(LAST_SENT_KEY, String(nowMs));
        } catch {
          // ignore storage quota errors
        }
        fireWaterNotification(false);
      }
    };

    const timer = window.setInterval(checkAndNotify, 60_000);
    return () => window.clearInterval(timer);
  }, [
    settings.enabled,
    settings.intervalMin,
    settings.startHour,
    settings.endHour,
    remainingMl,
    fireWaterNotification,
  ]);

  const sendTestReminder = useCallback(() => {
    fireWaterNotification(true);
  }, [fireWaterNotification]);

  return {
    notificationPermission,
    requestNotificationPermission,
    sendTestReminder,
  };
}
