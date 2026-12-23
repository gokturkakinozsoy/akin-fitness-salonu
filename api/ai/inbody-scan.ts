import {
  applyCorsHeaders,
  BURST_LIMIT,
  checkIpBurstLimit,
  createGeminiClient,
  DAILY_LIMIT,
  getTodayString,
  reserveUserAiQuotaAtomic,
  verifyFirebaseAuthUser,
} from '../_lib/aiHelpers';
import {
  InbodyScanInputSchema,
  InbodyScanResponseSchema,
  sanitizeInbodyScanResult,
} from '../_lib/aiSchemas';
import { logAiEvent } from '../_lib/aiLogger';
import { captureServerException } from '../_lib/sentry';

const INBODY_SCAN_JSON_SCHEMA = {
  type: 'object',
  properties: {
    measuredDate: {
      type: 'string',
      description: 'Çıktıdaki ölçüm tarihi (YYYY-MM-DD biçiminde; okunamıyorsa alanı atla).',
    },
    deviceModel: {
      type: 'string',
      description: 'Cihaz modeli (ör. "InBody 270", "InBody 570", "Tanita BC-545").',
    },
    weightKg: { type: 'number', description: 'Toplam vücut ağırlığı (kg).' },
    bodyFatPct: { type: 'number', description: 'Vücut yağ oranı (PBF, %).' },
    skeletalMuscleKg: { type: 'number', description: 'İskelet kası kütlesi (SMM, kg).' },
    bodyWaterPct: { type: 'number', description: 'Toplam vücut suyu oranı (%).' },
    visceralFatLevel: { type: 'number', description: 'İç organ çevresi yağlanma düzeyi (1-30).' },
    bmrKcal: { type: 'integer', description: 'Bazal metabolizma hızı (BMR, kcal).' },
    bmi: { type: 'number', description: 'Vücut kitle indeksi (BMI, kg/m²).' },
    inbodyScore: { type: 'number', description: 'InBody veya genel vücut kompozisyonu skoru.' },
    confidence: {
      type: 'string',
      enum: ['yüksek', 'orta', 'düşük'],
      description: 'Okunan rakamların netliğine göre güven seviyesi.',
    },
    summaryNote: {
      type: 'string',
      description: 'Okunan değerlere göre kısa Türkçe özet yorum (1-2 cümle).',
    },
    disclaimer: {
      type: 'string',
      description: 'Değerlerin kullanıcı tarafından doğrulanması gerektiğini ve tıbbi tanı yerine geçmediğini belirten uyarı.',
    },
  },
  required: ['weightKg', 'confidence', 'summaryNote', 'disclaimer'],
};

const INBODY_SCAN_SYSTEM_INSTRUCTION = `Sen Akın Fitness Salonu'nun InBody / Tanita / akıllı tartı sonuç çıktısı optik okuyucu asistanısın.
Görevin, yüklenen vücut analizi sonuç kağıdı veya ekran görüntüsündeki sayısal değerleri yüksek doğrulukla okuyup JSON formatında çıkarmaktır.

Kurallar:
1. Yalnızca görüntüde açıkça okunan değerleri doldur; emin olmadığın opsiyonel alanları uydurma, boş bırak.
2. weightKg (Weight / Kilo / Ağırlık), bodyFatPct (PBF / Percent Body Fat / Yağ Oranı %), skeletalMuscleKg (SMM / Skeletal Muscle Mass / İskelet Kası kg), visceralFatLevel (Visceral Fat Level), bmrKcal (Basal Metabolic Rate), bmi (BMI), inbodyScore (InBody Score) alanlarını dikkatle ayrıştır.
3. Toplam vücut suyu litre olarak yazıyorsa ve kilo biliniyorsa yüzdeye çevirebilirsin (su_kg / weightKg * 100), aksi halde yalnızca % değeri varsa yaz.
4. Tarih okunabiliyorsa mutlaka YYYY-MM-DD biçiminde dön.
5. Tıbbi tanı koyma; "disclaimer" alanında tıbbi tanı yerine geçmediğini belirt.`;

export default async function handler(req: any, res: any) {
  const startedAt = Date.now();
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-helium';

  if (!applyCorsHeaders(req, res, 'POST, OPTIONS')) {
    return;
  }

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Yalnızca POST istekleri desteklenir.' });
  }

  const ipCheck = await checkIpBurstLimit(req);
  if (!ipCheck.allowed) {
    if (ipCheck.retryAfterSec) {
      res.setHeader('Retry-After', String(ipCheck.retryAfterSec));
    }
    return res.status(429).json({
      error: `Kısa sürede çok fazla istek gönderildi. Lütfen ${ipCheck.retryAfterSec ?? 15} saniye sonra tekrar deneyin.`,
      code: 'IP_RATE_LIMIT_EXCEEDED',
    });
  }

  let uid: string | undefined;

  try {
    const authUser = await verifyFirebaseAuthUser(req);
    if (!authUser) {
      return res.status(401).json({
        error: 'InBody sonuç kağıdı taraması için lütfen önce üye girişi yapın.',
        requiresAuth: true,
      });
    }
    uid = authUser.uid;

    let parsedBody: unknown;
    try {
      parsedBody =
        typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    } catch {
      return res.status(400).json({
        error: 'Geçersiz JSON istek gövdesi gönderildi.',
        code: 'INVALID_JSON',
      });
    }

    const inputValidation = InbodyScanInputSchema.safeParse(parsedBody);
    if (!inputValidation.success) {
      const firstIssue = inputValidation.error.issues[0];
      return res.status(400).json({
        error: firstIssue?.message || 'InBody görsel verisi geçersiz.',
        code: 'VALIDATION_ERROR',
      });
    }

    const { imageBase64, mimeType, deviceHint } = inputValidation.data;

    let aiClient;
    try {
      aiClient = createGeminiClient();
    } catch {
      return res.status(503).json({
        error: 'Yapay zekâ tarama servisi yapılandırılmamış (GEMINI_API_KEY eksik).',
        code: 'AI_SERVICE_UNAVAILABLE',
      });
    }

    const todayStr = getTodayString();
    let reservation;
    try {
      reservation = await reserveUserAiQuotaAtomic(
        authUser.uid,
        todayStr,
        authUser.token
      );
    } catch (quotaErr) {
      console.error('InBody scan quota error:', quotaErr);
      await captureServerException(quotaErr, { endpoint: '/api/ai/inbody-scan' });
      return res.status(503).json({
        error: 'Kullanım kotası doğrulanamadı. Lütfen birkaç saniye sonra tekrar deneyin.',
        code: 'QUOTA_STORE_UNAVAILABLE',
      });
    }

    if (!reservation.ok) {
      if (reservation.retryAfterSec) {
        res.setHeader('Retry-After', String(reservation.retryAfterSec));
      }
      return res.status(429).json({
        error:
          reservation.reason === 'DAILY_LIMIT_EXCEEDED'
            ? `Bugün için belirlenen ${DAILY_LIMIT} adet yapay zekâ hakkınız dolmuştur.`
            : `Çok hızlı ardışık istek gönderdiniz. Lütfen ${reservation.retryAfterSec ?? 15} saniye sonra tekrar deneyin.`,
        code: reservation.reason || 'RATE_LIMIT',
      });
    }

    const interaction = await aiClient.interactions.create({
      model,
      input: [
        {
          type: 'image',
          mime_type: mimeType,
          data: imageBase64.replace(/\s+/g, ''),
        },
        {
          type: 'text',
          text: deviceHint
            ? `Bu vücut analizi sonuç kağıdındaki (cihaz ipucu: ${deviceHint}) ölçüm değerlerini JSON olarak çıkar.`
            : 'Bu InBody / Tanita / akıllı tartı sonuç çıktısındaki tüm vücut kompozisyonu ölçüm değerlerini JSON olarak çıkar.',
        },
      ],
      system_instruction: INBODY_SCAN_SYSTEM_INSTRUCTION,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: INBODY_SCAN_JSON_SCHEMA,
      },
      store: false,
    });

    const rawText = (interaction.output_text || '').trim();
    if (!rawText) {
      return res.status(502).json({
        error: 'Sonuç kağıdından geçerli veri okunamadı.',
        code: 'EMPTY_AI_RESPONSE',
      });
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      return res.status(502).json({
        error: 'InBody tarama yanıtı JSON olarak çözümlenemedi.',
        code: 'INVALID_AI_JSON',
      });
    }

    const outputValidation = InbodyScanResponseSchema.safeParse(parsedJson);
    if (!outputValidation.success) {
      return res.status(502).json({
        error:
          'Görselden geçerli vücut ölçüm değerleri okunamadı. Lütfen daha net bir InBody/tartı çıktısı yükleyin.',
        code: 'AI_OUTPUT_SCHEMA_MISMATCH',
      });
    }

    const scan = sanitizeInbodyScanResult(outputValidation.data);

    logAiEvent({
      endpoint: '/api/ai/inbody-scan',
      model,
      uid,
      status: 'success',
      httpStatus: 200,
      durationMs: Date.now() - startedAt,
      quotaRemaining: reservation.remaining,
    });

    return res.status(200).json({
      scan,
      usage: {
        dailyLimit: DAILY_LIMIT,
        usedToday: reservation.usedToday,
        remaining: reservation.remaining,
        burstLimit: BURST_LIMIT,
        burstUsed: reservation.burstUsed,
        burstRemaining: reservation.burstRemaining,
      },
    });
  } catch (err: unknown) {
    logAiEvent({
      endpoint: '/api/ai/inbody-scan',
      model,
      uid,
      status: 'error',
      httpStatus: 502,
      durationMs: Date.now() - startedAt,
      errorCode: 'AI_INBODY_SCAN_FAILED',
    });
    await captureServerException(err, { endpoint: '/api/ai/inbody-scan' });
    return res.status(502).json({
      error: 'InBody sonuç kağıdı taranırken geçici bir hata oluştu. Lütfen tekrar deneyin.',
      code: 'AI_INBODY_SCAN_FAILED',
    });
  }
}
