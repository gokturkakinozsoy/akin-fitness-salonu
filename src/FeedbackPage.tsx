import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  EyeOff,
  LogIn,
  MessageSquareHeart,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  Star,
} from 'lucide-react';
import type {
  FeedbackTicketDoc,
  FeedbackTicketPriority,
  FeedbackTicketStatus,
  FeedbackTicketType,
  NpsSurveyDoc,
} from './types/fitness';
import {
  fetchUserFeedbackTickets,
  fetchUserNpsSurveys,
  submitFeedbackTicket,
} from './services/churnAndFeedbackService';
import { useAuth } from './contexts/AuthContext';
import { notifyToast } from './utils/toast';
import PostWorkoutNpsSurveyCard from './components/feedback/PostWorkoutNpsSurveyCard';

const TICKET_TYPES: {
  value: FeedbackTicketType;
  label: string;
  desc: string;
}[] = [
  {
    value: 'oneri',
    label: 'Öneri',
    desc: 'Yeni ekipman, ders saati veya hizmet fikri',
  },
  {
    value: 'sikayet',
    label: 'Şikâyet',
    desc: 'Yaşanan olumsuzluk veya memnuniyetsizlik',
  },
  {
    value: 'ekipman_ariza',
    label: 'Ekipman Arızası',
    desc: 'Kablo, makine, koşu bandı veya ağırlık bakımı',
  },
  {
    value: 'hijyen',
    label: 'Temizlik & Hijyen',
    desc: 'Soyunma odası, duş veya antrenman alanı hijyeni',
  },
  {
    value: 'tesekkur',
    label: 'Teşekkür',
    desc: 'Eğitmen veya salon ekibine memnuniyet notu',
  },
];

const TICKET_TYPE_LABELS: Record<FeedbackTicketType, string> = {
  oneri: 'Öneri',
  sikayet: 'Şikâyet',
  ekipman_ariza: 'Ekipman Arızası',
  hijyen: 'Temizlik & Hijyen',
  tesekkur: 'Teşekkür',
};

const PRIORITIES: { value: FeedbackTicketPriority; label: string }[] = [
  { value: 'dusuk', label: 'Düşük' },
  { value: 'orta', label: 'Normal' },
  { value: 'yuksek', label: 'Acil / Yüksek' },
];

const STATUS_LABELS: Record<FeedbackTicketStatus, { label: string; cls: string }> = {
  yeni: {
    label: 'Alındı',
    cls: 'text-sky-300',
  },
  inceleniyor: {
    label: 'İnceleniyor',
    cls: 'text-amber-300',
  },
  yanitlandi: {
    label: 'Yanıtlandı',
    cls: 'text-[#00ff66]',
  },
  cozuldu: {
    label: 'Çözüldü',
    cls: 'text-[#00ff66]',
  },
};

function formatDate(ts?: { seconds?: number }): string {
  if (!ts?.seconds) return 'Az önce';
  return new Date(ts.seconds * 1000).toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function FeedbackPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const [activeTab, setActiveTab] = useState<'box' | 'nps'>('box');
  const [ticketType, setTicketType] = useState<FeedbackTicketType>('oneri');
  const [priority, setPriority] = useState<FeedbackTicketPriority>('orta');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const [tickets, setTickets] = useState<FeedbackTicketDoc[]>([]);
  const [npsHistory, setNpsHistory] = useState<NpsSurveyDoc[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const loadMemberData = async (uid: string) => {
    setLoadingHistory(true);
    try {
      const [loadedTickets, loadedNps] = await Promise.all([
        fetchUserFeedbackTickets(uid),
        fetchUserNpsSurveys(uid),
      ]);
      setTickets(loadedTickets);
      setNpsHistory(loadedNps);
    } catch {
      // Firestore hata işleyicisi zaten loglar
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (!currentUser) {
      setTickets([]);
      setNpsHistory([]);
      return;
    }
    void loadMemberData(currentUser.uid);
  }, [currentUser]);

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      navigate('/giris');
      return;
    }
    setFormError('');
    setFormSuccess('');

    if (subject.trim().length < 3) {
      setFormError('Konu başlığı en az 3 karakter olmalıdır.');
      return;
    }
    if (message.trim().length < 10) {
      setFormError('Açıklama en az 10 karakter olmalıdır.');
      return;
    }

    setSubmitting(true);
    try {
      await submitFeedbackTicket({
        userId: currentUser.uid,
        memberName:
          currentUser.displayName ||
          currentUser.email?.split('@')[0] ||
          'Üye',
        isAnonymous,
        type: ticketType,
        subject: subject.trim(),
        message: message.trim(),
        priority,
      });
      setSubject('');
      setMessage('');
      setPriority('orta');
      setIsAnonymous(false);
      setFormSuccess(
        'Bildiriminiz salon yönetimine iletildi. Yanıtlandığında burada ve bildirimlerinizde görebilirsiniz.'
      );
      notifyToast.success('Geri bildiriminiz başarıyla gönderildi.');
      await loadMemberData(currentUser.uid);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Geri bildirim gönderilirken bir hata oluştu.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-16 lg:py-20 flex-1">
      <div className="max-w-[1040px] mx-auto px-6 space-y-10">
        {/* Header */}
        <div className="border-b border-white/[0.08] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#00ff66] uppercase tracking-wider mb-1.5">
              Üye Deneyimi & Kalite Takibi
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#e2e8f0] tracking-wide">
              Geri Bildirim, NPS & Şikâyet-Öneri Kutusu
            </h1>
            <p className="text-sm text-[#94a3b8] mt-2 leading-relaxed">
              Ekipman arızası, hijyen bildirimi, grup dersi önerisi veya antrenman
              deneyim puanınızı doğrudan salon yönetimine iletin. Her kayıt 24 saat
              içinde incelenir.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-4 py-2.5 text-xs font-semibold bg-[#1a1d20] text-[#e2e8f0] border border-white/[0.1] rounded-lg hover:border-[#00ff66] transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
          >
            Ana Sayfaya Dön
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('box')}
            className={`px-4 py-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'box'
                ? 'bg-[#00ff66] text-[#121416] border-[#00ff66]'
                : 'bg-[#1a1d20] text-[#94a3b8] border-white/[0.08] hover:text-[#e2e8f0]'
            }`}
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>Şikâyet & Öneri Kutusu</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('nps')}
            className={`px-4 py-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'nps'
                ? 'bg-[#00ff66] text-[#121416] border-[#00ff66]'
                : 'bg-[#1a1d20] text-[#94a3b8] border-white/[0.08] hover:text-[#e2e8f0]'
            }`}
          >
            <MessageSquareHeart className="w-4 h-4" />
            <span>Hızlı Antrenman & NPS Puanlaması</span>
          </button>
        </div>

        {!currentUser ? (
          <div className="bg-[#1a1d20] border border-white/[0.08] rounded-xl p-8 text-center space-y-4">
            <ShieldCheck className="w-10 h-10 text-[#00ff66] mx-auto" />
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="font-display text-2xl font-bold text-[#e2e8f0]">
                Üye Hesabınızla Giriş Yapın
              </h2>
              <p className="text-xs sm:text-sm text-[#94a3b8]">
                Şikâyet-öneri kaydı oluşturmak, anonim geri bildirim göndermek veya
                antrenman sonrası NPS anketine katılmak için giriş yapın.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/giris')}
              className="px-5 py-2.5 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-bold hover:bg-[#10b981] transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Giriş Yap / Üye Ol</span>
            </button>
          </div>
        ) : activeTab === 'box' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Complaint / Suggestion Form */}
            <form
              onSubmit={handleSubmitTicket}
              className="lg:col-span-7 bg-[#1a1d20] border border-white/[0.08] rounded-xl p-6 space-y-5"
            >
              <div className="border-b border-white/[0.07] pb-3.5">
                <h2 className="font-display text-xl font-bold text-[#e2e8f0]">
                  Yeni Şikâyet veya Öneri İlet
                </h2>
                <p className="text-xs text-[#94a3b8] mt-0.5">
                  Dilerseniz adınızı yöneticilerden gizleyerek anonim gönderim
                  yapabilirsiniz.
                </p>
              </div>

              {/* Kategori Seçimi */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#e2e8f0]">
                  Konu Kategorisi
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {TICKET_TYPES.map((item) => {
                    const active = ticketType === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setTicketType(item.value)}
                        className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#00ff66]/12 border-[#00ff66]/50 text-[#e2e8f0]'
                            : 'bg-[#121416] border-white/[0.08] text-[#94a3b8] hover:border-white/20'
                        }`}
                      >
                        <span
                          className={`block text-xs font-bold ${
                            active ? 'text-[#00ff66]' : 'text-[#e2e8f0]'
                          }`}
                        >
                          {item.label}
                        </span>
                        <span className="block text-[11px] text-[#94a3b8] mt-0.5">
                          {item.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Öncelik ve Başlık */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-8">
                  <label
                    htmlFor="feedback-subject"
                    className="block text-xs font-semibold text-[#e2e8f0] mb-1.5"
                  >
                    Konu Başlığı
                  </label>
                  <input
                    id="feedback-subject"
                    type="text"
                    required
                    minLength={3}
                    maxLength={120}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Örn: 2. kat kablo istasyonu karabina kilidi"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] placeholder-[#94a3b8]/50 focus:outline-none focus:border-[#00ff66]"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label
                    htmlFor="feedback-priority"
                    className="block text-xs font-semibold text-[#e2e8f0] mb-1.5"
                  >
                    Öncelik
                  </label>
                  <select
                    id="feedback-priority"
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as FeedbackTicketPriority)
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] focus:outline-none focus:border-[#00ff66] cursor-pointer"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Mesaj */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="feedback-message"
                    className="block text-xs font-semibold text-[#e2e8f0]"
                  >
                    Detaylı Açıklama
                  </label>
                  <span className="text-[11px] text-[#94a3b8] tabular-nums">
                    {message.length} / 1000
                  </span>
                </div>
                <textarea
                  id="feedback-message"
                  rows={5}
                  required
                  minLength={10}
                  maxLength={1000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Salon deneyiminizi geliştirmemiz için detayı, saat aralığını veya ilgili bölümü paylaşabilirsiniz..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] placeholder-[#94a3b8]/50 focus:outline-none focus:border-[#00ff66] resize-y"
                />
              </div>

              {/* Anonim seçeneği */}
              <label className="flex items-start gap-3 p-3.5 rounded-lg bg-[#121416] border border-white/[0.08] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="mt-0.5 accent-[#00ff66] cursor-pointer"
                />
                <div className="text-xs">
                  <span className="font-semibold text-[#e2e8f0] inline-flex items-center gap-1.5">
                    <EyeOff className="w-3.5 h-3.5 text-[#00ff66]" />
                    Anonim olarak gönder
                  </span>
                  <span className="block text-[#94a3b8] mt-0.5">
                    Yönetim panelinde adınız yerine &ldquo;Anonim Üye&rdquo; görünür;
                    yanıtı yine kendi kayıt listenizden takip edebilirsiniz.
                  </span>
                </div>
              </label>

              {formError && (
                <p role="alert" className="text-xs font-medium text-red-400">
                  {formError}
                </p>
              )}

              {formSuccess && (
                <div
                  role="status"
                  className="p-3.5 rounded-lg bg-[#00ff66]/10 border border-[#00ff66]/35 text-xs text-[#00ff66] flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{formSuccess}</span>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-bold hover:bg-[#10b981] transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Gönderiliyor...' : 'Yönetime İlet'}</span>
                </button>
              </div>
            </form>

            {/* User Ticket History */}
            <div className="lg:col-span-5 bg-[#1a1d20] border border-white/[0.08] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/[0.07] pb-3.5">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#e2e8f0]">
                    Gönderdiğiniz Kayıtlar
                  </h2>
                  <p className="text-xs text-[#94a3b8]">
                    Yönetim yanıtları ve durum güncellemeleri
                  </p>
                </div>
                <span className="text-xs text-[#94a3b8] tabular-nums">
                  {tickets.length} kayıt
                </span>
              </div>

              {loadingHistory ? (
                <p className="text-xs text-[#94a3b8] py-8 text-center">
                  Kayıtlarınız yükleniyor...
                </p>
              ) : tickets.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <Clock className="w-7 h-7 text-[#64748b] mx-auto" />
                  <p className="text-xs text-[#94a3b8]">
                    Henüz gönderilmiş şikâyet veya öneriniz yok.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                  {tickets.map((item) => {
                    const statusInfo = STATUS_LABELS[item.status] || {
                      label: item.status,
                      cls: 'text-[#94a3b8]',
                    };
                    return (
                      <article
                        key={item.id}
                        className="p-4 rounded-lg bg-[#121416] border border-white/[0.08] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#94a3b8]">
                          <span>
                            {TICKET_TYPE_LABELS[item.type] || item.type} ·{' '}
                            {formatDate(item.createdAt)}
                            {item.isAnonymous ? ' · Anonim' : ''}
                          </span>
                          <span className={`font-semibold ${statusInfo.cls}`}>
                            {statusInfo.label}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-[#e2e8f0]">
                          {item.subject}
                        </h3>
                        <p className="text-xs text-[#cbd5e1] leading-relaxed">
                          {item.message}
                        </p>

                        {item.adminReply && (
                          <div className="mt-2 pt-2.5 border-t border-white/[0.07] space-y-1">
                            <p className="text-[11px] font-semibold text-[#00ff66]">
                              Salon Yönetimi Yanıtı
                              {item.repliedBy ? ` · ${item.repliedBy}` : ''}
                            </p>
                            <p className="text-xs text-[#e2e8f0] leading-relaxed">
                              {item.adminReply}
                            </p>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7">
              <PostWorkoutNpsSurveyCard
                onSubmitted={() => {
                  if (currentUser) void loadMemberData(currentUser.uid);
                }}
                onOpenFeedbackBox={() => setActiveTab('box')}
              />
            </div>

            <div className="lg:col-span-5 bg-[#1a1d20] border border-white/[0.08] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/[0.07] pb-3.5">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#e2e8f0]">
                    Son Puanlamalarınız
                  </h2>
                  <p className="text-xs text-[#94a3b8]">
                    Antrenman sonrası NPS kayıtlarınız
                  </p>
                </div>
                <span className="text-xs text-[#94a3b8] tabular-nums">
                  {npsHistory.length} anket
                </span>
              </div>

              {loadingHistory ? (
                <p className="text-xs text-[#94a3b8] py-8 text-center">
                  Yükleniyor...
                </p>
              ) : npsHistory.length === 0 ? (
                <p className="text-xs text-[#94a3b8] py-8 text-center">
                  Henüz NPS puanlaması göndermediniz. Soldaki 15 saniyelik anketle
                  ilk değerlendirmenizi paylaşabilirsiniz.
                </p>
              ) : (
                <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                  {npsHistory.map((survey) => (
                    <div
                      key={survey.id}
                      className="p-3.5 rounded-lg bg-[#121416] border border-white/[0.08] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#e2e8f0] tabular-nums">
                          NPS {survey.npsScore}/10
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#00ff66] font-semibold tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-[#00ff66]" />
                          {survey.workoutRating}/5
                        </span>
                      </div>
                      <p className="text-[11px] text-[#94a3b8]">
                        {survey.workoutTitle || 'Genel Salon Değerlendirmesi'} ·{' '}
                        {formatDate(survey.createdAt)}
                      </p>
                      {survey.tags && survey.tags.length > 0 && (
                        <p className="text-[11px] text-[#cbd5e1]">
                          {survey.tags.join(' · ')}
                        </p>
                      )}
                      {survey.comment && (
                        <p className="text-xs text-[#94a3b8] italic">
                          &ldquo;{survey.comment}&rdquo;
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
