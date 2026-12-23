// @vitest-environment jsdom
import React from 'react';
import { describe, expect, it, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import {
  computeNextHourOccupancyForecast,
  computeQrOccupancySnapshotFromCheckIns,
} from '../../src/utils/liveOccupancyForecast';
import {
  buildWeeklyCoachContextPayload,
  evaluateWellnessReadiness,
} from '../../src/utils/wellnessReadiness';
import {
  AiCoachChatInputSchema,
  AiCoachChatResponseSchema,
  sanitizeAiCoachChatResponse,
} from '../../api/_lib/aiSchemas';
import type {
  GroupClassDoc,
  GymCheckInDoc,
  GymOccupancyDoc,
  SharedRoutineDoc,
} from '../../src/types/fitness';

vi.mock('../../src/hooks/useAiCoachChat', () => ({
  useAiCoachChat: () => ({
    messages: [],
    loading: false,
    sending: false,
    savingDeloadKey: null,
    clearing: false,
    error: '',
    quota: { limit: 15, used: 2, remaining: 13 },
    sendMessage: vi.fn(async () => true),
    clearHistory: vi.fn(async () => undefined),
    applyDeloadProposal: vi.fn(async () => ({
      ok: true,
      routineId: 'deload_1',
      title: 'Hafifletilmiş Push',
    })),
  }),
}));

import AiCoachChatSection from '../../src/components/workouts/AiCoachChatSection';

afterEach(() => {
  cleanup();
});

describe('Canlı QR Salon Doluluğu & 1 Saatlik Tahmin', () => {
  it('gerçek QR giriş/çıkış kayıtlarından aktif kişi sayısını ve saatlik dağılımı doğru hesaplar', () => {
    // 2026-04-20 18:30 (UTC+3 => 15:30Z)
    const now = new Date('2026-04-20T15:30:00.000Z');
    const checkIns: GymCheckInDoc[] = [
      {
        id: 'ci_1',
        userId: 'u1',
        memberName: 'Üye 1',
        qrCode: 'AKIN-QR-U1',
        checkInDate: '2026-04-20',
        checkInTime: '17:50',
        entryMethod: 'QR Okuma',
        membershipStatus: 'aktif',
      },
      {
        id: 'ci_2',
        userId: 'u2',
        memberName: 'Üye 2',
        qrCode: 'AKIN-QR-U2',
        checkInDate: '2026-04-20',
        checkInTime: '18:10',
        entryMethod: 'QR Okuma',
        membershipStatus: 'aktif',
      },
      {
        // Çıkış yapmış => aktif sayılmamalı ama bugünkü QR girişine eklenmeli
        id: 'ci_3',
        userId: 'u3',
        memberName: 'Üye 3',
        qrCode: 'AKIN-QR-U3',
        checkInDate: '2026-04-20',
        checkInTime: '16:15',
        checkOutTime: '17:20',
        entryMethod: 'QR Okuma',
        membershipStatus: 'aktif',
      },
      {
        // 3 saatten eski açık oturum (11:00 -> 18:30 = 7.5 saat) => aktif oturuma dahil edilmemeli
        id: 'ci_4',
        userId: 'u4',
        memberName: 'Üye 4',
        qrCode: 'AKIN-QR-U4',
        checkInDate: '2026-04-20',
        checkInTime: '11:00',
        entryMethod: 'QR Okuma',
        membershipStatus: 'aktif',
      },
      {
        // Önceki gün kaydı => bugünkü girişe dahil edilmemeli ama saatlik histograma katkı vermeli
        id: 'ci_5',
        userId: 'u5',
        memberName: 'Üye 5',
        qrCode: 'AKIN-QR-U5',
        checkInDate: '2026-04-19',
        checkInTime: '18:05',
        entryMethod: 'QR Okuma',
        membershipStatus: 'aktif',
      },
    ];

    const snapshot = computeQrOccupancySnapshotFromCheckIns(checkIns, 80, now);
    expect(snapshot.todayDate).toBe('2026-04-20');
    expect(snapshot.currentCount).toBe(2);
    expect(snapshot.activeQrSessions).toBe(2);
    expect(snapshot.todayQrCheckIns).toBe(4);
    expect(snapshot.hourlyCounts['18']).toBe(2);
    expect(snapshot.hourlyCounts['17']).toBe(1);
    expect(snapshot.hourlyCounts['16']).toBe(1);
    expect(snapshot.lastQrEventAt).toBe('18:10');
  });

  it('"Şu an X kişi var, önümüzdeki 1 saat ..." başlığını ve yaklaşan grup dersi akışını üretir', () => {
    const now = new Date('2026-04-20T14:30:00.000Z'); // 17:30 TR
    const occupancy: GymOccupancyDoc = {
      currentCount: 54,
      maxCapacity: 80,
      todayDate: '2026-04-20',
      todayQrCheckIns: 92,
      activeQrSessions: 54,
      sourceMode: 'qr_live',
      hourlyCounts: {
        '08': 6,
        '10': 10,
        '12': 16,
        '14': 12,
        '16': 24,
        '17': 36,
        '18': 52,
        '19': 48,
      },
    };
    const upcomingClasses: GroupClassDoc[] = [
      {
        id: 'cls_1',
        classId: 'cls_1',
        title: 'HIIT & Kondisyon',
        category: 'HIIT',
        instructorName: 'Akın Koç',
        dayOfWeek: 'Pazartesi',
        classDate: '2026-04-20',
        startTime: '18:00',
        durationMin: 45,
        studioRoom: 'Ana Stüdyo',
        capacity: 20,
        enrolledCount: 18,
        level: 'Orta',
        isActive: true,
      },
    ];

    const forecast = computeNextHourOccupancyForecast(
      occupancy,
      upcomingClasses,
      now
    );
    expect(forecast.headlineText).toContain('Şu an 54 kişi var, önümüzdeki 1 saat');
    expect(forecast.nextHourLevel).toBe('yoğun');
    expect(forecast.upcomingClassCount).toBe(1);
    expect(forecast.upcomingClassInflow).toBe(18);
    expect(forecast.isQrLive).toBe(true);
    expect(forecast.hourlyBars.length).toBe(8);
  });
});

describe('AI Koç Hazırlık Skoru, Şemalar ve Arayüz', () => {
  it('uyku ve enerji düştüğünde otomatik plan hafifletme (deload) tetikler', () => {
    const fresh = evaluateWellnessReadiness({
      sleepHours: 8,
      sleepQuality: 5,
      energyLevel: 5,
      sorenessLevel: 1,
      stressLevel: 1,
    });
    expect(fresh.shouldAutoDeload).toBe(false);
    expect(fresh.level).toBe('yüksek');
    expect(fresh.recommendedIntensityReductionPct).toBe(0);

    const fatigued = evaluateWellnessReadiness({
      sleepHours: 4.5,
      sleepQuality: 2,
      energyLevel: 2,
      sorenessLevel: 4,
      stressLevel: 4,
    });
    expect(fatigued.shouldAutoDeload).toBe(true);
    expect(fatigued.level).toBe('hafiflet');
    expect(fatigued.recommendedIntensityReductionPct).toBeGreaterThanOrEqual(20);
  });

  it('AI koç sohbet giriş/çıkış şemalarını ve tıbbi uyarı sanitizer fonksiyonunu doğrular', () => {
    const parsedInput = AiCoachChatInputSchema.safeParse({
      intent: 'deload_plan',
      message: 'Bugün 5 saat uyudum, planımı hafifletir misin?',
      profile: { goal: 'kas-gelistirme', level: 'Orta', weeklyDays: 4 },
      wellness: {
        sleepHours: 5,
        sleepQuality: 2,
        energyLevel: 2,
        sorenessLevel: 4,
        stressLevel: 3,
      },
    });
    expect(parsedInput.success).toBe(true);

    const parsedOut = AiCoachChatResponseSchema.parse({
      reply:
        'Düşük uyku ve yorgunluk nedeniyle bugünkü itiş antrenmanının hacmini %30 azaltarak toparlanmanı koruyoruz.',
      highlights: ['Set hacmi %30 düşürüldü', 'Dinlenme araları 90 sn yapıldı'],
      deloadProposal: {
        originalTitle: 'Push Günü',
        adaptedTitle: 'Push Günü (Hafifletilmiş)',
        intensityReductionPct: 30,
        recommendedDurationMin: 35,
        reason: '5 saat uyku ve düşük enerji nedeniyle yüksek yorgunluk riski.',
        adaptedSteps: [
          'Chest Press: 2 set x 10 tekrar (RPE 6-7)',
          'Cable Fly: 2 set x 12 tekrar kontrollü tempo',
        ],
        recoveryTips: ['Antrenman sonrası 10 dk hafif yürüyüş ve esneme ekle.'],
      },
      disclaimer: 'Bu yanıt sadece genel spor bilgilendirmesi amaçlıdır.',
    });

    const sanitized = sanitizeAiCoachChatResponse(parsedOut);
    expect(sanitized.disclaimer.toLowerCase()).toContain('tıbbi tavsiye');
    expect(sanitized.deloadProposal?.intensityReductionPct).toBe(30);
  });

  it('haftalık antrenman ve beslenme bağlam özetini doğru hesaplar', () => {
    const ctx = buildWeeklyCoachContextPayload({
      workoutLogs: [
        {
          id: 'w1',
          userId: 'u1',
          routineTitle: 'Üst Vücut',
          category: 'Kuvvet',
          performedDate: '2026-04-20',
          durationMin: 50,
          completedSets: 14,
          weightKg: 40,
        },
      ],
      weeklyStreak: 3,
      mealLogs: [
        {
          id: 'm1',
          userId: 'u1',
          loggedDate: '2026-04-20',
          mealType: 'Kahvaltı',
          foodName: 'Yulaf & Yumurta',
          calories: 520,
          proteinG: 34,
          carbsG: 58,
          fatG: 14,
        },
      ],
      waterLogs: [
        {
          id: '2026-04-20',
          userId: 'u1',
          date: '2026-04-20',
          amountMl: 1750,
        },
      ],
      nutritionTargets: {
        goal: 'kas-gelistirme',
        dailyCalorieTarget: 2400,
        proteinTargetG: 160,
        carbsTargetG: 260,
        fatTargetG: 75,
        waterTargetMl: 2800,
      },
      routines: [],
      todayDate: '2026-04-20',
    });

    expect(ctx.weeklyWorkoutSummary.sessionsLast7Days).toBe(1);
    expect(ctx.nutritionSummary.todayCalories).toBe(520);
    expect(ctx.nutritionSummary.todayProteinG).toBe(34);
    expect(ctx.nutritionSummary.todayWaterMl).toBe(1750);
  });

  it('AiCoachChatSection hızlı aksiyon butonlarını gösterir ve uyku düşünce otomatik hafifletme uyarısı açar', () => {
    const mockRoutine: SharedRoutineDoc = {
      id: 'r1',
      userId: 'u1',
      authorName: 'Test Üye',
      title: 'Push Kuvvet',
      durationMin: 55,
      targetDays: 4,
      category: 'Kuvvet',
      goal: 'kas-gelistirme',
      equipments: ['Bench Press'],
      steps: ['Bench Press 4x8', 'Incline DB Press 3x10'],
      status: 'taslak',
    };

    render(
      <AiCoachChatSection
        user={{ uid: 'u1', displayName: 'Test Üye' } as never}
        goal="kas-gelistirme"
        routines={[mockRoutine]}
        workoutLogs={[]}
        weeklyStreak={2}
        mealLogs={[]}
        waterLogs={[]}
        nutritionTargets={{
          goal: 'kas-gelistirme',
          dailyCalorieTarget: 2400,
          proteinTargetG: 160,
          carbsTargetG: 260,
          fatTargetG: 75,
          waterTargetMl: 2600,
        }}
        onAddMeal={vi.fn(async () => true)}
      />
    );

    expect(screen.getByText('Haftalık Özetim')).toBeTruthy();
    expect(screen.getByText('Bugün Ne Yesem?')).toBeTruthy();

    // Uyku süresini 5 saate düşürünce otomatik hafifletme bandı açılmalı
    const sleepSlider = screen.getByLabelText(/Uyku süresi/i);
    fireEvent.change(sleepSlider, { target: { value: '5' } });
    expect(screen.getByText(/Hafifletme Önerilir/i)).toBeTruthy();
    expect(screen.getByText('Planı Otomatik Hafiflet')).toBeTruthy();
  });
});
