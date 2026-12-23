import type {
  DailyWellnessReadiness,
  MealLogDoc,
  SharedRoutineDoc,
  WaterLogDoc,
  WorkoutLogDoc,
} from '../types/fitness';
import { addDaysToDateStr, getTurkeyDateStr } from './membershipHelpers';
import type { MacroTargetsValues } from './nutritionHelpers';

export interface ReadinessAssessment {
  score: number;
  level: 'yüksek' | 'dengeli' | 'hafiflet';
  label: string;
  accentColor: string;
  shouldAutoDeload: boolean;
  recommendedIntensityReductionPct: number;
  summary: string;
}

export const DEFAULT_DAILY_WELLNESS: DailyWellnessReadiness = {
  sleepHours: 7,
  sleepQuality: 4,
  energyLevel: 4,
  sorenessLevel: 2,
  stressLevel: 2,
};

export function evaluateWellnessReadiness(
  wellness: DailyWellnessReadiness
): ReadinessAssessment {
  const safeSleep = Math.max(2, Math.min(14, Number(wellness.sleepHours) || 7));
  const sleepPts = Math.min(30, Math.max(0, ((safeSleep - 3.5) / 4.5) * 30));
  const qualityPts = ((wellness.sleepQuality - 1) / 4) * 20;
  const energyPts = ((wellness.energyLevel - 1) / 4) * 25;
  const sorenessPts = ((5 - wellness.sorenessLevel) / 4) * 15;
  const stressPts = ((5 - wellness.stressLevel) / 4) * 10;

  const score = Math.max(
    0,
    Math.min(100, Math.round(sleepPts + qualityPts + energyPts + sorenessPts + stressPts))
  );

  const lowSleep = safeSleep < 6;
  const lowEnergy = wellness.energyLevel <= 2;
  const highSoreness = wellness.sorenessLevel >= 4;
  const shouldAutoDeload = score < 60 || lowSleep || lowEnergy || highSoreness;

  if (score >= 76 && !shouldAutoDeload) {
    return {
      score,
      level: 'yüksek',
      label: 'Yüksek Hazırlık',
      accentColor: '#00ff66',
      shouldAutoDeload: false,
      recommendedIntensityReductionPct: 0,
      summary: 'Toparlanman güçlü; bugünkü planı tam tempoda uygulayabilirsin.',
    };
  }

  if (score >= 58 && !shouldAutoDeload) {
    return {
      score,
      level: 'dengeli',
      label: 'Dengeli',
      accentColor: '#38bdf8',
      shouldAutoDeload: false,
      recommendedIntensityReductionPct: 10,
      summary: 'Normal yoğunlukta çalışabilir, son setlerde formu önceliklendirebilirsin.',
    };
  }

  const reductionPct = score < 40 ? 40 : score < 52 ? 30 : 20;
  const triggers: string[] = [];
  if (lowSleep) triggers.push(`uyku (${safeSleep} sa)`);
  if (lowEnergy) triggers.push('düşük enerji');
  if (highSoreness) triggers.push('yüksek kas ağrısı');

  return {
    score,
    level: 'hafiflet',
    label: 'Hafifletme Önerilir',
    accentColor: '#f59e0b',
    shouldAutoDeload: true,
    recommendedIntensityReductionPct: reductionPct,
    summary:
      triggers.length > 0
        ? `${triggers.join(', ')} nedeniyle hacmi yaklaşık %${reductionPct} hafifletmek toparlanmanı hızlandırır.`
        : `Toparlanma skorun ${score}/100; bugünkü seansı %${reductionPct} hafifletmen önerilir.`,
  };
}

export function buildWeeklyCoachContextPayload(params: {
  workoutLogs: WorkoutLogDoc[];
  weeklyStreak: number;
  mealLogs: MealLogDoc[];
  waterLogs: WaterLogDoc[];
  nutritionTargets: MacroTargetsValues;
  routines: SharedRoutineDoc[];
  todayDate?: string;
}) {
  const today = params.todayDate || getTurkeyDateStr();
  const sevenDaysAgo = addDaysToDateStr(today, -6);

  const recentWorkouts = params.workoutLogs
    .filter((log) => log.performedDate >= sevenDaysAgo && log.performedDate <= today)
    .sort((a, b) => b.performedDate.localeCompare(a.performedDate));

  let totalMinutesLast7Days = 0;
  let totalSetsLast7Days = 0;
  let totalVolumeKgLast7Days = 0;

  for (const log of recentWorkouts) {
    const sets = Math.max(1, Number(log.completedSets) || 1);
    const weight = Math.max(0, Number(log.weightKg) || 0);
    const dur = Math.max(1, Number(log.durationMin) || 30);
    totalMinutesLast7Days += dur;
    totalSetsLast7Days += sets;
    totalVolumeKgLast7Days += sets * weight;
  }

  const todayMeals = params.mealLogs.filter((m) => m.loggedDate === today);
  const todayCalories = todayMeals.reduce((s, m) => s + (Number(m.calories) || 0), 0);
  const todayProteinG = todayMeals.reduce((s, m) => s + (Number(m.proteinG) || 0), 0);
  const todayCarbsG = todayMeals.reduce((s, m) => s + (Number(m.carbsG) || 0), 0);
  const todayFatG = todayMeals.reduce((s, m) => s + (Number(m.fatG) || 0), 0);

  const todayWater =
    params.waterLogs.find((w) => w.date === today)?.amountMl ?? 0;

  // Son 7 gün beslenme ortalamaları
  const dayBuckets = new Map<string, { cal: number; pro: number }>();
  for (const meal of params.mealLogs) {
    if (meal.loggedDate < sevenDaysAgo || meal.loggedDate > today) continue;
    const prev = dayBuckets.get(meal.loggedDate) || { cal: 0, pro: 0 };
    prev.cal += Number(meal.calories) || 0;
    prev.pro += Number(meal.proteinG) || 0;
    dayBuckets.set(meal.loggedDate, prev);
  }
  const weeklyLoggedDays = dayBuckets.size;
  let sumCal = 0;
  let sumPro = 0;
  for (const bucket of dayBuckets.values()) {
    sumCal += bucket.cal;
    sumPro += bucket.pro;
  }

  const recentWaters = params.waterLogs.filter(
    (w) => w.date >= sevenDaysAgo && w.date <= today && (Number(w.amountMl) || 0) > 0
  );
  const weeklyAvgWaterMl =
    recentWaters.length > 0
      ? Math.round(
          recentWaters.reduce((s, w) => s + (Number(w.amountMl) || 0), 0) /
            recentWaters.length
        )
      : 0;

  return {
    weeklyWorkoutSummary: {
      sessionsLast7Days: recentWorkouts.length,
      totalMinutesLast7Days,
      totalSetsLast7Days,
      totalVolumeKgLast7Days: Math.round(totalVolumeKgLast7Days),
      weeklyStreak: Math.max(0, Math.round(params.weeklyStreak || 0)),
      recentSessions: recentWorkouts.slice(0, 8).map((w) => ({
        date: w.performedDate,
        title: w.routineTitle.slice(0, 100),
        category: w.category,
        muscleGroup: w.muscleGroup,
        sets: Math.max(1, Math.round(w.completedSets || 1)),
        weightKg: Math.max(0, Math.round(w.weightKg || 0)),
        durationMin: Math.max(1, Math.round(w.durationMin || 30)),
      })),
    },
    nutritionSummary: {
      dailyCalorieTarget: Math.round(params.nutritionTargets.dailyCalorieTarget),
      proteinTargetG: Math.round(params.nutritionTargets.proteinTargetG),
      carbsTargetG: Math.round(params.nutritionTargets.carbsTargetG),
      fatTargetG: Math.round(params.nutritionTargets.fatTargetG),
      waterTargetMl: Math.round(params.nutritionTargets.waterTargetMl),
      todayCalories: Math.round(todayCalories),
      todayProteinG: Math.round(todayProteinG),
      todayCarbsG: Math.round(todayCarbsG),
      todayFatG: Math.round(todayFatG),
      todayWaterMl: Math.round(todayWater),
      weeklyAvgCalories:
        weeklyLoggedDays > 0 ? Math.round(sumCal / weeklyLoggedDays) : 0,
      weeklyAvgProteinG:
        weeklyLoggedDays > 0 ? Math.round(sumPro / weeklyLoggedDays) : 0,
      weeklyAvgWaterMl,
      weeklyLoggedDays,
      todayMealNames: todayMeals.slice(0, 8).map((m) => `${m.mealType}: ${m.foodName}`),
    },
    activeRoutines: params.routines.slice(0, 5).map((r) => ({
      id: r.id,
      title: r.title.slice(0, 120),
      category: r.category,
      durationMin: Math.max(15, Math.min(180, Math.round(r.durationMin || 45))),
      targetDays: Math.max(1, Math.min(7, Math.round(r.targetDays || 3))),
      steps: (r.steps || []).slice(0, 10),
    })),
  };
}
