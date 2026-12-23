import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Camera,
  Compass,
  MapPin,
  MessageSquareHeart,
} from 'lucide-react';
import {
  BLOG_ARTICLES,
  LOCAL_SEO_DISTRICTS,
  VIRTUAL_TOUR_ZONES,
} from '../../data/seoContentData';

export default function ContentAndTourPreviewSection() {
  const featuredArticles = BLOG_ARTICLES.slice(0, 3);
  const tourHero = VIRTUAL_TOUR_ZONES[1] ?? VIRTUAL_TOUR_ZONES[0];

  return (
    <section
      aria-labelledby="content-tour-heading"
      className="py-16 lg:py-24 border-t border-white/[0.06] relative"
    >
      <div className="max-w-[1200px] mx-auto px-6 space-y-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#00ff66] uppercase tracking-wider mb-1.5">
              İçerik, Sanal Tur & Yerel Rehberler
            </p>
            <h2
              id="content-tour-heading"
              className="font-display text-3xl sm:text-4xl font-bold text-[#e2e8f0] tracking-wide"
            >
              Salonu Gezin, Bilimsel Rehberlerle Gelişin
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            <Link
              to="/sanal-tur"
              className="text-[#00ff66] hover:underline inline-flex items-center gap-1"
            >
              <span>360° Sanal Tur</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <span className="text-[#64748b]" aria-hidden="true">
              ·
            </span>
            <Link
              to="/galeri"
              className="text-[#cbd5e1] hover:text-[#00ff66] transition-colors"
            >
              Salon Galerisi
            </Link>
            <span className="text-[#64748b]" aria-hidden="true">
              ·
            </span>
            <Link
              to="/blog"
              className="text-[#cbd5e1] hover:text-[#00ff66] transition-colors"
            >
              Tüm Blog Yazıları
            </Link>
          </div>
        </div>

        {/* Virtual Tour + Gallery + Feedback Feature Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Link
            to="/sanal-tur"
            className="group lg:col-span-7 relative rounded-2xl overflow-hidden bg-[#1a1d20] border border-white/[0.08] hover:border-[#00ff66]/45 transition-colors min-h-[280px] flex flex-col justify-end"
          >
            <img
              src={tourHero.image}
              alt={tourHero.alt}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#121416] via-[#121416]/55 to-transparent"
            />
            <div className="relative p-6 sm:p-8 space-y-2">
              <p className="text-xs font-semibold text-[#00ff66] inline-flex items-center gap-1.5">
                <Compass className="w-4 h-4" />
                <span>İnteraktif Sanal Tur · 6 Bölge · 1.450 m²</span>
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#e2e8f0]">
                Gelmeden Önce Tüm Antrenman Alanlarını Gezin
              </h3>
              <p className="text-xs sm:text-sm text-[#cbd5e1] max-w-lg">
                Kuvvet platformları, 25 m sled pisti, kardiyo katı, grup stüdyosu
                ve protein barı etkileşimli bilgi noktalarıyla inceleyin.
              </p>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00ff66] pt-1">
                <span>Sanal Turu Başlat</span>
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </Link>

          <div className="lg:col-span-5 grid grid-cols-1 gap-4">
            <Link
              to="/galeri"
              className="group rounded-2xl bg-[#1a1d20] border border-white/[0.08] hover:border-[#00ff66]/45 p-5 flex items-start justify-between gap-4 transition-colors"
            >
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#00ff66] inline-flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5" />
                  <span>Fotoğraf Galerisi</span>
                </p>
                <h3 className="font-display text-xl font-bold text-[#e2e8f0] group-hover:text-[#00ff66] transition-colors">
                  Ekipman & Mimari Kareler
                </h3>
                <p className="text-xs text-[#94a3b8]">
                  Bölgelere göre filtrelenebilir yüksek çözünürlüklü salon
                  fotoğrafları.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#94a3b8] group-hover:text-[#00ff66] shrink-0 mt-1" />
            </Link>

            <Link
              to="/geri-bildirim"
              className="group rounded-2xl bg-[#1a1d20] border border-white/[0.08] hover:border-[#00ff66]/45 p-5 flex items-start justify-between gap-4 transition-colors"
            >
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#00ff66] inline-flex items-center gap-1.5">
                  <MessageSquareHeart className="w-3.5 h-3.5" />
                  <span>Üye Sesi · NPS & Şikâyet-Öneri</span>
                </p>
                <h3 className="font-display text-xl font-bold text-[#e2e8f0] group-hover:text-[#00ff66] transition-colors">
                  Geri Bildirim & Öneri Kutusu
                </h3>
                <p className="text-xs text-[#94a3b8]">
                  Antrenman sonrası 15 sn puanlama yapın veya anonim öneri / arıza
                  bildirimi gönderin.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#94a3b8] group-hover:text-[#00ff66] shrink-0 mt-1" />
            </Link>

            <div className="rounded-2xl bg-[#1a1d20] border border-white/[0.08] p-5 space-y-2.5">
              <p className="text-xs font-semibold text-[#00ff66] inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                <span>İstanbul Bölge Rehberleri</span>
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs">
                {LOCAL_SEO_DISTRICTS.map((d) => (
                  <Link
                    key={d.slug}
                    to={d.path}
                    className="text-[#cbd5e1] hover:text-[#00ff66] transition-colors underline-offset-4 hover:underline"
                  >
                    {d.districtName} Fitness Salonu
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Latest Blog Guides */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-2xl font-bold text-[#e2e8f0] inline-flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#00ff66]" />
              <span>Öne Çıkan Beslenme & Antrenman Rehberleri</span>
            </h3>
            <Link
              to="/blog"
              className="text-xs font-semibold text-[#00ff66] hover:underline whitespace-nowrap"
            >
              Tüm Rehberler →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {featuredArticles.map((article) => (
              <Link
                key={article.slug}
                to={`/blog/${article.slug}`}
                className="group rounded-2xl bg-[#1a1d20] border border-white/[0.08] hover:border-[#00ff66]/45 overflow-hidden flex flex-col transition-colors"
              >
                <div className="aspect-[16/10] bg-[#121416] overflow-hidden">
                  <img
                    src={article.coverImage}
                    alt={article.coverAlt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#00ff66] tabular-nums">
                      {article.category} · {article.readTimeMin} dk okuma
                    </p>
                    <h4 className="font-display text-xl font-bold text-[#e2e8f0] group-hover:text-[#00ff66] transition-colors leading-snug">
                      {article.title}
                    </h4>
                    <p className="text-xs text-[#94a3b8] line-clamp-2 leading-relaxed">
                      {article.excerpt}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#cbd5e1] group-hover:text-[#00ff66] inline-flex items-center gap-1">
                    Rehberi Oku <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
