import React from 'react';
import { AlertTriangle, CreditCard, RefreshCw } from 'lucide-react';
import type {
  MembershipPaymentDoc,
  OnlinePaymentProvider,
  UserMembershipDoc,
} from '../../types/fitness';
import { formatCurrencyTry, formatTurkishDate } from '../../utils/membershipHelpers';

interface PaymentRecoveryBannerProps {
  membership: UserMembershipDoc | null;
  failedPayment: MembershipPaymentDoc | null;
  activeProviders: OnlinePaymentProvider[];
  busy: boolean;
  onRetryOnline: (
    payment: MembershipPaymentDoc,
    provider: OnlinePaymentProvider
  ) => void;
  onRecoverManual: (payment: MembershipPaymentDoc) => void;
}

export default function PaymentRecoveryBanner({
  membership,
  failedPayment,
  activeProviders,
  busy,
  onRetryOnline,
  onRecoverManual,
}: PaymentRecoveryBannerProps) {
  const hasFailedState =
    membership?.billingStatus === 'odeme_basarisiz' || Boolean(failedPayment);

  if (!hasFailedState || !failedPayment) return null;

  const preferredProvider: OnlinePaymentProvider =
    membership?.subscriptionProvider || activeProviders[0] || 'iyzico';

  return (
    <div
      data-testid="payment-recovery-banner"
      className="bg-red-500/[0.08] border border-red-400/35 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-lg bg-red-500/15 border border-red-400/30 flex items-center justify-center shrink-0 mt-0.5">
          <AlertTriangle className="w-5 h-5 text-red-400" />
        </div>
        <div className="space-y-1">
          <p className="text-xs font-semibold text-red-300">
            Otomatik Yenileme Tahsilatı Başarısız · Ödeme Kurtarma Gerekli
          </p>
          <h3 className="text-base font-bold text-[#e2e8f0]">
            {failedPayment.packageName} ·{' '}
            <span className="tabular-nums">
              {formatCurrencyTry(failedPayment.amountTry)}
            </span>
          </h3>
          <p className="text-xs text-[#cbd5e1] leading-relaxed">
            {failedPayment.failureReason ||
              membership?.lastPaymentFailureReason ||
              'Kartınızdan otomatik yenileme tahsilatı alınamadı.'}
            {membership?.renewalGraceUntil && (
              <>
                {' '}
                Üyeliğinizin kesintisiz devam etmesi için{' '}
                <strong className="text-white">
                  {formatTurkishDate(membership.renewalGraceUntil)}
                </strong>{' '}
                tarihine kadar ödemeyi tamamlayabilirsiniz.
              </>
            )}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          disabled={busy}
          onClick={() => onRetryOnline(failedPayment, preferredProvider)}
          className="px-4 py-2.5 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-semibold hover:bg-[#00e65c] disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>
            {busy
              ? 'İşleniyor...'
              : `${preferredProvider === 'stripe' ? 'Stripe' : 'iyzico'} ile Yeniden Dene`}
          </span>
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => onRecoverManual(failedPayment)}
          className="px-4 py-2.5 rounded-lg bg-[#1a1d20] border border-white/[0.12] text-xs font-semibold text-[#e2e8f0] hover:border-[#00ff66] disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Alternatif Ödeme ile Kurtar</span>
        </button>
      </div>
    </div>
  );
}
