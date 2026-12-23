import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../src/i18n';

afterEach(() => {
  cleanup();
});
import WorkoutCompletionSummaryCard from '../../src/components/workouts/tools/WorkoutCompletionSummaryCard';
import ShareableSummaryModal from '../../src/components/workouts/ShareableSummaryModal';
import {
  buildPayrollCsv,
  calculateInclusiveDays,
  calculateMonthlyPayrollSummary,
  calculateShiftDurationHours,
} from '../../src/utils/staffPayrollHelpers';
import {
  buildInventorySalesCsv,
  computeInventorySummary,
} from '../../src/utils/inventoryHelpers';
import type {
  InventoryItemDoc,
  InventorySaleDoc,
  LockerRentalDoc,
  StaffPayrollDoc,
} from '../../src/types/fitness';

describe('Paylaşılabilir Story/PNG Kartları, Personel Bordrosu & Stok/Envanter', () => {
  it('vardiya saat süresini (gündüz ve gece aşımı dahil) ve izin gün sayısını doğru hesaplar', () => {
    expect(calculateShiftDurationHours('07:00', '15:00')).toBe(8);
    expect(calculateShiftDurationHours('09:30', '18:00')).toBe(8.5);
    expect(calculateShiftDurationHours('22:00', '06:00')).toBe(8);
    expect(calculateInclusiveDays('2026-05-01', '2026-05-01')).toBe(1);
    expect(calculateInclusiveDays('2026-05-01', '2026-05-05')).toBe(5);
  });

  it('aylık maaş, PT seans primi, saatlik ek ücret ve kesintilerden net bordroyu ve CSV raporunu üretir', () => {
    const calc = calculateMonthlyPayrollSummary({
      baseSalaryTry: 30000,
      workedHours: 10,
      hourlyRateTry: 250,
      ptSessionsCount: 16,
      ptCommissionPerSessionTry: 400,
      salesBonusTry: 2100,
      deductionsTry: 1000,
    });

    expect(calc.hourlyEarningsTry).toBe(2500);
    expect(calc.ptCommissionTotalTry).toBe(6400);
    expect(calc.grossTotalTry).toBe(41000);
    expect(calc.netTotalTry).toBe(40000);

    const sampleRecord: StaffPayrollDoc = {
      id: 'pay-1',
      staffId: 'trainer-1',
      staffName: 'Mert Koç',
      staffRole: 'antrenor',
      periodMonth: '2026-05',
      baseSalaryTry: 30000,
      workedHours: 10,
      hourlyRateTry: 250,
      ptSessionsCount: 16,
      ptCommissionPerSessionTry: 400,
      salesBonusTry: 2100,
      deductionsTry: 1000,
      netTotalTry: 40000,
      status: 'onaylandı',
      createdBy: 'admin-1',
    };

    const csv = buildPayrollCsv([sampleRecord]);
    expect(csv).toContain('Mert Koç');
    expect(csv).toContain('2026-05');
    expect(csv).toContain('40000');
  });

  it('stok kritik seviyesi, dolap/havlu zimmeti ve günlük/aylık satış KPI özetini hesaplar', () => {
    const items: InventoryItemDoc[] = [
      {
        id: 'it-1',
        sku: 'SUP-WHEY',
        name: 'Whey Protein 2 kg',
        category: 'supplement',
        unit: 'kutu',
        stockQty: 3,
        minStockAlert: 4,
        unitCostTry: 1400,
        salePriceTry: 2200,
        isActive: true,
      },
      {
        id: 'it-2',
        sku: 'DRK-ISO',
        name: 'İzotonik İçecek',
        category: 'icecek',
        unit: 'sise',
        stockQty: 20,
        minStockAlert: 5,
        unitCostTry: 25,
        salePriceTry: 50,
        isActive: true,
      },
    ];

    const lockers: LockerRentalDoc[] = [
      {
        id: 'lk-1',
        lockerNumber: 'E-01',
        zone: 'Erkek Soyunma',
        status: 'kullanımda',
        memberName: 'Ali Demir',
        towelIssued: true,
        keyDepositTry: 100,
      },
      {
        id: 'lk-2',
        lockerNumber: 'E-02',
        zone: 'Erkek Soyunma',
        status: 'müsait',
        towelIssued: false,
        keyDepositTry: 0,
      },
    ];

    const sales: InventorySaleDoc[] = [
      {
        id: 'sl-1',
        itemId: 'it-1',
        itemName: 'Whey Protein 2 kg',
        category: 'supplement',
        quantity: 1,
        unitPriceTry: 2200,
        totalAmountTry: 2200,
        paymentMethod: 'kart',
        soldBy: 'admin-1',
        soldByName: 'Akın Yönetici',
        saleDate: '2026-05-12',
      },
      {
        id: 'sl-2',
        itemId: 'it-2',
        itemName: 'İzotonik İçecek',
        category: 'icecek',
        quantity: 2,
        unitPriceTry: 50,
        totalAmountTry: 100,
        paymentMethod: 'nakit',
        soldBy: 'admin-1',
        soldByName: 'Akın Yönetici',
        saleDate: '2026-05-03',
      },
    ];

    const summary = computeInventorySummary(items, lockers, sales, '2026-05-12');
    expect(summary.totalSkuCount).toBe(2);
    expect(summary.lowStockCount).toBe(1);
    expect(summary.totalStockRetailValueTry).toBe(7600);
    expect(summary.occupiedLockersCount).toBe(1);
    expect(summary.issuedTowelsCount).toBe(1);
    expect(summary.todaySalesTotalTry).toBe(2200);
    expect(summary.monthSalesTotalTry).toBe(2300);

    const salesCsv = buildInventorySalesCsv(sales);
    expect(salesCsv).toContain('Whey Protein 2 kg');
    expect(salesCsv).toContain('2200');
  });

  it('WorkoutCompletionSummaryCard Story/Kare format ve 3 görsel tema arasında geçiş yapar', () => {
    const onClose = vi.fn();
    const { container } = render(
      <I18nextProvider i18n={i18n}>
        <WorkoutCompletionSummaryCard
          data={{
            title: 'Göğüs & Triceps Hipertrofi',
            category: 'Kuvvet',
            categoryLabel: 'Kuvvet',
            muscleGroup: 'gogus',
            muscleLabel: 'Göğüs',
            performedDate: '2026-05-12',
            durationMin: 55,
            completedSets: 16,
            totalVolumeKg: 9400,
            heaviestWeightKg: 90,
            bestEstimated1RM: 112.5,
            supersetCount: 1,
            dropsetCount: 1,
            weeklyStreak: 4,
            highlightLines: ['Bench Press 90 kg × 8'],
          }}
          onClose={onClose}
        />
      </I18nextProvider>
    );

    const card = container.querySelector('[data-format="story"]');
    expect(card).toBeTruthy();
    expect(card?.getAttribute('data-theme')).toBe('neon');

    fireEvent.click(screen.getByText('Şampiyon Altın'));
    expect(
      container.querySelector('[data-theme="gold"]')
    ).toBeTruthy();

    fireEvent.click(screen.getByText('Görseli Kopyala'));
    expect(screen.getByText('Göğüs & Triceps Hipertrofi')).toBeTruthy();
  });

  it('ShareableSummaryModal Story 9:16 ve Kare 1:1 formatları ile tema değiştiricisini sunar', () => {
    const onClose = vi.fn();
    const { container } = render(
      <I18nextProvider i18n={i18n}>
        <ShareableSummaryModal
          routine={{
            id: 'r-1',
            userId: 'u-1',
            authorName: 'Akın Sporcu',
            title: 'Üst Vücut Güç Protokolü',
            durationMin: 50,
            targetDays: 4,
            category: 'Kuvvet',
            goal: 'kas-gelistirme',
            equipments: ['Bench Press', 'Dumbbell Seti'],
            steps: ['Bench Press 4×8', 'Incline Dumbbell Press 3×10'],
            status: 'yayında',
          }}
          weeklyStreak={3}
          completedSessionsCount={12}
          onClose={onClose}
        />
      </I18nextProvider>
    );

    expect(container.querySelector('[data-format="story"]')).toBeTruthy();
    expect(screen.getByText('Story PNG İndir')).toBeTruthy();

    fireEvent.click(screen.getByText('Kare 1:1'));
    expect(container.querySelector('[data-format="square"]')).toBeTruthy();
    expect(screen.getByText('Kare PNG İndir')).toBeTruthy();

    fireEvent.click(screen.getByText('Gece Yarısı'));
    expect(container.querySelector('[data-theme="midnight"]')).toBeTruthy();
  });
});
