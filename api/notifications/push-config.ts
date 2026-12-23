import { applyCorsHeaders, checkIpBurstLimit } from '../_lib/aiHelpers';
import { getServerPushConfigStatus } from '../_lib/fcmPush';

export default async function handler(req: any, res: any) {
  if (!applyCorsHeaders(req, res, 'GET, OPTIONS')) {
    return;
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Yalnızca GET istekleri kabul edilir.' });
    return;
  }

  const ipLimit = await checkIpBurstLimit(req);
  if (!ipLimit.allowed) {
    res.status(429).json({
      error: `Çok fazla yapılandırma isteği gönderildi. Lütfen ${ipLimit.retryAfterSec ?? 60} saniye sonra tekrar deneyin.`,
    });
    return;
  }

  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    ok: true,
    ...getServerPushConfigStatus(),
  });
}
