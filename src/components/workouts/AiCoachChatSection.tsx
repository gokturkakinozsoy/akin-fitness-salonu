import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  BatteryLow,
  Bot,
  CalendarRange,
  Check,
  Flame,
  Loader2,
  Moon,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Utensils,
} from 'lucide-react';
import type {
  AiCoachDeloadProposal,
  AiCoachIntent,
  AiCoachMealIdea,
  DailyWellnessReadiness,
  GoalId,
  LevelType,
  MealLogDoc,
  SharedRoutineDoc,
  WaterLogDoc,
  WorkoutLogDoc,
} from '../../types/fitness';
import type { AddMealLogInput } from '../../hooks/useNutritionData';
import type { MacroTargetsValues } from '../../utils/nutritionHelpers';
import { getTurkeyDateStr } from '../../utils/membershipHelpers';
import {
  buildWeeklyCoachContextPayload,
  DEFAULT_DAILY_WELLNESS,
  evaluateWellnessReadiness,
} from '../../utils/wellnessReadiness';
import { useAiCoachChat } from '../../hooks/useAiCoachChat';
import { notifyToast } from '../../utils/toast';

interface AiCoachChatSectionProps {
  user: User;
  goal: GoalId;
  level?: LevelType;
  profileWeightKg?: number;
  profileHeightCm?: number;
  profileWeeklyDays?: number;
  routines: SharedRoutineDoc[];
  workoutLogs: WorkoutLogDoc[];
  weeklyStreak: number;
  mealLogs: MealLogDoc[];
  waterLogs: WaterLogDoc[];
  nutritionTargets: MacroTargetsValues;
  initialPromptIntent?: AiCoachIntent | null;
  onAddMeal: (input: AddMealLogInput) => Promise<boolean>;
}

const SCALE_LABELS: Record<number, string> = {
  1: 'Çok Düşük',
  2: 'Düşük',
  3: 'Orta',
  4: 'İyi',
  5: 'Çok İyi',
};

const REVERSE_SCALE_LABELS: Record<number, string> = {
  1: 'Yok',
  2: 'Hafif',
  3: 'Orta',
  4: 'Yüksek',
  5: 'Çok Yüksek',
};

export default function AiCoachChatSection({
  user,
  goal,
  level = 'Orta',
  profileWeightKg,
  profileHeightCm,
  profileWeeklyDays,
  routines,
  workoutLogs,
  weeklyStreak,
  mealLogs,
  waterLogs,
  nutritionTargets,
  initialPromptIntent = null,
  onAddMeal,
}: AiCoachChatSectionProps) {
  const [wellness, setWellness] = useState<DailyWellnessReadiness>(
    DEFAULT_DAILY_WELLNESS
  );
  const [selectedRoutineId, setSelectedRoutineId] = useState<string>('');
  const [draftText, setDraftText] = useState('');
  const [loggedMealKeys, setLoggedMealKeys] = useState<Record<string, boolean>>({});
  const [savedDeloadKeys, setSavedDeloadKeys] = useState<Record<string, boolean>>({});
  const [mealBusyKey, setMealBusyKey] = useState<string | null>(null);
  const autoTriggeredIntentRef = useRef<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  const {
    messages,
    loading,
    sending,
    clearing,
    savingDeloadKey,
    error,
    quota,
    sendMessage,
    clearHistory,
    applyDeloadProposal,
  } = useAiCoachChat(user);

  const readiness = useMemo(() => evaluateWellnessReadiness(wellness), [wellness]);

  const contextPayload = useMemo(
    () =>
      buildWeeklyCoachContextPayload({
        workoutLogs,
        weeklyStreak,
        mealLogs,
        waterLogs,
        nutritionTargets,
        routines,
      }),
    [workoutLogs, weeklyStreak, mealLogs, waterLogs, nutritionTargets, routines]
  );

  useEffect(() => {
    if (!selectedRoutineId && routines.length > 0) {
      setSelectedRoutineId(routines[0].id);
    }
  }, [routines, selectedRoutineId]);

  useEffect(() => {
    if (
      messages.length > 0 &&
      typeof chatBottomRef.current?.scrollIntoView === 'function'
    ) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length]);

  const remainingCalories = Math.max(
    0,
    contextPayload.nutritionSummary.dailyCalorieTarget -
      contextPayload.nutritionSummary.todayCalories
  );
  const remainingProtein = Math.max(
    0,
    contextPayload.nutritionSummary.proteinTargetG -
      contextPayload.nutritionSummary.todayProteinG
  );

  const triggerCoachRequest = async (intent: AiCoachIntent, promptMessage: string) => {
    const activeTargetId = selectedRoutineId || routines[0]?.id;
    await sendMessage({
      message: promptMessage,
      intent,
      goal,
      level,
      profile: {
        weightKg: profileWeightKg,
        heightCm: profileHeightCm,
        weeklyDays: profileWeeklyDays,
      },
      wellness,
      weeklyWorkoutSummary: contextPayload.weeklyWorkoutSummary,
      nutritionSummary: contextPayload.nutritionSummary,
      activeRoutines: contextPayload.activeRoutines,
      targetRoutineId: activeTargetId,
    });
  };

  useEffect(() => {
    if (
      !initialPromptIntent ||
      autoTriggeredIntentRef.current === initialPromptIntent ||
      loading
    ) {
      return;
    }
    autoTriggeredIntentRef.current = initialPromptIntent;
    if (initialPromptIntent === 'what_to_eat') {
      void triggerCoachRequest(
        'what_to_eat',
        'Bugün kalan kalori ve protein hedefime göre ne yemeliyim?'
      );
    } else if (initialPromptIntent === 'weekly_summary') {
      void triggerCoachRequest(
        'weekly_summary',
        'Son 7 günlük antrenman ve beslenme özetimi çıkarıp önümüzdeki hafta için öneriler verir misin?'
      );
    } else if (initialPromptIntent === 'deload_plan') {
      void triggerCoachRequest(
        'deload_plan',
        'Güncel uyku ve enerji durumuma göre bugünkü antrenman planımı güvenli şekilde hafifletir misin?'
      );
    }
  }, [initialPromptIntent, loading]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftText.trim();
    if (!trimmed || sending) return;
    setDraftText('');

    // Doğal dil mesajından niyeti otomatik tahmin et
    const lower = trimmed.toLocaleLowerCase('tr-TR');
    let inferredIntent: AiCoachIntent = 'chat';
    if (/(ne yesem|öğün|ogun|yemek|akşam|kahvaltı|protein)/.test(lower)) {
      inferredIntent = 'what_to_eat';
    } else if (/(hafiflet|deload|uykusuz|yorgun|enerjim düşük|ağrı)/.test(lower)) {
      inferredIntent = 'deload_plan';
    } else if (/(haftalık|özet|ozet|son 7 gün|performans)/.test(lower)) {
      inferredIntent = 'weekly_summary';
    }

    await triggerCoachRequest(inferredIntent, trimmed);
  };

  const handleLogMealIdea = async (meal: AiCoachMealIdea, key: string) => {
    setMealBusyKey(key);
    try {
      const ok = await onAddMeal({
        mealType: meal.mealType,
        foodName: meal.title,
        portionLabel: meal.portionLabel,
        calories: meal.calories,
        proteinG: meal.proteinG,
        carbsG: meal.carbsG,
        fatG: meal.fatG,
        loggedDate: getTurkeyDateStr(),
        notes: 'AI Koç önerisinden eklendi',
      });
      if (ok) {
        setLoggedMealKeys((prev) => ({ ...prev, [key]: true }));
        notifyToast.success(`"${meal.title}" bugünkü öğünlerinize eklendi.`);
      }
    } finally {
      setMealBusyKey(null);
    }
  };

  const handleSaveDeload = async (proposal: AiCoachDeloadProposal, key: string) => {
    const source =
      routines.find((r) => r.id === proposal.targetRoutineId) ||
      routines.find((r) => r.id === selectedRoutineId) ||
      routines[0] ||
      null;
    const ok = await applyDeloadProposal(proposal, source, key);
    if (ok) {
      setSavedDeloadKeys((prev) => ({ ...prev, [key]: true }));
      notifyToast.success(
        `"${proposal.adaptedTitle}" taslak programlarınıza kaydedildi.`
      );
    }
  };

  return (
    <section
      id="ai-koc"
      className="mb-10 bg-[#1a1d20] border border-white/[0.08] rounded-xl p-6 space-y-6"
    >
      {/* Üst Başlık & Kota */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#94a3b8]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#00ff66]">
              <Bot className="w-4 h-4" />
              AI Koç Sohbeti
            </span>
            <span className="text-white/20" aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums">
              Son 7 gün: {contextPayload.weeklyWorkoutSummary.sessionsLast7Days} antrenman
            </span>
            <span className="text-white/20" aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums">
              Kalan: {remainingCalories} kcal / {remainingProtein}g protein
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[#e2e8f0] tracking-tight">
            Haftalık Özet, Öğün Rehberi & Uyku Bazlı Plan Ayarı
          </h2>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {quota && (
            <span className="text-xs text-[#94a3b8] tabular-nums whitespace-nowrap">
              Günlük AI hakkı: <strong className="text-[#e2e8f0]">{quota.remaining}/{quota.dailyLimit}</strong>
            </span>
          )}
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => void clearHistory()}
              disabled={clearing || sending}
              className="min-h-[40px] px-3 py-2 text-xs font-medium text-[#94a3b8] hover:text-red-300 bg-[#121416] border border-white/[0.08] rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Temizle</span>
            </button>
          )}
        </div>
      </div>

      {/* Günlük Uyku & Enerji Hazırlık Kontrolü */}
      <div className="bg-[#121416] border border-white/[0.06] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Moon className="w-4 h-4 text-[#00ff66] shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-[#e2e8f0]">
                Bugünkü Uyku & Enerji Durumun
              </h3>
              <p className="text-xs text-[#94a3b8]">
                {readiness.summary}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right tabular-nums">
              <div
                className="font-display text-2xl font-bold leading-none"
                style={{ color: readiness.accentColor }}
              >
                {readiness.score}/100
              </div>
              <div
                className="text-[11px] font-medium mt-0.5"
                style={{ color: readiness.accentColor }}
              >
                {readiness.label}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
          <label className="space-y-1.5 block">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#94a3b8]">Uyku Süresi</span>
              <span className="font-semibold text-[#e2e8f0] tabular-nums">
                {wellness.sleepHours} saat
              </span>
            </div>
            <input
              type="range"
              min={3}
              max={11}
              step={0.5}
              value={wellness.sleepHours}
              onChange={(e) =>
                setWellness((prev) => ({
                  ...prev,
                  sleepHours: Number(e.target.value),
                }))
              }
              aria-label="Uyku süresi"
              className="w-full accent-[#00ff66] cursor-pointer"
            />
          </label>

          <label className="space-y-1.5 block">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#94a3b8]">Enerji Seviyesi</span>
              <span className="font-semibold text-[#e2e8f0] tabular-nums">
                {wellness.energyLevel}/5 · {SCALE_LABELS[wellness.energyLevel]}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              step={1}
              value={wellness.energyLevel}
              onChange={(e) =>
                setWellness((prev) => ({
                  ...prev,
                  energyLevel: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
                }))
              }
              aria-label="Enerji seviyesi"
              className="w-full accent-[#00ff66] cursor-pointer"
            />
          </label>

          <label className="space-y-1.5 block">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#94a3b8]">Kas Ağrısı / Yorgunluk</span>
              <span className="font-semibold text-[#e2e8f0] tabular-nums">
                {wellness.sorenessLevel}/5 · {REVERSE_SCALE_LABELS[wellness.sorenessLevel]}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              step={1}
              value={wellness.sorenessLevel}
              onChange={(e) =>
                setWellness((prev) => ({
                  ...prev,
                  sorenessLevel: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
                }))
              }
              aria-label="Kas ağrısı seviyesi"
              className="w-full accent-[#f59e0b] cursor-pointer"
            />
          </label>

          <label className="space-y-1.5 block">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#94a3b8]">Stres Seviyesi</span>
              <span className="font-semibold text-[#e2e8f0] tabular-nums">
                {wellness.stressLevel}/5 · {REVERSE_SCALE_LABELS[wellness.stressLevel]}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              step={1}
              value={wellness.stressLevel}
              onChange={(e) =>
                setWellness((prev) => ({
                  ...prev,
                  stressLevel: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
                }))
              }
              aria-label="Stres seviyesi"
              className="w-full accent-[#38bdf8] cursor-pointer"
            />
          </label>
        </div>

        {/* Otomatik Hafifletme (Deload) Öneri Çubuğu */}
        {readiness.shouldAutoDeload && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-amber-500/20">
            <div className="flex items-center gap-2 text-xs text-amber-200">
              <BatteryLow className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Düşük toparlanma tespit edildi: aktif programını{' '}
                <strong className="tabular-nums">
                  ~%{readiness.recommendedIntensityReductionPct}
                </strong>{' '}
                hafifletebiliriz.
              </span>
            </div>
            <button
              type="button"
              disabled={sending}
              onClick={() =>
                void triggerCoachRequest(
                  'deload_plan',
                  `Uyku sürem ${wellness.sleepHours} saat, enerjim ${wellness.energyLevel}/5, kas ağrım ${wellness.sorenessLevel}/5. Aktif antrenman planımı bugüne özel otomatik hafifletir misin?`
                )
              }
              className="min-h-[40px] px-4 py-2 rounded-lg bg-amber-400 text-[#121416] text-xs font-bold hover:bg-amber-300 transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Planı Otomatik Hafiflet</span>
            </button>
          </div>
        )}
      </div>

      {/* Hızlı Koç Aksiyonları & Rutin Seçici */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={sending}
            onClick={() =>
              void triggerCoachRequest(
                'weekly_summary',
                'Son 7 günlük antrenman ve beslenme özetimi değerlendir; güçlü yönlerimi ve önümüzdeki hafta için 3 net aksiyonu yaz.'
              )
            }
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#121416] border border-white/[0.1] hover:border-[#00ff66] text-xs font-semibold text-[#e2e8f0] hover:text-[#00ff66] transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <CalendarRange className="w-3.5 h-3.5 text-[#00ff66]" />
            <span>Haftalık Özetim</span>
          </button>

          <button
            type="button"
            disabled={sending}
            onClick={() =>
              void triggerCoachRequest(
                'what_to_eat',
                `Bugün ne yesem? Kalan ${remainingCalories} kcal ve ${remainingProtein}g protein hedefime uygun pratik öğün önerileri verir misin?`
              )
            }
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#121416] border border-white/[0.1] hover:border-[#00ff66] text-xs font-semibold text-[#e2e8f0] hover:text-[#00ff66] transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Utensils className="w-3.5 h-3.5 text-[#00ff66]" />
            <span>Bugün Ne Yesem?</span>
          </button>

          <button
            type="button"
            disabled={sending}
            onClick={() =>
              void triggerCoachRequest(
                'deload_plan',
                `Uyku (${wellness.sleepHours} saat) ve enerji (${wellness.energyLevel}/5) durumuma göre seçili antrenman planımı bugün için güvenli biçimde hafifletir misin?`
              )
            }
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#121416] border border-white/[0.1] hover:border-amber-400 text-xs font-semibold text-[#e2e8f0] hover:text-amber-300 transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>Planı Hafiflet (Deload)</span>
          </button>

          <button
            type="button"
            disabled={sending}
            onClick={() =>
              void triggerCoachRequest(
                'chat',
                'Bugün omuz ağrım var, omuzu zorlamayan hangi alternatif egzersizleri yapabilirim?'
              )
            }
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#121416] border border-white/[0.1] hover:border-sky-400 text-xs font-semibold text-[#e2e8f0] hover:text-sky-300 transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            <span>Omuz Ağrım Var · Alternatif</span>
          </button>
        </div>

        {routines.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="ai-coach-routine-select" className="text-xs text-[#94a3b8] whitespace-nowrap">
              Hedef Program:
            </label>
            <select
              id="ai-coach-routine-select"
              value={selectedRoutineId}
              onChange={(e) => setSelectedRoutineId(e.target.value)}
              className="min-h-[40px] bg-[#121416] border border-white/[0.1] rounded-lg px-3 py-1.5 text-xs text-[#e2e8f0] max-w-[230px]"
            >
              {routines.slice(0, 5).map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Sohbet Akışı */}
      <div className="bg-[#121416] border border-white/[0.06] rounded-xl p-4 space-y-4 max-h-[460px] overflow-y-auto">
        {loading ? (
          <div className="py-10 text-center text-xs text-[#94a3b8]">
            Sohbet geçmişi yükleniyor...
          </div>
        ) : messages.length === 0 ? (
          <div className="py-8 px-4 text-center space-y-2">
            <p className="text-sm font-semibold text-[#e2e8f0]">
              Kişisel AI Koçun hazır
            </p>
            <p className="text-xs text-[#94a3b8] max-w-lg mx-auto leading-relaxed">
              Son 7 günlük antrenmanların, bugünkü kalori/makro durumun ve uyku-enerji
              verinle kişiselleştirilmiş yanıtlar alabilir; tek tıkla öğün ekleyebilir
              veya yorgun olduğun günlerde programını otomatik hafifletebilirsin.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[92%] sm:max-w-[82%] rounded-xl px-4 py-3 space-y-3 text-sm ${
                    isUser
                      ? 'bg-[#00ff66]/15 border border-[#00ff66]/30 text-[#e2e8f0]'
                      : 'bg-[#1a1d20] border border-white/[0.08] text-[#e2e8f0]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 text-[11px] text-[#94a3b8]">
                    <span className="font-semibold text-[#e2e8f0]">
                      {isUser ? 'Sen' : 'Akın Fitness AI Koç'}
                    </span>
                    {!isUser && typeof msg.readinessScore === 'number' && (
                      <span className="tabular-nums">
                        Hazırlık: {msg.readinessScore}/100
                      </span>
                    )}
                  </div>

                  <p className="leading-relaxed whitespace-pre-line text-[13.5px]">
                    {msg.text}
                  </p>

                  {/* Öne Çıkan Özet Maddeleri */}
                  {!isUser && msg.highlights && msg.highlights.length > 0 && (
                    <ul className="space-y-1.5 pt-2 border-t border-white/[0.06] text-xs text-[#cbd5e1]">
                      {msg.highlights.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-[#00ff66] font-bold">·</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Toparlanma Notu */}
                  {!isUser && msg.readinessAdvice && (
                    <p className="text-xs text-sky-300/90 pt-2 border-t border-white/[0.06]">
                      {msg.readinessAdvice}
                    </p>
                  )}

                  {/* Tek Tıkla Eklenebilir Öğün Önerileri */}
                  {!isUser && msg.mealIdeas && msg.mealIdeas.length > 0 && (
                    <div className="pt-2 border-t border-white/[0.08] space-y-2">
                      <div className="text-xs font-semibold text-[#00ff66]">
                        Önerilen Öğünler (Bugünkü Makrolara Göre)
                      </div>
                      <div className="divide-y divide-white/[0.06]">
                        {msg.mealIdeas.map((meal, idx) => {
                          const key = `${msg.id}_meal_${idx}`;
                          const isAdded = Boolean(loggedMealKeys[key]);
                          const isBusy = mealBusyKey === key;
                          return (
                            <div
                              key={key}
                              className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                            >
                              <div className="space-y-0.5 min-w-0">
                                <div className="text-xs font-semibold text-[#e2e8f0]">
                                  {meal.mealType} · {meal.title}
                                </div>
                                <div className="text-[11px] text-[#94a3b8]">
                                  {meal.portionLabel} — {meal.reason}
                                </div>
                                <div className="text-[11px] text-[#cbd5e1] tabular-nums font-mono">
                                  {meal.calories} kcal · P {meal.proteinG}g · K {meal.carbsG}g · Y {meal.fatG}g
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={isAdded || isBusy}
                                onClick={() => void handleLogMealIdea(meal, key)}
                                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap ${
                                  isAdded
                                    ? 'bg-[#00ff66]/15 text-[#00ff66] border border-[#00ff66]/30'
                                    : 'bg-[#121416] text-[#e2e8f0] border border-white/[0.12] hover:border-[#00ff66] hover:text-[#00ff66]'
                                }`}
                              >
                                {isAdded ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Eklendi</span>
                                  </>
                                ) : isBusy ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <>
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Bugüne Ekle</span>
                                  </>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Hafifletilmiş Plan (Deload) Önerisi */}
                  {!isUser && msg.deloadProposal && (
                    <div className="pt-3 border-t border-amber-500/25 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-semibold text-amber-300">
                            Hafifletilmiş Antrenman Planı (-%{msg.deloadProposal.intensityReductionPct} yoğunluk · {msg.deloadProposal.recommendedDurationMin} dk)
                          </div>
                          <div className="text-sm font-bold text-[#e2e8f0] mt-0.5">
                            {msg.deloadProposal.adaptedTitle}
                          </div>
                        </div>

                        {(() => {
                          const dKey = `${msg.id}_deload`;
                          const isSaved = Boolean(savedDeloadKeys[dKey]);
                          const isBusy = savingDeloadKey === dKey;
                          return (
                            <button
                              type="button"
                              disabled={isSaved || isBusy}
                              onClick={() =>
                                void handleSaveDeload(msg.deloadProposal!, dKey)
                              }
                              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                                isSaved
                                  ? 'bg-[#00ff66]/15 text-[#00ff66] border border-[#00ff66]/30'
                                  : 'bg-[#00ff66] text-[#121416] hover:bg-[#10b981]'
                              }`}
                            >
                              {isSaved ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Taslağa Kaydedildi</span>
                                </>
                              ) : isBusy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <>
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Hafifletilmiş Planı Kaydet</span>
                                </>
                              )}
                            </button>
                          );
                        })()}
                      </div>

                      <p className="text-xs text-[#94a3b8]">
                        {msg.deloadProposal.reason}
                      </p>

                      <ol className="list-decimal list-inside space-y-1 text-xs text-[#cbd5e1]">
                        {msg.deloadProposal.adaptedSteps.map((step, sIdx) => (
                          <li key={sIdx}>{step}</li>
                        ))}
                      </ol>

                      {msg.deloadProposal.recoveryTips.length > 0 && (
                        <div className="text-[11px] text-[#94a3b8] pt-1">
                          Toparlanma:{' '}
                          {msg.deloadProposal.recoveryTips.join(' · ')}
                        </div>
                      )}
                    </div>
                  )}

                  {!isUser && msg.disclaimer && (
                    <p className="text-[10.5px] text-[#64748b] pt-1">
                      {msg.disclaimer}
                    </p>
                  )}
                </div>
              </div>
            );
          })
        )}

        {sending && (
          <div className="flex justify-start">
            <div className="bg-[#1a1d20] border border-white/[0.08] rounded-xl px-4 py-3 text-xs text-[#94a3b8] inline-flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#00ff66]" />
              <span>AI Koç verilerini analiz edip yanıt hazırlıyor...</span>
            </div>
          </div>
        )}
        <div ref={chatBottomRef} />
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Mesaj Yazma Formu */}
      <form onSubmit={(e) => void handleFormSubmit(e)} className="flex gap-2.5">
        <input
          type="text"
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
          maxLength={600}
          disabled={sending || Boolean(quota?.isLimitReached)}
          placeholder="AI Koç'a sor... (ör. Bugün 5 saat uyudum, bacak gününü nasıl hafifleteyim?)"
          className="flex-1 min-h-[44px] bg-[#121416] border border-white/[0.1] rounded-lg px-4 py-2.5 text-sm text-[#e2e8f0] placeholder:text-[#64748b] focus:outline-none focus:border-[#00ff66]"
        />
        <button
          type="submit"
          disabled={sending || !draftText.trim() || Boolean(quota?.isLimitReached)}
          className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-bold hover:bg-[#10b981] transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          {sending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          <span>Gönder</span>
        </button>
      </form>
    </section>
  );
}
