import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Compass,
  MapPin,
  Navigation,
  Quote,
  Sparkles,
} from 'lucide-react';
import {
  getLocalSeoDistrictByPath,
  LOCAL_SEO_DISTRICTS,
} from './data/seoContentData';

export default function LocalSeoPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const district = useMemo(
    () =>
      getLocalSeoDistrictByPath(location.pathname) ?? LOCAL_SEO_DISTRICTS[0],
    [location.pathname]
  );

  const [openFaqIdx, setOpenFaqIdx] = useState<number>(0);

  return (
    <article className="py-14 lg:py-20 flex-1">
      <div className="max-w-[1160px] mx-auto px-6 space-y-12">
        {/* Local Hero */}
        <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-b border-white/[0.08] pb-10">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold text-[#00ff66] uppercase tracking-wider inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              <span>İstanbul · {district.districtName} Bölge Rehberi</span>
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#e2e8f0] tracking-wide leading-tight">
              {district.headline}
            </h1>
            <p className="text-sm sm:text-base text-[#cbd5e1] leading-relaxed">
              {district.seoDescription}
            </p>

            <div className="space-y-1.5 text-xs text-[#94a3b8]">
              <p className="inline-flex items-center gap-2 text-[#e2e8f0]">
                <MapPin className="w-3.5 h-3.5 text-[#00ff66] shrink-0" />
                <span>{district.address}</span>
              </p>
              <p className="inline-flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-[#00ff66] shrink-0" />
                <span>{district.openingHoursText}</span>
              </p>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('/on-kayit')}
                className="px-5 py-3 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-bold hover:bg-[#10b981] transition-colors cursor-pointer whitespace-nowrap"
              >
                Ücretsiz Deneme & Salon Turu Al
              </button>
              <button
                type="button"
                onClick={() => navigate('/sanal-tur')}
                className="px-5 py-3 rounded-lg bg-[#1a1d20] border border-white/[0.12] text-[#e2e8f0] text-xs font-semibold hover:border-[#00ff66] hover:text-[#00ff66] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-4 h-4" />
                <span>360° Sanal Turu İncele</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[16/10] w-full rounded-2xl overflow-hidden bg-[#1a1d20] border border-white/[0.1]">
              <img
                src={district.heroImage}
                alt={district.heroAlt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </header>

        {/* Ulaşım & Mesafe Kartları */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#00ff66] uppercase tracking-wider">
                Kolay Ulaşım
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#e2e8f0] mt-0.5">
                {district.districtName} Noktalarından Ulaşım Süreleri
              </h2>
            </div>
            <p className="text-xs text-[#94a3b8]">
              Hizmet verilen semtler: {district.neighborhoods.join(' · ')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {district.distanceMetrics.map((metric, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-[#1a1d20] border border-white/[0.08] p-5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-[#00ff66]">
                  <Navigation className="w-4 h-4" />
                  <span className="font-display text-2xl font-bold tabular-nums">
                    {metric.time}
                  </span>
                </div>
                <p className="text-sm font-bold text-[#e2e8f0]">
                  {metric.landmark}
                </p>
                <p className="text-xs text-[#94a3b8]">{metric.mode}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Bölge Avantajları */}
        <section className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#00ff66] uppercase tracking-wider">
              Neden Akın Fitness?
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#e2e8f0] mt-0.5">
              {district.districtName} Üyelerimizin En Çok Tercih Ettiği Özellikler
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {district.highlights.map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-[#1a1d20] border border-white/[0.08] p-6 space-y-2.5"
              >
                <span className="text-xs font-bold text-[#00ff66] tabular-nums">
                  0{idx + 1}
                </span>
                <h3 className="font-display text-xl font-bold text-[#e2e8f0]">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#94a3b8] leading-relaxed">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Bölgeden Üye Deneyimleri */}
        <section className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#00ff66] uppercase tracking-wider">
              Üye Deneyimleri
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#e2e8f0] mt-0.5">
              {district.districtName} Çevresinden Gerçek Sonuçlar
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {district.testimonials.map((tItem, idx) => (
              <blockquote
                key={idx}
                className="rounded-2xl bg-[#1a1d20] border border-white/[0.08] p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <Quote className="w-5 h-5 text-[#00ff66]" />
                  <p className="text-sm text-[#e2e8f0] leading-relaxed">
                    &ldquo;{tItem.quote}&rdquo;
                  </p>
                </div>
                <footer className="pt-3 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-bold text-[#e2e8f0] block">
                      {tItem.name}
                    </span>
                    <span className="text-[#94a3b8]">{tItem.role}</span>
                  </div>
                  <span className="font-semibold text-[#00ff66] inline-flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    {tItem.result}
                  </span>
                </footer>
              </blockquote>
            ))}
          </div>
        </section>

        {/* Bölge SSS */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#e2e8f0]">
            {district.districtName} Fitness Salonu Hakkında Sık Sorulanlar
          </h2>
          <div className="space-y-3">
            {district.faqs.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={idx}
                  className={`rounded-xl border transition-colors ${
                    isOpen
                      ? 'bg-[#1a1d20] border-[#00ff66]/35'
                      : 'bg-[#1a1d20]/70 border-white/[0.08]'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-bold text-[#e2e8f0]">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#94a3b8] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-[#00ff66]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-[#cbd5e1] leading-relaxed border-t border-white/[0.06]">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Diğer İstanbul Bölge Rehberleri (Internal SEO Linking) */}
        <section className="rounded-2xl bg-[#1a1d20] border border-white/[0.08] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-[#e2e8f0]">
                Diğer İstanbul Bölge Rehberleri
              </h2>
              <p className="text-xs text-[#94a3b8]">
                Anadolu ve Avrupa Yakası ulaşım hatlarına göre salon rehberlerimiz
              </p>
            </div>
            <Link
              to="/uyelik"
              className="text-xs font-semibold text-[#00ff66] hover:underline inline-flex items-center gap-1"
            >
              <span>Üyelik Paketlerini Gör</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {LOCAL_SEO_DISTRICTS.map((item) => {
              const isCurrent = item.path === district.path;
              return (
                <Link
                  key={item.slug}
                  to={item.path}
                  className={`px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                    isCurrent
                      ? 'bg-[#00ff66] text-[#121416] border-[#00ff66]'
                      : 'bg-[#121416] text-[#cbd5e1] border-white/[0.08] hover:border-[#00ff66] hover:text-[#00ff66]'
                  }`}
                >
                  {item.districtName} Fitness Salonu
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </article>
  );
}
