# Akın Fitness Salonu

Spor salonu üyeleri, antrenörler ve yöneticiler için geliştirilmiş akıllı salon rehberi ve üyelik platformu.

## Özellikler

- **Üyeler için:** Canlı alet video/form rehberi, vücut haritası, yapay zekâ destekli antrenman ve beslenme planlayıcı, kalori/su takibi, grup dersleri, QR giriş ve üyelik yönetimi
- **Antrenörler ve yöneticiler için:** Koçluk ve randevu paneli, üye/rol yönetimi, kupon/kampanya ve raporlama araçları
- **Çoklu dil & KVKK:** Türkçe / İngilizce dil desteği, veri indirme ve hesap silme hakları

## Teknolojiler

- **Önyüz:** React, TypeScript, Vite, Tailwind CSS
- **Sunucu:** Node.js, Express
- **Veri & Kimlik Doğrulama:** Firebase Authentication & Cloud Firestore
- **Yapay Zekâ:** Google Gemini API (`@google/genai`)

## Kurulum ve Çalıştırma

**Gereksinim:** Node.js **26+** (`24.12+`)

```bash
# 1. Bağımlılıkları yükleyin
npm ci

# 2. Ortam değişkenlerini hazırlayın (Windows PowerShell: Copy-Item .env.example .env)
cp .env.example .env

# 3. Geliştirme sunucusunu başlatın (http://localhost:3000)
npm run dev
```

> Yapay zekâ özelliklerinin çalışması için `.env` dosyasına `GEMINI_API_KEY` girin. Diğer tüm özellikler anahtar olmadan da çalışır.

## Temel Komutlar

| Komut | Açıklama |
| --- | --- |
| `npm run dev` | Geliştirme sunucusunu başlatır (`http://localhost:3000`) |
| `npm run build` | İstemci ve sunucu üretim derlemesini oluşturur |
| `npm run start` | Üretim derlemesini çalıştırır |
| `npm run lint` | TypeScript tip kontrolünü çalıştırır |
| `npm test` | Birim ve bileşen testlerini çalıştırır |
| `npm run test:e2e` | Uçtan uca tarayıcı (Playwright) testlerini çalıştırır |
| `npx firebase-tools deploy --only firestore:rules` | Firestore güvenlik kurallarını Firebase'e yükler |
