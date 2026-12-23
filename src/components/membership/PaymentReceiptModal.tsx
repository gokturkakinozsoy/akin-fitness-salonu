import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Download,
  FileText,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { BillingTaxInfo, MembershipPaymentDoc } from '../../types/fitness';
import {
  buildPaymentReceiptData,
  downloadPaymentReceiptPdf,
  type ReceiptDocumentKind,
} from '../../utils/paymentReceiptPdf';
import { updatePaymentBillingTaxInfo } from '../../services/membershipService';
import { formatCurrencyTry, formatTurkishDate } from '../../utils/membershipHelpers';

interface PaymentReceiptModalProps {
  payment: MembershipPaymentDoc | null;
  initialMode?: ReceiptDocumentKind;
  onClose: () => void;
  onPaymentUpdated?: (updated: MembershipPaymentDoc) => void;
}

export default function PaymentReceiptModal({
  payment,
  initialMode = 'receipt',
  onClose,
  onPaymentUpdated,
}: PaymentReceiptModalProps) {
  if (!payment) return null;
  return (
    <PaymentReceiptModalContent
      key={payment.id}
      payment={payment}
      initialMode={initialMode}
      onClose={onClose}
      onPaymentUpdated={onPaymentUpdated}
    />
  );
}

function PaymentReceiptModalContent({
  payment,
  initialMode = 'receipt',
  onClose,
  onPaymentUpdated,
}: {
  payment: MembershipPaymentDoc;
  initialMode?: ReceiptDocumentKind;
  onClose: () => void;
  onPaymentUpdated?: (updated: MembershipPaymentDoc) => void;
}) {
  const { t, i18n } = useTranslation();
  const locale: 'tr' | 'en' = i18n.language?.startsWith('en') ? 'en' : 'tr';
  const dateLocale = locale === 'en' ? 'en-US' : 'tr-TR';

  const [documentKind, setDocumentKind] =
    useState<ReceiptDocumentKind>(initialMode);
  const [billingTitle, setBillingTitle] = useState(
    payment.billingTitle || payment.memberName || ''
  );
  const [billingTaxId, setBillingTaxId] = useState(payment.billingTaxId || '');
  const [billingTaxOffice, setBillingTaxOffice] = useState(
    payment.billingTaxOffice || ''
  );
  const [showBillingForm, setShowBillingForm] = useState(false);
  const [savingBilling, setSavingBilling] = useState(false);
  const [billingSavedMsg, setBillingSavedMsg] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const billingOverride: BillingTaxInfo = useMemo(
    () => ({
      billingTitle: billingTitle.trim() || undefined,
      billingTaxId: billingTaxId.trim() || undefined,
      billingTaxOffice: billingTaxOffice.trim() || undefined,
    }),
    [billingTitle, billingTaxId, billingTaxOffice]
  );

  const receipt = useMemo(
    () => buildPaymentReceiptData(payment, locale, documentKind, billingOverride),
    [payment, locale, documentKind, billingOverride]
  );

  const handleSaveBillingInfo = async () => {
    const cleanTaxId = billingTaxId.replace(/\D/g, '');
    if (cleanTaxId && cleanTaxId.length !== 10 && cleanTaxId.length !== 11) {
      setDownloadError('VKN 10, TCKN 11 rakamdan oluşmalıdır.');
      return;
    }
    setDownloadError(null);
    setSavingBilling(true);
    try {
      await updatePaymentBillingTaxInfo({
        userId: payment.userId,
        paymentId: payment.id,
        billingTaxInfo: {
          billingTitle: billingTitle.trim(),
          billingTaxId: cleanTaxId,
          billingTaxOffice: billingTaxOffice.trim(),
        },
        eArchiveInvoiceNo: receipt.eArchiveInvoiceNo,
        eArchiveEttn: receipt.eArchiveEttn,
      });
      onPaymentUpdated?.({
        ...payment,
        billingTitle: billingTitle.trim() || undefined,
        billingTaxId: cleanTaxId || undefined,
        billingTaxOffice: billingTaxOffice.trim() || undefined,
        eArchiveInvoiceNo: receipt.eArchiveInvoiceNo,
        eArchiveEttn: receipt.eArchiveEttn,
      });
      setBillingSavedMsg('Fatura bilgileri kaydedildi.');
      setShowBillingForm(false);
      setTimeout(() => setBillingSavedMsg(null), 2500);
    } catch {
      setDownloadError('Fatura bilgileri kaydedilemedi.');
    } finally {
      setSavingBilling(false);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloading(true);
    setDownloadError(null);
    try {
      await downloadPaymentReceiptPdf(
        payment,
        locale,
        documentKind,
        billingOverride
      );
    } catch {
      setDownloadError(t('receipt.downloadErrorToast'));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-receipt-modal-title"
      data-testid="payment-receipt-modal"
    >
      <div className="bg-[#1a1d20] border border-white/[0.1] rounded-xl w-full max-w-xl overflow-hidden shadow-2xl my-auto">
        <div className="bg-[#121416] border-b border-white/[0.08] px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#00ff66] inline-flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              <span>
                {documentKind === 'e-archive'
                  ? 'GİB e-Arşiv Fatura'
                  : t('receipt.modalTitle')}
              </span>
            </p>
            <h3
              id="payment-receipt-modal-title"
              className="font-display text-xl font-bold text-[#e2e8f0] tracking-wide mt-0.5"
            >
              {documentKind === 'e-archive'
                ? receipt.eArchiveInvoiceNo
                : receipt.receiptNumber}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="w-9 h-9 rounded-lg bg-[#1a1d20] border border-white/[0.08] text-[#94a3b8] hover:text-[#e2e8f0] hover:border-white/20 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-2 bg-[#121416] p-1 rounded-lg border border-white/[0.08]">
            <button
              type="button"
              data-testid="receipt-mode-receipt"
              onClick={() => setDocumentKind('receipt')}
              className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                documentKind === 'receipt'
                  ? 'bg-[#00ff66] text-[#121416]'
                  : 'text-[#94a3b8] hover:text-[#e2e8f0]'
              }`}
            >
              Ödeme Makbuzu
            </button>
            <button
              type="button"
              data-testid="receipt-mode-earchive"
              onClick={() => setDocumentKind('e-archive')}
              className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                documentKind === 'e-archive'
                  ? 'bg-[#00ff66] text-[#121416]'
                  : 'text-[#94a3b8] hover:text-[#e2e8f0]'
              }`}
            >
              e-Arşiv Fatura (GİB)
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
            <div>
              <p className="text-xs text-[#94a3b8]">Akın Fitness Salonu</p>
              <p className="text-sm font-semibold text-[#e2e8f0]">
                {receipt.packageName} ·{' '}
                {t('membership.monthCount', { count: receipt.durationMonths })}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold text-[#00ff66] inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{receipt.statusLabel}</span>
              </p>
              <p className="text-xs text-[#94a3b8] mt-0.5 tabular-nums">
                {formatTurkishDate(receipt.issuedDate, dateLocale)}
              </p>
            </div>
          </div>

          {documentKind === 'e-archive' && (
            <div className="bg-[#121416] border border-white/[0.08] rounded-lg p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#e2e8f0] inline-flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#00ff66]" />
                  <span>e-Arşiv Fatura Bilgileri</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowBillingForm((prev) => !prev)}
                  className="text-[#00ff66] hover:underline font-medium cursor-pointer"
                >
                  {showBillingForm ? 'Vazgeç' : 'VKN / Unvan Düzenle'}
                </button>
              </div>
              <div className="space-y-1 text-[11px] text-[#94a3b8]">
                <p>
                  ETTN:{' '}
                  <span
                    data-testid="earchive-ettn-value"
                    className="font-mono text-[#e2e8f0]"
                  >
                    {receipt.eArchiveEttn}
                  </span>
                </p>
                <p>
                  Alıcı: <span className="text-[#e2e8f0]">{receipt.billingTitle}</span> ·{' '}
                  VKN/TCKN: <span className="font-mono text-[#e2e8f0]">{receipt.billingTaxId}</span>
                </p>
                <p>
                  Satıcı: {receipt.sellerTitle} (VKN: {receipt.sellerTaxId})
                </p>
              </div>

              {showBillingForm && (
                <div className="pt-2 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={billingTitle}
                    onChange={(e) => setBillingTitle(e.target.value)}
                    placeholder="Ad Soyad / Şirket Unvanı"
                    className="sm:col-span-2 bg-[#1a1d20] border border-white/[0.1] rounded-lg px-3 py-2 text-xs text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
                  />
                  <input
                    type="text"
                    value={billingTaxId}
                    onChange={(e) =>
                      setBillingTaxId(e.target.value.replace(/\D/g, '').slice(0, 11))
                    }
                    placeholder="TCKN (11) veya VKN (10)"
                    className="bg-[#1a1d20] border border-white/[0.1] rounded-lg px-3 py-2 text-xs font-mono text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
                  />
                  <input
                    type="text"
                    value={billingTaxOffice}
                    onChange={(e) => setBillingTaxOffice(e.target.value)}
                    placeholder="Vergi Dairesi (opsiyonel)"
                    className="bg-[#1a1d20] border border-white/[0.1] rounded-lg px-3 py-2 text-xs text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
                  />
                  <button
                    type="button"
                    disabled={savingBilling}
                    onClick={() => void handleSaveBillingInfo()}
                    className="sm:col-span-2 py-2 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-semibold hover:bg-[#00e65c] disabled:opacity-50 cursor-pointer"
                  >
                    {savingBilling ? 'Kaydediliyor...' : 'Fatura Bilgilerini Kaydet'}
                  </button>
                </div>
              )}

              {billingSavedMsg && (
                <p className="text-[11px] text-[#00ff66]">{billingSavedMsg}</p>
              )}
            </div>
          )}

          <dl className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-4 py-1.5 border-b border-white/[0.06]">
              <dt className="text-[#94a3b8]">{t('receipt.memberName')}</dt>
              <dd className="font-semibold text-[#e2e8f0] text-right">
                {receipt.memberName}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-1.5 border-b border-white/[0.06]">
              <dt className="text-[#94a3b8]">{t('receipt.item')}</dt>
              <dd className="font-medium text-[#e2e8f0] text-right">
                {receipt.transactionType}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-1.5 border-b border-white/[0.06]">
              <dt className="text-[#94a3b8]">{t('receipt.period')}</dt>
              <dd className="font-medium text-[#e2e8f0] text-right tabular-nums">
                {formatTurkishDate(receipt.periodStart, dateLocale)} —{' '}
                {formatTurkishDate(receipt.periodEnd, dateLocale)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-1.5 border-b border-white/[0.06]">
              <dt className="text-[#94a3b8]">{t('receipt.channel')}</dt>
              <dd className="font-medium text-[#e2e8f0] text-right">
                {receipt.providerLabel}
                {receipt.autoRenew ? ' · Otomatik Yenileme' : ''}
              </dd>
            </div>
            {receipt.installmentCount > 1 && (
              <div className="flex items-center justify-between gap-4 py-1.5 border-b border-white/[0.06]">
                <dt className="text-[#94a3b8]">Taksit Planı</dt>
                <dd className="font-medium text-[#e2e8f0] text-right tabular-nums">
                  {receipt.installmentCount} Taksit · {receipt.installmentCount} x{' '}
                  {receipt.monthlyInstallmentTry.toFixed(2)} ₺
                </dd>
              </div>
            )}
            {(receipt.couponCode ||
              receipt.pricingTierLabel ||
              receipt.referralCodeUsed) && (
              <div className="flex items-center justify-between gap-4 py-1.5 border-b border-white/[0.06]">
                <dt className="text-[#94a3b8]">Uygulanan İndirim / Kampanya</dt>
                <dd className="font-medium text-[#00ff66] text-right">
                  {[
                    receipt.pricingTierLabel,
                    receipt.couponCode ? `Kupon: ${receipt.couponCode}` : null,
                    receipt.referralCodeUsed
                      ? `Davet: ${receipt.referralCodeUsed}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-4 py-1.5 border-b border-white/[0.06]">
              <dt className="text-[#94a3b8]">{t('receipt.reference')}</dt>
              <dd className="font-mono text-[11px] text-[#e2e8f0] text-right break-all">
                {receipt.providerTransactionId}
              </dd>
            </div>
            {receipt.maskedCard && (
              <div className="flex items-center justify-between gap-4 py-1.5 border-b border-white/[0.06]">
                <dt className="text-[#94a3b8]">Kart</dt>
                <dd className="font-mono text-[#e2e8f0] text-right">
                  {receipt.maskedCard}
                </dd>
              </div>
            )}
          </dl>

          <div className="bg-[#121416] border border-white/[0.08] rounded-lg p-4 space-y-2 text-xs">
            {receipt.discountAmountTry > 0 && (
              <div className="flex items-center justify-between text-[#00ff66]">
                <span>Liste Tutarı / İndirim</span>
                <span className="font-mono tabular-nums">
                  {receipt.originalAmountTry.toFixed(2)} ₺ (-
                  {receipt.discountAmountTry.toFixed(2)} ₺)
                </span>
              </div>
            )}
            <div className="flex items-center justify-between text-[#94a3b8]">
              <span>{t('receipt.subtotal')}</span>
              <span className="font-mono tabular-nums text-[#e2e8f0]">
                {receipt.netAmountTry.toFixed(2)} ₺
              </span>
            </div>
            <div className="flex items-center justify-between text-[#94a3b8]">
              <span>{t('receipt.vat', { rate: receipt.vatRatePct })}</span>
              <span className="font-mono tabular-nums text-[#e2e8f0]">
                {receipt.vatAmountTry.toFixed(2)} ₺
              </span>
            </div>
            <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between">
              <span className="font-semibold text-[#e2e8f0]">
                {t('receipt.totalPaid')}
              </span>
              <span className="text-lg font-bold text-[#00ff66] tabular-nums">
                {formatCurrencyTry(receipt.grossAmountTry)}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-[#94a3b8] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#00ff66] shrink-0" />
            <span>
              {documentKind === 'e-archive'
                ? 'GİB e-Arşiv izni kapsamında elektronik ortamda üretilen fatura PDF dosyasıdır.'
                : 'Bu belge elektronik ortamda düzenlenmiş resmi ödeme makbuzudur.'}
            </span>
          </p>

          {downloadError && (
            <p className="text-xs text-red-400">{downloadError}</p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2.5 rounded-lg bg-[#121416] border border-white/[0.1] text-xs font-semibold text-[#e2e8f0] hover:border-[#00ff66] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{t('receipt.printBtn')}</span>
            </button>

            <button
              type="button"
              data-testid="download-receipt-pdf-btn"
              disabled={downloading}
              onClick={() => void handleDownloadPdf()}
              className="px-4 py-2.5 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-semibold hover:bg-[#00e65c] disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {downloading
                  ? t('receipt.preparingPdf')
                  : documentKind === 'e-archive'
                  ? 'e-Arşiv Fatura PDF İndir'
                  : t('receipt.downloadPdfBtn')}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
