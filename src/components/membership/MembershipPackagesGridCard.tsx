import React from 'react';
import { Check, CreditCard, Lock, RefreshCw, Tag, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { User } from 'firebase/auth';
import type {
  InstallmentCount,
  MembershipPackageDoc,
  MembershipStatus,
  OnlinePaymentProvider,
  PaymentMethod,
  PricingTier,
  PromoCouponDoc,
  ReferralCodeDoc,
  UserMembershipDoc,
} from '../../types/fitness';
import type { PaymentGatewayCapabilities } from '../../services/paymentPosService';
import {
  calculateMembershipPricing,
  INSTALLMENT_OPTIONS,
} from '../../../shared/pricing/membershipPricing';
import {
  computeRenewalPeriod,
  formatCurrencyTry,
  formatTurkishDate,
} from '../../utils/membershipHelpers';
import { LoadingSkeleton } from '../common/StateFeedback';

const PAYMENT_METHODS: { value: PaymentMethod; labelEn: string }[] = [
  { value: 'Kredi / Banka Kartı', labelEn: 'Credit / Debit Card' },
  { value: 'Havale / EFT', labelEn: 'Bank Transfer / EFT' },
  { value: 'Salon Veznesi', labelEn: 'Front Desk' },
];

const PRICING_TIERS: { value: PricingTier; label: string; hint: string }[] = [
  { value: 'standart', label: 'Standart', hint: '' },
  { value: 'ogrenci', label: 'Öğrenci', hint: '-%20' },
  { value: 'kurumsal', label: 'Kurumsal', hint: '-%15' },
];

interface MembershipPackagesGridCardProps {
  currentUser: User | null;
  packages: MembershipPackageDoc[];
  packagesLoading: boolean;
  membership: UserMembershipDoc | null;
  effectiveStatus: MembershipStatus | 'yok';
  todayStr: string;
  monthlyBasePrice: number;
  selectedPaymentMethod: PaymentMethod;
  setSelectedPaymentMethod: (method: PaymentMethod) => void;
  selectedPosProvider?: OnlinePaymentProvider;
  setSelectedPosProvider?: (provider: OnlinePaymentProvider) => void;
  posCapabilities?: PaymentGatewayCapabilities | null;
  pricingTier?: PricingTier;
  setPricingTier?: (tier: PricingTier) => void;
  promoCodeInput?: string;
  setPromoCodeInput?: (value: string) => void;
  appliedCoupon?: PromoCouponDoc | null;
  appliedReferral?: ReferralCodeDoc | null;
  promoFeedback?: { type: 'success' | 'error'; message: string } | null;
  promoBusy?: boolean;
  onApplyPromoCode?: () => Promise<void>;
  onClearPromoCode?: () => void;
  autoRenew?: boolean;
  setAutoRenew?: (next: boolean) => void;
  installmentCount?: InstallmentCount;
  setInstallmentCount?: (count: InstallmentCount) => void;
  busyAction: boolean;
  onSelectPackage: (pkg: MembershipPackageDoc) => Promise<void>;
}

export default function MembershipPackagesGridCard({
  currentUser,
  packages,
  packagesLoading,
  membership,
  effectiveStatus,
  todayStr,
  monthlyBasePrice,
  selectedPaymentMethod,
  setSelectedPaymentMethod,
  selectedPosProvider = 'iyzico',
  setSelectedPosProvider,
  posCapabilities,
  pricingTier = 'standart',
  setPricingTier,
  promoCodeInput = '',
  setPromoCodeInput,
  appliedCoupon = null,
  appliedReferral = null,
  promoFeedback = null,
  promoBusy = false,
  onApplyPromoCode,
  onClearPromoCode,
  autoRenew = false,
  setAutoRenew,
  installmentCount = 1,
  setInstallmentCount,
  busyAction,
  onSelectPackage,
}: MembershipPackagesGridCardProps) {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language.startsWith('en');

  const showPricingControls = Boolean(
    setPricingTier || setPromoCodeInput || setAutoRenew || setInstallmentCount
  );

  return (
    <div id="uyelik-paketleri" className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#00ff66] mb-1">
            {t('membership.packagesEyebrow')}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#e2e8f0]">
            {t('membership.packagesTitle')}
          </h2>
          <p className="text-sm text-[#94a3b8] mt-1">
            {membership && effectiveStatus === 'aktif'
              ? t('membership.packagesSubtitleActive')
              : t('membership.packagesSubtitleDefault')}
          </p>
        </div>

        <div className="flex flex-col items-stretch md:items-end gap-2 max-w-full">
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 sm:gap-2 bg-[#1a1d20] border border-white/[0.08] rounded-xl p-1.5 overflow-x-auto max-w-full">
            <span className="text-[11px] font-medium text-[#94a3b8] px-2 inline-flex items-center gap-1 whitespace-nowrap shrink-0">
              <CreditCard className="w-3.5 h-3.5 text-[#00ff66]" />
              <span>{t('membership.paymentPrefix')}</span>
            </span>
            {PAYMENT_METHODS.map((method) => (
              <button
                key={method.value}
                type="button"
                onClick={() => setSelectedPaymentMethod(method.value)}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedPaymentMethod === method.value
                    ? 'bg-[#00ff66] text-[#121416] font-semibold'
                    : 'text-[#94a3b8] hover:text-[#e2e8f0]'
                }`}
              >
                {isEn ? method.labelEn : method.value}
              </button>
            ))}
          </div>

          {selectedPaymentMethod === 'Kredi / Banka Kartı' && setSelectedPosProvider && (
            <div className="flex flex-wrap items-center gap-2 bg-[#1a1d20] border border-white/[0.08] rounded-xl px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#94a3b8] whitespace-nowrap">
                <Lock className="w-3.5 h-3.5 text-[#00ff66]" />
                <span>{t('membership.posProviderLabel')}</span>
              </span>
              {(
                [
                  {
                    id: 'iyzico' as OnlinePaymentProvider,
                    label: 'iyzico',
                    ready: Boolean(posCapabilities?.iyzicoConfigured),
                  },
                  {
                    id: 'stripe' as OnlinePaymentProvider,
                    label: 'Stripe',
                    ready: Boolean(posCapabilities?.stripeConfigured),
                  },
                ]
              ).map((gw) => (
                <button
                  key={gw.id}
                  type="button"
                  onClick={() => setSelectedPosProvider(gw.id)}
                  className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                    selectedPosProvider === gw.id
                      ? 'bg-white/10 text-[#e2e8f0] border border-[#00ff66]/50'
                      : 'text-[#94a3b8] border border-transparent hover:text-[#e2e8f0]'
                  }`}
                >
                  <span>{gw.label}</span>
                  <span aria-hidden="true" className="text-[#64748b]">·</span>
                  <span className={gw.ready ? 'text-[#00ff66]' : 'text-amber-300'}>
                    {gw.ready ? t('membership.posReady') : t('membership.posNeedsKey')}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {showPricingControls && (
        <div
          data-testid="checkout-pricing-controls"
          className="bg-[#1a1d20] border border-white/[0.08] rounded-xl p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
        >
          {setPricingTier && (
            <div className="lg:col-span-4 space-y-2">
              <p className="text-[11px] font-semibold text-[#94a3b8]">
                Üyelik Tarifesi
              </p>
              <div className="grid grid-cols-3 gap-1.5 bg-[#121416] border border-white/[0.08] rounded-lg p-1">
                {PRICING_TIERS.map((tier) => (
                  <button
                    key={tier.value}
                    type="button"
                    data-testid={`tier-btn-${tier.value}`}
                    onClick={() => setPricingTier(tier.value)}
                    className={`py-2 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer text-center ${
                      pricingTier === tier.value
                        ? 'bg-[#00ff66] text-[#121416] font-semibold'
                        : 'text-[#94a3b8] hover:text-[#e2e8f0]'
                    }`}
                  >
                    <span>{tier.label}</span>
                    {tier.hint && (
                      <span
                        className={`ml-1 text-[10px] ${
                          pricingTier === tier.value
                            ? 'text-[#121416]/80'
                            : 'text-[#00ff66]'
                        }`}
                      >
                        {tier.hint}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {setPromoCodeInput && onApplyPromoCode && (
            <div className="lg:col-span-4 space-y-2">
              <p className="text-[11px] font-semibold text-[#94a3b8] inline-flex items-center gap-1">
                <Tag className="w-3 h-3 text-[#00ff66]" />
                <span>Kupon, Hediye Çeki veya Davet Kodu</span>
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void onApplyPromoCode();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  data-testid="promo-code-input"
                  value={promoCodeInput}
                  onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                  placeholder="Örn: ILKAY25, HEDIYE500 veya davet kodu"
                  maxLength={32}
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs font-mono text-[#e2e8f0] placeholder:text-[#64748b] focus:outline-none focus:border-[#00ff66]"
                />
                <button
                  type="submit"
                  disabled={promoBusy || !promoCodeInput.trim()}
                  className="px-3.5 py-2 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-semibold hover:bg-[#00e65c] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                >
                  {promoBusy ? '...' : 'Uygula'}
                </button>
              </form>
              {(appliedCoupon || appliedReferral) && onClearPromoCode && (
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#00ff66]">
                  <span className="truncate">
                    {appliedCoupon
                      ? `Aktif kupon: ${appliedCoupon.code} (${appliedCoupon.title})`
                      : `Aktif davet: ${appliedReferral?.code} (-%${appliedReferral?.friendDiscountPct ?? 15} + ${appliedReferral?.rewardDays ?? 30} gün)`}
                  </span>
                  <button
                    type="button"
                    onClick={onClearPromoCode}
                    className="inline-flex items-center gap-0.5 text-[#94a3b8] hover:text-red-300 cursor-pointer shrink-0"
                  >
                    <X className="w-3 h-3" />
                    <span>Kaldır</span>
                  </button>
                </div>
              )}
              {promoFeedback && (
                <p
                  className={`text-[11px] ${
                    promoFeedback.type === 'success'
                      ? 'text-[#00ff66]'
                      : 'text-red-300'
                  }`}
                >
                  {promoFeedback.message}
                </p>
              )}
            </div>
          )}

          {(setAutoRenew || setInstallmentCount) && (
            <div className="lg:col-span-4 space-y-2.5">
              {setAutoRenew && (
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    data-testid="auto-renew-checkbox"
                    checked={autoRenew}
                    onChange={(e) => setAutoRenew(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#00ff66] rounded cursor-pointer"
                  />
                  <span className="text-xs leading-snug">
                    <span className="font-semibold text-[#e2e8f0] inline-flex items-center gap-1">
                      <RefreshCw className="w-3 h-3 text-[#00ff66]" />
                      <span>Otomatik Yenileme Aboneliği</span>
                    </span>
                    <span className="block text-[11px] text-[#94a3b8]">
                      Dönem sonunda kesintisiz yenilenir; 5 gün önceden hatırlatılır.
                    </span>
                  </span>
                </label>
              )}

              {setInstallmentCount &&
                selectedPaymentMethod === 'Kredi / Banka Kartı' && (
                  <div className="space-y-1.5 pt-1">
                    <p className="text-[11px] font-semibold text-[#94a3b8]">
                      Kart Taksit Seçeneği
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {INSTALLMENT_OPTIONS.map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          data-testid={`installment-btn-${cnt}`}
                          onClick={() => setInstallmentCount(cnt)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ${
                            installmentCount === cnt
                              ? 'bg-[#00ff66] text-[#121416]'
                              : 'bg-[#121416] text-[#94a3b8] border border-white/[0.08] hover:text-[#e2e8f0]'
                          }`}
                        >
                          {cnt === 1 ? 'Tek Çekim' : `${cnt} Taksit`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          )}
        </div>
      )}

      {packagesLoading ? (
        <LoadingSkeleton
          variant="stats"
          count={4}
          label={t('membership.loadingPackages')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {packages.map((pkg) => {
            const pricing = calculateMembershipPricing({
              basePriceTry: pkg.priceTry,
              packageId: pkg.packageId,
              pricingTier,
              coupon: appliedCoupon,
              referralDiscountPct: appliedReferral?.friendDiscountPct,
              referralCode: appliedReferral?.code,
              installmentCount:
                selectedPaymentMethod === 'Kredi / Banka Kartı'
                  ? installmentCount
                  : 1,
              isFirstMembership: !membership,
            });
            const effectivePrice = pricing.netAmountTry;
            const hasDiscount = pricing.totalDiscountTry > 0;
            const perMonth = Math.round(effectivePrice / pkg.durationMonths);
            const savingsPct =
              pkg.durationMonths > 1 && monthlyBasePrice > 0
                ? Math.max(
                    0,
                    Math.round((1 - perMonth / monthlyBasePrice) * 100)
                  )
                : 0;
            const previewPeriod = computeRenewalPeriod(
              membership,
              pkg.durationMonths,
              todayStr
            );
            const isRecommended = pkg.packageId === 'quarterly';

            return (
              <div
                key={pkg.packageId}
                className={`bg-[#1a1d20] rounded-xl p-6 flex flex-col justify-between border transition-colors ${
                  isRecommended
                    ? 'border-[#00ff66]/50 shadow-[0_0_30px_-15px_rgba(0,255,102,0.35)]'
                    : 'border-white/[0.08] hover:border-white/20'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#e2e8f0]">
                      {t('membership.monthCount', { count: pkg.durationMonths })}
                    </span>
                    {savingsPct > 0 ? (
                      <span className="text-[11px] font-semibold text-[#00ff66]">
                        {t('membership.savingsPct', { pct: savingsPct })}
                      </span>
                    ) : isRecommended ? (
                      <span className="text-[11px] font-semibold text-[#00ff66]">
                        {t('membership.popular')}
                      </span>
                    ) : null}
                  </div>

                  <div>
                    <h3 className="font-display text-lg font-bold text-[#e2e8f0]">
                      {pkg.name}
                    </h3>
                    <p className="text-xs text-[#94a3b8] mt-1 leading-relaxed min-h-[36px]">
                      {pkg.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-white/[0.06]">
                    {hasDiscount && (
                      <div className="flex items-center gap-2 text-xs tabular-nums mb-0.5">
                        <span className="text-[#64748b] line-through">
                          {formatCurrencyTry(pkg.priceTry)}
                        </span>
                        <span className="text-[#00ff66] font-semibold">
                          -{formatCurrencyTry(pricing.totalDiscountTry)}
                        </span>
                      </div>
                    )}
                    <p
                      data-testid={`pkg-price-${pkg.packageId}`}
                      className="font-display text-3xl font-bold text-[#e2e8f0] tabular-nums"
                    >
                      {formatCurrencyTry(effectivePrice)}
                    </p>
                    <p className="text-xs text-[#94a3b8] tabular-nums mt-0.5">
                      {pricing.installmentCount > 1
                        ? `${pricing.installmentCount} x ${formatCurrencyTry(
                            Math.round(pricing.monthlyInstallmentTry)
                          )} / ay taksit`
                        : t('membership.avgMonthly', {
                            price: formatCurrencyTry(perMonth),
                          })}
                    </p>
                  </div>

                  <div className="bg-[#121416] border border-white/[0.06] rounded-lg p-3 text-[11px] text-[#94a3b8] space-y-1">
                    <div className="flex items-center justify-between">
                      <span>{t('membership.startShort')}</span>
                      <span className="text-[#e2e8f0] font-medium tabular-nums">
                        {formatTurkishDate(previewPeriod.startDate)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{t('membership.newEndShort')}</span>
                      <span className="text-[#00ff66] font-semibold tabular-nums">
                        {formatTurkishDate(previewPeriod.endDate)}
                      </span>
                    </div>
                    {appliedReferral && (
                      <div className="flex items-center justify-between pt-1 border-t border-white/[0.06] text-[#00ff66]">
                        <span>Davet Hediyesi</span>
                        <span className="font-semibold">
                          +{appliedReferral.rewardDays || 30} Gün
                        </span>
                      </div>
                    )}
                  </div>

                  <ul className="space-y-2 pt-1">
                    {pkg.features.map((feat, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs text-[#e2e8f0]/85"
                      >
                        <Check className="w-3.5 h-3.5 text-[#00ff66] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => void onSelectPackage(pkg)}
                  className={`mt-6 w-full py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                    isRecommended
                      ? 'bg-[#00ff66] text-[#121416] hover:bg-[#10b981]'
                      : 'bg-[#121416] text-[#00ff66] border border-[#00ff66]/40 hover:bg-[#00ff66] hover:text-[#121416]'
                  }`}
                >
                  {!currentUser
                    ? t('membership.loginToSelectPkg')
                    : effectivePrice === 0
                    ? 'Hediye Çeki ile Ücretsiz Başlat'
                    : membership
                    ? t('membership.renewWithPkg')
                    : t('membership.startMembership')}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
