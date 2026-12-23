import type { Express, Request, Response } from 'express';
import usageStatusHandler from '../ai/usage-status';
import generateRoutineHandler from '../ai/generate-routine';
import nutritionAdviceHandler from '../ai/nutrition-advice';
import formCoachHandler from '../ai/form-coach';
import coachChatHandler from '../ai/coach-chat';
import mealPhotoHandler from '../ai/meal-photo';
import inbodyScanHandler from '../ai/inbody-scan';
import appointmentNotificationHandler from '../notifications/appointment';
import pushNotificationHandler from '../notifications/push';
import pushConfigHandler from '../notifications/push-config';
import nutritionBarcodeHandler from '../nutrition/barcode';
import paymentProvidersHandler from '../payments/providers';
import paymentCheckoutHandler from '../payments/checkout';
import paymentVerifyHandler from '../payments/verify';
import iyzicoCallbackHandler from '../payments/iyzico-callback';
import paymentWebhookHandler from '../payments/webhook';
import validateCouponHandler from '../payments/validate-coupon';

export interface ApiRouteEntry {
  path: string;
  handler: (req: Request, res: Response) => unknown | Promise<unknown>;
}

/**
 * Tek kaynak API rota manifestosu.
 * Vercel prod ortamında /api/* dosya tabanlı serverless olarak çalışırken,
 * yerel geliştirme ve AI Studio önizleme sunucusu (server.ts) aynı handler'ları buradan bağlar.
 */
export const API_ROUTES: ApiRouteEntry[] = [
  {
    path: '/api/ai/usage-status',
    handler: (req, res) => usageStatusHandler(req, res),
  },
  {
    path: '/api/ai/generate-routine',
    handler: (req, res) => generateRoutineHandler(req, res),
  },
  {
    path: '/api/ai/nutrition-advice',
    handler: (req, res) => nutritionAdviceHandler(req, res),
  },
  {
    path: '/api/ai/form-coach',
    handler: (req, res) => formCoachHandler(req, res),
  },
  {
    path: '/api/ai/coach-chat',
    handler: (req, res) => coachChatHandler(req, res),
  },
  {
    path: '/api/ai/meal-photo',
    handler: (req, res) => mealPhotoHandler(req, res),
  },
  {
    path: '/api/ai/inbody-scan',
    handler: (req, res) => inbodyScanHandler(req, res),
  },
  {
    path: '/api/notifications/appointment',
    handler: (req, res) => appointmentNotificationHandler(req, res),
  },
  {
    path: '/api/notifications/push',
    handler: (req, res) => pushNotificationHandler(req, res),
  },
  {
    path: '/api/notifications/push-config',
    handler: (req, res) => pushConfigHandler(req, res),
  },
  {
    path: '/api/nutrition/barcode',
    handler: (req, res) => nutritionBarcodeHandler(req, res),
  },
  {
    path: '/api/payments/providers',
    handler: (req, res) => paymentProvidersHandler(req, res),
  },
  {
    path: '/api/payments/checkout',
    handler: (req, res) => paymentCheckoutHandler(req, res),
  },
  {
    path: '/api/payments/verify',
    handler: (req, res) => paymentVerifyHandler(req, res),
  },
  {
    path: '/api/payments/iyzico-callback',
    handler: (req, res) => iyzicoCallbackHandler(req, res),
  },
  {
    path: '/api/payments/webhook',
    handler: (req, res) => paymentWebhookHandler(req, res),
  },
  {
    path: '/api/payments/validate-coupon',
    handler: (req, res) => validateCouponHandler(req, res),
  },
];

export function mountApiRoutes(app: Express): void {
  for (const route of API_ROUTES) {
    app.all(route.path, (req, res) => {
      Promise.resolve(route.handler(req, res)).catch((err) => {
        console.error(`Unhandled API error on ${route.path}:`, err);
        if (!res.headersSent) {
          res.status(500).json({ error: 'Sunucu hatası oluştu.' });
        }
      });
    });
  }

  // Bilinmeyen /api/* yollarının SPA fallback'e (index.html) düşmesini engelle
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API uç noktası bulunamadı.' });
  });
}
