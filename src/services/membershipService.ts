import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  BillingTaxInfo,
  CheckInEntryMethod,
  InstallmentCount,
  MembershipPackageDoc,
  MembershipPackageId,
  MembershipPaymentDoc,
  MembershipStatus,
  OnlinePaymentProvider,
  PaymentMethod,
  PaymentProviderMode,
  PricingTier,
  UserMembershipDoc,
} from '../types/fitness';
import {
  buildEArchiveInvoiceMetadata,
  clampInstallmentCount,
} from '../../shared/pricing/membershipPricing';
import {
  buildMemberQrValue,
  computeRenewalPeriod,
  getEffectiveMembershipStatus,
  getTurkeyDateStr,
  getTurkeyTimeStr,
} from '../utils/membershipHelpers';
import {
  clampHourKey,
  sanitizeHourlyCountsMap,
} from '../utils/liveOccupancyForecast';
import { buildReceiptNumber } from '../utils/paymentReceiptPdf';

export interface PosPaymentMetadata {
  paymentProvider?: PaymentProviderMode;
  providerTransactionId?: string;
  receiptNumber?: string;
  cardLast4?: string;
  cardBrand?: string;
  providerSubscriptionId?: string;
  eArchiveInvoiceNo?: string;
  eArchiveEttn?: string;
}

export interface MembershipCheckoutPricingOptions {
  netAmountTry?: number;
  originalAmountTry?: number;
  discountAmountTry?: number;
  couponCode?: string;
  pricingTier?: PricingTier;
  referralCodeUsed?: string;
  autoRenew?: boolean;
  subscriptionProvider?: OnlinePaymentProvider;
  installmentCount?: InstallmentCount;
  monthlyInstallmentTry?: number;
  bonusDays?: number;
  billingTaxInfo?: BillingTaxInfo;
}

export interface PurchaseMembershipInput {
  userId: string;
  memberName: string;
  selectedPackage: MembershipPackageDoc;
  paymentMethod: PaymentMethod;
  existingMembership: UserMembershipDoc | null;
  reviewedByAdminName?: string;
  posMeta?: PosPaymentMetadata;
  pricingOptions?: MembershipCheckoutPricingOptions;
}

function addDaysIso(isoDate: string, days: number): string {
  if (!days || days <= 0) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  const ny = dt.getUTCFullYear();
  const nm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const nd = String(dt.getUTCDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export async function purchaseOrRenewMembership({
  userId,
  memberName,
  selectedPackage,
  paymentMethod,
  existingMembership,
  reviewedByAdminName,
  posMeta,
  pricingOptions,
}: PurchaseMembershipInput): Promise<{
  startDate: string;
  endDate: string;
  transactionType: 'Yeni Üyelik' | 'Üyelik Yenileme';
  payment: MembershipPaymentDoc;
}> {
  const safeName = memberName.trim().slice(0, 100) || 'Üye';
  const todayStr = getTurkeyDateStr();
  const computedPeriod = computeRenewalPeriod(
    existingMembership,
    selectedPackage.durationMonths,
    todayStr
  );
  const bonusDays = Math.max(0, Math.round(pricingOptions?.bonusDays || 0));
  const startDate = computedPeriod.startDate;
  const endDate =
    bonusDays > 0
      ? addDaysIso(computedPeriod.endDate, bonusDays)
      : computedPeriod.endDate;
  const transactionType = computedPeriod.transactionType;

  const originalAmountTry = Math.max(
    0,
    Math.round(pricingOptions?.originalAmountTry ?? selectedPackage.priceTry)
  );
  const netAmountTry = Math.max(
    0,
    Math.round(pricingOptions?.netAmountTry ?? selectedPackage.priceTry)
  );
  const discountAmountTry = Math.max(
    0,
    Math.round(
      pricingOptions?.discountAmountTry ??
        Math.max(0, originalAmountTry - netAmountTry)
    )
  );
  const pricingTier: PricingTier = pricingOptions?.pricingTier || 'standart';
  const autoRenew = Boolean(pricingOptions?.autoRenew);
  const subscriptionProvider: OnlinePaymentProvider | undefined =
    pricingOptions?.subscriptionProvider ||
    (posMeta?.paymentProvider === 'stripe' || posMeta?.paymentProvider === 'iyzico'
      ? posMeta.paymentProvider
      : undefined);
  const installmentCount = clampInstallmentCount(
    pricingOptions?.installmentCount,
    netAmountTry
  );
  const monthlyInstallmentTry =
    pricingOptions?.monthlyInstallmentTry ??
    (installmentCount > 1
      ? Math.round((netAmountTry / installmentCount) * 100) / 100
      : netAmountTry);

  const membershipRef = doc(db, 'users', userId, 'memberships', 'current');
  const paymentId = `pay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const paymentRef = doc(db, 'users', userId, 'payments', paymentId);

  const batch = writeBatch(db);

  const sharedBillingFields: Record<string, unknown> = {
    autoRenew,
    billingStatus: 'aktif',
    installmentCount,
    pricingTier,
    failedPaymentCount: 0,
    lastPaymentFailureReason: '',
    lastPaymentFailureAt: '',
    renewalGraceUntil: '',
    nextBillingDate: autoRenew ? endDate : '',
    referralBonusDaysEarned:
      (existingMembership?.referralBonusDaysEarned || 0) + bonusDays,
  };
  if (subscriptionProvider) {
    sharedBillingFields.subscriptionProvider = subscriptionProvider;
  }
  if (posMeta?.providerSubscriptionId) {
    sharedBillingFields.providerSubscriptionId =
      posMeta.providerSubscriptionId.slice(0, 128);
  }
  if (pricingOptions?.couponCode) {
    sharedBillingFields.couponCode = pricingOptions.couponCode.slice(0, 32);
  }
  if (pricingOptions?.referralCodeUsed) {
    sharedBillingFields.referralCodeUsed =
      pricingOptions.referralCodeUsed.slice(0, 32);
  }

  if (existingMembership) {
    const updatePayload: Record<string, unknown> = {
      packageId: selectedPackage.packageId,
      packageName: selectedPackage.name.slice(0, 80),
      durationMonths: selectedPackage.durationMonths,
      priceTry: netAmountTry,
      startDate,
      endDate,
      status: 'aktif',
      frozenAt: '',
      freezeReason: '',
      ...sharedBillingFields,
      updatedAt: serverTimestamp(),
    };
    if (reviewedByAdminName) {
      updatePayload.reviewedBy = reviewedByAdminName.slice(0, 100);
    }
    batch.update(membershipRef, updatePayload);
  } else {
    const createPayload: Record<string, unknown> = {
      userId,
      memberName: safeName,
      packageId: selectedPackage.packageId,
      packageName: selectedPackage.name.slice(0, 80),
      durationMonths: selectedPackage.durationMonths,
      priceTry: netAmountTry,
      startDate,
      endDate,
      status: 'aktif',
      frozenAt: '',
      freezeReason: '',
      ...sharedBillingFields,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (reviewedByAdminName) {
      createPayload.reviewedBy = reviewedByAdminName.slice(0, 100);
    }
    batch.set(membershipRef, createPayload);
  }

  const periodStart =
    transactionType === 'Üyelik Yenileme' &&
    existingMembership &&
    getEffectiveMembershipStatus(existingMembership, todayStr) === 'aktif'
      ? existingMembership.endDate
      : startDate;

  const receiptNumber =
    posMeta?.receiptNumber?.slice(0, 64) ||
    buildReceiptNumber({
      id: paymentId,
      paidDate: todayStr,
      periodStart,
    });
  const eArchiveMeta = buildEArchiveInvoiceMetadata(
    posMeta?.providerTransactionId || paymentId,
    todayStr
  );
  const eArchiveInvoiceNo =
    posMeta?.eArchiveInvoiceNo?.slice(0, 32) || eArchiveMeta.eArchiveInvoiceNo;
  const eArchiveEttn =
    posMeta?.eArchiveEttn?.slice(0, 64) || eArchiveMeta.eArchiveEttn;
  const paymentProvider: PaymentProviderMode = posMeta?.paymentProvider || 'manual';
  const isUnverifiedManualPaidAttempt =
    paymentProvider === 'manual' && netAmountTry > 0 && !reviewedByAdminName;

  if (isUnverifiedManualPaidAttempt) {
    // Havale / EFT veya vezne talebi yönetici onayı olmadan doğrudan aktif üyelik / ödenmiş makbuz üretemez
    const pendingPayload: Record<string, unknown> = {
      userId,
      memberName: safeName,
      packageId: selectedPackage.packageId,
      packageName: selectedPackage.name.slice(0, 80),
      durationMonths: selectedPackage.durationMonths,
      amountTry: netAmountTry,
      originalAmountTry,
      discountAmountTry,
      pricingTier,
      installmentCount,
      monthlyInstallmentTry,
      autoRenew,
      paymentMethod,
      transactionType,
      periodStart,
      periodEnd: endDate,
      status: 'beklemede',
      dueDate: todayStr,
      paymentProvider: 'manual',
      receiptNumber,
      eArchiveInvoiceNo,
      eArchiveEttn,
      createdAt: serverTimestamp(),
    };
    if (pricingOptions?.couponCode) {
      pendingPayload.couponCode = pricingOptions.couponCode.slice(0, 32);
    }
    if (pricingOptions?.referralCodeUsed) {
      pendingPayload.referralCodeUsed = pricingOptions.referralCodeUsed.slice(0, 32);
    }
    const pendingBatch = writeBatch(db);
    pendingBatch.set(paymentRef, pendingPayload);
    await pendingBatch.commit();
    return {
      startDate,
      endDate,
      transactionType,
      payment: {
        id: paymentId,
        userId,
        memberName: safeName,
        packageId: selectedPackage.packageId,
        packageName: selectedPackage.name.slice(0, 80),
        durationMonths: selectedPackage.durationMonths,
        amountTry: netAmountTry,
        originalAmountTry,
        discountAmountTry,
        couponCode: pricingOptions?.couponCode?.slice(0, 32),
        pricingTier,
        referralCodeUsed: pricingOptions?.referralCodeUsed?.slice(0, 32),
        installmentCount,
        monthlyInstallmentTry,
        autoRenew,
        paymentMethod,
        transactionType,
        periodStart,
        periodEnd: endDate,
        status: 'beklemede',
        dueDate: todayStr,
        paymentProvider: 'manual',
        receiptNumber,
        eArchiveInvoiceNo,
        eArchiveEttn,
        createdAt: { seconds: Math.floor(Date.now() / 1000) },
      },
    };
  }

  const paymentWritePayload: Record<string, unknown> = {
    userId,
    memberName: safeName,
    packageId: selectedPackage.packageId,
    packageName: selectedPackage.name.slice(0, 80),
    durationMonths: selectedPackage.durationMonths,
    amountTry: netAmountTry,
    originalAmountTry,
    discountAmountTry,
    pricingTier,
    installmentCount,
    monthlyInstallmentTry,
    autoRenew,
    paymentMethod,
    transactionType,
    periodStart,
    periodEnd: endDate,
    status: 'ödendi',
    paidDate: todayStr,
    paymentProvider,
    receiptNumber,
    eArchiveInvoiceNo,
    eArchiveEttn,
    createdAt: serverTimestamp(),
  };

  if (pricingOptions?.couponCode) {
    paymentWritePayload.couponCode = pricingOptions.couponCode.slice(0, 32);
  }
  if (pricingOptions?.referralCodeUsed) {
    paymentWritePayload.referralCodeUsed =
      pricingOptions.referralCodeUsed.slice(0, 32);
  }
  if (posMeta?.providerSubscriptionId) {
    paymentWritePayload.providerSubscriptionId =
      posMeta.providerSubscriptionId.slice(0, 128);
  }
  if (posMeta?.providerTransactionId) {
    paymentWritePayload.providerTransactionId =
      posMeta.providerTransactionId.slice(0, 128);
  }
  if (posMeta?.cardLast4 && /^[0-9]{4}$/.test(posMeta.cardLast4)) {
    paymentWritePayload.cardLast4 = posMeta.cardLast4;
  }
  if (posMeta?.cardBrand) {
    paymentWritePayload.cardBrand = posMeta.cardBrand.slice(0, 30);
  }
  if (
    pricingOptions?.billingTaxInfo?.billingTaxId &&
    /^[0-9]{10,11}$/.test(pricingOptions.billingTaxInfo.billingTaxId)
  ) {
    paymentWritePayload.billingTaxId =
      pricingOptions.billingTaxInfo.billingTaxId;
  }
  if (pricingOptions?.billingTaxInfo?.billingTitle?.trim()) {
    paymentWritePayload.billingTitle =
      pricingOptions.billingTaxInfo.billingTitle.trim().slice(0, 120);
  }
  if (pricingOptions?.billingTaxInfo?.billingTaxOffice?.trim()) {
    paymentWritePayload.billingTaxOffice =
      pricingOptions.billingTaxInfo.billingTaxOffice.trim().slice(0, 80);
  }

  batch.set(paymentRef, paymentWritePayload);

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Ödeme kaydı için internet bağlantısı gereklidir.');
  }

  try {
    await batch.commit();
    const createdPayment: MembershipPaymentDoc = {
      id: paymentId,
      docPath: `users/${userId}/payments/${paymentId}`,
      userId,
      memberName: safeName,
      packageId: selectedPackage.packageId,
      packageName: selectedPackage.name.slice(0, 80),
      durationMonths: selectedPackage.durationMonths,
      amountTry: netAmountTry,
      originalAmountTry,
      discountAmountTry,
      couponCode: pricingOptions?.couponCode,
      pricingTier,
      referralCodeUsed: pricingOptions?.referralCodeUsed,
      installmentCount,
      monthlyInstallmentTry,
      autoRenew,
      providerSubscriptionId: posMeta?.providerSubscriptionId?.slice(0, 128),
      paymentMethod,
      transactionType,
      periodStart,
      periodEnd: endDate,
      status: 'ödendi',
      paidDate: todayStr,
      paymentProvider,
      receiptNumber,
      eArchiveInvoiceNo,
      eArchiveEttn,
      providerTransactionId: posMeta?.providerTransactionId?.slice(0, 128),
      cardLast4:
        posMeta?.cardLast4 && /^[0-9]{4}$/.test(posMeta.cardLast4)
          ? posMeta.cardLast4
          : undefined,
      cardBrand: posMeta?.cardBrand?.slice(0, 30),
      billingTaxId: pricingOptions?.billingTaxInfo?.billingTaxId || undefined,
      billingTitle: pricingOptions?.billingTaxInfo?.billingTitle || undefined,
      billingTaxOffice:
        pricingOptions?.billingTaxInfo?.billingTaxOffice || undefined,
    };
    return { startDate, endDate, transactionType, payment: createdPayment };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `users/${userId}/memberships/current`
    );
    throw error;
  }
}

export async function toggleMembershipFreeze(
  userId: string,
  nextStatus: 'aktif' | 'dondurulmuş',
  freezeReason: string = '',
  reviewedByAdminName?: string
): Promise<void> {
  const path = `users/${userId}/memberships/current`;
  const todayStr = getTurkeyDateStr();
  const payload: Record<string, unknown> = {
    status: nextStatus,
    frozenAt: nextStatus === 'dondurulmuş' ? todayStr : '',
    freezeReason:
      nextStatus === 'dondurulmuş' ? freezeReason.trim().slice(0, 200) : '',
    updatedAt: serverTimestamp(),
  };
  if (reviewedByAdminName) {
    payload.reviewedBy = reviewedByAdminName.slice(0, 100);
  }

  try {
    await updateDoc(doc(db, 'users', userId, 'memberships', 'current'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    throw error;
  }
}

export async function adminSetMembershipStatus(
  userId: string,
  status: MembershipStatus,
  adminName: string,
  freezeReason: string = ''
): Promise<void> {
  const path = `users/${userId}/memberships/current`;
  const todayStr = getTurkeyDateStr();
  try {
    await updateDoc(doc(db, 'users', userId, 'memberships', 'current'), {
      status,
      frozenAt: status === 'dondurulmuş' ? todayStr : '',
      freezeReason:
        status === 'dondurulmuş' ? freezeReason.trim().slice(0, 200) : '',
      reviewedBy: adminName.slice(0, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    throw error;
  }
}

export async function saveMembershipPackageConfig(
  pkg: MembershipPackageDoc,
  adminName: string
): Promise<void> {
  const path = `membershipPackages/${pkg.packageId}`;
  const cleanFeatures = pkg.features
    .map((f) => f.trim().slice(0, 100))
    .filter(Boolean)
    .slice(0, 10);
  if (cleanFeatures.length === 0) {
    cleanFeatures.push('Tüm salon ekipmanlarına erişim');
  }

  try {
    await setDoc(doc(db, 'membershipPackages', pkg.packageId), {
      packageId: pkg.packageId,
      name: pkg.name.trim().slice(0, 80),
      durationMonths: pkg.durationMonths,
      priceTry: Math.max(1, Math.min(500000, Math.round(Number(pkg.priceTry) || 0))),
      description: pkg.description.trim().slice(0, 240),
      features: cleanFeatures,
      isActive: Boolean(pkg.isActive),
      updatedBy: adminName.slice(0, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

export async function recordGymCheckIn(params: {
  targetUserId: string;
  memberName: string;
  entryMethod: CheckInEntryMethod;
  membershipStatus: MembershipStatus | 'yok';
  relatedClassTitle?: string;
}): Promise<{
  checkInId: string;
  checkInDate: string;
  checkInTime: string;
}> {
  const { targetUserId, memberName, entryMethod, membershipStatus, relatedClassTitle } = params;
  const checkInId = `chk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date();
  const checkInDate = getTurkeyDateStr(now);
  const checkInTime = getTurkeyTimeStr(now);
  const path = `users/${targetUserId}/checkIns/${checkInId}`;

  const payload: Record<string, unknown> = {
    userId: targetUserId,
    memberName: memberName.trim().slice(0, 100) || 'Üye',
    qrCode: buildMemberQrValue(targetUserId),
    checkInDate,
    checkInTime,
    entryMethod,
    membershipStatus,
    createdAt: serverTimestamp(),
  };

  if (relatedClassTitle && relatedClassTitle.trim()) {
    payload.relatedClassTitle = relatedClassTitle.trim().slice(0, 120);
  }

  try {
    await setDoc(doc(db, 'users', targetUserId, 'checkIns', checkInId), payload);

    // Salon anlık doluluk sayacını ve saatlik QR yoğunluk dağılımını güncelle
    try {
      const occRef = doc(db, 'gymStatus', 'occupancy');
      const occSnap = await getDoc(occRef);
      if (occSnap.exists()) {
        const occ = occSnap.data() as {
          currentCount?: number;
          maxCapacity?: number;
          todayDate?: string;
          todayQrCheckIns?: number;
          activeQrSessions?: number;
          hourlyCounts?: Record<string, number>;
        };
        const current = Math.max(0, Number(occ.currentCount) || 0);
        const max = Math.max(10, Number(occ.maxCapacity) || 80);
        if (current < max) {
          const isSameDay = occ.todayDate === checkInDate;
          const prevTodayCount = isSameDay
            ? Math.max(0, Number(occ.todayQrCheckIns) || 0)
            : 0;
          const prevActiveSessions = isSameDay
            ? Math.max(0, Number(occ.activeQrSessions) || current)
            : current;
          const nextHourlyCounts = sanitizeHourlyCountsMap(occ.hourlyCounts);
          const hourKey = clampHourKey(checkInTime);
          if (hourKey) {
            nextHourlyCounts[hourKey] = Math.min(
              10000,
              (nextHourlyCounts[hourKey] || 0) + 1
            );
          }

          await updateDoc(occRef, {
            currentCount: current + 1,
            todayDate: checkInDate,
            todayQrCheckIns: Math.min(5000, prevTodayCount + 1),
            activeQrSessions: Math.min(max, prevActiveSessions + 1),
            hourlyCounts: nextHourlyCounts,
            lastQrEventAt: checkInTime,
            sourceMode: 'qr_live',
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch {
      // Doluluk sayacı ikincil bilgidir; ana giriş kaydını engellemez.
    }

    return { checkInId, checkInDate, checkInTime };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    throw error;
  }
}

export async function recordGymCheckOut(params: {
  targetUserId: string;
  checkInId: string;
}): Promise<string> {
  const now = new Date();
  const checkOutDate = getTurkeyDateStr(now);
  const checkOutTime = getTurkeyTimeStr(now);
  const path = `users/${params.targetUserId}/checkIns/${params.checkInId}`;
  try {
    await updateDoc(doc(db, 'users', params.targetUserId, 'checkIns', params.checkInId), {
      checkOutTime,
    });

    try {
      const occRef = doc(db, 'gymStatus', 'occupancy');
      const occSnap = await getDoc(occRef);
      if (occSnap.exists()) {
        const occ = occSnap.data() as {
          currentCount?: number;
          todayDate?: string;
          todayQrCheckIns?: number;
          activeQrSessions?: number;
        };
        const current = Math.max(0, Number(occ.currentCount) || 0);
        if (current > 0) {
          const isSameDay = occ.todayDate === checkOutDate;
          const prevActive = Math.max(0, Number(occ.activeQrSessions) || current);
          await updateDoc(occRef, {
            currentCount: current - 1,
            todayDate: checkOutDate,
            todayQrCheckIns: isSameDay
              ? Math.max(0, Number(occ.todayQrCheckIns) || 0)
              : 0,
            activeQrSessions: Math.max(0, prevActive - 1),
            lastQrEventAt: checkOutTime,
            sourceMode: 'qr_live',
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch {
      // Doluluk sayacı opsiyonel senkron
    }

    return checkOutTime;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    throw error;
  }
}

export async function createAidatDuePayment(params: {
  userId: string;
  memberName: string;
  packageId: MembershipPackageId;
  packageName: string;
  durationMonths: 1 | 3 | 6 | 12;
  amountTry: number;
  dueDate: string;
  paymentMethod: PaymentMethod;
  status?: 'beklemede' | 'ödendi' | 'gecikmiş';
  notes?: string;
}): Promise<string> {
  const paymentId = `aidat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `users/${params.userId}/payments/${paymentId}`;
  const todayStr = getTurkeyDateStr();
  const safeDueDate = /^\d{4}-\d{2}-\d{2}$/.test(params.dueDate)
    ? params.dueDate
    : todayStr;
  const periodEnd =
    safeDueDate >= todayStr ? safeDueDate : todayStr;
  const status = params.status || 'beklemede';

  const payload: Record<string, unknown> = {
    userId: params.userId,
    memberName: params.memberName.trim().slice(0, 100) || 'Üye',
    packageId: params.packageId,
    packageName: params.packageName.trim().slice(0, 80) || 'Aylık Aidat',
    durationMonths: params.durationMonths,
    amountTry: Math.max(1, Math.min(500000, Math.round(Number(params.amountTry) || 0))),
    paymentMethod: params.paymentMethod,
    transactionType: 'Aidat Tahsilatı',
    periodStart: todayStr <= safeDueDate ? todayStr : safeDueDate,
    periodEnd,
    status,
    dueDate: safeDueDate,
    paidDate: status === 'ödendi' ? todayStr : '',
    notes: (params.notes || '').trim().slice(0, 200),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', params.userId, 'payments', paymentId), payload);
    return paymentId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    throw error;
  }
}

export async function markAidatPaymentPaid(params: {
  userId: string;
  paymentId: string;
  paymentMethod: PaymentMethod;
  posMeta?: PosPaymentMetadata;
  installmentCount?: InstallmentCount;
}): Promise<{
  paidDate: string;
  receiptNumber: string;
  eArchiveInvoiceNo: string;
  eArchiveEttn: string;
}> {
  const todayStr = getTurkeyDateStr();
  const path = `users/${params.userId}/payments/${params.paymentId}`;
  const receiptNumber =
    params.posMeta?.receiptNumber?.slice(0, 64) ||
    buildReceiptNumber({
      id: params.paymentId,
      paidDate: todayStr,
      periodStart: todayStr,
    });
  const eArchiveMeta = buildEArchiveInvoiceMetadata(
    params.posMeta?.providerTransactionId || params.paymentId,
    todayStr
  );
  const eArchiveInvoiceNo =
    params.posMeta?.eArchiveInvoiceNo?.slice(0, 32) ||
    eArchiveMeta.eArchiveInvoiceNo;
  const eArchiveEttn =
    params.posMeta?.eArchiveEttn?.slice(0, 64) || eArchiveMeta.eArchiveEttn;

  const updatePayload: Record<string, unknown> = {
    status: 'ödendi',
    paymentMethod: params.paymentMethod,
    paidDate: todayStr,
    paymentProvider: params.posMeta?.paymentProvider || 'manual',
    receiptNumber,
    eArchiveInvoiceNo,
    eArchiveEttn,
    failureReason: '',
    updatedAt: serverTimestamp(),
  };

  if (params.posMeta?.providerTransactionId) {
    updatePayload.providerTransactionId =
      params.posMeta.providerTransactionId.slice(0, 128);
  }
  if (params.posMeta?.cardLast4 && /^[0-9]{4}$/.test(params.posMeta.cardLast4)) {
    updatePayload.cardLast4 = params.posMeta.cardLast4;
  }
  if (params.posMeta?.cardBrand) {
    updatePayload.cardBrand = params.posMeta.cardBrand.slice(0, 30);
  }
  if (params.installmentCount) {
    updatePayload.installmentCount = params.installmentCount;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Ödeme kaydı için internet bağlantısı gereklidir.');
  }

  try {
    await updateDoc(
      doc(db, 'users', params.userId, 'payments', params.paymentId),
      updatePayload
    );
    return { paidDate: todayStr, receiptNumber, eArchiveInvoiceNo, eArchiveEttn };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    throw error;
  }
}

export async function toggleMembershipAutoRenew(params: {
  userId: string;
  autoRenew: boolean;
  subscriptionProvider?: OnlinePaymentProvider;
  endDate?: string;
}): Promise<void> {
  const path = `users/${params.userId}/memberships/current`;
  const payload: Record<string, unknown> = {
    autoRenew: params.autoRenew,
    billingStatus: params.autoRenew ? 'aktif' : 'iptal_edildi',
    nextBillingDate: params.autoRenew && params.endDate ? params.endDate : '',
    updatedAt: serverTimestamp(),
  };
  if (params.subscriptionProvider) {
    payload.subscriptionProvider = params.subscriptionProvider;
  }

  try {
    await updateDoc(doc(db, 'users', params.userId, 'memberships', 'current'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    throw error;
  }
}

export async function recordFailedRenewalPayment(params: {
  userId: string;
  memberName: string;
  membership: UserMembershipDoc;
  reason: string;
}): Promise<{ paymentId: string; graceUntil: string }> {
  const todayStr = getTurkeyDateStr();
  const graceUntil = addDaysIso(todayStr, 7);
  const paymentId = `fail_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const cleanReason =
    params.reason.trim().slice(0, 240) ||
    'Kart limiti yetersiz veya 3D Secure doğrulaması tamamlanamadı.';

  const batch = writeBatch(db);
  batch.set(doc(db, 'users', params.userId, 'payments', paymentId), {
    userId: params.userId,
    memberName: params.memberName.trim().slice(0, 100) || 'Üye',
    packageId: params.membership.packageId,
    packageName: params.membership.packageName,
    durationMonths: params.membership.durationMonths,
    amountTry: Math.max(1, Math.round(params.membership.priceTry || 1500)),
    paymentMethod: 'Kredi / Banka Kartı',
    paymentProvider: params.membership.subscriptionProvider || 'stripe',
    transactionType: 'Üyelik Yenileme',
    periodStart: todayStr,
    periodEnd: addDaysIso(todayStr, params.membership.durationMonths * 30),
    status: 'başarısız',
    dueDate: graceUntil,
    paidDate: '',
    autoRenew: true,
    failureReason: cleanReason,
    retryCount: 1,
    notes: 'Otomatik yenileme tahsilatı başarısız oldu (7 gün kurtarma süresi).',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'users', params.userId, 'memberships', 'current'), {
    billingStatus: 'odeme_basarisiz',
    failedPaymentCount: (params.membership.failedPaymentCount || 0) + 1,
    lastPaymentFailureReason: cleanReason,
    lastPaymentFailureAt: todayStr,
    renewalGraceUntil: graceUntil,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { paymentId, graceUntil };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `users/${params.userId}/memberships/current`
    );
    throw error;
  }
}

export async function recoverFailedMembershipPayment(params: {
  userId: string;
  paymentId: string;
  paymentMethod: PaymentMethod;
  membership: UserMembershipDoc | null;
  posMeta?: PosPaymentMetadata;
}): Promise<{ paidDate: string; receiptNumber: string }> {
  const result = await markAidatPaymentPaid({
    userId: params.userId,
    paymentId: params.paymentId,
    paymentMethod: params.paymentMethod,
    posMeta: params.posMeta,
  });

  if (params.membership && params.membership.billingStatus === 'odeme_basarisiz') {
    try {
      await updateDoc(doc(db, 'users', params.userId, 'memberships', 'current'), {
        billingStatus: 'aktif',
        failedPaymentCount: 0,
        lastPaymentFailureReason: '',
        lastPaymentFailureAt: '',
        renewalGraceUntil: '',
        nextBillingDate: params.membership.autoRenew
          ? params.membership.endDate
          : '',
        status: 'aktif',
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Ödeme kaydı başarılı olduysa üyelik senkronu sessizce devam eder
    }
  }

  return { paidDate: result.paidDate, receiptNumber: result.receiptNumber };
}

export async function updatePaymentBillingTaxInfo(params: {
  userId: string;
  paymentId: string;
  billingTaxInfo: BillingTaxInfo;
  eArchiveInvoiceNo?: string;
  eArchiveEttn?: string;
}): Promise<void> {
  const path = `users/${params.userId}/payments/${params.paymentId}`;
  const payload: Record<string, unknown> = {
    billingTaxId: (params.billingTaxInfo.billingTaxId || '').trim(),
    billingTitle: (params.billingTaxInfo.billingTitle || '').trim().slice(0, 120),
    billingTaxOffice: (params.billingTaxInfo.billingTaxOffice || '')
      .trim()
      .slice(0, 80),
    updatedAt: serverTimestamp(),
  };
  if (params.eArchiveInvoiceNo) {
    payload.eArchiveInvoiceNo = params.eArchiveInvoiceNo.slice(0, 32);
  }
  if (params.eArchiveEttn) {
    payload.eArchiveEttn = params.eArchiveEttn.slice(0, 64);
  }

  try {
    await updateDoc(doc(db, 'users', params.userId, 'payments', params.paymentId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    throw error;
  }
}

export async function lookupMemberMembershipAndProfile(
  targetUserId: string
): Promise<{
  memberName: string;
  membership: UserMembershipDoc | null;
  effectiveStatus: MembershipStatus | 'yok';
}> {
  const [userSnap, memSnap] = await Promise.all([
    getDoc(doc(db, 'users', targetUserId)),
    getDoc(doc(db, 'users', targetUserId, 'memberships', 'current')),
  ]);

  const userData = userSnap.exists()
    ? (userSnap.data() as { displayName?: string })
    : null;
  const membership = memSnap.exists()
    ? ({
        id: memSnap.id,
        docPath: memSnap.ref.path,
        ...(memSnap.data() as Omit<UserMembershipDoc, 'id' | 'docPath'>),
      } as UserMembershipDoc)
    : null;

  const memberName =
    membership?.memberName || userData?.displayName || `Üye (${targetUserId.slice(0, 6)})`;

  return {
    memberName,
    membership,
    effectiveStatus: getEffectiveMembershipStatus(membership),
  };
}

export function getPackageLabelById(id: MembershipPackageId): string {
  switch (id) {
    case 'monthly':
      return 'Aylık';
    case 'quarterly':
      return '3 Aylık';
    case 'semiannual':
      return '6 Aylık';
    case 'yearly':
      return 'Yıllık';
  }
}
