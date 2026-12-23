import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Maximize2,
  X,
} from 'lucide-react';
import type { GalleryZoneCategory } from './types/fitness';
import { GALLERY_ITEMS } from './data/seoContentData';

const ZONE_FILTERS: ReadonlyArray<'Tümü' | GalleryZoneCategory> = [
  'Tümü',
  'Kuvvet Alanı',
  'Kardiyo',
  'Fonksiyonel Alan',
  'Grup Stüdyosu',
  'Toparlanma & Bar',
  'Dış Cephe & Lokasyon',
];

export default function GalleryPage() {
  const navigate = useNavigate();
  const [selectedZone, setSelectedZone] = useState<'Tümü' | GalleryZoneCategory>(
    'Tümü'
  );
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const visibleItems = useMemo(() => {
    if (selectedZone === 'Tümü') return GALLERY_ITEMS;
    return GALLERY_ITEMS.filter((item) => item.category === selectedZone);
  }, [selectedZone]);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveIndex(null);
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % visibleItems.length
        );
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + visibleItems.length) % visibleItems.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, visibleItems.length]);

  const activePhoto =
    activeIndex !== null ? visibleItems[activeIndex] ?? null : null;

  return (
    <section className="py-16 lg:py-20 flex-1">
      <div className="max-w-[1200px] mx-auto px-6 space-y-10">
        {/* Header */}
        <div className="border-b border-white/[0.08] pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#00ff66] uppercase tracking-wider mb-1.5 inline-flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5" />
              <span>1.450 m² Mimari & Donanım</span>
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#e2e8f0] tracking-wide">
              Salon Galerisi
            </h1>
            <p className="text-sm text-[#94a3b8] mt-2 leading-relaxed">
              Olimpik kuvvet platformlarımız, panoramik kardiyo katımız, 25 m
              fonksiyonel kızak pistimiz, grup stüdyomuz ve toparlanma lounge
              alanımızı yüksek çözünürlüklü karelerle inceleyin.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => navigate('/sanal-tur')}
              className="px-4 py-2.5 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-bold hover:bg-[#10b981] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-4 h-4" />
              <span>İnteraktif Sanal Turu Başlat</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/on-kayit')}
              className="px-4 py-2.5 rounded-lg bg-[#1a1d20] border border-white/[0.1] text-[#e2e8f0] text-xs font-semibold hover:border-[#00ff66] hover:text-[#00ff66] transition-colors cursor-pointer whitespace-nowrap"
            >
              Yerinde Ziyaret Planla
            </button>
          </div>
        </div>

        {/* Zone Filter Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {ZONE_FILTERS.map((zone) => {
            const active = selectedZone === zone;
            return (
              <button
                key={zone}
                type="button"
                onClick={() => {
                  setSelectedZone(zone);
                  setActiveIndex(null);
                }}
                className={`px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#00ff66] text-[#121416] border-[#00ff66]'
                    : 'bg-[#1a1d20] text-[#94a3b8] border-white/[0.08] hover:text-[#e2e8f0]'
                }`}
              >
                {zone}
              </button>
            );
          })}
        </div>

        {/* Gallery Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleItems.map((item, idx) => (
            <figure
              key={item.id}
              className="group rounded-2xl bg-[#1a1d20] border border-white/[0.08] hover:border-[#00ff66]/45 overflow-hidden flex flex-col transition-colors"
            >
              <button
                type="button"
                onClick={() => setActiveIndex(idx)}
                className="relative block aspect-[16/10] w-full bg-[#121416] overflow-hidden text-left cursor-pointer"
                aria-label={`${item.title} fotoğrafını büyüt`}
              >
                <img
                  src={item.image}
                  alt={item.alt}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                />
                <span className="absolute right-3 bottom-3 w-8 h-8 rounded-lg bg-[#121416]/80 border border-white/15 text-[#e2e8f0] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Maximize2 className="w-4 h-4" />
                </span>
              </button>

              <figcaption className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <p className="text-[11px] text-[#00ff66] font-semibold">
                    {item.category} · {item.areaSqm}
                  </p>
                  <h2 className="font-display text-xl font-bold text-[#e2e8f0]">
                    {item.title}
                  </h2>
                  <p className="text-xs text-[#94a3b8] leading-relaxed">
                    {item.subtitle}
                  </p>
                </div>

                <div className="pt-3 border-t border-white/[0.07] text-[11px] text-[#cbd5e1] flex items-center justify-between gap-2">
                  <span>{item.equipmentHighlight}</span>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>

      {/* Accessible Lightbox Modal */}
      {activePhoto && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          onClick={() => setActiveIndex(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl bg-[#16191d] border border-white/[0.12] rounded-2xl overflow-hidden shadow-2xl"
          >
            <div className="relative aspect-[16/10] bg-black">
              <img
                src={activePhoto.image}
                alt={activePhoto.alt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />

              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="Kapat"
                className="absolute top-3 right-3 p-2 rounded-lg bg-[#121416]/85 border border-white/15 text-[#e2e8f0] hover:text-[#00ff66] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              {visibleItems.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex(
                        (activeIndex - 1 + visibleItems.length) %
                          visibleItems.length
                      )
                    }
                    aria-label="Önceki fotoğraf"
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-lg bg-[#121416]/85 border border-white/15 text-[#e2e8f0] hover:border-[#00ff66] hover:text-[#00ff66] cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((activeIndex + 1) % visibleItems.length)
                    }
                    aria-label="Sonraki fotoğraf"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-lg bg-[#121416]/85 border border-white/15 text-[#e2e8f0] hover:border-[#00ff66] hover:text-[#00ff66] cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#00ff66] tabular-nums">
                  {activePhoto.category} · {activePhoto.areaSqm} ·{' '}
                  {activeIndex + 1} / {visibleItems.length}
                </p>
                <h3 className="font-display text-2xl font-bold text-[#e2e8f0]">
                  {activePhoto.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#94a3b8]">
                  {activePhoto.subtitle} — {activePhoto.equipmentHighlight} (
                  {activePhoto.capacityLabel})
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveIndex(null);
                  navigate('/sanal-tur');
                }}
                className="px-4 py-2.5 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-bold hover:bg-[#10b981] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Sanal Turda Gez
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
