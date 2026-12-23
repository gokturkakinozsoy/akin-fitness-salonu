export type SupportedLang = 'tr' | 'en';

export interface RouteSeoMetadata {
  title: string;
  description: string;
  path: string;
  robots: string;
  ogType: 'website' | 'article';
}

const SITE_NAME = 'Akın Fitness Salonu';
const DEFAULT_ORIGIN = 'https://akinfitness.com';

interface BlogSeoEntry {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  authorName: string;
  category: string;
}

const BLOG_SEO_ENTRIES: readonly BlogSeoEntry[] = [
  {
    slug: 'hipertrofi-icin-haftalik-hacim-ve-progressive-overload-rehberi',
    title: 'Hipertrofi İçin Haftalık Hacim ve Progressive Overload Rehberi',
    description:
      'Kas gelişimini platonun ötesine taşımak için kas grubu başına ideal haftalık set sayısı, RIR yönetimi ve ağırlık artırma protokolü.',
    publishedAt: '2026-04-02',
    authorName: 'Akın Özsoy',
    category: 'Antrenman',
  },
  {
    slug: 'yag-yakimi-ve-kas-koruma-icin-gunluk-protein-makro-hesabi',
    title: 'Yağ Yakımı ve Kas Koruma İçin Günlük Protein & Makro Hesabı',
    description:
      'Kalori açığındayken kas kaybı yaşamadan yağ oranını düşürmek için bilimsel protein, karbonhidrat ve öğün zamanlaması stratejisi.',
    publishedAt: '2026-03-28',
    authorName: 'Dyt. Selin Karahan',
    category: 'Beslenme',
  },
  {
    slug: 'kardiyo-mu-agirlik-mi-yag-yakimi-icin-en-etkili-siralama',
    title: 'Kardiyo mu Ağırlık mı? Yağ Yakımı İçin En Etkili Sıralama',
    description:
      'Kuvvet antrenmanı ile Zone 2 kardiyo ve HIIT seanslarını aynı haftada çakıştırmadan birleştirmenin bilimsel yolu.',
    publishedAt: '2026-03-19',
    authorName: 'Emre Yalçın',
    category: 'Antrenman',
  },
  {
    slug: 'spor-salonuna-ilk-kez-baslayanlar-icin-30-gunluk-adaptasyon-plani',
    title: 'Spor Salonuna İlk Kez Başlayanlar İçin 30 Günlük Adaptasyon Planı',
    description:
      'İlk ay sakatlanmadan, aşırı kas ağrısı yaşamadan alışkanlık kazanmanızı sağlayacak 3 günlük tam vücut başlangıç rehberi.',
    publishedAt: '2026-03-10',
    authorName: 'Akın Özsoy',
    category: 'Başlangıç',
  },
  {
    slug: 'uyku-magnezyum-ve-aktif-toparlanma-kas-gelisiminin-gizli-yarisi',
    title: 'Uyku, Hidrasyon ve Aktif Toparlanma: Kas Gelişiminin Gizli Yarısı',
    description:
      'Antrenman salonda uyaranı verir; asıl kas onarımı, hormon dengesi ve güç artışı uyku ve toparlanma sürecinde gerçekleşir.',
    publishedAt: '2026-02-26',
    authorName: 'Dyt. Selin Karahan',
    category: 'Toparlanma',
  },
  {
    slug: 'fonksiyonel-antrenman-ve-grup-dersleri-ile-atletik-kondisyon',
    title: 'Fonksiyonel Antrenman ve Grup Dersleri ile Atletik Kondisyon',
    description:
      'Sled push, kettlebell, battle rope ve grup enerjisiyle sadece estetik değil; dayanıklı, çevik ve ağrısız bir vücut inşa edin.',
    publishedAt: '2026-02-14',
    authorName: 'Emre Yalçın',
    category: 'Antrenman',
  },
];

interface LocalSeoSummary {
  path: string;
  districtName: string;
  titleTr: string;
  descTr: string;
  address: string;
  lat: number;
  lng: number;
}

const LOCAL_SEO_SUMMARIES: readonly LocalSeoSummary[] = [
  {
    path: '/kadikoy-fitness-salonu',
    districtName: 'Kadıköy',
    titleTr:
      'Kadıköy Fitness Salonu | Akın Fitness — QR Giriş, PT & Grup Dersleri',
    descTr:
      'Kadıköy merkezde Metro ve Marmaray’a 5 dakika mesafede 1.450 m² fitness salonu. Serbest ağırlık, fonksiyonel sled pisti, canlı doluluk takibi ve ücretsiz deneme turu.',
    address: 'Caferağa Mah. Moda Cad. No: 84, Kadıköy / İstanbul',
    lat: 40.9879,
    lng: 29.0285,
  },
  {
    path: '/bagdat-caddesi-spor-salonu',
    districtName: 'Bağdat Caddesi & Suadiye',
    titleTr:
      'Bağdat Caddesi Spor Salonu | Akın Fitness — Suadiye & Caddebostan',
    descTr:
      'Bağdat Caddesi, Caddebostan ve Suadiye sakinleri için ferah, yüksek tavanlı spor salonu. Birebir PT, Pilates stüdyosu, InBody ölçümü ve protein bar.',
    address: 'Caddebostan & Kadıköy Bağlantı Hattı, Kadıköy / İstanbul',
    lat: 40.9675,
    lng: 29.0642,
  },
  {
    path: '/atasehir-fitness-salonu',
    districtName: 'Ataşehir',
    titleTr:
      'Ataşehir Fitness Salonu | Akın Fitness — Kurumsal Üyelik & Kuvvet',
    descTr:
      'Ataşehir ve Kozyatağı çalışanları için 06:30’dan 23:00’e açık modern fitness salonu. Kurumsal şirket avantajları, QR giriş ve fonksiyonel antrenman.',
    address: 'Anadolu Yakası M4 Metro Bağlantılı Merkez, İstanbul',
    lat: 40.9923,
    lng: 29.1244,
  },
  {
    path: '/uskudar-fitness-salonu',
    districtName: 'Üsküdar & Acıbadem',
    titleTr:
      'Üsküdar & Acıbadem Fitness Salonu | Akın Fitness — Pilates & Kuvvet',
    descTr:
      'Üsküdar, Acıbadem ve Altunizade’den Marmaray ve Metro ile dakikalar içinde ulaşabileceğiniz ferah, yüksek hijyenli fitness ve pilates merkezi.',
    address: 'Acıbadem & Kadıköy M4/Marmaray Hattı, İstanbul',
    lat: 41.0234,
    lng: 29.0152,
  },
  {
    path: '/besiktas-spor-salonu',
    districtName: 'Beşiktaş & Vapur Hattı',
    titleTr:
      'Beşiktaş – Kadıköy Hattı Spor Salonu | Akın Fitness Performans Merkezi',
    descTr:
      'Beşiktaş–Kadıköy vapur iskelesine 5 dakika mesafede olimpik serbest ağırlık, fonksiyonel sled pisti, grup dersleri ve profesyonel PT merkezi.',
    address: 'Kadıköy Vapur İskelesi 5 dk Yürüme, Kadıköy / İstanbul',
    lat: 41.0422,
    lng: 29.0067,
  },
];

const FAQ_SEO_HIGHLIGHTS = [
  {
    question: 'Üyelik paketleri nelerdir ve deneme antrenmanı ücretsiz mi?',
    answer:
      'Aylık, 3 aylık, 6 aylık ve 12 aylık esnek üyelik seçeneklerimiz mevcuttur. İlk kez gelecek misafirlerimiz için Ön Kayıt sayfasından ücretsiz tanışma turu randevusu alabilirsiniz.',
  },
  {
    question: 'Salona giriş nasıl yapılır? Fiziksel kart taşımam gerekiyor mu?',
    answer:
      'Fiziksel karta gerek yoktur. Üye hesabınızdaki dijital QR kodunuzu turnikede okutarak temassız giriş-çıkış yapabilirsiniz.',
  },
  {
    question: 'Tatil veya sağlık durumunda üyeliğimi dondurabilir miyim?',
    answer:
      '3 aylık ve üzeri tüm üyeliklerde 15 ila 60 güne kadar ücretsiz dondurma hakkı bulunur.',
  },
  {
    question: 'Grup dersleri üyeliğe dahil mi?',
    answer:
      'Pilates, Fonksiyonel HIIT, Spinning ve Mobilite grup derslerimiz tüm standart ve premium üyeliklere dahildir.',
  },
];

const ROUTE_META_MAP: Record<
  string,
  Record<SupportedLang, Omit<RouteSeoMetadata, 'path'>>
> = {
  '/': {
    tr: {
      title: 'Akın Fitness Salonu — Üyelik, Kayıt ve Akıllı Rehber',
      description:
        'Kayıt olmadan önce salonumuzu tanı, hedeflerine en uygun spor aletlerini keşfet ve sana özel antrenman rotanı oluştur.',
      robots: 'index, follow',
      ogType: 'website',
    },
    en: {
      title: 'Akın Fitness Gym — Membership, Smart Equipment Guide & AI Plans',
      description:
        'Explore our gym floor, inspect smart equipment guides, build AI workout plans, and check membership packages before joining.',
      robots: 'index, follow',
      ogType: 'website',
    },
  },
  '/kesfet': {
    tr: {
      title: 'Topluluk Antrenman Rotaları — Keşfet | Akın Fitness Salonu',
      description:
        'Üyelerin ve antrenörlerin paylaştığı güç, hipertrofi, yağ yakımı ve kardiyo antrenman rutinlerini incele ve uygula.',
      robots: 'index, follow',
      ogType: 'website',
    },
    en: {
      title: 'Community Workout Routines — Explore | Akın Fitness Gym',
      description:
        'Browse strength, hypertrophy, fat-loss, and conditioning workout routines shared by members and trainers.',
      robots: 'index, follow',
      ogType: 'website',
    },
  },
  '/rutin': {
    tr: {
      title: 'Antrenman Rutini Detayı | Akın Fitness Salonu',
      description:
        'Ekipman listesi, set/tekrar adımları ve antrenör onaylı çalışma rehberi ile paylaşılan antrenman rutini.',
      robots: 'index, follow',
      ogType: 'article',
    },
    en: {
      title: 'Workout Routine Details | Akın Fitness Gym',
      description:
        'Detailed shared workout plan including equipment list, exercise steps, sets, and rest intervals.',
      robots: 'index, follow',
      ogType: 'article',
    },
  },
  '/ders-programi': {
    tr: {
      title: 'Grup Ders Programı ve Canlı Doluluk | Akın Fitness Salonu',
      description:
        'Anlık salon doluluk oranını görüntüle, haftalık stüdyo ders programını incele ve grup derslerine kontenjan dolmadan kayıt ol.',
      robots: 'index, follow',
      ogType: 'website',
    },
    en: {
      title: 'Group Class Schedule & Live Occupancy | Akın Fitness Gym',
      description:
        'Check live gym occupancy, browse the weekly studio class schedule, and book your spot before capacity fills.',
      robots: 'index, follow',
      ogType: 'website',
    },
  },
  '/uyelik': {
    tr: {
      title: 'Üyelik Paketleri ve QR Giriş | Akın Fitness Salonu',
      description:
        'Aylık, 3 aylık ve yıllık salon üyelik paketlerini incele, QR kod ile hızlı turnike girişi yap ve devamlılığını takip et.',
      robots: 'index, follow',
      ogType: 'website',
    },
    en: {
      title: 'Membership Packages & QR Check-In | Akın Fitness Gym',
      description:
        'Compare flexible gym membership plans, generate your instant QR check-in pass, and track gym attendance.',
      robots: 'index, follow',
      ogType: 'website',
    },
  },
  '/beslenme': {
    tr: {
      title: 'Beslenme ve Kalori Takip Modülü | Akın Fitness Salonu',
      description:
        'Günlük kalori hedefi, protein-karbonhidrat-yağ makroları, su takibi ve hedefe özel beslenme önerileri.',
      robots: 'index, follow',
      ogType: 'website',
    },
    en: {
      title: 'Nutrition & Calorie Tracker | Akın Fitness Gym',
      description:
        'Track daily calorie goals, protein/carbs/fat macros, hydration intake, and personalized meal suggestions.',
      robots: 'index, follow',
      ogType: 'website',
    },
  },
  '/blog': {
    tr: {
      title: 'Beslenme & Antrenman Rehberleri — Blog | Akın Fitness Salonu',
      description:
        'Hipertrofi, yağ yakımı, günlük protein hesabı, yeni başlayanlar için 30 günlük plan ve toparlanma üzerine bilimsel fitness blogu.',
      robots: 'index, follow',
      ogType: 'website',
    },
    en: {
      title: 'Nutrition & Training Guides — Blog | Akın Fitness Gym',
      description:
        'Evidence-based training, hypertrophy, fat-loss macro calculations, and recovery guides by Akın Fitness coaches.',
      robots: 'index, follow',
      ogType: 'website',
    },
  },
  '/sss': {
    tr: {
      title: 'Sıkça Sorulan Sorular (SSS) | Akın Fitness Salonu',
      description:
        'Üyelik paketleri, QR turnike girişi, üyelik dondurma, PT, grup dersleri, hijyen ve InBody ölçümü hakkında tüm yanıtlar.',
      robots: 'index, follow',
      ogType: 'website',
    },
    en: {
      title: 'Frequently Asked Questions (FAQ) | Akın Fitness Gym',
      description:
        'Answers about membership packages, QR check-in, freeze rights, personal training, hygiene, and body composition scans.',
      robots: 'index, follow',
      ogType: 'website',
    },
  },
  '/galeri': {
    tr: {
      title: 'Salon Galerisi — 1.450 m² Ekipman & Alanlar | Akın Fitness Salonu',
      description:
        'Olimpik kuvvet alanı, panoramik kardiyo katı, 25 m fonksiyonel sled pisti, grup stüdyosu ve protein bar fotoğrafları.',
      robots: 'index, follow',
      ogType: 'website',
    },
    en: {
      title: 'Gym Photo Gallery — Equipment & Zones | Akın Fitness Gym',
      description:
        'Explore photos of our Olympic strength floor, panoramic cardio deck, 25 m sled turf, group studio, and recovery bar.',
      robots: 'index, follow',
      ogType: 'website',
    },
  },
  '/sanal-tur': {
    tr: {
      title: '360° İnteraktif Salon Sanal Turu | Akın Fitness Salonu',
      description:
        'Kadıköy merkezdeki 1.450 m² spor salonumuzu gelmeden önce etkileşimli noktalar ve oda geçişleriyle sanal olarak gezin.',
      robots: 'index, follow',
      ogType: 'website',
    },
    en: {
      title: 'Interactive Gym Virtual Tour | Akın Fitness Gym',
      description:
        'Walk through all 6 training zones of Akın Fitness interactively with equipment hotspots before visiting.',
      robots: 'index, follow',
      ogType: 'website',
    },
  },
  '/geri-bildirim': {
    tr: {
      title: 'Geri Bildirim, NPS & Şikâyet-Öneri Kutusu | Akın Fitness Salonu',
      description:
        'Antrenman sonrası 15 saniyelik NPS anketine katılın veya anonim şikâyet, öneri ve ekipman arıza bildirimi iletin.',
      robots: 'index, follow',
      ogType: 'website',
    },
    en: {
      title: 'Member Feedback, NPS & Suggestion Box | Akın Fitness Gym',
      description:
        'Share a quick post-workout NPS rating or submit anonymous suggestions and equipment maintenance reports.',
      robots: 'index, follow',
      ogType: 'website',
    },
  },
  '/on-kayit': {
    tr: {
      title: 'Ücretsiz Ön Kayıt ve Deneme Randevusu | Akın Fitness Salonu',
      description:
        'Hedefine ve seviyene göre 1 dakikalık ön kayıt oluştur, salonumuzu ücretsiz deneyimle ve tanışma randevunu planla.',
      robots: 'index, follow',
      ogType: 'website',
    },
    en: {
      title: 'Free Pre-Registration & Trial Visit | Akın Fitness Gym',
      description:
        'Book a complimentary gym tour and onboarding session tailored to your fitness goal and experience level.',
      robots: 'index, follow',
      ogType: 'website',
    },
  },
  '/kvkk': {
    tr: {
      title: 'KVKK Aydınlatma Metni ve Veri Hakları | Akın Fitness Salonu',
      description:
        '6698 sayılı KVKK kapsamında kişisel veri işleme amaçları, açık rıza tercihleri ve hesap/veri silme haklarınız.',
      robots: 'index, follow',
      ogType: 'website',
    },
    en: {
      title: 'Privacy Notice & Data Rights (KVKK) | Akın Fitness Gym',
      description:
        'Learn how personal data is processed under Law No. 6698, manage consent settings, or request account deletion.',
      robots: 'index, follow',
      ogType: 'website',
    },
  },
  '/giris': {
    tr: {
      title: 'Üye Girişi | Akın Fitness Salonu',
      description: 'Akın Fitness Salonu üye hesabınıza giriş yapın.',
      robots: 'noindex, nofollow',
      ogType: 'website',
    },
    en: {
      title: 'Member Sign In | Akın Fitness Gym',
      description: 'Sign in to your Akın Fitness Gym member account.',
      robots: 'noindex, nofollow',
      ogType: 'website',
    },
  },
  '/kayit': {
    tr: {
      title: 'Yeni Üye Kaydı | Akın Fitness Salonu',
      description: 'Akın Fitness Salonu dijital rehberine ücretsiz kaydolun.',
      robots: 'noindex, nofollow',
      ogType: 'website',
    },
    en: {
      title: 'Create Account | Akın Fitness Gym',
      description: 'Create your free Akın Fitness Gym digital member account.',
      robots: 'noindex, nofollow',
      ogType: 'website',
    },
  },
  '/private': {
    tr: {
      title: 'Üye Paneli | Akın Fitness Salonu',
      description:
        'Antrenman kayıtlarınız, profil ayarlarınız ve size özel salon yönetim araçları.',
      robots: 'noindex, nofollow',
      ogType: 'website',
    },
    en: {
      title: 'Member Workspace | Akın Fitness Gym',
      description:
        'Your workout tracker, profile settings, and gym management dashboard.',
      robots: 'noindex, nofollow',
      ogType: 'website',
    },
  },
};

export function resolveRouteSeoMeta(
  pathname: string,
  lang: SupportedLang = 'tr'
): RouteSeoMetadata {
  const cleanPath =
    (pathname.split('?')[0].split('#')[0] || '/').replace(/\/+$/, '') || '/';

  if (cleanPath.startsWith('/blog/')) {
    const slug = cleanPath.slice('/blog/'.length);
    const post = BLOG_SEO_ENTRIES.find((item) => item.slug === slug);
    if (post) {
      return {
        title: `${post.title} | ${SITE_NAME}`,
        description: post.description,
        path: cleanPath,
        robots: 'index, follow',
        ogType: 'article',
      };
    }
  }

  const localDistrict = LOCAL_SEO_SUMMARIES.find((d) => d.path === cleanPath);
  if (localDistrict) {
    return {
      title: localDistrict.titleTr,
      description: localDistrict.descTr,
      path: cleanPath,
      robots: 'index, follow',
      ogType: 'website',
    };
  }

  if (cleanPath.startsWith('/rutin/')) {
    const base = ROUTE_META_MAP['/rutin'][lang];
    return { ...base, path: cleanPath };
  }

  const privatePrefixes = [
    '/profil',
    '/antrenmanlarim',
    '/paylas',
    '/favoriler',
    '/yonetim',
    '/antrenor',
    '/sifremi-unuttum',
  ];
  if (privatePrefixes.some((prefix) => cleanPath.startsWith(prefix))) {
    return { ...ROUTE_META_MAP['/private'][lang], path: cleanPath };
  }

  const matchedKey =
    Object.keys(ROUTE_META_MAP).find(
      (key) =>
        key !== '/' &&
        key !== '/rutin' &&
        key !== '/private' &&
        cleanPath.startsWith(key)
    ) || '/';

  return {
    ...ROUTE_META_MAP[matchedKey][lang],
    path: cleanPath,
  };
}

export function resolveRouteJsonLd(
  pathname: string,
  origin: string = DEFAULT_ORIGIN
): Record<string, unknown> | null {
  const cleanOrigin = origin.replace(/\/$/, '');
  const cleanPath =
    (pathname.split('?')[0].split('#')[0] || '/').replace(/\/+$/, '') || '/';
  const pageUrl = `${cleanOrigin}${cleanPath}`;

  // 1. BlogPosting JSON-LD
  if (cleanPath.startsWith('/blog/')) {
    const slug = cleanPath.slice('/blog/'.length);
    const post = BLOG_SEO_ENTRIES.find((item) => item.slug === slug);
    if (post) {
      return {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.description,
        datePublished: post.publishedAt,
        articleSection: post.category,
        inLanguage: 'tr-TR',
        mainEntityOfPage: pageUrl,
        author: {
          '@type': 'Person',
          name: post.authorName,
        },
        publisher: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: cleanOrigin,
        },
      };
    }
  }

  // 2. FAQPage JSON-LD
  if (cleanPath === '/sss') {
    return {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQ_SEO_HIGHLIGHTS.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    };
  }

  // 3. ImageGallery JSON-LD
  if (cleanPath === '/galeri' || cleanPath === '/sanal-tur') {
    return {
      '@context': 'https://schema.org',
      '@type': 'ImageGallery',
      name:
        cleanPath === '/sanal-tur'
          ? 'Akın Fitness Salonu 360° Sanal Tur'
          : 'Akın Fitness Salonu Fotoğraf Galerisi',
      url: pageUrl,
      inLanguage: 'tr-TR',
      publisher: {
        '@type': 'ExerciseGym',
        name: SITE_NAME,
        url: cleanOrigin,
      },
    };
  }

  // 4. Local SEO ExerciseGym / LocalBusiness JSON-LD
  const district = LOCAL_SEO_SUMMARIES.find((d) => d.path === cleanPath);
  if (district) {
    return {
      '@context': 'https://schema.org',
      '@type': 'ExerciseGym',
      name: `${SITE_NAME} — ${district.districtName}`,
      description: district.descTr,
      url: pageUrl,
      priceRange: '₺₺',
      address: {
        '@type': 'PostalAddress',
        streetAddress: district.address,
        addressLocality: district.districtName,
        addressRegion: 'İstanbul',
        addressCountry: 'TR',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: district.lat,
        longitude: district.lng,
      },
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          opens: '06:30',
          closes: '23:00',
        },
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Saturday', 'Sunday'],
          opens: '08:00',
          closes: '22:00',
        },
      ],
    };
  }

  return null;
}

export interface SitemapUrlEntry {
  path: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
  lastmod?: string;
}

export function getSitemapEntries(): SitemapUrlEntry[] {
  const staticPages: SitemapUrlEntry[] = [
    { path: '/', changefreq: 'daily', priority: '1.0' },
    { path: '/kesfet', changefreq: 'daily', priority: '0.9' },
    { path: '/ders-programi', changefreq: 'daily', priority: '0.9' },
    { path: '/uyelik', changefreq: 'weekly', priority: '0.9' },
    { path: '/beslenme', changefreq: 'weekly', priority: '0.8' },
    { path: '/blog', changefreq: 'weekly', priority: '0.9' },
    { path: '/sss', changefreq: 'monthly', priority: '0.8' },
    { path: '/galeri', changefreq: 'monthly', priority: '0.8' },
    { path: '/sanal-tur', changefreq: 'monthly', priority: '0.8' },
    { path: '/geri-bildirim', changefreq: 'monthly', priority: '0.7' },
    { path: '/on-kayit', changefreq: 'weekly', priority: '0.8' },
    { path: '/kvkk', changefreq: 'monthly', priority: '0.4' },
  ];

  const blogEntries: SitemapUrlEntry[] = BLOG_SEO_ENTRIES.map((post) => ({
    path: `/blog/${post.slug}`,
    changefreq: 'monthly',
    priority: '0.8',
    lastmod: post.publishedAt,
  }));

  const localSeoEntries: SitemapUrlEntry[] = LOCAL_SEO_SUMMARIES.map((d) => ({
    path: d.path,
    changefreq: 'weekly',
    priority: '0.9',
  }));

  return [...staticPages, ...localSeoEntries, ...blogEntries];
}

export function buildSitemapXml(origin: string = DEFAULT_ORIGIN): string {
  const cleanOrigin = origin.replace(/\/$/, '');
  const urls = getSitemapEntries()
    .map((entry) => {
      const lastmodTag = entry.lastmod
        ? `\n    <lastmod>${entry.lastmod}</lastmod>`
        : '';
      return `  <url>\n    <loc>${cleanOrigin}${entry.path}</loc>${lastmodTag}\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function injectRouteSeoIntoHtml(
  html: string,
  pathname: string,
  origin: string = DEFAULT_ORIGIN,
  lang: SupportedLang = 'tr'
): string {
  const meta = resolveRouteSeoMeta(pathname, lang);
  const safeTitle = escapeHtmlAttr(meta.title);
  const safeDesc = escapeHtmlAttr(meta.description);
  const safeRobots = escapeHtmlAttr(meta.robots);
  const safeUrl = escapeHtmlAttr(`${origin.replace(/\/$/, '')}${meta.path}`);
  const safeImage = escapeHtmlAttr(`${origin.replace(/\/$/, '')}/og-image.png`);

  let output = html;
  output = output.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${safeTitle}</title>`
  );
  output = output.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  output = output.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${safeRobots}" />`
  );
  output = output.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  output = output.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  output = output.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${meta.ogType}" />`
  );
  output = output.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${safeUrl}" />`
  );
  output = output.replace(
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${safeImage}" />`
  );
  output = output.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  output = output.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );
  output = output.replace(
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${safeImage}" />`
  );
  output = output.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${safeUrl}" />`
  );
  output = output.replace(
    /<meta\s+property="og:site_name"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:site_name" content="${escapeHtmlAttr(SITE_NAME)}" />`
  );

  const jsonLd = resolveRouteJsonLd(pathname, origin);
  if (jsonLd) {
    const safeJson = JSON.stringify(jsonLd).replace(/</g, '\\u003c');
    const scriptTag = `<script type="application/ld+json" data-route-jsonld="true">${safeJson}</script>`;
    output = output.replace(/<\/head>/i, `  ${scriptTag}\n  </head>`);
  }

  return output;
}
