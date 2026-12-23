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
  MealPhotoEstimateResponseSchema,
  MealPhotoInputSchema,
  sanitizeMealPhotoEstimate,
} from '../_lib/aiSchemas';
import { logAiEvent } from '../_lib/aiLogger';
import { captureServerException } from '../_lib/sentry';

const MEAL_PHOTO_JSON_SCHEMA = {
  type: 'object',
  properties: {
    foodName: {
      type: 'string',
      description: 'Fotoğraftaki tabağın veya öğünün kısa Türkçe adı (maks. 90 karakter).',
    },
    mealType: {
      type: 'string',
      enum: ['Kahvaltı', 'Öğle', 'Akşam', 'Ara Öğün'],
      description: 'Öğüne en uygun zaman dilimi.',
    },
    portionLabel: {
      type: 'string',
      description: 'Tahmini porsiyon ölçüsü (ör. "1 tabak (~320g)").',
    },
    calories: { type: 'integer', description: 'Tahmini toplam kalori (kcal).' },
    proteinG: { type: 'integer', description: 'Tahmini protein (gram).' },
    carbsG: { type: 'integer', description: 'Tahmini karbonhidrat (gram).' },
    fatG: { type: 'integer', description: 'Tahmini yağ (gram).' },
    fiberG: { type: 'integer', description: 'Tahmini lif (gram).' },
    confidence: {
      type: 'string',
      enum: ['yüksek', 'orta', 'düşük'],
      description: 'Görsel netliğine ve porsiyon belirginliğine göre güven derecesi.',
    },
    detectedIngredients: {
      type: 'array',
      items: { type: 'string' },
      description: 'Fotoğrafta görülen temel malzemeler (1-10 madde).',
    },
    allergyWarnings: {
      type: 'array',
      items: { type: 'string' },
      description:
        'Kullanıcının seçtiği diyet/alerji filtresiyle çakışabilecek malzemeler veya genel alerjen uyarıları (ör. gluten, süt ürünü, yumurta, kuruyemiş).',
    },
    coachNote: {
      type: 'string',
      description: 'Bu öğünü makrolar açısından dengelemek için 1-2 cümlelik pratik yorum.',
    },
    disclaimer: {
      type: 'string',
      description: 'Fotoğraftan yapılan tahminin yaklaşık olduğunu ve diyetisyen tavsiyesi yerine geçmediğini belirten uyarı.',
    },
  },
  required: [
    'foodName',
    'mealType',
    'portionLabel',
    'calories',
    'proteinG',
    'carbsG',
    'fatG',
    'confidence',
    'detectedIngredients',
    'allergyWarnings',
    'coachNote',
    'disclaimer',
  ],
};

const MEAL_PHOTO_SYSTEM_INSTRUCTION = `Sen Akın Fitness Salonu'nun yapay zekâ beslenme görsel analiz asistanısın.
Görevin, üyenin yüklediği öğün fotoğrafından tabaktaki yiyecekleri tanımak, porsiyon ve makro besin (kalori, protein, karbonhidrat, yağ, lif) tahmini üretmek ve kullanıcının aktif diyet/alerji filtreleriyle çakışabilecek malzemeleri açıkça uyarmaktır.

Kurallar:
1. Fotoğraftaki yiyecekleri gerçekçi Türk ve uluslararası mutfak porsiyonlarına göre tahmin et.
2. Kalori tutarlılığını koru (protein*4 + carbs*4 + fat*9 ≈ calories).
3. Kullanıcının diyet filtresi (vegan, glutensiz, laktozsuz, kuruyemissiz vb.) veya alerji notu varsa, tabakta çakışabilecek en ufak şüpheli malzemeyi "allergyWarnings" listesine açıkça yaz.
4. Görsel bulanık veya yemek dışıysa confidence='düşük' işaretle ve coachNote içinde bunu dürüstçe belirt.
5. Tıbbi teşhis koyma; "disclaimer" alanında tahminin yaklaşık olduğunu ve diyetisyen tavsiyesi yerine geçmediğini belirt.
6. Yanıt yalnızca istenen JSON şemasına uygun Türkçe metin olsun.`;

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
        error: 'Öğün fotoğrafı analizi için lütfen önce üye girişi yapın.',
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

    const inputValidation = MealPhotoInputSchema.safeParse(parsedBody);
    if (!inputValidation.success) {
      const firstIssue = inputValidation.error.issues[0];
      return res.status(400).json({
        error: firstIssue?.message || 'Öğün fotoğrafı verisi geçersiz.',
        code: 'VALIDATION_ERROR',
      });
    }

    const { imageBase64, mimeType, mealTypeHint, dietaryTags, allergyNotes, extraNote } =
      inputValidation.data;

    let aiClient;
    try {
      aiClient = createGeminiClient();
    } catch {
      return res.status(503).json({
        error:
          'Yapay zekâ görsel servisi şu anda yapılandırılmamış (GEMINI_API_KEY eksik).',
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
      console.error('Meal photo quota error:', quotaErr);
      await captureServerException(quotaErr, { endpoint: '/api/ai/meal-photo' });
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

    const promptParts = [
      'Bu öğün fotoğrafındaki yiyecekleri, tahmini porsiyonu, kaloriyi ve makroları analiz et.',
      mealTypeHint ? `Tercih edilen öğün dilimi: ${mealTypeHint}` : null,
      dietaryTags.length > 0
        ? `Üyenin aktif diyet/alerji filtreleri: ${dietaryTags.join(', ')}`
        : 'Aktif özel diyet filtresi seçilmedi.',
      allergyNotes ? `Üyenin kaçındığı besinler / alerji notu: ${allergyNotes}` : null,
      extraNote ? `Üyenin tabak hakkında notu: ${extraNote}` : null,
    ].filter(Boolean);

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
          text: promptParts.join('\n'),
        },
      ],
      system_instruction: MEAL_PHOTO_SYSTEM_INSTRUCTION,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: MEAL_PHOTO_JSON_SCHEMA,
      },
      store: false,
    });

    const rawText = (interaction.output_text || '').trim();
    if (!rawText) {
      return res.status(502).json({
        error: 'Fotoğraf analizinden geçerli bir yanıt alınamadı.',
        code: 'EMPTY_AI_RESPONSE',
      });
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      return res.status(502).json({
        error: 'Yapay zekâ fotoğraf yanıtı JSON olarak çözümlenemedi.',
        code: 'INVALID_AI_JSON',
      });
    }

    const outputValidation = MealPhotoEstimateResponseSchema.safeParse(parsedJson);
    if (!outputValidation.success) {
      return res.status(502).json({
        error: 'Fotoğraf tahmin çıktısı beklenen şemaya uymadı.',
        code: 'AI_OUTPUT_SCHEMA_MISMATCH',
      });
    }

    const estimate = sanitizeMealPhotoEstimate(outputValidation.data);

    logAiEvent({
      endpoint: '/api/ai/meal-photo',
      model,
      uid,
      status: 'success',
      httpStatus: 200,
      durationMs: Date.now() - startedAt,
      quotaRemaining: reservation.remaining,
    });

    return res.status(200).json({
      estimate,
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
      endpoint: '/api/ai/meal-photo',
      model,
      uid,
      status: 'error',
      httpStatus: 502,
      durationMs: Date.now() - startedAt,
      errorCode: 'AI_MEAL_PHOTO_FAILED',
    });
    await captureServerException(err, { endpoint: '/api/ai/meal-photo' });
    return res.status(502).json({
      error: 'Öğün fotoğrafı analiz edilirken geçici bir hata oluştu. Lütfen tekrar deneyin.',
      code: 'AI_MEAL_PHOTO_FAILED',
    });
  }
}
