import type {
  PayrollStatus,
  StaffLeaveType,
  StaffPayrollDoc,
  StaffRoleType,
  StaffShiftStatus,
  StaffShiftType,
} from '../types/fitness';

export const STAFF_ROLE_LABELS: Record<StaffRoleType, string> = {
  antrenor: 'Antrenör',
  resepsiyon: 'Resepsiyon',
  temizlik: 'Temizlik & Bakım',
  yonetici: 'Yönetici',
};

export const STAFF_SHIFT_TYPE_LABELS: Record<StaffShiftType, string> = {
  sabah: 'Sabah Vardiyası',
  ogle: 'Öğle Vardiyası',
  aksam: 'Akşam Vardiyası',
  tam_gun: 'Tam Gün',
  pt_ozel: 'PT Özel Seans',
};

export const STAFF_SHIFT_STATUS_LABELS: Record<StaffShiftStatus, string> = {
  planlandı: 'Planlandı',
  tamamlandı: 'Tamamlandı',
  iptal: 'İptal',
};

export const STAFF_LEAVE_TYPE_LABELS: Record<StaffLeaveType, string> = {
  yıllık: 'Yıllık İzin',
  hastalık: 'Hastalık / Rapor',
  mazeret: 'Mazeret İzni',
  ücretsiz: 'Ücretsiz İzin',
};

export const PAYROLL_STATUS_LABELS: Record<PayrollStatus, string> = {
  taslak: 'Taslak',
  onaylandı: 'Onaylandı',
  ödendi: 'Ödendi',
};

export function calculateShiftDurationHours(
  startTime: string,
  endTime: string
): number {
  const startMatch = /^(\d{2}):(\d{2})$/.exec(startTime.trim());
  const endMatch = /^(\d{2}):(\d{2})$/.exec(endTime.trim());
  if (!startMatch || !endMatch) return 0;

  const startMinutes = Number(startMatch[1]) * 60 + Number(startMatch[2]);
  const endMinutes = Number(endMatch[1]) * 60 + Number(endMatch[2]);
  if (
    Number.isNaN(startMinutes) ||
    Number.isNaN(endMinutes) ||
    startMinutes < 0 ||
    endMinutes < 0
  ) {
    return 0;
  }

  let diffMin = endMinutes - startMinutes;
  if (diffMin <= 0) {
    // Gece yarısını aşan vardiya desteği (örn: 22:00 -> 06:00)
    diffMin += 24 * 60;
  }
  const hours = Math.round((diffMin / 60) * 100) / 100;
  return Math.max(0.5, Math.min(24, hours));
}

export function calculateInclusiveDays(
  startDate: string,
  endDate: string
): number {
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diffMs = end.getTime() - start.getTime();
  if (diffMs < 0) return 1;
  const days = Math.floor(diffMs / 86_400_000) + 1;
  return Math.max(1, Math.min(60, days));
}

export interface PayrollCalculationInput {
  baseSalaryTry: number;
  workedHours: number;
  hourlyRateTry: number;
  ptSessionsCount: number;
  ptCommissionPerSessionTry: number;
  salesBonusTry: number;
  deductionsTry: number;
}

export interface PayrollCalculationResult {
  hourlyEarningsTry: number;
  ptCommissionTotalTry: number;
  grossTotalTry: number;
  netTotalTry: number;
}

export function calculateMonthlyPayrollSummary(
  input: PayrollCalculationInput
): PayrollCalculationResult {
  const baseSalary = Math.max(0, Number(input.baseSalaryTry) || 0);
  const workedHours = Math.max(0, Number(input.workedHours) || 0);
  const hourlyRate = Math.max(0, Number(input.hourlyRateTry) || 0);
  const ptSessions = Math.max(0, Math.round(Number(input.ptSessionsCount) || 0));
  const ptRate = Math.max(0, Number(input.ptCommissionPerSessionTry) || 0);
  const salesBonus = Math.max(0, Number(input.salesBonusTry) || 0);
  const deductions = Math.max(0, Number(input.deductionsTry) || 0);

  const hourlyEarningsTry = Math.round(workedHours * hourlyRate * 100) / 100;
  const ptCommissionTotalTry = Math.round(ptSessions * ptRate * 100) / 100;
  const grossTotalTry =
    Math.round(
      (baseSalary + hourlyEarningsTry + ptCommissionTotalTry + salesBonus) * 100
    ) / 100;
  const netTotalTry = Math.max(
    0,
    Math.round((grossTotalTry - deductions) * 100) / 100
  );

  return {
    hourlyEarningsTry,
    ptCommissionTotalTry,
    grossTotalTry,
    netTotalTry,
  };
}

function escapeCsvCell(value: string | number | undefined): string {
  const text = String(value ?? '');
  if (/[",;\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildPayrollCsv(records: StaffPayrollDoc[]): string {
  const headers = [
    'Dönem',
    'Personel',
    'Görev',
    'Sabit Maaş (TL)',
    'Çalışma Saati',
    'Saatlik Ücret (TL)',
    'PT Seans Sayısı',
    'PT Seans Primi (TL)',
    'Satış Primi (TL)',
    'Kesintiler (TL)',
    'Net Ödeme (TL)',
    'Durum',
    'Not',
  ];

  const rows = records.map((r) =>
    [
      r.periodMonth,
      r.staffName,
      STAFF_ROLE_LABELS[r.staffRole] || r.staffRole,
      r.baseSalaryTry,
      r.workedHours,
      r.hourlyRateTry,
      r.ptSessionsCount,
      r.ptCommissionPerSessionTry,
      r.salesBonusTry,
      r.deductionsTry,
      r.netTotalTry,
      PAYROLL_STATUS_LABELS[r.status] || r.status,
      r.notes || '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return ['\uFEFF' + headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function downloadPayrollCsv(
  records: StaffPayrollDoc[],
  periodLabel = 'tum-donemler'
): void {
  const csv = buildPayrollCsv(records);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `akin-fitness-bordro-${periodLabel}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
