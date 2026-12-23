import {
  applyCorsHeaders,
  checkIpBurstLimit,
  verifyFirebaseAuthUser,
} from '../_lib/aiHelpers';
import { CouponValidateSchema } from '../../shared/schemas/workoutSchemas';
import { resolveAuthoritativePaymentItem } from '../_lib/paymentGateways';

export default async function handler(req: any, res: any) {
  if (!applyCorsHeaders(req, res, 'POST, OPTIONS')) {
    return;
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Yalnızca POST istekleri kabul edilir.' });
    return;
  }

  const ipLimit = await checkIpBurstLimit(req);
  if (!ipLimit.allowed) {
    res.status(429).json({
      error: `Çok fazla kupon doğrulama isteği gönderildi. Lütfen ${ipLimit.retryAfterSec ?? 60} saniye sonra tekrar deneyin.`,
    });
    return;
  }

  const authUser = await verifyFirebaseAuthUser(req);
  if (!authUser) {
    res.status(401).json({ error: 'Kupon doğrulamak için oturum gereklidir.' });
    return;
  }

  const parsed = CouponValidateSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Geçersiz kupon doğrulama isteği.',
    });
    return;
  }

  const resolved = await resolveAuthoritativePaymentItem({
    authUser,
    purpose: 'membership',
    packageId: parsed.data.packageId,
    couponCode: parsed.data.couponCode,
    pricingTier: parsed.data.pricingTier,
    referralCode: parsed.data.referralCode,
    installmentCount: parsed.data.installmentCount,
    isFirstMembership: parsed.data.isFirstMembership,
  });

  if (!resolved.ok) {
    res.status(resolved.status).json({ valid: false, error: resolved.error });
    return;
  }

  res.status(200).json({
    valid: true,
    pricing: resolved.item.pricingBreakdown,
    amountTry: resolved.item.amountTry,
    originalAmountTry: resolved.item.originalAmountTry,
    discountAmountTry: resolved.item.discountAmountTry,
    couponCode: resolved.item.couponCode,
    pricingTier: resolved.item.pricingTier,
    referralCodeUsed: resolved.item.referralCodeUsed,
    installmentCount: resolved.item.installmentCount,
    monthlyInstallmentTry: resolved.item.monthlyInstallmentTry,
  });
}
