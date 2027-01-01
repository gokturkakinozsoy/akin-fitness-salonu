import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useAuth } from './contexts/AuthContext';
import { useGymStatus } from './contexts/GymStatusContext';
import type {
  InstallmentCount,
  MembershipPackageDoc,
  MembershipPaymentDoc,
  OnlinePaymentProvider,
  PaymentMethod,
  PricingTier,
  PromoCouponDoc,
  ReferralCodeDoc,
} from './types/fitness';
import {
  DEFAULT_MEMBERSHIP_PACKAGES,
  diffDaysBetween,
  formatTurkishDate,
  getTurkeyDateStr,
} from './utils/membershipHelpers';
import {
  calculateMembershipPricing,
  DEFAULT_REFERRAL_REWARD_DAYS,
  normalizePromoCode,
} from '../shared/pricing/membershipPricing';
import { exportRowsToCsv } from './utils/csvExport';
import {
  fetchPaymentGatewayCapabilities,
  initiateOnlinePosCheckout,
  type PaymentGatewayCapabilities,
  verifyOnlinePosPayment,
} from './services/paymentPosService';
import {
  incrementPromoCouponUsage,
  lookupAndValidatePromoCoupon,
} from './services/couponService';
import {
  claimReferralRewardOnPurchase,
  getPendingReferralCode,
  lookupReferralCode,
  savePendingReferralCode,
} from './services/referralService';
import MemberQrPassCard from './components/membership/MemberQrPassCard';
import MembershipReminderBanner from './components/membership/MembershipReminderBanner';
import PaymentRecoveryBanner from './components/membership/PaymentRecoveryBanner';
import ReferralProgramCard from './components/membership/ReferralProgramCard';
import GuestPassCard from './components/membership/GuestPassCard';
import CurrentMembershipStatusCard from './components/membership/CurrentMembershipStatusCard';
import MembershipPackagesGridCard from './components/membership/MembershipPackagesGridCard';
import MemberPaymentsAndCheckInsRow from './components/membership/MemberPaymentsAndCheckInsRow';
import PaymentReceiptModal from './components/membership/PaymentReceiptModal';
import OccupancyGaugeCard from './components/gym/OccupancyGaugeCard';

export default function MembershipPage() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.startsWith('en') ? 'en-US' : 'tr-TR';
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, showToast } = useAuth();
  const { occupancy, membershipData } = useGymStatus();
  const {
    packages,
    packagesLoading,
    membership,
    membershipLoading,
    effectiveStatus,
    expiryReminder,
    payments,
    paymentsLoading,
    failedPayment,
    checkIns,
    checkInsLoading,
    attendanceStats,
    attendanceStreak,
    duesSummary,
    qrValue,
    busyAction,
    myReferralCode,
    invitedFriends,
    incomingReferral,
    referralLoading,
    refreshReferrals,
    handleGenerateReferralCode,
    handlePurchaseOrRenew,
    handleToggleFreeze,
    handleToggleAutoRenew,
    handleRecoverFailedPayment,
    handleSelfCheckIn,
    handleSelfCheckOut,
    handlePayPendingAidat,
  } = membershipData;

  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<PaymentMethod>('Kredi / Banka Kartı');
  const [selectedPosProvider, setSelectedPosProvider] =
    useState<OnlinePaymentProvider>('iyzico');
  const [posCapabilities, setPosCapabilities] =
    useState<PaymentGatewayCapabilities | null>(null);
  const [posBusy, setPosBusy] = useState(false);
  const [receiptModalPayment, setReceiptModalPayment] =
    useState<MembershipPaymentDoc | null>(null);
  const [actionError, setActionError] = useState('');

  // Growth & Billing checkout preferences
  const [pricingTier, setPricingTier] = useState<PricingTier>('standart');
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<PromoCouponDoc | null>(null);
  const [appliedReferral, setAppliedReferral] = useState<ReferralCodeDoc | null>(
    null
  );
  const [promoFeedback, setPromoFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [promoBusy, setPromoBusy] = useState(false);
  const [autoRenew, setAutoRenew] = useState(false);
  const [installmentCount, setInstallmentCount] = useState<InstallmentCount>(1);

  const verifiedCallbackRef = useRef<string | null>(null);
  const autoAppliedRefCodeRef = useRef<string>('');

  const todayStr = useMemo(() => getTurkeyDateStr(), []);
  const memberName =
    currentUser?.displayName || currentUser?.email?.split('@')[0] || t('common.member');

  const monthlyPackage = packages.find((p) => p.packageId === 'monthly');
  const monthlyBasePrice = monthlyPackage ? monthlyPackage.priceTry : 1500;

  const daysRemaining = useMemo(() => {
    if (!membership) return 0;
    return Math.max(0, diffDaysBetween(todayStr, membership.endDate));
  }, [membership, todayStr]);

  useEffect(() => {
    let active = true;
    void fetchPaymentGatewayCapabilities().then((caps) => {
      if (!active) return;
      setPosCapabilities(caps);
      if (caps.activeProviders.length > 0 && !caps.activeProviders.includes('iyzico')) {
        setSelectedPosProvider(caps.activeProviders[0]);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // URL ?ref=CODE veya bekleyen davet kodunu otomatik yakala ve uygula
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const refParam = normalizePromoCode(params.get('ref') || '');
    if (refParam) {
      savePendingReferralCode(refParam);
    }

    const candidateCode =
      refParam ||
      (incomingReferral?.status === 'kayıt_oldu'
        ? incomingReferral.referralCode
        : '') ||
      getPendingReferralCode();

    if (
      !candidateCode ||
      !currentUser ||
      autoAppliedRefCodeRef.current === candidateCode ||
      appliedReferral?.code === candidateCode
    ) {
      return;
    }

    autoAppliedRefCodeRef.current = candidateCode;
    void lookupReferralCode(candidateCode, currentUser.uid).then((res) => {
      if (res.ok) {
        setPromoCodeInput(res.referral.code);
        setAppliedReferral(res.referral);
        setAppliedCoupon(null);
        setPromoFeedback({
          type: 'success',
          message: `${res.referral.ownerName} davet kodu aktif: %${res.referral.friendDiscountPct} indirim + ${res.referral.rewardDays} gün hediye!`,
        });
      }
    });
  }, [location.search, currentUser, incomingReferral, appliedReferral?.code]);

  const handleApplyPromoCode = async (overrideCode?: string) => {
    const raw = normalizePromoCode(overrideCode ?? promoCodeInput);
    if (!raw) return;
    setPromoBusy(true);
    setPromoFeedback(null);
    try {
      // 1. Önce kupon / kampanya / hediye çeki olarak kontrol et
      const couponRes = await lookupAndValidatePromoCoupon({
        rawCode: raw,
        packageId: packages[0]?.packageId || 'monthly',
        basePriceTry: monthlyBasePrice,
        isFirstMembership: !membership,
      });

      if (couponRes.ok) {
        setAppliedCoupon(couponRes.coupon);
        setAppliedReferral(null);
        setPromoCodeInput(couponRes.coupon.code);
        if (couponRes.coupon.kind === 'ogrenci') {
          setPricingTier('ogrenci');
        } else if (couponRes.coupon.kind === 'kurumsal') {
          setPricingTier('kurumsal');
        }
        setPromoFeedback({
          type: 'success',
          message: `${couponRes.coupon.code} uygulandı: ${couponRes.coupon.title}`,
        });
        return;
      }

      // 2. Kupon değilse arkadaş davet kodu olarak kontrol et
      const refRes = await lookupReferralCode(raw, currentUser?.uid);
      if (refRes.ok) {
        setAppliedReferral(refRes.referral);
        setAppliedCoupon(null);
        setPromoCodeInput(refRes.referral.code);
        setPromoFeedback({
          type: 'success',
          message: `${refRes.referral.ownerName} davet kodu uygulandı: %${refRes.referral.friendDiscountPct} indirim + ${refRes.referral.rewardDays} gün hediye.`,
        });
        return;
      }

      setAppliedCoupon(null);
      setAppliedReferral(null);
      setPromoFeedback({
        type: 'error',
        message: couponRes.error || refRes.error,
      });
    } finally {
      setPromoBusy(false);
    }
  };

  const handleClearPromoCode = () => {
    setPromoCodeInput('');
    setAppliedCoupon(null);
    setAppliedReferral(null);
    setPromoFeedback(null);
  };

  const callbackContextRef = useRef({
    membership,
    payments,
    packages,
    handlePurchaseOrRenew,
    handlePayPendingAidat,
    handleRecoverFailedPayment,
    refreshReferrals,
    showToast,
    navigate,
  });
  callbackContextRef.current = {
    membership,
    payments,
    packages,
    handlePurchaseOrRenew,
    handlePayPendingAidat,
    handleRecoverFailedPayment,
    refreshReferrals,
    showToast,
    navigate,
  };

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Sanal POS (Stripe / iyzico) geri dönüş doğrulaması ve makbuz / e-Arşiv oluşturma
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const posStatus = searchParams.get('posStatus');
    const posProviderParam = searchParams.get('posProvider');
    const sessionId = searchParams.get('sessionId') || '';
    const token = searchParams.get('token') || '';

    if (!posStatus) return;

    if (posStatus === 'cancelled') {
      callbackContextRef.current.showToast(t('membership.posCancelledToast'));
      callbackContextRef.current.navigate('/uyelik', { replace: true });
      return;
    }

    if (
      posStatus !== 'success' ||
      (posProviderParam !== 'stripe' && posProviderParam !== 'iyzico')
    ) {
      return;
    }

    const verifyKey = `${posProviderParam}:${sessionId || token}`;
    if (!currentUser || packagesLoading || membershipLoading) return;
    if (!sessionId && !token) return;
    if (verifiedCallbackRef.current === verifyKey) return;
    verifiedCallbackRef.current = verifyKey;

    setPosBusy(true);
    setActionError('');

    void (async () => {
      try {
        const verified = await verifyOnlinePosPayment({
          provider: posProviderParam,
          sessionId: posProviderParam === 'stripe' ? sessionId : undefined,
          token: posProviderParam === 'iyzico' ? token : undefined,
        });
        if (!isMountedRef.current) return;

        const posMeta = {
          paymentProvider: verified.provider,
          providerTransactionId: verified.providerTransactionId,
          receiptNumber: verified.receiptNumber,
          cardLast4: verified.cardLast4,
          cardBrand: verified.cardBrand,
          providerSubscriptionId: verified.providerSubscriptionId,
          eArchiveInvoiceNo: verified.eArchiveInvoiceNo,
          eArchiveEttn: verified.eArchiveEttn,
        };

        const {
          payments: currentPayments,
          membership: currentMembership,
          packages: currentPackages,
          handlePayPendingAidat: payAidatFn,
          handleRecoverFailedPayment: recoverFn,
          handlePurchaseOrRenew: purchaseFn,
          refreshReferrals: refreshRefFn,
          showToast: toastFn,
          navigate: navFn,
        } = callbackContextRef.current;

        const syncWithTimeout = <T,>(promise: Promise<T>): Promise<T | 'sync_timeout'> =>
          Promise.race([
            promise,
            new Promise<'sync_timeout'>((resolve) =>
              setTimeout(() => resolve('sync_timeout'), 2500)
            ),
          ]);

        if (verified.purpose === 'aidat' && verified.pendingPaymentId) {
          const fallbackPkg =
            currentPackages.find((p) => p.packageId === verified.packageId) ||
            DEFAULT_MEMBERSHIP_PACKAGES.find((p) => p.packageId === verified.packageId) ||
            DEFAULT_MEMBERSHIP_PACKAGES[0];
          const matched = currentPayments.find((p) => p.id === verified.pendingPaymentId);
          const isFailedRecovery = matched?.status === 'başarısız';
          const optimisticReceiptDoc: MembershipPaymentDoc = {
            ...(matched || {
              id: verified.pendingPaymentId,
              userId: currentUser.uid,
              memberName,
              packageId: fallbackPkg.packageId,
              packageName: fallbackPkg.name,
              durationMonths: fallbackPkg.durationMonths,
              amountTry: verified.paidAmountTry || fallbackPkg.priceTry,
              paymentMethod: 'Kredi / Banka Kartı',
              transactionType: 'Aidat Tahsilatı',
              periodStart: todayStr,
              periodEnd: todayStr,
              status: 'ödendi',
              paidDate: todayStr,
            }),
            status: 'ödendi',
            paymentMethod: 'Kredi / Banka Kartı',
            paidDate: todayStr,
            ...posMeta,
          };

          try {
            const aidatRes = await syncWithTimeout(
              isFailedRecovery
                ? recoverFn(verified.pendingPaymentId, 'Kredi / Banka Kartı', posMeta)
                : payAidatFn(verified.pendingPaymentId, 'Kredi / Banka Kartı', posMeta)
            );
            if (isMountedRef.current) {
              if (aidatRes === 'sync_timeout') {
                setReceiptModalPayment(optimisticReceiptDoc);
              } else {
                setReceiptModalPayment({
                  ...optimisticReceiptDoc,
                  periodStart: matched ? matched.periodStart : aidatRes.paidDate,
                  periodEnd: matched ? matched.periodEnd : aidatRes.paidDate,
                  paidDate: aidatRes.paidDate,
                });
              }
              toastFn(
                isFailedRecovery
                  ? 'Başarısız ödeme kurtarıldı ve aboneliğiniz yeniden aktifleştirildi.'
                  : t('membership.aidatSuccessToast')
              );
            }
          } catch {
            if (isMountedRef.current) {
              setReceiptModalPayment(optimisticReceiptDoc);
              setActionError(t('membership.aidatError'));
            }
          }
        } else {
          const targetPkg =
            currentPackages.find((p) => p.packageId === verified.packageId) ||
            DEFAULT_MEMBERSHIP_PACKAGES.find((p) => p.packageId === verified.packageId) ||
            DEFAULT_MEMBERSHIP_PACKAGES[0];
          const bonusDays = verified.referralCodeUsed
            ? DEFAULT_REFERRAL_REWARD_DAYS
            : 0;
          const pricingOptions = {
            netAmountTry: verified.paidAmountTry || targetPkg.priceTry,
            originalAmountTry: verified.originalAmountTry || targetPkg.priceTry,
            discountAmountTry: verified.discountAmountTry || 0,
            couponCode: verified.couponCode,
            pricingTier: verified.pricingTier || 'standart',
            referralCodeUsed: verified.referralCodeUsed,
            autoRenew: Boolean(verified.autoRenew),
            subscriptionProvider: verified.provider,
            installmentCount: verified.installmentCount || 1,
            monthlyInstallmentTry: verified.monthlyInstallmentTry,
            bonusDays,
          };
          const optimisticReceiptDoc: MembershipPaymentDoc = {
            id: verified.providerTransactionId,
            userId: currentUser.uid,
            memberName,
            packageId: targetPkg.packageId,
            packageName: targetPkg.name,
            durationMonths: targetPkg.durationMonths,
            amountTry: pricingOptions.netAmountTry,
            originalAmountTry: pricingOptions.originalAmountTry,
            discountAmountTry: pricingOptions.discountAmountTry,
            couponCode: pricingOptions.couponCode,
            pricingTier: pricingOptions.pricingTier,
            referralCodeUsed: pricingOptions.referralCodeUsed,
            installmentCount: pricingOptions.installmentCount,
            monthlyInstallmentTry: pricingOptions.monthlyInstallmentTry,
            autoRenew: pricingOptions.autoRenew,
            paymentMethod: 'Kredi / Banka Kartı',
            transactionType: currentMembership ? 'Üyelik Yenileme' : 'Yeni Üyelik',
            periodStart: todayStr,
            periodEnd: todayStr,
            status: 'ödendi',
            paidDate: todayStr,
            ...posMeta,
          };

          try {
            const result = await syncWithTimeout(
              purchaseFn(targetPkg, 'Kredi / Banka Kartı', posMeta, pricingOptions)
            );
            if (verified.couponCode) {
              void incrementPromoCouponUsage(verified.couponCode);
            }
            if (verified.referralCodeUsed) {
              void claimReferralRewardOnPurchase({
                inviteeUid: currentUser.uid,
                inviteeName: memberName,
                referralCodeUsed: verified.referralCodeUsed,
              }).then(() => refreshRefFn());
            }

            if (isMountedRef.current) {
              if (result === 'sync_timeout') {
                setReceiptModalPayment(optimisticReceiptDoc);
                toastFn(
                  t('membership.purchaseSuccessToast', {
                    type: t(
                      `admin.memberships.txTypes.${optimisticReceiptDoc.transactionType}`,
                      {
                        defaultValue: optimisticReceiptDoc.transactionType,
                      }
                    ),
                    date: formatTurkishDate(todayStr, locale),
                  })
                );
              } else {
                setReceiptModalPayment(result.payment);
                toastFn(
                  t('membership.purchaseSuccessToast', {
                    type: t(`admin.memberships.txTypes.${result.transactionType}`, {
                      defaultValue: result.transactionType,
                    }),
                    date: formatTurkishDate(result.endDate, locale),
                  })
                );
              }
            }
          } catch {
            if (isMountedRef.current) {
              setReceiptModalPayment(optimisticReceiptDoc);
              setActionError(t('membership.purchaseError'));
            }
          }
        }

        if (isMountedRef.current) {
          navFn('/uyelik', { replace: true });
        }
      } catch (err) {
        if (!isMountedRef.current) return;
        setActionError(
          err instanceof Error ? err.message : t('membership.posVerifyError')
        );
        callbackContextRef.current.navigate('/uyelik', { replace: true });
      } finally {
        if (isMountedRef.current) setPosBusy(false);
      }
    })();
  }, [
    currentUser,
    locale,
    location.search,
    memberName,
    membershipLoading,
    packagesLoading,
    t,
    todayStr,
  ]);

  const handleSelectPackage = async (pkg: MembershipPackageDoc) => {
    setActionError('');
    if (!currentUser) {
      showToast(t('membership.loginRequiredToast'));
      navigate('/giris');
      return;
    }

    const effectiveReferralCode =
      appliedReferral?.code ||
      (incomingReferral?.status === 'kayıt_oldu'
        ? incomingReferral.referralCode
        : undefined);
    const effectiveReferralPct =
      appliedReferral?.friendDiscountPct ||
      (incomingReferral?.status === 'kayıt_oldu'
        ? incomingReferral.friendDiscountPct
        : undefined);
    const bonusDays = effectiveReferralCode
      ? appliedReferral?.rewardDays ||
        incomingReferral?.referrerRewardDays ||
        DEFAULT_REFERRAL_REWARD_DAYS
      : 0;

    const pricing = calculateMembershipPricing({
      basePriceTry: pkg.priceTry,
      packageId: pkg.packageId,
      pricingTier,
      coupon: appliedCoupon,
      referralDiscountPct: effectiveReferralPct,
      referralCode: effectiveReferralCode,
      installmentCount:
        selectedPaymentMethod === 'Kredi / Banka Kartı' ? installmentCount : 1,
      isFirstMembership: !membership,
    });

    const pricingOptions = {
      netAmountTry: pricing.netAmountTry,
      originalAmountTry: pricing.originalAmountTry,
      discountAmountTry: pricing.totalDiscountTry,
      couponCode: pricing.appliedCouponCode,
      pricingTier: pricing.pricingTier,
      referralCodeUsed: pricing.appliedReferralCode,
      autoRenew,
      subscriptionProvider:
        selectedPaymentMethod === 'Kredi / Banka Kartı'
          ? selectedPosProvider
          : undefined,
      installmentCount: pricing.installmentCount,
      monthlyInstallmentTry: pricing.monthlyInstallmentTry,
      bonusDays,
    };

    if (
      selectedPaymentMethod === 'Kredi / Banka Kartı' &&
      pricing.netAmountTry > 0
    ) {
      setPosBusy(true);
      try {
        const checkout = await initiateOnlinePosCheckout({
          provider: selectedPosProvider,
          purpose: 'membership',
          packageId: pkg.packageId,
          couponCode: pricing.appliedCouponCode,
          pricingTier: pricing.pricingTier,
          referralCode: pricing.appliedReferralCode,
          autoRenew,
          installmentCount: pricing.installmentCount,
          isFirstMembership: !membership,
        });
        if (checkout.mode === 'free_redemption') {
          const result = await handlePurchaseOrRenew(
            pkg,
            selectedPaymentMethod,
            {
              paymentProvider: 'manual',
              providerTransactionId: checkout.providerTransactionId,
            },
            { ...pricingOptions, netAmountTry: 0 }
          );
          if (pricing.appliedReferralCode) {
            void claimReferralRewardOnPurchase({
              inviteeUid: currentUser.uid,
              inviteeName: memberName,
              referralCodeUsed: pricing.appliedReferralCode,
            }).then(() => refreshReferrals());
          }
          setReceiptModalPayment(result.payment);
          showToast('Hediye çekinizle üyeliğiniz ücretsiz başlatıldı!');
          return;
        }
        if (checkout.checkoutUrl) {
          window.location.assign(checkout.checkoutUrl);
        }
      } catch (err) {
        setActionError(
          err instanceof Error ? err.message : t('membership.purchaseError')
        );
      } finally {
        setPosBusy(false);
      }
      return;
    }

    try {
      const result = await handlePurchaseOrRenew(
        pkg,
        selectedPaymentMethod,
        { paymentProvider: 'manual' },
        pricingOptions
      );
      if (pricing.appliedCouponCode) {
        void incrementPromoCouponUsage(pricing.appliedCouponCode);
      }
      if (pricing.appliedReferralCode) {
        const rewardRes = await claimReferralRewardOnPurchase({
          inviteeUid: currentUser.uid,
          inviteeName: memberName,
          referralCodeUsed: pricing.appliedReferralCode,
        });
        if (rewardRes.rewarded) {
          void refreshReferrals();
        }
      }
      setReceiptModalPayment(result.payment);
      showToast(
        result.payment.status === 'beklemede'
          ? 'Ödeme talebiniz alındı; yönetici onayından sonra üyeliğiniz aktifleşecektir.'
          : t('membership.purchaseSuccessToast', {
              type: t(`admin.memberships.txTypes.${result.transactionType}`, {
                defaultValue: result.transactionType,
              }),
              date: formatTurkishDate(result.endDate, locale),
            })
      );
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : t('membership.purchaseError')
      );
    }
  };

  const handleFreezeSubmit = async (reason: string) => {
    setActionError('');
    try {
      await handleToggleFreeze('dondurulmuş', reason);
      showToast(t('membership.frozenToast'));
    } catch {
      setActionError(t('membership.freezeError'));
    }
  };

  const handleUnfreeze = async () => {
    setActionError('');
    try {
      await handleToggleFreeze('aktif', '');
      showToast(t('membership.unfrozenToast'));
    } catch {
      setActionError(t('membership.unfreezeError'));
    }
  };

  const handleAutoRenewClick = async (nextAutoRenew: boolean) => {
    setActionError('');
    try {
      await handleToggleAutoRenew(nextAutoRenew, selectedPosProvider);
      showToast(
        nextAutoRenew
          ? 'Otomatik yenileme aboneliği aktifleştirildi.'
          : 'Otomatik yenileme kapatıldı.'
      );
    } catch {
      setActionError('Otomatik yenileme ayarı güncellenemedi.');
    }
  };

  const handleRetryFailedOnline = async (
    payment: MembershipPaymentDoc,
    provider: OnlinePaymentProvider
  ) => {
    setActionError('');
    setPosBusy(true);
    try {
      const checkout = await initiateOnlinePosCheckout({
        provider,
        purpose: 'aidat',
        packageId: payment.packageId,
        pendingPaymentId: payment.id,
      });
      if (checkout.checkoutUrl) {
        window.location.assign(checkout.checkoutUrl);
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Sanal POS kurtarma oturumu başlatılamadı.'
      );
    } finally {
      setPosBusy(false);
    }
  };

  const handleRecoverFailedManual = async (payment: MembershipPaymentDoc) => {
    setActionError('');
    try {
      const fallbackMethod: PaymentMethod =
        selectedPaymentMethod === 'Kredi / Banka Kartı'
          ? 'Havale / EFT'
          : selectedPaymentMethod;
      const res = await handleRecoverFailedPayment(payment.id, fallbackMethod, {
        paymentProvider: 'manual',
      });
      setReceiptModalPayment({
        ...payment,
        status: 'ödendi',
        paymentMethod: fallbackMethod,
        paidDate: res.paidDate,
        receiptNumber: res.receiptNumber,
        paymentProvider: 'manual',
      });
      showToast('Başarısız ödeme kurtarıldı, üyeliğiniz aktif.');
    } catch {
      setActionError('Ödeme kurtarma işlemi tamamlanamadı.');
    }
  };

  const handleCheckInClick = async () => {
    setActionError('');
    try {
      const res = await handleSelfCheckIn();
      showToast(
        t('membership.checkInSuccessToast', {
          date: formatTurkishDate(res.checkInDate, locale),
          time: res.checkInTime,
        })
      );
    } catch {
      setActionError(t('membership.checkInError'));
    }
  };

  const lastOpenCheckIn = useMemo(
    () =>
      checkIns.find(
        (c) => c.checkInDate === todayStr && !c.checkOutTime
      ) ?? null,
    [checkIns, todayStr]
  );

  const handleCheckOutClick = async (checkInId: string) => {
    setActionError('');
    try {
      const checkOutTime = await handleSelfCheckOut(checkInId);
      showToast(
        checkOutTime
          ? t('membership.checkOutSuccessWithTime', { time: checkOutTime })
          : t('membership.checkOutSuccess')
      );
    } catch {
      setActionError(t('membership.checkOutError'));
    }
  };

  const handlePayAidatRow = async (paymentId: string) => {
    setActionError('');
    const targetPay = payments.find((p) => p.id === paymentId);

    if (selectedPaymentMethod === 'Kredi / Banka Kartı' && targetPay) {
      setPosBusy(true);
      try {
        const checkout = await initiateOnlinePosCheckout({
          provider: selectedPosProvider,
          purpose: 'aidat',
          packageId: targetPay.packageId,
          pendingPaymentId: targetPay.id,
        });
        if (checkout.checkoutUrl) {
          window.location.assign(checkout.checkoutUrl);
        }
      } catch (err) {
        setActionError(
          err instanceof Error ? err.message : t('membership.aidatError')
        );
      } finally {
        setPosBusy(false);
      }
      return;
    }

    try {
      const aidatRes = await handlePayPendingAidat(paymentId, selectedPaymentMethod, {
        paymentProvider: 'manual',
      });
      if (targetPay) {
        setReceiptModalPayment({
          ...targetPay,
          status: 'ödendi',
          paymentMethod: selectedPaymentMethod,
          paidDate: aidatRes.paidDate,
          paymentProvider: 'manual',
          receiptNumber: aidatRes.receiptNumber,
          eArchiveInvoiceNo: aidatRes.eArchiveInvoiceNo,
          eArchiveEttn: aidatRes.eArchiveEttn,
        });
      }
      showToast(t('membership.aidatSuccessToast'));
    } catch {
      setActionError(t('membership.aidatError'));
    }
  };

  const handleExportPaymentsCsv = () => {
    exportRowsToCsv(
      `akin-fitness-odemelerim-${todayStr}.csv`,
      t('membership.csvPaymentsHeaders', { returnObjects: true }) as string[],
      payments.map((p) => [
        t(`admin.memberships.txTypes.${p.transactionType}`, {
          defaultValue: p.transactionType,
        }),
        p.packageName,
        p.durationMonths,
        p.amountTry,
        t(`admin.memberships.paymentMethods.${p.paymentMethod}`, {
          defaultValue: p.paymentMethod,
        }),
        p.periodStart,
        p.periodEnd,
        t(`admin.memberships.paymentStatuses.${p.status}`, {
          defaultValue: p.status,
        }),
      ])
    );
  };

  const scrollToPackages = () => {
    document
      .getElementById('uyelik-paketleri')
      ?.scrollIntoView({ behavior: 'smooth' });
  };

  const isAnyBusy = busyAction || posBusy;

  return (
    <div className="flex-1 flex flex-col">
      {currentUser && expiryReminder && (
        <MembershipReminderBanner
          reminder={expiryReminder}
          onRenewClick={scrollToPackages}
        />
      )}

      <section className="py-8 sm:py-12 lg:py-16 flex-1">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-10 sm:space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
            <div>
              <p className="text-xs font-medium text-[#00ff66] mb-1.5 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{t('membership.eyebrow')}</span>
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#e2e8f0] tracking-wide">
                {t('membership.title')}
              </h1>
              <p className="text-sm text-[#94a3b8] mt-1">
                {t('membership.subtitle')}
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/')}
              className="min-h-[40px] px-4 py-2 text-xs font-semibold bg-[#1a1d20] text-[#e2e8f0] border border-white/[0.1] rounded-lg hover:border-[#00ff66] transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 self-start sm:self-auto"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t('common.backHome')}</span>
            </button>
          </div>

          {actionError && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300"
            >
              {actionError}
            </div>
          )}

          {posBusy && (
            <div className="p-4 rounded-xl bg-[#00ff66]/10 border border-[#00ff66]/30 text-sm text-[#00ff66]">
              {t('membership.posProcessing')}
            </div>
          )}

          {currentUser && (
            <PaymentRecoveryBanner
              membership={membership}
              failedPayment={failedPayment}
              activeProviders={posCapabilities?.activeProviders || []}
              busy={isAnyBusy}
              onRetryOnline={(pay, prov) => void handleRetryFailedOnline(pay, prov)}
              onRecoverManual={(pay) => void handleRecoverFailedManual(pay)}
            />
          )}

          <OccupancyGaugeCard
            occupancy={occupancy}
            variant="compact"
            onOpenClasses={() => navigate('/ders-programi')}
          />

          {currentUser && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <CurrentMembershipStatusCard
                membership={membership}
                membershipLoading={membershipLoading}
                effectiveStatus={effectiveStatus}
                daysRemaining={daysRemaining}
                busyAction={isAnyBusy}
                onScrollToPackages={scrollToPackages}
                onFreezeSubmit={handleFreezeSubmit}
                onUnfreeze={handleUnfreeze}
                onToggleAutoRenew={handleAutoRenewClick}
              />

              <div className="lg:col-span-7">
                <MemberQrPassCard
                  memberName={memberName}
                  qrValue={qrValue}
                  membership={membership}
                  effectiveStatus={effectiveStatus}
                  attendanceStats={attendanceStats}
                  attendanceStreak={attendanceStreak}
                  lastOpenCheckIn={lastOpenCheckIn}
                  busyAction={isAnyBusy}
                  onSelfCheckIn={handleCheckInClick}
                  onSelfCheckOut={handleCheckOutClick}
                />
              </div>
            </div>
          )}

          <MembershipPackagesGridCard
            currentUser={currentUser}
            packages={packages}
            packagesLoading={packagesLoading}
            membership={membership}
            effectiveStatus={effectiveStatus}
            todayStr={todayStr}
            monthlyBasePrice={monthlyBasePrice}
            selectedPaymentMethod={selectedPaymentMethod}
            setSelectedPaymentMethod={setSelectedPaymentMethod}
            selectedPosProvider={selectedPosProvider}
            setSelectedPosProvider={setSelectedPosProvider}
            posCapabilities={posCapabilities}
            pricingTier={pricingTier}
            setPricingTier={setPricingTier}
            promoCodeInput={promoCodeInput}
            setPromoCodeInput={setPromoCodeInput}
            appliedCoupon={appliedCoupon}
            appliedReferral={appliedReferral}
            promoFeedback={promoFeedback}
            promoBusy={promoBusy}
            onApplyPromoCode={() => handleApplyPromoCode()}
            onClearPromoCode={handleClearPromoCode}
            autoRenew={autoRenew}
            setAutoRenew={setAutoRenew}
            installmentCount={installmentCount}
            setInstallmentCount={setInstallmentCount}
            busyAction={isAnyBusy}
            onSelectPackage={handleSelectPackage}
          />

          {currentUser && (
            <>
              <ReferralProgramCard
                myCode={myReferralCode}
                invitedFriends={invitedFriends}
                incomingReferral={incomingReferral}
                loading={referralLoading}
                onGenerateCode={handleGenerateReferralCode}
                onApplyIncomingCode={(code) => {
                  setPromoCodeInput(code);
                  void handleApplyPromoCode(code);
                  scrollToPackages();
                }}
              />
              <GuestPassCard userId={currentUser.uid} />
            </>
          )}

          {currentUser ? (
            <MemberPaymentsAndCheckInsRow
              todayStr={todayStr}
              payments={payments}
              paymentsLoading={paymentsLoading}
              duesSummary={duesSummary}
              checkIns={checkIns}
              checkInsLoading={checkInsLoading}
              attendanceStats={attendanceStats}
              busyAction={isAnyBusy}
              onExportPaymentsCsv={handleExportPaymentsCsv}
              onPayPendingAidat={handlePayAidatRow}
              onRecoverFailedPayment={(pay) => void handleRecoverFailedManual(pay)}
              onOpenReceipt={(pay) => setReceiptModalPayment(pay)}
            />
          ) : (
            <div className="bg-[#1a1d20] border border-white/[0.08] rounded-xl p-7 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#e2e8f0]">
                  {t('membership.guestTitle')}
                </h3>
                <p className="text-xs sm:text-sm text-[#94a3b8] mt-1">
                  {t('membership.guestDesc')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/giris')}
                className="px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#00ff66] text-[#121416] hover:bg-[#10b981] transition-colors cursor-pointer whitespace-nowrap"
              >
                {t('membership.guestCta')}
              </button>
            </div>
          )}
        </div>
      </section>

      {receiptModalPayment && (
        <PaymentReceiptModal
          payment={receiptModalPayment}
          onClose={() => setReceiptModalPayment(null)}
          onPaymentUpdated={(updated) => setReceiptModalPayment(updated)}
        />
      )}
    </div>
  );
}
