import type {
  ChurnAlertDoc,
  ChurnRiskLevel,
  GymCheckInDoc,
  MembershipPaymentDoc,
  NpsFeedbackTag,
  NpsSegment,
  NpsSurveyDoc,
  PromoCouponDoc,
  UserMembershipDoc,
} from '../types/fitness';
import { daysBetweenDates } from './membershipHelpers';

export const CHURN_AUTO_FLAG_DAYS = 14;
export const CHURN_WARNING_DAYS = 7;

export interface ChurnFactorBreakdown {
  label: string;
  impact: number; // positive boosts renewal, negative reduces renewal
  detail: string;
}

export interface RecommendedCampaignPlan {
  id: string;
  title: string;
  channel: 'Uygulama İçi + Kupon' | 'Birebir Antrenör Araması' | 'Esnek Ödeme & Uzatma' | 'Sadakat Teşviki';
  incentive: string;
  suggestedCouponCode?: string;
  messageTemplate: string;
  priority: 'Acil' | 'Yüksek' | 'Orta' | 'Düşük';
}

export interface MemberChurnPrediction {
  memberId: string;
  memberName: string;
  packageName: string;
  packageId: UserMembershipDoc['packageId'];
  membershipEndDate: string;
  daysUntilExpiry: number;
  lastCheckInDate: string | null;
  daysInactive: number;
  visitsLast30Days: number;
  visitsPrev30Days: number;
  autoFlagged14d: boolean;
  renewalProbability: number; // 0-100
  churnProbability: number; // 0-100
  riskLevel: ChurnRiskLevel;
  autoRenew: boolean;
  failedPaymentCount: number;
  latestNpsScore: number | null;
  latestWorkoutRating: number | null;
  factors: ChurnFactorBreakdown[];
  campaign: RecommendedCampaignPlan;
  savedAlert?: ChurnAlertDoc;
}

export interface ChurnPortfolioSummary {
  totalEvaluated: number;
  autoFlagged14dCount: number;
  criticalCount: number;
  highRiskCount: number;
  mediumRiskCount: number;
  lowRiskCount: number;
  avgRenewalProbability: number;
  atRiskMonthlyRevenueTry: number;
  campaignsSentCount: number;
  recoveredCount: number;
}

export interface NpsAnalyticsSummary {
  totalResponses: number;
  npsScore: number; // -100 to +100
  promotersCount: number;
  passivesCount: number;
  detractorsCount: number;
  promotersPct: number;
  passivesPct: number;
  detractorsPct: number;
  avgWorkoutRating: number; // 0 to 5
  tagCounts: Array<{ tag: NpsFeedbackTag; count: number; avgScore: number }>;
}

export function classifyNpsSegment(score: number): NpsSegment {
  if (score >= 9) return 'promoter';
  if (score >= 7) return 'passive';
  return 'detractor';
}

export function computeNpsAnalytics(surveys: NpsSurveyDoc[]): NpsAnalyticsSummary {
  const total = surveys.length;
  if (total === 0) {
    return {
      totalResponses: 0,
      npsScore: 0,
      promotersCount: 0,
      passivesCount: 0,
      detractorsCount: 0,
      promotersPct: 0,
      passivesPct: 0,
      detractorsPct: 0,
      avgWorkoutRating: 0,
      tagCounts: [],
    };
  }

  let promotersCount = 0;
  let passivesCount = 0;
  let detractorsCount = 0;
  let ratingSum = 0;
  const tagMap = new Map<NpsFeedbackTag, { count: number; scoreSum: number }>();

  for (const s of surveys) {
    const seg = classifyNpsSegment(s.npsScore);
    if (seg === 'promoter') promotersCount += 1;
    else if (seg === 'passive') passivesCount += 1;
    else detractorsCount += 1;

    ratingSum += Number(s.workoutRating || 0);
    if (Array.isArray(s.tags)) {
      for (const tag of s.tags) {
        const entry = tagMap.get(tag) || { count: 0, scoreSum: 0 };
        entry.count += 1;
        entry.scoreSum += s.npsScore;
        tagMap.set(tag, entry);
      }
    }
  }

  const promotersPct = Math.round((promotersCount / total) * 100);
  const passivesPct = Math.round((passivesCount / total) * 100);
  const detractorsPct = Math.round((detractorsCount / total) * 100);
  const npsScore = Math.round(((promotersCount - detractorsCount) / total) * 100);
  const avgWorkoutRating = Number((ratingSum / total).toFixed(2));

  const tagCounts = Array.from(tagMap.entries())
    .map(([tag, info]) => ({
      tag,
      count: info.count,
      avgScore: Number((info.scoreSum / info.count).toFixed(1)),
    }))
    .sort((a, b) => b.count - a.count);

  return {
    totalResponses: total,
    npsScore,
    promotersCount,
    passivesCount,
    detractorsCount,
    promotersPct,
    passivesPct,
    detractorsPct,
    avgWorkoutRating,
    tagCounts,
  };
}

function buildRecommendedCampaign(params: {
  memberName: string;
  daysInactive: number;
  daysUntilExpiry: number;
  renewalProbability: number;
  failedPaymentCount: number;
  latestNpsScore: number | null;
  activeCoupons: PromoCouponDoc[];
}): RecommendedCampaignPlan {
  const activeCoupon = params.activeCoupons.find((c) => c.isActive);
  const couponCode = activeCoupon?.code;
  const firstName = params.memberName.trim().split(/\s+/)[0] || params.memberName;

  if (params.failedPaymentCount > 0) {
    return {
      id: 'payment_recovery',
      title: 'Ödeme Kurtarma + 7 Gün Ek Süre',
      channel: 'Esnek Ödeme & Uzatma',
      incentive: 'Komisyonsuz taksit veya 7 gün ücretsiz geçiş süresi',
      suggestedCouponCode: couponCode,
      priority: 'Acil',
      messageTemplate: `Merhaba ${firstName}, üyelik yenileme ödemende küçük bir aksaklık görünüyor. Antrenman ritminin bölünmemesi için 7 gün ek süre ve esnek ödeme desteği tanımlayabiliriz.`,
    };
  }

  if (params.latestNpsScore !== null && params.latestNpsScore <= 6) {
    return {
      id: 'detractor_recovery',
      title: 'Memnuniyet Kurtarma + Ücretsiz 1 PT Revizyonu',
      channel: 'Birebir Antrenör Araması',
      incentive: 'Ücretsiz 30 dk birebir antrenör görüşmesi & program yenileme',
      suggestedCouponCode: couponCode,
      priority: 'Acil',
      messageTemplate: `Merhaba ${firstName}, son geri bildirimin bizim için çok değerli. Deneyimini iyileştirmek için baş antrenörümüzle ücretsiz 30 dk birebir program yenileme seansı hediye etmek istiyoruz.`,
    };
  }

  if (params.daysInactive >= CHURN_AUTO_FLAG_DAYS) {
    const couponLine = couponCode
      ? ` Ayrıca yenilemede "${couponCode}" koduyla özel indirimden yararlanabilirsin.`
      : ' Ayrıca sonraki yenilemede %20 geri dönüş indirimi seni bekliyor.';
    return {
      id: 'winback_14d',
      title: '14+ Gün Geri Dönüş: Ücretsiz PT + %20 Yenileme İndirimi',
      channel: 'Uygulama İçi + Kupon',
      incentive: '1 ücretsiz PT ısınma seansı + %20 yenileme indirimi',
      suggestedCouponCode: couponCode,
      priority: 'Acil',
      messageTemplate: `Seni salonda özledik ${firstName}! ${params.daysInactive} gündür görüşemiyoruz. Ritmine kolayca dönmen için 1 ücretsiz PT yönlendirme seansı hazırladık.${couponLine}`,
    };
  }

  if (params.daysUntilExpiry <= 21 && params.renewalProbability < 65) {
    return {
      id: 'early_renewal_bonus',
      title: 'Erken Yenileme Teşviki (+15 Gün Hediye)',
      channel: 'Uygulama İçi + Kupon',
      incentive: 'Süre dolmadan yenilemeye +15 gün ücretsiz üyelik',
      suggestedCouponCode: couponCode,
      priority: 'Yüksek',
      messageTemplate: `Merhaba ${firstName}, üyeliğinin bitmesine ${Math.max(0, params.daysUntilExpiry)} gün kaldı. Bu hafta erken yenileme yaparsan +15 gün ücretsiz süre hediye ediyoruz.`,
    };
  }

  if (params.daysInactive >= CHURN_WARNING_DAYS) {
    return {
      id: 'momentum_nudge',
      title: '7+ Gün Motivasyon & Grup Dersi Daveti',
      channel: 'Uygulama İçi + Kupon',
      incentive: 'Ücretsiz misafir arkadaş bileti veya grup dersi önceliği',
      priority: 'Orta',
      messageTemplate: `Merhaba ${firstName}, son ziyaretinin üzerinden ${params.daysInactive} gün geçti. Bu hafta 1 arkadaşını ücretsiz misafir edebilir ya da grup derslerimize tek tıkla katılabilirsin.`,
    };
  }

  return {
    id: 'loyalty_ambassador',
    title: 'Sadık Üye Referans Ödülü',
    channel: 'Sadakat Teşviki',
    incentive: 'Arkadaşını getir +14 gün üyelik kazan',
    priority: 'Düşük',
    messageTemplate: `Harika gidiyorsun ${firstName}! İstikrarınla örnek oluyorsun. Davet kodunu bir arkadaşınla paylaşarak ikiniz de +14 gün üyelik kazanabilirsiniz.`,
  };
}

export function computeMemberChurnPredictions(params: {
  memberships: UserMembershipDoc[];
  checkIns: GymCheckInDoc[];
  payments: MembershipPaymentDoc[];
  npsSurveys: NpsSurveyDoc[];
  coupons: PromoCouponDoc[];
  savedAlerts: ChurnAlertDoc[];
  todayDateStr: string;
}): {
  predictions: MemberChurnPrediction[];
  summary: ChurnPortfolioSummary;
} {
  const {
    memberships,
    checkIns,
    payments,
    npsSurveys,
    coupons,
    savedAlerts,
    todayDateStr,
  } = params;

  // Group check-ins by user
  const checkInsByUser = new Map<string, GymCheckInDoc[]>();
  for (const c of checkIns) {
    const arr = checkInsByUser.get(c.userId) || [];
    arr.push(c);
    checkInsByUser.set(c.userId, arr);
  }

  // Group payments by user
  const paymentsByUser = new Map<string, MembershipPaymentDoc[]>();
  for (const p of payments) {
    const arr = paymentsByUser.get(p.userId) || [];
    arr.push(p);
    paymentsByUser.set(p.userId, arr);
  }

  // Latest NPS per user
  const latestNpsByUser = new Map<string, NpsSurveyDoc>();
  for (const s of npsSurveys) {
    const existing = latestNpsByUser.get(s.userId);
    if (!existing || (s.createdAt?.seconds ?? 0) > (existing.createdAt?.seconds ?? 0)) {
      latestNpsByUser.set(s.userId, s);
    }
  }

  // Saved churn alerts map
  const alertsByMember = new Map<string, ChurnAlertDoc>();
  for (const a of savedAlerts) {
    alertsByMember.set(a.memberId, a);
  }

  // Keep latest membership per user (focus on active or recently expired within 30 days)
  const latestMembershipByUser = new Map<string, UserMembershipDoc>();
  for (const m of memberships) {
    const existing = latestMembershipByUser.get(m.userId);
    if (!existing || m.endDate > existing.endDate) {
      latestMembershipByUser.set(m.userId, m);
    }
  }

  const predictions: MemberChurnPrediction[] = [];

  for (const m of latestMembershipByUser.values()) {
    if (m.status === 'dondurulmuş') continue;
    const daysUntilExpiry = daysBetweenDates(todayDateStr, m.endDate);
    if (m.status === 'süresi dolmuş' && daysUntilExpiry < -45) continue;

    const userCheckIns = checkInsByUser.get(m.userId) || [];
    let lastCheckInDate: string | null = null;
    let visitsLast30Days = 0;
    let visitsPrev30Days = 0;

    for (const c of userCheckIns) {
      if (!lastCheckInDate || c.checkInDate > lastCheckInDate) {
        lastCheckInDate = c.checkInDate;
      }
      const age = daysBetweenDates(c.checkInDate, todayDateStr);
      if (age >= 0 && age < 30) visitsLast30Days += 1;
      else if (age >= 30 && age < 60) visitsPrev30Days += 1;
    }

    const daysInactive = lastCheckInDate
      ? Math.max(0, daysBetweenDates(lastCheckInDate, todayDateStr))
      : Math.max(0, daysBetweenDates(m.startDate, todayDateStr));

    const autoFlagged14d = daysInactive >= CHURN_AUTO_FLAG_DAYS;
    const userPayments = paymentsByUser.get(m.userId) || [];
    const failedPaymentCount =
      (m.failedPaymentCount ?? 0) +
      userPayments.filter((p) => p.status === 'başarısız' || p.status === 'gecikmiş').length;
    const paidRenewalsCount = userPayments.filter(
      (p) => p.status === 'ödendi' && p.transactionType === 'Üyelik Yenileme'
    ).length;

    const latestNps = latestNpsByUser.get(m.userId);
    const latestNpsScore = latestNps ? latestNps.npsScore : null;
    const latestWorkoutRating = latestNps ? latestNps.workoutRating : null;

    // Deterministic, transparent Renewal Probability Score (base 74)
    let score = 74;
    const factors: ChurnFactorBreakdown[] = [];

    // 1. Recency (14+ days is the primary churn trigger)
    if (daysInactive >= 21) {
      score -= 36;
      factors.push({
        label: '21+ gün ziyaret yok',
        impact: -36,
        detail: `${daysInactive} gündür QR girişi yapılmadı`,
      });
    } else if (daysInactive >= CHURN_AUTO_FLAG_DAYS) {
      score -= 26;
      factors.push({
        label: '14+ gün otomatik churn eşiği',
        impact: -26,
        detail: `${daysInactive} gündür salon ziyareti yok`,
      });
    } else if (daysInactive >= CHURN_WARNING_DAYS) {
      score -= 12;
      factors.push({
        label: '7–13 gün devamsızlık',
        impact: -12,
        detail: `Son giriş ${daysInactive} gün önce`,
      });
    } else {
      score += 8;
      factors.push({
        label: 'Aktif salon ritmi',
        impact: 8,
        detail: `Son giriş ${daysInactive} gün önce`,
      });
    }

    // 2. Frequency last 30 days & trend
    if (visitsLast30Days >= 10) {
      score += 12;
      factors.push({
        label: 'Yüksek devam sıklığı',
        impact: 12,
        detail: `Son 30 günde ${visitsLast30Days} ziyaret`,
      });
    } else if (visitsLast30Days >= 4) {
      score += 4;
      factors.push({
        label: 'Düzenli ziyaret',
        impact: 4,
        detail: `Son 30 günde ${visitsLast30Days} ziyaret`,
      });
    } else if (visitsLast30Days <= 1) {
      score -= 14;
      factors.push({
        label: 'Çok düşük aylık katılım',
        impact: -14,
        detail: `Son 30 günde yalnızca ${visitsLast30Days} giriş`,
      });
    }

    if (visitsPrev30Days >= 4 && visitsLast30Days <= Math.floor(visitsPrev30Days * 0.4)) {
      score -= 8;
      factors.push({
        label: 'Katılımda ani düşüş',
        impact: -8,
        detail: `Önceki 30 gün ${visitsPrev30Days} → son 30 gün ${visitsLast30Days}`,
      });
    }

    // 3. Billing / Auto-renew / Expiry window
    if (m.autoRenew) {
      score += 8;
      factors.push({
        label: 'Otomatik yenileme açık',
        impact: 8,
        detail: 'Kart/abonelik otomatik tahsilatta',
      });
    }
    if (failedPaymentCount > 0 || m.billingStatus === 'odeme_basarisiz') {
      score -= 18;
      factors.push({
        label: 'Ödeme / tahsilat riski',
        impact: -18,
        detail: `${Math.max(1, failedPaymentCount)} başarısız veya gecikmiş ödeme`,
      });
    }
    if (daysUntilExpiry <= 14 && !m.autoRenew) {
      score -= 8;
      factors.push({
        label: 'Yenileme penceresi yakın',
        impact: -8,
        detail:
          daysUntilExpiry >= 0
            ? `Üyelik bitimine ${daysUntilExpiry} gün kaldı`
            : `Üyelik ${Math.abs(daysUntilExpiry)} gün önce doldu`,
      });
    }

    // 4. Loyalty / Package Commitment
    if (m.durationMonths >= 6 || paidRenewalsCount >= 1) {
      score += 7;
      factors.push({
        label: 'Uzun dönem sadakat',
        impact: 7,
        detail:
          paidRenewalsCount >= 1
            ? `${paidRenewalsCount} önceki yenileme + ${m.durationMonths} aylık paket`
            : `${m.durationMonths} aylık uzun dönem paket`,
      });
    }

    // 5. NPS Satisfaction Signal
    if (latestNpsScore !== null) {
      if (latestNpsScore >= 9) {
        score += 9;
        factors.push({
          label: 'NPS Destekçi (Promoter)',
          impact: 9,
          detail: `Son NPS skoru ${latestNpsScore}/10`,
        });
      } else if (latestNpsScore <= 6) {
        score -= 16;
        factors.push({
          label: 'NPS Eleştirmen (Detractor)',
          impact: -16,
          detail: `Son NPS skoru ${latestNpsScore}/10`,
        });
      }
    }

    const renewalProbability = Math.max(5, Math.min(98, Math.round(score)));
    const churnProbability = 100 - renewalProbability;

    let riskLevel: ChurnRiskLevel = 'dusuk';
    if (autoFlagged14d || renewalProbability < 40) {
      riskLevel = 'kritik';
    } else if (renewalProbability < 60 || daysInactive >= 10) {
      riskLevel = 'yuksek';
    } else if (renewalProbability < 78 || daysInactive >= CHURN_WARNING_DAYS) {
      riskLevel = 'orta';
    }

    const campaign = buildRecommendedCampaign({
      memberName: m.memberName,
      daysInactive,
      daysUntilExpiry,
      renewalProbability,
      failedPaymentCount,
      latestNpsScore,
      activeCoupons: coupons,
    });

    predictions.push({
      memberId: m.userId,
      memberName: m.memberName,
      packageName: m.packageName,
      packageId: m.packageId,
      membershipEndDate: m.endDate,
      daysUntilExpiry,
      lastCheckInDate,
      daysInactive,
      visitsLast30Days,
      visitsPrev30Days,
      autoFlagged14d,
      renewalProbability,
      churnProbability,
      riskLevel,
      autoRenew: Boolean(m.autoRenew),
      failedPaymentCount,
      latestNpsScore,
      latestWorkoutRating,
      factors,
      campaign,
      savedAlert: alertsByMember.get(m.userId),
    });
  }

  // Sort: 14+ day auto-flagged first, then lowest renewal probability
  predictions.sort((a, b) => {
    if (a.autoFlagged14d !== b.autoFlagged14d) {
      return a.autoFlagged14d ? -1 : 1;
    }
    if (a.renewalProbability !== b.renewalProbability) {
      return a.renewalProbability - b.renewalProbability;
    }
    return b.daysInactive - a.daysInactive;
  });

  const totalEvaluated = predictions.length;
  const autoFlagged14dCount = predictions.filter((p) => p.autoFlagged14d).length;
  const criticalCount = predictions.filter((p) => p.riskLevel === 'kritik').length;
  const highRiskCount = predictions.filter((p) => p.riskLevel === 'yuksek').length;
  const mediumRiskCount = predictions.filter((p) => p.riskLevel === 'orta').length;
  const lowRiskCount = predictions.filter((p) => p.riskLevel === 'dusuk').length;
  const avgRenewalProbability =
    totalEvaluated > 0
      ? Math.round(
          predictions.reduce((sum, p) => sum + p.renewalProbability, 0) /
            totalEvaluated
        )
      : 0;

  // Estimate monthly revenue at risk (critical + high risk)
  const atRiskMonthlyRevenueTry = predictions
    .filter((p) => p.riskLevel === 'kritik' || p.riskLevel === 'yuksek')
    .reduce((sum, p) => {
      const m = latestMembershipByUser.get(p.memberId);
      if (!m) return sum;
      const monthlyEq = Math.round(m.priceTry / Math.max(1, m.durationMonths));
      return sum + monthlyEq;
    }, 0);

  const campaignsSentCount = savedAlerts.filter(
    (a) => a.status === 'kampanya_gonderildi'
  ).length;
  const recoveredCount = savedAlerts.filter(
    (a) => a.status === 'geri_kazanildi'
  ).length;

  return {
    predictions,
    summary: {
      totalEvaluated,
      autoFlagged14dCount,
      criticalCount,
      highRiskCount,
      mediumRiskCount,
      lowRiskCount,
      avgRenewalProbability,
      atRiskMonthlyRevenueTry,
      campaignsSentCount,
      recoveredCount,
    },
  };
}
