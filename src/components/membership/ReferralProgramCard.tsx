import React, { useState } from 'react';
import { Check, Copy, Gift, Share2, UserPlus } from 'lucide-react';
import type { ReferralCodeDoc, ReferralRecordDoc } from '../../types/fitness';
import { buildReferralShareLinks } from '../../services/referralService';

interface ReferralProgramCardProps {
  myCode: ReferralCodeDoc | null;
  invitedFriends: ReferralRecordDoc[];
  incomingReferral: ReferralRecordDoc | null;
  loading: boolean;
  onGenerateCode: () => Promise<void>;
  onApplyIncomingCode?: (code: string) => void;
}

export default function ReferralProgramCard({
  myCode,
  invitedFriends,
  incomingReferral,
  loading,
  onGenerateCode,
  onApplyIncomingCode,
}: ReferralProgramCardProps) {
  const [copiedTarget, setCopiedTarget] = useState<'link' | 'code' | null>(null);
  const [generating, setGenerating] = useState(false);

  const links = myCode ? buildReferralShareLinks(myCode.code) : null;
  const earnedDays =
    (myCode?.completedRewards || 0) * (myCode?.rewardDays || 30);

  const handleCopy = async (text: string, target: 'link' | 'code') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      setTimeout(() => setCopiedTarget(null), 2200);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleNativeShare = async () => {
    if (!myCode || !links) return;
    const shareText = `Akın Fitness Salonu'na davet kodumla (${myCode.code}) katıl, ilk üyeliğinde %${myCode.friendDiscountPct} indirim ve +${myCode.rewardDays} gün hediye kazan!`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Akın Fitness Salonu Daveti',
          text: shareText,
          url: links.registerLink,
        });
        return;
      } catch {
        // Kullanıcı paylaşımı iptal etti
      }
    }
    await handleCopy(`${shareText} ${links.registerLink}`, 'link');
  };

  const handleCreate = async () => {
    setGenerating(true);
    try {
      await onGenerateCode();
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div
      data-testid="referral-program-card"
      className="bg-[#1a1d20] border border-white/[0.08] rounded-xl p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#00ff66] inline-flex items-center gap-1.5">
            <Gift className="w-3.5 h-3.5" />
            <span>Arkadaşını Getir · Çift Taraflı Ödül</span>
          </p>
          <h2 className="font-display text-2xl font-bold text-[#e2e8f0] tracking-wide">
            ARKADAŞINI DAVET ET, +1 AY KAZAN
          </h2>
          <p className="text-xs text-[#94a3b8] leading-relaxed max-w-2xl">
            Kişisel davet linkinle kayıt olup ilk üyeliğini başlatan her arkadaşın için hem ona{' '}
            <strong className="text-[#e2e8f0]">%{myCode?.friendDiscountPct ?? 15} indirim + 30 gün hediye</strong>, hem de senin üyeliğine{' '}
            <strong className="text-[#00ff66]">+30 gün ücretsiz kullanım</strong> eklenir.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 shrink-0 text-left sm:text-right">
          <div>
            <p className="text-[11px] text-[#94a3b8]">Davet</p>
            <p className="text-lg font-bold text-[#e2e8f0] tabular-nums">
              {myCode?.totalInvites ?? invitedFriends.length}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#94a3b8]">Ödüllü</p>
            <p className="text-lg font-bold text-[#00ff66] tabular-nums">
              {myCode?.completedRewards ?? 0}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#94a3b8]">Hediye Gün</p>
            <p className="text-lg font-bold text-[#e2e8f0] tabular-nums">
              +{earnedDays}
            </p>
          </div>
        </div>
      </div>

      {incomingReferral && (
        <div className="bg-[#00ff66]/[0.06] border border-[#00ff66]/25 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <p className="font-semibold text-[#e2e8f0]">
              {incomingReferral.referrerName} davetiyle kayıt oldun ({incomingReferral.referralCode})
            </p>
            <p className="text-[#94a3b8]">
              {incomingReferral.status === 'ödül_verildi'
                ? `Çift taraflı davet ödülün (+${incomingReferral.referrerRewardDays} gün) üyeliğine tanımlandı.`
                : `İlk üyeliğini başlattığında %${incomingReferral.friendDiscountPct} indirim ve +${incomingReferral.referrerRewardDays} gün hediye otomatik tanımlanır.`}
            </p>
          </div>
          {incomingReferral.status === 'kayıt_oldu' && onApplyIncomingCode && (
            <button
              type="button"
              onClick={() => onApplyIncomingCode(incomingReferral.referralCode)}
              className="px-3 py-1.5 rounded-lg bg-[#00ff66] text-[#121416] font-semibold hover:bg-[#00e65c] transition-colors cursor-pointer shrink-0"
            >
              Ödemeye Uygula
            </button>
          )}
        </div>
      )}

      {loading ? (
        <p className="text-xs text-[#94a3b8]">Davet kodun hazırlanıyor...</p>
      ) : myCode && links ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-4 bg-[#121416] border border-white/[0.08] rounded-lg px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] text-[#94a3b8]">Kişisel Davet Kodun</p>
              <p
                data-testid="member-referral-code"
                className="font-mono text-base font-bold text-[#00ff66] tracking-wider truncate"
              >
                {myCode.code}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy(myCode.code, 'code')}
              className="px-3 py-1.5 rounded-lg bg-[#1a1d20] border border-white/[0.1] text-xs font-semibold text-[#e2e8f0] hover:border-[#00ff66] transition-colors inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              {copiedTarget === 'code' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#00ff66]" />
                  <span>Kopyalandı</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Kodu Kopyala</span>
                </>
              )}
            </button>
          </div>

          <div className="lg:col-span-8 bg-[#121416] border border-white/[0.08] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] text-[#94a3b8]">Doğrudan Kayıt Davet Linki</p>
              <p
                data-testid="member-referral-link"
                className="font-mono text-xs text-[#e2e8f0] truncate"
              >
                {links.registerLink}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleCopy(links.registerLink, 'link')}
                className="px-3.5 py-2 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-semibold hover:bg-[#00e65c] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedTarget === 'link' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Link Kopyalandı</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Linki Kopyala</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className="px-3 py-2 rounded-lg bg-[#1a1d20] border border-white/[0.1] text-xs font-semibold text-[#e2e8f0] hover:border-[#00ff66] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Paylaş</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-4 bg-[#121416] border border-white/[0.08] rounded-lg p-4">
          <p className="text-xs text-[#94a3b8]">
            Henüz kişisel davet kodun oluşturulmadı. Tek tıkla kodunu oluşturup arkadaşlarınla paylaşabilirsin.
          </p>
          <button
            type="button"
            disabled={generating}
            onClick={() => void handleCreate()}
            className="px-4 py-2 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-semibold hover:bg-[#00e65c] disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{generating ? 'Oluşturuluyor...' : 'Davet Kodu Oluştur'}</span>
          </button>
        </div>
      )}

      {invitedFriends.length > 0 && (
        <div className="pt-2 border-t border-white/[0.08] space-y-2">
          <p className="text-xs font-semibold text-[#94a3b8]">
            Davet Ettiğin Arkadaşlar ({invitedFriends.length})
          </p>
          <div className="divide-y divide-white/[0.06]">
            {invitedFriends.slice(0, 6).map((friend) => (
              <div
                key={friend.id}
                className="py-2 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#e2e8f0] truncate">
                    {friend.inviteeName}
                  </p>
                  <p className="text-[11px] text-[#94a3b8]">
                    Kod: {friend.referralCode}
                  </p>
                </div>
                <span
                  className={`font-semibold shrink-0 ${
                    friend.status === 'ödül_verildi'
                      ? 'text-[#00ff66]'
                      : 'text-amber-300'
                  }`}
                >
                  {friend.status === 'ödül_verildi'
                    ? `+${friend.referrerRewardDays} Gün Kazanıldı`
                    : 'Üyelik Başlatması Bekleniyor'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
