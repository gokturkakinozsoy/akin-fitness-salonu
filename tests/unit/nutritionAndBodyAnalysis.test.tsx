import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  filterRecipesByDietAndAllergy,
  HEALTHY_RECIPES_CATALOG,
} from '../../src/data/healthyRecipes';
import {
  InbodyScanResponseSchema,
  MealPhotoInputSchema,
  sanitizeInbodyScanResult,
  sanitizeMealPhotoEstimate,
} from '../../api/_lib/aiSchemas';
import {
  parseHealthKitOrGoogleFitExport,
  parseInbodyCsvOrJson,
} from '../../src/utils/bodyHealthImporters';
import {
  computeWeeklyNutritionAnalytics,
  generateWeeklyNutritionReportPdfBytes,
} from '../../src/utils/weeklyNutritionReportPdf';
import type {
  MacroTargetsValues,
  WeeklyNutritionSummary,
} from '../../src/utils/nutritionHelpers';
import RecipeSuggestionsSection from '../../src/components/nutrition/RecipeSuggestionsSection';
import DietAllergyAndWaterReminderBar from '../../src/components/nutrition/DietAllergyAndWaterReminderBar';

describe('Diyet/Alerji Filtresi & Tarif Kataloğu', () => {
  it('vegan ve glutensiz filtrelerle yalnızca uyumlu tarifleri döner', () => {
    const filtered = filterRecipesByDietAndAllergy({
      recipes: HEALTHY_RECIPES_CATALOG,
      dietaryTags: ['vegan', 'glutensiz'],
      allergyNotes: '',
    });
    expect(filtered.length).toBeGreaterThan(0);
    for (const recipe of filtered) {
      expect(recipe.dietaryTags).toContain('vegan');
      expect(recipe.dietaryTags).toContain('glutensiz');
    }
  });

  it('özel alerji notunda belirtilen malzemeleri içeren tarifleri hariç tutar', () => {
    const allCount = HEALTHY_RECIPES_CATALOG.length;
    const withoutYulaf = filterRecipesByDietAndAllergy({
      recipes: HEALTHY_RECIPES_CATALOG,
      dietaryTags: [],
      allergyNotes: 'yulaf, somon',
    });
    expect(withoutYulaf.length).toBeLessThan(allCount);
    for (const recipe of withoutYulaf) {
      const joined = `${recipe.title} ${recipe.ingredients.join(' ')} ${recipe.allergens.join(' ')}`.toLocaleLowerCase('tr-TR');
      expect(joined.includes('yulaf')).toBe(false);
      expect(joined.includes('somon')).toBe(false);
    }
  });
});

describe('AI Öğün Fotoğrafı & InBody OCR Şemaları', () => {
  it('MealPhotoInputSchema geçerli sıkıştırılmış görsel yükünü kabul eder', () => {
    const parsed = MealPhotoInputSchema.safeParse({
      imageBase64: 'A'.repeat(240),
      mimeType: 'image/jpeg',
      extraNote: 'Izgara tavuk salata',
      dietaryTags: ['glutensiz', 'yuksek-protein'],
      allergyNotes: 'yer fıstığı',
    });
    expect(parsed.success).toBe(true);
  });

  it('sanitizeMealPhotoEstimate değerleri ve zorunlu uyarıyı doğrular', () => {
    const clean = sanitizeMealPhotoEstimate({
      foodName: 'Izgara Somon ve Kinoa',
      mealType: 'Akşam',
      portionLabel: '1 tabak (~350g)',
      calories: 560,
      proteinG: 43,
      carbsG: 38,
      fatG: 23,
      fiberG: 6,
      confidence: 'yüksek',
      detectedIngredients: ['Somon', 'Kinoa', 'Brokoli'],
      allergyWarnings: [],
      coachNote: 'Antrenman sonrası dengeli omega-3 ve protein kaynağı.',
      disclaimer: 'Kısa not',
    });
    expect(clean.calories).toBe(560);
    expect(clean.proteinG).toBe(43);
    expect(clean.detectedIngredients).toHaveLength(3);
    expect(clean.disclaimer.toLowerCase()).toContain('diyetisyen');
  });

  it('InbodyScanResponseSchema ve sanitizeInbodyScanResult InBody çıktısını doğrular', () => {
    const raw = InbodyScanResponseSchema.parse({
      deviceModel: 'InBody 270',
      measuredDate: '2026-12-20',
      weightKg: 78.4,
      bodyFatPct: 15.8,
      skeletalMuscleKg: 37.9,
      bodyWaterPct: 60.2,
      visceralFatLevel: 5,
      bmrKcal: 1845,
      bmi: 24.1,
      inbodyScore: 84,
      confidence: 'yüksek',
      summaryNote: 'Kas kütlesi dengeli, viseral yağ ideal aralıkta.',
    });
    const clean = sanitizeInbodyScanResult(raw);
    expect(clean.weightKg).toBe(78.4);
    expect(clean.skeletalMuscleKg).toBe(37.9);
    expect(clean.inbodyScore).toBe(84);
  });
});

describe('InBody / Tanita & Apple Health / Google Fit İçe Aktarıcılar', () => {
  it('InBody CSV dosyasını doğru alanlara ayrıştırır', () => {
    const csv = [
      'Test Date,Device,Weight,PBF,SMM,Visceral Fat,BMR,InBody Score',
      '2026-11-01,InBody 270,80.2,18.4,36.5,7,1810,79',
      '2026-12-01,Tanita MC-780,78.6,16.9,37.1,6,1835,83',
    ].join('\n');

    const records = parseInbodyCsvOrJson(csv, '2026-12-22');
    expect(records).toHaveLength(2);
    expect(records[0].source).toBe('inbody_csv');
    expect(records[0].weightKg).toBe(80.2);
    expect(records[0].bodyFatPct).toBe(18.4);
    expect(records[0].skeletalMuscleKg).toBe(36.5);
    expect(records[1].source).toBe('tanita_csv');
    expect(records[1].inbodyScore).toBe(83);
  });

  it('Apple Health export.xml adım ve uyku kayıtlarını günlük bazda toplar', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<HealthData>
  <Record type="HKQuantityTypeIdentifierStepCount" startDate="2026-12-20 09:00:00 +0300" endDate="2026-12-20 09:30:00 +0300" value="4200"/>
  <Record type="HKQuantityTypeIdentifierStepCount" startDate="2026-12-20 18:00:00 +0300" endDate="2026-12-20 18:45:00 +0300" value="5300"/>
  <Record type="HKCategoryTypeIdentifierSleepAnalysis" startDate="2026-12-19 23:00:00 +0300" endDate="2026-12-20 06:30:00 +0300" value="HKCategoryValueSleepAnalysisAsleepCore"/>
  <Record type="HKQuantityTypeIdentifierRestingHeartRate" startDate="2026-12-20 07:00:00 +0300" endDate="2026-12-20 07:01:00 +0300" value="58"/>
</HealthData>`;

    const records = parseHealthKitOrGoogleFitExport(xml, 'apple_health');
    expect(records).toHaveLength(1);
    expect(records[0].logDate).toBe('2026-12-20');
    expect(records[0].source).toBe('apple_health');
    expect(records[0].steps).toBe(9500);
    expect(records[0].sleepHours).toBe(7.5);
    expect(records[0].restingHeartRate).toBe(58);
  });

  it('Google Fit CSV dışa aktarımını doğru ayrıştırır', () => {
    const csv = [
      'Date,Step count,Calories (kcal),Distance (m),Sleep minutes,Average heart rate (bpm)',
      '2026-12-21,11240,540,8450,450,61',
    ].join('\n');

    const records = parseHealthKitOrGoogleFitExport(csv, 'google_fit');
    expect(records).toHaveLength(1);
    expect(records[0].steps).toBe(11240);
    expect(records[0].sleepHours).toBe(7.5);
    expect(records[0].distanceKm).toBe(8.45);
    expect(records[0].activeCalories).toBe(540);
  });
});

describe('Haftalık Beslenme Raporu & PDF Üretici', () => {
  const sampleTargets: MacroTargetsValues = {
    goal: 'kas-gelistirme',
    dailyCalorieTarget: 2400,
    proteinTargetG: 160,
    carbsTargetG: 260,
    fatTargetG: 75,
    waterTargetMl: 3000,
  };

  const sampleSummary: WeeklyNutritionSummary = {
    days: [
      {
        dateStr: '2026-12-16',
        shortDayLabel: 'Çar',
        calories: 2350,
        proteinG: 155,
        carbsG: 250,
        fatG: 72,
        waterMl: 2800,
        mealCount: 4,
        onCalorieTarget: true,
      },
      {
        dateStr: '2026-12-17',
        shortDayLabel: 'Per',
        calories: 2450,
        proteinG: 165,
        carbsG: 265,
        fatG: 76,
        waterMl: 3100,
        mealCount: 4,
        onCalorieTarget: true,
      },
    ],
    loggedDaysCount: 2,
    onTargetDaysCount: 2,
    avgCalories: 2400,
    avgProteinG: 160,
    avgCarbsG: 258,
    avgFatG: 74,
    totalWaterMl: 5900,
    avgWaterMl: 2950,
  };

  it('uyum yüzdelerini ve geçerli %PDF-1.4 rapor baytlarını üretir', () => {
    const analytics = computeWeeklyNutritionAnalytics(
      sampleSummary,
      sampleTargets
    );
    expect(analytics.calorieAdherencePct).toBe(100);
    expect(analytics.proteinAdherencePct).toBe(100);
    expect(analytics.overallScore).toBeGreaterThan(70);

    const pdfBytes = generateWeeklyNutritionReportPdfBytes({
      memberName: 'Akın Özsoy',
      summary: sampleSummary,
      targets: sampleTargets,
      dietaryTags: ['yuksek-protein'],
    });
    const header = String.fromCharCode(...pdfBytes.slice(0, 8));
    expect(header).toBe('%PDF-1.4');
    expect(pdfBytes.length).toBeGreaterThan(600);
  });
});

describe('Beslenme Yeni UI Bileşenleri', () => {
  it('RecipeSuggestionsSection filtreli tarifleri gösterir ve tek tıkla ekler', async () => {
    const onAddMeal = vi.fn().mockResolvedValue(true);
    const onShowToast = vi.fn();

    render(
      <RecipeSuggestionsSection
        selectedDate="2026-12-22"
        dietaryTags={['glutensiz']}
        allergyNotes=""
        saving={false}
        onAddMeal={onAddMeal}
        onShowToast={onShowToast}
      />
    );

    expect(screen.getByText('Sporcu Tarif Önerileri')).toBeTruthy();
    const addButtons = screen.getAllByText('Öğünüme Ekle');
    expect(addButtons.length).toBeGreaterThan(0);
    fireEvent.click(addButtons[0]);
    expect(onAddMeal).toHaveBeenCalledTimes(1);
  });

  it('DietAllergyAndWaterReminderBar etiket tıklamasıyla tercihleri kaydeder', async () => {
    const onSavePreferences = vi.fn().mockResolvedValue(true);

    render(
      <DietAllergyAndWaterReminderBar
        dietaryTags={[]}
        allergyNotes=""
        waterReminder={{
          enabled: false,
          intervalMin: 60,
          startHour: 8,
          endHour: 22,
        }}
        saving={false}
        notificationPermission="default"
        nextReminderLabel={null}
        onRequestNotificationPermission={vi.fn().mockResolvedValue('granted')}
        onTriggerTestReminder={vi.fn()}
        onSavePreferences={onSavePreferences}
      />
    );

    fireEvent.click(screen.getByText('Vegan'));
    expect(onSavePreferences).toHaveBeenCalledWith(
      expect.objectContaining({
        dietaryTags: ['vegan'],
      })
    );
  });
});
