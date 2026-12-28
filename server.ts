import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { mountApiRoutes } from './api/_lib/router';
import {
  buildSitemapXml,
  injectRouteSeoIntoHtml,
} from './shared/seo/routeMeta';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// dist-server/server.js içinden çalıştırıldığında kök dizini doğru çöz
const ROOT_DIR =
  path.basename(__dirname) === 'dist-server'
    ? path.resolve(__dirname, '..')
    : __dirname;

const PORT = Number(process.env.DEFAULT_APP_PORT || process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const distPath = path.join(ROOT_DIR, 'dist');
const indexHtmlPath = path.join(distPath, 'index.html');
const devIndexHtmlPath = path.join(ROOT_DIR, 'index.html');
const faviconSvgPath = path.join(ROOT_DIR, 'public', 'favicon.svg');

const PRODUCTION_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/ https://apis.google.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "manifest-src 'self'",
  "worker-src 'self' blob:",
  "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://firebaseinstallations.googleapis.com https://*.ingest.sentry.io https://*.ingest.us.sentry.io https://*.ingest.de.sentry.io wss://*.firebaseio.com",
  "frame-src 'self' https://*.firebaseapp.com https://www.google.com/recaptcha/ https://www.youtube-nocookie.com https://www.youtube.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self' https://aistudio.google.com https://*.ai.studio",
].join('; ');

function resolveRequestOrigin(req: express.Request): string {
  const host = req.get('host');
  if (!host) return 'https://akinfitness.com';
  const proto =
    req.get('x-forwarded-proto')?.split(',')[0]?.trim() || req.protocol || 'https';
  return `${proto}://${host}`;
}

async function startServer() {
  const app = express();

  // Ortak güvenlik başlıkları (Google AI Studio barındırma: https://akin-fitness-salonu.ai.studio)
  // X-Frame-Options kullanılmaz; AI Studio önizleme iframe'i için frame-ancestors ile sınırlandırılır.
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(self), microphone=(), geolocation=(), payment=(), usb=()'
    );
    if (isProduction) {
      res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
      res.setHeader('Content-Security-Policy', PRODUCTION_CSP);
    }
    next();
  });

  app.get(['/favicon.ico', '/favicon.svg'], (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
    if (fs.existsSync(faviconSvgPath)) {
      res.type('image/svg+xml').sendFile(faviconSvgPath);
      return;
    }
    res.status(204).end();
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = resolveRequestOrigin(req);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.type('application/xml; charset=utf-8').send(buildSitemapXml(origin));
  });

  app.get('/robots.txt', (req, res) => {
    const origin = resolveRequestOrigin(req);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res
      .type('text/plain; charset=utf-8')
      .send(
        [
          'User-agent: *',
          'Allow: /',
          'Disallow: /yonetim',
          'Disallow: /antrenor',
          'Disallow: /profil',
          'Disallow: /antrenmanlarim',
          'Disallow: /favoriler',
          'Disallow: /paylas',
          'Disallow: /giris',
          'Disallow: /kayit',
          `Sitemap: ${origin}/sitemap.xml`,
          '',
        ].join('\n')
      );
  });

  app.use(
    express.json({
      limit: '5mb',
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    })
  );
  app.use(express.urlencoded({ extended: false }));

  // Tek merkezli API rotaları (Vercel /api/* ile birebir aynı handler'lar)
  mountApiRoutes(app);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      root: ROOT_DIR,
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        allowedHosts: true,
      },
      appType: 'custom',
    });

    // Geliştirme modunda VitePWA kapalı olduğundan manifest.webmanifest JSON olarak sunulur
    app.get('/manifest.webmanifest', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.type('application/manifest+json; charset=utf-8').send({
        id: '/',
        name: 'Akın Fitness Salonu',
        short_name: 'Akın Fitness',
        description:
          'Akıllı ekipman rehberi, çevrimdışı antrenman kaydı, beslenme takibi ve QR üyelik sistemi.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait-primary',
        theme_color: '#121416',
        background_color: '#121416',
        lang: 'tr',
        categories: ['fitness', 'health', 'sports'],
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      });
    });

    // Önizleme tarayıcılarında önceden önbelleğe alınmış eski SW kayıtlarını otomatik temizle
    app.get(['/dev-sw.js', '/sw.js'], (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.type('application/javascript; charset=utf-8');
      res.send(`
self.addEventListener('install', () => {
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    } catch {}
    try {
      await self.registration.unregister();
    } catch {}
  })());
});
`);
    });

    app.use(vite.middlewares);

    app.get('*', async (req, res, next) => {
      try {
        const rawTemplate = fs.readFileSync(devIndexHtmlPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(
          req.originalUrl,
          rawTemplate
        );
        const html = injectRouteSeoIntoHtml(
          transformed,
          req.path,
          resolveRequestOrigin(req),
          'tr'
        );
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.status(200).send(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    app.use(
      '/assets',
      express.static(path.join(distPath, 'assets'), {
        maxAge: '1y',
        immutable: true,
      })
    );

    // Service Worker ve Web App Manifest hiçbir zaman bayat önbellekten dönmemeli
    app.get(['/sw.js', '/manifest.webmanifest', '/registerSW.js'], (req, res, next) => {
      const target = path.join(distPath, req.path.replace(/^\/+/, ''));
      if (!fs.existsSync(target)) {
        next();
        return;
      }
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      if (req.path.endsWith('.webmanifest')) {
        res.type('application/manifest+json');
      } else {
        res.type('application/javascript');
      }
      res.sendFile(target);
    });

    app.use(
      express.static(distPath, {
        index: false,
        maxAge: '1h',
      })
    );

    app.get('*', (req, res) => {
      if (!fs.existsSync(indexHtmlPath)) {
        res
          .status(500)
          .send(
            'Üretim derlemesi bulunamadı. Lütfen önce "npm run build" çalıştırın.'
          );
        return;
      }
      const rawHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
      const html = injectRouteSeoIntoHtml(
        rawHtml,
        req.path,
        resolveRequestOrigin(req),
        'tr'
      );
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.status(200).send(html);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Server (${isProduction ? 'production' : 'development'}) listening on http://0.0.0.0:${PORT}`
    );
  });
}

void startServer();
