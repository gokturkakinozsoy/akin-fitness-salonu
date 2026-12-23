import React, { useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Copy,
  Download,
  Flame,
  Image as ImageIcon,
  Palette,
  RectangleVertical,
  Share2,
  Square,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SharedRoutineDoc } from '../../MyWorkoutsPage';
import { ADMIN_GOAL_LABEL_MAP } from '../../data/equipment';
import { useAccessibleModal } from '../../hooks/useAccessibleModal';
import {
  canvasToPngBlob,
  copyCanvasPngToClipboard,
  downloadCanvasPng,
  SUMMARY_CARD_THEMES,
  type SummaryCardFormat,
  type SummaryCardTheme,
} from '../../utils/gymTools';
import { notifyToast } from '../../utils/toast';

interface ShareableSummaryModalProps {
  routine: SharedRoutineDoc;
  weeklyStreak: number;
  completedSessionsCount: number;
  onClose: () => void;
}

const THEME_LIST: SummaryCardTheme[] = ['neon', 'midnight', 'gold'];

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export default function ShareableSummaryModal({
  routine,
  weeklyStreak,
  completedSessionsCount,
  onClose,
}: ShareableSummaryModalProps) {
  const { t, i18n } = useTranslation();
  const [format, setFormat] = useState<SummaryCardFormat>('story');
  const [theme, setTheme] = useState<SummaryCardTheme>('neon');
  const [copied, setCopied] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const [sharing, setSharing] = useState(false);
  const modalRef = useAccessibleModal({ isOpen: true, onClose });

  const activePalette = SUMMARY_CARD_THEMES[theme];
  const categoryLabel = t(`common.categories.${routine.category}`, {
    defaultValue: routine.category,
  });
  const goalLabel = routine.goal
    ? t(`common.goals.${routine.goal}`, {
        defaultValue: ADMIN_GOAL_LABEL_MAP[routine.goal] || routine.goal,
      })
    : categoryLabel;

  const formatShareText = () => {
    const equipmentsText = (routine.equipments || [])
      .map((e) => `• ${e}`)
      .join('\n');
    const stepsText = (routine.steps || [])
      .map((s, idx) => `${idx + 1}. ${s}`)
      .join('\n');

    return `${routine.title}
${t('workouts.summaryModal.summaryBrandSubtitle')}
${t('workouts.summaryModal.summaryCategoryGoal', { category: categoryLabel, goal: goalLabel })}
${t('workouts.summaryModal.summaryDurationWeekly', { duration: routine.durationMin, days: routine.targetDays })}
${t('workouts.summaryModal.summaryStreakSessions', { streak: weeklyStreak, sessions: completedSessionsCount })}

${t('workouts.summaryModal.summaryEquipmentsHeading')}
${equipmentsText}

${t('workouts.summaryModal.summaryStepsHeading')}
${stepsText}`;
  };

  const getSafeFilename = () => {
    const slug = routine.title
      .toLocaleLowerCase('tr-TR')
      .replace(/[^a-z0-9ğüşöçı]+/gi, '-')
      .replace(/^-+|-+$/g, '');
    return `${slug || 'antrenman'}-${format}-${theme}-ozet.png`;
  };

  const buildRoutineCanvas = (): HTMLCanvasElement => {
    const isStory = format === 'story';
    const width = 1080;
    const height = isStory ? 1920 : 1080;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    // Arka plan ve gradyan
    ctx.fillStyle = activePalette.bg;
    ctx.fillRect(0, 0, width, height);

    const grad = ctx.createLinearGradient(0, 0, width, height * 0.48);
    grad.addColorStop(0, activePalette.glowStart);
    grad.addColorStop(0.55, activePalette.glowMid);
    grad.addColorStop(1, 'rgba(15, 18, 21, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Dış çerçeve kartı
    const pad = isStory ? 64 : 56;
    const cardW = width - pad * 2;
    const cardH = height - pad * 2;

    ctx.fillStyle = activePalette.cardBg;
    ctx.strokeStyle = activePalette.border;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(pad, pad, cardW, cardH, 30);
    ctx.fill();
    ctx.stroke();

    // Üst vurgu şeridi
    ctx.fillStyle = activePalette.accent;
    ctx.beginPath();
    ctx.roundRect(pad + 48, pad, 160, 6, 3);
    ctx.fill();

    const innerX = pad + 48;
    const innerW = cardW - 96;
    let y = pad + (isStory ? 84 : 74);

    // Üst marka şeridi
    ctx.fillStyle = activePalette.accent;
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(t('workouts.summaryModal.canvasHeader'), innerX, y);

    // Başlık
    y += isStory ? 84 : 72;
    ctx.fillStyle = '#f1f5f9';
    ctx.font = isStory ? 'bold 58px sans-serif' : 'bold 48px sans-serif';
    const titleLines = wrapTextLines(ctx, routine.title, innerW).slice(0, 2);
    for (const line of titleLines) {
      ctx.fillText(line, innerX, y);
      y += isStory ? 68 : 58;
    }

    // Metrik kutuları (Story için 2x2, Kare için 4x1)
    y += isStory ? 28 : 18;
    const metrics = [
      { label: t('workouts.summaryModal.canvasCategory'), value: categoryLabel },
      {
        label: t('workouts.summaryModal.canvasDuration'),
        value: `${routine.durationMin} ${t('common.minShort')}`,
      },
      {
        label: t('workouts.summaryModal.canvasWeekly'),
        value: t('workouts.summaryModal.daysValue', { count: routine.targetDays }),
      },
      {
        label: t('workouts.summaryModal.canvasStreakSessions'),
        value: `${weeklyStreak} ${t('common.weekShort')} · ${completedSessionsCount}`,
      },
    ];

    if (isStory) {
      const gap = 20;
      const boxW = (innerW - gap) / 2;
      const boxH = 148;
      metrics.forEach((m, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const bx = innerX + col * (boxW + gap);
        const by = y + row * (boxH + gap);

        ctx.fillStyle = activePalette.boxBg;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(bx, by, boxW, boxH, 18);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 20px sans-serif';
        ctx.fillText(m.label, bx + 24, by + 46);

        ctx.fillStyle = i % 2 === 0 ? activePalette.accent : activePalette.secondary;
        ctx.font = 'bold 34px sans-serif';
        ctx.fillText(m.value, bx + 24, by + 104);
      });
      y += boxH * 2 + gap + 54;
    } else {
      const gap = 14;
      const boxW = (innerW - gap * 3) / 4;
      metrics.forEach((m, i) => {
        const bx = innerX + i * (boxW + gap);
        ctx.fillStyle = activePalette.boxBg;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(bx, y, boxW, 96, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText(m.label, bx + 18, y + 34);

        ctx.fillStyle = activePalette.accent;
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText(m.value, bx + 18, y + 72);
      });
      y += 140;
    }

    // Hedef
    ctx.fillStyle = activePalette.accent;
    ctx.font = isStory ? 'bold 26px sans-serif' : 'bold 22px sans-serif';
    const upperLocale = i18n.language.startsWith('en') ? 'en-US' : 'tr-TR';
    ctx.fillText(
      t('workouts.summaryModal.canvasGoalPrefix', {
        goal: goalLabel.toLocaleUpperCase(upperLocale),
      }),
      innerX,
      y
    );

    // Ekipmanlar
    y += isStory ? 58 : 44;
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(t('workouts.summaryModal.canvasEquipments'), innerX, y);
    y += 36;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = isStory ? '26px sans-serif' : '24px sans-serif';
    const eqText = (routine.equipments || []).slice(0, 8).join('  ·  ');
    const eqLines = wrapTextLines(ctx, eqText, innerW).slice(0, isStory ? 3 : 2);
    for (const line of eqLines) {
      ctx.fillText(line, innerX, y);
      y += isStory ? 38 : 34;
    }

    // Adımlar
    y += isStory ? 36 : 26;
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(t('workouts.summaryModal.canvasSteps'), innerX, y);
    y += 40;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = isStory ? '26px sans-serif' : '22px sans-serif';
    const maxBottomY = pad + cardH - 110;
    const visibleSteps = (routine.steps || []).slice(0, isStory ? 8 : 5);
    visibleSteps.forEach((st, idx) => {
      const stepLines = wrapTextLines(ctx, `${idx + 1}. ${st}`, innerW).slice(0, 2);
      for (const sLine of stepLines) {
        if (y < maxBottomY) {
          ctx.fillText(sLine, innerX, y);
          y += isStory ? 38 : 32;
        }
      }
      y += isStory ? 12 : 6;
    });

    // Alt bilgi
    const footerY = pad + cardH - 44;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(innerX, footerY - 38);
    ctx.lineTo(innerX + innerW, footerY - 38);
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 22px sans-serif';
    ctx.fillText(
      t('workouts.summaryModal.canvasAuthor', { author: routine.authorName }),
      innerX,
      footerY
    );
    const siteLabel = 'akinfitness.app';
    const siteW = ctx.measureText(siteLabel).width;
    ctx.fillText(siteLabel, innerX + innerW - siteW, footerY);

    return canvas;
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(formatShareText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard fallback silently ignored if blocked
    }
  };

  const handleDownloadPng = () => {
    const canvas = buildRoutineCanvas();
    downloadCanvasPng(canvas, getSafeFilename());
    notifyToast.success(
      format === 'story'
        ? 'Story (9:16) PNG özeti indirildi.'
        : 'Kare (1:1) PNG özeti indirildi.'
    );
  };

  const handleCopyImage = async () => {
    const canvas = buildRoutineCanvas();
    const ok = await copyCanvasPngToClipboard(canvas);
    if (ok) {
      setCopiedImage(true);
      notifyToast.success('Program özeti görseli panoya kopyalandı.');
      setTimeout(() => setCopiedImage(false), 2200);
      return;
    }
    downloadCanvasPng(canvas, getSafeFilename());
    notifyToast.info('Tarayıcı görsel kopyalamayı desteklemiyor; PNG indirildi.');
  };

  const handleShareNative = async () => {
    setSharing(true);
    try {
      const shareText = formatShareText();
      const canvas = buildRoutineCanvas();
      const blob = await canvasToPngBlob(canvas);
      const nav = navigator as Navigator & {
        canShare?: (d: ShareData) => boolean;
      };
      if (blob && typeof File !== 'undefined') {
        const file = new File([blob], getSafeFilename(), { type: 'image/png' });
        if (nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) {
          await nav.share({
            title: routine.title,
            text: shareText,
            files: [file],
          });
          setSharing(false);
          return;
        }
      }
      if (nav.share) {
        await nav.share({ title: routine.title, text: shareText });
        setSharing(false);
        return;
      }
      await handleCopyText();
      handleDownloadPng();
    } catch {
      await handleCopyText();
    } finally {
      setSharing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-summary-title"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="bg-[#1a1d20] border border-white/[0.12] rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl focus:outline-none my-auto max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#00ff66]">
            <Share2 className="w-4 h-4" />
            <span>{t('workouts.summaryModal.headerBadge')}</span>
          </div>

          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Paylaşım formatı"
              className="inline-flex rounded-lg bg-[#121416] border border-white/[0.08] p-0.5"
            >
              <button
                type="button"
                aria-pressed={format === 'story'}
                onClick={() => setFormat('story')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                  format === 'story'
                    ? 'bg-[#00ff66] text-[#121416]'
                    : 'text-[#94a3b8] hover:text-[#e2e8f0]'
                }`}
              >
                <RectangleVertical className="w-3.5 h-3.5" />
                <span>Story 9:16</span>
              </button>
              <button
                type="button"
                aria-pressed={format === 'square'}
                onClick={() => setFormat('square')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                  format === 'square'
                    ? 'bg-[#00ff66] text-[#121416]'
                    : 'text-[#94a3b8] hover:text-[#e2e8f0]'
                }`}
              >
                <Square className="w-3.5 h-3.5" />
                <span>Kare 1:1</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#94a3b8] hover:text-[#e2e8f0] cursor-pointer"
              aria-label={t('common.close')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tema Seçici & Kart Önizleme */}
        <div className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#121416] border border-white/[0.08] rounded-xl px-3.5 py-2">
            <span className="text-xs font-medium text-[#94a3b8] inline-flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-[#00ff66]" />
              Görsel Tema
            </span>
            <div role="group" aria-label="Program kart teması" className="flex flex-wrap gap-1.5">
              {THEME_LIST.map((themeKey) => {
                const item = SUMMARY_CARD_THEMES[themeKey];
                const active = theme === themeKey;
                return (
                  <button
                    key={themeKey}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTheme(themeKey)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer border transition-colors ${
                      active
                        ? 'bg-white/10 border-white/25 text-[#f1f5f9]'
                        : 'border-white/[0.06] text-[#94a3b8] hover:text-[#e2e8f0]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-center">
            <div
              data-format={format}
              data-theme={theme}
              className={`w-full border rounded-xl p-5 space-y-4 transition-all ${activePalette.previewBgClass} ${activePalette.previewBorderClass} ${
                format === 'story' ? 'max-w-[380px]' : 'max-w-full'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className={`font-semibold ${activePalette.previewAccentClass}`}>
                  {t('brand.fullName')} · {categoryLabel}
                </span>
                <span className={`font-semibold ${activePalette.previewSecondaryClass}`}>
                  {goalLabel}
                </span>
              </div>

              <h3
                id="share-summary-title"
                className="font-display text-2xl font-bold text-[#e2e8f0]"
              >
                {routine.title}
              </h3>

              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 rounded-lg bg-black/25 border border-white/[0.08]">
                  <span className="text-[#94a3b8] block mb-0.5">
                    {t('workouts.summaryModal.duration')}
                  </span>
                  <span className="font-bold text-[#e2e8f0] inline-flex items-center gap-1 tabular-nums">
                    <Clock className={`w-3.5 h-3.5 ${activePalette.previewAccentClass}`} />
                    {routine.durationMin} {t('common.minShort')}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-black/25 border border-white/[0.08]">
                  <span className="text-[#94a3b8] block mb-0.5">
                    {t('workouts.summaryModal.weekly')}
                  </span>
                  <span className="font-bold text-[#e2e8f0] inline-flex items-center gap-1 tabular-nums">
                    <Calendar className={`w-3.5 h-3.5 ${activePalette.previewAccentClass}`} />
                    {t('workouts.summaryModal.daysValue', {
                      count: routine.targetDays,
                    })}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-black/25 border border-white/[0.08]">
                  <span className="text-[#94a3b8] block mb-0.5">
                    {t('workouts.summaryModal.weeklyStreak')}
                  </span>
                  <span className={`font-bold inline-flex items-center gap-1 tabular-nums ${activePalette.previewAccentClass}`}>
                    <Flame className="w-3.5 h-3.5" />
                    {t('workouts.summaryModal.streakSessions', {
                      streak: weeklyStreak,
                      count: completedSessionsCount,
                    })}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider block mb-1.5">
                  {t('workouts.summaryModal.equipments')}
                </span>
                <p className="text-xs text-[#e2e8f0] leading-relaxed">
                  {(routine.equipments || []).join(' · ')}
                </p>
              </div>

              <div>
                <span className="text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider block mb-1.5">
                  {t('workouts.summaryModal.steps', {
                    count: routine.steps?.length || 0,
                  })}
                </span>
                <ol className="space-y-1 text-xs text-[#cbd5e1] list-decimal list-inside max-h-36 overflow-y-auto">
                  {routine.steps?.map((st, i) => (
                    <li key={i}>{st}</li>
                  ))}
                </ol>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => void handleCopyText()}
              className="px-3.5 py-2.5 rounded-lg bg-[#121416] border border-white/[0.12] hover:border-[#00ff66] text-xs font-semibold text-[#e2e8f0] inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#00ff66]" />
                  <span>{t('workouts.summaryModal.copied')}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#00ff66]" />
                  <span>{t('workouts.summaryModal.copyText')}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleCopyImage()}
              className="px-3.5 py-2.5 rounded-lg bg-[#121416] border border-white/[0.12] hover:border-[#00ff66] text-xs font-semibold text-[#e2e8f0] inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedImage ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#00ff66]" />
                  <span>Görsel Kopyalandı</span>
                </>
              ) : (
                <>
                  <ImageIcon className="w-3.5 h-3.5 text-[#00ff66]" />
                  <span>Görseli Kopyala</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={sharing}
              onClick={() => void handleShareNative()}
              className="px-4 py-2.5 rounded-lg bg-[#121416] border border-[#38bdf8]/40 text-[#38bdf8] hover:bg-[#38bdf8]/10 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Story / PNG Paylaş</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              className="px-5 py-2.5 rounded-lg bg-[#00ff66] text-[#121416] hover:bg-[#10b981] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {format === 'story' ? 'Story PNG İndir' : 'Kare PNG İndir'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
