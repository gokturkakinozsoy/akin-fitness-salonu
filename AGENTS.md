# Akın Fitness Salonu — Geliştirme Rehberi (Antigravity / VS Code)

## Teknoloji ve Çalışma Ortamı
- **Node.js:** `26` (`.nvmrc`; Firebase paketleri Node >= 24.12 gerektirir)
- **İstemci:** React 19, Vite 8, Tailwind CSS 4, TypeScript, i18next (`tr` / `en`)
- **Sunucu & API:** Express (`server.ts` → `dist-server/server.js`), `/api/*` rotaları `api/_lib/router.ts` üzerinden bağlanır
- **Veri & Auth:** Firebase Auth + Cloud Firestore (`firebase-applet-config.json`)
- **AI:** `@google/genai` (sunucu tarafı, `GEMINI_API_KEY` yalnızca `.env` / ortam değişkeninden okunur)

## Önemli Notlar
- `firebase-applet-config.json` içindeki `firestoreDatabaseId` değerini (`ai-studio-aknfitnesssalonu-...`) **değiştirmeyin**; mevcut canlı Firestore veritabanının gerçek kimliğidir.
- Geliştirme sunucusunda Vite HMR kapalıdır (`hmr: false`, `ws: false`). Kod değişikliklerinden sonra tarayıcıda görmek için sunucuyu yeniden başlatmak gerekebilir.
- `.env` dosyasını asla commit etmeyin (`.gitignore` ile korunur).
- Windows uyumluluğu için `start`, `preview` ve `clean` komutları `cross-env` ve `rimraf` kullanır.

## Temel Komutlar
- `npm run dev` — Geliştirme sunucusu (`http://localhost:3000`)
- `npm run lint` — TypeScript tip kontrolü (`tsc --noEmit`)
- `npm run lint:rules` — Firestore güvenlik kuralları ESLint kontrolü
- `npm test` — Vitest birim/bileşen testleri
- `npm run build` — İstemci (`dist/`) ve sunucu (`dist-server/server.js`) üretim derlemesi
- `npm run start` — Üretim derlemesini çalıştırır
- `npm run clean` — Derleme ve test çıktılarını temizler
