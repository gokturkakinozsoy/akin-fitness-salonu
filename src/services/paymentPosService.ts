import { auth } from '../firebase';
import type {
  InstallmentCount,
  MembershipPackageId,
  OnlinePaymentProvider,
  PricingTier,
} from '../types/fitness';
import type { PricingBreakdown } from '../../shared/pricing/membershipPricing';

export interface PaymentGatewayCapabilities {
  stripeConfigured: boolean;
  iyzicoConfigured: boolean;
  iyzicoMode: 'sandbox' | 'live';
  activeProviders: OnlinePaymentProvider[];
}

export interface PosCheckoutInitResult {
  mode: 'redirect' | 'free_redemption';
  provider: OnlinePaymentProvider;
  sessionId?: string;
  token?: string;
  checkoutUrl?: string;
  providerTransactionId?: string;
  amountTry: number;
  originalAmountTry?: number;
  discountAmountTry?: number;
  couponCode?: string;
  pricingTier?: PricingTier;
  referralCodeUsed?: string;
  autoRenew?: boolean;
  installmentCount?: InstallmentCount;
}

export interface PosVerifiedResult {
  verified: boolean;
  provider: OnlinePaymentProvider;
  providerTransactionId: string;
  receiptNumber: string;
  paidAmountTry: number;
  originalAmountTry?: number;
  discountAmountTry?: number;
  currency: 'TRY';
  purpose: 'membership' | 'aidat';
  packageId: MembershipPackageId;
  pendingPaymentId?: string;
  couponCode?: string;
  pricingTier?: PricingTier;
  referralCodeUsed?: string;
  autoRenew?: boolean;
  providerSubscriptionId?: string;
  installmentCount?: InstallmentCount;
  monthlyInstallmentTry?: number;
  eArchiveInvoiceNo?: string;
  eArchiveEttn?: string;
  cardLast4?: string;
  cardBrand?: string;
}

export class PosGatewayNotConfiguredError extends Error {
  provider: OnlinePaymentProvider;
  constructor(provider: OnlinePaymentProvider, message: string) {
    super(message);
    this.name = 'PosGatewayNotConfiguredError';
    this.provider = provider;
  }
}

export async function fetchPaymentGatewayCapabilities(): Promise<PaymentGatewayCapabilities> {
  try {
    const res = await fetch('/api/payments/providers', {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) {
      return {
        stripeConfigured: false,
        iyzicoConfigured: false,
        iyzicoMode: 'sandbox',
        activeProviders: [],
      };
    }
    return (await res.json()) as PaymentGatewayCapabilities;
  } catch {
    return {
      stripeConfigured: false,
      iyzicoConfigured: false,
      iyzicoMode: 'sandbox',
      activeProviders: [],
    };
  }
}

async function getBearerToken(): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Ödeme işlemi için oturum açmalısınız.');
  }
  return user.getIdToken();
}

export async function validatePromoOnServer(params: {
  packageId: MembershipPackageId;
  couponCode?: string;
  pricingTier?: PricingTier;
  referralCode?: string;
  installmentCount?: InstallmentCount;
  isFirstMembership?: boolean;
}): Promise<{
  valid: boolean;
  pricing?: PricingBreakdown;
  error?: string;
}> {
  try {
    const token = await getBearerToken();
    const res = await fetch('/api/payments/validate-coupon', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(params),
    });
    const data = (await res.json().catch(() => ({}))) as {
      valid?: boolean;
      pricing?: PricingBreakdown;
      error?: string;
    };
    if (!res.ok || !data.valid) {
      return {
        valid: false,
        error: data.error || 'Kupon veya indirim kodu doğrulanamadı.',
      };
    }
    return { valid: true, pricing: data.pricing };
  } catch {
    return {
      valid: false,
      error: 'Kupon doğrulama servisine ulaşılamadı.',
    };
  }
}

export async function initiateOnlinePosCheckout(params: {
  provider: OnlinePaymentProvider;
  purpose: 'membership' | 'aidat';
  packageId: MembershipPackageId;
  pendingPaymentId?: string;
  couponCode?: string;
  pricingTier?: PricingTier;
  referralCode?: string;
  autoRenew?: boolean;
  installmentCount?: InstallmentCount;
  isFirstMembership?: boolean;
}): Promise<PosCheckoutInitResult> {
  const token = await getBearerToken();
  const res = await fetch('/api/payments/checkout', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  });

  const data = (await res.json().catch(() => ({}))) as Partial<PosCheckoutInitResult> & {
    error?: string;
    configured?: boolean;
  };

  if (res.status === 503 || data.configured === false) {
    throw new PosGatewayNotConfiguredError(
      params.provider,
      data.error ||
        'Sanal POS anahtarları sunucuda tanımlı değil. Lütfen Havale/EFT veya Salon Veznesi ile devam edin.'
    );
  }

  if (!res.ok) {
    throw new Error(data.error || 'Sanal POS ödeme oturumu başlatılamadı.');
  }

  if (data.mode === 'free_redemption') {
    return data as PosCheckoutInitResult;
  }

  if (!data.checkoutUrl) {
    throw new Error(data.error || 'Sanal POS ödeme oturumu başlatılamadı.');
  }

  return data as PosCheckoutInitResult;
}

export async function verifyOnlinePosPayment(params: {
  provider: OnlinePaymentProvider;
  sessionId?: string;
  token?: string;
}): Promise<PosVerifiedResult> {
  const idToken = await getBearerToken();
  const res = await fetch('/api/payments/verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(params),
  });

  const data = (await res.json().catch(() => ({}))) as Partial<PosVerifiedResult> & {
    error?: string;
  };

  if (!res.ok || !data.verified) {
    throw new Error(data.error || 'Sanal POS ödemesi doğrulanamadı.');
  }

  return data as PosVerifiedResult;
}
