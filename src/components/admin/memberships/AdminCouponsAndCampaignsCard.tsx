import React, { useState } from 'react';
import { Plus, Sparkles, Tag, Trash2 } from 'lucide-react';
import type {
  PromoCouponDoc,
  PromoCouponKind,
} from '../../../types/fitness';
import type { SavePromoCouponInput } from '../../../services/couponService';
import { formatCurrencyTry } from '../../../utils/membershipHelpers';

const COUPON_KINDS: { value: PromoCouponKind; label: string; isFixed: boolean }[] = [
  { value: 'ilk_ay', label: 'İlk Ay Kampanyası (%)', isFixed: false },
  { value: 'yuzde', label: 'Yüzde İndirim Kuponu (%)', isFixed: false },
  { value: 'hediye_ceki', label: 'Hediye Çeki (₺)', isFixed: true },
  { value: 'sabit_tutar', label: 'Sabit Tutar İndirimi (₺)', isFixed: true },
  { value: 'ogrenci', label: 'Öğrenci Kampanyası (%)', isFixed: false },
  { value: 'kurumsal', label: 'Kurumsal Anlaşma (%)', isFixed: false },
];

interface AdminCouponsAndCampaignsCardProps {
  coupons: PromoCouponDoc[];
  busyKey: string | null;
  onSaveCoupon: (input: SavePromoCouponInput) => Promise<void>;
  onToggleCoupon: (code: string, nextActive: boolean) => Promise<void>;
  onDeleteCoupon: (code: string) => Promise<void>;
  onSeedDefaultCoupons: () => Promise<void>;
}

export default function AdminCouponsAndCampaignsCard({
  coupons,
  busyKey,
  onSaveCoupon,
  onToggleCoupon,
  onDeleteCoupon,
  onSeedDefaultCoupons,
}: AdminCouponsAndCampaignsCardProps) {
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [kind, setKind] = useState<PromoCouponKind>('ilk_ay');
  const [discountValue, setDiscountValue] = useState('25');
  const [minAmountTry, setMinAmountTry] = useState('0');
  const [maxUses, setMaxUses] = useState('100');
  const [validUntil, setValidUntil] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const selectedKindMeta =
    COUPON_KINDS.find((k) => k.value === kind) || COUPON_KINDS[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    const cleanCode = code.trim().toUpperCase();
    const numericVal = Number(discountValue);
    if (cleanCode.length < 3) {
      setFormError('Kupon kodu en az 3 karakter olmalıdır.');
      return;
    }
    if (!title.trim()) {
      setFormError('Kampanya başlığı zorunludur.');
      return;
    }
    if (!Number.isFinite(numericVal) || numericVal <= 0) {
      setFormError('Geçerli bir indirim değeri girin.');
      return;
    }

    try {
      await onSaveCoupon({
        code: cleanCode,
        title: title.trim(),
        description:
          description.trim() ||
          `${title.trim()} kapsamında geçerli indirim kodu.`,
        kind,
        discountPct: selectedKindMeta.isFixed
          ? undefined
          : Math.min(100, Math.round(numericVal)),
        discountTry: selectedKindMeta.isFixed
          ? Math.round(numericVal)
          : undefined,
        minAmountTry: Number(minAmountTry) > 0 ? Math.round(Number(minAmountTry)) : undefined,
        maxUses: Number(maxUses) > 0 ? Math.round(Number(maxUses)) : undefined,
        validUntil: validUntil || undefined,
        isActive: true,
      });
      setFormSuccess(`${cleanCode} kuponu kaydedildi.`);
      setCode('');
      setTitle('');
      setDescription('');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Kupon kaydedilemedi.'
      );
    }
  };

  return (
    <div
      data-testid="admin-coupons-card"
      className="bg-[#1a1d20] border border-white/[0.08] rounded-xl p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
        <div className="flex items-center gap-2">
          <Tag className="w-4 h-4 text-[#00ff66]" />
          <div>
            <h3 className="font-display text-lg font-bold text-[#e2e8f0]">
              Kupon, Kampanya & Hediye Çeki Yönetimi
            </h3>
            <p className="text-xs text-[#94a3b8]">
              İlk ay indirimi, öğrenci/kurumsal kampanyaları ve hediye çekleri oluşturun ({coupons.length} kayıt).
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={busyKey === 'coupon_seed'}
          onClick={() => void onSeedDefaultCoupons()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#121416] text-[#00ff66] border border-[#00ff66]/35 hover:bg-[#00ff66]/10 disabled:opacity-50 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>
            {busyKey === 'coupon_seed'
              ? 'Yükleniyor...'
              : 'Hazır Kampanyaları Yükle'}
          </span>
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 bg-[#121416] border border-white/[0.06] rounded-lg p-4"
      >
        <div className="lg:col-span-1">
          <label className="block text-[11px] text-[#94a3b8] mb-1">Kod</label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="ILKAY25"
            maxLength={32}
            className="w-full px-3 py-2 rounded-lg bg-[#1a1d20] border border-white/[0.1] font-mono text-xs text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
          />
        </div>

        <div className="lg:col-span-2">
          <label className="block text-[11px] text-[#94a3b8] mb-1">
            Kampanya Başlığı
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Örn: İlk Ay %25 Hoş Geldin"
            maxLength={100}
            className="w-full px-3 py-2 rounded-lg bg-[#1a1d20] border border-white/[0.1] text-xs text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
          />
        </div>

        <div className="lg:col-span-2">
          <label className="block text-[11px] text-[#94a3b8] mb-1">
            Kampanya Türü
          </label>
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as PromoCouponKind)}
            className="w-full px-3 py-2 rounded-lg bg-[#1a1d20] border border-white/[0.1] text-xs text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
          >
            {COUPON_KINDS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-1">
          <label className="block text-[11px] text-[#94a3b8] mb-1">
            {selectedKindMeta.isFixed ? 'Tutar (₺)' : 'Oran (%)'}
          </label>
          <input
            type="number"
            min={1}
            max={selectedKindMeta.isFixed ? 500000 : 100}
            value={discountValue}
            onChange={(e) => setDiscountValue(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[#1a1d20] border border-white/[0.1] text-xs text-[#e2e8f0] tabular-nums focus:outline-none focus:border-[#00ff66]"
          />
        </div>

        <div className="lg:col-span-2">
          <label className="block text-[11px] text-[#94a3b8] mb-1">
            Açıklama (Opsiyonel)
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Kısa kampanya koşulu"
            maxLength={240}
            className="w-full px-3 py-2 rounded-lg bg-[#1a1d20] border border-white/[0.1] text-xs text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
          />
        </div>

        <div className="lg:col-span-1">
          <label className="block text-[11px] text-[#94a3b8] mb-1">
            Min. Sepet (₺)
          </label>
          <input
            type="number"
            min={0}
            value={minAmountTry}
            onChange={(e) => setMinAmountTry(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[#1a1d20] border border-white/[0.1] text-xs text-[#e2e8f0] tabular-nums focus:outline-none focus:border-[#00ff66]"
          />
        </div>

        <div className="lg:col-span-1">
          <label className="block text-[11px] text-[#94a3b8] mb-1">
            Kullanım Limiti
          </label>
          <input
            type="number"
            min={1}
            value={maxUses}
            onChange={(e) => setMaxUses(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[#1a1d20] border border-white/[0.1] text-xs text-[#e2e8f0] tabular-nums focus:outline-none focus:border-[#00ff66]"
          />
        </div>

        <div className="lg:col-span-1">
          <label className="block text-[11px] text-[#94a3b8] mb-1">
            Son Tarih
          </label>
          <input
            type="date"
            value={validUntil}
            onChange={(e) => setValidUntil(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[#1a1d20] border border-white/[0.1] text-xs text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
          />
        </div>

        <div className="lg:col-span-1 flex items-end">
          <button
            type="submit"
            disabled={busyKey === 'coupon_save'}
            className="w-full py-2 px-3 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-semibold hover:bg-[#00e65c] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Kaydet</span>
          </button>
        </div>

        {(formError || formSuccess) && (
          <div className="sm:col-span-2 lg:col-span-6 text-xs">
            {formError && <p className="text-red-300">{formError}</p>}
            {formSuccess && <p className="text-[#00ff66]">{formSuccess}</p>}
          </div>
        )}
      </form>

      {coupons.length === 0 ? (
        <p className="text-xs text-[#94a3b8] py-4 text-center">
          Henüz tanımlı kupon yok. Yukarıdan yeni kod oluşturabilir veya hazır kampanyaları tek tıkla yükleyebilirsiniz.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-[#94a3b8] border-b border-white/[0.07]">
                <th className="py-2.5 pr-3 font-medium">Kod & Başlık</th>
                <th className="py-2.5 pr-3 font-medium">Tür & İndirim</th>
                <th className="py-2.5 pr-3 font-medium">Kullanım</th>
                <th className="py-2.5 pr-3 font-medium">Durum</th>
                <th className="py-2.5 text-right font-medium">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {coupons.map((coupon) => (
                <tr key={coupon.code}>
                  <td className="py-2.5 pr-3">
                    <p className="font-mono font-bold text-[#00ff66]">
                      {coupon.code}
                    </p>
                    <p className="text-[#e2e8f0] font-medium">{coupon.title}</p>
                  </td>
                  <td className="py-2.5 pr-3 text-[#94a3b8] tabular-nums">
                    <span className="text-[#e2e8f0] font-semibold">
                      {coupon.discountTry
                        ? formatCurrencyTry(coupon.discountTry)
                        : `%${coupon.discountPct || 0}`}
                    </span>{' '}
                    · {coupon.kind}
                    {coupon.validUntil ? ` · Son: ${coupon.validUntil}` : ''}
                  </td>
                  <td className="py-2.5 pr-3 text-[#e2e8f0] tabular-nums">
                    {coupon.usedCount || 0}
                    {coupon.maxUses ? ` / ${coupon.maxUses}` : ' / ∞'}
                  </td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`font-semibold ${
                        coupon.isActive ? 'text-[#00ff66]' : 'text-[#94a3b8]'
                      }`}
                    >
                      {coupon.isActive ? 'Aktif' : 'Pasif'}
                    </span>
                  </td>
                  <td className="py-2.5 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      disabled={busyKey === `coupon_${coupon.code}`}
                      onClick={() =>
                        void onToggleCoupon(coupon.code, !coupon.isActive)
                      }
                      className="px-2.5 py-1 rounded bg-[#121416] border border-white/[0.1] text-[11px] font-medium text-[#e2e8f0] hover:border-[#00ff66] cursor-pointer disabled:opacity-50"
                    >
                      {coupon.isActive ? 'Pasifleştir' : 'Aktifleştir'}
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `coupon_${coupon.code}`}
                      onClick={() => void onDeleteCoupon(coupon.code)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#121416] border border-red-400/25 text-[11px] text-red-300 hover:bg-red-500/10 cursor-pointer disabled:opacity-50"
                      aria-label={`${coupon.code} sil`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
