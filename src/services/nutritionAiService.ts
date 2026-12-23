import type { User } from 'firebase/auth';
import type {
  AiInbodyScanResult,
  AiMealPhotoEstimate,
  AiNutritionAdvice,
  DailyQuota,
  DietaryFilterTag,
  DietaryPreference,
  GoalId,
  MealType,
} from '../types/fitness';

export interface RequestAiNutritionParams {
  user: User;
  goal: GoalId;
  weightKg: number;
  heightCm: number;
  dailyCalorieTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  dietaryPreference: DietaryPreference;
  allergyOrNote?: string;
}

export async function fetchAiNutritionAdvice(
  params: RequestAiNutritionParams
): Promise<{ advice: AiNutritionAdvice; usage?: DailyQuota }> {
  const idToken = await params.user.getIdToken();
  const response = await fetch('/api/ai/nutrition-advice', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      goal: params.goal,
      weightKg: params.weightKg,
      heightCm: params.heightCm,
      dailyCalorieTarget: params.dailyCalorieTarget,
      proteinTargetG: params.proteinTargetG,
      carbsTargetG: params.carbsTargetG,
      fatTargetG: params.fatTargetG,
      dietaryPreference: params.dietaryPreference,
      allergyOrNote: params.allergyOrNote || '',
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    advice?: AiNutritionAdvice;
    usage?: DailyQuota;
    error?: string;
  };

  if (!response.ok || !data.advice) {
    throw new Error(
      data.error ||
        'Yapay zekâ beslenme önerisi alınırken beklenmeyen bir hata oluştu.'
    );
  }

  return {
    advice: data.advice,
    usage: data.usage,
  };
}

export async function estimateMealFromPhoto(params: {
  user: User;
  imageBase64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  mealTypeHint?: MealType;
  dietaryTags?: DietaryFilterTag[];
  allergyNotes?: string;
  extraNote?: string;
}): Promise<{ estimate: AiMealPhotoEstimate; usage?: DailyQuota }> {
  const idToken = await params.user.getIdToken();
  const response = await fetch('/api/ai/meal-photo', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      imageBase64: params.imageBase64,
      mimeType: params.mimeType,
      mealTypeHint: params.mealTypeHint,
      dietaryTags: params.dietaryTags || [],
      allergyNotes: params.allergyNotes || undefined,
      extraNote: params.extraNote || undefined,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    estimate?: AiMealPhotoEstimate;
    usage?: DailyQuota;
    error?: string;
  };

  if (!response.ok || !data.estimate) {
    throw new Error(
      data.error || 'Öğün fotoğrafından kalori tahmini yapılırken hata oluştu.'
    );
  }

  return {
    estimate: data.estimate,
    usage: data.usage,
  };
}

export async function scanInbodyFromPhoto(params: {
  user: User;
  imageBase64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  deviceHint?: string;
}): Promise<{ scan: AiInbodyScanResult; usage?: DailyQuota }> {
  const idToken = await params.user.getIdToken();
  const response = await fetch('/api/ai/inbody-scan', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      imageBase64: params.imageBase64,
      mimeType: params.mimeType,
      deviceHint: params.deviceHint || undefined,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    scan?: AiInbodyScanResult;
    usage?: DailyQuota;
    error?: string;
  };

  if (!response.ok || !data.scan) {
    throw new Error(
      data.error || 'InBody sonuç kağıdı taranırken hata oluştu.'
    );
  }

  return {
    scan: data.scan,
    usage: data.usage,
  };
}
