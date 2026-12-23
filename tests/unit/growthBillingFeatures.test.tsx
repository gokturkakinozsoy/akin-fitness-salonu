import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  buildEArchiveInvoiceMetadata,
  calculateMembershipPricing,
  clampInstallmentCount,
  normalizePromoCode,
  validatePromoCouponRule,
} from '../../shared/pricing/membershipPricing';
import { generatePaymentReceiptPdfBytes } from '../../src/utils/paymentReceiptPdf';
import ReferralProgramCard from '../../src/components/membership/ReferralProgramCard';
import PaymentRecoveryBanner from '../../src/components/membership/PaymentRecoveryBanner';
import AdminCouponsAndCampaignsCard from '../../src/components/admin/memberships/AdminCouponsAndCampaignsCard';
import type {
  MembershipPaymentDoc,
  PromoCouponDoc,
  ReferralCodeDoc,
  UserMembershipDoc,
} from '../../src/types/fitness';

describe('Pricing Engine: Coupons, Gift Vouchers, Student/Corporate Tiers, Referrals & Installments', () => {
  it('applies student (-20%) and corporate (-15%) pricing tiers accurately', () => {
    const student = calculateMembershipPricing({
      basePriceTry: 1500,
      packageId: 'monthly',
      pricingTier: 'ogrenci',
    });
    expect(student.tierDiscountTry).toBe(300);
    expect(student.netAmountTry).toBe(1200);

    const corp = calculateMembershipPricing({
      basePriceTry: 4000,
      packageId: 'quarterly',
      pricingTier: 'kurumsal',
    });
    expect(corp.tierDiscountTry).toBe(600);
    expect(corp.netAmountTry).toBe(3400);
  });

  it('enforces first-month campaign guard and computes fixed gift voucher + installments', () => {
    const firstMonthCoupon: PromoCouponDoc = {
      id: 'ILKAY25',
      code: 'ILKAY25',
      title: 'İlk Ay %25',
      description: 'Yeni üyelere özel',
      kind: 'ilk_ay',
      discountPct: 25,
      usedCount: 0,
      isActive: true,
      createdBy: 'Admin',
    };

    const rejected = validatePromoCouponRule(firstMonthCoupon, {
      basePriceTry: 1500,
      packageId: 'monthly',
      isFirstMembership: false,
    });
    expect(rejected.valid).toBe(false);

    const accepted = calculateMembershipPricing({
      basePriceTry: 1500,
      packageId: 'monthly',
      coupon: firstMonthCoupon,
      isFirstMembership: true,
    });
    expect(accepted.couponDiscountTry).toBe(375);
    expect(accepted.netAmountTry).toBe(1125);

    const giftVoucher: PromoCouponDoc = {
      id: 'HEDIYE1500',
      code: 'HEDIYE1500',
      title: 'Tam Hediye Çeki',
      description: '1500 TL hediye çeki',
      kind: 'hediye_ceki',
      discountTry: 1500,
      usedCount: 0,
      isActive: true,
      createdBy: 'Admin',
    };
    const zeroPay = calculateMembershipPricing({
      basePriceTry: 1500,
      packageId: 'monthly',
      coupon: giftVoucher,
      installmentCount: 6,
    });
    expect(zeroPay.netAmountTry).toBe(0);
    expect(zeroPay.installmentCount).toBe(1);
  });

  it('calculates referral discount and 6-installment monthly amount with clamping', () => {
    const res = calculateMembershipPricing({
      basePriceTry: 4000,
      packageId: 'quarterly',
      referralDiscountPct: 15,
      referralCode: 'AKIN-12345',
      installmentCount: 6,
    });
    expect(res.referralDiscountTry).toBe(600);
    expect(res.netAmountTry).toBe(3400);
    expect(res.installmentCount).toBe(6);
    expect(res.monthlyInstallmentTry).toBeCloseTo(566.67, 2);
    expect(clampInstallmentCount(7, 3000)).toBe(1);
    expect(normalizePromoCode('  ilk-ay 25 ')).toBe('ILK-AY25');
  });
});

describe('e-Arşiv Fatura Metadata & PDF Generator', () => {
  it('generates deterministic e-Arşiv Invoice No, ETTN UUID, and valid %PDF-1.4 binary', async () => {
    const meta = buildEArchiveInvoiceMetadata('tx_998877', '2026-06-15');
    expect(meta.eArchiveInvoiceNo).toMatch(/^AFA2026[0-9]{9}$/);
    expect(meta.eArchiveEttn).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    );

    const payment: MembershipPaymentDoc = {
      id: 'pay_e_archive_1',
      userId: 'u1',
      memberName: 'Zeynep Kaya',
      packageId: 'quarterly',
      packageName: '3 Aylık Gelişim Paketi',
      durationMonths: 3,
      amountTry: 3120,
      originalAmountTry: 3900,
      discountAmountTry: 780,
      couponCode: 'OGRENCI20',
      pricingTier: 'ogrenci',
      installmentCount: 6,
      monthlyInstallmentTry: 520,
      paymentMethod: 'Kredi / Banka Kartı',
      paymentProvider: 'iyzico',
      transactionType: 'Yeni Üyelik',
      periodStart: '2026-06-15',
      periodEnd: '2026-09-15',
      status: 'ödendi',
      paidDate: '2026-06-15',
      eArchiveInvoiceNo: meta.eArchiveInvoiceNo,
      eArchiveEttn: meta.eArchiveEttn,
    };

    const { bytes, filename, receipt } = await generatePaymentReceiptPdfBytes(
      payment,
      'tr',
      'e-archive',
      {
        billingTaxId: '12345678901',
        billingTitle: 'Zeynep Kaya',
        billingTaxOffice: 'Kadıköy',
      }
    );
    const text = new TextDecoder('latin1').decode(bytes);
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text).toContain('e-ARSIV FATURA');
    expect(text).toContain(meta.eArchiveInvoiceNo);
    expect(text).toContain('12345678901');
    expect(text).toContain('OGRENCI20');
    expect(text).toContain('6 Taksit');
    expect(receipt.documentKind).toBe('e-archive');
    expect(receipt.eArchiveEttn).toBe(meta.eArchiveEttn);
    expect(filename).toBe(
      `akin-fitness-e-arsiv-fatura-${meta.eArchiveInvoiceNo}.pdf`
    );
  });
});

describe('UI Components: ReferralProgramCard, PaymentRecoveryBanner, AdminCouponsAndCampaignsCard', () => {
  it('renders ReferralProgramCard with invite code, registration link, and stats', () => {
    const myCode: ReferralCodeDoc = {
      id: 'AKIN-77777',
      code: 'AKIN-77777',
      ownerId: 'u_owner',
      ownerName: 'Akın Özsoy',
      rewardDays: 30,
      friendDiscountPct: 15,
      totalInvites: 4,
      completedRewards: 2,
      isActive: true,
    };

    render(
      <ReferralProgramCard
        myCode={myCode}
        invitedFriends={[]}
        incomingReferral={null}
        loading={false}
        onGenerateCode={vi.fn(async () => undefined)}
      />
    );

    expect(screen.getByTestId('member-referral-code')).toHaveTextContent(
      'AKIN-77777'
    );
    expect(screen.getByTestId('member-referral-link')).toHaveTextContent(
      '/kayit?ref=AKIN-77777'
    );
    expect(screen.getByText('+60')).toBeInTheDocument();
  });

  it('renders PaymentRecoveryBanner for failed recurring payment and triggers retry callback', () => {
    const onRetryOnline = vi.fn();
    const onRecoverManual = vi.fn();
    const membership: UserMembershipDoc = {
      id: 'current',
      userId: 'u1',
      memberName: 'Deniz Arslan',
      packageId: 'monthly',
      packageName: 'Aylık Standart Üyelik',
      durationMonths: 1,
      priceTry: 1500,
      startDate: '2026-05-01',
      endDate: '2026-06-01',
      status: 'aktif',
      autoRenew: true,
      subscriptionProvider: 'stripe',
      billingStatus: 'odeme_basarisiz',
      renewalGraceUntil: '2026-06-08',
    };
    const failedPayment: MembershipPaymentDoc = {
      id: 'fail_1',
      userId: 'u1',
      memberName: 'Deniz Arslan',
      packageId: 'monthly',
      packageName: 'Aylık Standart Üyelik',
      durationMonths: 1,
      amountTry: 1500,
      paymentMethod: 'Kredi / Banka Kartı',
      transactionType: 'Üyelik Yenileme',
      periodStart: '2026-06-01',
      periodEnd: '2026-07-01',
      status: 'başarısız',
      failureReason: 'Kart limiti yetersiz.',
    };

    render(
      <PaymentRecoveryBanner
        membership={membership}
        failedPayment={failedPayment}
        activeProviders={['stripe']}
        busy={false}
        onRetryOnline={onRetryOnline}
        onRecoverManual={onRecoverManual}
      />
    );

    expect(screen.getByTestId('payment-recovery-banner')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Stripe ile Yeniden Dene/i }));
    expect(onRetryOnline).toHaveBeenCalledWith(failedPayment, 'stripe');
  });

  it('renders AdminCouponsAndCampaignsCard and submits a new coupon', async () => {
    const onSaveCoupon = vi.fn(async () => undefined);
    render(
      <AdminCouponsAndCampaignsCard
        coupons={[]}
        busyKey={null}
        onSaveCoupon={onSaveCoupon}
        onToggleCoupon={vi.fn(async () => undefined)}
        onDeleteCoupon={vi.fn(async () => undefined)}
        onSeedDefaultCoupons={vi.fn(async () => undefined)}
      />
    );

    fireEvent.change(screen.getByPlaceholderText('ILKAY25'), {
      target: { value: 'YAZ2026' },
    });
    fireEvent.change(screen.getByPlaceholderText('Örn: İlk Ay %25 Hoş Geldin'), {
      target: { value: 'Yaz Kampanyası %25' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Kaydet/i }));

    expect(onSaveCoupon).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'YAZ2026',
        title: 'Yaz Kampanyası %25',
        isActive: true,
      })
    );
  });
});
