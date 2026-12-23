import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  HelpCircle,
  MessageSquarePlus,
  Search,
} from 'lucide-react';
import {
  EXTENDED_FAQ_CATEGORIES,
  EXTENDED_FAQ_ITEMS,
} from './data/seoContentData';

type FaqCategoryFilter = (typeof EXTENDED_FAQ_CATEGORIES)[number];

export default function FaqPage() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] =
    useState<FaqCategoryFilter>('Tümü');
  const [searchQuery, setSearchQuery] = useState('');
  const [openId, setOpenId] = useState<string>(EXTENDED_FAQ_ITEMS[0]?.id ?? '');

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr');
    return EXTENDED_FAQ_ITEMS.filter((item) => {
      if (selectedCategory !== 'Tümü' && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.question.toLocaleLowerCase('tr').includes(q) ||
        item.answer.toLocaleLowerCase('tr').includes(q) ||
        item.category.toLocaleLowerCase('tr').includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  return (
    <section className="py-16 lg:py-20 flex-1">
      <div className="max-w-[980px] mx-auto px-6 space-y-10">
        {/* Header */}
        <div className="border-b border-white/[0.08] pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#00ff66] uppercase tracking-wider mb-1.5 inline-flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Sıkça Sorulan Sorular</span>
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#e2e8f0] tracking-wide">
              Akın Fitness Hakkında Merak Edilenler
            </h1>
            <p className="text-sm text-[#94a3b8] mt-2 leading-relaxed">
              Üyelik paketleri, temassız QR giriş, dondurma hakkı, birebir PT,
              hijyen standartları ve vücut analizi süreçlerine dair net yanıtlar.
            </p>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-[#94a3b8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Soru veya konu ara..."
              aria-label="SSS içinde ara"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#1a1d20] border border-white/[0.1] text-xs sm:text-sm text-[#e2e8f0] placeholder-[#94a3b8]/60 focus:outline-none focus:border-[#00ff66]"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {EXTENDED_FAQ_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#00ff66] text-[#121416] border-[#00ff66]'
                    : 'bg-[#1a1d20] text-[#94a3b8] border-white/[0.08] hover:text-[#e2e8f0]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* FAQ Accordion List */}
        {filteredItems.length === 0 ? (
          <div className="rounded-xl bg-[#1a1d20] border border-white/[0.08] p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-[#e2e8f0]">
              Aradığınız soruyla eşleşen bir kayıt bulunamadı.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Tümü');
                setSearchQuery('');
              }}
              className="text-xs font-semibold text-[#00ff66] hover:underline cursor-pointer"
            >
              Tüm soruları göster
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredItems.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border transition-colors ${
                    isOpen
                      ? 'bg-[#1a1d20] border-[#00ff66]/35'
                      : 'bg-[#1a1d20]/70 border-white/[0.08] hover:border-white/[0.16]'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? '' : item.id)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div>
                      <span className="block text-[11px] font-semibold text-[#00ff66] mb-0.5">
                        {item.category}
                      </span>
                      <span className="text-sm sm:text-base font-bold text-[#e2e8f0]">
                        {item.question}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 text-[#94a3b8] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#00ff66]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-[#cbd5e1] leading-relaxed border-t border-white/[0.06]">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom Support CTA */}
        <div className="rounded-2xl bg-[#1a1d20] border border-white/[0.08] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-[#e2e8f0]">
              Aradığınız cevabı bulamadınız mı?
            </h2>
            <p className="text-xs sm:text-sm text-[#94a3b8]">
              Şikâyet & öneri kutumuzdan bize doğrudan yazabilir ya da ücretsiz salon
              turu randevusu alarak tüm sorularınızı yerinde sorabilirsiniz.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/geri-bildirim')}
              className="px-4 py-2.5 rounded-lg bg-[#121416] border border-white/[0.12] text-[#e2e8f0] text-xs font-semibold hover:border-[#00ff66] hover:text-[#00ff66] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>Bize Yazın</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/on-kayit')}
              className="px-4 py-2.5 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-bold hover:bg-[#10b981] transition-colors cursor-pointer whitespace-nowrap"
            >
              Ücretsiz Deneme Randevusu
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
