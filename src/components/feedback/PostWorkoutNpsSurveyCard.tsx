import React, { useState } from 'react';
import { CheckCircle2, MessageSquarePlus, Send, Star, X } from 'lucide-react';
import type { NpsFeedbackTag, RoutineCategory } from '../../types/fitness';
import {
  ALLOWED_NPS_TAGS,
  submitNpsSurvey,
} from '../../services/churnAndFeedbackService';
import { useAuth } from '../../contexts/AuthContext';
import { notifyToast } from '../../utils/toast';

interface PostWorkoutNpsSurveyCardProps {
  workoutTitle?: string;
  workoutCategory?: RoutineCategory;
  compact?: boolean;
  onDismiss?: () => void;
  onSubmitted?: () => void;
  onOpenFeedbackBox?: () => void;
}

const NPS_SCALE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export default function PostWorkoutNpsSurveyCard({
  workoutTitle,
  workoutCategory,
  compact = false,
  onDismiss,
  onSubmitted,
  onOpenFeedbackBox,
}: PostWorkoutNpsSurveyCardProps) {
  const { currentUser } = useAuth();
  const [workoutRating, setWorkoutRating] = useState<number>(5);
  const [npsScore, setNpsScore] = useState<number | null>(9);
  const [selectedTags, setSelectedTags] = useState<NpsFeedbackTag[]>([]);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!currentUser) return null;

  const toggleTag = (tag: NpsFeedbackTag) => {
    setSelectedTags((prev) => {
      if (prev.includes(tag)) {
        return prev.filter((item) => item !== tag);
      }
      if (prev.length >= 4) return prev;
      return [...prev, tag];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (npsScore === null) {
      setErrorMsg('Lütfen 0 ile 10 arasında bir tavsiye puanı seçin.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      await submitNpsSurvey({
        userId: currentUser.uid,
        memberName:
          currentUser.displayName ||
          currentUser.email?.split('@')[0] ||
          'Üye',
        npsScore,
        workoutRating,
        workoutTitle,
        workoutCategory,
        tags: selectedTags,
        comment: comment.trim() || undefined,
      });
      setSubmitted(true);
      notifyToast.success('Geri bildiriminiz kaydedildi. Teşekkürler!');
      onSubmitted?.();
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? error.message
          : 'Değerlendirme kaydedilemedi. Lütfen tekrar deneyin.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="rounded-xl bg-[#00ff66]/10 border border-[#00ff66]/35 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#00ff66] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-[#e2e8f0]">
              Değerlendirmeniz için teşekkürler!
            </p>
            <p className="text-xs text-[#94a3b8] mt-0.5">
              Puanınız salon kalitemizi, ekipman bakımını ve antrenman deneyiminizi
              iyileştirmek için doğrudan yönetim paneline iletildi.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onOpenFeedbackBox && (
            <button
              type="button"
              onClick={onOpenFeedbackBox}
              className="px-3.5 py-2 rounded-lg bg-[#1a1d20] border border-white/[0.12] text-xs font-semibold text-[#e2e8f0] hover:border-[#00ff66] hover:text-[#00ff66] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>Şikâyet / Öneri Yaz</span>
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="p-2 rounded-lg text-[#94a3b8] hover:text-[#e2e8f0] hover:bg-white/[0.06] cursor-pointer"
              aria-label="Kapat"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-xl bg-[#1a1d20] border border-[#00ff66]/30 ${
        compact ? 'p-4 sm:p-5 space-y-4' : 'p-5 sm:p-6 space-y-5'
      }`}
    >
      <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] pb-3.5">
        <div>
          <p className="text-[11px] font-semibold text-[#00ff66] uppercase tracking-wider">
            Antrenman Sonrası 15 Saniyelik Anket
          </p>
          <h3 className="font-display text-lg sm:text-xl font-bold text-[#e2e8f0] mt-0.5">
            {workoutTitle
              ? `"${workoutTitle}" nasıl geçti?`
              : 'Bugünkü salon deneyiminizi puanlayın'}
          </h3>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="p-1.5 rounded-lg text-[#94a3b8] hover:text-[#e2e8f0] hover:bg-white/[0.06] transition-colors cursor-pointer"
            aria-label="Anketi kapat"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* 1. Antrenman Memnuniyeti (1-5 Yıldız) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#e2e8f0]">
            1. Antrenman ve salon ortamı puanınız
          </span>
          <span className="text-xs font-semibold text-[#00ff66] tabular-nums">
            {workoutRating} / 5
          </span>
        </div>
        <div className="flex items-center gap-2">
          {[1, 2, 3, 4, 5].map((star) => {
            const active = star <= workoutRating;
            return (
              <button
                key={star}
                type="button"
                onClick={() => setWorkoutRating(star)}
                aria-label={`${star} yıldız`}
                className={`w-10 h-10 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#00ff66]/15 border-[#00ff66]/50 text-[#00ff66]'
                    : 'bg-[#121416] border-white/[0.08] text-[#64748b] hover:border-white/25'
                }`}
              >
                <Star
                  className={`w-4 h-4 ${active ? 'fill-[#00ff66]' : ''}`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. NPS Skoru (0-10) */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#e2e8f0]">
            2. Akın Fitness Salonu&apos;nu bir arkadaşınıza tavsiye etme olasılığınız (NPS)
          </span>
          {npsScore !== null && (
            <span className="text-xs font-semibold tabular-nums text-[#cbd5e1]">
              Seçim: {npsScore} / 10
            </span>
          )}
        </div>
        <div className="grid grid-cols-11 gap-1 sm:gap-1.5">
          {NPS_SCALE.map((score) => {
            const selected = npsScore === score;
            const toneClass = selected
              ? score >= 9
                ? 'bg-[#00ff66] text-[#121416] border-[#00ff66]'
                : score >= 7
                ? 'bg-amber-400 text-[#121416] border-amber-400'
                : 'bg-red-500 text-white border-red-500'
              : 'bg-[#121416] text-[#cbd5e1] border-white/[0.08] hover:border-white/25';
            return (
              <button
                key={score}
                type="button"
                onClick={() => setNpsScore(score)}
                className={`py-2 rounded-lg border text-xs font-bold tabular-nums transition-colors cursor-pointer ${toneClass}`}
              >
                {score}
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between text-[11px] text-[#94a3b8]">
          <span>0 · Hiç olası değil</span>
          <span>10 · Kesinlikle öneririm</span>
        </div>
      </div>

      {/* 3. Hızlı Etiket Seçimi (Opsiyonel, maks 4) */}
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-[#e2e8f0]">
          3. Öne çıkan başlıklar (opsiyonel, en fazla 4 seçim)
        </span>
        <div className="flex flex-wrap gap-2">
          {ALLOWED_NPS_TAGS.map((tag) => {
            const active = selectedTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#00ff66]/15 border-[#00ff66]/50 text-[#00ff66]'
                    : 'bg-[#121416] border-white/[0.08] text-[#94a3b8] hover:text-[#e2e8f0] hover:border-white/20'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Kısa Yorum */}
      <div>
        <label
          htmlFor="post-workout-nps-comment"
          className="block text-xs font-semibold text-[#e2e8f0] mb-1.5"
        >
          Kısa notunuz (opsiyonel)
        </label>
        <input
          id="post-workout-nps-comment"
          type="text"
          maxLength={400}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Örn: Akşam saatlerinde kardiyo alanı çok ferah ve temizdi..."
          className="w-full px-3.5 py-2.5 rounded-lg bg-[#121416] border border-white/[0.1] text-xs sm:text-sm text-[#e2e8f0] placeholder-[#94a3b8]/50 focus:outline-none focus:border-[#00ff66]"
        />
      </div>

      {errorMsg && (
        <p role="alert" className="text-xs font-medium text-red-400">
          {errorMsg}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        {onOpenFeedbackBox ? (
          <button
            type="button"
            onClick={onOpenFeedbackBox}
            className="text-xs font-medium text-[#94a3b8] hover:text-[#00ff66] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>Detaylı şikâyet veya ekipman bildirimi yaz</span>
          </button>
        ) : (
          <span className="text-[11px] text-[#94a3b8]">
            Yanıtlarınız yalnızca salon kalite analizinde kullanılır.
          </span>
        )}

        <button
          type="submit"
          disabled={submitting || npsScore === null}
          className="px-4 py-2 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-semibold hover:bg-[#10b981] transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{submitting ? 'Gönderiliyor...' : 'Puanı Gönder'}</span>
        </button>
      </div>
    </form>
  );
}
