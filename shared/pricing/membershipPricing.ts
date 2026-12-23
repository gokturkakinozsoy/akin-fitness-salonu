export type PricingTier = 'standart' | 'ogrenci' | 'kurumsal';

export type PromoCouponKind =
  | 'yuzde'
  | 'sabit_tutar'
  | 'ilk_ay'
  | 'hediye_ceki'
  | 'ogrenci'
  | 'kurumsal';

export type MembershipPackageIdLite =
  | 'monthly'
  | 'quarterly'
  | 'semiannual'
  | 'yearly';

export const INSTALLMENT_OPTIONS = [1, 2, 3, 6, 9, 12] as const;
export type InstallmentCount = (typeof INSTALLMENT_OPTIONS)[number];

export const PRICING_TIER_DISCOUNT_PCT: Record<PricingTier, number> = {
  standart: 0,
  ogrenci: 20,
  kurumsal: 15,
};

export const PRICING_TIER_LABELS: Record<PricingTier, string> = {
  standart: 'Standart',
  ogrenci: 'Öğrenci (-%20)',
  kurumsal: 'Kurumsal (-%15)',
};

export const DEFAULT_REFERRAL_REWARD_DAYS = 30;
export const DEFAULT_REFERRAL_FRIEND_DISCOUNT_PCT = 15;

export interface PromoCouponRule {
  code: string;
  title: string;
  description: string;
  kind: PromoCouponKind;
  discountPct?: number;
  discountTry?: number;
  minAmountTry?: number;
  applicablePackages?: MembershipPackageIdLite[];
  maxUses?: number;
  usedCount: number;
  validFrom?: string;
  validUntil?: string;
  isActive: boolean;
}

export interface DefaultCampaignSeed extends PromoCouponRule {
  code: string;
}

export const DEFAULT_CAMPAIGN_COUPONS: DefaultCampaignSeed[] = [
  {
    code: 'ILKAY25',
    title: 'İlk Ay Hoş Geldin Kampanyası',
    description: 'Yeni üyelerin ilk paket alışverişinde %25 indirim sağlar.',
    kind: 'ilk_ay',
    discountPct: 25,
    minAmountTry: 500,
    applicablePackages: ['monthly', 'quarterly', 'semiannual', 'yearly'],
    maxUses: 500,
    usedCount: 0,
    isActive: true,
  },
  {
    code: 'OGRENCI20',
    title: 'Öğrenci Özel İndirimi',
    description: 'Üniversite ve lise öğrencileri için tüm paketlerde %20 indirim.',
    kind: 'ogrenci',
    discountPct: 20,
    minAmountTry: 500,
    applicablePackages: ['monthly', 'quarterly', 'semiannual', 'yearly'],
    maxUses: 1000,
    usedCount: 0,
    isActive: true,
  },
  {
    code: 'KURUMSAL15',
    title: 'Kurumsal Anlaşma Kodu',
    description: 'Anlaşmalı kurum çalışanları için tüm paketlerde %15 indirim.',
    kind: 'kurumsal',
    discountPct: 15,
    minAmountTry: 1000,
    applicablePackages: ['monthly', 'quarterly', 'semiannual', 'yearly'],
    maxUses: 1000,
    usedCount: 0,
    isActive: true,
  },
  {
    code: 'HEDIYE500',
    title: '500 TL Hediye Çeki',
    description: 'Üyelik satın alımında anında 500 TL değerinde hediye çeki düşer.',
    kind: 'hediye_ceki',
    discountTry: 500,
    minAmountTry: 500,
    applicablePackages: ['monthly', 'quarterly', 'semiannual', 'yearly'],
    maxUses: 200,
    usedCount: 0,
    isActive: true,
  },
];

export interface CouponValidationOutcome {
  valid: boolean;
  reason?: string;
}

export interface PricingCalculationInput {
  basePriceTry: number;
  packageId: MembershipPackageIdLite;
  pricingTier?: PricingTier;
  coupon?: PromoCouponRule | null;
  referralCode?: string | null;
  referralDiscountPct?: number;
  isFirstMembership?: boolean;
  installmentCount?: number;
  todayDateStr?: string;
}

export interface PricingBreakdown {
  originalAmountTry: number;
  pricingTier: PricingTier;
  tierDiscountTry: number;
  couponDiscountTry: number;
  referralDiscountTry: number;
  totalDiscountTry: number;
  netAmountTry: number;
  installmentCount: InstallmentCount;
  monthlyInstallmentTry: number;
  appliedCouponCode?: string;
  appliedReferralCode?: string;
  appliedSummaryLabel?: string;
  isFreeRedemption: boolean;
  couponValidation: CouponValidationOutcome;
}

export function normalizePromoCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32);
}

export function clampInstallmentCount(
  raw: number | undefined,
  netAmountTry: number
): InstallmentCount {
  if (netAmountTry <= 0) return 1;
  if (
    raw &&
    (INSTALLMENT_OPTIONS as readonly number[]).includes(raw)
  ) {
    return raw as InstallmentCount;
  }
  return 1;
}

export function getTodayDateIsoFallback(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function validatePromoCouponRule(
  coupon: PromoCouponRule,
  params: {
    basePriceTry: number;
    packageId: MembershipPackageIdLite;
    isFirstMembership?: boolean;
    todayDateStr?: string;
  }
): CouponValidationOutcome {
  const today = params.todayDateStr || getTodayDateIsoFallback();

  if (!coupon.isActive) {
    return { valid: false, reason: 'Bu kupon veya kampanya kodu şu an aktif değil.' };
  }
  if (coupon.validFrom && today < coupon.validFrom) {
    return {
      valid: false,
      reason: `Bu kod ${coupon.validFrom} tarihinden itibaren geçerlidir.`,
    };
  }
  if (coupon.validUntil && today > coupon.validUntil) {
    return {
      valid: false,
      reason: `Bu kodun geçerlilik süresi (${coupon.validUntil}) dolmuştur.`,
    };
  }
  if (
    typeof coupon.maxUses === 'number' &&
    coupon.maxUses > 0 &&
    coupon.usedCount >= coupon.maxUses
  ) {
    return {
      valid: false,
      reason: 'Bu kampanya kodunun kullanım kontenjanı dolmuştur.',
    };
  }
  if (
    typeof coupon.minAmountTry === 'number' &&
    params.basePriceTry < coupon.minAmountTry
  ) {
    return {
      valid: false,
      reason: `Bu kod en az ${coupon.minAmountTry.toLocaleString('tr-TR')} ₺ tutarındaki paketlerde geçerlidir.`,
    };
  }
  if (
    Array.isArray(coupon.applicablePackages) &&
    coupon.applicablePackages.length > 0 &&
    !coupon.applicablePackages.includes(params.packageId)
  ) {
    return {
      valid: false,
      reason: 'Bu indirim kodu seçili üyelik paketinde geçerli değildir.',
    };
  }
  if (coupon.kind === 'ilk_ay' && params.isFirstMembership === false) {
    return {
      valid: false,
      reason: 'İlk ay kampanyası yalnızca ilk kez üyelik başlatan üyeler için geçerlidir.',
    };
  }
  return { valid: true };
}

export function calculateMembershipPricing(
  input: PricingCalculationInput
): PricingBreakdown {
  const originalAmountTry = Math.max(0, Math.round(input.basePriceTry));
  const pricingTier: PricingTier = input.pricingTier || 'standart';
  const todayDateStr = input.todayDateStr || getTodayDateIsoFallback();

  let couponValidation: CouponValidationOutcome = { valid: true };
  let validCoupon: PromoCouponRule | null = null;

  if (input.coupon) {
    couponValidation = validatePromoCouponRule(input.coupon, {
      basePriceTry: originalAmountTry,
      packageId: input.packageId,
      isFirstMembership: input.isFirstMembership,
      todayDateStr,
    });
    if (couponValidation.valid) {
      validCoupon = input.coupon;
    }
  }

  const tierPct = PRICING_TIER_DISCOUNT_PCT[pricingTier] || 0;
  const rawTierDiscount = Math.round((originalAmountTry * tierPct) / 100);

  let rawCouponDiscount = 0;
  if (validCoupon) {
    if (
      validCoupon.kind === 'sabit_tutar' ||
      validCoupon.kind === 'hediye_ceki'
    ) {
      rawCouponDiscount = Math.min(
        originalAmountTry,
        Math.max(0, Math.round(validCoupon.discountTry || 0))
      );
    } else {
      const pct = Math.min(100, Math.max(0, validCoupon.discountPct || 0));
      rawCouponDiscount = Math.round((originalAmountTry * pct) / 100);
    }
  }

  const normalizedRef = input.referralCode
    ? normalizePromoCode(input.referralCode)
    : '';
  const refPct =
    normalizedRef && (input.referralDiscountPct ?? 0) > 0
      ? Math.min(50, Math.max(0, input.referralDiscountPct || 0))
      : 0;
  const rawReferralDiscount = Math.round((originalAmountTry * refPct) / 100);

  // Hediye çeki tarife indirimi ile birleştirilebilir; diğer kampanyalar en yüksek avantajı uygular
  let tierDiscountTry = 0;
  let couponDiscountTry = 0;
  let referralDiscountTry = 0;
  let appliedSummaryLabel: string | undefined;

  if (validCoupon && validCoupon.kind === 'hediye_ceki') {
    tierDiscountTry = rawTierDiscount;
    const remainingAfterTier = Math.max(0, originalAmountTry - tierDiscountTry);
    couponDiscountTry = Math.min(remainingAfterTier, rawCouponDiscount);
    appliedSummaryLabel =
      tierDiscountTry > 0
        ? `${PRICING_TIER_LABELS[pricingTier]} + ${validCoupon.code}`
        : `${validCoupon.title} (${validCoupon.code})`;
  } else {
    // En yüksek tekli oran/tutar avantajını seç (çift birikmeyi önler)
    const candidates = [
      {
        key: 'coupon' as const,
        amount: rawCouponDiscount,
        label: validCoupon ? `${validCoupon.title} (${validCoupon.code})` : undefined,
      },
      {
        key: 'tier' as const,
        amount: rawTierDiscount,
        label: rawTierDiscount > 0 ? PRICING_TIER_LABELS[pricingTier] : undefined,
      },
      {
        key: 'referral' as const,
        amount: rawReferralDiscount,
        label:
          rawReferralDiscount > 0
            ? `Arkadaş Daveti (-%${refPct})`
            : undefined,
      },
    ].sort((a, b) => b.amount - a.amount);

    const winner = candidates[0];
    if (winner && winner.amount > 0) {
      if (winner.key === 'coupon') couponDiscountTry = winner.amount;
      if (winner.key === 'tier') tierDiscountTry = winner.amount;
      if (winner.key === 'referral') referralDiscountTry = winner.amount;
      appliedSummaryLabel = winner.label;
    }
  }

  const totalDiscountTry = Math.min(
    originalAmountTry,
    tierDiscountTry + couponDiscountTry + referralDiscountTry
  );
  const netAmountTry = Math.max(0, originalAmountTry - totalDiscountTry);
  const installmentCount = clampInstallmentCount(
    input.installmentCount,
    netAmountTry
  );
  const monthlyInstallmentTry =
    installmentCount > 1
      ? Math.round((netAmountTry / installmentCount) * 100) / 100
      : netAmountTry;

  return {
    originalAmountTry,
    pricingTier,
    tierDiscountTry,
    couponDiscountTry,
    referralDiscountTry,
    totalDiscountTry,
    netAmountTry,
    installmentCount,
    monthlyInstallmentTry,
    appliedCouponCode:
      validCoupon && couponDiscountTry > 0 ? validCoupon.code : undefined,
    appliedReferralCode: normalizedRef || undefined,
    appliedSummaryLabel,
    isFreeRedemption: netAmountTry === 0 && totalDiscountTry > 0,
    couponValidation,
  };
}

export function buildEArchiveInvoiceMetadata(
  seedId: string,
  dateStr?: string
): { eArchiveInvoiceNo: string; eArchiveEttn: string } {
  const year = (dateStr || getTodayDateIsoFallback()).slice(0, 4);
  const cleanSeed = seedId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const numericHash = Array.from(cleanSeed || 'AKIN01').reduce(
    (acc, ch, idx) => (acc * 31 + ch.charCodeAt(0) + idx) % 1000000000,
    104729
  );
  const seq = String(numericHash).padStart(9, '0').slice(-9);
  const eArchiveInvoiceNo = `AFA${year}${seq}`;

  // Deterministik UUIDv4 formatlı ETTN (36 karakter)
  const hexPool = `${cleanSeed}${numericHash.toString(16)}${year}A9F4B2C8D1E63075A9F4B2C8D1E6`
    .replace(/[^0-9A-Fa-f]/g, 'A')
    .toLowerCase()
    .padEnd(32, 'a');
  const eArchiveEttn = `${hexPool.slice(0, 8)}-${hexPool.slice(8, 12)}-4${hexPool.slice(13, 16)}-a${hexPool.slice(17, 20)}-${hexPool.slice(20, 32)}`;

  return { eArchiveInvoiceNo, eArchiveEttn };
}
