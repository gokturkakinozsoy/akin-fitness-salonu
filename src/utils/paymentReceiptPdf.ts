import QRCode from 'qrcode';
import type { BillingTaxInfo, MembershipPaymentDoc } from '../types/fitness';
import {
  buildEArchiveInvoiceMetadata,
  PRICING_TIER_LABELS,
} from '../../shared/pricing/membershipPricing';
import {
  formatCurrencyTry,
  formatTurkishDate,
  getTurkeyDateStr,
} from './membershipHelpers';

export type ReceiptDocumentKind = 'receipt' | 'e-archive';

export interface PaymentReceiptData {
  documentKind: ReceiptDocumentKind;
  receiptNumber: string;
  eArchiveInvoiceNo: string;
  eArchiveEttn: string;
  paymentId: string;
  issuedDate: string;
  memberName: string;
  billingTitle: string;
  billingTaxId: string;
  billingTaxOffice: string;
  sellerTitle: string;
  sellerTaxId: string;
  sellerTaxOffice: string;
  packageName: string;
  durationMonths: number;
  transactionType: string;
  paymentMethod: string;
  providerLabel: string;
  providerTransactionId: string;
  maskedCard: string;
  periodStart: string;
  periodEnd: string;
  originalAmountTry: number;
  discountAmountTry: number;
  couponCode?: string;
  pricingTierLabel?: string;
  referralCodeUsed?: string;
  installmentCount: number;
  monthlyInstallmentTry: number;
  autoRenew: boolean;
  grossAmountTry: number;
  netAmountTry: number;
  vatRatePct: number;
  vatAmountTry: number;
  statusLabel: string;
  verificationPayload: string;
}

export function buildReceiptNumber(
  payment: Pick<
    MembershipPaymentDoc,
    'id' | 'receiptNumber' | 'paidDate' | 'periodStart'
  >
): string {
  if (payment.receiptNumber && payment.receiptNumber.trim()) {
    return payment.receiptNumber.trim();
  }
  const dateSource =
    payment.paidDate || payment.periodStart || getTurkeyDateStr();
  const year = /^\d{4}/.test(dateSource)
    ? dateSource.slice(0, 4)
    : String(new Date().getFullYear());
  const cleanId = (payment.id || '000000')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  const suffix = cleanId.slice(-6).padStart(6, '0');
  return `AF-${year}-${suffix}`;
}

export function buildPaymentReceiptData(
  payment: MembershipPaymentDoc,
  locale: 'tr' | 'en' = 'tr',
  documentKind: ReceiptDocumentKind = 'receipt',
  billingOverride?: BillingTaxInfo
): PaymentReceiptData {
  const receiptNumber = buildReceiptNumber(payment);
  const issuedDate =
    payment.paidDate || payment.periodStart || getTurkeyDateStr();
  const fallbackArchive = buildEArchiveInvoiceMetadata(
    payment.providerTransactionId || payment.id,
    issuedDate
  );
  const eArchiveInvoiceNo =
    payment.eArchiveInvoiceNo?.trim() || fallbackArchive.eArchiveInvoiceNo;
  const eArchiveEttn =
    payment.eArchiveEttn?.trim() || fallbackArchive.eArchiveEttn;

  const grossAmountTry = Math.max(0, Number(payment.amountTry) || 0);
  const originalAmountTry = Math.max(
    grossAmountTry,
    Number(payment.originalAmountTry) || grossAmountTry
  );
  const discountAmountTry = Math.max(
    0,
    Number(payment.discountAmountTry) ||
      Math.max(0, originalAmountTry - grossAmountTry)
  );
  const vatRatePct = 20;
  const netAmountTry = Number(
    (grossAmountTry / (1 + vatRatePct / 100)).toFixed(2)
  );
  const vatAmountTry = Number((grossAmountTry - netAmountTry).toFixed(2));
  const installmentCount = Math.max(1, Number(payment.installmentCount) || 1);
  const monthlyInstallmentTry =
    Number(payment.monthlyInstallmentTry) ||
    (installmentCount > 1
      ? Number((grossAmountTry / installmentCount).toFixed(2))
      : grossAmountTry);

  let providerLabel: string = payment.paymentMethod;
  if (payment.paymentProvider === 'stripe') {
    providerLabel = locale === 'en' ? 'Stripe Virtual POS' : 'Stripe Sanal POS';
  } else if (payment.paymentProvider === 'iyzico') {
    providerLabel = locale === 'en' ? 'iyzico Virtual POS' : 'iyzico Sanal POS';
  }

  const maskedCard = payment.cardLast4
    ? `${payment.cardBrand ? `${payment.cardBrand} ` : ''}•••• ${payment.cardLast4}`
    : '';

  const providerTransactionId =
    payment.providerTransactionId?.trim() || payment.id;

  const statusLabel =
    payment.status === 'ödendi'
      ? locale === 'en'
        ? 'PAID'
        : 'ÖDENDİ'
      : payment.status.toUpperCase();

  const memberName =
    payment.memberName || (locale === 'en' ? 'Member' : 'Üye');
  const billingTitle =
    billingOverride?.billingTitle?.trim() ||
    payment.billingTitle?.trim() ||
    memberName;
  const billingTaxId =
    billingOverride?.billingTaxId?.trim() ||
    payment.billingTaxId?.trim() ||
    '11111111111';
  const billingTaxOffice =
    billingOverride?.billingTaxOffice?.trim() ||
    payment.billingTaxOffice?.trim() ||
    (locale === 'en' ? 'Individual / Retail' : 'Bireysel / Nihai Tüketici');

  const pricingTierLabel =
    payment.pricingTier && payment.pricingTier !== 'standart'
      ? PRICING_TIER_LABELS[payment.pricingTier]
      : undefined;

  const verificationPayload =
    documentKind === 'e-archive'
      ? `GIB-EARSIV|${eArchiveInvoiceNo}|${eArchiveEttn}|${grossAmountTry}TRY|${issuedDate}`
      : `AKIN-RECEIPT|${receiptNumber}|${payment.id}|${grossAmountTry}TRY|${issuedDate}`;

  return {
    documentKind,
    receiptNumber,
    eArchiveInvoiceNo,
    eArchiveEttn,
    paymentId: payment.id,
    issuedDate,
    memberName,
    billingTitle,
    billingTaxId,
    billingTaxOffice,
    sellerTitle: 'AKIN FITNESS SPOR HIZMETLERI LTD. STI.',
    sellerTaxId: '3820541902',
    sellerTaxOffice: 'Kadikoy V.D.',
    packageName: payment.packageName,
    durationMonths: payment.durationMonths,
    transactionType: payment.transactionType,
    paymentMethod: payment.paymentMethod,
    providerLabel,
    providerTransactionId,
    maskedCard,
    periodStart: payment.periodStart,
    periodEnd: payment.periodEnd,
    originalAmountTry,
    discountAmountTry,
    couponCode: payment.couponCode,
    pricingTierLabel,
    referralCodeUsed: payment.referralCodeUsed,
    installmentCount,
    monthlyInstallmentTry,
    autoRenew: Boolean(payment.autoRenew),
    grossAmountTry,
    netAmountTry,
    vatRatePct,
    vatAmountTry,
    statusLabel,
    verificationPayload,
  };
}

function transliterateTurkishAscii(input: string): string {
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
    .replace(/₺/g, 'TRY ')
    .replace(/•/g, '*')
    .replace(/—/g, '-')
    .replace(/·/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function escapePdfLiteralString(input: string): string {
  return transliterateTurkishAscii(input)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function concatUint8Arrays(chunks: Uint8Array[]): Uint8Array {
  const totalLength = chunks.reduce((sum, arr) => sum + arr.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}

function asciiBytes(str: string): Uint8Array {
  const arr = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    arr[i] = str.charCodeAt(i) & 0xff;
  }
  return arr;
}

function assemblePdfDocument(objects: Array<Uint8Array[]>): Uint8Array {
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let bytePos = 0;

  const pushChunk = (c: Uint8Array) => {
    chunks.push(c);
    bytePos += c.length;
  };

  pushChunk(asciiBytes('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'));

  objects.forEach((objParts, idx) => {
    offsets.push(bytePos);
    pushChunk(asciiBytes(`${idx + 1} 0 obj\n`));
    for (const part of objParts) {
      pushChunk(part);
    }
    pushChunk(asciiBytes('\nendobj\n'));
  });

  const xrefOffset = bytePos;
  pushChunk(asciiBytes(`xref\n0 ${objects.length + 1}\n`));
  pushChunk(asciiBytes('0000000000 65535 f \n'));
  for (let i = 1; i <= objects.length; i++) {
    const padded = String(offsets[i]).padStart(10, '0');
    pushChunk(asciiBytes(`${padded} 00000 n \n`));
  }

  pushChunk(
    asciiBytes(
      `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
    )
  );

  return concatUint8Arrays(chunks);
}

/**
 * Canvas erişilemeyen ortamlarda (ör. headless testler) standart vektörel %PDF-1.4 A4 makbuz veya e-Arşiv Fatura üretir.
 */
export function buildVectorFallbackReceiptPdfBytes(
  receipt: PaymentReceiptData
): Uint8Array {
  const isEArchive = receipt.documentKind === 'e-archive';
  const lines: Array<{ y: number; size: number; bold?: boolean; text: string }> = [
    { y: 788, size: 17, bold: true, text: 'AKIN FITNESS SALONU' },
    {
      y: 768,
      size: 11,
      text: isEArchive
        ? 'GIB e-ARSIV FATURA / ELECTRONIC ARCHIVE INVOICE'
        : 'ELEKTRONIK ODEME MAKBUZU / PAYMENT RECEIPT',
    },
    {
      y: 734,
      size: 10,
      bold: true,
      text: isEArchive
        ? `Fatura No: ${receipt.eArchiveInvoiceNo}  |  Makbuz: ${receipt.receiptNumber}`
        : `Makbuz No: ${receipt.receiptNumber}`,
    },
    ...(isEArchive
      ? [
          { y: 718, size: 9, text: `ETTN: ${receipt.eArchiveEttn}` },
          {
            y: 702,
            size: 9,
            text: `Satici: ${receipt.sellerTitle} | VKN: ${receipt.sellerTaxId} (${receipt.sellerTaxOffice})`,
          },
          {
            y: 686,
            size: 9,
            text: `Alici: ${receipt.billingTitle} | VKN/TCKN: ${receipt.billingTaxId} (${receipt.billingTaxOffice})`,
          },
        ]
      : [
          { y: 716, size: 10, text: `Duzenlenme Tarihi: ${receipt.issuedDate}` },
          { y: 700, size: 10, text: `Durum: ${receipt.statusLabel}` },
          { y: 676, size: 10, bold: true, text: `Uye: ${receipt.memberName}` },
        ]),
    { y: 656, size: 10, text: `Duzenlenme Tarihi: ${receipt.issuedDate} | Durum: ${receipt.statusLabel}` },
    { y: 638, size: 10, text: `Islem Turu: ${receipt.transactionType}` },
    {
      y: 620,
      size: 10,
      text: `Paket / Hizmet: ${receipt.packageName} (${receipt.durationMonths} Ay)`,
    },
    {
      y: 602,
      size: 10,
      text: `Hizmet Donemi: ${receipt.periodStart} - ${receipt.periodEnd}`,
    },
    {
      y: 584,
      size: 10,
      text: `Odeme Kanali: ${receipt.providerLabel}${
        receipt.autoRenew ? ' (Otomatik Yenileme)' : ''
      }`,
    },
    {
      y: 566,
      size: 10,
      text: `Islem Referans No: ${receipt.providerTransactionId}`,
    },
    ...(receipt.installmentCount > 1
      ? [
          {
            y: 548,
            size: 10,
            text: `Taksit Plani: ${receipt.installmentCount} Taksit x ${receipt.monthlyInstallmentTry.toFixed(
              2
            )} TRY`,
          },
        ]
      : []),
    ...(receipt.maskedCard
      ? [{ y: 530, size: 10, text: `Kart Bilgisi: ${receipt.maskedCard}` }]
      : []),
    ...(receipt.discountAmountTry > 0
      ? [
          {
            y: 504,
            size: 10,
            text: `Liste Fiyati: ${receipt.originalAmountTry.toFixed(
              2
            )} TRY | Indirim: -${receipt.discountAmountTry.toFixed(2)} TRY${
              receipt.couponCode ? ` (${receipt.couponCode})` : ''
            }`,
          },
        ]
      : []),
    {
      y: 484,
      size: 10,
      text: `Matrah (KDV Haric): ${receipt.netAmountTry.toFixed(2)} TRY`,
    },
    {
      y: 466,
      size: 10,
      text: `KDV (%${receipt.vatRatePct}): ${receipt.vatAmountTry.toFixed(2)} TRY`,
    },
    {
      y: 444,
      size: 13,
      bold: true,
      text: `GENEL TOPLAM: ${receipt.grossAmountTry.toFixed(2)} TRY`,
    },
    {
      y: 404,
      size: 8,
      text: `Dogrulama Kodu: ${receipt.verificationPayload}`,
    },
    ...(isEArchive
      ? [
          {
            y: 386,
            size: 8,
            text: 'e-Arsiv izni kapsaminda elektronik ortamda duzenlenmistir. G.I.B. portalindan ETTN ile dogrulanabilir.',
          },
        ]
      : []),
  ];

  const streamOps = [
    '0.07 0.08 0.09 rg 42 752 511 54 re f',
    '0.00 1.00 0.40 rg 42 749 511 3 re f',
    ...lines.map((line) => {
      const font = line.bold ? '/F2' : '/F1';
      const color = line.y >= 755 ? '1 1 1 rg' : '0.10 0.12 0.15 rg';
      return `${color} BT ${font} ${line.size} Tf 52 ${line.y} Td (${escapePdfLiteralString(
        line.text
      )}) Tj ET`;
    }),
  ].join('\n');

  const streamBytes = asciiBytes(streamOps);

  return assemblePdfDocument([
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
      asciiBytes(`<< /Length ${streamBytes.length} >>\nstream\n`),
      streamBytes,
      asciiBytes('\nendstream'),
    ],
  ]);
}

export function buildJpegEmbeddedA4PdfBytes(
  jpegBytes: Uint8Array,
  widthPx: number,
  heightPx: number
): Uint8Array {
  const contentOps = 'q\n595 0 0 842 0 0 cm\n/Im1 Do\nQ\n';
  const contentBytes = asciiBytes(contentOps);

  return assemblePdfDocument([
    [asciiBytes('<< /Type /Catalog /Pages 2 0 R >>')],
    [asciiBytes('<< /Type /Pages /Kids [3 0 R] /Count 1 >>')],
    [
      asciiBytes(
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>'
      ),
    ],
    [
      asciiBytes(
        `<< /Type /XObject /Subtype /Image /Width ${widthPx} /Height ${heightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
      ),
      jpegBytes,
      asciiBytes('\nendstream'),
    ],
    [
      asciiBytes(`<< /Length ${contentBytes.length} >>\nstream\n`),
      contentBytes,
      asciiBytes('\nendstream'),
    ],
  ]);
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array | null {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return null;
  const base64 = dataUrl.slice(commaIdx + 1);
  const binStr = atob(base64);
  const out = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    out[i] = binStr.charCodeAt(i);
  }
  return out;
}

async function renderReceiptCanvasJpeg(
  receipt: PaymentReceiptData,
  locale: 'tr' | 'en'
): Promise<{ jpegBytes: Uint8Array; width: number; height: number } | null> {
  if (typeof document === 'undefined') return null;

  const width = 1240;
  const height = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) return null;

  const isEn = locale === 'en';
  const isEArchive = receipt.documentKind === 'e-archive';
  const dateLocale = isEn ? 'en-US' : 'tr-TR';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#121416';
  ctx.fillRect(0, 0, width, 240);
  ctx.fillStyle = '#00ff66';
  ctx.fillRect(0, 240, width, 8);

  ctx.fillStyle = '#00ff66';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(
    isEArchive
      ? isEn
        ? 'E-ARCHIVE INVOICE (GIB)'
        : 'GİB e-ARŞİV FATURA'
      : isEn
      ? 'PAYMENT RECEIPT'
      : 'ELEKTRONİK ÖDEME MAKBUZU',
    84,
    76
  );

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('AKIN FİTNESS SALONU', 84, 134);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '21px sans-serif';
  ctx.fillText(
    isEArchive
      ? `${receipt.sellerTitle} · VKN: ${receipt.sellerTaxId} (${receipt.sellerTaxOffice})`
      : isEn
      ? 'Membership, Dues & Virtual POS Transaction Confirmation'
      : 'Üyelik, Aidat & Sanal POS Tahsilat Belgesi',
    84,
    180
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '20px sans-serif';
  ctx.fillText(
    isEArchive
      ? isEn
        ? 'Invoice No'
        : 'e-Arşiv Fatura No'
      : isEn
      ? 'Receipt No'
      : 'Makbuz No',
    width - 84,
    84
  );
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px monospace';
  ctx.fillText(
    isEArchive ? receipt.eArchiveInvoiceNo : receipt.receiptNumber,
    width - 84,
    124
  );
  ctx.fillStyle = '#00ff66';
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText(receipt.statusLabel, width - 84, 168);
  ctx.textAlign = 'left';

  let cursorY = 308;
  const rowGap = 62;

  const drawRow = (label: string, value: string, mono = false) => {
    ctx!.fillStyle = '#64748b';
    ctx!.font = '600 20px sans-serif';
    ctx!.fillText(label, 84, cursorY);

    ctx!.fillStyle = '#0f172a';
    ctx!.font = mono ? 'bold 21px monospace' : '600 22px sans-serif';
    ctx!.textAlign = 'right';
    ctx!.fillText(value, width - 84, cursorY);
    ctx!.textAlign = 'left';

    ctx!.strokeStyle = '#e2e8f0';
    ctx!.lineWidth = 1.5;
    ctx!.beginPath();
    ctx!.moveTo(84, cursorY + 20);
    ctx!.lineTo(width - 84, cursorY + 20);
    ctx!.stroke();
    cursorY += rowGap;
  };

  if (isEArchive) {
    drawRow('ETTN', receipt.eArchiveEttn, true);
    drawRow(
      isEn ? 'Buyer / Billing Title' : 'Alıcı / Fatura Unvanı',
      receipt.billingTitle
    );
    drawRow(
      isEn ? 'Tax ID / TCKN' : 'VKN / TCKN & Vergi Dairesi',
      `${receipt.billingTaxId} · ${receipt.billingTaxOffice}`,
      true
    );
  } else {
    drawRow(isEn ? 'Member Name' : 'Üye Adı Soyadı', receipt.memberName);
  }

  drawRow(
    isEn ? 'Issue Date' : 'Düzenlenme Tarihi',
    formatTurkishDate(receipt.issuedDate, dateLocale)
  );
  drawRow(isEn ? 'Transaction Type' : 'İşlem Türü', receipt.transactionType);
  drawRow(
    isEn ? 'Package / Service' : 'Paket / Hizmet',
    `${receipt.packageName} (${receipt.durationMonths} ${isEn ? 'mo' : 'Ay'})`
  );
  drawRow(
    isEn ? 'Service Period' : 'Hizmet Dönemi',
    `${formatTurkishDate(receipt.periodStart, dateLocale)} — ${formatTurkishDate(
      receipt.periodEnd,
      dateLocale
    )}`
  );
  drawRow(
    isEn ? 'Payment Channel' : 'Ödeme Kanalı',
    `${receipt.providerLabel}${
      receipt.autoRenew
        ? isEn
          ? ' (Auto-Renew)'
          : ' (Otomatik Yenileme)'
        : ''
    }`
  );
  drawRow(
    isEn ? 'Reference / Transaction ID' : 'Referans / İşlem No',
    receipt.providerTransactionId,
    true
  );
  if (receipt.installmentCount > 1) {
    drawRow(
      isEn ? 'Installment Plan' : 'Taksit Planı',
      `${receipt.installmentCount} x ${receipt.monthlyInstallmentTry.toFixed(2)} TL`
    );
  }
  if (receipt.couponCode || receipt.pricingTierLabel || receipt.referralCodeUsed) {
    const campaignDesc = [
      receipt.pricingTierLabel,
      receipt.couponCode ? `Kupon: ${receipt.couponCode}` : null,
      receipt.referralCodeUsed ? `Davet: ${receipt.referralCodeUsed}` : null,
    ]
      .filter(Boolean)
      .join(' · ');
    drawRow(isEn ? 'Applied Campaign' : 'Uygulanan Kampanya', campaignDesc);
  }
  if (receipt.maskedCard) {
    drawRow(isEn ? 'Card' : 'Kart Bilgisi', receipt.maskedCard, true);
  }

  cursorY += 20;
  const boxHeight = receipt.discountAmountTry > 0 ? 290 : 240;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(84, cursorY, width - 168, boxHeight);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(84, cursorY, width - 168, boxHeight);

  const summaryRightX = width - 120;
  const summaryLeftX = 120;
  let sumY = cursorY + 50;

  if (receipt.discountAmountTry > 0) {
    ctx.fillStyle = '#475569';
    ctx.font = '600 22px sans-serif';
    ctx.fillText(
      isEn ? 'List Price / Discount' : 'Liste Tutarı / İndirim',
      summaryLeftX,
      sumY
    );
    ctx.textAlign = 'right';
    ctx.fillStyle = '#059669';
    ctx.font = '600 22px monospace';
    ctx.fillText(
      `${receipt.originalAmountTry.toFixed(2)} TL  (-${receipt.discountAmountTry.toFixed(2)} TL)`,
      summaryRightX,
      sumY
    );
    ctx.textAlign = 'left';
    sumY += 46;
  }

  ctx.fillStyle = '#475569';
  ctx.font = '600 22px sans-serif';
  ctx.fillText(
    isEn ? 'Tax Base (Excl. VAT)' : 'Matrah (KDV Hariç)',
    summaryLeftX,
    sumY
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0f172a';
  ctx.font = '600 23px monospace';
  ctx.fillText(`${receipt.netAmountTry.toFixed(2)} TL`, summaryRightX, sumY);
  sumY += 46;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#475569';
  ctx.font = '600 22px sans-serif';
  ctx.fillText(
    `${isEn ? 'VAT' : 'KDV'} (%${receipt.vatRatePct})`,
    summaryLeftX,
    sumY
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0f172a';
  ctx.font = '600 23px monospace';
  ctx.fillText(`${receipt.vatAmountTry.toFixed(2)} TL`, summaryRightX, sumY);
  sumY += 26;

  ctx.strokeStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(summaryLeftX, sumY);
  ctx.lineTo(summaryRightX, sumY);
  ctx.stroke();
  sumY += 54;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(
    isEn ? 'TOTAL PAID (VAT INCL.)' : 'GENEL TOPLAM (KDV DAHİL)',
    summaryLeftX,
    sumY
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = '#059669';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText(formatCurrencyTry(receipt.grossAmountTry), summaryRightX, sumY + 2);
  ctx.textAlign = 'left';

  const footerY = height - 260;
  try {
    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, receipt.verificationPayload, {
      width: 164,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    });
    ctx.drawImage(qrCanvas, 84, footerY);
  } catch {
    // QR çizimi opsiyoneldir
  }

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(
    isEArchive
      ? isEn
        ? 'e-Archive Invoice Verification (ETTN)'
        : 'e-Arşiv Fatura Elektronik Doğrulama'
      : isEn
      ? 'Electronic Verification'
      : 'Elektronik Makbuz Doğrulaması',
    275,
    footerY + 40
  );
  ctx.fillStyle = '#64748b';
  ctx.font = '19px sans-serif';
  ctx.fillText(
    isEArchive
      ? isEn
        ? 'Issued electronically under Turkish Revenue Administration (GIB) e-Archive regulations.'
        : 'e-Arşiv izni kapsamında elektronik ortamda düzenlenmiştir. ETTN ile doğrulanabilir.'
      : isEn
      ? 'This document serves as an official digital payment receipt for Akın Fitness Gym.'
      : 'Bu belge Akın Fitness Salonu üyelik ve aidat tahsilatı için düzenlenmiş dijital makbuzdur.',
    275,
    footerY + 80
  );
  ctx.font = '17px monospace';
  ctx.fillText(receipt.verificationPayload.slice(0, 72), 275, footerY + 118);

  try {
    const jpegUrl = canvas.toDataURL('image/jpeg', 0.93);
    const jpegBytes = dataUrlToUint8Array(jpegUrl);
    if (!jpegBytes || jpegBytes.length < 100) return null;
    return { jpegBytes, width, height };
  } catch {
    return null;
  }
}

export async function generatePaymentReceiptPdfBytes(
  payment: MembershipPaymentDoc,
  locale: 'tr' | 'en' = 'tr',
  documentKind: ReceiptDocumentKind = 'receipt',
  billingOverride?: BillingTaxInfo
): Promise<{
  bytes: Uint8Array;
  filename: string;
  receipt: PaymentReceiptData;
}> {
  const receipt = buildPaymentReceiptData(
    payment,
    locale,
    documentKind,
    billingOverride
  );
  const rendered = await renderReceiptCanvasJpeg(receipt, locale);
  const bytes = rendered
    ? buildJpegEmbeddedA4PdfBytes(
        rendered.jpegBytes,
        rendered.width,
        rendered.height
      )
    : buildVectorFallbackReceiptPdfBytes(receipt);

  const safeNum = (
    documentKind === 'e-archive'
      ? receipt.eArchiveInvoiceNo
      : receipt.receiptNumber
  ).replace(/[^a-zA-Z0-9_-]/g, '');
  const prefix =
    documentKind === 'e-archive'
      ? 'akin-fitness-e-arsiv-fatura'
      : 'akin-fitness-makbuz';

  return {
    bytes,
    filename: `${prefix}-${safeNum}.pdf`,
    receipt,
  };
}

export async function downloadPaymentReceiptPdf(
  payment: MembershipPaymentDoc,
  locale: 'tr' | 'en' = 'tr',
  documentKind: ReceiptDocumentKind = 'receipt',
  billingOverride?: BillingTaxInfo
): Promise<PaymentReceiptData> {
  const { bytes, filename, receipt } = await generatePaymentReceiptPdfBytes(
    payment,
    locale,
    documentKind,
    billingOverride
  );
  const arrayBuffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(arrayBuffer).set(bytes);
  const blob = new Blob([arrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);

  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return receipt;
}
