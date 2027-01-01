import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ClassWaitlistDoc,
  GroupClassCategory,
  GroupClassDoc,
  GymCheckInDoc,
  GymDayOfWeek,
  LevelType,
} from '../types/fitness';
import { addDaysToDateStr, getTurkeyDateStr } from '../utils/membershipHelpers';
import { computeQrOccupancySnapshotFromCheckIns } from '../utils/liveOccupancyForecast';
import { recordGymCheckIn } from './membershipService';

export function sortWaitlistQueueFifo(entries: ClassWaitlistDoc[]): ClassWaitlistDoc[] {
  return [...entries].sort((a, b) => {
    const aSec = a.joinedAt?.seconds ?? Number.MAX_SAFE_INTEGER;
    const bSec = b.joinedAt?.seconds ?? Number.MAX_SAFE_INTEGER;
    if (aSec !== bSec) return aSec - bSec;
    return a.userId.localeCompare(b.userId);
  });
}

export function getWaitlistPosition(
  entries: ClassWaitlistDoc[],
  userId: string
): number | null {
  const active = sortWaitlistQueueFifo(
    entries.filter((e) => e.status === 'bekliyor' || e.status === 'kontenjan_açıldı')
  );
  const idx = active.findIndex((e) => e.userId === userId);
  return idx >= 0 ? idx + 1 : null;
}

export const DEFAULT_OCCUPANCY_MAX_CAPACITY = 80;

export function getOccupancyStatusMeta(currentCount: number, maxCapacity: number): {
  pct: number;
  label: 'Sakin' | 'Orta Yoğunluk' | 'Yoğun';
  accentColor: string;
  description: string;
} {
  const safeMax = Math.max(1, maxCapacity);
  const pct = Math.min(100, Math.round((Math.max(0, currentCount) / safeMax) * 100));
  if (pct < 45) {
    return {
      pct,
      label: 'Sakin',
      accentColor: '#00ff66',
      description: 'İstasyonlar müsait, beklemesiz antrenman zamanı.',
    };
  }
  if (pct < 80) {
    return {
      pct,
      label: 'Orta Yoğunluk',
      accentColor: '#38bdf8',
      description: 'Standart yoğunlukta dengeli salon akışı.',
    };
  }
  return {
    pct,
    label: 'Yoğun',
    accentColor: '#f59e0b',
    description: 'Popüler saat dilimi; serbest ağırlık alanlarında sıra olabilir.',
  };
}

export function buildDefaultWeeklyClasses(baseDate: string = getTurkeyDateStr()): Omit<
  GroupClassDoc,
  'id' | 'createdAt' | 'updatedAt'
>[] {
  return [
    {
      classId: 'cls_pilates_core',
      title: 'Mat Pilates & Core Stabilite',
      category: 'Pilates',
      instructorName: 'Selin Kaya',
      dayOfWeek: 'Pazartesi',
      classDate: addDaysToDateStr(baseDate, 0),
      startTime: '18:30',
      durationMin: 50,
      studioRoom: 'Stüdyo A · Zemin Kat',
      level: 'Başlangıç',
      capacity: 14,
      enrolledCount: 12,
      isActive: true,
      description: 'Duruş bozukluklarını düzelten, karın ve bel çevresini güçlendiren rehberli seans.',
    },
    {
      classId: 'cls_spinning_burn',
      title: 'Rhythm Spinning · Kardiyo Patlaması',
      category: 'Spinning',
      instructorName: 'Emre Demir',
      dayOfWeek: 'Salı',
      classDate: addDaysToDateStr(baseDate, 1),
      startTime: '19:15',
      durationMin: 45,
      studioRoom: 'Spinning Salonu',
      level: 'Orta',
      capacity: 18,
      enrolledCount: 0,
      isActive: true,
      description: 'Tempo değişimli yüksek kalori yakımlı bisiklet interval çalışması.',
    },
    {
      classId: 'cls_hiit_metcon',
      title: 'HIIT & Fonksiyonel Metcon',
      category: 'HIIT',
      instructorName: 'Caner Yılmaz',
      dayOfWeek: 'Çarşamba',
      classDate: addDaysToDateStr(baseDate, 2),
      startTime: '19:00',
      durationMin: 45,
      studioRoom: 'Fonksiyonel Alan',
      level: 'İleri',
      capacity: 16,
      enrolledCount: 16,
      isActive: true,
      description: 'Kettlebell, kürek ve vücut ağırlığı istasyonlarıyla tam vücut kondisyon.',
    },
    {
      classId: 'cls_mobility_yoga',
      title: 'Atletik Yoga & Esneklik',
      category: 'Yoga',
      instructorName: 'Zeynep Arslan',
      dayOfWeek: 'Perşembe',
      classDate: addDaysToDateStr(baseDate, 3),
      startTime: '18:00',
      durationMin: 60,
      studioRoom: 'Stüdyo B · Üst Kat',
      level: 'Başlangıç',
      capacity: 15,
      enrolledCount: 0,
      isActive: true,
      description: 'Eklem hareket açıklığını artıran nefes ve aktif toparlanma akışı.',
    },
    {
      classId: 'cls_strength_circuit',
      title: 'Total Body Kuvvet Devresi',
      category: 'Kuvvet',
      instructorName: 'Burak Şahin',
      dayOfWeek: 'Cuma',
      classDate: addDaysToDateStr(baseDate, 4),
      startTime: '18:30',
      durationMin: 55,
      studioRoom: 'Ana Ağırlık İstasyonu',
      level: 'Orta',
      capacity: 12,
      enrolledCount: 0,
      isActive: true,
      description: 'Temel itiş-çekiş ve bacak kalıplarıyla güvenli kuvvet artışı.',
    },
    {
      classId: 'cls_weekend_functional',
      title: 'Hafta Sonu Fonksiyonel Güç',
      category: 'Fonksiyonel',
      instructorName: 'Caner Yılmaz',
      dayOfWeek: 'Cumartesi',
      classDate: addDaysToDateStr(baseDate, 5),
      startTime: '11:00',
      durationMin: 50,
      studioRoom: 'Fonksiyonel Alan',
      level: 'Başlangıç',
      capacity: 16,
      enrolledCount: 16,
      isActive: true,
      description: 'Hafta sonuna enerjik başlangıç için koordinasyon ve çekirdek odaklı grup dersi.',
    },
  ];
}

export async function seedDefaultGroupClasses(): Promise<number> {
  const defaults = buildDefaultWeeklyClasses();
  const batch = writeBatch(db);
  for (const cls of defaults) {
    batch.set(doc(db, 'groupClasses', cls.classId), {
      ...cls,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
  return defaults.length;
}

export async function saveGroupClassAdmin(params: {
  classId?: string;
  title: string;
  category: GroupClassCategory;
  instructorName: string;
  dayOfWeek: GymDayOfWeek;
  classDate: string;
  startTime: string;
  durationMin: number;
  studioRoom: string;
  level: LevelType;
  capacity: number;
  enrolledCount?: number;
  isActive: boolean;
  description?: string;
}): Promise<string> {
  const isNew = !params.classId;
  const classId =
    params.classId || `cls_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `groupClasses/${classId}`;

  const safeCap = Math.max(1, Math.min(60, Math.round(params.capacity)));
  const safeEnrolled = Math.max(0, Math.min(safeCap, Math.round(params.enrolledCount ?? 0)));

  try {
    if (isNew) {
      await setDoc(doc(db, 'groupClasses', classId), {
        classId,
        title: params.title.trim().slice(0, 100),
        category: params.category,
        instructorName: params.instructorName.trim().slice(0, 100),
        dayOfWeek: params.dayOfWeek,
        classDate: params.classDate,
        startTime: params.startTime,
        durationMin: Math.max(15, Math.min(180, Math.round(params.durationMin))),
        studioRoom: params.studioRoom.trim().slice(0, 80),
        level: params.level,
        capacity: safeCap,
        enrolledCount: safeEnrolled,
        isActive: params.isActive,
        description: (params.description || '').trim().slice(0, 300),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'groupClasses', classId), {
        title: params.title.trim().slice(0, 100),
        category: params.category,
        instructorName: params.instructorName.trim().slice(0, 100),
        dayOfWeek: params.dayOfWeek,
        classDate: params.classDate,
        startTime: params.startTime,
        durationMin: Math.max(15, Math.min(180, Math.round(params.durationMin))),
        studioRoom: params.studioRoom.trim().slice(0, 80),
        level: params.level,
        capacity: safeCap,
        enrolledCount: safeEnrolled,
        isActive: params.isActive,
        description: (params.description || '').trim().slice(0, 300),
        updatedAt: serverTimestamp(),
      });
    }
    return classId;
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
    throw error;
  }
}

export async function deleteGroupClassAdmin(classId: string): Promise<void> {
  const path = `groupClasses/${classId}`;
  try {
    await deleteDoc(doc(db, 'groupClasses', classId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    throw error;
  }
}

export async function enrollInGroupClass(
  classItem: GroupClassDoc,
  user: User,
  memberName: string
): Promise<void> {
  if (!classItem.isActive) {
    throw new Error('Bu grup dersi şu an aktif değildir.');
  }
  if (classItem.enrolledCount >= classItem.capacity) {
    throw new Error('Bu grup dersinin kontenjanı dolmuştur.');
  }

  const batch = writeBatch(db);
  const bookingRef = doc(db, 'groupClasses', classItem.id, 'bookings', user.uid);
  const classRef = doc(db, 'groupClasses', classItem.id);

  batch.set(bookingRef, {
    classId: classItem.id,
    classTitle: classItem.title.slice(0, 100),
    userId: user.uid,
    memberName: memberName.trim().slice(0, 100) || 'Üye',
    status: 'kayıtlı',
    bookedAt: serverTimestamp(),
  });

  batch.update(classRef, {
    enrolledCount: classItem.enrolledCount + 1,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `groupClasses/${classItem.id}/bookings/${user.uid}`
    );
    throw error;
  }
}

export async function cancelGroupClassBooking(
  classItem: GroupClassDoc,
  userId: string,
  actorName: string = 'Akın Fitness Ders Programı'
): Promise<{ notifiedWaiterName?: string }> {
  // Boşalan kontenjan için yedek listesindeki ilk kişiyi kontrol et (FIFO)
  let nextWaiter: ClassWaitlistDoc | null = null;
  try {
    const waitlistSnap = await getDocs(
      query(collection(db, 'groupClasses', classItem.id, 'waitlist'), limit(60))
    );
    const entries: ClassWaitlistDoc[] = [];
    waitlistSnap.forEach((d) => {
      entries.push({
        id: d.id,
        ...(d.data() as Omit<ClassWaitlistDoc, 'id'>),
      });
    });
    const waitingFifo = sortWaitlistQueueFifo(entries).filter(
      (entry) => entry.status === 'bekliyor' && entry.userId !== userId
    );
    nextWaiter = waitingFifo[0] ?? null;
  } catch {
    // Yedek listesi okunamazsa yalnızca iptali gerçekleştir
    nextWaiter = null;
  }

  const batch = writeBatch(db);
  const bookingRef = doc(db, 'groupClasses', classItem.id, 'bookings', userId);
  const classRef = doc(db, 'groupClasses', classItem.id);

  batch.delete(bookingRef);
  batch.update(classRef, {
    enrolledCount: Math.max(0, classItem.enrolledCount - 1),
    updatedAt: serverTimestamp(),
  });

  if (nextWaiter) {
    const waiterRef = doc(
      db,
      'groupClasses',
      classItem.id,
      'waitlist',
      nextWaiter.userId
    );
    batch.update(waiterRef, {
      status: 'kontenjan_açıldı',
      notifiedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const notifId = `wl_${classItem.id.slice(0, 40)}_${Date.now()}`;
    const notifRef = doc(db, 'users', nextWaiter.userId, 'notifications', notifId);
    batch.set(notifRef, {
      userId: nextWaiter.userId,
      senderId: userId,
      senderName: actorName.trim().slice(0, 100) || 'Akın Fitness Ders Programı',
      type: 'class_waitlist',
      title: `Kontenjan Açıldı: ${classItem.title}`.slice(0, 120),
      message: `${classItem.dayOfWeek} ${classItem.startTime} (${classItem.studioRoom}) dersi için boş yer açıldı! Ders Programı sayfasından tek tıkla kaydınızı tamamlayabilirsiniz.`.slice(
        0,
        500
      ),
      actionView: 'classes',
      relatedId: classItem.id,
      isRead: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return { notifiedWaiterName: nextWaiter?.memberName };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `groupClasses/${classItem.id}/bookings/${userId}`
    );
    throw error;
  }
}

export async function joinClassWaitlist(
  classItem: GroupClassDoc,
  user: User,
  memberName: string
): Promise<void> {
  if (!classItem.isActive) {
    throw new Error('Bu grup dersi şu an aktif değildir.');
  }
  if (classItem.enrolledCount < classItem.capacity) {
    throw new Error('Bu derste boş kontenjan bulunuyor; doğrudan kayıt olabilirsiniz.');
  }

  const batch = writeBatch(db);
  const waitlistRef = doc(db, 'groupClasses', classItem.id, 'waitlist', user.uid);
  const classRef = doc(db, 'groupClasses', classItem.id);
  const currentWaitlistCount = Math.max(0, classItem.waitlistCount ?? 0);

  batch.set(waitlistRef, {
    classId: classItem.id,
    classTitle: classItem.title.slice(0, 100),
    userId: user.uid,
    memberName: memberName.trim().slice(0, 100) || 'Üye',
    status: 'bekliyor',
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.update(classRef, {
    waitlistCount: currentWaitlistCount + 1,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `groupClasses/${classItem.id}/waitlist/${user.uid}`
    );
    throw error;
  }
}

export async function leaveClassWaitlist(
  classItem: GroupClassDoc,
  userId: string
): Promise<void> {
  const batch = writeBatch(db);
  const waitlistRef = doc(db, 'groupClasses', classItem.id, 'waitlist', userId);
  const classRef = doc(db, 'groupClasses', classItem.id);
  const currentWaitlistCount = Math.max(1, classItem.waitlistCount ?? 1);

  batch.delete(waitlistRef);
  batch.update(classRef, {
    waitlistCount: Math.max(0, currentWaitlistCount - 1),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `groupClasses/${classItem.id}/waitlist/${userId}`
    );
    throw error;
  }
}

export async function claimWaitlistSpot(
  classItem: GroupClassDoc,
  user: User,
  memberName: string
): Promise<void> {
  if (!classItem.isActive) {
    throw new Error('Bu grup dersi şu an aktif değildir.');
  }
  if (classItem.enrolledCount >= classItem.capacity) {
    throw new Error('Kontenjan yeniden doldu; yedek sıranız korunuyor.');
  }

  const batch = writeBatch(db);
  const waitlistRef = doc(db, 'groupClasses', classItem.id, 'waitlist', user.uid);
  const bookingRef = doc(db, 'groupClasses', classItem.id, 'bookings', user.uid);
  const classRef = doc(db, 'groupClasses', classItem.id);
  const nextWaitlistCount = Math.max(0, (classItem.waitlistCount ?? 1) - 1);

  batch.delete(waitlistRef);
  batch.set(bookingRef, {
    classId: classItem.id,
    classTitle: classItem.title.slice(0, 100),
    userId: user.uid,
    memberName: memberName.trim().slice(0, 100) || 'Üye',
    status: 'kayıtlı',
    bookedAt: serverTimestamp(),
  });
  batch.update(classRef, {
    enrolledCount: classItem.enrolledCount + 1,
    waitlistCount: nextWaitlistCount,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `groupClasses/${classItem.id}/bookings/${user.uid}`
    );
    throw error;
  }
}

export async function notifyWaitlistMemberSpotOpen(params: {
  classItem: GroupClassDoc;
  waiter: ClassWaitlistDoc;
  actorUser: User;
  actorName: string;
}): Promise<void> {
  const { classItem, waiter, actorUser, actorName } = params;
  const batch = writeBatch(db);
  const waiterRef = doc(db, 'groupClasses', classItem.id, 'waitlist', waiter.userId);
  const notifId = `wl_${classItem.id.slice(0, 40)}_${Date.now()}`;
  const notifRef = doc(db, 'users', waiter.userId, 'notifications', notifId);

  batch.update(waiterRef, {
    status: 'kontenjan_açıldı',
    notifiedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(notifRef, {
    userId: waiter.userId,
    senderId: actorUser.uid,
    senderName: actorName.trim().slice(0, 100) || 'Akın Fitness Yönetimi',
    type: 'class_waitlist',
    title: `Kontenjan Açıldı: ${classItem.title}`.slice(0, 120),
    message: `${classItem.dayOfWeek} ${classItem.startTime} (${classItem.studioRoom}) grup dersi için yedek sıranız geldi. Hemen kaydınızı onaylayın!`.slice(
      0,
      500
    ),
    actionView: 'classes',
    relatedId: classItem.id,
    isRead: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `groupClasses/${classItem.id}/waitlist/${waiter.userId}`
    );
    throw error;
  }
}

export async function promoteWaitlistMemberAdmin(params: {
  classItem: GroupClassDoc;
  waiter: ClassWaitlistDoc;
  actorUser: User;
  actorName: string;
}): Promise<void> {
  const { classItem, waiter, actorUser, actorName } = params;
  if (classItem.enrolledCount >= classItem.capacity) {
    throw new Error('Terfi ettirmek için önce ders kapasitesini artırın veya boş kontenjan açın.');
  }

  const batch = writeBatch(db);
  const bookingRef = doc(db, 'groupClasses', classItem.id, 'bookings', waiter.userId);
  const waiterRef = doc(db, 'groupClasses', classItem.id, 'waitlist', waiter.userId);
  const classRef = doc(db, 'groupClasses', classItem.id);
  const notifId = `wlp_${classItem.id.slice(0, 36)}_${Date.now()}`;
  const notifRef = doc(db, 'users', waiter.userId, 'notifications', notifId);

  batch.set(bookingRef, {
    classId: classItem.id,
    classTitle: classItem.title.slice(0, 100),
    userId: waiter.userId,
    memberName: waiter.memberName.trim().slice(0, 100) || 'Üye',
    status: 'kayıtlı',
    bookedAt: serverTimestamp(),
  });
  batch.delete(waiterRef);
  batch.update(classRef, {
    enrolledCount: classItem.enrolledCount + 1,
    waitlistCount: Math.max(0, (classItem.waitlistCount ?? 1) - 1),
    updatedAt: serverTimestamp(),
  });
  batch.set(notifRef, {
    userId: waiter.userId,
    senderId: actorUser.uid,
    senderName: actorName.trim().slice(0, 100) || 'Akın Fitness Yönetimi',
    type: 'class_waitlist',
    title: `Yedekten Kesin Kayda Alındınız: ${classItem.title}`.slice(0, 120),
    message: `${classItem.dayOfWeek} ${classItem.startTime} (${classItem.studioRoom}) dersinde boşalan kontenjana sıranız gereği doğrudan kaydedildiniz.`.slice(
      0,
      500
    ),
    actionView: 'classes',
    relatedId: classItem.id,
    isRead: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `groupClasses/${classItem.id}/bookings/${waiter.userId}`
    );
    throw error;
  }
}

export async function notifyNextWaitersForOpenSpots(params: {
  classItem: GroupClassDoc;
  openSpots: number;
  actorUser: User;
  actorName: string;
}): Promise<number> {
  const { classItem, openSpots, actorUser, actorName } = params;
  if (openSpots <= 0) return 0;

  const snap = await getDocs(
    query(collection(db, 'groupClasses', classItem.id, 'waitlist'), limit(60))
  );
  const entries: ClassWaitlistDoc[] = [];
  snap.forEach((d) => {
    entries.push({
      id: d.id,
      ...(d.data() as Omit<ClassWaitlistDoc, 'id'>),
    });
  });

  const candidates = sortWaitlistQueueFifo(entries)
    .filter((e) => e.status === 'bekliyor')
    .slice(0, openSpots);

  for (const waiter of candidates) {
    await notifyWaitlistMemberSpotOpen({
      classItem,
      waiter,
      actorUser,
      actorName,
    });
  }
  return candidates.length;
}

export async function markClassBookingAttended(params: {
  classId: string;
  classTitle: string;
  memberId: string;
  memberName: string;
}): Promise<void> {
  const bookingPath = `groupClasses/${params.classId}/bookings/${params.memberId}`;
  try {
    await updateDoc(doc(db, 'groupClasses', params.classId, 'bookings', params.memberId), {
      status: 'katıldı',
      checkedInAt: serverTimestamp(),
    });
    await recordGymCheckIn({
      targetUserId: params.memberId,
      memberName: params.memberName,
      entryMethod: 'Yönetici Girişi',
      membershipStatus: 'aktif',
      relatedClassTitle: params.classTitle,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, bookingPath);
    throw error;
  }
}

export async function saveGymOccupancyAdmin(params: {
  currentCount: number;
  maxCapacity: number;
  peakHoursNote?: string;
  adminName: string;
}): Promise<void> {
  const safeMax = Math.max(10, Math.min(500, Math.round(params.maxCapacity)));
  const safeCurrent = Math.max(0, Math.min(safeMax, Math.round(params.currentCount)));
  const path = 'gymStatus/occupancy';
  try {
    await setDoc(
      doc(db, 'gymStatus', 'occupancy'),
      {
        currentCount: safeCurrent,
        maxCapacity: safeMax,
        sourceMode: 'manual',
        peakHoursNote: (params.peakHoursNote || '').trim().slice(0, 160),
        updatedBy: params.adminName.trim().slice(0, 100) || 'Yönetici',
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

export async function syncGymOccupancyFromQrCheckInsAdmin(params: {
  checkIns: GymCheckInDoc[];
  maxCapacity: number;
  peakHoursNote?: string;
  adminName: string;
}): Promise<{
  currentCount: number;
  todayQrCheckIns: number;
  totalHourlySamples: number;
}> {
  const safeMax = Math.max(10, Math.min(500, Math.round(params.maxCapacity || 80)));
  const snapshot = computeQrOccupancySnapshotFromCheckIns(params.checkIns, safeMax);
  const path = 'gymStatus/occupancy';
  const payload: Record<string, unknown> = {
    currentCount: snapshot.currentCount,
    maxCapacity: safeMax,
    todayDate: snapshot.todayDate,
    todayQrCheckIns: snapshot.todayQrCheckIns,
    activeQrSessions: snapshot.activeQrSessions,
    hourlyCounts: snapshot.hourlyCounts,
    sourceMode: 'qr_live',
    peakHoursNote: (params.peakHoursNote || '').trim().slice(0, 160),
    updatedBy: params.adminName.trim().slice(0, 100) || 'QR Canlı Senkron',
    updatedAt: serverTimestamp(),
  };
  if (snapshot.lastQrEventAt) {
    payload.lastQrEventAt = snapshot.lastQrEventAt;
  }

  try {
    await setDoc(doc(db, 'gymStatus', 'occupancy'), payload);
    const totalHourlySamples = Object.values(snapshot.hourlyCounts).reduce(
      (sum, v) => sum + v,
      0
    );
    return {
      currentCount: snapshot.currentCount,
      todayQrCheckIns: snapshot.todayQrCheckIns,
      totalHourlySamples,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

