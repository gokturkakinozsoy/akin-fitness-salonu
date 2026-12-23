import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  collectionGroup,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';
import type {
  ClassBookingDoc,
  ClassWaitlistDoc,
  GroupClassDoc,
  GymOccupancyDoc,
} from '../types/fitness';
import {
  buildDefaultWeeklyClasses,
  cancelGroupClassBooking,
  claimWaitlistSpot,
  DEFAULT_OCCUPANCY_MAX_CAPACITY,
  enrollInGroupClass,
  getOccupancyStatusMeta,
  getWaitlistPosition,
  joinClassWaitlist,
  leaveClassWaitlist,
} from '../services/gymClassService';
import {
  useFirestoreCollectionQuery,
  useFirestoreDocumentQuery,
} from './useFirestoreSubscriptionQuery';

const DEFAULT_OCCUPANCY: GymOccupancyDoc = {
  currentCount: 0,
  maxCapacity: DEFAULT_OCCUPANCY_MAX_CAPACITY,
  peakHoursNote: 'Hafta içi 18:00–21:00 saatleri arası yoğunluk artışı beklenir.',
};

export function useGymClassesAndOccupancy(
  currentUser: User | null,
  options?: { includeInactive?: boolean }
) {
  const includeInactive = Boolean(options?.includeInactive);
  const uid = currentUser?.uid ?? 'anon';
  const [busyClassId, setBusyClassId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  const { data: occupancy, isLoading: occupancyLoading } =
    useFirestoreDocumentQuery<GymOccupancyDoc>({
      queryKey: ['gymOccupancy'],
      firestorePath: 'gymStatus/occupancy',
      initialData: DEFAULT_OCCUPANCY,
      silentError: true,
      buildRef: () => doc(db, 'gymStatus', 'occupancy'),
      mapSnapshot: (docSnap) => {
        if (!docSnap.exists()) return DEFAULT_OCCUPANCY;
        const data = docSnap.data() as GymOccupancyDoc;
        return {
          currentCount: Math.max(0, Number(data.currentCount) || 0),
          maxCapacity: Math.max(
            10,
            Number(data.maxCapacity) || DEFAULT_OCCUPANCY_MAX_CAPACITY
          ),
          todayDate: data.todayDate,
          todayQrCheckIns:
            typeof data.todayQrCheckIns === 'number'
              ? Math.max(0, data.todayQrCheckIns)
              : undefined,
          activeQrSessions:
            typeof data.activeQrSessions === 'number'
              ? Math.max(0, data.activeQrSessions)
              : undefined,
          hourlyCounts: data.hourlyCounts,
          lastQrEventAt: data.lastQrEventAt,
          sourceMode: data.sourceMode,
          peakHoursNote: data.peakHoursNote || DEFAULT_OCCUPANCY.peakHoursNote,
          updatedBy: data.updatedBy,
          updatedAt: data.updatedAt,
        };
      },
    });
  const occupancyLoaded = !occupancyLoading;

  const { data: remoteClasses, isLoading: classesLoading } =
    useFirestoreCollectionQuery<GroupClassDoc>({
      queryKey: ['groupClasses', includeInactive ? 'all' : 'active'],
      firestorePath: 'groupClasses',
      initialData: [],
      buildQuery: () =>
        includeInactive
          ? query(collection(db, 'groupClasses'), limit(60))
          : query(
              collection(db, 'groupClasses'),
              where('isActive', '==', true),
              limit(60)
            ),
      mapSnapshot: (snapshot) => {
        const list: GroupClassDoc[] = [];
        snapshot.forEach((docSnap) => {
          list.push({
            id: docSnap.id,
            ...(docSnap.data() as Omit<GroupClassDoc, 'id'>),
          });
        });
        list.sort((a, b) => {
          if (a.classDate !== b.classDate) {
            return a.classDate.localeCompare(b.classDate);
          }
          return (a.startTime || '').localeCompare(b.startTime || '');
        });
        return list;
      },
    });

  const { data: myBookings, isLoading: bookingsLoading } =
    useFirestoreCollectionQuery<ClassBookingDoc>({
      queryKey: ['classBookings', uid],
      firestorePath: 'bookings',
      enabled: Boolean(currentUser),
      initialData: [],
      silentError: true,
      buildQuery: () =>
        query(
          collectionGroup(db, 'bookings'),
          where('userId', '==', uid),
          limit(50)
        ),
      mapSnapshot: (snapshot) => {
        const list: ClassBookingDoc[] = [];
        snapshot.forEach((docSnap) => {
          list.push({
            id: docSnap.id,
            ...(docSnap.data() as Omit<ClassBookingDoc, 'id'>),
          });
        });
        return list;
      },
    });

  const isPreviewMode = !classesLoading && remoteClasses.length === 0;

  const classes = useMemo<GroupClassDoc[]>(() => {
    if (remoteClasses.length > 0) return remoteClasses;
    if (classesLoading || includeInactive) return [];
    return buildDefaultWeeklyClasses().map((item) => ({
      id: item.classId,
      ...item,
    }));
  }, [remoteClasses, classesLoading, includeInactive]);

  const bookingByClassId = useMemo(() => {
    const map = new Map<string, ClassBookingDoc>();
    for (const b of myBookings) {
      map.set(b.classId, b);
    }
    return map;
  }, [myBookings]);

  // Kullanıcının aktif yedek listesi kayıtları (herhangi bir bileşik indeks gerektirmeden doğrudan belge dinleyicileriyle)
  const [waitlistByClassIdMap, setWaitlistByClassIdMap] = useState<
    Record<string, ClassWaitlistDoc>
  >({});
  const [waitlistPositionMap, setWaitlistPositionMap] = useState<
    Record<string, number>
  >({});

  const remoteClassIdsKey = useMemo(
    () => remoteClasses.map((c) => c.id).join('|'),
    [remoteClasses]
  );

  useEffect(() => {
    if (!currentUser || remoteClasses.length === 0) {
      setWaitlistByClassIdMap({});
      return;
    }

    const unsubs: Array<() => void> = [];
    for (const cls of remoteClasses) {
      const ref = doc(db, 'groupClasses', cls.id, 'waitlist', currentUser.uid);
      const unsub = onSnapshot(
        ref,
        (snap) => {
          setWaitlistByClassIdMap((prev) => {
            if (!snap.exists()) {
              if (!(cls.id in prev)) return prev;
              const next = { ...prev };
              delete next[cls.id];
              return next;
            }
            return {
              ...prev,
              [cls.id]: {
                id: snap.id,
                ...(snap.data() as Omit<ClassWaitlistDoc, 'id'>),
              },
            };
          });
        },
        () => {
          // Sessiz hata toleransı
        }
      );
      unsubs.push(unsub);
    }

    return () => {
      for (const unsub of unsubs) {
        unsub();
      }
    };
  }, [currentUser, remoteClassIdsKey]);

  const myWaitlistClassIdsKey = useMemo(
    () => Object.keys(waitlistByClassIdMap).sort().join('|'),
    [waitlistByClassIdMap]
  );

  // Kullanıcının yedekte olduğu derslerde gerçek zamanlı FIFO sıra numarasını hesapla (#1, #2...)
  useEffect(() => {
    if (!currentUser || !myWaitlistClassIdsKey) {
      setWaitlistPositionMap({});
      return;
    }

    const classIds = myWaitlistClassIdsKey.split('|').filter(Boolean);
    const unsubs: Array<() => void> = [];

    for (const classId of classIds) {
      const q = query(collection(db, 'groupClasses', classId, 'waitlist'), limit(60));
      const unsub = onSnapshot(
        q,
        (snap) => {
          const entries: ClassWaitlistDoc[] = [];
          snap.forEach((d) => {
            entries.push({
              id: d.id,
              ...(d.data() as Omit<ClassWaitlistDoc, 'id'>),
            });
          });
          const pos = getWaitlistPosition(entries, currentUser.uid);
          setWaitlistPositionMap((prev) => {
            if (pos === null) {
              if (!(classId in prev)) return prev;
              const next = { ...prev };
              delete next[classId];
              return next;
            }
            if (prev[classId] === pos) return prev;
            return { ...prev, [classId]: pos };
          });
        },
        () => {
          // Sessiz hata toleransı
        }
      );
      unsubs.push(unsub);
    }

    return () => {
      for (const unsub of unsubs) {
        unsub();
      }
    };
  }, [currentUser, myWaitlistClassIdsKey]);

  const myWaitlistEntries = useMemo<ClassWaitlistDoc[]>(
    () => Object.values(waitlistByClassIdMap),
    [waitlistByClassIdMap]
  );

  const waitlistByClassId = useMemo(() => {
    const map = new Map<string, ClassWaitlistDoc>();
    for (const item of myWaitlistEntries) {
      map.set(item.classId, item);
    }
    return map;
  }, [myWaitlistEntries]);

  const occupancyMeta = useMemo(
    () => getOccupancyStatusMeta(occupancy.currentCount, occupancy.maxCapacity),
    [occupancy.currentCount, occupancy.maxCapacity]
  );

  const handleEnroll = async (classItem: GroupClassDoc): Promise<boolean> => {
    setActionError('');
    if (!currentUser) {
      setActionError('Grup dersine kayıt olmak için giriş yapmalısınız.');
      return false;
    }
    if (isPreviewMode) {
      setActionError(
        'Bu örnek ders henüz yönetici tarafından aktif takvime eklenmedi.'
      );
      return false;
    }
    setBusyClassId(classItem.id);
    try {
      const memberName =
        currentUser.displayName || currentUser.email?.split('@')[0] || 'Üye';
      await enrollInGroupClass(classItem, currentUser, memberName);
      return true;
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Grup dersine kayıt yapılırken bir hata oluştu.'
      );
      return false;
    } finally {
      setBusyClassId(null);
    }
  };

  const handleCancelBooking = async (
    classItem: GroupClassDoc
  ): Promise<{ ok: boolean; notifiedWaiterName?: string }> => {
    setActionError('');
    if (!currentUser) return { ok: false };
    setBusyClassId(classItem.id);
    try {
      const actorName =
        currentUser.displayName || currentUser.email?.split('@')[0] || 'Üye';
      const result = await cancelGroupClassBooking(
        classItem,
        currentUser.uid,
        actorName
      );
      return { ok: true, notifiedWaiterName: result.notifiedWaiterName };
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Rezervasyon iptal edilirken bir hata oluştu.'
      );
      return { ok: false };
    } finally {
      setBusyClassId(null);
    }
  };

  const handleJoinWaitlist = async (classItem: GroupClassDoc): Promise<boolean> => {
    setActionError('');
    if (!currentUser) {
      setActionError('Yedek listesine katılmak için giriş yapmalısınız.');
      return false;
    }
    if (isPreviewMode) {
      setActionError(
        'Bu örnek ders henüz yönetici tarafından aktif takvime eklenmedi.'
      );
      return false;
    }
    setBusyClassId(classItem.id);
    try {
      const memberName =
        currentUser.displayName || currentUser.email?.split('@')[0] || 'Üye';
      await joinClassWaitlist(classItem, currentUser, memberName);
      return true;
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Yedek listesine katılırken bir hata oluştu.'
      );
      return false;
    } finally {
      setBusyClassId(null);
    }
  };

  const handleLeaveWaitlist = async (classItem: GroupClassDoc): Promise<boolean> => {
    setActionError('');
    if (!currentUser) return false;
    setBusyClassId(classItem.id);
    try {
      await leaveClassWaitlist(classItem, currentUser.uid);
      return true;
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Yedek listesinden çıkılırken bir hata oluştu.'
      );
      return false;
    } finally {
      setBusyClassId(null);
    }
  };

  const handleClaimWaitlistSpot = async (
    classItem: GroupClassDoc
  ): Promise<boolean> => {
    setActionError('');
    if (!currentUser) return false;
    setBusyClassId(classItem.id);
    try {
      const memberName =
        currentUser.displayName || currentUser.email?.split('@')[0] || 'Üye';
      await claimWaitlistSpot(classItem, currentUser, memberName);
      return true;
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Açılan kontenjana kayıt yapılırken bir hata oluştu.'
      );
      return false;
    } finally {
      setBusyClassId(null);
    }
  };

  return {
    occupancy,
    occupancyLoaded,
    occupancyMeta,
    classes,
    remoteClasses,
    isPreviewMode,
    classesLoading,
    myBookings,
    bookingsLoading,
    bookingByClassId,
    myWaitlistEntries,
    waitlistByClassId,
    waitlistPositionMap,
    busyClassId,
    actionError,
    handleEnroll,
    handleCancelBooking,
    handleJoinWaitlist,
    handleLeaveWaitlist,
    handleClaimWaitlistSpot,
  };
}
