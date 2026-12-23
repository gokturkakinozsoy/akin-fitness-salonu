import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Activity,
  Camera,
  Check,
  Columns2,
  FileSpreadsheet,
  Footprints,
  HeartPulse,
  Image as ImageIcon,
  Loader2,
  Lock,
  Moon,
  Plus,
  ScanLine,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  BodyMeasurementDoc,
  BodyMeasurementSource,
  HealthActivitySource,
  ProgressPhotoDoc,
  ProgressPhotoPose,
} from '../../types/fitness';
import { useBodyAnalysisData } from '../../hooks/useBodyAnalysisData';
import { compressImageFileForUpload } from '../../utils/imageCompression';
import { scanInbodyFromPhoto } from '../../services/nutritionAiService';
import {
  parseHealthKitOrGoogleFitExport,
  parseInbodyCsvOrJson,
} from '../../utils/bodyHealthImporters';
import { loadProgressPhotoDataUrl } from '../../utils/progressPhotoStorage';
import { getTurkeyDateStr } from '../../utils/membershipHelpers';
import { EmptyStateCard } from '../common/StateFeedback';

interface BodyAnalysisHubSectionProps {
  user: User;
  profileWeightKg?: number;
}

type HubTab = 'inbody' | 'photos' | 'health';

const SOURCE_LABELS: Record<BodyMeasurementSource, string> = {
  inbody_photo: 'InBody AI Tarama',
  inbody_csv: 'InBody Dosya',
  tanita_csv: 'Tanita Dosya',
  smart_scale: 'Akıllı Tartı',
  manual: 'Manuel',
};

const HEALTH_SOURCE_LABELS: Record<HealthActivitySource, string> = {
  apple_health: 'Apple Health',
  google_fit: 'Google Fit',
  health_connect: 'Health Connect',
  manual: 'Manuel',
};

const POSES: ProgressPhotoPose[] = ['Ön', 'Yan', 'Arka'];

function formatDelta(
  current: number | undefined,
  prev: number | undefined,
  unit: string
): string | null {
  if (current === undefined || prev === undefined) return null;
  const diff = Number((current - prev).toFixed(1));
  if (diff === 0) return `0 ${unit}`;
  return `${diff > 0 ? '+' : ''}${diff} ${unit}`;
}

export default function BodyAnalysisHubSection({
  user,
  profileWeightKg,
}: BodyAnalysisHubSectionProps) {
  const todayStr = useMemo(() => getTurkeyDateStr(), []);
  const {
    measurements,
    progressPhotos,
    healthLogs,
    healthSummary,
    loading,
    saving,
    busyId,
    error,
    addBodyMeasurement,
    importBodyMeasurements,
    deleteBodyMeasurement,
    addProgressPhoto,
    deleteProgressPhoto,
    upsertHealthActivity,
    importHealthActivityLogs,
  } = useBodyAnalysisData(user);

  const [activeTab, setActiveTab] = useState<HubTab>('inbody');
  const [statusMessage, setStatusMessage] = useState('');
  const [localError, setLocalError] = useState('');

  // --- InBody state ---
  const inbodyPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const inbodyFileInputRef = useRef<HTMLInputElement | null>(null);
  const [inbodyScanning, setInbodyScanning] = useState(false);
  const [showManualForm, setShowManualForm] = useState(false);
  const [bmDate, setBmDate] = useState(todayStr);
  const [bmSource, setBmSource] = useState<BodyMeasurementSource>('manual');
  const [bmDevice, setBmDevice] = useState('');
  const [bmWeight, setBmWeight] = useState(
    profileWeightKg ? String(profileWeightKg) : ''
  );
  const [bmBodyFat, setBmBodyFat] = useState('');
  const [bmMuscle, setBmMuscle] = useState('');
  const [bmWater, setBmWater] = useState('');
  const [bmVisceral, setBmVisceral] = useState('');
  const [bmBmr, setBmBmr] = useState('');
  const [bmScore, setBmScore] = useState('');
  const [bmWaist, setBmWaist] = useState('');
  const [bmNotes, setBmNotes] = useState('');

  // --- Progress Photos state ---
  const progressPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const [poseFilter, setPoseFilter] = useState<ProgressPhotoPose | 'Tümü'>('Tümü');
  const [photoDate, setPhotoDate] = useState(todayStr);
  const [photoPose, setPhotoPose] = useState<ProgressPhotoPose>('Ön');
  const [photoWeight, setPhotoWeight] = useState(
    profileWeightKg ? String(profileWeightKg) : ''
  );
  const [photoFat, setPhotoFat] = useState('');
  const [photoNote, setPhotoNote] = useState('');
  const [pendingPhotoUrl, setPendingPhotoUrl] = useState('');
  const [photoDataMap, setPhotoDataMap] = useState<Record<string, string>>({});
  const [beforeId, setBeforeId] = useState('');
  const [afterId, setAfterId] = useState('');
  const [compareMode, setCompareMode] = useState<'slider' | 'side'>('slider');
  const [sliderPct, setSliderPct] = useState(50);

  // --- HealthKit / Google Fit state ---
  const appleHealthInputRef = useRef<HTMLInputElement | null>(null);
  const googleFitInputRef = useRef<HTMLInputElement | null>(null);
  const [hDate, setHDate] = useState(todayStr);
  const [hSource, setHSource] = useState<HealthActivitySource>('apple_health');
  const [hSteps, setHSteps] = useState('8500');
  const [hSleep, setHSleep] = useState('7.5');
  const [hSleepQuality, setHSleepQuality] = useState('4');
  const [hCalories, setHCalories] = useState('420');
  const [hRestingHr, setHRestingHr] = useState('62');

  const notify = (msg: string) => {
    setLocalError('');
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? '' : prev));
    }, 3500);
  };

  // Load on-device photo URLs from IndexedDB
  useEffect(() => {
    let active = true;
    const loadAll = async () => {
      const next: Record<string, string> = {};
      for (const p of progressPhotos) {
        const url = await loadProgressPhotoDataUrl(p.localPhotoKey);
        if (url) next[p.id] = url;
      }
      if (active) setPhotoDataMap(next);
    };
    if (progressPhotos.length > 0) {
      void loadAll();
    } else {
      setPhotoDataMap({});
    }
    return () => {
      active = false;
    };
  }, [progressPhotos]);

  const filteredPhotos = useMemo(() => {
    if (poseFilter === 'Tümü') return progressPhotos;
    return progressPhotos.filter((p) => p.pose === poseFilter);
  }, [progressPhotos, poseFilter]);

  useEffect(() => {
    if (filteredPhotos.length >= 2) {
      const oldest = filteredPhotos[filteredPhotos.length - 1];
      const newest = filteredPhotos[0];
      setBeforeId((prev) =>
        filteredPhotos.some((p) => p.id === prev) ? prev : oldest.id
      );
      setAfterId((prev) =>
        filteredPhotos.some((p) => p.id === prev) ? prev : newest.id
      );
    } else if (filteredPhotos.length === 1) {
      setBeforeId(filteredPhotos[0].id);
      setAfterId(filteredPhotos[0].id);
    } else {
      setBeforeId('');
      setAfterId('');
    }
  }, [filteredPhotos]);

  const latestMeasurement: BodyMeasurementDoc | null = measurements[0] ?? null;
  const previousMeasurement: BodyMeasurementDoc | null = measurements[1] ?? null;

  // --- Handlers: InBody ---
  const handleScanInbodyPhoto = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLocalError('');
    setInbodyScanning(true);
    try {
      const compressed = await compressImageFileForUpload(file, {
        maxDimension: 1280,
        quality: 0.82,
      });
      const res = await scanInbodyFromPhoto({
        user,
        imageBase64: compressed.base64,
        mimeType: compressed.mimeType,
      });
      const s = res.scan;
      setBmDate(s.measuredDate || todayStr);
      setBmSource('inbody_photo');
      setBmDevice(s.deviceModel || 'InBody');
      setBmWeight(s.weightKg ? String(s.weightKg) : '');
      setBmBodyFat(s.bodyFatPct !== undefined ? String(s.bodyFatPct) : '');
      setBmMuscle(
        s.skeletalMuscleKg !== undefined ? String(s.skeletalMuscleKg) : ''
      );
      setBmWater(s.bodyWaterPct !== undefined ? String(s.bodyWaterPct) : '');
      setBmVisceral(
        s.visceralFatLevel !== undefined ? String(s.visceralFatLevel) : ''
      );
      setBmBmr(s.bmrKcal !== undefined ? String(s.bmrKcal) : '');
      setBmScore(s.inbodyScore !== undefined ? String(s.inbodyScore) : '');
      setBmNotes(s.summaryNote || 'InBody çıktısından AI ile okundu.');
      setShowManualForm(true);
      notify(
        `InBody değerleri AI ile okundu (${s.confidence} güven). Kontrol edip kaydedebilirsiniz.`
      );
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'InBody fotoğrafı okunurken hata oluştu.'
      );
    } finally {
      setInbodyScanning(false);
      if (inbodyPhotoInputRef.current) inbodyPhotoInputRef.current.value = '';
    }
  };

  const handleImportInbodyFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLocalError('');
    try {
      const text = await file.text();
      const parsed = parseInbodyCsvOrJson(text, todayStr);
      if (parsed.length === 0) {
        setLocalError(
          'Dosyada geçerli InBody/Tanita ölçümü bulunamadı. Kilo (weight/kilo) sütunu gereklidir.'
        );
        return;
      }
      const importedCount = await importBodyMeasurements(parsed);
      if (importedCount > 0) {
        notify(`${importedCount} adet vücut kompozisyonu ölçümü içe aktarıldı.`);
      }
    } catch {
      setLocalError('Dosya okunamadı.');
    } finally {
      if (inbodyFileInputRef.current) inbodyFileInputRef.current.value = '';
    }
  };

  const handleSaveManualMeasurement = async (e: React.FormEvent) => {
    e.preventDefault();
    const weight = Number(bmWeight);
    if (!Number.isFinite(weight) || weight < 25 || weight > 300) {
      setLocalError('Lütfen 25–300 kg arasında geçerli bir ağırlık girin.');
      return;
    }
    const ok = await addBodyMeasurement({
      measuredDate: bmDate || todayStr,
      source: bmSource,
      deviceModel: bmDevice.trim() || undefined,
      weightKg: weight,
      bodyFatPct: bmBodyFat ? Number(bmBodyFat) : undefined,
      skeletalMuscleKg: bmMuscle ? Number(bmMuscle) : undefined,
      bodyWaterPct: bmWater ? Number(bmWater) : undefined,
      visceralFatLevel: bmVisceral ? Number(bmVisceral) : undefined,
      bmrKcal: bmBmr ? Number(bmBmr) : undefined,
      inbodyScore: bmScore ? Number(bmScore) : undefined,
      waistCm: bmWaist ? Number(bmWaist) : undefined,
      notes: bmNotes.trim() || undefined,
    });
    if (ok) {
      setShowManualForm(false);
      setBmNotes('');
      notify('Vücut analizi ölçümü kaydedildi.');
    }
  };

  // --- Handlers: Progress Photos ---
  const handleSelectProgressPhoto = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLocalError('');
    try {
      const compressed = await compressImageFileForUpload(file, {
        maxDimension: 1080,
        quality: 0.78,
      });
      setPendingPhotoUrl(compressed.dataUrl);
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Fotoğraf sıkıştırılamadı.'
      );
    } finally {
      if (progressPhotoInputRef.current) progressPhotoInputRef.current.value = '';
    }
  };

  const handleSaveProgressPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingPhotoUrl) {
      setLocalError('Lütfen önce bir gelişim fotoğrafı seçin.');
      return;
    }
    const ok = await addProgressPhoto({
      takenDate: photoDate || todayStr,
      pose: photoPose,
      dataUrl: pendingPhotoUrl,
      weightKg: photoWeight ? Number(photoWeight) : undefined,
      bodyFatPct: photoFat ? Number(photoFat) : undefined,
      note: photoNote.trim() || undefined,
    });
    if (ok) {
      setPendingPhotoUrl('');
      setPhotoNote('');
      notify('Gelişim fotoğrafı cihazınıza güvenle kaydedildi.');
    }
  };

  // --- Handlers: HealthKit / Google Fit ---
  const handleImportHealthFile = async (
    e: React.ChangeEvent<HTMLInputElement>,
    sourceHint: HealthActivitySource
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLocalError('');
    try {
      const text = await file.text();
      const records = parseHealthKitOrGoogleFitExport(text, sourceHint);
      if (records.length === 0) {
        setLocalError(
          'Dosyada geçerli adım veya uyku kaydı bulunamadı. Apple Health export.xml ya da Google Fit CSV/JSON yükleyin.'
        );
        return;
      }
      const count = await importHealthActivityLogs(records);
      if (count > 0) {
        notify(
          `${HEALTH_SOURCE_LABELS[sourceHint]} dosyasından ${count} günlük adım ve uyku verisi aktarıldı.`
        );
      }
    } catch {
      setLocalError('Sağlık dışa aktarım dosyası okunamadı.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveDailyHealth = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await upsertHealthActivity({
      date: hDate || todayStr,
      source: hSource,
      steps: Math.max(0, Number(hSteps) || 0),
      sleepHours: hSleep ? Number(hSleep) : undefined,
      sleepQuality: hSleepQuality ? Number(hSleepQuality) : undefined,
      activeCalories: hCalories ? Number(hCalories) : undefined,
      restingHeartRate: hRestingHr ? Number(hRestingHr) : undefined,
    });
    if (ok) {
      notify('Günlük adım ve uyku kaydı güncellendi.');
    }
  };

  const beforePhoto: ProgressPhotoDoc | undefined = filteredPhotos.find(
    (p) => p.id === beforeId
  );
  const afterPhoto: ProgressPhotoDoc | undefined = filteredPhotos.find(
    (p) => p.id === afterId
  );
  const beforeUrl = beforePhoto ? photoDataMap[beforePhoto.id] : undefined;
  const afterUrl = afterPhoto ? photoDataMap[afterPhoto.id] : undefined;

  const recent7Chronological = useMemo(
    () => [...healthSummary.recent7].reverse(),
    [healthSummary.recent7]
  );
  const maxSteps = Math.max(
    10000,
    ...recent7Chronological.map((d) => d.steps)
  );

  return (
    <section
      id="vucut-analizi"
      className="my-8 bg-[#16191c] border border-white/10 rounded-2xl p-5 sm:p-6 space-y-5"
    >
      {/* Üst Başlık ve Sekme Çubuğu */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <p className="text-xs font-medium text-[#00ff66] mb-1 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5" />
            <span>VÜCUT ANALİZİ VE SAĞLIK ENTEGRASYONU</span>
          </p>
          <h2 className="font-display text-2xl font-bold text-[#e2e8f0] tracking-wide">
            InBody, Fotoğraflı Gelişim & Sağlık Verileri
          </h2>
          <p className="text-xs text-[#94a3b8] mt-1">
            Cihaz ölçümlerinizi, görsel öncesi/sonrası değişiminizi ve Apple Health / Google Fit adım-uyku trendlerinizi tek merkezde takip edin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#121416] border border-white/10 shrink-0 self-start">
          <button
            type="button"
            onClick={() => setActiveTab('inbody')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'inbody'
                ? 'bg-[#00ff66] text-[#121416]'
                : 'text-[#94a3b8] hover:text-[#e2e8f0]'
            }`}
          >
            <ScanLine className="w-3.5 h-3.5" />
            <span>InBody ({measurements.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('photos')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'photos'
                ? 'bg-[#00ff66] text-[#121416]'
                : 'text-[#94a3b8] hover:text-[#e2e8f0]'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Fotoğraflı Gelişim ({progressPhotos.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('health')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'health'
                ? 'bg-[#00ff66] text-[#121416]'
                : 'text-[#94a3b8] hover:text-[#e2e8f0]'
            }`}
          >
            <Footprints className="w-3.5 h-3.5" />
            <span>HealthKit / Google Fit</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="p-3 rounded-lg bg-[#00ff66]/10 border border-[#00ff66]/35 text-xs text-[#00ff66] flex items-center gap-2"
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {(localError || error) && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300"
        >
          {localError || error}
        </div>
      )}

      {/* ==================== TAB 1: INBODY & KOMPOZİSYON ==================== */}
      {activeTab === 'inbody' && (
        <div className="space-y-5">
          {/* Aksiyon Çubuğu */}
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={inbodyPhotoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={(e) => void handleScanInbodyPhoto(e)}
              className="hidden"
            />
            <input
              ref={inbodyFileInputRef}
              type="file"
              accept=".csv,.json,.txt"
              onChange={(e) => void handleImportInbodyFile(e)}
              className="hidden"
            />

            <button
              type="button"
              disabled={inbodyScanning || saving}
              onClick={() => inbodyPhotoInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-semibold hover:bg-[#10b981] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {inbodyScanning ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Camera className="w-4 h-4" />
              )}
              <span>
                {inbodyScanning
                  ? 'InBody Çıktısı Taranıyor...'
                  : 'InBody Çıktı Fotoğrafı Tara (AI)'}
              </span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => inbodyFileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#121416] border border-white/12 text-xs font-semibold text-[#e2e8f0] hover:border-[#00ff66]/50 hover:text-[#00ff66] transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#00ff66]" />
              <span>InBody / Tanita CSV-JSON İçe Aktar</span>
            </button>

            <button
              type="button"
              onClick={() => setShowManualForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#121416] border border-white/12 text-xs font-semibold text-[#cbd5e1] hover:border-white/25 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showManualForm ? 'Formu Kapat' : 'Manuel Ölçüm Ekle'}</span>
            </button>
          </div>

          {/* Son Ölçüm KPI Şeridi */}
          {latestMeasurement && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 tabular-nums">
              {[
                {
                  label: 'Kilo',
                  value: `${latestMeasurement.weightKg} kg`,
                  delta: formatDelta(
                    latestMeasurement.weightKg,
                    previousMeasurement?.weightKg,
                    'kg'
                  ),
                },
                {
                  label: 'Vücut Yağı',
                  value:
                    latestMeasurement.bodyFatPct !== undefined
                      ? `%${latestMeasurement.bodyFatPct}`
                      : '—',
                  delta: formatDelta(
                    latestMeasurement.bodyFatPct,
                    previousMeasurement?.bodyFatPct,
                    '%'
                  ),
                },
                {
                  label: 'İskelet Kası',
                  value:
                    latestMeasurement.skeletalMuscleKg !== undefined
                      ? `${latestMeasurement.skeletalMuscleKg} kg`
                      : '—',
                  delta: formatDelta(
                    latestMeasurement.skeletalMuscleKg,
                    previousMeasurement?.skeletalMuscleKg,
                    'kg'
                  ),
                },
                {
                  label: 'İç Organ Yağı',
                  value:
                    latestMeasurement.visceralFatLevel !== undefined
                      ? `Sev. ${latestMeasurement.visceralFatLevel}`
                      : '—',
                  delta: formatDelta(
                    latestMeasurement.visceralFatLevel,
                    previousMeasurement?.visceralFatLevel,
                    ''
                  ),
                },
                {
                  label: 'Bazal Met. (BMR)',
                  value:
                    latestMeasurement.bmrKcal !== undefined
                      ? `${latestMeasurement.bmrKcal} kcal`
                      : '—',
                  delta: null,
                },
                {
                  label: 'InBody Skoru',
                  value:
                    latestMeasurement.inbodyScore !== undefined
                      ? `${latestMeasurement.inbodyScore}/100`
                      : '—',
                  delta: formatDelta(
                    latestMeasurement.inbodyScore,
                    previousMeasurement?.inbodyScore,
                    'p'
                  ),
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-[#121416] border border-white/[0.08] rounded-xl p-3.5"
                >
                  <p className="text-[11px] text-[#94a3b8]">{stat.label}</p>
                  <p className="text-lg font-bold text-[#e2e8f0] mt-1">
                    {stat.value}
                  </p>
                  {stat.delta && (
                    <p className="text-[11px] text-[#00ff66] mt-0.5">
                      {stat.delta}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Manuel / AI Doğrulama Formu */}
          {showManualForm && (
            <form
              onSubmit={(e) => void handleSaveManualMeasurement(e)}
              className="bg-[#121416] border border-white/10 rounded-xl p-4 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#e2e8f0]">
                  Vücut Kompozisyonu Ölçümü Kaydet
                </h3>
                <span className="text-[11px] text-[#94a3b8]">
                  Kaynak: {SOURCE_LABELS[bmSource]}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] text-[#94a3b8] mb-1">
                    Ölçüm Tarihi
                  </label>
                  <input
                    type="date"
                    max={todayStr}
                    value={bmDate}
                    onChange={(e) => setBmDate(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#94a3b8] mb-1">
                    Ağırlık (kg) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    min={25}
                    max={300}
                    placeholder="76.4"
                    value={bmWeight}
                    onChange={(e) => setBmWeight(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#94a3b8] mb-1">
                    Yağ Oranı (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={2}
                    max={70}
                    placeholder="16.5"
                    value={bmBodyFat}
                    onChange={(e) => setBmBodyFat(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#94a3b8] mb-1">
                    İskelet Kası (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={5}
                    max={120}
                    placeholder="36.2"
                    value={bmMuscle}
                    onChange={(e) => setBmMuscle(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#94a3b8] mb-1">
                    Vücut Suyu (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={20}
                    max={85}
                    placeholder="59.4"
                    value={bmWater}
                    onChange={(e) => setBmWater(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#94a3b8] mb-1">
                    İç Organ Yağı (1–30)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    placeholder="6"
                    value={bmVisceral}
                    onChange={(e) => setBmVisceral(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#94a3b8] mb-1">
                    BMR (kcal)
                  </label>
                  <input
                    type="number"
                    min={700}
                    max={6000}
                    placeholder="1820"
                    value={bmBmr}
                    onChange={(e) => setBmBmr(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#94a3b8] mb-1">
                    InBody Skoru / Bel (cm)
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="number"
                      min={20}
                      max={120}
                      placeholder="Skor"
                      value={bmScore}
                      onChange={(e) => setBmScore(e.target.value)}
                      className="w-full px-2 py-2 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0] tabular-nums"
                    />
                    <input
                      type="number"
                      step="0.1"
                      min={40}
                      max={220}
                      placeholder="Bel"
                      value={bmWaist}
                      onChange={(e) => setBmWaist(e.target.value)}
                      className="w-full px-2 py-2 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0] tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  maxLength={240}
                  placeholder="Cihaz modeli veya ölçüm notu (Örn: InBody 270, sabah aç karnına)..."
                  value={bmNotes}
                  onChange={(e) => setBmNotes(e.target.value)}
                  className="flex-1 min-w-[220px] px-3 py-2 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0] placeholder:text-[#64748b]"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-semibold hover:bg-[#10b981] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {saving ? 'Kaydediliyor...' : 'Ölçümü Kaydet'}
                </button>
              </div>
            </form>
          )}

          {/* Ölçüm Geçmişi Tablosu */}
          {loading ? (
            <div className="h-28 rounded-xl bg-[#121416] animate-pulse" />
          ) : measurements.length === 0 ? (
            <EmptyStateCard
              compact
              icon={ScanLine}
              title="Henüz InBody veya vücut analizi ölçümü yok"
              description="InBody sonuç kağıdınızın fotoğrafını yapay zekâ ile taratabilir, CSV/JSON cihaz çıktısı aktarabilir veya manuel ölçüm girebilirsiniz."
            />
          ) : (
            <div className="bg-[#121416] border border-white/[0.08] rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[#94a3b8]">
                    <th className="py-2.5 px-3.5 font-medium">Tarih</th>
                    <th className="py-2.5 px-3.5 font-medium">Kaynak</th>
                    <th className="py-2.5 px-3.5 font-medium text-right">Kilo</th>
                    <th className="py-2.5 px-3.5 font-medium text-right">Yağ %</th>
                    <th className="py-2.5 px-3.5 font-medium text-right">Kas (kg)</th>
                    <th className="py-2.5 px-3.5 font-medium text-right">Viseral</th>
                    <th className="py-2.5 px-3.5 font-medium text-right">Skor</th>
                    <th className="py-2.5 px-3.5 font-medium text-right" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] tabular-nums">
                  {measurements.map((m) => (
                    <tr key={m.id} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 px-3.5 font-medium text-[#e2e8f0]">
                        {m.measuredDate}
                      </td>
                      <td className="py-2.5 px-3.5 text-[#94a3b8]">
                        {SOURCE_LABELS[m.source]}
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-semibold text-[#e2e8f0]">
                        {m.weightKg} kg
                      </td>
                      <td className="py-2.5 px-3.5 text-right text-amber-300">
                        {m.bodyFatPct !== undefined ? `%${m.bodyFatPct}` : '—'}
                      </td>
                      <td className="py-2.5 px-3.5 text-right text-[#00ff66]">
                        {m.skeletalMuscleKg !== undefined
                          ? `${m.skeletalMuscleKg} kg`
                          : '—'}
                      </td>
                      <td className="py-2.5 px-3.5 text-right text-[#cbd5e1]">
                        {m.visceralFatLevel ?? '—'}
                      </td>
                      <td className="py-2.5 px-3.5 text-right text-cyan-300">
                        {m.inbodyScore ?? '—'}
                      </td>
                      <td className="py-2.5 px-3.5 text-right">
                        <button
                          type="button"
                          disabled={busyId === m.id}
                          onClick={() => void deleteBodyMeasurement(m.id)}
                          aria-label="Ölçümü sil"
                          className="p-1.5 rounded-md text-[#94a3b8] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: FOTOĞRAFLI GELİŞİM KARŞILAŞTIRMASI ==================== */}
      {activeTab === 'photos' && (
        <div className="space-y-5">
          <div className="p-3 rounded-xl bg-[#121416] border border-white/[0.08] flex items-start gap-2.5 text-xs text-[#94a3b8]">
            <Lock className="w-4 h-4 text-[#00ff66] shrink-0 mt-0.5" />
            <p>
              <strong className="text-[#e2e8f0]">Gizlilik Öncelikli Depolama:</strong>{' '}
              Gelişim fotoğraflarınız buluta yüklenmez; yalnızca bu cihazda güvenli tarayıcı deposunda (IndexedDB) saklanır. Hesabınızda sadece tarih, poz ve ölçüm bilgileri tutulur.
            </p>
          </div>

          {/* Yeni Fotoğraf Ekleme Formu */}
          <form
            onSubmit={(e) => void handleSaveProgressPhoto(e)}
            className="bg-[#121416] border border-white/10 rounded-xl p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end"
          >
            <input
              ref={progressPhotoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleSelectProgressPhoto(e)}
              className="hidden"
            />
            <div className="lg:col-span-3">
              <button
                type="button"
                onClick={() => progressPhotoInputRef.current?.click()}
                className="w-full h-24 rounded-lg border border-dashed border-white/20 bg-[#16191c] hover:border-[#00ff66]/60 flex flex-col items-center justify-center gap-1.5 overflow-hidden cursor-pointer"
              >
                {pendingPhotoUrl ? (
                  <img
                    src={pendingPhotoUrl}
                    alt="Seçilen gelişim fotoğrafı"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <>
                    <Upload className="w-5 h-5 text-[#00ff66]" />
                    <span className="text-[11px] font-medium text-[#cbd5e1]">
                      Fotoğraf Seç
                    </span>
                  </>
                )}
              </button>
            </div>

            <div className="lg:col-span-9 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] text-[#94a3b8] mb-1">
                  Tarih
                </label>
                <input
                  type="date"
                  max={todayStr}
                  value={photoDate}
                  onChange={(e) => setPhotoDate(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#94a3b8] mb-1">
                  Poz
                </label>
                <select
                  value={photoPose}
                  onChange={(e) =>
                    setPhotoPose(e.target.value as ProgressPhotoPose)
                  }
                  className="w-full px-2.5 py-2 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0]"
                >
                  {POSES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#94a3b8] mb-1">
                  Kilo (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={25}
                  max={300}
                  placeholder="75.0"
                  value={photoWeight}
                  onChange={(e) => setPhotoWeight(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#94a3b8] mb-1">
                  Yağ %
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={2}
                  max={70}
                  placeholder="16.0"
                  value={photoFat}
                  onChange={(e) => setPhotoFat(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0] tabular-nums"
                />
              </div>
              <div className="col-span-2 sm:col-span-3">
                <input
                  type="text"
                  maxLength={200}
                  placeholder="Kısa not (Örn: 8. hafta definasyon kontrolü)..."
                  value={photoNote}
                  onChange={(e) => setPhotoNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0] placeholder:text-[#64748b]"
                />
              </div>
              <div>
                <button
                  type="submit"
                  disabled={saving || !pendingPhotoUrl}
                  className="w-full py-2 px-3 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-semibold hover:bg-[#10b981] disabled:opacity-45 transition-colors cursor-pointer"
                >
                  Kaydet
                </button>
              </div>
            </div>
          </form>

          {/* Önce / Sonra Karşılaştırma Alanı */}
          {progressPhotos.length === 0 ? (
            <EmptyStateCard
              compact
              icon={ImageIcon}
              title="Henüz gelişim fotoğrafı eklenmedi"
              description="En az 2 fotoğraf eklediğinizde sürgülü veya yan yana öncesi/sonrası karşılaştırma aktif olur."
            />
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#121416] border border-white/10">
                  {(['Tümü', ...POSES] as const).map((pose) => (
                    <button
                      key={pose}
                      type="button"
                      onClick={() => setPoseFilter(pose)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                        poseFilter === pose
                          ? 'bg-[#00ff66] text-[#121416] font-semibold'
                          : 'text-[#94a3b8] hover:text-[#e2e8f0]'
                      }`}
                    >
                      {pose}
                    </button>
                  ))}
                </div>

                {filteredPhotos.length >= 2 && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <select
                      aria-label="Önce fotoğrafı"
                      value={beforeId}
                      onChange={(e) => setBeforeId(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#121416] border border-white/10 text-[#e2e8f0]"
                    >
                      {filteredPhotos.map((p) => (
                        <option key={p.id} value={p.id}>
                          Önce: {p.takenDate} ({p.pose}
                          {p.weightKg ? ` · ${p.weightKg}kg` : ''})
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Sonra fotoğrafı"
                      value={afterId}
                      onChange={(e) => setAfterId(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#121416] border border-white/10 text-[#e2e8f0]"
                    >
                      {filteredPhotos.map((p) => (
                        <option key={p.id} value={p.id}>
                          Sonra: {p.takenDate} ({p.pose}
                          {p.weightKg ? ` · ${p.weightKg}kg` : ''})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        setCompareMode((m) => (m === 'slider' ? 'side' : 'slider'))
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#121416] border border-white/12 text-[#cbd5e1] hover:text-[#00ff66] cursor-pointer"
                    >
                      {compareMode === 'slider' ? (
                        <>
                          <Columns2 className="w-3.5 h-3.5" />
                          <span>Yan Yana</span>
                        </>
                      ) : (
                        <>
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          <span>Sürgülü</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {beforePhoto && afterPhoto && beforeUrl && afterUrl && (
                <div className="bg-[#121416] border border-white/10 rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                    <span className="text-[#94a3b8]">
                      Önce: <strong className="text-[#e2e8f0]">{beforePhoto.takenDate}</strong>
                      {beforePhoto.weightKg ? ` (${beforePhoto.weightKg} kg)` : ''}
                    </span>
                    {beforePhoto.weightKg && afterPhoto.weightKg && (
                      <span className="font-semibold text-[#00ff66]">
                        Değişim:{' '}
                        {formatDelta(
                          afterPhoto.weightKg,
                          beforePhoto.weightKg,
                          'kg'
                        )}
                        {beforePhoto.bodyFatPct && afterPhoto.bodyFatPct
                          ? ` · Yağ ${formatDelta(afterPhoto.bodyFatPct, beforePhoto.bodyFatPct, '%')}`
                          : ''}
                      </span>
                    )}
                    <span className="text-[#94a3b8]">
                      Sonra: <strong className="text-[#e2e8f0]">{afterPhoto.takenDate}</strong>
                      {afterPhoto.weightKg ? ` (${afterPhoto.weightKg} kg)` : ''}
                    </span>
                  </div>

                  {compareMode === 'slider' ? (
                    <div className="space-y-2.5">
                      <div className="relative w-full max-w-lg mx-auto aspect-[3/4] rounded-xl overflow-hidden bg-black border border-white/10 select-none">
                        <img
                          src={afterUrl}
                          alt="Sonra gelişim fotoğrafı"
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                        <div
                          className="absolute inset-0 overflow-hidden"
                          style={{
                            clipPath: `inset(0 ${100 - sliderPct}% 0 0)`,
                          }}
                        >
                          <img
                            src={beforeUrl}
                            alt="Önce gelişim fotoğrafı"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div
                          className="absolute inset-y-0 w-0.5 bg-[#00ff66] pointer-events-none"
                          style={{ left: `${sliderPct}%` }}
                        />
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/70 text-[11px] font-semibold text-[#e2e8f0]">
                          Önce · {beforePhoto.takenDate}
                        </span>
                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-black/70 text-[11px] font-semibold text-[#00ff66]">
                          Sonra · {afterPhoto.takenDate}
                        </span>
                      </div>
                      <div className="max-w-lg mx-auto flex items-center gap-3">
                        <span className="text-[11px] text-[#94a3b8]">Önce</span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={sliderPct}
                          aria-label="Önce sonra karşılaştırma sürgüsü"
                          onChange={(e) => setSliderPct(Number(e.target.value))}
                          className="flex-1 accent-[#00ff66] cursor-pointer"
                        />
                        <span className="text-[11px] text-[#00ff66]">Sonra</span>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <figure className="space-y-1.5">
                        <img
                          src={beforeUrl}
                          alt="Önce"
                          className="w-full aspect-[3/4] object-cover rounded-xl border border-white/10"
                        />
                        <figcaption className="text-xs text-[#94a3b8] text-center tabular-nums">
                          Önce · {beforePhoto.takenDate} ({beforePhoto.pose})
                        </figcaption>
                      </figure>
                      <figure className="space-y-1.5">
                        <img
                          src={afterUrl}
                          alt="Sonra"
                          className="w-full aspect-[3/4] object-cover rounded-xl border border-[#00ff66]/40"
                        />
                        <figcaption className="text-xs text-[#00ff66] text-center tabular-nums">
                          Sonra · {afterPhoto.takenDate} ({afterPhoto.pose})
                        </figcaption>
                      </figure>
                    </div>
                  )}
                </div>
              )}

              {/* Kayıtlı Fotoğraflar Şeridi */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                {filteredPhotos.map((p) => {
                  const thumb = photoDataMap[p.id];
                  return (
                    <div
                      key={p.id}
                      className="bg-[#121416] border border-white/[0.08] rounded-xl overflow-hidden flex flex-col"
                    >
                      <div className="aspect-[3/4] bg-black/40 flex items-center justify-center overflow-hidden">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={`${p.takenDate} ${p.pose}`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[10px] text-[#64748b] text-center px-2">
                            Başka cihazda kaydedildi
                          </span>
                        )}
                      </div>
                      <div className="p-2 flex items-center justify-between gap-1 text-[11px]">
                        <div className="min-w-0 tabular-nums">
                          <p className="font-semibold text-[#e2e8f0] truncate">
                            {p.takenDate}
                          </p>
                          <p className="text-[#94a3b8] truncate">
                            {p.pose}
                            {p.weightKg ? ` · ${p.weightKg}kg` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() => void deleteProgressPhoto(p)}
                          aria-label="Fotoğrafı sil"
                          className="p-1 rounded text-[#94a3b8] hover:text-red-400 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: HEALTHKIT / GOOGLE FIT ==================== */}
      {activeTab === 'health' && (
        <div className="space-y-5">
          {/* İçe Aktarma Butonları */}
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={appleHealthInputRef}
              type="file"
              accept=".xml,.csv,.json"
              onChange={(e) => void handleImportHealthFile(e, 'apple_health')}
              className="hidden"
            />
            <input
              ref={googleFitInputRef}
              type="file"
              accept=".csv,.json"
              onChange={(e) => void handleImportHealthFile(e, 'google_fit')}
              className="hidden"
            />

            <button
              type="button"
              disabled={saving}
              onClick={() => appleHealthInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-semibold hover:bg-[#10b981] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Apple Health (export.xml / CSV) İçe Aktar</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => googleFitInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#121416] border border-white/12 text-xs font-semibold text-[#e2e8f0] hover:border-cyan-400/50 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4 text-cyan-400" />
              <span>Google Fit / Health Connect (CSV / JSON)</span>
            </button>
          </div>

          {/* 4'lü Özet Metrik */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
            <div className="bg-[#121416] border border-white/[0.08] rounded-xl p-4">
              <p className="text-xs text-[#94a3b8] flex items-center gap-1.5">
                <Footprints className="w-3.5 h-3.5 text-[#00ff66]" />
                <span>7 Günlük Ort. Adım</span>
              </p>
              <p className="text-2xl font-bold text-[#e2e8f0] mt-1.5">
                {healthSummary.avgSteps.toLocaleString('tr-TR')}
              </p>
              <p className="text-[11px] text-[#94a3b8] mt-0.5">
                Hedef: 10.000 adım/gün
              </p>
            </div>
            <div className="bg-[#121416] border border-white/[0.08] rounded-xl p-4">
              <p className="text-xs text-[#94a3b8] flex items-center gap-1.5">
                <Moon className="w-3.5 h-3.5 text-cyan-400" />
                <span>7 Günlük Ort. Uyku</span>
              </p>
              <p className="text-2xl font-bold text-[#e2e8f0] mt-1.5">
                {healthSummary.avgSleepHours !== null
                  ? `${healthSummary.avgSleepHours} sa`
                  : '—'}
              </p>
              <p className="text-[11px] text-[#94a3b8] mt-0.5">
                Önerilen: 7.0 – 9.0 saat
              </p>
            </div>
            <div className="bg-[#121416] border border-white/[0.08] rounded-xl p-4">
              <p className="text-xs text-[#94a3b8]">Son Aktif Kalori</p>
              <p className="text-2xl font-bold text-[#00ff66] mt-1.5">
                {healthSummary.latestLog?.activeCalories
                  ? `${healthSummary.latestLog.activeCalories} kcal`
                  : '—'}
              </p>
              <p className="text-[11px] text-[#94a3b8] mt-0.5">
                {healthSummary.latestLog?.date || 'Kayıt bekleniyor'}
              </p>
            </div>
            <div className="bg-[#121416] border border-white/[0.08] rounded-xl p-4">
              <p className="text-xs text-[#94a3b8] flex items-center gap-1.5">
                <HeartPulse className="w-3.5 h-3.5 text-rose-400" />
                <span>Dinlenik Nabız</span>
              </p>
              <p className="text-2xl font-bold text-[#e2e8f0] mt-1.5">
                {healthSummary.latestLog?.restingHeartRate
                  ? `${healthSummary.latestLog.restingHeartRate} bpm`
                  : '—'}
              </p>
              <p className="text-[11px] text-[#94a3b8] mt-0.5">
                Toparlanma göstergesi
              </p>
            </div>
          </div>

          {/* 7 Günlük Adım ve Uyku Grafiği */}
          {recent7Chronological.length > 0 && (
            <div className="bg-[#121416] border border-white/[0.08] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <h3 className="font-semibold text-[#e2e8f0]">
                  Son Günlerin Adım & Uyku Trendi
                </h3>
                <div className="flex items-center gap-3 text-[11px] text-[#94a3b8]">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#00ff66]" />
                    Adım
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400" />
                    Uyku (sa)
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4 border-b border-white/[0.08] tabular-nums">
                {recent7Chronological.map((item) => {
                  const stepPct = Math.max(
                    8,
                    Math.round((item.steps / maxSteps) * 100)
                  );
                  const sleepPct = item.sleepHours
                    ? Math.max(
                        10,
                        Math.min(100, Math.round((item.sleepHours / 10) * 100))
                      )
                    : 4;
                  return (
                    <div
                      key={item.id}
                      className="h-full flex flex-col justify-end items-center gap-1"
                    >
                      <span className="text-[10px] text-[#94a3b8]">
                        {Math.round(item.steps / 100) / 10}k
                      </span>
                      <div className="w-full flex items-end justify-center gap-1 flex-1">
                        <div
                          className="w-3 rounded-t bg-[#00ff66]"
                          style={{ height: `${stepPct}%` }}
                          title={`${item.steps} adım`}
                        />
                        <div
                          className="w-3 rounded-t bg-cyan-400"
                          style={{ height: `${sleepPct}%` }}
                          title={
                            item.sleepHours
                              ? `${item.sleepHours} saat uyku`
                              : 'Uyku yok'
                          }
                        />
                      </div>
                      <span className="text-[10px] text-[#94a3b8]">
                        {item.date.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Hızlı Günlük Adım / Uyku Girişi */}
          <form
            onSubmit={(e) => void handleSaveDailyHealth(e)}
            className="bg-[#121416] border border-white/10 rounded-xl p-4 space-y-3"
          >
            <h3 className="text-xs font-semibold text-[#e2e8f0]">
              Günlük Adım & Uyku Kaydı Ekle / Güncelle
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 items-end tabular-nums">
              <div>
                <label className="block text-[11px] text-[#94a3b8] mb-1">
                  Tarih
                </label>
                <input
                  type="date"
                  max={todayStr}
                  value={hDate}
                  onChange={(e) => setHDate(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#94a3b8] mb-1">
                  Kaynak
                </label>
                <select
                  value={hSource}
                  onChange={(e) =>
                    setHSource(e.target.value as HealthActivitySource)
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0]"
                >
                  <option value="apple_health">Apple Health</option>
                  <option value="google_fit">Google Fit</option>
                  <option value="health_connect">Health Connect</option>
                  <option value="manual">Manuel</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#94a3b8] mb-1">
                  Adım *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  max={200000}
                  value={hSteps}
                  onChange={(e) => setHSteps(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#94a3b8] mb-1">
                  Uyku (saat)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={24}
                  value={hSleep}
                  onChange={(e) => setHSleep(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#94a3b8] mb-1">
                  Kalite (1–5)
                </label>
                <select
                  value={hSleepQuality}
                  onChange={(e) => setHSleepQuality(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0]"
                >
                  {[5, 4, 3, 2, 1].map((q) => (
                    <option key={q} value={q}>
                      {q}/5
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#94a3b8] mb-1">
                  Aktif kcal / Nabız
                </label>
                <div className="grid grid-cols-2 gap-1">
                  <input
                    type="number"
                    min={0}
                    max={15000}
                    placeholder="kcal"
                    value={hCalories}
                    onChange={(e) => setHCalories(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0]"
                  />
                  <input
                    type="number"
                    min={30}
                    max={220}
                    placeholder="bpm"
                    value={hRestingHr}
                    onChange={(e) => setHRestingHr(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg bg-[#16191c] border border-white/10 text-xs text-[#e2e8f0]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="py-2 px-3 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-semibold hover:bg-[#10b981] disabled:opacity-50 transition-colors cursor-pointer"
              >
                Kaydet
              </button>
            </div>
          </form>

          {healthLogs.length > 0 && (
            <div className="bg-[#121416] border border-white/[0.08] rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[#94a3b8]">
                    <th className="py-2 px-3.5 font-medium">Tarih</th>
                    <th className="py-2 px-3.5 font-medium">Kaynak</th>
                    <th className="py-2 px-3.5 font-medium text-right">Adım</th>
                    <th className="py-2 px-3.5 font-medium text-right">Uyku</th>
                    <th className="py-2 px-3.5 font-medium text-right">Aktif kcal</th>
                    <th className="py-2 px-3.5 font-medium text-right">Nabız</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {healthLogs.slice(0, 14).map((row) => (
                    <tr key={row.id}>
                      <td className="py-2 px-3.5 font-medium text-[#e2e8f0]">
                        {row.date}
                      </td>
                      <td className="py-2 px-3.5 text-[#94a3b8]">
                        {HEALTH_SOURCE_LABELS[row.source]}
                      </td>
                      <td className="py-2 px-3.5 text-right text-[#00ff66] font-semibold">
                        {row.steps.toLocaleString('tr-TR')}
                      </td>
                      <td className="py-2 px-3.5 text-right text-cyan-300">
                        {row.sleepHours !== undefined ? `${row.sleepHours} sa` : '—'}
                      </td>
                      <td className="py-2 px-3.5 text-right text-[#cbd5e1]">
                        {row.activeCalories !== undefined
                          ? `${row.activeCalories} kcal`
                          : '—'}
                      </td>
                      <td className="py-2 px-3.5 text-right text-[#cbd5e1]">
                        {row.restingHeartRate !== undefined
                          ? `${row.restingHeartRate} bpm`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
