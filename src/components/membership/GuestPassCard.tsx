import React, { useEffect, useState } from 'react';
import { Check, Copy, Gift, Ticket, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface GuestPassItem {
  id: string;
  code: string;
  guestName: string;
  createdAt: string;
  status: 'active' | 'used';
}

interface GuestPassCardProps {
  userId?: string;
}

function generatePassCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `AKIN-MISAFIR-${suffix}`;
}

export default function GuestPassCard({ userId = 'guest' }: GuestPassCardProps) {
  const { i18n } = useTranslation();
  const isEn = i18n.language?.startsWith('en');
  const storageKey = `akin_guest_passes_${userId}`;

  const [guestName, setGuestName] = useState('');
  const [passes, setPasses] = useState<GuestPassItem[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as GuestPassItem[]) : [];
    } catch {
      return [];
    }
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(passes));
    } catch {
      // ignore storage quota errors
    }
  }, [passes, storageKey]);

  const handleCreatePass = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = guestName.trim();
    if (!trimmed) return;
    const item: GuestPassItem = {
      id: `${Date.now()}`,
      code: generatePassCode(),
      guestName: trimmed,
      createdAt: new Date().toISOString().slice(0, 10),
      status: 'active',
    };
    setPasses((prev) => [item, ...prev].slice(0, 5));
    setGuestName('');
  };

  const handleCopy = async (pass: GuestPassItem) => {
    const shareText = isEn
      ? `Akın Fitness 1-Day Guest Pass for ${pass.guestName}: ${pass.code}`
      : `Akın Fitness Salonu 1 Günlük Misafir Kartı (${pass.guestName}): ${pass.code}`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedId(pass.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleMarkUsed = (id: string) => {
    setPasses((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: 'used' } : p))
    );
  };

  const handleDelete = (id: string) => {
    setPasses((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <div className="bg-[#1a1d20] border border-white/[0.08] rounded-xl p-6 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#00ff66] inline-flex items-center gap-1.5">
            <Gift className="w-3.5 h-3.5" />
            <span>
              {isEn ? 'Single-Use Guest Trial Pass' : 'Tek Kullanımlık Misafir Davetiyesi'}
            </span>
          </p>
          <h3 className="font-display text-lg font-bold text-[#e2e8f0] mt-1">
            {isEn ? 'Invite a Friend for 1 Free Day' : 'Arkadaşına 1 Günlük Deneme Kartı Gönder'}
          </h3>
          <p className="text-xs text-[#94a3b8] mt-0.5">
            {isEn
              ? 'Generate a one-time pass code your friend can show at reception.'
              : 'Arkadaşının resepsiyonda gösterebileceği tek kullanımlık deneme kodu oluştur.'}
          </p>
        </div>
      </div>

      <form onSubmit={handleCreatePass} className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          value={guestName}
          onChange={(e) => setGuestName(e.target.value)}
          maxLength={60}
          placeholder={isEn ? "Friend's full name..." : 'Misafirin adı soyadı...'}
          className="flex-1 px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0] placeholder:text-[#64748b] focus:outline-none focus:border-[#00ff66]"
          required
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-semibold hover:bg-[#10b981] transition-colors cursor-pointer"
        >
          <Ticket className="w-3.5 h-3.5" />
          <span>{isEn ? 'Create Guest Pass' : 'Deneme Kartı Oluştur'}</span>
        </button>
      </form>

      {passes.length > 0 && (
        <div className="space-y-2 pt-1">
          {passes.map((pass) => (
            <div
              key={pass.id}
              className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-[#121416] border border-white/[0.06] text-xs"
            >
              <div>
                <p className="font-semibold text-[#e2e8f0] flex items-center gap-2">
                  <span>{pass.guestName}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      pass.status === 'active'
                        ? 'bg-[#00ff66]/15 text-[#00ff66]'
                        : 'bg-zinc-800 text-zinc-400 line-through'
                    }`}
                  >
                    {pass.status === 'active'
                      ? isEn
                        ? 'Active'
                        : 'Aktif'
                      : isEn
                      ? 'Used'
                      : 'Kullanıldı'}
                  </span>
                </p>
                <p className="text-[11px] font-mono text-[#94a3b8] mt-0.5">
                  {pass.code} · {pass.createdAt}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                {pass.status === 'active' && (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleCopy(pass)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-[#e2e8f0] cursor-pointer"
                    >
                      {copiedId === pass.id ? (
                        <>
                          <Check className="w-3 h-3 text-[#00ff66]" />
                          <span>{isEn ? 'Copied' : 'Kopyalandı'}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>{isEn ? 'Copy' : 'Kopyala'}</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMarkUsed(pass.id)}
                      className="px-2.5 py-1.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 cursor-pointer"
                    >
                      {isEn ? 'Mark Used' : 'Kullanıldı'}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(pass.id)}
                  aria-label={isEn ? 'Delete pass' : 'Kartı sil'}
                  className="p-1.5 rounded-md text-zinc-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
