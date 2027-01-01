import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import GuestPassCard from '../../src/components/membership/GuestPassCard';
import MuscleHeatMapCard from '../../src/components/workouts/analytics/MuscleHeatMapCard';
import DailyGoalRingsCard from '../../src/components/nutrition/DailyGoalRingsCard';
import OfflineRoutineCacheBanner from '../../src/components/workouts/OfflineRoutineCacheBanner';
import type { SharedRoutineDoc, WorkoutLogDoc } from '../../src/types/fitness';

describe('GuestPassCard', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('creates a single-use guest trial pass and marks it used', () => {
    render(<GuestPassCard userId="test-user-1" />);

    const input = screen.getByPlaceholderText(/Misafirin adı soyadı/i);
    fireEvent.change(input, { target: { value: 'Ahmet Yılmaz' } });
    fireEvent.submit(input.closest('form')!);

    expect(screen.getByText('Ahmet Yılmaz')).toBeInTheDocument();
    expect(screen.getByText(/AKIN-MISAFIR-/)).toBeInTheDocument();
    expect(screen.getByText('Aktif')).toBeInTheDocument();

    const markUsedBtn = screen.getByRole('button', { name: 'Kullanıldı' });
    fireEvent.click(markUsedBtn);

    expect(screen.getByText('Kullanıldı')).toBeInTheDocument();
  });
});

describe('MuscleHeatMapCard', () => {
  it('aggregates last 7 days workout sets and volume by muscle group', () => {
    const today = new Date().toISOString().slice(0, 10);
    const logs: WorkoutLogDoc[] = [
      {
        id: 'w1',
        userId: 'u1',
        routineTitle: 'Bench Press',
        category: 'Kuvvet',
        muscleGroup: 'Göğüs',
        completedSets: 4,
        weightKg: 80,
        durationMin: 45,
        performedDate: today,
      },
      {
        id: 'w2',
        userId: 'u1',
        routineTitle: 'Squat',
        category: 'Kuvvet',
        muscleGroup: 'Bacak',
        completedSets: 5,
        weightKg: 100,
        durationMin: 50,
        performedDate: today,
      },
    ];

    render(<MuscleHeatMapCard logs={logs} />);

    expect(screen.getByText(/Göğüs \(4\)/)).toBeInTheDocument();
    expect(screen.getByText(/Bacak \(5\)/)).toBeInTheDocument();
    expect(screen.getByText('320')).toBeInTheDocument();
  });
});

describe('DailyGoalRingsCard', () => {
  it('renders calorie, protein, water rings and triggers quick water add', () => {
    let addedMl = 0;
    render(
      <DailyGoalRingsCard
        calories={1500}
        calorieTarget={2000}
        proteinG={105}
        proteinTargetG={140}
        waterMl={1250}
        waterTargetMl={2500}
        onQuickAddWater={(ml) => {
          addedMl += ml;
        }}
      />
    );

    expect(screen.getAllByText('%75')).toHaveLength(2);
    expect(screen.getByText('%50')).toBeInTheDocument();

    const addBtn = screen.getByRole('button', { name: /\+250 ml/i });
    fireEvent.click(addBtn);
    expect(addedMl).toBe(250);
  });
});

describe('OfflineRoutineCacheBanner', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('caches routines to localStorage and displays offline status', () => {
    const sampleRoutines: SharedRoutineDoc[] = [
      {
        id: 'r1',
        userId: 'u1',
        authorName: 'Test Üye',
        title: 'Push Day A',
        category: 'Kuvvet',
        targetDays: 3,
        equipments: ['Bench Press'],
        durationMin: 45,
        status: 'yayında',
        steps: ['Bench Press 4x10', 'Overhead Press 3x10'],
      },
    ];

    render(<OfflineRoutineCacheBanner userId="u1" routines={sampleRoutines} />);

    expect(
      screen.getByText(/1 antrenman programı cihaz önbelleğinde/i)
    ).toBeInTheDocument();

    const stored = JSON.parse(localStorage.getItem('akin_offline_routines_u1') || '[]');
    expect(stored).toHaveLength(1);
    expect(stored[0].title).toBe('Push Day A');
  });
});
