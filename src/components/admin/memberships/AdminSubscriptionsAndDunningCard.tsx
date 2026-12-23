import React from 'react';
import { AlertTriangle, Bell, Gift, RefreshCw } from 'lucide-react';
import type {
  MembershipPaymentDoc,
  PaymentMethod,
  ReferralRecordDoc,
  UserMembershipDoc,
} from '../../../types/fitness';
import {
  formatCurrencyTry,
  formatTurkishDate,
} from '../../../utils/membershipHelpers';

interface AdminSubscriptionsAndDunningCardProps {
  memberships: UserMembershipDoc[];
  payments: MembershipPaymentDoc[];
  referrals: ReferralRecordDoc[];
  busyKey: string | null;
  onRecordFailedRenewal: (
    membership: UserMembershipDoc,
    reason?: string
  ) => Promise<void>;
  onRecoverFailedPayment: (
    payment: MembershipPaymentDoc,
    method: PaymentMethod
  ) => Promise<void>;
  onSendRenewalReminder: (membership: UserMembershipDoc) => Promise<void>;
}

export default function AdminSubscriptionsAndDunningCard({
  memberships,
  payments,
  referrals,
  busyKey,
  onRecordFailedRenewal,
  onRecoverFailedPayment,
  onSendRenewalReminder,
}: AdminSubscriptionsAndDunningCardProps) {
  const autoRenewMemberships = memberships.filter((m) => m.autoRenew);
  const failedPayments = payments.filter((p) => p.status === 'başarısız');
  const rewardedReferralsCount = referrals.filter(
    (r) => r.status === 'ödül_verildi'
  ).length;

  return (
    <div
      data-testid="admin-subscriptions-dunning-card"
      className="bg-[#1a1d20] border border-white/[0.08] rounded-xl p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
        <div className="flex items-center gap-2">
          <RefreshCw className="w-4 h-4 text-[#00ff66]" />
          <div>
            <h3 className="font-display text-lg font-bold text-[#e2e8f0]">
              Otomatik Yenileme, Ödeme Kurtarma & Referans Özeti
            </h3>
            <p className="text-xs text-[#94a3b8]">
              Stripe/iyzico abonelikleri, başarısız tahsilat (dunning) takibi ve arkadaş daveti dönüşümleri.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
          <span className="text-[#94a3b8]">
            Otomatik Abone:{' '}
            <strong className="text-[#00ff66]">
              {autoRenewMemberships.length}
            </strong>
          </span>
          <span className="text-[#94a3b8]">
            Kurtarma Bekleyen:{' '}
            <strong className="text-red-400">{failedPayments.length}</strong>
          </span>
          <span className="text-[#94a3b8]">
            Referans Ödülü:{' '}
            <strong className="text-[#e2e8f0]">
              {rewardedReferralsCount} / {referrals.length}
            </strong>
          </span>
        </div>
      </div>

      {failedPayments.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-red-300 inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Başarısız Yenileme Tahsilatları ({failedPayments.length})</span>
          </p>
          <div className="divide-y divide-white/[0.06] bg-[#121416] border border-red-400/25 rounded-lg px-4">
            {failedPayments.slice(0, 10).map((pay) => (
              <div
                key={pay.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <p className="font-semibold text-[#e2e8f0]">
                    {pay.memberName} · {pay.packageName} ·{' '}
                    <span className="text-red-300 tabular-nums">
                      {formatCurrencyTry(pay.amountTry)}
                    </span>
                  </p>
                  <p className="text-[11px] text-[#94a3b8]">
                    {pay.failureReason || 'Otomatik kart tahsilatı başarısız.'}
                    {pay.dueDate
                      ? ` · Kurtarma son tarihi: ${formatTurkishDate(pay.dueDate)}`
                      : ''}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyKey === `recover_${pay.id}`}
                  onClick={() =>
                    void onRecoverFailedPayment(pay, 'Kredi / Banka Kartı')
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#00ff66] text-[#121416] font-semibold hover:bg-[#00e65c] disabled:opacity-50 cursor-pointer shrink-0"
                >
                  Ödemeyi Kurtar / Tahsil Et
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-[#e2e8f0]">
            Otomatik Yenilenen Abonelikler ({autoRenewMemberships.length})
          </p>
          {autoRenewMemberships.length === 0 ? (
            <p className="text-xs text-[#94a3b8] bg-[#121416] border border-white/[0.06] rounded-lg p-4">
              Henüz otomatik yenileme açık üye bulunmuyor.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06] bg-[#121416] border border-white/[0.06] rounded-lg px-4 max-h-[280px] overflow-y-auto">
              {autoRenewMemberships.slice(0, 15).map((mem) => (
                <div
                  key={mem.userId}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#e2e8f0] truncate">
                      {mem.memberName}
                    </p>
                    <p className="text-[11px] text-[#94a3b8] tabular-nums">
                      {mem.packageName} ·{' '}
                      {mem.subscriptionProvider === 'stripe'
                        ? 'Stripe'
                        : 'iyzico'}{' '}
                      · Yenileme:{' '}
                      {formatTurkishDate(mem.nextBillingDate || mem.endDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={busyKey === `rem_ren_${mem.userId}`}
                      onClick={() => void onSendRenewalReminder(mem)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1a1d20] border border-white/[0.1] text-[11px] text-[#e2e8f0] hover:border-[#00ff66] cursor-pointer disabled:opacity-50"
                    >
                      <Bell className="w-3 h-3 text-[#00ff66]" />
                      <span>Hatırlat</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `dunning_${mem.userId}`}
                      onClick={() => void onRecordFailedRenewal(mem)}
                      className="px-2.5 py-1 rounded bg-[#1a1d20] border border-red-400/30 text-[11px] text-red-300 hover:bg-red-500/10 cursor-pointer disabled:opacity-50"
                    >
                      Tahsilat Hatası Kaydet
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-[#e2e8f0] inline-flex items-center gap-1.5">
            <Gift className="w-3.5 h-3.5 text-[#00ff66]" />
            <span>Arkadaş Daveti (Referans) Kayıtları ({referrals.length})</span>
          </p>
          {referrals.length === 0 ? (
            <p className="text-xs text-[#94a3b8] bg-[#121416] border border-white/[0.06] rounded-lg p-4">
              Henüz referans kaydı oluşmadı. Üyeler /uyelik ve /paylas ekranından davet linklerini paylaşabilir.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06] bg-[#121416] border border-white/[0.06] rounded-lg px-4 max-h-[280px] overflow-y-auto">
              {referrals.slice(0, 15).map((ref) => (
                <div
                  key={ref.id}
                  className="py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#e2e8f0] truncate">
                      {ref.referrerName} → {ref.inviteeName}
                    </p>
                    <p className="text-[11px] text-[#94a3b8]">
                      Kod: <span className="font-mono">{ref.referralCode}</span> · -%
                      {ref.friendDiscountPct}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold shrink-0 ${
                      ref.status === 'ödül_verildi'
                        ? 'text-[#00ff66]'
                        : 'text-amber-300'
                    }`}
                  >
                    {ref.status === 'ödül_verildi'
                      ? `+${ref.referrerRewardDays} Gün Verildi`
                      : 'Kayıt Oldu'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
