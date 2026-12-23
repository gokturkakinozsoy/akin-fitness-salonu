import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Calendar,
  CalendarPlus,
  ExternalLink,
  MessageSquare,
  Send,
} from 'lucide-react';
import type {
  CoachingAppointmentSnapshot,
  CoachingMessageDoc,
  TrainingAppointmentDoc,
  UserRole,
} from '../../types/fitness';
import { useCoachingChat } from '../../hooks/useCoachingChat';
import {
  buildGoogleCalendarUrlForTraining,
  buildOutlookCalendarUrlForTraining,
  buildTrainingAppointmentIcs,
  downloadIcsFile,
  sanitizeIcsFilename,
} from '../../utils/icsCalendar';
import { notifyToast } from '../../utils/toast';

interface CoachingChatPanelProps {
  currentUser: User;
  memberId: string;
  memberName: string;
  trainerId: string;
  trainerName: string;
  viewerRole: UserRole;
  viewerName: string;
  appointments?: TrainingAppointmentDoc[];
  compact?: boolean;
}

const MEMBER_QUICK_REPLIES = [
  'Bugünkü antrenmanı tamamladım, formum iyiydi.',
  'Bir sonraki 1:1 seans saatini netleştirebilir miyiz?',
  'Programdaki bir hareketin tekniğini sormak istiyorum.',
];

const TRAINER_QUICK_REPLIES = [
  'Harika gidiyorsun! Ağırlıkları bu hafta %5 artırabiliriz.',
  'Randevu saatimizi takvimine eklemeyi unutma.',
  'Antrenman sonrası esneme ve su tüketimini ihmal etme.',
];

function formatMessageTime(ts?: { seconds?: number }): string {
  if (!ts?.seconds) return 'Şimdi';
  try {
    return new Date(ts.seconds * 1000).toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function buildTrainingDocFromSnapshot(
  msg: CoachingMessageDoc,
  snap: CoachingAppointmentSnapshot,
  memberName: string,
  trainerName: string
): TrainingAppointmentDoc {
  return {
    id: msg.relatedAppointmentId || msg.id,
    memberId: msg.memberId,
    memberName,
    trainerId: msg.trainerId,
    trainerName,
    appointmentDate: snap.appointmentDate,
    appointmentTime: snap.appointmentTime,
    timezone: 'Europe/Istanbul',
    durationMin: snap.durationMin,
    focusArea: snap.focusArea,
    status: snap.status,
    requestedBy: msg.senderRole === 'kullanici' ? 'uye' : 'antrenor',
  };
}

export default function CoachingChatPanel({
  currentUser,
  memberId,
  memberName,
  trainerId,
  trainerName,
  viewerRole,
  viewerName,
  appointments = [],
  compact = false,
}: CoachingChatPanelProps) {
  const [draft, setDraft] = useState('');
  const [showShareAppointment, setShowShareAppointment] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const {
    messages,
    loading,
    sending,
    chatError,
    sendMessage,
    shareAppointmentInChat,
  } = useCoachingChat({
    currentUser,
    memberId,
    memberName,
    trainerId,
    trainerName,
    viewerRole,
    viewerName,
    enabled: Boolean(memberId && trainerId),
  });

  const shareableAppointments = useMemo(
    () =>
      appointments
        .filter((a) => a.status !== 'iptal edildi')
        .slice(0, 6),
    [appointments]
  );

  const quickReplies =
    viewerRole === 'kullanici' ? MEMBER_QUICK_REPLIES : TRAINER_QUICK_REPLIES;

  useEffect(() => {
    if (typeof messagesEndRef.current?.scrollIntoView === 'function') {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    const ok = await sendMessage(text);
    if (ok) {
      setDraft('');
    }
  };

  const handleShareApt = async (apt: TrainingAppointmentDoc) => {
    const ok = await shareAppointmentInChat(apt);
    if (ok) {
      setShowShareAppointment(false);
      notifyToast.success('Randevu takvim kartı sohbete gönderildi.');
    }
  };

  const handleDownloadSnapshotIcs = (apt: TrainingAppointmentDoc) => {
    const ics = buildTrainingAppointmentIcs(apt);
    if (!ics) return;
    downloadIcsFile(
      sanitizeIcsFilename(`randevu-${apt.appointmentDate}-${apt.focusArea}`),
      ics
    );
    notifyToast.success('Takvim (.ics) dosyası indirildi.');
  };

  const counterpartLabel = viewerRole === 'kullanici' ? trainerName : memberName;

  return (
    <div
      data-testid="coaching-chat-panel"
      className="bg-[#1a1d20] border border-white/[0.08] rounded-xl overflow-hidden flex flex-col"
    >
      {/* Üst Başlık */}
      <div className="px-4 py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#00ff66] shrink-0" />
            <h3 className="text-sm font-bold text-[#e2e8f0] truncate">
              Canlı Sohbet · {counterpartLabel}
            </h3>
          </div>
          <p className="text-[11px] text-[#94a3b8] mt-0.5">
            Anlık mesajlaşma ve 1:1 randevu takvim senkronizasyonu
          </p>
        </div>

        {shareableAppointments.length > 0 && (
          <button
            type="button"
            onClick={() => setShowShareAppointment((prev) => !prev)}
            className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[#121416] border border-white/[0.1] text-xs font-semibold text-cyan-300 hover:border-cyan-400/50 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            <span>Randevu Paylaş</span>
          </button>
        )}
      </div>

      {/* Sohbete Randevu Kartı Gönderme Çekmecesi */}
      {showShareAppointment && shareableAppointments.length > 0 && (
        <div className="px-4 py-3 border-b border-white/[0.08] bg-[#121416]/80 space-y-2">
          <p className="text-[11px] font-semibold text-[#94a3b8]">
            Takvim bağlantısıyla sohbete göndermek istediğiniz seansı seçin:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {shareableAppointments.map((apt) => (
              <button
                key={apt.id}
                type="button"
                disabled={sending}
                onClick={() => void handleShareApt(apt)}
                className="text-left p-2.5 rounded-lg bg-[#1a1d20] border border-white/[0.08] hover:border-[#00ff66]/45 transition-colors cursor-pointer disabled:opacity-50"
              >
                <p className="text-xs font-semibold text-[#e2e8f0] truncate">
                  {apt.focusArea}
                </p>
                <p className="text-[11px] text-[#94a3b8] tabular-nums mt-0.5">
                  {apt.appointmentDate} · {apt.appointmentTime} · {apt.durationMin} dk ·{' '}
                  <span className="text-[#00ff66]">{apt.status}</span>
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Mesaj Akışı */}
      <div
        className={`p-4 space-y-3 overflow-y-auto bg-[#121416]/45 ${
          compact ? 'max-h-[320px] min-h-[220px]' : 'max-h-[420px] min-h-[260px]'
        }`}
      >
        {loading ? (
          <p className="text-xs text-[#94a3b8] text-center py-8">
            Sohbet geçmişi yükleniyor...
          </p>
        ) : messages.length === 0 ? (
          <div className="text-center py-8 space-y-1.5">
            <MessageSquare className="w-6 h-6 text-[#94a3b8]/60 mx-auto" />
            <p className="text-xs font-semibold text-[#e2e8f0]">
              Henüz mesaj bulunmuyor
            </p>
            <p className="text-[11px] text-[#94a3b8] max-w-sm mx-auto">
              Programınız, form soruları veya 1:1 randevu saatiniz için doğrudan buradan yazışabilirsiniz.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderId === currentUser.uid;
            const roleLabel =
              msg.senderRole === 'antrenor'
                ? 'Antrenör'
                : msg.senderRole === 'yonetici'
                ? 'Yönetici'
                : 'Üye';
            const aptDoc = msg.appointmentSnapshot
              ? buildTrainingDocFromSnapshot(
                  msg,
                  msg.appointmentSnapshot,
                  memberName,
                  trainerName
                )
              : null;
            const googleUrl = aptDoc
              ? buildGoogleCalendarUrlForTraining(aptDoc)
              : null;
            const outlookUrl = aptDoc
              ? buildOutlookCalendarUrlForTraining(aptDoc)
              : null;

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1.5 text-[10px] text-[#94a3b8] mb-1 px-1">
                  <span className="font-semibold text-[#cbd5e1]">
                    {isMine ? 'Siz' : msg.senderName}
                  </span>
                  <span>·</span>
                  <span>{roleLabel}</span>
                  <span>·</span>
                  <span className="tabular-nums">
                    {formatMessageTime(msg.createdAt)}
                  </span>
                </div>

                <div
                  className={`max-w-[88%] sm:max-w-[78%] rounded-xl px-3.5 py-2.5 border text-xs leading-relaxed ${
                    isMine
                      ? 'bg-[#00ff66]/12 border-[#00ff66]/30 text-[#e2e8f0]'
                      : 'bg-[#1a1d20] border-white/[0.08] text-[#e2e8f0]'
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{msg.text}</p>

                  {aptDoc && msg.appointmentSnapshot && (
                    <div className="mt-2.5 pt-2.5 border-t border-white/[0.1] space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-cyan-300 inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 shrink-0" />
                          <span>{msg.appointmentSnapshot.focusArea}</span>
                        </span>
                        <span className="text-[#94a3b8] tabular-nums">
                          {msg.appointmentSnapshot.appointmentDate} ·{' '}
                          {msg.appointmentSnapshot.appointmentTime}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => handleDownloadSnapshotIcs(aptDoc)}
                          className="px-2.5 py-1 rounded-md bg-[#121416] border border-white/[0.12] text-[11px] font-semibold text-[#e2e8f0] hover:border-[#00ff66]/45 hover:text-[#00ff66] transition-colors cursor-pointer"
                        >
                          Takvime Ekle (.ics)
                        </button>
                        {googleUrl && (
                          <a
                            href={googleUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-md bg-[#121416] border border-white/[0.12] text-[11px] font-semibold text-cyan-300 hover:border-cyan-400/50 transition-colors inline-flex items-center gap-1"
                          >
                            <span>Google Takvim</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {outlookUrl && (
                          <a
                            href={outlookUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-md bg-[#121416] border border-white/[0.12] text-[11px] font-semibold text-[#cbd5e1] hover:border-white/30 transition-colors inline-flex items-center gap-1"
                          >
                            <span>Outlook</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Hızlı Yanıt Önerileri */}
      <div className="px-4 py-2 border-t border-white/[0.06] bg-[#1a1d20] flex items-center gap-2 overflow-x-auto">
        {quickReplies.map((reply) => (
          <button
            key={reply}
            type="button"
            onClick={() => setDraft(reply)}
            className="px-2.5 py-1 rounded-md bg-[#121416] border border-white/[0.08] text-[11px] text-[#94a3b8] hover:text-[#e2e8f0] hover:border-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {reply}
          </button>
        ))}
      </div>

      {/* Hata Mesajı */}
      {chatError && (
        <div className="px-4 py-2 bg-red-500/10 border-t border-red-500/20 text-xs text-red-300">
          {chatError}
        </div>
      )}

      {/* Mesaj Gönderme Formu */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="p-3 border-t border-white/[0.08] bg-[#1a1d20] flex items-center gap-2"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={1000}
          placeholder={`${counterpartLabel} için mesaj yazın...`}
          aria-label="Sohbet mesajı"
          className="flex-1 min-w-0 bg-[#121416] border border-white/[0.1] rounded-lg px-3 py-2 text-xs text-[#e2e8f0] placeholder:text-[#64748b] focus:outline-none focus:border-[#00ff66]/50"
        />
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          className="min-h-[36px] px-3.5 py-2 rounded-lg bg-[#00ff66] hover:bg-[#10b981] text-[#121416] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{sending ? 'Gönderiliyor' : 'Gönder'}</span>
        </button>
      </form>
    </div>
  );
}
