import type { DietaryFilterTag } from '../types/fitness';
import type {
  MacroTargetsValues,
  WeeklyNutritionSummary,
} from './nutritionHelpers';

export interface WeeklyNutritionAnalytics {
  calorieAdherencePct: number;
  proteinAdherencePct: number;
  carbsAdherencePct: number;
  fatAdherencePct: number;
  waterAdherencePct: number;
  overallScore: number;
  bestDayLabel: string | null;
  lowestWaterDayLabel: string | null;
  insights: string[];
}

function clampPct(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.min(160, Math.round(value));
}

export function computeWeeklyNutritionAnalytics(
  summary: WeeklyNutritionSummary,
  targets: MacroTargetsValues
): WeeklyNutritionAnalytics {
  const calorieAdherencePct =
    targets.dailyCalorieTarget > 0
      ? clampPct((summary.avgCalories / targets.dailyCalorieTarget) * 100)
      : 0;
  const proteinAdherencePct =
    targets.proteinTargetG > 0
      ? clampPct((summary.avgProteinG / targets.proteinTargetG) * 100)
      : 0;
  const carbsAdherencePct =
    targets.carbsTargetG > 0
      ? clampPct((summary.avgCarbsG / targets.carbsTargetG) * 100)
      : 0;
  const fatAdherencePct =
    targets.fatTargetG > 0
      ? clampPct((summary.avgFatG / targets.fatTargetG) * 100)
      : 0;
  const waterAdherencePct =
    targets.waterTargetMl > 0
      ? clampPct((summary.avgWaterMl / targets.waterTargetMl) * 100)
      : 0;

  const distanceScore = (pct: number) =>
    pct === 0 ? 0 : Math.max(0, 100 - Math.abs(100 - pct));

  const overallScore =
    summary.loggedDaysCount === 0
      ? 0
      : Math.round(
          distanceScore(calorieAdherencePct) * 0.35 +
            Math.min(100, proteinAdherencePct) * 0.3 +
            Math.min(100, waterAdherencePct) * 0.2 +
            (summary.loggedDaysCount / 7) * 100 * 0.15
        );

  const loggedDays = summary.days.filter((d) => d.calories > 0);
  const bestDay =
    loggedDays.length > 0
      ? [...loggedDays].sort((a, b) => {
          const diffA = Math.abs(a.calories - targets.dailyCalorieTarget);
          const diffB = Math.abs(b.calories - targets.dailyCalorieTarget);
          return diffA - diffB;
        })[0]
      : null;

  const lowestWaterDay =
    summary.days.length > 0
      ? [...summary.days].sort((a, b) => a.waterMl - b.waterMl)[0]
      : null;

  const insights: string[] = [];
  if (summary.loggedDaysCount < 4) {
    insights.push(
      `Son 7 günde ${summary.loggedDaysCount} gün öğün kaydı girildi; daha net haftalık trend için en az 5 gün kayıt tutun.`
    );
  } else {
    insights.push(
      `Son 7 günde ${summary.loggedDaysCount} gün düzenli öğün takibi yaptınız (${summary.onTargetDaysCount} gün hedef kalori bandında).`
    );
  }

  if (proteinAdherencePct > 0 && proteinAdherencePct < 85) {
    insights.push(
      `Ortalama protein alımınız (${summary.avgProteinG}g) hedefin %${proteinAdherencePct} düzeyinde; ara öğünlere yüksek proteinli seçenek ekleyin.`
    );
  } else if (proteinAdherencePct >= 85) {
    insights.push(
      `Protein hedef uyumunuz güçlü (%${proteinAdherencePct} · ortalama ${summary.avgProteinG}g/gün).`
    );
  }

  if (waterAdherencePct < 80) {
    insights.push(
      `Günlük ortalama su tüketiminiz ${(summary.avgWaterMl / 1000).toFixed(2)} L (hedefin %${waterAdherencePct}'i). Su hatırlatıcısını aktif etmeniz önerilir.`
    );
  } else {
    insights.push(
      `Hidrasyon dengeniz hedefinize yakın (%${waterAdherencePct} · haftalık ${(summary.totalWaterMl / 1000).toFixed(1)} L).`
    );
  }

  return {
    calorieAdherencePct,
    proteinAdherencePct,
    carbsAdherencePct,
    fatAdherencePct,
    waterAdherencePct,
    overallScore,
    bestDayLabel: bestDay ? bestDay.dateStr : null,
    lowestWaterDayLabel: lowestWaterDay ? lowestWaterDay.dateStr : null,
    insights,
  };
}

function transliterateAscii(input: string): string {
  return input
    .replace(/ğ/g, 'g')
    .replace(/Ğ/g, 'G')
    .replace(/ü/g, 'u')
    .replace(/Ü/g, 'U')
    .replace(/ş/g, 's')
    .replace(/Ş/g, 'S')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .replace(/ö/g, 'o')
    .replace(/Ö/g, 'O')
    .replace(/ç/g, 'c')
    .replace(/Ç/g, 'C')
    .replace(/—/g, '-')
    .replace(/·/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function escapePdfLiteral(input: string): string {
  return transliterateAscii(input)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function asciiBytes(str: string): Uint8Array {
  const arr = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    arr[i] = str.charCodeAt(i) & 0xff;
  }
  return arr;
}

function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, item) => sum + item.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function assemblePdf(objects: Array<Uint8Array[]>): Uint8Array {
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let bytePos = 0;

  const push = (buf: Uint8Array) => {
    chunks.push(buf);
    bytePos += buf.length;
  };

  push(asciiBytes('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'));
  objects.forEach((parts, idx) => {
    offsets.push(bytePos);
    push(asciiBytes(`${idx + 1} 0 obj\n`));
    for (const part of parts) push(part);
    push(asciiBytes('\nendobj\n'));
  });

  const xrefPos = bytePos;
  push(asciiBytes(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`));
  for (let i = 1; i <= objects.length; i++) {
    push(asciiBytes(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`));
  }
  push(
    asciiBytes(
      `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`
    )
  );
  return concatBytes(chunks);
}

export interface WeeklyNutritionPdfInput {
  memberName: string;
  summary: WeeklyNutritionSummary;
  targets: MacroTargetsValues;
  dietaryTags?: DietaryFilterTag[];
  allergyNotes?: string;
}

/**
 * Sıfır bağımlılıklı gerçek %PDF-1.4 A4 Haftalık Beslenme Raporu baytları üretir.
 */
export function generateWeeklyNutritionReportPdfBytes(
  input: WeeklyNutritionPdfInput
): Uint8Array {
  const analytics = computeWeeklyNutritionAnalytics(
    input.summary,
    input.targets
  );
  const firstDay = input.summary.days[0]?.dateStr || '';
  const lastDay =
    input.summary.days[input.summary.days.length - 1]?.dateStr || '';

  const lines: Array<{ y: number; size: number; bold?: boolean; text: string }> = [
    { y: 792, size: 17, bold: true, text: 'AKIN FITNESS SALONU' },
    {
      y: 772,
      size: 11,
      bold: true,
      text: 'HAFTALIK BESLENME VE HIDRASYON RAPORU',
    },
    {
      y: 750,
      size: 10,
      text: `Uye: ${input.memberName || 'Uye'}  |  Donem: ${firstDay} - ${lastDay}`,
    },
    {
      y: 734,
      size: 10,
      text: `Genel Uyum Skoru: ${analytics.overallScore}/100  |  Kayitli Gun: ${input.summary.loggedDaysCount}/7  |  Hedef Bandinda: ${input.summary.onTargetDaysCount} gun`,
    },
    {
      y: 706,
      size: 11,
      bold: true,
      text: '1. HAFTALIK ORTALAMALAR VE HEDEF UYUMU',
    },
    {
      y: 688,
      size: 10,
      text: `Kalori: ${input.summary.avgCalories} kcal / Hedef ${input.targets.dailyCalorieTarget} kcal (%${analytics.calorieAdherencePct})`,
    },
    {
      y: 672,
      size: 10,
      text: `Protein: ${input.summary.avgProteinG} g / Hedef ${input.targets.proteinTargetG} g (%${analytics.proteinAdherencePct})`,
    },
    {
      y: 656,
      size: 10,
      text: `Karbonhidrat: ${input.summary.avgCarbsG} g / Hedef ${input.targets.carbsTargetG} g (%${analytics.carbsAdherencePct})`,
    },
    {
      y: 640,
      size: 10,
      text: `Yag: ${input.summary.avgFatG} g / Hedef ${input.targets.fatTargetG} g (%${analytics.fatAdherencePct})`,
    },
    {
      y: 624,
      size: 10,
      text: `Su Tuketimi: Ort. ${(input.summary.avgWaterMl / 1000).toFixed(2)} L/gun (Toplam ${(input.summary.totalWaterMl / 1000).toFixed(1)} L, %${analytics.waterAdherencePct})`,
    },
    ...(input.dietaryTags && input.dietaryTags.length > 0
      ? [
          {
            y: 606,
            size: 9,
            text: `Aktif Diyet Filtreleri: ${input.dietaryTags.join(', ')}${input.allergyNotes ? ` | Alerji: ${input.allergyNotes}` : ''}`,
          },
        ]
      : []),
    { y: 576, size: 11, bold: true, text: '2. 7 GUNLUK DETAY TABLOSU' },
    {
      y: 558,
      size: 9,
      bold: true,
      text: 'Tarih         Ogun    Kalori      Protein    Karb      Yag       Su (L)',
    },
  ];

  let cursorY = 540;
  for (const day of input.summary.days) {
    const row = `${day.dateStr.padEnd(14)}${String(day.mealCount).padEnd(8)}${`${day.calories} kcal`.padEnd(12)}${`${day.proteinG} g`.padEnd(11)}${`${day.carbsG} g`.padEnd(10)}${`${day.fatG} g`.padEnd(10)}${(day.waterMl / 1000).toFixed(2)} L`;
    lines.push({ y: cursorY, size: 9, text: row });
    cursorY -= 18;
  }

  cursorY -= 16;
  lines.push({
    y: cursorY,
    size: 11,
    bold: true,
    text: '3. HAFTALIK DEGERLENDIRME VE ONERILER',
  });
  cursorY -= 18;
  for (const insight of analytics.insights) {
    const words = transliterateAscii(insight).split(/\s+/);
    let current = '- ';
    for (const word of words) {
      if ((current + word).length > 86) {
        lines.push({ y: cursorY, size: 9, text: current.trimEnd() });
        cursorY -= 14;
        current = '  ';
      }
      current += `${word} `;
    }
    if (current.trim()) {
      lines.push({ y: cursorY, size: 9, text: current.trimEnd() });
      cursorY -= 16;
    }
  }

  lines.push({
    y: 54,
    size: 8,
    text: 'Bilgilendirme: Bu rapor genel sporcu beslenme takibi amaclidir; tibbi veya klinik diyetisyen recetesi yerine gecmez.',
  });

  const streamOps: string[] = [
    '0.07 0.08 0.09 rg 0 740 595 102 re f',
    '0 0.72 0.34 rg 0 737 595 3 re f',
  ];

  for (const line of lines) {
    const isHeader = line.y >= 742;
    const fontKey = line.bold ? '/F2' : '/F1';
    const color = isHeader ? '0.96 0.98 0.99 rg' : '0.12 0.14 0.18 rg';
    streamOps.push(
      `BT ${color} ${fontKey} ${line.size} Tf 42 ${line.y} Td (${escapePdfLiteral(line.text)}) Tj ET`
    );
  }

  const contentBytes = asciiBytes(streamOps.join('\n'));
  return assemblePdf([
    [asciiBytes('<< /Type /Catalog /Pages 2 0 R >>')],
    [asciiBytes('<< /Type /Pages /Kids [3 0 R] /Count 1 >>')],
    [
      asciiBytes(
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>'
      ),
    ],
    [asciiBytes('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')],
    [asciiBytes('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>')],
    [
      asciiBytes(`<< /Length ${contentBytes.length} >>\nstream\n`),
      contentBytes,
      asciiBytes('\nendstream'),
    ],
  ]);
}

export function downloadWeeklyNutritionReportPdf(
  input: WeeklyNutritionPdfInput
): void {
  const bytes = generateWeeklyNutritionReportPdfBytes(input);
  const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const lastDay =
    input.summary.days[input.summary.days.length - 1]?.dateStr || 'haftalik';
  const a = document.createElement('a');
  a.href = url;
  a.download = `akin-fitness-beslenme-raporu-${lastDay}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadWeeklyNutritionCsv(
  summary: WeeklyNutritionSummary
): void {
  const header = 'Tarih,OgunSayisi,Kalori_kcal,Protein_g,Karbonhidrat_g,Yag_g,Su_ml';
  const rows = summary.days.map(
    (d) =>
      `${d.dateStr},${d.mealCount},${d.calories},${d.proteinG},${d.carbsG},${d.fatG},${d.waterMl}`
  );
  const csv = [header, ...rows].join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const lastDay = summary.days[summary.days.length - 1]?.dateStr || 'haftalik';
  const a = document.createElement('a');
  a.href = url;
  a.download = `akin-fitness-beslenme-${lastDay}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
