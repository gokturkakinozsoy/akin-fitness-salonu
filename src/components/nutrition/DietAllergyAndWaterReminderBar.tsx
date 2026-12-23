import React, { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  Check,
  Filter,
  ShieldAlert,
} from 'lucide-react';
import type {
  DietaryFilterTag,
  WaterReminderSettings,
} from '../../types/fitness';
import { DIETARY_FILTER_META } from '../../data/healthyRecipes';

interface DietAllergyAndWaterReminderBarProps {
  dietaryTags: DietaryFilterTag[];
  allergyNotes: string;
  waterReminder: WaterReminderSettings;
  saving: boolean;
  notificationPermission: NotificationPermission | 'unsupported';
  nextReminderLabel: string | null;
  onRequestNotificationPermission: () => Promise<NotificationPermission | 'unsupported'>;
  onTriggerTestReminder: () => void;
  onSavePreferences: (prefs: {
    dietaryTags: DietaryFilterTag[];
    allergyNotes: string;
    waterReminder: WaterReminderSettings;
  }) => Promise<boolean>;
}

const INTERVAL_OPTIONS = [
  { value: 30, label: 'Her 30 dk' },
  { value: 45, label: 'Her 45 dk' },
  { value: 60, label: 'Her 1 saat' },
  { value: 90, label: 'Her 1.5 saat' },
  { value: 120, label: 'Her 2 saat' },
  { value: 180, label: 'Her 3 saat' },
];

export default function DietAllergyAndWaterReminderBar({
  dietaryTags,
  allergyNotes,
  waterReminder,
  saving,
  notificationPermission,
  nextReminderLabel,
  onRequestNotificationPermission,
  onTriggerTestReminder,
  onSavePreferences,
}: DietAllergyAndWaterReminderBarProps) {
  const [localTags, setLocalTags] = useState<DietaryFilterTag[]>(dietaryTags);
  const [localAllergy, setLocalAllergy] = useState<string>(allergyNotes);
  const [localReminder, setLocalReminder] =
    useState<WaterReminderSettings>(waterReminder);
  const [expanded, setExpanded] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    setLocalTags(dietaryTags);
  }, [dietaryTags]);

  useEffect(() => {
    setLocalAllergy(allergyNotes);
  }, [allergyNotes]);

  useEffect(() => {
    setLocalReminder(waterReminder);
  }, [waterReminder]);

  const toggleTag = async (tag: DietaryFilterTag) => {
    const next = localTags.includes(tag)
      ? localTags.filter((item) => item !== tag)
      : [...localTags, tag];
    setLocalTags(next);
    const ok = await onSavePreferences({
      dietaryTags: next,
      allergyNotes: localAllergy,
      waterReminder: localReminder,
    });
    if (ok) {
      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 1600);
    }
  };

  const handleToggleWaterReminder = async () => {
    const nextEnabled = !localReminder.enabled;
    if (nextEnabled && notificationPermission === 'default') {
      await onRequestNotificationPermission();
    }
    const nextReminder: WaterReminderSettings = {
      ...localReminder,
      enabled: nextEnabled,
    };
    setLocalReminder(nextReminder);
    await onSavePreferences({
      dietaryTags: localTags,
      allergyNotes: localAllergy,
      waterReminder: nextReminder,
    });
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onSavePreferences({
      dietaryTags: localTags,
      allergyNotes: localAllergy.trim(),
      waterReminder: localReminder,
    });
    if (ok) {
      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 1800);
    }
  };

  return (
    <section className="bg-[#16191c] border border-white/10 rounded-xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Diyet / Alerji Filtresi Özeti */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#e2e8f0] mr-1">
            <Filter className="w-3.5 h-3.5 text-[#00ff66]" />
            <span>Diyet & Alerji Filtresi:</span>
          </span>
          {(
            Object.entries(DIETARY_FILTER_META) as Array<
              [DietaryFilterTag, { label: string; shortDesc: string }]
            >
          ).map(([tagId, meta]) => {
            const active = localTags.includes(tagId);
            return (
              <button
                key={tagId}
                type="button"
                disabled={saving}
                onClick={() => void toggleTag(tagId)}
                title={meta.shortDesc}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#00ff66]/15 border-[#00ff66]/55 text-[#00ff66]'
                    : 'bg-[#121416] border-white/10 text-[#94a3b8] hover:text-[#e2e8f0] hover:border-white/25'
                }`}
              >
                {meta.label}
              </button>
            );
          })}
        </div>

        {/* Su Hatırlatıcı Hızlı Kontrol */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleToggleWaterReminder()}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              localReminder.enabled
                ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300'
                : 'bg-[#121416] border-white/10 text-[#94a3b8] hover:text-[#e2e8f0]'
            }`}
          >
            {localReminder.enabled ? (
              <BellRing className="w-3.5 h-3.5 text-cyan-300" />
            ) : (
              <BellOff className="w-3.5 h-3.5" />
            )}
            <span>
              Su Hatırlatıcı: {localReminder.enabled ? 'Açık' : 'Kapalı'}
            </span>
            {localReminder.enabled && nextReminderLabel && (
              <span className="text-[11px] opacity-85 tabular-nums">
                ({nextReminderLabel})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="px-3 py-1.5 rounded-lg bg-[#121416] border border-white/10 text-xs font-medium text-[#cbd5e1] hover:border-[#00ff66]/45 hover:text-[#00ff66] transition-colors cursor-pointer"
          >
            {expanded ? 'Ayarları Gizle' : 'Alerji & Saat Ayarları'}
          </button>
        </div>
      </div>

      {expanded && (
        <form
          onSubmit={(e) => void handleSaveDetails(e)}
          className="pt-4 border-t border-white/[0.08] grid grid-cols-1 lg:grid-cols-12 gap-4 items-end"
        >
          <div className="lg:col-span-5">
            <label className="flex items-center gap-1.5 text-xs text-[#94a3b8] mb-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-300" />
              <span>Özel Alerjen / Hariç Tutulacak Malzemeler</span>
            </label>
            <input
              type="text"
              maxLength={220}
              placeholder="Örn: yer fıstığı, susam, deniz ürünleri, yumurta..."
              value={localAllergy}
              onChange={(e) => setLocalAllergy(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/10 text-sm text-[#e2e8f0] placeholder:text-[#64748b] focus:outline-none focus:border-[#00ff66]"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs text-[#94a3b8] mb-1.5">
              Hatırlatma Sıklığı
            </label>
            <select
              value={localReminder.intervalMin}
              onChange={(e) =>
                setLocalReminder((prev) => ({
                  ...prev,
                  intervalMin: Number(e.target.value),
                }))
              }
              className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/10 text-sm text-[#e2e8f0] focus:outline-none focus:border-cyan-400"
            >
              {INTERVAL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs text-[#94a3b8] mb-1.5">
              Aktif Saatler
            </label>
            <div className="flex items-center gap-1.5 tabular-nums">
              <select
                aria-label="Başlangıç saati"
                value={localReminder.startHour}
                onChange={(e) =>
                  setLocalReminder((prev) => ({
                    ...prev,
                    startHour: Number(e.target.value),
                  }))
                }
                className="w-full px-2 py-2 rounded-lg bg-[#121416] border border-white/10 text-xs text-[#e2e8f0]"
              >
                {[6, 7, 8, 9, 10, 11, 12].map((h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
              <span className="text-[#64748b]">–</span>
              <select
                aria-label="Bitiş saati"
                value={localReminder.endHour}
                onChange={(e) =>
                  setLocalReminder((prev) => ({
                    ...prev,
                    endHour: Number(e.target.value),
                  }))
                }
                className="w-full px-2 py-2 rounded-lg bg-[#121416] border border-white/10 text-xs text-[#e2e8f0]"
              >
                {[18, 19, 20, 21, 22, 23].map((h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="lg:col-span-3 flex flex-wrap items-center gap-2 justify-end">
            {notificationPermission !== 'granted' &&
              notificationPermission !== 'unsupported' && (
                <button
                  type="button"
                  onClick={() => void onRequestNotificationPermission()}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-[#121416] border border-cyan-400/35 text-xs font-medium text-cyan-300 hover:bg-cyan-500/10 transition-colors cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Tarayıcı İzni</span>
                </button>
              )}
            <button
              type="button"
              onClick={onTriggerTestReminder}
              className="px-2.5 py-2 rounded-lg bg-[#121416] border border-white/10 text-xs font-medium text-[#cbd5e1] hover:text-cyan-300 transition-colors cursor-pointer"
            >
              Test Et
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-semibold hover:bg-[#10b981] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {savedFlag ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Kaydedildi</span>
                </>
              ) : (
                <span>Kaydet</span>
              )}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
