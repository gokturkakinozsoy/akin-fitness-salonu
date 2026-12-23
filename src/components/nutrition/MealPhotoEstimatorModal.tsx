import React, { useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  Camera,
  Check,
  Loader2,
  Plus,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type {
  AiMealPhotoEstimate,
  DietaryFilterTag,
  MealType,
} from '../../types/fitness';
import type { AddMealLogInput } from '../../hooks/useNutritionData';
import { compressImageFileForUpload } from '../../utils/imageCompression';
import { estimateMealFromPhoto } from '../../services/nutritionAiService';
import { MEAL_TYPES } from '../../utils/nutritionHelpers';

interface MealPhotoEstimatorModalProps {
  isOpen: boolean;
  user: User;
  selectedDate: string;
  dietaryTags: DietaryFilterTag[];
  allergyNotes: string;
  saving: boolean;
  onClose: () => void;
  onSaveMeal: (input: AddMealLogInput) => Promise<boolean>;
  onPrefillForm: (input: AddMealLogInput) => void;
}

const CONFIDENCE_LABEL: Record<
  AiMealPhotoEstimate['confidence'],
  { label: string; color: string }
> = {
  yüksek: { label: 'Yüksek Güven', color: 'text-[#00ff66]' },
  orta: { label: 'Orta Güven', color: 'text-amber-300' },
  düşük: { label: 'Tahmini (Kontrol Edin)', color: 'text-rose-300' },
};

export default function MealPhotoEstimatorModal({
  isOpen,
  user,
  selectedDate,
  dietaryTags,
  allergyNotes,
  saving,
  onClose,
  onSaveMeal,
  onPrefillForm,
}: MealPhotoEstimatorModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [compressedPayload, setCompressedPayload] = useState<{
    imageBase64: string;
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  } | null>(null);
  const [mealHint, setMealHint] = useState('');
  const [mealTypeOverride, setMealTypeOverride] = useState<MealType | ''>('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [estimate, setEstimate] = useState<AiMealPhotoEstimate | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setEstimate(null);
    setSavedNotice(false);
    try {
      const compressed = await compressImageFileForUpload(file, {
        maxDimension: 1024,
        quality: 0.78,
      });
      setPreviewUrl(compressed.dataUrl);
      setCompressedPayload({
        imageBase64: compressed.base64,
        mimeType: compressed.mimeType,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Fotoğraf işlenemedi.'
      );
    }
  };

  const handleAnalyze = async () => {
    if (!compressedPayload) {
      setError('Lütfen önce bir öğün fotoğrafı seçin.');
      return;
    }
    setAnalyzing(true);
    setError('');
    setEstimate(null);
    try {
      const result = await estimateMealFromPhoto({
        user,
        imageBase64: compressedPayload.imageBase64,
        mimeType: compressedPayload.mimeType,
        extraNote: mealHint.trim() || undefined,
        dietaryTags,
        allergyNotes: allergyNotes.trim() || undefined,
      });
      setEstimate(result.estimate);
      setMealTypeOverride(result.estimate.mealType);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Fotoğraf analizi sırasında bir hata oluştu.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const buildMealInput = (): AddMealLogInput | null => {
    if (!estimate) return null;
    return {
      mealType: (mealTypeOverride || estimate.mealType) as MealType,
      foodName: estimate.foodName,
      portionLabel: estimate.portionLabel,
      calories: estimate.calories,
      proteinG: estimate.proteinG,
      carbsG: estimate.carbsG,
      fatG: estimate.fatG,
      loggedDate: selectedDate,
      notes: `AI Fotoğraf Tahmini (${estimate.confidence})${
        estimate.fiberG ? ` · Lif: ${estimate.fiberG}g` : ''
      }`,
    };
  };

  const handleDirectAdd = async () => {
    const input = buildMealInput();
    if (!input) return;
    const ok = await onSaveMeal(input);
    if (ok) {
      setSavedNotice(true);
      setTimeout(() => {
        setSavedNotice(false);
        onClose();
      }, 650);
    }
  };

  const handleFillForm = () => {
    const input = buildMealInput();
    if (!input) return;
    onPrefillForm(input);
    onClose();
  };

  const handleReset = () => {
    setPreviewUrl('');
    setCompressedPayload(null);
    setEstimate(null);
    setError('');
    setMealHint('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="meal-photo-modal-title"
    >
      <div className="w-full max-w-2xl bg-[#16191c] border border-white/12 rounded-2xl shadow-2xl overflow-hidden my-auto">
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Camera className="w-5 h-5 text-[#00ff66]" />
            <div>
              <h2
                id="meal-photo-modal-title"
                className="text-base font-semibold text-[#e2e8f0]"
              >
                Öğün Fotoğrafından AI Kalori Tahmini
              </h2>
              <p className="text-xs text-[#94a3b8]">
                Tabak fotoğrafını yükleyin; porsiyon, kalori ve makrolar otomatik tahmin edilsin.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-2 rounded-lg text-[#94a3b8] hover:text-[#e2e8f0] hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />

          {!previewUrl ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-10 px-6 rounded-xl border border-dashed border-white/20 bg-[#121416] hover:border-[#00ff66]/60 hover:bg-[#00ff66]/[0.03] transition-colors flex flex-col items-center justify-center gap-2.5 cursor-pointer"
            >
              <Upload className="w-7 h-7 text-[#00ff66]" />
              <span className="text-sm font-semibold text-[#e2e8f0]">
                Öğün Fotoğrafı Çek veya Yükle
              </span>
              <span className="text-xs text-[#94a3b8] text-center max-w-sm">
                JPG, PNG veya WebP · Görsel analiz öncesi cihazınızda sıkıştırılır, sunucuda saklanmaz.
              </span>
            </button>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
              <div className="sm:col-span-5 relative rounded-xl overflow-hidden border border-white/10 bg-[#121416]">
                <img
                  src={previewUrl}
                  alt="Yüklenen öğün önizlemesi"
                  className="w-full h-48 object-cover"
                />
                <button
                  type="button"
                  onClick={handleReset}
                  className="absolute top-2 right-2 px-2.5 py-1 rounded-md bg-black/75 text-[11px] font-medium text-[#e2e8f0] hover:text-[#00ff66] transition-colors cursor-pointer"
                >
                  Değiştir
                </button>
              </div>

              <div className="sm:col-span-7 space-y-3">
                <div>
                  <label className="block text-xs text-[#94a3b8] mb-1">
                    Ek Porsiyon / İçerik İpucu (Opsiyonel)
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    placeholder="Örn: Zeytinyağlı, 150g tavuk göğsü, şekersiz sos..."
                    value={mealHint}
                    onChange={(e) => setMealHint(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/10 text-sm text-[#e2e8f0] placeholder:text-[#64748b] focus:outline-none focus:border-[#00ff66]"
                  />
                </div>

                {(dietaryTags.length > 0 || allergyNotes.trim()) && (
                  <p className="text-[11px] text-[#94a3b8]">
                    Aktif alerji/diyet filtreniz AI analizinde otomatik kontrol edilir
                    {allergyNotes.trim() ? ` (${allergyNotes.trim()})` : ''}.
                  </p>
                )}

                <button
                  type="button"
                  disabled={analyzing}
                  onClick={() => void handleAnalyze()}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#00ff66] text-[#121416] text-sm font-semibold hover:bg-[#10b981] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Fotoğraf Analiz Ediliyor...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>AI ile Kalori & Makro Tahmin Et</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {estimate && (
            <div className="rounded-xl bg-[#121416] border border-white/10 p-4 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-[#e2e8f0]">
                    {estimate.foodName}
                  </h3>
                  <p className="text-xs text-[#94a3b8] mt-0.5">
                    {estimate.portionLabel}
                    {estimate.fiberG ? ` · Lif: ${estimate.fiberG} g` : ''}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold ${CONFIDENCE_LABEL[estimate.confidence].color}`}
                >
                  {CONFIDENCE_LABEL[estimate.confidence].label}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center border-y border-white/[0.08] py-3 tabular-nums">
                <div>
                  <p className="text-[11px] text-[#94a3b8]">Kalori</p>
                  <p className="text-base font-bold text-[#00ff66]">
                    {estimate.calories} kcal
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#94a3b8]">Protein</p>
                  <p className="text-base font-bold text-[#e2e8f0]">
                    {estimate.proteinG} g
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#94a3b8]">Karb</p>
                  <p className="text-base font-bold text-cyan-300">
                    {estimate.carbsG} g
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#94a3b8]">Yağ</p>
                  <p className="text-base font-bold text-amber-300">
                    {estimate.fatG} g
                  </p>
                </div>
              </div>

              {estimate.allergyWarnings.length > 0 && (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/35 text-xs text-amber-200 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>Alerji / Diyet Uyarısı</span>
                  </div>
                  <ul className="list-disc pl-5 space-y-0.5 text-amber-100/90">
                    {estimate.allergyWarnings.map((warn, i) => (
                      <li key={i}>{warn}</li>
                    ))}
                  </ul>
                </div>
              )}

              {estimate.detectedIngredients.length > 0 && (
                <div>
                  <p className="text-[11px] text-[#94a3b8] mb-1">
                    Tespit Edilen Bileşenler
                  </p>
                  <p className="text-xs text-[#cbd5e1]">
                    {estimate.detectedIngredients.join(' · ')}
                  </p>
                </div>
              )}

              {estimate.coachNote && (
                <p className="text-xs text-[#94a3b8] leading-relaxed">
                  {estimate.coachNote}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-[#94a3b8]">Öğün:</span>
                  <select
                    value={mealTypeOverride || estimate.mealType}
                    onChange={(e) =>
                      setMealTypeOverride(e.target.value as MealType)
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0] focus:outline-none focus:border-[#00ff66]"
                  >
                    {MEAL_TYPES.map((mt) => (
                      <option key={mt} value={mt}>
                        {mt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleFillForm}
                    className="px-3.5 py-2 rounded-lg bg-[#1a1d20] border border-white/12 text-xs font-semibold text-[#e2e8f0] hover:border-[#00ff66] transition-colors cursor-pointer"
                  >
                    Formda Düzenle
                  </button>
                  <button
                    type="button"
                    disabled={saving || savedNotice}
                    onClick={() => void handleDirectAdd()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-semibold hover:bg-[#10b981] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {savedNotice ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Eklendi</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Günlüğe Ekle</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
