import React, { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Briefcase,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Plus,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { AdminUserOption } from '../../hooks/useAdminPanelData';
import { useStaffOperations } from '../../hooks/useStaffOperations';
import type {
  StaffLeaveType,
  StaffRoleType,
  StaffShiftType,
} from '../../types/fitness';
import {
  calculateInclusiveDays,
  calculateMonthlyPayrollSummary,
  calculateShiftDurationHours,
  downloadPayrollCsv,
  PAYROLL_STATUS_LABELS,
  STAFF_LEAVE_TYPE_LABELS,
  STAFF_ROLE_LABELS,
  STAFF_SHIFT_STATUS_LABELS,
  STAFF_SHIFT_TYPE_LABELS,
} from '../../utils/staffPayrollHelpers';

interface StaffAndShiftsAdminTabProps {
  user: User;
  adminName: string;
  registeredUsers: AdminUserOption[];
  todayDateStr: string;
}

type StaffSubTab = 'shifts' | 'leaves' | 'payroll';

const SHIFT_PRESETS: Record<StaffShiftType, { start: string; end: string }> = {
  sabah: { start: '07:00', end: '15:00' },
  ogle: { start: '11:00', end: '19:00' },
  aksam: { start: '15:00', end: '23:00' },
  tam_gun: { start: '09:00', end: '18:00' },
  pt_ozel: { start: '18:00', end: '21:00' },
};

export default function StaffAndShiftsAdminTab({
  user,
  adminName,
  registeredUsers,
  todayDateStr,
}: StaffAndShiftsAdminTabProps) {
  const {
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
  } = useStaffOperations({ user, mode: 'admin', actorName: adminName });

  const [subTab, setSubTab] = useState<StaffSubTab>('shifts');
  const currentMonth = todayDateStr.slice(0, 7);

  // Personel adayları: antrenörler + yöneticiler + manuel isim desteği
  const staffDirectory = useMemo(() => {
    const candidates = registeredUsers.filter(
      (u) => u.rol === 'antrenor' || u.rol === 'yonetici'
    );
    if (candidates.length === 0) {
      return [
        {
          userId: user.uid,
          displayName: adminName,
          rol: 'yonetici' as const,
        },
      ];
    }
    return candidates;
  }, [registeredUsers, user.uid, adminName]);

  // Vardiya formu state
  const [shiftStaffId, setShiftStaffId] = useState<string>(
    staffDirectory[0]?.userId || user.uid
  );
  const [shiftCustomName, setShiftCustomName] = useState('');
  const [shiftRole, setShiftRole] = useState<StaffRoleType>('antrenor');
  const [shiftDate, setShiftDate] = useState(todayDateStr);
  const [shiftType, setShiftType] = useState<StaffShiftType>('sabah');
  const [startTime, setStartTime] = useState('07:00');
  const [endTime, setEndTime] = useState('15:00');
  const [shiftZone, setShiftZone] = useState('Ana Fitness Alanı');
  const [shiftNotes, setShiftNotes] = useState('');

  // İzin formu ve inceleme notu state
  const [leaveStaffId, setLeaveStaffId] = useState<string>(
    staffDirectory[0]?.userId || user.uid
  );
  const [leaveRole, setLeaveRole] = useState<StaffRoleType>('antrenor');
  const [leaveType, setLeaveType] = useState<StaffLeaveType>('yıllık');
  const [leaveStart, setLeaveStart] = useState(todayDateStr);
  const [leaveEnd, setLeaveEnd] = useState(todayDateStr);
  const [leaveReason, setLeaveReason] = useState('');
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  // Bordro formu state
  const [payStaffId, setPayStaffId] = useState<string>(
    staffDirectory[0]?.userId || user.uid
  );
  const [payRole, setPayRole] = useState<StaffRoleType>('antrenor');
  const [periodMonth, setPeriodMonth] = useState(currentMonth);
  const [baseSalaryTry, setBaseSalaryTry] = useState(28000);
  const [workedHours, setWorkedHours] = useState(160);
  const [hourlyRateTry, setHourlyRateTry] = useState(0);
  const [ptSessionsCount, setPtSessionsCount] = useState(12);
  const [ptCommissionPerSessionTry, setPtCommissionPerSessionTry] = useState(350);
  const [salesBonusTry, setSalesBonusTry] = useState(1500);
  const [deductionsTry, setDeductionsTry] = useState(0);
  const [payNotes, setPayNotes] = useState('');

  const resolveStaffName = (uid: string, fallbackCustom = '') => {
    if (fallbackCustom.trim()) return fallbackCustom.trim();
    const found = staffDirectory.find((s) => s.userId === uid);
    return found?.displayName || adminName;
  };

  // KPI hesaplamaları
  const kpis = useMemo(() => {
    const monthShifts = shifts.filter(
      (s) => s.shiftDate.startsWith(currentMonth) && s.status !== 'iptal'
    );
    const totalShiftHours = monthShifts.reduce(
      (sum, s) =>
        sum +
        (s.durationHours ??
          calculateShiftDurationHours(s.startTime, s.endTime)),
      0
    );
    const pendingLeaves = leaves.filter((l) => l.status === 'beklemede').length;
    const monthPayrollTotal = payrolls
      .filter((p) => p.periodMonth === currentMonth)
      .reduce((sum, p) => sum + (Number(p.netTotalTry) || 0), 0);

    return {
      activeShiftsCount: shifts.filter(
        (s) => s.shiftDate >= todayDateStr && s.status === 'planlandı'
      ).length,
      totalShiftHours: Math.round(totalShiftHours * 10) / 10,
      pendingLeaves,
      monthPayrollTotal,
    };
  }, [shifts, leaves, payrolls, currentMonth, todayDateStr]);

  const payrollPreview = useMemo(
    () =>
      calculateMonthlyPayrollSummary({
        baseSalaryTry,
        workedHours,
        hourlyRateTry,
        ptSessionsCount,
        ptCommissionPerSessionTry,
        salesBonusTry,
        deductionsTry,
      }),
    [
      baseSalaryTry,
      workedHours,
      hourlyRateTry,
      ptSessionsCount,
      ptCommissionPerSessionTry,
      salesBonusTry,
      deductionsTry,
    ]
  );

  const handleAutoFillHoursFromShifts = () => {
    const matchingHours = shifts
      .filter(
        (s) =>
          s.staffId === payStaffId &&
          s.shiftDate.startsWith(periodMonth) &&
          s.status !== 'iptal'
      )
      .reduce(
        (sum, s) =>
          sum +
          (s.durationHours ??
            calculateShiftDurationHours(s.startTime, s.endTime)),
        0
      );
    setWorkedHours(Math.round(matchingHours * 10) / 10);
  };

  const handleShiftTypeChange = (nextType: StaffShiftType) => {
    setShiftType(nextType);
    const preset = SHIFT_PRESETS[nextType];
    if (preset) {
      setStartTime(preset.start);
      setEndTime(preset.end);
    }
  };

  const handleShiftSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await createShift({
      staffId: shiftStaffId,
      staffName: resolveStaffName(shiftStaffId, shiftCustomName),
      staffRole: shiftRole,
      shiftDate,
      startTime,
      endTime,
      shiftType,
      zone: shiftZone,
      notes: shiftNotes,
    });
    if (ok) {
      setShiftNotes('');
      setShiftCustomName('');
    }
  };

  const handleLeaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await createLeaveRequest({
      staffId: leaveStaffId,
      staffName: resolveStaffName(leaveStaffId),
      staffRole: leaveRole,
      leaveType,
      startDate: leaveStart,
      endDate: leaveEnd,
      reason: leaveReason,
    });
    if (ok) {
      setLeaveReason('');
    }
  };

  const handlePayrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await createPayrollRecord({
      staffId: payStaffId,
      staffName: resolveStaffName(payStaffId),
      staffRole: payRole,
      periodMonth,
      baseSalaryTry,
      workedHours,
      hourlyRateTry,
      ptSessionsCount,
      ptCommissionPerSessionTry,
      salesBonusTry,
      deductionsTry,
      notes: payNotes,
    });
    if (ok) {
      setPayNotes('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Üst Başlık ve KPI Şeridi */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#00ff66]">
            İK & Operasyon Yönetimi
          </span>
          <h2 className="font-display text-2xl font-bold text-[#f1f5f9] mt-1">
            Personel, Vardiya & Maaş Bordrosu
          </h2>
          <p className="text-sm text-[#94a3b8] mt-1">
            Antrenör ve salon ekibinin çalışma saatlerini planlayın, izin taleplerini onaylayın ve aylık PT prim bordrolarını raporlayın.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Personel yönetim bölümleri"
          className="inline-flex rounded-xl bg-[#16191c] border border-white/[0.08] p-1"
        >
          {(
            [
              { id: 'shifts', label: 'Vardiya Çizelgesi', icon: CalendarClock },
              {
                id: 'leaves',
                label: `İzinler${kpis.pendingLeaves > 0 ? ` (${kpis.pendingLeaves})` : ''}`,
                icon: Briefcase,
              },
              { id: 'payroll', label: 'Maaş & Prim', icon: Wallet },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#00ff66] text-[#121416]'
                    : 'text-[#94a3b8] hover:text-[#e2e8f0]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 KPI Kartı */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#16191c] border border-white/[0.08] rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#94a3b8]">
            <span>Yaklaşan Vardiyalar</span>
            <CalendarClock className="w-4 h-4 text-[#00ff66]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#f1f5f9] mt-2 tabular-nums">
            {kpis.activeShiftsCount}
          </p>
          <p className="text-[11px] text-[#94a3b8] mt-1">Planlı aktif vardiya</p>
        </div>

        <div className="bg-[#16191c] border border-white/[0.08] rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#94a3b8]">
            <span>Bu Ay Çalışma Saati</span>
            <Clock className="w-4 h-4 text-[#38bdf8]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#f1f5f9] mt-2 tabular-nums">
            {kpis.totalShiftHours} sa
          </p>
          <p className="text-[11px] text-[#94a3b8] mt-1">{currentMonth} dönemi</p>
        </div>

        <div className="bg-[#16191c] border border-white/[0.08] rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#94a3b8]">
            <span>Bekleyen İzin Talebi</span>
            <Users className="w-4 h-4 text-amber-400" />
          </div>
          <p className="font-display text-2xl font-bold text-amber-400 mt-2 tabular-nums">
            {kpis.pendingLeaves}
          </p>
          <p className="text-[11px] text-[#94a3b8] mt-1">Yönetici onayı bekliyor</p>
        </div>

        <div className="bg-[#16191c] border border-[#00ff66]/25 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#94a3b8]">
            <span>Bu Ay Bordro Toplamı</span>
            <Wallet className="w-4 h-4 text-[#00ff66]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#00ff66] mt-2 tabular-nums">
            {kpis.monthPayrollTotal.toLocaleString('tr-TR')} ₺
          </p>
          <p className="text-[11px] text-[#94a3b8] mt-1">Net maaş + PT primleri</p>
        </div>
      </div>

      {/* 1. VARDİYA ÇİZELGESİ */}
      {subTab === 'shifts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleShiftSubmit}
            className="lg:col-span-4 bg-[#16191c] border border-white/[0.08] rounded-xl p-5 space-y-4 h-fit"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#f1f5f9]">Yeni Vardiya Ata</h3>
              <span className="text-xs font-semibold text-[#00ff66] tabular-nums">
                {calculateShiftDurationHours(startTime, endTime)} saat
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Personel / Antrenör
                </label>
                <select
                  value={shiftStaffId}
                  onChange={(e) => setShiftStaffId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
                >
                  {staffDirectory.map((st) => (
                    <option key={st.userId} value={st.userId}>
                      {st.displayName} ({st.rol === 'antrenor' ? 'Antrenör' : 'Yönetici'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#94a3b8] mb-1">Görev</label>
                  <select
                    value={shiftRole}
                    onChange={(e) => setShiftRole(e.target.value as StaffRoleType)}
                    className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
                  >
                    {Object.entries(STAFF_ROLE_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#94a3b8] mb-1">
                    Vardiya Tipi
                  </label>
                  <select
                    value={shiftType}
                    onChange={(e) =>
                      handleShiftTypeChange(e.target.value as StaffShiftType)
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
                  >
                    {Object.entries(STAFF_SHIFT_TYPE_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Vardiya Tarihi
                </label>
                <input
                  type="date"
                  required
                  value={shiftDate}
                  onChange={(e) => setShiftDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] tabular-nums focus:outline-none focus:border-[#00ff66]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#94a3b8] mb-1">
                    Başlangıç
                  </label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] tabular-nums focus:outline-none focus:border-[#00ff66]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#94a3b8] mb-1">Bitiş</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] tabular-nums focus:outline-none focus:border-[#00ff66]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Görev Alanı / İstasyon
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={shiftZone}
                  onChange={(e) => setShiftZone(e.target.value)}
                  placeholder="Örn. Ağırlık Alanı, Resepsiyon, Stüdyo 1"
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Personel Adı (Opsiyonel dış ekip için)
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={shiftCustomName}
                  onChange={(e) => setShiftCustomName(e.target.value)}
                  placeholder="Boş bırakılırsa seçili personel adı kullanılır"
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">Not</label>
                <input
                  type="text"
                  maxLength={240}
                  value={shiftNotes}
                  onChange={(e) => setShiftNotes(e.target.value)}
                  placeholder="Örn. Açılış kontrolü + akşam PT devri"
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-bold hover:bg-[#10b981] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>Vardiyayı Kaydet</span>
            </button>
          </form>

          <div className="lg:col-span-8 bg-[#16191c] border border-white/[0.08] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#f1f5f9]">
                Vardiya Çizelgesi ({shifts.length})
              </h3>
              <span className="text-xs text-[#94a3b8]">En güncel tarihten eskiye</span>
            </div>

            {loading ? (
              <p className="text-xs text-[#94a3b8] py-6">Vardiyalar yükleniyor...</p>
            ) : shifts.length === 0 ? (
              <p className="text-xs text-[#94a3b8] py-8 text-center">
                Henüz tanımlanmış vardiya kaydı yok. Soldaki formdan ilk vardiyayı oluşturabilirsiniz.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-[#94a3b8]">
                      <th className="py-2.5 pr-3 font-semibold">Personel</th>
                      <th className="py-2.5 px-3 font-semibold">Tarih & Saat</th>
                      <th className="py-2.5 px-3 font-semibold">Vardiya / Alan</th>
                      <th className="py-2.5 px-3 font-semibold">Durum</th>
                      <th className="py-2.5 pl-3 text-right font-semibold">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {shifts.map((sh) => {
                      const hrs =
                        sh.durationHours ??
                        calculateShiftDurationHours(sh.startTime, sh.endTime);
                      return (
                        <tr key={sh.id} className="hover:bg-white/[0.02]">
                          <td className="py-3 pr-3">
                            <p className="font-semibold text-[#e2e8f0]">
                              {sh.staffName}
                            </p>
                            <p className="text-[11px] text-[#94a3b8]">
                              {STAFF_ROLE_LABELS[sh.staffRole] || sh.staffRole}
                            </p>
                          </td>
                          <td className="py-3 px-3 tabular-nums">
                            <p className="text-[#e2e8f0] font-medium">
                              {sh.shiftDate}
                            </p>
                            <p className="text-[11px] text-[#94a3b8]">
                              {sh.startTime} – {sh.endTime} ({hrs} sa)
                            </p>
                          </td>
                          <td className="py-3 px-3">
                            <p className="text-[#e2e8f0]">
                              {STAFF_SHIFT_TYPE_LABELS[sh.shiftType] || sh.shiftType}
                            </p>
                            <p className="text-[11px] text-[#94a3b8]">
                              {sh.zone || 'Genel Alan'}
                            </p>
                          </td>
                          <td className="py-3 px-3">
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
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {sh.status === 'planlandı' && (
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() =>
                                    void updateShiftStatus(sh.id, 'tamamlandı')
                                  }
                                  className="px-2 py-1 rounded bg-[#00ff66]/15 text-[#00ff66] hover:bg-[#00ff66]/25 font-semibold cursor-pointer"
                                  title="Tamamlandı olarak işaretle"
                                >
                                  Tamamla
                                </button>
                              )}
                              {sh.status !== 'iptal' && (
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => void updateShiftStatus(sh.id, 'iptal')}
                                  className="px-2 py-1 rounded bg-white/[0.06] text-[#94a3b8] hover:text-amber-300 cursor-pointer"
                                >
                                  İptal
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => void deleteShift(sh.id)}
                                className="p-1.5 rounded text-[#94a3b8] hover:text-red-400 cursor-pointer"
                                aria-label="Vardiyayı sil"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. İZİN TALEPLERİ */}
      {subTab === 'leaves' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleLeaveSubmit}
            className="lg:col-span-4 bg-[#16191c] border border-white/[0.08] rounded-xl p-5 space-y-4 h-fit"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#f1f5f9]">
                İzin Kaydı Oluştur
              </h3>
              <span className="text-xs font-semibold text-[#00ff66] tabular-nums">
                {calculateInclusiveDays(leaveStart, leaveEnd)} gün
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">Personel</label>
                <select
                  value={leaveStaffId}
                  onChange={(e) => setLeaveStaffId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
                >
                  {staffDirectory.map((st) => (
                    <option key={st.userId} value={st.userId}>
                      {st.displayName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#94a3b8] mb-1">Görev</label>
                  <select
                    value={leaveRole}
                    onChange={(e) => setLeaveRole(e.target.value as StaffRoleType)}
                    className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0]"
                  >
                    {Object.entries(STAFF_ROLE_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#94a3b8] mb-1">
                    İzin Türü
                  </label>
                  <select
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value as StaffLeaveType)}
                    className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0]"
                  >
                    {Object.entries(STAFF_LEAVE_TYPE_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#94a3b8] mb-1">
                    Başlangıç
                  </label>
                  <input
                    type="date"
                    required
                    value={leaveStart}
                    onChange={(e) => setLeaveStart(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#94a3b8] mb-1">Bitiş</label>
                  <input
                    type="date"
                    required
                    value={leaveEnd}
                    min={leaveStart}
                    onChange={(e) => setLeaveEnd(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Açıklama / Gerekçe
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={3}
                  maxLength={400}
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  placeholder="İzin sebebi ve devir teslim notu..."
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-bold hover:bg-[#10b981] transition-colors cursor-pointer disabled:opacity-50"
            >
              İzin Talebini Kaydet
            </button>
          </form>

          <div className="lg:col-span-8 bg-[#16191c] border border-white/[0.08] rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-[#f1f5f9]">
              Personel İzin Talepleri ({leaves.length})
            </h3>

            {leaves.length === 0 ? (
              <p className="text-xs text-[#94a3b8] py-8 text-center">
                Henüz izin talebi bulunmuyor. Antrenörler kendi panelinden başvurduğunda burada listelenir.
              </p>
            ) : (
              <div className="space-y-3">
                {leaves.map((lv) => (
                  <div
                    key={lv.id}
                    className="p-4 rounded-xl bg-[#121416] border border-white/[0.07] space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#f1f5f9]">
                          {lv.staffName}{' '}
                          <span className="text-xs font-normal text-[#94a3b8]">
                            · {STAFF_ROLE_LABELS[lv.staffRole] || lv.staffRole}
                          </span>
                        </p>
                        <p className="text-xs text-[#94a3b8] tabular-nums mt-0.5">
                          {STAFF_LEAVE_TYPE_LABELS[lv.leaveType] || lv.leaveType} ·{' '}
                          {lv.startDate} → {lv.endDate} ({lv.dayCount} gün)
                        </p>
                      </div>
                      <span
                        className={`text-xs font-bold ${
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
                          : 'Onay Bekliyor'}
                      </span>
                    </div>

                    <p className="text-xs text-[#cbd5e1]">{lv.reason}</p>

                    {lv.reviewNote && (
                      <p className="text-[11px] text-[#94a3b8]">
                        Yönetici notu ({lv.reviewedBy}): {lv.reviewNote}
                      </p>
                    )}

                    {lv.status === 'beklemede' ? (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                        <input
                          type="text"
                          maxLength={240}
                          value={reviewNotes[lv.id] || ''}
                          onChange={(e) =>
                            setReviewNotes((prev) => ({
                              ...prev,
                              [lv.id]: e.target.value,
                            }))
                          }
                          placeholder="Onay / ret notu (opsiyonel)"
                          className="flex-1 px-3 py-1.5 rounded-lg bg-[#16191c] border border-white/[0.1] text-xs text-[#e2e8f0]"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              void reviewLeaveRequest(
                                lv.id,
                                'onaylandı',
                                reviewNotes[lv.id]
                              )
                            }
                            className="px-3 py-1.5 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Onayla
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              void reviewLeaveRequest(
                                lv.id,
                                'reddedildi',
                                reviewNotes[lv.id]
                              )
                            }
                            className="px-3 py-1.5 rounded-lg bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            Reddet
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void deleteLeaveRequest(lv.id)}
                          className="text-[11px] text-[#94a3b8] hover:text-red-400 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          Kaydı Sil
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. MAAŞ & PRİM RAPORLARI */}
      {subTab === 'payroll' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handlePayrollSubmit}
            className="lg:col-span-5 bg-[#16191c] border border-white/[0.08] rounded-xl p-5 space-y-4 h-fit"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#f1f5f9]">
                Aylık Bordro & Prim Hesapla
              </h3>
              <button
                type="button"
                onClick={handleAutoFillHoursFromShifts}
                className="text-[11px] font-semibold text-[#38bdf8] hover:underline cursor-pointer"
              >
                Vardiyalardan Saati Çek
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-xs text-[#94a3b8] mb-1">Personel</label>
                <select
                  value={payStaffId}
                  onChange={(e) => setPayStaffId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0]"
                >
                  {staffDirectory.map((st) => (
                    <option key={st.userId} value={st.userId}>
                      {st.displayName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">Dönem (Ay)</label>
                <input
                  type="month"
                  required
                  value={periodMonth}
                  onChange={(e) => setPeriodMonth(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">Görev</label>
                <select
                  value={payRole}
                  onChange={(e) => setPayRole(e.target.value as StaffRoleType)}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0]"
                >
                  {Object.entries(STAFF_ROLE_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Sabit Maaş (₺)
                </label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={baseSalaryTry}
                  onChange={(e) => setBaseSalaryTry(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Çalışma Saati
                </label>
                <input
                  type="number"
                  min={0}
                  max={500}
                  step={0.5}
                  value={workedHours}
                  onChange={(e) => setWorkedHours(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Saatlik Ek Ücret (₺)
                </label>
                <input
                  type="number"
                  min={0}
                  step={10}
                  value={hourlyRateTry}
                  onChange={(e) => setHourlyRateTry(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  PT Seans Sayısı
                </label>
                <input
                  type="number"
                  min={0}
                  max={500}
                  value={ptSessionsCount}
                  onChange={(e) => setPtSessionsCount(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  PT Seans Primi (₺)
                </label>
                <input
                  type="number"
                  min={0}
                  step={25}
                  value={ptCommissionPerSessionTry}
                  onChange={(e) =>
                    setPtCommissionPerSessionTry(Number(e.target.value))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Satış / Hedef Primi (₺)
                </label>
                <input
                  type="number"
                  min={0}
                  step={50}
                  value={salesBonusTry}
                  onChange={(e) => setSalesBonusTry(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Avans / Kesinti (₺)
                </label>
                <input
                  type="number"
                  min={0}
                  step={50}
                  value={deductionsTry}
                  onChange={(e) => setDeductionsTry(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] tabular-nums"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-xs text-[#94a3b8] mb-1">Bordro Notu</label>
                <input
                  type="text"
                  maxLength={240}
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="Örn. Grup ders bonusu dahil"
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0]"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#121416] border border-[#00ff66]/25 flex items-center justify-between">
              <div className="text-xs text-[#94a3b8] space-y-0.5 tabular-nums">
                <p>
                  PT Primi: {payrollPreview.ptCommissionTotalTry.toLocaleString('tr-TR')} ₺
                </p>
                <p>
                  Saatlik Ek: {payrollPreview.hourlyEarningsTry.toLocaleString('tr-TR')} ₺
                </p>
              </div>
              <div className="text-right tabular-nums">
                <span className="text-[11px] text-[#94a3b8] block">Net Ödenecek</span>
                <span className="font-display text-xl font-bold text-[#00ff66]">
                  {payrollPreview.netTotalTry.toLocaleString('tr-TR')} ₺
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-bold hover:bg-[#10b981] transition-colors cursor-pointer disabled:opacity-50"
            >
              Bordroyu Oluştur
            </button>
          </form>

          <div className="lg:col-span-7 bg-[#16191c] border border-white/[0.08] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[#00ff66]" />
                <h3 className="text-sm font-bold text-[#f1f5f9]">
                  Maaş & Prim Bordro Raporları ({payrolls.length})
                </h3>
              </div>
              {payrolls.length > 0 && (
                <button
                  type="button"
                  onClick={() => downloadPayrollCsv(payrolls, currentMonth)}
                  className="px-3 py-1.5 rounded-lg bg-[#121416] border border-white/[0.12] hover:border-[#00ff66] text-xs font-semibold text-[#e2e8f0] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#00ff66]" />
                  <span>CSV Rapor İndir</span>
                </button>
              )}
            </div>

            {payrolls.length === 0 ? (
              <p className="text-xs text-[#94a3b8] py-8 text-center">
                Henüz bordro kaydı oluşturulmadı. Soldaki hesaplayıcıdan aylık personel bordrosunu kaydedebilirsiniz.
              </p>
            ) : (
              <div className="space-y-3">
                {payrolls.map((pr) => (
                  <div
                    key={pr.id}
                    className="p-4 rounded-xl bg-[#121416] border border-white/[0.07] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#f1f5f9]">
                          {pr.staffName}{' '}
                          <span className="text-xs font-normal text-[#94a3b8] tabular-nums">
                            · {pr.periodMonth}
                          </span>
                        </p>
                        <p className="text-[11px] text-[#94a3b8] tabular-nums">
                          Sabit: {pr.baseSalaryTry.toLocaleString('tr-TR')} ₺ · PT:{' '}
                          {pr.ptSessionsCount}×{pr.ptCommissionPerSessionTry} ₺ · Satış Primi:{' '}
                          {pr.salesBonusTry.toLocaleString('tr-TR')} ₺
                        </p>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className="font-display text-lg font-bold text-[#00ff66]">
                          {pr.netTotalTry.toLocaleString('tr-TR')} ₺
                        </p>
                        <span
                          className={`text-[11px] font-semibold ${
                            pr.status === 'ödendi'
                              ? 'text-[#00ff66]'
                              : pr.status === 'onaylandı'
                              ? 'text-[#38bdf8]'
                              : 'text-amber-300'
                          }`}
                        >
                          {PAYROLL_STATUS_LABELS[pr.status] || pr.status}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06] text-xs">
                      <span className="text-[#94a3b8] tabular-nums">
                        {pr.workedHours} saat · Kesinti:{' '}
                        {pr.deductionsTry.toLocaleString('tr-TR')} ₺
                      </span>
                      <div className="flex items-center gap-2">
                        {pr.status === 'taslak' && (
                          <>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() =>
                                void updatePayrollStatus(pr.id, 'onaylandı')
                              }
                              className="px-2.5 py-1 rounded bg-[#38bdf8]/15 text-[#38bdf8] hover:bg-[#38bdf8]/25 font-semibold cursor-pointer"
                            >
                              Onayla
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void deleteDraftPayroll(pr.id)}
                              className="p-1 rounded text-[#94a3b8] hover:text-red-400 cursor-pointer"
                              aria-label="Taslak bordroyu sil"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        {pr.status !== 'ödendi' && (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void updatePayrollStatus(pr.id, 'ödendi')}
                            className="px-2.5 py-1 rounded bg-[#00ff66] text-[#121416] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Ödendi İşaretle
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
