import React, { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Info,
  MapPin,
  Move,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { VIRTUAL_TOUR_ZONES } from './data/seoContentData';
import type { VirtualTourHotspot } from './types/fitness';

export default function VirtualTourPage() {
  const navigate = useNavigate();
  const [activeZoneId, setActiveZoneId] = useState<string>(
    VIRTUAL_TOUR_ZONES[0].id
  );
  const [selectedHotspotId, setSelectedHotspotId] = useState<string>(
    VIRTUAL_TOUR_ZONES[0].hotspots[0]?.id ?? ''
  );
  const [zoom, setZoom] = useState<number>(1.08);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ dragging: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  const activeZone = useMemo(
    () =>
      VIRTUAL_TOUR_ZONES.find((z) => z.id === activeZoneId) ??
      VIRTUAL_TOUR_ZONES[0],
    [activeZoneId]
  );

  const selectedHotspot: VirtualTourHotspot | null = useMemo(() => {
    return (
      activeZone.hotspots.find((h) => h.id === selectedHotspotId) ??
      activeZone.hotspots[0] ??
      null
    );
  }, [activeZone, selectedHotspotId]);

  const connectedZones = useMemo(
    () =>
      activeZone.nextZoneIds
        .map((id) => VIRTUAL_TOUR_ZONES.find((z) => z.id === id))
        .filter((z): z is (typeof VIRTUAL_TOUR_ZONES)[number] => Boolean(z)),
    [activeZone]
  );

  const switchZone = (zoneId: string) => {
    const next = VIRTUAL_TOUR_ZONES.find((z) => z.id === zoneId);
    if (!next) return;
    setActiveZoneId(next.id);
    setSelectedHotspotId(next.hotspots[0]?.id ?? '');
    setZoom(1.08);
    setPan({ x: 0, y: 0 });
  };

  const clampPan = (x: number, y: number, currentZoom: number) => {
    const maxOffset = Math.max(0, Math.round((currentZoom - 1) * 140));
    return {
      x: Math.max(-maxOffset, Math.min(maxOffset, x)),
      y: Math.max(-maxOffset, Math.min(maxOffset, y)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan(
      clampPan(dragRef.current.origX + dx, dragRef.current.origY + dy, zoom)
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.dragging) {
      dragRef.current.dragging = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if pointer already released
      }
    }
  };

  const adjustZoom = (delta: number) => {
    setZoom((prev) => {
      const next = Math.max(1, Math.min(1.45, Number((prev + delta).toFixed(2))));
      setPan((cur) => clampPan(cur.x, cur.y, next));
      return next;
    });
  };

  return (
    <section className="py-14 lg:py-20 flex-1">
      <div className="max-w-[1220px] mx-auto px-6 space-y-8">
        {/* Header */}
        <div className="border-b border-white/[0.08] pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#00ff66] uppercase tracking-wider mb-1.5 inline-flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" />
              <span>İnteraktif Salon Sanal Turu</span>
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#e2e8f0] tracking-wide">
              Akın Fitness&apos;ı Adım Adım Keşfedin
            </h1>
            <p className="text-sm text-[#94a3b8] mt-2 leading-relaxed">
              6 farklı antrenman bölgesini panoramik görünümde sürükleyerek
              inceleyin, parlak bilgi noktalarına tıklayarak ekipman özelliklerini
              görün ve odalar arasında anında geçiş yapın.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => navigate('/galeri')}
              className="px-4 py-2.5 rounded-lg bg-[#1a1d20] border border-white/[0.1] text-[#e2e8f0] text-xs font-semibold hover:border-[#00ff66] hover:text-[#00ff66] transition-colors cursor-pointer whitespace-nowrap"
            >
              Fotoğraf Galerisi
            </button>
            <button
              type="button"
              onClick={() => navigate('/on-kayit')}
              className="px-4 py-2.5 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-bold hover:bg-[#10b981] transition-colors cursor-pointer whitespace-nowrap"
            >
              Ücretsiz Salon Turu Randevusu
            </button>
          </div>
        </div>

        {/* Floor-Plan Zone Navigation Bar */}
        <div
          role="tablist"
          aria-label="Sanal tur bölgeleri"
          className="flex flex-wrap items-center gap-2"
        >
          {VIRTUAL_TOUR_ZONES.map((zone) => {
            const active = zone.id === activeZone.id;
            return (
              <button
                key={zone.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => switchZone(zone.id)}
                className={`px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#00ff66] text-[#121416] border-[#00ff66]'
                    : 'bg-[#1a1d20] text-[#94a3b8] border-white/[0.08] hover:text-[#e2e8f0]'
                }`}
              >
                {zone.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Interactive Stage + Info Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Panoramic Viewport */}
          <div className="lg:col-span-8 space-y-3">
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-[#0e1012] border border-white/[0.1] select-none cursor-grab active:cursor-grabbing"
            >
              {/* Transform Layer */}
              <div
                className="relative w-full h-full transition-transform duration-150 ease-out"
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                }}
              >
                <img
                  src={activeZone.image}
                  alt={activeZone.alt}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30"
                />

                {/* Interactive Hotspots */}
                {activeZone.hotspots.map((hotspot, idx) => {
                  const isSelected = selectedHotspot?.id === hotspot.id;
                  return (
                    <button
                      key={hotspot.id}
                      type="button"
                      onClick={() => setSelectedHotspotId(hotspot.id)}
                      style={{
                        left: `${hotspot.xPct}%`,
                        top: `${hotspot.yPct}%`,
                      }}
                      aria-label={hotspot.label}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-xl ${
                        isSelected
                          ? 'bg-[#00ff66] text-[#121416] border-[#00ff66] scale-105 z-20'
                          : 'bg-[#121416]/88 text-[#e2e8f0] border-[#00ff66]/60 hover:bg-[#00ff66] hover:text-[#121416] z-10'
                      }`}
                    >
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="hidden sm:inline whitespace-nowrap">
                        {idx + 1}. {hotspot.label}
                      </span>
                      <span className="sm:hidden tabular-nums">{idx + 1}</span>
                    </button>
                  );
                })}
              </div>

              {/* Top-left Zone Overlay */}
              <div className="pointer-events-none absolute top-3.5 left-3.5 right-28">
                <div className="inline-block rounded-lg bg-[#121416]/85 border border-white/10 backdrop-blur px-3.5 py-2">
                  <p className="text-[11px] font-semibold text-[#00ff66]">
                    {activeZone.floorLabel} · {activeZone.areaSqm}
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-[#e2e8f0]">
                    {activeZone.name}
                  </p>
                </div>
              </div>

              {/* Zoom & Reset Controls */}
              <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustZoom(-0.15)}
                  aria-label="Uzaklaştır"
                  className="p-2 rounded-lg bg-[#121416]/85 border border-white/15 text-[#e2e8f0] hover:border-[#00ff66] hover:text-[#00ff66] cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => adjustZoom(0.15)}
                  aria-label="Yakınlaştır"
                  className="p-2 rounded-lg bg-[#121416]/85 border border-white/15 text-[#e2e8f0] hover:border-[#00ff66] hover:text-[#00ff66] cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1.08);
                    setPan({ x: 0, y: 0 });
                  }}
                  aria-label="Görünümü sıfırla"
                  className="p-2 rounded-lg bg-[#121416]/85 border border-white/15 text-[#e2e8f0] hover:border-[#00ff66] hover:text-[#00ff66] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              {/* Bottom Hint */}
              <div className="pointer-events-none absolute bottom-3 left-3.5 text-[11px] text-[#cbd5e1] bg-[#121416]/80 border border-white/10 rounded-md px-2.5 py-1 inline-flex items-center gap-1.5">
                <Move className="w-3.5 h-3.5 text-[#00ff66]" />
                <span>Görünümü sürükleyin veya yeşil noktalara tıklayın</span>
              </div>
            </div>

            {/* Connected Rooms Quick Jumps */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#1a1d20] border border-white/[0.08] p-4">
              <span className="text-xs font-semibold text-[#94a3b8]">
                Bu alandan bağlantılı bölgelere geç:
              </span>
              <div className="flex flex-wrap gap-2">
                {connectedZones.map((zone) => (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => switchZone(zone.id)}
                    className="px-3 py-1.5 rounded-lg bg-[#121416] border border-white/[0.1] text-xs font-semibold text-[#e2e8f0] hover:border-[#00ff66] hover:text-[#00ff66] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <span>{zone.name}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Panel: Selected Hotspot + Zone Specs */}
          <div className="lg:col-span-4 space-y-5">
            {selectedHotspot && (
              <div className="rounded-2xl bg-[#1a1d20] border border-[#00ff66]/35 p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#00ff66]">
                  <Info className="w-4 h-4 shrink-0" />
                  <span>Seçili Nokta Detayı</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-[#e2e8f0]">
                  {selectedHotspot.label}
                </h2>
                <p className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed">
                  {selectedHotspot.detail}
                </p>
                <p className="text-xs font-semibold text-[#00ff66] pt-1">
                  {selectedHotspot.spec}
                </p>
                {selectedHotspot.targetZoneId && (
                  <button
                    type="button"
                    onClick={() => switchZone(selectedHotspot.targetZoneId!)}
                    className="w-full mt-2 px-4 py-2.5 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-bold hover:bg-[#10b981] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>Bu Alana İlerle</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}

            <div className="rounded-2xl bg-[#1a1d20] border border-white/[0.08] p-5 space-y-4">
              <div>
                <p className="text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider">
                  Alan Özellikleri · {activeZone.areaSqm}
                </p>
                <h3 className="font-display text-xl font-bold text-[#e2e8f0] mt-0.5">
                  {activeZone.name}
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-[#94a3b8] leading-relaxed">
                {activeZone.description}
              </p>
              <ul className="space-y-2 pt-1">
                {activeZone.highlights.map((hl, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-xs text-[#cbd5e1]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#00ff66] shrink-0 mt-0.5" />
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
