import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Inbox,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Star,
  TrendingDown,
  UserCheck,
} from 'lucide-react';
import type {
  ChurnAlertDoc,
  ChurnAlertStatus,
  ChurnRiskLevel,
  FeedbackTicketDoc,
  FeedbackTicketPriority,
  FeedbackTicketStatus,
  FeedbackTicketType,
  GymCheckInDoc,
  MembershipPaymentDoc,
  NpsSurveyDoc,
  PromoCouponDoc,
  UserMembershipDoc,
} from '../../types/fitness';
import {
  CHURN_AUTO_FLAG_DAYS,
  computeMemberChurnPredictions,
  computeNpsAnalytics,
  type MemberChurnPrediction,
} from '../../utils/churnPrediction';
import {
  autoFlagInactiveMembers14d,
  dispatchChurnRetentionCampaign,
  fetchAllChurnAlerts,
  fetchAllFeedbackTickets,
  fetchAllNpsSurveys,
  replyToFeedbackTicket,
  updateChurnAlertStatus,
} from '../../services/churnAndFeedbackService';
import { exportRowsToCsv } from '../../utils/csvExport';
import { formatAdminTimestamp } from '../../hooks/useAdminPanelData';
import { notifyToast } from '../../utils/toast';

interface ChurnAndFeedbackAdminTabProps {
  user: User;
  adminName: string;
  memberships: UserMembershipDoc[];
  checkIns: GymCheckInDoc[];
  payments: MembershipPaymentDoc[];
  coupons: PromoCouponDoc[];
  todayDateStr: string;
}

type SubTabType = 'churn' | 'nps' | 'tickets';

const RISK_META: Record<
  ChurnRiskLevel,
  { label: string; textClass: string; bgClass: string; barClass: string }
> = {
  kritik: {
    label: 'Kritik Risk',
    textClass: 'text-red-400',
    bgClass: 'bg-red-500/12 border-red-500/35',
    barClass: 'bg-red-500',
  },
  yuksek: {
    label: 'Yüksek Risk',
    textClass: 'text-amber-300',
    bgClass: 'bg-amber-500/12 border-amber-500/35',
    barClass: 'bg-amber-400',
  },
  orta: {
    label: 'Orta Risk',
    textClass: 'text-sky-300',
    bgClass: 'bg-sky-500/12 border-sky-500/35',
    barClass: 'bg-sky-400',
  },
  dusuk: {
    label: 'Düşük Risk',
    textClass: 'text-[#00ff66]',
    bgClass: 'bg-[#00ff66]/10 border-[#00ff66]/35',
    barClass: 'bg-[#00ff66]',
  },
};

const ALERT_STATUS_LABELS: Record<ChurnAlertStatus, string> = {
  otomatik_isaretlendi: 'Otomatik İşaretlendi (14g)',
  kampanya_gonderildi: 'Kampanya Gönderildi',
  takipte: 'Takipte',
  geri_kazanildi: 'Geri Kazanıldı',
};

const TICKET_TYPE_LABELS: Record<FeedbackTicketType, string> = {
  sikayet: 'Şikâyet',
  oneri: 'Öneri',
  tesekkur: 'Teşekkür',
  ekipman_ariza: 'Ekipman Arızası',
  hijyen: 'Temizlik & Hijyen',
};

const TICKET_STATUS_LABELS: Record<FeedbackTicketStatus, string> = {
  yeni: 'Yeni',
  inceleniyor: 'İnceleniyor',
  yanitlandi: 'Yanıtlandı',
  cozuldu: 'Çözüldü',
};

const TICKET_PRIORITY_LABELS: Record<FeedbackTicketPriority, string> = {
  dusuk: 'Düşük',
  orta: 'Orta',
  yuksek: 'Yüksek',
};

export default function ChurnAndFeedbackAdminTab({
  user,
  adminName,
  memberships,
  checkIns,
  payments,
  coupons,
  todayDateStr,
}: ChurnAndFeedbackAdminTabProps) {
  const [subTab, setSubTab] = useState<SubTabType>('churn');
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const [savedAlerts, setSavedAlerts] = useState<ChurnAlertDoc[]>([]);
  const [npsSurveys, setNpsSurveys] = useState<NpsSurveyDoc[]>([]);
  const [tickets, setTickets] = useState<FeedbackTicketDoc[]>([]);

  // Churn filters & UI state
  const [riskFilter, setRiskFilter] = useState<'all' | '14d' | ChurnRiskLevel>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null);
  const [campaignDrafts, setCampaignDrafts] = useState<
    Record<string, { message: string; couponCode: string }>
  >({});

  // Ticket filters & reply drafts
  const [ticketStatusFilter, setTicketStatusFilter] = useState<
    'all' | FeedbackTicketStatus
  >('all');
  const [ticketTypeFilter, setTicketTypeFilter] = useState<
    'all' | FeedbackTicketType
  >('all');
  const [replyDrafts, setReplyDrafts] = useState<
    Record<
      string,
      {
        reply: string;
        status: FeedbackTicketStatus;
        priority: FeedbackTicketPriority;
        notifyMember: boolean;
      }
    >
  >({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [alertsRes, surveysRes, ticketsRes] = await Promise.all([
        fetchAllChurnAlerts(),
        fetchAllNpsSurveys(),
        fetchAllFeedbackTickets(),
      ]);
      setSavedAlerts(alertsRes);
      setNpsSurveys(surveysRes);
      setTickets(ticketsRes);
    } catch (err) {
      console.error('Churn/NPS load error:', err);
      setErrorMsg(
        'Churn ve geri bildirim verileri yüklenirken bir hata oluştu.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const { predictions, summary } = useMemo(
    () =>
      computeMemberChurnPredictions({
        memberships,
        checkIns,
        payments,
        npsSurveys,
        coupons,
        savedAlerts,
        todayDateStr,
      }),
    [memberships, checkIns, payments, npsSurveys, coupons, savedAlerts, todayDateStr]
  );

  const npsStats = useMemo(() => computeNpsAnalytics(npsSurveys), [npsSurveys]);

  const unflagged14dCount = useMemo(
    () =>
      predictions.filter(
        (p) => p.autoFlagged14d && !p.savedAlert
      ).length,
    [predictions]
  );

  const filteredPredictions = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    return predictions.filter((p) => {
      if (riskFilter === '14d' && !p.autoFlagged14d) return false;
      if (
        riskFilter !== 'all' &&
        riskFilter !== '14d' &&
        p.riskLevel !== riskFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${p.memberName} ${p.packageName} ${p.campaign.title}`.toLocaleLowerCase(
          'tr-TR'
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [predictions, riskFilter, searchQuery]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((tk) => {
      if (ticketStatusFilter !== 'all' && tk.status !== ticketStatusFilter) {
        return false;
      }
      if (ticketTypeFilter !== 'all' && tk.type !== ticketTypeFilter) {
        return false;
      }
      return true;
    });
  }, [tickets, ticketStatusFilter, ticketTypeFilter]);

  const openTicketsCount = useMemo(
    () =>
      tickets.filter((tk) => tk.status === 'yeni' || tk.status === 'inceleniyor')
        .length,
    [tickets]
  );

  const handleRunAutoFlag14d = async () => {
    setBusyKey('auto_flag_14d');
    try {
      const count = await autoFlagInactiveMembers14d({
        predictions,
        existingAlerts: savedAlerts,
        adminName,
      });
      await loadData();
      if (count > 0) {
        notifyToast.success(
          `${count} üye 14+ gün devamsızlık nedeniyle otomatik işaretlendi.`
        );
      } else {
        notifyToast.success(
          '14+ gün devamsız tüm üyeler zaten güncel olarak işaretlenmiş.'
        );
      }
    } catch {
      notifyToast.error('Otomatik işaretleme sırasında hata oluştu.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDispatchCampaign = async (prediction: MemberChurnPrediction) => {
    setBusyKey(`campaign_${prediction.memberId}`);
    const draft = campaignDrafts[prediction.memberId];
    try {
      await dispatchChurnRetentionCampaign({
        prediction,
        adminUid: user.uid,
        adminName,
        customMessage: draft?.message || prediction.campaign.messageTemplate,
        couponCode:
          draft?.couponCode ?? prediction.campaign.suggestedCouponCode ?? '',
      });
      await loadData();
      notifyToast.success(
        `${prediction.memberName} için geri kazanım kampanyası gönderildi.`
      );
    } catch {
      notifyToast.error('Kampanya gönderilirken bir hata oluştu.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleUpdateAlertStatus = async (
    prediction: MemberChurnPrediction,
    nextStatus: ChurnAlertStatus
  ) => {
    setBusyKey(`status_${prediction.memberId}`);
    try {
      await updateChurnAlertStatus({
        prediction,
        status: nextStatus,
        note:
          nextStatus === 'geri_kazanildi'
            ? 'Üye yeniden kazanıldı olarak işaretlendi.'
            : 'Yönetici tarafından takibe alındı.',
        adminName,
      });
      await loadData();
      notifyToast.success(
        `${prediction.memberName} durumu "${ALERT_STATUS_LABELS[nextStatus]}" olarak güncellendi.`
      );
    } catch {
      notifyToast.error('Durum güncellenemedi.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleExportChurnCsv = () => {
    exportRowsToCsv(
      `akin-fitness-churn-tahmini-${todayDateStr}.csv`,
      [
        'Üye Adı',
        'Paket',
        'Pasif Gün',
        '14+ Gün Otomatik İşaret',
        'Yenileme Olasılığı (%)',
        'Risk Seviyesi',
        'Son 30 Gün Giriş',
        'Önerilen Kampanya',
        'Kayıt Durumu',
      ],
      filteredPredictions.map((p) => [
        p.memberName,
        p.packageName,
        p.daysInactive,
        p.autoFlagged14d ? 'Evet' : 'Hayır',
        `${p.renewalProbability}%`,
        RISK_META[p.riskLevel].label,
        p.visitsLast30Days,
        p.campaign.title,
        p.savedAlert ? ALERT_STATUS_LABELS[p.savedAlert.status] : 'Bekliyor',
      ])
    );
  };

  const handleSaveTicketReply = async (ticket: FeedbackTicketDoc) => {
    const draft = replyDrafts[ticket.id] || {
      reply: ticket.adminReply || '',
      status: ticket.status === 'yeni' ? 'yanitlandi' : ticket.status,
      priority: ticket.priority,
      notifyMember: true,
    };
    setBusyKey(`ticket_${ticket.id}`);
    try {
      await replyToFeedbackTicket({
        ticket,
        status: draft.status,
        priority: draft.priority,
        adminReply: draft.reply,
        adminUid: user.uid,
        adminName,
        notifyMember: draft.notifyMember,
      });
      await loadData();
      notifyToast.success('Geri bildirim kaydı güncellendi.');
    } catch {
      notifyToast.error('Geri bildirim güncellenirken hata oluştu.');
    } finally {
      setBusyKey(null);
    }
  };

  const activeCoupons = useMemo(
    () => coupons.filter((c) => c.isActive),
    [coupons]
  );

  return (
    <div className="space-y-6">
      {/* Top Sub-Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#1a1d20] border border-white/[0.08]">
          <button
            type="button"
            onClick={() => setSubTab('churn')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              subTab === 'churn'
                ? 'bg-[#00ff66] text-[#121416]'
                : 'text-[#94a3b8] hover:text-[#e2e8f0]'
            }`}
          >
            <TrendingDown className="w-3.5 h-3.5" />
            <span>Churn Tahmini & Kampanya</span>
            <span className="tabular-nums opacity-80">
              ({summary.autoFlagged14dCount})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('nps')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              subTab === 'nps'
                ? 'bg-[#00ff66] text-[#121416]'
                : 'text-[#94a3b8] hover:text-[#e2e8f0]'
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            <span>NPS & Antrenman Puanları</span>
            <span className="tabular-nums opacity-80">
              ({npsStats.totalResponses})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('tickets')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              subTab === 'tickets'
                ? 'bg-[#00ff66] text-[#121416]'
                : 'text-[#94a3b8] hover:text-[#e2e8f0]'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" />
            <span>Şikâyet & Öneri Kutusu</span>
            <span className="tabular-nums opacity-80">({openTicketsCount})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#1a1d20] border border-white/[0.1] text-[#e2e8f0] hover:border-[#00ff66]/50 transition-colors inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Verileri Yenile</span>
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-500/10 border border-red-500/35 text-xs text-red-300 flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {subTab === 'churn' && (
        <div className="space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-[#1a1d20] border border-white/[0.08]">
              <p className="text-xs text-[#94a3b8]">14+ Gün Gelmeyen (Otomatik)</p>
              <p className="font-display text-3xl font-bold text-red-400 tabular-nums mt-1">
                {summary.autoFlagged14dCount}
              </p>
              <p className="text-[11px] text-[#94a3b8] mt-1">
                {unflagged14dCount > 0
                  ? `${unflagged14dCount} yeni işaretleme bekliyor`
                  : 'Tümü veritabanında işaretli'}
              </p>
            </div>

            <div className="p-5 rounded-xl bg-[#1a1d20] border border-white/[0.08]">
              <p className="text-xs text-[#94a3b8]">Ort. Yenileme Olasılığı</p>
              <p className="font-display text-3xl font-bold text-[#00ff66] tabular-nums mt-1">
                %{summary.avgRenewalProbability}
              </p>
              <p className="text-[11px] text-[#94a3b8] mt-1">
                {summary.totalEvaluated} aktif/yakın üye analiz edildi
              </p>
            </div>

            <div className="p-5 rounded-xl bg-[#1a1d20] border border-white/[0.08]">
              <p className="text-xs text-[#94a3b8]">Risk Altındaki Aylık Gelir</p>
              <p className="font-display text-3xl font-bold text-amber-300 tabular-nums mt-1">
                ₺{summary.atRiskMonthlyRevenueTry.toLocaleString('tr-TR')}
              </p>
              <p className="text-[11px] text-[#94a3b8] mt-1">
                {summary.criticalCount} kritik · {summary.highRiskCount} yüksek risk
              </p>
            </div>

            <div className="p-5 rounded-xl bg-[#1a1d20] border border-white/[0.08]">
              <p className="text-xs text-[#94a3b8]">Geri Kazanım Aksiyonu</p>
              <p className="font-display text-3xl font-bold text-[#e2e8f0] tabular-nums mt-1">
                {summary.campaignsSentCount}
              </p>
              <p className="text-[11px] text-[#94a3b8] mt-1">
                Kampanya gönderildi · {summary.recoveredCount} geri kazanıldı
              </p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="p-5 rounded-xl bg-[#1a1d20] border border-white/[0.08] space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/[0.07] pb-4">
              <div>
                <h3 className="font-display text-xl font-bold text-[#e2e8f0]">
                  Otomatik 14 Gün Churn İşaretleme & Yenileme Skoru
                </h3>
                <p className="text-xs text-[#94a3b8] mt-0.5">
                  Son QR girişi {CHURN_AUTO_FLAG_DAYS} günü aşan üyeler otomatik
                  olarak kritik risk sınıfına alınır; devam sıklığı, ödeme geçmişi
                  ve NPS puanına göre yenileme olasılığı ile kampanya önerisi üretilir.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleRunAutoFlag14d()}
                  disabled={busyKey === 'auto_flag_14d' || summary.autoFlagged14dCount === 0}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#00ff66] text-[#121416] hover:bg-[#10b981] transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>
                    {busyKey === 'auto_flag_14d'
                      ? 'İşaretleniyor...'
                      : `14+ Gün Üyeleri İşaretle (${summary.autoFlagged14dCount})`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleExportChurnCsv}
                  disabled={filteredPredictions.length === 0}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#121416] text-[#e2e8f0] border border-white/[0.1] hover:border-[#00ff66]/40 transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV İndir</span>
                </button>
              </div>
            </div>

            {/* Filter & Search Row */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: `Tümü (${predictions.length})` },
                    {
                      id: '14d',
                      label: `14+ Gün Otomatik (${summary.autoFlagged14dCount})`,
                    },
                    { id: 'kritik', label: `Kritik (${summary.criticalCount})` },
                    { id: 'yuksek', label: `Yüksek (${summary.highRiskCount})` },
                    { id: 'orta', label: `Orta (${summary.mediumRiskCount})` },
                    { id: 'dusuk', label: `Düşük (${summary.lowRiskCount})` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRiskFilter(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      riskFilter === item.id
                        ? 'bg-[#00ff66]/15 text-[#00ff66] border border-[#00ff66]/40'
                        : 'bg-[#121416] text-[#94a3b8] border border-white/[0.08] hover:text-[#e2e8f0]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-64">
                <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Üye, paket veya kampanya ara..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0] placeholder-[#94a3b8]/60 focus:outline-none focus:border-[#00ff66]"
                />
              </div>
            </div>

            {/* Predictions List */}
            {filteredPredictions.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#94a3b8]">
                Seçilen filtreye uygun aktif üyelik kaydı bulunamadı.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredPredictions.map((p) => {
                  const meta = RISK_META[p.riskLevel];
                  const isExpanded = expandedMemberId === p.memberId;
                  const draft = campaignDrafts[p.memberId] || {
                    message: p.campaign.messageTemplate,
                    couponCode: p.campaign.suggestedCouponCode || '',
                  };
                  const isBusyCampaign = busyKey === `campaign_${p.memberId}`;
                  const isBusyStatus = busyKey === `status_${p.memberId}`;

                  return (
                    <div
                      key={p.memberId}
                      className="rounded-xl bg-[#121416] border border-white/[0.08] overflow-hidden"
                    >
                      <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                            <span className="text-sm font-bold text-[#e2e8f0]">
                              {p.memberName}
                            </span>
                            <span className={`text-xs font-semibold ${meta.textClass}`}>
                              {meta.label}
                            </span>
                            {p.autoFlagged14d && (
                              <span className="text-[11px] font-semibold text-red-300">
                                · 14+ Gün Otomatik İşaretli
                              </span>
                            )}
                            {p.savedAlert && (
                              <span className="text-[11px] text-[#00ff66]">
                                · {ALERT_STATUS_LABELS[p.savedAlert.status]}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#94a3b8] tabular-nums">
                            <span>{p.packageName}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {p.lastCheckInDate
                                ? `Son giriş: ${p.daysInactive} gün önce (${p.lastCheckInDate})`
                                : `Giriş yok (${p.daysInactive} gündür aktif)`}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>Son 30g: {p.visitsLast30Days} ziyaret</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {p.daysUntilExpiry >= 0
                                ? `Bitişe ${p.daysUntilExpiry} gün`
                                : `${Math.abs(p.daysUntilExpiry)} gün geçti`}
                            </span>
                            {p.latestNpsScore !== null && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>NPS: {p.latestNpsScore}/10</span>
                              </>
                            )}
                          </div>

                          <p className="text-xs text-[#cbd5e1] flex items-center gap-1.5 pt-0.5">
                            <Sparkles className="w-3.5 h-3.5 text-[#00ff66] shrink-0" />
                            <span className="font-medium">Önerilen Kampanya:</span>
                            <span className="text-[#94a3b8] truncate">
                              {p.campaign.title}
                            </span>
                          </p>
                        </div>

                        {/* Renewal Probability Gauge & Actions */}
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 shrink-0">
                          <div className="w-36 space-y-1">
                            <div className="flex items-center justify-between text-xs tabular-nums">
                              <span className="text-[#94a3b8]">Yenileme</span>
                              <span className={`font-bold ${meta.textClass}`}>
                                %{p.renewalProbability}
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-white/[0.07] overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${meta.barClass}`}
                                style={{ width: `${p.renewalProbability}%` }}
                              />
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedMemberId(isExpanded ? null : p.memberId)
                            }
                            className="px-3 py-2 rounded-lg text-xs font-semibold bg-[#1a1d20] border border-white/[0.1] text-[#e2e8f0] hover:border-[#00ff66]/50 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <span>Kampanya & Detay</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="px-4 pb-4 pt-3 border-t border-white/[0.07] bg-[#16191c] grid grid-cols-1 lg:grid-cols-12 gap-5">
                          {/* Score Factors */}
                          <div className="lg:col-span-5 space-y-2.5">
                            <p className="text-xs font-semibold text-[#e2e8f0]">
                              Yenileme Olasılığı Skor Dağılımı (Baz: 74 puan)
                            </p>
                            <div className="space-y-1.5">
                              {p.factors.map((f, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-start justify-between gap-3 text-xs py-1.5 border-b border-white/[0.05] last:border-0"
                                >
                                  <div>
                                    <p className="text-[#e2e8f0] font-medium">
                                      {f.label}
                                    </p>
                                    <p className="text-[11px] text-[#94a3b8]">
                                      {f.detail}
                                    </p>
                                  </div>
                                  <span
                                    className={`font-mono font-semibold tabular-nums shrink-0 ${
                                      f.impact >= 0
                                        ? 'text-[#00ff66]'
                                        : 'text-red-400'
                                    }`}
                                  >
                                    {f.impact >= 0 ? `+${f.impact}` : f.impact}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Campaign Dispatch Box */}
                          <div className="lg:col-span-7 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-xs font-semibold text-[#e2e8f0]">
                                  {p.campaign.title}
                                </p>
                                <p className="text-[11px] text-[#94a3b8]">
                                  Kanal: {p.campaign.channel} · Teşvik:{' '}
                                  {p.campaign.incentive}
                                </p>
                              </div>
                            </div>

                            {activeCoupons.length > 0 && (
                              <div className="flex items-center gap-2">
                                <label
                                  htmlFor={`coupon_${p.memberId}`}
                                  className="text-xs text-[#94a3b8] whitespace-nowrap"
                                >
                                  Eşleştirilecek Kupon:
                                </label>
                                <select
                                  id={`coupon_${p.memberId}`}
                                  value={draft.couponCode}
                                  onChange={(e) =>
                                    setCampaignDrafts((prev) => ({
                                      ...prev,
                                      [p.memberId]: {
                                        ...draft,
                                        couponCode: e.target.value,
                                      },
                                    }))
                                  }
                                  className="flex-1 px-3 py-1.5 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
                                >
                                  <option value="">Kupon ekleme</option>
                                  {activeCoupons.map((c) => (
                                    <option key={c.code} value={c.code}>
                                      {c.code} — {c.title}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}

                            <textarea
                              rows={3}
                              maxLength={500}
                              value={draft.message}
                              onChange={(e) =>
                                setCampaignDrafts((prev) => ({
                                  ...prev,
                                  [p.memberId]: {
                                    ...draft,
                                    message: e.target.value,
                                  },
                                }))
                              }
                              className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
                            />

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={isBusyCampaign}
                                onClick={() => void handleDispatchCampaign(p)}
                                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#00ff66] text-[#121416] hover:bg-[#10b981] transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>
                                  {isBusyCampaign
                                    ? 'Gönderiliyor...'
                                    : 'Kampanya Bildirimi Gönder'}
                                </span>
                              </button>

                              <button
                                type="button"
                                disabled={isBusyStatus}
                                onClick={() =>
                                  void handleUpdateAlertStatus(p, 'takipte')
                                }
                                className="px-3 py-2 rounded-lg text-xs font-semibold bg-[#121416] text-sky-300 border border-sky-500/35 hover:bg-sky-500/10 transition-colors cursor-pointer disabled:opacity-60"
                              >
                                Takibe Al
                              </button>

                              <button
                                type="button"
                                disabled={isBusyStatus}
                                onClick={() =>
                                  void handleUpdateAlertStatus(
                                    p,
                                    'geri_kazanildi'
                                  )
                                }
                                className="px-3 py-2 rounded-lg text-xs font-semibold bg-[#121416] text-[#00ff66] border border-[#00ff66]/35 hover:bg-[#00ff66]/10 transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                              >
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>Geri Kazanıldı</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'nps' && (
        <div className="space-y-6">
          {/* NPS Summary Row */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-[#1a1d20] border border-white/[0.08]">
              <p className="text-xs text-[#94a3b8]">Net Promoter Score (NPS)</p>
              <p
                className={`font-display text-4xl font-bold tabular-nums mt-1 ${
                  npsStats.npsScore >= 50
                    ? 'text-[#00ff66]'
                    : npsStats.npsScore >= 0
                      ? 'text-amber-300'
                      : 'text-red-400'
                }`}
              >
                {npsStats.npsScore > 0 ? `+${npsStats.npsScore}` : npsStats.npsScore}
              </p>
              <p className="text-[11px] text-[#94a3b8] mt-1">
                Ölçek: -100 ile +100 arası
              </p>
            </div>

            <div className="p-5 rounded-xl bg-[#1a1d20] border border-white/[0.08]">
              <p className="text-xs text-[#94a3b8]">Antrenman Memnuniyeti</p>
              <p className="font-display text-4xl font-bold text-[#e2e8f0] tabular-nums mt-1">
                {npsStats.avgWorkoutRating.toFixed(1)}{' '}
                <span className="text-lg text-[#94a3b8]">/ 5</span>
              </p>
              <p className="text-[11px] text-[#94a3b8] mt-1">
                {npsStats.totalResponses} antrenman sonrası anket
              </p>
            </div>

            <div className="p-5 rounded-xl bg-[#1a1d20] border border-white/[0.08] md:col-span-2 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-[#00ff66] font-semibold tabular-nums">
                  Destekçi (9-10): %{npsStats.promotersPct} ({npsStats.promotersCount})
                </span>
                <span className="text-amber-300 font-semibold tabular-nums">
                  Pasif (7-8): %{npsStats.passivesPct} ({npsStats.passivesCount})
                </span>
                <span className="text-red-400 font-semibold tabular-nums">
                  Eleştirmen (0-6): %{npsStats.detractorsPct} ({npsStats.detractorsCount})
                </span>
              </div>
              <div className="h-3 rounded-full bg-[#121416] overflow-hidden flex">
                {npsStats.promotersPct > 0 && (
                  <div
                    className="bg-[#00ff66] h-full"
                    style={{ width: `${npsStats.promotersPct}%` }}
                  />
                )}
                {npsStats.passivesPct > 0 && (
                  <div
                    className="bg-amber-400 h-full"
                    style={{ width: `${npsStats.passivesPct}%` }}
                  />
                )}
                {npsStats.detractorsPct > 0 && (
                  <div
                    className="bg-red-500 h-full"
                    style={{ width: `${npsStats.detractorsPct}%` }}
                  />
                )}
              </div>
              <p className="text-[11px] text-[#94a3b8] mt-2">
                0–6 arası puan veren üyeler Churn Tahmini motorunda otomatik olarak
                öncelikli geri kazanım önerisine yönlendirilir.
              </p>
            </div>
          </div>

          {/* Tag Breakdown */}
          {npsStats.tagCounts.length > 0 && (
            <div className="p-5 rounded-xl bg-[#1a1d20] border border-white/[0.08] space-y-3">
              <h3 className="font-display text-lg font-bold text-[#e2e8f0]">
                En Sık Değerlendirilen Salon Başlıkları
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {npsStats.tagCounts.map((item) => (
                  <div
                    key={item.tag}
                    className="p-3.5 rounded-lg bg-[#121416] border border-white/[0.08] flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#e2e8f0]">
                        {item.tag}
                      </p>
                      <p className="text-[11px] text-[#94a3b8] tabular-nums">
                        {item.count} değerlendirme
                      </p>
                    </div>
                    <span
                      className={`text-sm font-bold tabular-nums ${
                        item.avgScore >= 8.5
                          ? 'text-[#00ff66]'
                          : item.avgScore >= 7
                            ? 'text-amber-300'
                            : 'text-red-400'
                      }`}
                    >
                      {item.avgScore}/10
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Survey Responses */}
          <div className="p-5 rounded-xl bg-[#1a1d20] border border-white/[0.08] space-y-4">
            <h3 className="font-display text-lg font-bold text-[#e2e8f0]">
              Son Antrenman Puanlamaları ({npsSurveys.length})
            </h3>
            {npsSurveys.length === 0 ? (
              <p className="text-xs text-[#94a3b8] py-6 text-center">
                Henüz antrenman sonrası puanlama anketi gönderilmedi.
              </p>
            ) : (
              <div className="space-y-3">
                {npsSurveys.map((s) => (
                  <div
                    key={s.id}
                    className="p-4 rounded-lg bg-[#121416] border border-white/[0.08] flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-[#e2e8f0]">
                          {s.memberName}
                        </span>
                        <span aria-hidden="true" className="text-[#94a3b8]">
                          ·
                        </span>
                        <span
                          className={`font-semibold tabular-nums ${
                            s.npsScore >= 9
                              ? 'text-[#00ff66]'
                              : s.npsScore >= 7
                                ? 'text-amber-300'
                                : 'text-red-400'
                          }`}
                        >
                          NPS {s.npsScore}/10
                        </span>
                        <span aria-hidden="true" className="text-[#94a3b8]">
                          ·
                        </span>
                        <span className="text-[#cbd5e1] tabular-nums">
                          Antrenman: {s.workoutRating}/5
                        </span>
                        {s.workoutTitle && (
                          <>
                            <span aria-hidden="true" className="text-[#94a3b8]">
                              ·
                            </span>
                            <span className="text-[#94a3b8]">
                              {s.workoutTitle}
                            </span>
                          </>
                        )}
                      </div>

                      {s.tags && s.tags.length > 0 && (
                        <p className="text-[11px] text-[#94a3b8]">
                          Etiketler: {s.tags.join(' · ')}
                        </p>
                      )}

                      {s.comment && (
                        <p className="text-xs text-[#cbd5e1] leading-relaxed pt-1">
                          “{s.comment}”
                        </p>
                      )}
                    </div>

                    <span className="text-[11px] text-[#94a3b8] tabular-nums shrink-0">
                      {formatAdminTimestamp(s.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'tickets' && (
        <div className="p-5 rounded-xl bg-[#1a1d20] border border-white/[0.08] space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
            <div>
              <h3 className="font-display text-xl font-bold text-[#e2e8f0]">
                Şikâyet ve Öneri Kutusu ({filteredTickets.length})
              </h3>
              <p className="text-xs text-[#94a3b8]">
                Üyelerden gelen şikâyet, öneri, ekipman arızası ve hijyen
                bildirimlerini yanıtlayın.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={ticketStatusFilter}
                onChange={(e) =>
                  setTicketStatusFilter(
                    e.target.value as 'all' | FeedbackTicketStatus
                  )
                }
                aria-label="Durum filtresi"
                className="px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
              >
                <option value="all">Tüm Durumlar</option>
                {(Object.keys(TICKET_STATUS_LABELS) as FeedbackTicketStatus[]).map(
                  (st) => (
                    <option key={st} value={st}>
                      {TICKET_STATUS_LABELS[st]}
                    </option>
                  )
                )}
              </select>

              <select
                value={ticketTypeFilter}
                onChange={(e) =>
                  setTicketTypeFilter(
                    e.target.value as 'all' | FeedbackTicketType
                  )
                }
                aria-label="Kategori filtresi"
                className="px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
              >
                <option value="all">Tüm Kategoriler</option>
                {(Object.keys(TICKET_TYPE_LABELS) as FeedbackTicketType[]).map(
                  (tp) => (
                    <option key={tp} value={tp}>
                      {TICKET_TYPE_LABELS[tp]}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          {filteredTickets.length === 0 ? (
            <p className="text-xs text-[#94a3b8] py-8 text-center">
              Seçili filtreye uygun şikâyet veya öneri kaydı bulunmuyor.
            </p>
          ) : (
            <div className="space-y-4">
              {filteredTickets.map((tk) => {
                const draft = replyDrafts[tk.id] || {
                  reply: tk.adminReply || '',
                  status: tk.status === 'yeni' ? 'yanitlandi' : tk.status,
                  priority: tk.priority,
                  notifyMember: true,
                };
                const isSaving = busyKey === `ticket_${tk.id}`;

                return (
                  <div
                    key={tk.id}
                    className="p-4 rounded-xl bg-[#121416] border border-white/[0.08] space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#e2e8f0]">
                          {tk.subject}
                        </p>
                        <p className="text-xs text-[#94a3b8] mt-0.5">
                          {tk.isAnonymous ? 'Anonim Üye' : tk.memberName} ·{' '}
                          {TICKET_TYPE_LABELS[tk.type]} · Öncelik:{' '}
                          {TICKET_PRIORITY_LABELS[tk.priority]} · Durum:{' '}
                          <span className="text-[#00ff66] font-medium">
                            {TICKET_STATUS_LABELS[tk.status]}
                          </span>
                        </p>
                      </div>
                      <span className="text-[11px] text-[#94a3b8] tabular-nums">
                        {formatAdminTimestamp(tk.createdAt)}
                      </span>
                    </div>

                    <p className="text-xs text-[#cbd5e1] leading-relaxed whitespace-pre-line">
                      {tk.message}
                    </p>

                    <div className="pt-3 border-t border-white/[0.07] space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <select
                          value={draft.status}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [tk.id]: {
                                ...draft,
                                status: e.target.value as FeedbackTicketStatus,
                              },
                            }))
                          }
                          className="px-3 py-2 rounded-lg bg-[#1a1d20] border border-white/[0.1] text-xs text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
                        >
                          {(
                            Object.keys(
                              TICKET_STATUS_LABELS
                            ) as FeedbackTicketStatus[]
                          ).map((st) => (
                            <option key={st} value={st}>
                              Durum: {TICKET_STATUS_LABELS[st]}
                            </option>
                          ))}
                        </select>

                        <select
                          value={draft.priority}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [tk.id]: {
                                ...draft,
                                priority: e.target
                                  .value as FeedbackTicketPriority,
                              },
                            }))
                          }
                          className="px-3 py-2 rounded-lg bg-[#1a1d20] border border-white/[0.1] text-xs text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
                        >
                          {(
                            Object.keys(
                              TICKET_PRIORITY_LABELS
                            ) as FeedbackTicketPriority[]
                          ).map((pr) => (
                            <option key={pr} value={pr}>
                              Öncelik: {TICKET_PRIORITY_LABELS[pr]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <textarea
                        rows={2}
                        maxLength={800}
                        placeholder="Üyeye yanıtınızı veya çözüm notunuzu yazın..."
                        value={draft.reply}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [tk.id]: {
                              ...draft,
                              reply: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#1a1d20] border border-white/[0.1] text-xs text-[#e2e8f0] placeholder-[#94a3b8]/60 focus:outline-none focus:border-[#00ff66]"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-2 text-xs text-[#94a3b8] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={draft.notifyMember}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [tk.id]: {
                                  ...draft,
                                  notifyMember: e.target.checked,
                                },
                              }))
                            }
                            className="rounded border-white/20 bg-[#1a1d20] text-[#00ff66]"
                          />
                          <span>Üyeye uygulama içi bildirim gönder</span>
                        </label>

                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleSaveTicketReply(tk)}
                          className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#00ff66] text-[#121416] hover:bg-[#10b981] transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          {tk.status === 'cozuldu' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <MessageSquare className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {isSaving ? 'Kaydediliyor...' : 'Yanıtı Kaydet'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
