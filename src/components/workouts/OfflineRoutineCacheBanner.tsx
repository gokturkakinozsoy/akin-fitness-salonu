import React, { useEffect, useState } from 'react';
import { CloudOff, HardDriveDownload, Wifi } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SharedRoutineDoc } from '../../types/fitness';

interface OfflineRoutineCacheBannerProps {
  userId: string;
  routines: SharedRoutineDoc[];
}

export default function OfflineRoutineCacheBanner({
  userId,
  routines,
}: OfflineRoutineCacheBannerProps) {
  const { i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const storageKey = `akin_offline_routines_${userId}`;

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [cachedRoutines, setCachedRoutines] = useState<SharedRoutineDoc[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as SharedRoutineDoc[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (routines.length > 0) {
      setCachedRoutines(routines);
      try {
        localStorage.setItem(storageKey, JSON.stringify(routines));
      } catch {
        // ignore storage quota errors
      }
    }
  }, [routines, storageKey]);

  if (!isOnline) {
    return (
      <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-amber-300 inline-flex items-center gap-1.5">
            <CloudOff className="w-4 h-4" />
            <span>
              {isEn
                ? 'Offline Mode · Cached Workout Routines'
                : 'Çevrimdışı Mod · Önbellekteki Antrenman Programın'}
            </span>
          </p>
          <span className="text-[11px] text-amber-200/80 tabular-nums">
            {cachedRoutines.length} {isEn ? 'routines' : 'program'}
          </span>
        </div>

        {cachedRoutines.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {cachedRoutines.slice(0, 4).map((r) => (
              <div
                key={r.id}
                className="rounded-lg bg-[#121416] border border-white/[0.08] p-3 text-xs"
              >
                <p className="font-semibold text-[#e2e8f0]">{r.title}</p>
                <p className="text-[11px] text-[#94a3b8] mt-0.5">
                  {r.category} · {r.steps?.length ?? 0}{' '}
                  {isEn ? 'exercises' : 'hareket'}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-amber-200/80">
            {isEn
              ? 'No cached routines found yet. Open your workouts once while online to cache them.'
              : 'Henüz önbellekte program yok. Çevrimiçiyken programlarını bir kez açman yeterli.'}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[#1a1d20] border border-white/[0.08] text-xs">
      <span className="inline-flex items-center gap-2 text-[#94a3b8]">
        <HardDriveDownload className="w-3.5 h-3.5 text-[#00ff66]" />
        <span>
          {isEn
            ? `Offline Ready · ${cachedRoutines.length} workout routines cached`
            : `Çevrimdışı Hazır · ${cachedRoutines.length} antrenman programı cihaz önbelleğinde`}
        </span>
      </span>
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#00ff66]">
        <Wifi className="w-3 h-3" />
        <span>{isEn ? 'Online' : 'Çevrimiçi'}</span>
      </span>
    </div>
  );
}
