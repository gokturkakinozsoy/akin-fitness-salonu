import { useCallback, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  BodyMeasurementDoc,
  BodyMeasurementSource,
  HealthActivityLogDoc,
  HealthActivitySource,
  ProgressPhotoDoc,
  ProgressPhotoPose,
} from '../types/fitness';
import { useFirestoreCollectionQuery } from './useFirestoreSubscriptionQuery';
import {
  deleteProgressPhotoDataUrl,
  saveProgressPhotoDataUrl,
} from '../utils/progressPhotoStorage';
import type {
  ParsedHealthActivityRecord,
  ParsedInbodyRecord,
} from '../utils/bodyHealthImporters';

export interface AddBodyMeasurementInput {
  measuredDate: string;
  source: BodyMeasurementSource;
  deviceModel?: string;
  weightKg: number;
  bodyFatPct?: number;
  skeletalMuscleKg?: number;
  bodyWaterPct?: number;
  visceralFatLevel?: number;
  bmrKcal?: number;
  bmi?: number;
  inbodyScore?: number;
  waistCm?: number;
  hipCm?: number;
  notes?: string;
}

export interface AddProgressPhotoInput {
  takenDate: string;
  pose: ProgressPhotoPose;
  dataUrl: string;
  weightKg?: number;
  bodyFatPct?: number;
  note?: string;
}

export interface UpsertHealthActivityInput {
  date: string;
  source: HealthActivitySource;
  steps: number;
  sleepHours?: number;
  sleepQuality?: number;
  activeCalories?: number;
  restingHeartRate?: number;
  distanceKm?: number;
}

function cleanMeasurementPayload(
  userId: string,
  input: AddBodyMeasurementInput
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    userId,
    measuredDate: input.measuredDate,
    source: input.source,
    weightKg: Number(input.weightKg.toFixed(1)),
    createdAt: serverTimestamp(),
  };

  if (input.deviceModel?.trim()) {
    payload.deviceModel = input.deviceModel.trim().slice(0, 80);
  }
  if (
    typeof input.bodyFatPct === 'number' &&
    input.bodyFatPct >= 2 &&
    input.bodyFatPct <= 70
  ) {
    payload.bodyFatPct = Number(input.bodyFatPct.toFixed(1));
  }
  if (
    typeof input.skeletalMuscleKg === 'number' &&
    input.skeletalMuscleKg >= 5 &&
    input.skeletalMuscleKg <= 120
  ) {
    payload.skeletalMuscleKg = Number(input.skeletalMuscleKg.toFixed(1));
  }
  if (
    typeof input.bodyWaterPct === 'number' &&
    input.bodyWaterPct >= 20 &&
    input.bodyWaterPct <= 85
  ) {
    payload.bodyWaterPct = Number(input.bodyWaterPct.toFixed(1));
  }
  if (
    typeof input.visceralFatLevel === 'number' &&
    input.visceralFatLevel >= 1 &&
    input.visceralFatLevel <= 30
  ) {
    payload.visceralFatLevel = Math.round(input.visceralFatLevel);
  }
  if (
    typeof input.bmrKcal === 'number' &&
    input.bmrKcal >= 700 &&
    input.bmrKcal <= 6000
  ) {
    payload.bmrKcal = Math.round(input.bmrKcal);
  }
  if (typeof input.bmi === 'number' && input.bmi >= 10 && input.bmi <= 70) {
    payload.bmi = Number(input.bmi.toFixed(1));
  }
  if (
    typeof input.inbodyScore === 'number' &&
    input.inbodyScore >= 20 &&
    input.inbodyScore <= 120
  ) {
    payload.inbodyScore = Math.round(input.inbodyScore);
  }
  if (
    typeof input.waistCm === 'number' &&
    input.waistCm >= 40 &&
    input.waistCm <= 220
  ) {
    payload.waistCm = Number(input.waistCm.toFixed(1));
  }
  if (
    typeof input.hipCm === 'number' &&
    input.hipCm >= 50 &&
    input.hipCm <= 240
  ) {
    payload.hipCm = Number(input.hipCm.toFixed(1));
  }
  if (input.notes?.trim()) {
    payload.notes = input.notes.trim().slice(0, 300);
  }

  return payload;
}

function cleanHealthActivityPayload(
  userId: string,
  input: UpsertHealthActivityInput
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    userId,
    date: input.date,
    source: input.source,
    steps: Math.max(0, Math.min(200000, Math.round(input.steps))),
    updatedAt: serverTimestamp(),
  };

  if (
    typeof input.sleepHours === 'number' &&
    input.sleepHours >= 0 &&
    input.sleepHours <= 24
  ) {
    payload.sleepHours = Number(input.sleepHours.toFixed(1));
  }
  if (
    typeof input.sleepQuality === 'number' &&
    input.sleepQuality >= 1 &&
    input.sleepQuality <= 5
  ) {
    payload.sleepQuality = Math.round(input.sleepQuality);
  }
  if (
    typeof input.activeCalories === 'number' &&
    input.activeCalories >= 0 &&
    input.activeCalories <= 15000
  ) {
    payload.activeCalories = Math.round(input.activeCalories);
  }
  if (
    typeof input.restingHeartRate === 'number' &&
    input.restingHeartRate >= 30 &&
    input.restingHeartRate <= 220
  ) {
    payload.restingHeartRate = Math.round(input.restingHeartRate);
  }
  if (
    typeof input.distanceKm === 'number' &&
    input.distanceKm >= 0 &&
    input.distanceKm <= 250
  ) {
    payload.distanceKm = Number(input.distanceKm.toFixed(2));
  }
  return payload;
}

export function useBodyAnalysisData(user: User | null) {
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const { data: measurements, isLoading: measurementsLoading } =
    useFirestoreCollectionQuery<BodyMeasurementDoc>({
      queryKey: ['bodyMeasurements', user?.uid ?? 'guest'],
      firestorePath: user ? `users/${user.uid}/bodyMeasurements` : 'bodyMeasurements',
      enabled: Boolean(user),
      buildQuery: () =>
        query(
          collection(db, 'users', user!.uid, 'bodyMeasurements'),
          where('userId', '==', user!.uid),
          orderBy('measuredDate', 'desc'),
          limit(60)
        ),
      mapSnapshot: (snap) => {
        const list: BodyMeasurementDoc[] = [];
        snap.forEach((docSnap) => {
          list.push({
            id: docSnap.id,
            ...(docSnap.data() as Omit<BodyMeasurementDoc, 'id'>),
          });
        });
        list.sort((a, b) => b.measuredDate.localeCompare(a.measuredDate));
        return list;
      },
    });

  const { data: progressPhotos, isLoading: photosLoading } =
    useFirestoreCollectionQuery<ProgressPhotoDoc>({
      queryKey: ['progressPhotos', user?.uid ?? 'guest'],
      firestorePath: user ? `users/${user.uid}/progressPhotos` : 'progressPhotos',
      enabled: Boolean(user),
      buildQuery: () =>
        query(
          collection(db, 'users', user!.uid, 'progressPhotos'),
          where('userId', '==', user!.uid),
          orderBy('takenDate', 'desc'),
          limit(60)
        ),
      mapSnapshot: (snap) => {
        const list: ProgressPhotoDoc[] = [];
        snap.forEach((docSnap) => {
          list.push({
            id: docSnap.id,
            ...(docSnap.data() as Omit<ProgressPhotoDoc, 'id'>),
          });
        });
        list.sort((a, b) => b.takenDate.localeCompare(a.takenDate));
        return list;
      },
    });

  const { data: healthLogs, isLoading: healthLoading } =
    useFirestoreCollectionQuery<HealthActivityLogDoc>({
      queryKey: ['healthActivityLogs', user?.uid ?? 'guest'],
      firestorePath: user
        ? `users/${user.uid}/healthActivityLogs`
        : 'healthActivityLogs',
      enabled: Boolean(user),
      buildQuery: () =>
        query(
          collection(db, 'users', user!.uid, 'healthActivityLogs'),
          where('userId', '==', user!.uid),
          orderBy('date', 'desc'),
          limit(90)
        ),
      mapSnapshot: (snap) => {
        const list: HealthActivityLogDoc[] = [];
        snap.forEach((docSnap) => {
          list.push({
            id: docSnap.id,
            ...(docSnap.data() as Omit<HealthActivityLogDoc, 'id'>),
          });
        });
        list.sort((a, b) => b.date.localeCompare(a.date));
        return list;
      },
    });

  const addBodyMeasurement = useCallback(
    async (input: AddBodyMeasurementInput): Promise<boolean> => {
      if (!user) return false;
      setSaving(true);
      setError('');
      const docId = `bm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const docPath = `users/${user.uid}/bodyMeasurements/${docId}`;
      try {
        await setDoc(
          doc(db, 'users', user.uid, 'bodyMeasurements', docId),
          cleanMeasurementPayload(user.uid, input)
        );
        return true;
      } catch (err) {
        setError('Vücut ölçümü kaydedilemedi.');
        handleFirestoreError(err, OperationType.CREATE, docPath);
        return false;
      } finally {
        setSaving(false);
      }
    },
    [user]
  );

  const importBodyMeasurements = useCallback(
    async (records: ParsedInbodyRecord[]): Promise<number> => {
      if (!user || records.length === 0) return 0;
      setSaving(true);
      setError('');
      try {
        const slice = records.slice(0, 40);
        const batch = writeBatch(db);
        slice.forEach((rec, idx) => {
          const docId = `bm_imp_${Date.now()}_${idx}`;
          batch.set(
            doc(db, 'users', user.uid, 'bodyMeasurements', docId),
            cleanMeasurementPayload(user.uid, rec)
          );
        });
        await batch.commit();
        return slice.length;
      } catch (err) {
        setError('InBody / Tanita dosyası içe aktarılırken hata oluştu.');
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `users/${user.uid}/bodyMeasurements`
        );
        return 0;
      } finally {
        setSaving(false);
      }
    },
    [user]
  );

  const deleteBodyMeasurement = useCallback(
    async (measurementId: string): Promise<void> => {
      if (!user) return;
      setBusyId(measurementId);
      setError('');
      const docPath = `users/${user.uid}/bodyMeasurements/${measurementId}`;
      try {
        await deleteDoc(
          doc(db, 'users', user.uid, 'bodyMeasurements', measurementId)
        );
      } catch (err) {
        setError('Vücut ölçümü silinemedi.');
        handleFirestoreError(err, OperationType.DELETE, docPath);
      } finally {
        setBusyId(null);
      }
    },
    [user]
  );

  const addProgressPhoto = useCallback(
    async (input: AddProgressPhotoInput): Promise<boolean> => {
      if (!user) return false;
      setSaving(true);
      setError('');
      const photoId = `pp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const localPhotoKey = `local_${photoId}`;
      const docPath = `users/${user.uid}/progressPhotos/${photoId}`;
      try {
        const storedLocally = await saveProgressPhotoDataUrl(
          localPhotoKey,
          input.dataUrl
        );
        if (!storedLocally) {
          setError('Fotoğraf cihaz belleğine kaydedilemedi.');
          return false;
        }
        const payload: Record<string, unknown> = {
          userId: user.uid,
          takenDate: input.takenDate,
          pose: input.pose,
          localPhotoKey,
          createdAt: serverTimestamp(),
        };
        if (
          typeof input.weightKg === 'number' &&
          input.weightKg >= 25 &&
          input.weightKg <= 300
        ) {
          payload.weightKg = Number(input.weightKg.toFixed(1));
        }
        if (
          typeof input.bodyFatPct === 'number' &&
          input.bodyFatPct >= 2 &&
          input.bodyFatPct <= 70
        ) {
          payload.bodyFatPct = Number(input.bodyFatPct.toFixed(1));
        }
        if (input.note?.trim()) {
          payload.note = input.note.trim().slice(0, 240);
        }
        await setDoc(doc(db, 'users', user.uid, 'progressPhotos', photoId), payload);
        return true;
      } catch (err) {
        await deleteProgressPhotoDataUrl(localPhotoKey);
        setError('Gelişim fotoğrafı meta kaydı oluşturulamadı.');
        handleFirestoreError(err, OperationType.CREATE, docPath);
        return false;
      } finally {
        setSaving(false);
      }
    },
    [user]
  );

  const deleteProgressPhoto = useCallback(
    async (photo: ProgressPhotoDoc): Promise<void> => {
      if (!user) return;
      setBusyId(photo.id);
      setError('');
      const docPath = `users/${user.uid}/progressPhotos/${photo.id}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'progressPhotos', photo.id));
        await deleteProgressPhotoDataUrl(photo.localPhotoKey);
      } catch (err) {
        setError('Fotoğraf kaydı silinemedi.');
        handleFirestoreError(err, OperationType.DELETE, docPath);
      } finally {
        setBusyId(null);
      }
    },
    [user]
  );

  const upsertHealthActivity = useCallback(
    async (input: UpsertHealthActivityInput): Promise<boolean> => {
      if (!user) return false;
      setSaving(true);
      setError('');
      const docPath = `users/${user.uid}/healthActivityLogs/${input.date}`;
      try {
        await setDoc(
          doc(db, 'users', user.uid, 'healthActivityLogs', input.date),
          cleanHealthActivityPayload(user.uid, input),
          { merge: false }
        );
        return true;
      } catch (err) {
        setError('Adım ve uyku kaydı kaydedilemedi.');
        handleFirestoreError(err, OperationType.WRITE, docPath);
        return false;
      } finally {
        setSaving(false);
      }
    },
    [user]
  );

  const importHealthActivityLogs = useCallback(
    async (records: ParsedHealthActivityRecord[]): Promise<number> => {
      if (!user || records.length === 0) return 0;
      setSaving(true);
      setError('');
      try {
        const slice = records.slice(0, 60);
        const batch = writeBatch(db);
        slice.forEach((rec) => {
          batch.set(
            doc(db, 'users', user.uid, 'healthActivityLogs', rec.logDate),
            cleanHealthActivityPayload(user.uid, {
              date: rec.logDate,
              source: rec.source,
              steps: rec.steps,
              sleepHours: rec.sleepHours,
              activeCalories: rec.activeCalories,
              restingHeartRate: rec.restingHeartRate,
              distanceKm: rec.distanceKm,
            }),
            { merge: false }
          );
        });
        await batch.commit();
        return slice.length;
      } catch (err) {
        setError('Sağlık verileri içe aktarılırken hata oluştu.');
        handleFirestoreError(
          err,
          OperationType.WRITE,
          `users/${user.uid}/healthActivityLogs`
        );
        return 0;
      } finally {
        setSaving(false);
      }
    },
    [user]
  );

  const healthSummary = useMemo(() => {
    const recent7 = healthLogs.slice(0, 7);
    const avgSteps =
      recent7.length > 0
        ? Math.round(
            recent7.reduce((sum, item) => sum + item.steps, 0) / recent7.length
          )
        : 0;
    const sleepEntries = recent7.filter(
      (item) => typeof item.sleepHours === 'number' && item.sleepHours > 0
    );
    const avgSleepHours =
      sleepEntries.length > 0
        ? Number(
            (
              sleepEntries.reduce((sum, item) => sum + (item.sleepHours || 0), 0) /
              sleepEntries.length
            ).toFixed(1)
          )
        : null;
    return {
      recent7,
      avgSteps,
      avgSleepHours,
      latestLog: healthLogs[0] ?? null,
    };
  }, [healthLogs]);

  return {
    measurements,
    progressPhotos,
    healthLogs,
    healthSummary,
    loading: measurementsLoading || photosLoading || healthLoading,
    saving,
    busyId,
    error,
    addBodyMeasurement,
    importBodyMeasurements,
    deleteBodyMeasurement,
    addProgressPhoto,
    deleteProgressPhoto,
    upsertHealthActivity,
    importHealthActivityLogs,
  };
}
