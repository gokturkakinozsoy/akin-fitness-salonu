import {
  applyStripeWebhookEventToFirestore,
  verifyStripeWebhookSignature,
} from '../_lib/paymentGateways';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Yalnızca POST istekleri kabul edilir.' });
    return;
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    res.status(503).json({ error: 'STRIPE_WEBHOOK_SECRET tanımlı değil.' });
    return;
  }

  const signature =
    (typeof req.headers?.['stripe-signature'] === 'string' &&
      req.headers['stripe-signature']) ||
    '';
  const rawBody =
    typeof req.rawBody === 'string'
      ? req.rawBody
      : typeof req.body === 'string'
      ? req.body
      : JSON.stringify(req.body ?? {});

  const valid = verifyStripeWebhookSignature({
    rawBody,
    signatureHeader: signature,
    webhookSecret,
  });

  if (!valid) {
    res.status(400).json({ error: 'Geçersiz Stripe webhook imzası.' });
    return;
  }

  const event = req.body as {
    type?: string;
    id?: string;
    data?: {
      object?: {
        id?: string;
        subscription?: string;
        customer_email?: string;
        amount_due?: number;
        amount_paid?: number;
        attempt_count?: number;
        next_payment_attempt?: number | null;
        status?: string;
        metadata?: Record<string, string>;
        last_payment_error?: { message?: string };
      };
    };
  };

  const eventType = event?.type || 'unknown';
  const obj = event?.data?.object;

  let action:
    | 'subscription_renewed'
    | 'dunning_payment_failed'
    | 'subscription_cancelled'
    | 'subscription_updated'
    | 'checkout_completed'
    | 'ignored' = 'ignored';

  if (eventType === 'invoice.payment_failed') {
    action = 'dunning_payment_failed';
  } else if (eventType === 'invoice.paid') {
    action = 'subscription_renewed';
  } else if (eventType === 'customer.subscription.deleted') {
    action = 'subscription_cancelled';
  } else if (eventType === 'customer.subscription.updated') {
    action = 'subscription_updated';
  } else if (eventType === 'checkout.session.completed') {
    action = 'checkout_completed';
  }

  const subscriptionId =
    obj?.subscription ||
    (eventType.startsWith('customer.subscription.') ? obj?.id : undefined);

  const persistence = await applyStripeWebhookEventToFirestore({
    eventId: event?.id,
    eventType,
    action,
    userId: obj?.metadata?.userId,
    subscriptionId,
    attemptCount: obj?.attempt_count,
    failureReason: obj?.last_payment_error?.message,
  });

  res.status(200).json({
    received: true,
    eventType,
    action,
    subscriptionId,
    attemptCount: obj?.attempt_count,
    failureReason: obj?.last_payment_error?.message,
    persisted: persistence.persisted,
    ...(persistence.duplicate ? { duplicate: true } : {}),
    ...(persistence.reason ? { persistenceReason: persistence.reason } : {}),
  });
}
