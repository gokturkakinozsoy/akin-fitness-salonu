import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { User } from 'firebase/auth';
import {
  getWaitlistPosition,
  sortWaitlistQueueFifo,
} from '../../src/services/gymClassService';
import {
  buildGoogleCalendarUrlForClass,
  buildGoogleCalendarUrlForTraining,
  buildOutlookCalendarUrlForTraining,
  buildTrainingAppointmentsScheduleIcs,
} from '../../src/utils/icsCalendar';
import { createCoachingAppointmentSnapshot } from '../../src/services/coachingChatService';
import type {
  ClassWaitlistDoc,
  CoachingMessageDoc,
  GroupClassDoc,
  TrainingAppointmentDoc,
} from '../../src/types/fitness';

const mockSendMessage = vi.fn().mockResolvedValue(true);
const mockShareAppointmentInChat = vi.fn().mockResolvedValue(true);
let mockMessages: CoachingMessageDoc[] = [];

vi.mock('../../src/hooks/useCoachingChat', () => ({
  useCoachingChat: () => ({
    thread: null,
    messages: mockMessages,
    unreadCount: 0,
    loading: false,
    sending: false,
    chatError: '',
    sendMessage: mockSendMessage,
    shareAppointmentInChat: mockShareAppointmentInChat,
    markAsRead: vi.fn(),
  }),
}));

import CoachingChatPanel from '../../src/components/coaching/CoachingChatPanel';

describe('Grup Dersi Yedek Listesi (FIFO) & Takvim Senkronizasyonu', () => {
  it('yedek listesini katılım zamanına göre FIFO sıralar ve doğru sıra numarasını hesaplar', () => {
    const entries: ClassWaitlistDoc[] = [
      {
        id: 'u3',
        classId: 'cls_hiit',
        classTitle: 'HIIT Metcon',
        userId: 'u3',
        memberName: 'Zeynep',
        status: 'bekliyor',
        joinedAt: { seconds: 300 },
      },
      {
        id: 'u1',
        classId: 'cls_hiit',
        classTitle: 'HIIT Metcon',
        userId: 'u1',
        memberName: 'Ahmet',
        status: 'kontenjan_açıldı',
        joinedAt: { seconds: 100 },
      },
      {
        id: 'u2',
        classId: 'cls_hiit',
        classTitle: 'HIIT Metcon',
        userId: 'u2',
        memberName: 'Selin',
        status: 'bekliyor',
        joinedAt: { seconds: 200 },
      },
    ];

    const sorted = sortWaitlistQueueFifo(entries);
    expect(sorted.map((e) => e.userId)).toEqual(['u1', 'u2', 'u3']);
    expect(getWaitlistPosition(entries, 'u1')).toBe(1);
    expect(getWaitlistPosition(entries, 'u2')).toBe(2);
    expect(getWaitlistPosition(entries, 'u3')).toBe(3);
    expect(getWaitlistPosition(entries, 'u999')).toBeNull();
  });

  it('1:1 randevu listesi için toplu .ics, Google Takvim ve Outlook bağlantıları üretir', () => {
    const appointments: TrainingAppointmentDoc[] = [
      {
        id: 'apt_1',
        memberId: 'm1',
        memberName: 'Ali Yılmaz',
        trainerId: 't1',
        trainerName: 'Caner Hoca',
        appointmentDate: '2026-08-10',
        appointmentTime: '18:30',
        timezone: 'Europe/Istanbul',
        durationMin: 60,
        focusArea: 'Üst Vücut Kuvvet',
        notes: 'Omuz mobilitesi ile başla',
        status: 'onaylandı',
        requestedBy: 'antrenor',
      },
      {
        id: 'apt_cancelled',
        memberId: 'm1',
        memberName: 'Ali Yılmaz',
        trainerId: 't1',
        trainerName: 'Caner Hoca',
        appointmentDate: '2026-08-12',
        appointmentTime: '19:00',
        timezone: 'Europe/Istanbul',
        durationMin: 45,
        focusArea: 'İptal Edilen Seans',
        status: 'iptal edildi',
        requestedBy: 'uye',
      },
    ];

    const batchIcs = buildTrainingAppointmentsScheduleIcs(appointments);
    expect(batchIcs).toBeTruthy();
    expect(batchIcs).toContain('BEGIN:VCALENDAR');
    expect(batchIcs).toContain('Üst Vücut Kuvvet');
    expect(batchIcs).not.toContain('İptal Edilen Seans');

    const googleUrl = buildGoogleCalendarUrlForTraining(appointments[0]);
    expect(googleUrl).toMatch(/^https:\/\/calendar\.google\.com\/calendar\/render\?/);
    expect(googleUrl).toContain('20260810T153000Z');
    expect(googleUrl).toContain('20260810T163000Z');

    const outlookUrl = buildOutlookCalendarUrlForTraining(appointments[0]);
    expect(outlookUrl).toMatch(/^https:\/\/outlook\.live\.com\/calendar\/0\/deeplink\/compose\?/);
    expect(outlookUrl).toContain('2026-08-10T15%3A30%3A00.000Z');
  });

  it('grup dersi için Google Takvim bağlantısı ve sohbet randevu anlık görüntüsü üretir', () => {
    const cls: GroupClassDoc = {
      id: 'cls_pilates',
      classId: 'cls_pilates',
      title: 'Mat Pilates',
      category: 'Pilates',
      instructorName: 'Selin Kaya',
      dayOfWeek: 'Pazartesi',
      classDate: '2026-08-10',
      startTime: '18:30',
      durationMin: 50,
      studioRoom: 'Stüdyo A',
      level: 'Başlangıç',
      capacity: 14,
      enrolledCount: 14,
      waitlistCount: 2,
      isActive: true,
    };

    const classGoogleUrl = buildGoogleCalendarUrlForClass(
      cls,
      new Date('2026-08-01T10:00:00Z')
    );
    expect(classGoogleUrl).toMatch(/^https:\/\/calendar\.google\.com\/calendar\/render\?/);
    expect(classGoogleUrl).toContain('Mat+Pilates');

    const snap = createCoachingAppointmentSnapshot({
      appointmentDate: '2026-08-10',
      appointmentTime: '18:30',
      durationMin: 60,
      focusArea: 'Squat Form Analizi',
      status: 'onaylandı',
    });
    expect(snap).toEqual({
      appointmentDate: '2026-08-10',
      appointmentTime: '18:30',
      durationMin: 60,
      focusArea: 'Squat Form Analizi',
      status: 'onaylandı',
    });
  });

  it('CoachingChatPanel canlı mesajları, randevu takvim kartını ve mesaj gönderimini çalıştırır', async () => {
    mockSendMessage.mockClear();
    mockShareAppointmentInChat.mockClear();
    mockMessages = [
      {
        id: 'm1',
        threadId: 'member_1',
        memberId: 'member_1',
        trainerId: 'trainer_1',
        senderId: 'trainer_1',
        senderName: 'Caner Hoca',
        senderRole: 'antrenor',
        text: 'Yarın 18:30 seansımız onaylandı, takvimine ekleyebilirsin.',
        messageType: 'appointment_sync',
        relatedAppointmentId: 'apt_1',
        appointmentSnapshot: {
          appointmentDate: '2026-08-10',
          appointmentTime: '18:30',
          durationMin: 60,
          focusArea: 'Üst Vücut Kuvvet',
          status: 'onaylandı',
        },
        createdAt: { seconds: 1750000000 },
      },
    ];

    const fakeUser = {
      uid: 'member_1',
      displayName: 'Ali Yılmaz',
      email: 'ali@example.com',
    } as User;

    const appointments: TrainingAppointmentDoc[] = [
      {
        id: 'apt_1',
        memberId: 'member_1',
        memberName: 'Ali Yılmaz',
        trainerId: 'trainer_1',
        trainerName: 'Caner Hoca',
        appointmentDate: '2026-08-10',
        appointmentTime: '18:30',
        timezone: 'Europe/Istanbul',
        durationMin: 60,
        focusArea: 'Üst Vücut Kuvvet',
        status: 'onaylandı',
        requestedBy: 'antrenor',
      },
    ];

    render(
      <CoachingChatPanel
        currentUser={fakeUser}
        memberId="member_1"
        memberName="Ali Yılmaz"
        trainerId="trainer_1"
        trainerName="Caner Hoca"
        viewerRole="kullanici"
        viewerName="Ali Yılmaz"
        appointments={appointments}
      />
    );

    expect(screen.getByText(/Canlı Sohbet · Caner Hoca/i)).toBeTruthy();
    expect(screen.getByText(/Üst Vücut Kuvvet/i)).toBeTruthy();
    const googleLink = screen.getByRole('link', { name: /Google Takvim/i });
    expect(googleLink.getAttribute('href')).toContain(
      'https://calendar.google.com/calendar/render?'
    );

    const input = screen.getByLabelText('Sohbet mesajı');
    fireEvent.change(input, { target: { value: 'Teşekkürler hocam, orada olacağım!' } });
    fireEvent.submit(input.closest('form')!);

    expect(mockSendMessage).toHaveBeenCalledWith('Teşekkürler hocam, orada olacağım!');
  });
});
