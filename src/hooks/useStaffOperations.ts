import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';
import type {
  PayrollStatus,
  StaffLeaveDoc,
  StaffLeaveStatus,
  StaffLeaveType,
  StaffPayrollDoc,
  StaffRoleType,
  StaffShiftDoc,
  StaffShiftStatus,
  StaffShiftType,
} from '../types/fitness';
import {
  calculateInclusiveDays,
  calculateMonthlyPayrollSummary,
  calculateShiftDurationHours,
} from '../utils/staffPayrollHelpers';
import { notifyToast } from '../utils/toast';

export interface CreateShiftInput {
  staffId: string;
  staffName: string;
  staffRole: StaffRoleType;
  shiftDate: string;
  startTime: string;
  endTime: string;
  shiftType: StaffShiftType;
  zone?: string;
  notes?: string;
}

export interface CreateLeaveInput {
  staffId: string;
  staffName: string;
  staffRole: StaffRoleType;
  leaveType: StaffLeaveType;
  startDate: string;
  endDate: string;
  reason: string;
}

export interface CreatePayrollInput {
  staffId: string;
  staffName: string;
  staffRole: StaffRoleType;
  periodMonth: string;
  baseSalaryTry: number;
  workedHours: number;
  hourlyRateTry: number;
  ptSessionsCount: number;
  ptCommissionPerSessionTry: number;
  salesBonusTry: number;
  deductionsTry: number;
  notes?: string;
}

interface UseStaffOperationsParams {
  user: User | null;
  mode: 'admin' | 'trainer';
  actorName: string;
}

export function useStaffOperations({
  user,
  mode,
  actorName,
}: UseStaffOperationsParams) {
  const [shifts, setShifts] = useState<StaffShiftDoc[]>([]);
  const [leaves, setLeaves] = useState<StaffLeaveDoc[]>([]);
  const [payrolls, setPayrolls] = useState<StaffPayrollDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) {
      setShifts([]);
      setLeaves([]);
      setPayrolls([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    let loadedFlags = 0;
    const markLoaded = () => {
      loadedFlags += 1;
      if (loadedFlags >= 3) setLoading(false);
    };

    const shiftsQuery =
      mode === 'admin'
        ? query(collection(db, 'staffShifts'), limit(120))
        : query(
            collection(db, 'staffShifts'),
            where('staffId', '==', user.uid),
            limit(80)
          );

    const leavesQuery =
      mode === 'admin'
        ? query(collection(db, 'staffLeaves'), limit(120))
        : query(
            collection(db, 'staffLeaves'),
            where('staffId', '==', user.uid),
            limit(60)
          );

    const payrollQuery =
      mode === 'admin'
        ? query(collection(db, 'staffPayrollRecords'), limit(120))
        : query(
            collection(db, 'staffPayrollRecords'),
            where('staffId', '==', user.uid),
            limit(36)
          );

    const unsubShifts = onSnapshot(
      shiftsQuery,
      (snap) => {
        const rows = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<StaffShiftDoc, 'id'>) }))
          .sort((a, b) =>
            `${b.shiftDate} ${b.startTime}`.localeCompare(
              `${a.shiftDate} ${a.startTime}`
            )
          );
        setShifts(rows);
        markLoaded();
      },
      (err) => {
        console.error('staffShifts listener error:', err);
        markLoaded();
      }
    );

    const unsubLeaves = onSnapshot(
      leavesQuery,
      (snap) => {
        const rows = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<StaffLeaveDoc, 'id'>) }))
          .sort((a, b) => b.startDate.localeCompare(a.startDate));
        setLeaves(rows);
        markLoaded();
      },
      (err) => {
        console.error('staffLeaves listener error:', err);
        markLoaded();
      }
    );

    const unsubPayrolls = onSnapshot(
      payrollQuery,
      (snap) => {
        const rows = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<StaffPayrollDoc, 'id'>),
          }))
          .sort((a, b) => b.periodMonth.localeCompare(a.periodMonth));
        setPayrolls(rows);
        markLoaded();
      },
      (err) => {
        console.error('staffPayrollRecords listener error:', err);
        markLoaded();
      }
    );

    return () => {
      unsubShifts();
      unsubLeaves();
      unsubPayrolls();
    };
  }, [user, mode]);

  const createShift = useCallback(
    async (input: CreateShiftInput): Promise<boolean> => {
      if (!user) return false;
      setSaving(true);
      try {
        const durationHours = calculateShiftDurationHours(
          input.startTime,
          input.endTime
        );
        const payload: Record<string, unknown> = {
          staffId: input.staffId,
          staffName: input.staffName.trim().slice(0, 100),
          staffRole: input.staffRole,
          shiftDate: input.shiftDate,
          startTime: input.startTime,
          endTime: input.endTime,
          shiftType: input.shiftType,
          durationHours,
          status: 'planlandı' as StaffShiftStatus,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (input.zone?.trim()) {
          payload.zone = input.zone.trim().slice(0, 80);
        }
        if (input.notes?.trim()) {
          payload.notes = input.notes.trim().slice(0, 240);
        }

        await addDoc(collection(db, 'staffShifts'), payload);
        notifyToast.success('Vardiya çizelgeye eklendi.');
        return true;
      } catch (err) {
        console.error('createShift error:', err);
        notifyToast.error('Vardiya kaydedilemedi.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [user]
  );

  const updateShiftStatus = useCallback(
    async (shiftId: string, status: StaffShiftStatus): Promise<boolean> => {
      if (!user) return false;
      setSaving(true);
      try {
        await updateDoc(doc(db, 'staffShifts', shiftId), {
          status,
          updatedAt: serverTimestamp(),
        });
        notifyToast.success('Vardiya durumu güncellendi.');
        return true;
      } catch (err) {
        console.error('updateShiftStatus error:', err);
        notifyToast.error('Vardiya durumu güncellenemedi.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [user]
  );

  const deleteShift = useCallback(async (shiftId: string): Promise<boolean> => {
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'staffShifts', shiftId));
      notifyToast.info('Vardiya kaydı silindi.');
      return true;
    } catch (err) {
      console.error('deleteShift error:', err);
      notifyToast.error('Vardiya silinemedi.');
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  const createLeaveRequest = useCallback(
    async (input: CreateLeaveInput): Promise<boolean> => {
      if (!user) return false;
      const trimmedReason = input.reason.trim();
      if (trimmedReason.length < 3) {
        notifyToast.error('Lütfen en az 3 karakterlik izin açıklaması yazın.');
        return false;
      }
      setSaving(true);
      try {
        const dayCount = calculateInclusiveDays(input.startDate, input.endDate);
        await addDoc(collection(db, 'staffLeaves'), {
          staffId: input.staffId,
          staffName: input.staffName.trim().slice(0, 100),
          staffRole: input.staffRole,
          leaveType: input.leaveType,
          startDate: input.startDate,
          endDate: input.endDate,
          dayCount,
          reason: trimmedReason.slice(0, 400),
          status: 'beklemede' as StaffLeaveStatus,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        notifyToast.success('İzin talebi oluşturuldu.');
        return true;
      } catch (err) {
        console.error('createLeaveRequest error:', err);
        notifyToast.error('İzin talebi oluşturulamadı.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [user]
  );

  const reviewLeaveRequest = useCallback(
    async (
      leaveId: string,
      status: 'onaylandı' | 'reddedildi',
      reviewNote?: string
    ): Promise<boolean> => {
      if (!user) return false;
      setSaving(true);
      try {
        const payload: Record<string, unknown> = {
          status,
          reviewedBy: (actorName || 'Yönetici').slice(0, 100),
          reviewedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (reviewNote?.trim()) {
          payload.reviewNote = reviewNote.trim().slice(0, 240);
        }
        await updateDoc(doc(db, 'staffLeaves', leaveId), payload);
        notifyToast.success(
          status === 'onaylandı' ? 'İzin talebi onaylandı.' : 'İzin talebi reddedildi.'
        );
        return true;
      } catch (err) {
        console.error('reviewLeaveRequest error:', err);
        notifyToast.error('İzin talebi güncellenemedi.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [user, actorName]
  );

  const deleteLeaveRequest = useCallback(
    async (leaveId: string): Promise<boolean> => {
      setSaving(true);
      try {
        await deleteDoc(doc(db, 'staffLeaves', leaveId));
        notifyToast.info('İzin kaydı silindi.');
        return true;
      } catch (err) {
        console.error('deleteLeaveRequest error:', err);
        notifyToast.error('İzin kaydı silinemedi.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    []
  );

  const createPayrollRecord = useCallback(
    async (input: CreatePayrollInput): Promise<boolean> => {
      if (!user) return false;
      setSaving(true);
      try {
        const calc = calculateMonthlyPayrollSummary(input);
        const payload: Record<string, unknown> = {
          staffId: input.staffId,
          staffName: input.staffName.trim().slice(0, 100),
          staffRole: input.staffRole,
          periodMonth: input.periodMonth,
          baseSalaryTry: Math.max(0, Number(input.baseSalaryTry) || 0),
          workedHours: Math.max(0, Number(input.workedHours) || 0),
          hourlyRateTry: Math.max(0, Number(input.hourlyRateTry) || 0),
          ptSessionsCount: Math.max(0, Math.round(Number(input.ptSessionsCount) || 0)),
          ptCommissionPerSessionTry: Math.max(
            0,
            Number(input.ptCommissionPerSessionTry) || 0
          ),
          salesBonusTry: Math.max(0, Number(input.salesBonusTry) || 0),
          deductionsTry: Math.max(0, Number(input.deductionsTry) || 0),
          netTotalTry: calc.netTotalTry,
          status: 'taslak' as PayrollStatus,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (input.notes?.trim()) {
          payload.notes = input.notes.trim().slice(0, 240);
        }

        await addDoc(collection(db, 'staffPayrollRecords'), payload);
        notifyToast.success('Aylık maaş/prim bordrosu oluşturuldu.');
        return true;
      } catch (err) {
        console.error('createPayrollRecord error:', err);
        notifyToast.error('Bordro kaydı oluşturulamadı.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [user]
  );

  const updatePayrollStatus = useCallback(
    async (payrollId: string, status: PayrollStatus): Promise<boolean> => {
      setSaving(true);
      try {
        const payload: Record<string, unknown> = {
          status,
          updatedAt: serverTimestamp(),
        };
        if (status === 'ödendi') {
          payload.paidAt = serverTimestamp();
        }
        await updateDoc(doc(db, 'staffPayrollRecords', payrollId), payload);
        notifyToast.success(
          status === 'ödendi'
            ? 'Bordro ödendi olarak kilitlendi.'
            : 'Bordro onaylandı.'
        );
        return true;
      } catch (err) {
        console.error('updatePayrollStatus error:', err);
        notifyToast.error('Bordro durumu güncellenemedi.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    []
  );

  const deleteDraftPayroll = useCallback(
    async (payrollId: string): Promise<boolean> => {
      setSaving(true);
      try {
        await deleteDoc(doc(db, 'staffPayrollRecords', payrollId));
        notifyToast.info('Taslak bordro silindi.');
        return true;
      } catch (err) {
        console.error('deleteDraftPayroll error:', err);
        notifyToast.error('Yalnızca taslak bordrolar silinebilir.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    []
  );

  return {
    shifts,
    leaves,
    payrolls,
    loading,
    saving,
    createShift,
    updateShiftStatus,
    deleteShift,
    createLeaveRequest,
    reviewLeaveRequest,
    deleteLeaveRequest,
    createPayrollRecord,
    updatePayrollStatus,
    deleteDraftPayroll,
  };
}
