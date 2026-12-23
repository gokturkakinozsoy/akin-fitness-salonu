import React, { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Briefcase,
  CalendarClock,
  Clock,
  Send,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useStaffOperations } from '../../hooks/useStaffOperations';
import type { StaffLeaveType } from '../../types/fitness';
import {
  calculateInclusiveDays,
  calculateShiftDurationHours,
  PAYROLL_STATUS_LABELS,
  STAFF_LEAVE_TYPE_LABELS,
  STAFF_SHIFT_STATUS_LABELS,
  STAFF_SHIFT_TYPE_LABELS,
} from '../../utils/staffPayrollHelpers';

interface TrainerShiftsAndPayrollTabProps {
  user: User;
  trainerName: string;
}

function getTodayDateIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function TrainerShiftsAndPayrollTab({
  user,
  trainerName,
}: TrainerShiftsAndPayrollTabProps) {
  const {
    shifts,
    leaves,
    payrolls,
    loading,
    saving,
    createLeaveRequest,
    deleteLeaveRequest,
  } = useStaffOperations({ user, mode: 'trainer', actorName: trainerName });

  const today = useMemo(() => getTodayDateIso(), []);
  const currentMonth = today.slice(0, 7);

  const [leaveType, setLeaveType] = useState<StaffLeaveType>('yıllık');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [reason, setReason] = useState('');

  const monthlyWorkedHours = useMemo(() => {
    const total = shifts
      .filter((s) => s.shiftDate.startsWith(currentMonth) && s.status !== 'iptal')
      .reduce(
        (sum, s) =>
          sum +
          (s.durationHours ??
            calculateShiftDurationHours(s.startTime, s.endTime)),
        0
      );
    return Math.round(total * 10) / 10;
  }, [shifts, currentMonth]);

  const handleSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await createLeaveRequest({
      staffId: user.uid,
      staffName: trainerName,
      staffRole: 'antrenor',
      leaveType,
      startDate,
      endDate,
      reason,
    });
    if (ok) {
      setReason('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Özet Kartlar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#16191c] border border-white/[0.08] rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#94a3b8]">
            <span>Bu Ay Vardiya Saati</span>
            <Clock className="w-4 h-4 text-[#00ff66]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#f1f5f9] mt-2 tabular-nums">
            {monthlyWorkedHours} sa
          </p>
        </div>

        <div className="bg-[#16191c] border border-white/[0.08] rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#94a3b8]">
            <span>Planlı Vardiyalarım</span>
            <CalendarClock className="w-4 h-4 text-[#38bdf8]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#f1f5f9] mt-2 tabular-nums">
            {shifts.filter((s) => s.status === 'planlandı').length}
          </p>
        </div>

        <div className="bg-[#16191c] border border-white/[0.08] rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#94a3b8]">
            <span>Son Bordro Net</span>
            <Wallet className="w-4 h-4 text-[#00ff66]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#00ff66] mt-2 tabular-nums">
            {payrolls[0]
              ? `${payrolls[0].netTotalTry.toLocaleString('tr-TR')} ₺`
              : '—'}
          </p>
        </div>
      </div>

      {/* Vardiyalarım + İzin Başvuru Formu */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#16191c] border border-white/[0.08] rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-[#f1f5f9] flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#00ff66]" />
            Çalışma Saatlerim & Vardiyalarım
          </h3>

          {loading ? (
            <p className="text-xs text-[#94a3b8]">Vardiyalar yükleniyor...</p>
          ) : shifts.length === 0 ? (
            <p className="text-xs text-[#94a3b8] py-6 text-center">
              Size atanmış vardiya kaydı henüz bulunmuyor.
            </p>
          ) : (
            <div className="space-y-2.5">
              {shifts.slice(0, 15).map((sh) => {
                const hrs =
                  sh.durationHours ??
                  calculateShiftDurationHours(sh.startTime, sh.endTime);
                return (
                  <div
                    key={sh.id}
                    className="p-3.5 rounded-lg bg-[#121416] border border-white/[0.07] flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#e2e8f0] tabular-nums">
                        {sh.shiftDate} · {sh.startTime} – {sh.endTime} ({hrs} sa)
                      </p>
                      <p className="text-[#94a3b8] mt-0.5">
                        {STAFF_SHIFT_TYPE_LABELS[sh.shiftType] || sh.shiftType} ·{' '}
                        {sh.zone || 'Ana Alan'}
                      </p>
                    </div>
                    <span
                      className={`font-semibold ${
                        sh.status === 'tamamlandı'
                          ? 'text-[#00ff66]'
                          : sh.status === 'iptal'
                          ? 'text-red-400'
                          : 'text-[#38bdf8]'
                      }`}
                    >
                      {STAFF_SHIFT_STATUS_LABELS[sh.status] || sh.status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmitLeave}
          className="lg:col-span-5 bg-[#16191c] border border-white/[0.08] rounded-xl p-5 space-y-4 h-fit"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#f1f5f9] flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#00ff66]" />
              İzin Başvurusu Yap
            </h3>
            <span className="text-xs font-semibold text-[#00ff66] tabular-nums">
              {calculateInclusiveDays(startDate, endDate)} gün
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs text-[#94a3b8] mb-1">İzin Türü</label>
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value as StaffLeaveType)}
                className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0]"
              >
                {Object.entries(STAFF_LEAVE_TYPE_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Başlangıç
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">Bitiş</label>
                <input
                  type="date"
                  required
                  min={startDate}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0] tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#94a3b8] mb-1">Gerekçe</label>
              <textarea
                rows={3}
                required
                minLength={3}
                maxLength={400}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="İzin talebiniz ve seans devri hakkında kısa bilgi..."
                className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-bold hover:bg-[#10b981] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Yönetici Onayına Gönder</span>
          </button>
        </form>
      </div>

      {/* İzin Taleplerim & Maaş/Prim Bordrolarım */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#16191c] border border-white/[0.08] rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#f1f5f9]">
            İzin Geçmişim ({leaves.length})
          </h3>
          {leaves.length === 0 ? (
            <p className="text-xs text-[#94a3b8]">Henüz izin talebiniz yok.</p>
          ) : (
            <div className="space-y-2.5">
              {leaves.map((lv) => (
                <div
                  key={lv.id}
                  className="p-3.5 rounded-lg bg-[#121416] border border-white/[0.07] space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#e2e8f0] tabular-nums">
                      {STAFF_LEAVE_TYPE_LABELS[lv.leaveType]} · {lv.startDate} →{' '}
                      {lv.endDate} ({lv.dayCount} gün)
                    </span>
                    <span
                      className={`font-bold ${
                        lv.status === 'onaylandı'
                          ? 'text-[#00ff66]'
                          : lv.status === 'reddedildi'
                          ? 'text-red-400'
                          : 'text-amber-400'
                      }`}
                    >
                      {lv.status === 'onaylandı'
                        ? 'Onaylandı'
                        : lv.status === 'reddedildi'
                        ? 'Reddedildi'
                        : 'Beklemede'}
                    </span>
                  </div>
                  <p className="text-[#94a3b8]">{lv.reason}</p>
                  {lv.reviewNote && (
                    <p className="text-[11px] text-[#38bdf8]">
                      Yönetici notu: {lv.reviewNote}
                    </p>
                  )}
                  {lv.status === 'beklemede' && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void deleteLeaveRequest(lv.id)}
                        className="text-[11px] text-[#94a3b8] hover:text-red-400 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Talebi Geri Çek
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#16191c] border border-white/[0.08] rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#f1f5f9]">
            Aylık Maaş & PT Prim Bordrolarım ({payrolls.length})
          </h3>
          {payrolls.length === 0 ? (
            <p className="text-xs text-[#94a3b8]">
              Henüz yayınlanmış maaş/prim bordrosu bulunmuyor.
            </p>
          ) : (
            <div className="space-y-2.5">
              {payrolls.map((pr) => (
                <div
                  key={pr.id}
                  className="p-3.5 rounded-lg bg-[#121416] border border-white/[0.07] flex items-center justify-between gap-3 text-xs tabular-nums"
                >
                  <div>
                    <p className="font-semibold text-[#e2e8f0]">
                      {pr.periodMonth} Dönemi
                    </p>
                    <p className="text-[#94a3b8] mt-0.5">
                      Sabit: {pr.baseSalaryTry.toLocaleString('tr-TR')} ₺ · PT:{' '}
                      {pr.ptSessionsCount} seans · Prim:{' '}
                      {pr.salesBonusTry.toLocaleString('tr-TR')} ₺
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-base font-bold text-[#00ff66]">
                      {pr.netTotalTry.toLocaleString('tr-TR')} ₺
                    </p>
                    <span className="text-[11px] text-[#94a3b8]">
                      {PAYROLL_STATUS_LABELS[pr.status] || pr.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
