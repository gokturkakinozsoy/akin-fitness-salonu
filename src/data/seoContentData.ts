import heroGymImg from '../assets/images/hero_fitness_gym_1792835357927.jpg';
import strengthZoneImg from '../assets/images/equipment_strength_machines_1792835358931.jpg';
import cardioZoneImg from '../assets/images/equipment_cardio_zone_1792835360430.jpg';
import functionalZoneImg from '../assets/images/gallery_functional_zone_1797945988888.jpg';
import studioClassesImg from '../assets/images/gallery_studio_classes_1797945993799.jpg';
import recoveryLoungeImg from '../assets/images/gallery_recovery_lounge_1797945989514.jpg';
import nutritionBlogImg from '../assets/images/blog_nutrition_prep_1797945995001.jpg';
import kadikoyExteriorImg from '../assets/images/local_kadikoy_exterior_1797945992075.jpg';
import latPulldownImg from '../assets/images/lat_pulldown_station_1795701953839.jpg';
import legPressImg from '../assets/images/leg_press_station_1795701955308.jpg';
import rowingErgImg from '../assets/images/rowing_ergometer_station_1795701955261.jpg';
import curvedTreadmillImg from '../assets/images/curved_treadmill_station_1795701955511.jpg';

import type {
  BlogArticle,
  GalleryItem,
  LocalSeoDistrict,
  VirtualTourZone,
} from '../types/fitness';

export interface ExtendedFaqItem {
  id: string;
  category:
    | 'Üyelik & Fiyatlandırma'
    | 'Antrenman & PT'
    | 'Hijyen & Donanım'
    | 'QR Giriş & Dondurma'
    | 'Beslenme & Ölçüm';
  question: string;
  answer: string;
}

export const BLOG_ARTICLES: BlogArticle[] = [
  {
    slug: 'hipertrofi-icin-haftalik-hacim-ve-progressive-overload-rehberi',
    title: 'Hipertrofi İçin Haftalık Hacim ve Progressive Overload Rehberi',
    excerpt:
      'Kas gelişimini platonun ötesine taşımak için kas grubu başına ideal haftalık set sayısı, RIR yönetimi ve ağırlık artırma protokolü.',
    category: 'Antrenman',
    readTimeMin: 6,
    publishedAt: '2026-04-02',
    authorName: 'Akın Özsoy',
    authorTitle: 'Baş Antrenör & Kuvvet Koçu',
    coverImage: strengthZoneImg,
    coverAlt: 'Akın Fitness Salonu serbest ağırlık ve güç istasyonları',
    keywords: [
      'hipertrofi',
      'progressive overload',
      'haftalık set sayısı',
      'kas geliştirme rehberi',
    ],
    keyTakeaways: [
      'Büyük kas grupları için haftada 10–16 kaliteli çalışma seti (RIR 1–3) en verimli gelişim aralığıdır.',
      'Aynı kas grubunu haftada en az 2 kez çalıştırmak protein sentez penceresini optimize eder.',
      'Ağırlık artırmak tek yol değildir; tekrar sayısı, tempo kontrolü ve hareket açıklığı da progressive overload sağlar.',
    ],
    sections: [
      {
        heading: 'Kaliteli Hacim Nedir? Çöp Setlerden Nasıl Kaçınılır?',
        paragraphs: [
          'Bir antrenman programında toplam set sayısını körü körüne artırmak yerine, her setin mekanik gerilim kalitesine odaklanmak gerekir. Isınma setleri haftalık hacme dahil edilmez; yalnızca tükenişe 1 ila 3 tekrar kala (RIR 1–3) bitirilen setler kas liflerinde anlamlı adaptasyon yaratır.',
          'Tek bir seansta aynı kas grubuna 10’dan fazla set yüklemek merkezî sinir sistemi yorgunluğunu büyütür ve son setlerin kalitesini düşürür. Bunun yerine haftalık hacmi 2 farklı güne bölmek çok daha yüksek güç çıktısı verir.',
        ],
        bulletPoints: [
          'Yeni başlayanlar: Kas grubu başına haftada 8–10 çalışma seti',
          'Orta seviye sporcular: Kas grubu başına haftada 12–16 çalışma seti',
          'İleri seviye dönemleme: 4–6 haftalık yüklenme sonrası 1 hafta deload',
        ],
      },
      {
        heading: 'Çift İlerleme (Double Progression) Modeli Nasıl Uygulanır?',
        paragraphs: [
          'Örneğin Lat Pulldown hareketinde 3x8–12 tekrar aralığını hedeflediğinizde, seçtiğiniz ağırlıkla tüm 3 sette temiz formla 12 tekrara ulaşana kadar ağırlığı sabit tutun. Üç sette de 12 tekrar çıktığında ağırlığı 2.5–5 kg artırın ve tekrar 8 tekrar bandından başlayın.',
        ],
        callout:
          'İpucu: Akın Fitness üye panelindeki Antrenman Takip ekranında haftalık set hacminizi ve tahmini 1RM gelişiminizi kaydederek her hafta %2–5 kontrollü artış yakalayabilirsiniz.',
      },
      {
        heading: 'Dinlenme Sürelerini Doğru Ayarlayın',
        paragraphs: [
          'Squat, Leg Press ve Bench Press gibi çok eklemli bileşik hareketlerde setler arası 2–3 dakika dinlenmek bir sonraki setteki tekrar performansını %20’ye kadar korur. İzolasyon hareketlerinde ise 60–90 saniye dinlenme yeterlidir.',
        ],
      },
    ],
  },
  {
    slug: 'yag-yakimi-ve-kas-koruma-icin-gunluk-protein-makro-hesabi',
    title: 'Yağ Yakımı ve Kas Koruma İçin Günlük Protein & Makro Hesabı',
    excerpt:
      'Kalori açığındayken kas kaybı yaşamadan yağ oranını düşürmek için bilimsel protein, karbonhidrat ve öğün zamanlaması stratejisi.',
    category: 'Beslenme',
    readTimeMin: 7,
    publishedAt: '2026-03-28',
    authorName: 'Dyt. Selin Karahan',
    authorTitle: 'Spor Beslenmesi Danışmanı',
    coverImage: nutritionBlogImg,
    coverAlt: 'Yüksek proteinli dengeli sporcu öğün hazırlığı',
    keywords: [
      'yağ yakımı beslenme',
      'günlük protein ihtiyacı',
      'kalori açığı',
      'makro hesaplama',
    ],
    keyTakeaways: [
      'Sürdürülebilir yağ kaybı için TDEE değerinin %15–20 altında (günlük 300–500 kcal) açık bırakın.',
      'Kalori açığında kas kütlesini korumak için kilogram başına 1.8–2.2 g protein hedefleyin.',
      'Karbonhidratları özellikle antrenman öncesi ve sonrası öğünlere yoğunlaştırarak performansı koruyun.',
    ],
    sections: [
      {
        heading: 'Neden Agresif Kalori Açıkları Ters Teper?',
        paragraphs: [
          'Günlük enerji ihtiyacının 800–1000 kcal altına inen şok diyetler ilk iki haftada hızlı tartı kaybı yaratsa da bu kaybın önemli kısmı glikojen, su ve kas dokusundan gelir. Ayrıca NEAT (günlük spontane hareket) düşer ve 3. haftadan sonra kontrolsüz yeme atakları başlar.',
          'Haftalık vücut ağırlığının %0.5–0.8’i kadar yavaş ve istikrarlı bir düşüş, hem güç değerlerinizi korumanızı hem de yağ kütlesini kalıcı olarak azaltmanızı sağlar.',
        ],
      },
      {
        heading: 'Öğün Başına Protein Dağılımı',
        paragraphs: [
          'Kas protein sentezini gün boyu aktif tutmak için günlük protein hedefini 3–4 ana öğüne eşit bölün. Her öğünde 25–40 gram yüksek biyoyararlanımlı protein (yumurta, tavuk, hindi, balık, süzme yoğurt, lor veya baklagil+tahıl kombinasyonu) alınması idealdir.',
        ],
        bulletPoints: [
          'Antrenmandan 90 dk önce: Kompleks karbonhidrat + orta düzey protein (ör. yulaf + yoğurt + muz)',
          'Antrenmandan sonraki 2 saat içinde: 30–40 g protein + hızlı/orta glisemik karbonhidrat',
          'Gece yatmadan önce: Yavaş sindirilen kazein kaynağı (lor peyniri veya kefir)',
        ],
        callout:
          'Beslenme Takibi sayfamızda boy, kilo ve aktivite düzeyinize göre otomatik TDEE ve makro hedeflerinizi anında hesaplayabilirsiniz.',
      },
    ],
  },
  {
    slug: 'kardiyo-mu-agirlik-mi-yag-yakimi-icin-en-etkili-siralama',
    title: 'Kardiyo mu Ağırlık mı? Yağ Yakımı İçin En Etkili Sıralama',
    excerpt:
      'Kuvvet antrenmanı ile Zone 2 kardiyo ve HIIT seanslarını aynı haftada çakıştırmadan birleştirmenin bilimsel yolu.',
    category: 'Antrenman',
    readTimeMin: 5,
    publishedAt: '2026-03-19',
    authorName: 'Emre Yalçın',
    authorTitle: 'Performans & Kondisyon Eğitmeni',
    coverImage: cardioZoneImg,
    coverAlt: 'Akın Fitness Salonu kardiyo ve kondisyon bölümü',
    keywords: [
      'kardiyo mu ağırlık mı',
      'zone 2 kardiyo',
      'hiit antrenmanı',
      'yağ yakımı programı',
    ],
    keyTakeaways: [
      'Aynı seansta ikisini yapıyorsanız önce 5–8 dk hafif ısınma, ardından kuvvet antrenmanı, en son kardiyo uygulayın.',
      'Haftada 2–3 kez 30–40 dk Zone 2 (konuşabilir tempo) kardiyo toparlanmayı baltalamadan yağ oksidasyonunu artırır.',
      'HIIT seanslarını bacak gününden hemen önceye değil, ayrı bir güne veya üst vücut sonrasına yerleştirin.',
    ],
    sections: [
      {
        heading: 'Girişim Etkisi (Interference Effect) Nedir?',
        paragraphs: [
          'Ağırlık antrenmanından hemen önce yapılan 45 dakikalık yüksek tempolu koşu, kas içi glikojen depolarını tüketir ve bacaklardaki nöromüsküler gücü azaltır. Bu durum kuvvet seansında kaldırabileceğiniz ağırlığı düşürerek kas koruma sinyalini zayıflatır.',
          'Bu yüzden önceliğiniz kas kütlesi ve fit bir görünümse kuvvet antrenmanına tam enerjiyle başlayın; kardiyoyu antrenman bitimine (15–25 dk orta tempo) veya dinlenme günlerine yerleştirin.',
        ],
      },
      {
        heading: 'Örnek Haftalık Hibrit Program',
        paragraphs: [
          'Salonda 4 gün geçiren bir üye için en sürdürülebilir model 3 gün Tam Vücut veya Üst/Alt kuvvet + 2 kez 30 dk Zone 2 eğimli yürüyüş / kürek ergometresi + 1 kez 15 dk kavisli koşu bandı intervali şeklindedir.',
        ],
      },
    ],
  },
  {
    slug: 'spor-salonuna-ilk-kez-baslayanlar-icin-30-gunluk-adaptasyon-plani',
    title: 'Spor Salonuna İlk Kez Başlayanlar İçin 30 Günlük Adaptasyon Planı',
    excerpt:
      'İlk ay sakatlanmadan, aşırı kas ağrısı yaşamadan alışkanlık kazanmanızı sağlayacak 3 günlük tam vücut başlangıç rehberi.',
    category: 'Başlangıç',
    readTimeMin: 6,
    publishedAt: '2026-03-10',
    authorName: 'Akın Özsoy',
    authorTitle: 'Baş Antrenör & Kuvvet Koçu',
    coverImage: heroGymImg,
    coverAlt: 'Akın Fitness Salonu modern antrenman alanı genel görünüm',
    keywords: [
      'spora yeni başlayanlar',
      '30 günlük fitness programı',
      'full body başlangıç',
      'spor salonu rehberi',
    ],
    keyTakeaways: [
      'İlk 4 haftanın ana hedefi maksimum ağırlık kaldırmak değil, hareket formunu oturtmak ve haftada 3 gün salona gelme alışkanlığı kurmaktır.',
      'Her hareketi 2–3 set x 10–12 tekrar aralığında, kontrollü 2 saniyelik iniş temposuyla uygulayın.',
      'İlk gün 45 dakikayı aşmayan seanslar ikinci gün aşırı hamlık ağrısını (DOMS) önler.',
    ],
    sections: [
      {
        heading: '1. ve 2. Hafta: Eklem Adaptasyonu ve Temel Kalıplar',
        paragraphs: [
          'İnsan vücudunun altı temel hareket kalıbı vardır: çömelme (Leg Press / Goblet Squat), kalça menteşesi (RDL), yatay itiş (Chest Press), yatay çekiş (Seated Row), dikey çekiş (Lat Pulldown) ve gövde stabilizasyonu (Plank). İlk iki hafta bu 6 kalıbı makineler ve hafif dambıllarla öğrenmek en güvenli yoldur.',
        ],
        bulletPoints: [
          'Pazartesi · Çarşamba · Cuma düzeni ile aralarda 48 saat toparlanma bırakın',
          'Her seans başında 7 dk dinamik ısınma (omuz çemberi, kalça mobilitesi, hafif kürek)',
          'Egzersiz aralarında su tüketimini ihmal etmeyin (seans başına 500–750 ml)',
        ],
      },
      {
        heading: '3. ve 4. Hafta: Ritmi Sabitleyin',
        paragraphs: [
          'Üçüncü haftadan itibaren ağırlıkları %5–10 oranında artırabilir, her seti kaydetmeye başlayabilirsiniz. Unutmayın: İlk 30 günü aksatmadan tamamlayan üyelerin %84’ü 6. ayda da düzenli spora devam etmektedir.',
        ],
      },
    ],
  },
  {
    slug: 'uyku-magnezyum-ve-aktif-toparlanma-kas-gelisiminin-gizli-yarisi',
    title: 'Uyku, Hidrasyon ve Aktif Toparlanma: Kas Gelişiminin Gizli Yarısı',
    excerpt:
      'Antrenman salonda uyaranı verir; asıl kas onarımı, hormon dengesi ve güç artışı uyku ve toparlanma sürecinde gerçekleşir.',
    category: 'Toparlanma',
    readTimeMin: 5,
    publishedAt: '2026-02-26',
    authorName: 'Dyt. Selin Karahan',
    authorTitle: 'Spor Beslenmesi Danışmanı',
    coverImage: recoveryLoungeImg,
    coverAlt: 'Akın Fitness Salonu toparlanma ve protein bar alanı',
    keywords: [
      'kas toparlanma',
      'uyku ve kas gelişimi',
      'aktif dinlenme',
      'hidrasyon',
    ],
    keyTakeaways: [
      'Günde 6 saatin altında uyuyan sporcularda büyüme hormonu salınımı düşer ve kortizol yükselir.',
      'Vücut ağırlığının %2’si kadar sıvı kaybı bile kuvvet çıktısını %10–15 azaltır.',
      'Dinlenme günlerinde 20–30 dk yürüyüş ve foam roller çalışması kas ağrısını hızla dağıtır.',
    ],
    sections: [
      {
        heading: '7–8 Saatlik Kaliteli Uyku Neden Supplementlerden Önemlidir?',
        paragraphs: [
          'Derin uyku (NREM evre 3) fazında kas liflerindeki mikro yırtıklar onarılır ve motor beceriler pekişir. Haftada 4 gün ağır çalışan bir sporcunun 5.5 saat uykuyla aldığı sonuç, aynı programla 7.5 saat uyuyan bir sporcunun gerisinde kalır.',
        ],
      },
      {
        heading: 'Antrenman Sonrası Toparlanma Protokolü',
        paragraphs: [
          'Seans bitiminde 5 dakika düşük tempolu soğuma yürüyüşü ve temel statik esneme nabzı sakinleştirir. Ardından elektrolit içeren su ve protein-karbonhidrat dengeli bir öğünle glikojen depoları hızla yenilenir.',
        ],
      },
    ],
  },
  {
    slug: 'fonksiyonel-antrenman-ve-grup-dersleri-ile-atletik-kondisyon',
    title: 'Fonksiyonel Antrenman ve Grup Dersleri ile Atletik Kondisyon',
    excerpt:
      'Sled push, kettlebell, battle rope ve grup enerjisiyle sadece estetik değil; dayanıklı, çevik ve ağrısız bir vücut inşa edin.',
    category: 'Antrenman',
    readTimeMin: 5,
    publishedAt: '2026-02-14',
    authorName: 'Emre Yalçın',
    authorTitle: 'Performans & Kondisyon Eğitmeni',
    coverImage: functionalZoneImg,
    coverAlt: 'Akın Fitness Salonu fonksiyonel antrenman ve sled pisti alanı',
    keywords: [
      'fonksiyonel antrenman',
      'grup dersleri',
      'kettlebell',
      'atletik performans',
    ],
    keyTakeaways: [
      'Çok düzlemli (multi-planar) fonksiyonel hareketler bel ve omuz stabilitesini güçlendirir.',
      'Grup dersleri motivasyon ve devamlılık oranını bireysel antrenmana kıyasla belirgin biçimde artırır.',
      'Haftada 1–2 fonksiyonel seans klasik ağırlık antrenmanlarındaki çekirdek (core) gücünü yükseltir.',
    ],
    sections: [
      {
        heading: 'Günlük Hayat ve Spor Performansı İçin Fonksiyonel Güç',
        paragraphs: [
          'Kızak itme (sled push), farmer carry ve kettlebell swing gibi egzersizler vücudu izole parçalar yerine tek bir kinetik zincir olarak çalıştırır. Masa başı çalışanlarda sık görülen postür bozuklukları ve bel sertliği bu hareketlerle hızla iyileşir.',
        ],
      },
      {
        heading: 'Grup Derslerinin Psikolojik Avantajı',
        paragraphs: [
          'Aynı hedefe odaklanan bir grupla sabit saatte antrenman yapmak erteleme alışkanlığını ortadan kaldırır. Akın Fitness haftalık ders programımızda Pilates, HIIT, Spinning ve Fonksiyonel Kondisyon derslerine tek tıkla rezervasyon yapabilirsiniz.',
        ],
      },
    ],
  },
];

export const EXTENDED_FAQ_CATEGORIES = [
  'Tümü',
  'Üyelik & Fiyatlandırma',
  'Antrenman & PT',
  'Hijyen & Donanım',
  'QR Giriş & Dondurma',
  'Beslenme & Ölçüm',
] as const;

export const EXTENDED_FAQ_ITEMS: ExtendedFaqItem[] = [
  {
    id: 'faq-1',
    category: 'Üyelik & Fiyatlandırma',
    question: 'Üyelik paketleri nelerdir ve deneme antrenmanı ücretsiz mi?',
    answer:
      'Aylık, 3 aylık, 6 aylık ve 12 aylık esnek üyelik seçeneklerimiz mevcuttur. İlk kez gelecek misafirlerimiz için Ön Kayıt sayfasından 1 dakikalık form doldurarak ücretsiz tanışma turu ve başlangıç değerlendirme seansı randevusu alabilirsiniz.',
  },
  {
    id: 'faq-2',
    category: 'Üyelik & Fiyatlandırma',
    question: 'Öğrenci veya arkadaşını getir indirimi bulunuyor mu?',
    answer:
      'Evet. Geçerli öğrenci belgesiyle %15 öğrenci indirimi uygulanır. Ayrıca mevcut üyelerimiz Üyelik & QR sayfamızdaki kişisel davet kodunu paylaştığında hem davet eden hem yeni üye ek gün veya indirim kuponu kazanır.',
  },
  {
    id: 'faq-3',
    category: 'Üyelik & Fiyatlandırma',
    question: 'Üyelik ücretini kredi kartına taksit veya havale ile ödeyebilir miyim?',
    answer:
      '3, 6 ve 12 aylık paketlerde anlaşmalı kredi kartlarına vade farksız taksit, tek çekim veya EFT/havale ile ödeme yapabilirsiniz. Tüm ödeme makbuzlarınız üye panelinizde arşivlenir.',
  },
  {
    id: 'faq-4',
    category: 'QR Giriş & Dondurma',
    question: 'Salona giriş nasıl yapılır? Fiziksel kart taşımam gerekiyor mu?',
    answer:
      'Fiziksel karta gerek yoktur. Üye hesabınızdaki dijital QR kodunuzu turnikede okutarak temassız giriş-çıkış yapabilirsiniz. Tüm devam geçmişiniz ve haftalık seriniz otomatik olarak hesabınıza işlenir.',
  },
  {
    id: 'faq-5',
    category: 'QR Giriş & Dondurma',
    question: 'Tatil veya sağlık durumunda üyeliğimi dondurabilir miyim?',
    answer:
      '3 aylık ve üzeri tüm üyeliklerde ücretsiz dondurma hakkı bulunur (3 aylıkta 15 gün, 6 aylıkta 30 gün, 12 aylıkta 60 güne kadar). Dondurma talebinizi doğrudan Üyelik panelinden tarih seçerek iletebilirsiniz.',
  },
  {
    id: 'faq-6',
    category: 'QR Giriş & Dondurma',
    question: 'Salonun çalışma saatleri nedir ve en sakin saatler hangileridir?',
    answer:
      'Hafta içi 06:30 – 23:00, hafta sonu 08:00 – 22:00 saatleri arasında açığız. 07:00–11:30 ve 14:00–16:30 arası en ferah saatlerdir. Üst menüdeki Canlı Doluluk göstergesinden anlık yoğunluğu her zaman görebilirsiniz.',
  },
  {
    id: 'faq-7',
    category: 'Antrenman & PT',
    question: 'Yeni başlayanlar için ücretsiz program hazırlanıyor mu?',
    answer:
      'Evet. Üyeliğiniz başladığında eğitmenlerimizle 30 dakikalık vücut analizi ve hedef görüşmesi yapılır; ilk 6 haftalık kişisel başlangıç programınız dijital panelinize tanımlanır.',
  },
  {
    id: 'faq-8',
    category: 'Antrenman & PT',
    question: 'Birebir Personal Training (PT) seansları nasıl işler?',
    answer:
      'Sertifikalı antrenörlerimizle 10, 20 veya 30 derslik PT paketleri alabilirsiniz. Antrenörünüz haftalık programınızı, ağırlık artışlarınızı, postür analizlerinizi ve randevu takviminizi doğrudan Antrenmanlarım ekranınız üzerinden yönetir.',
  },
  {
    id: 'faq-9',
    category: 'Antrenman & PT',
    question: 'Grup dersleri üyeliğe dahil mi?',
    answer:
      'Pilates, Fonksiyonel HIIT, Spinning ve Mobilite grup derslerimiz tüm standart ve premium üyeliklere dahildir. Kontenjan takibi için Ders Programı sayfasından tek tıkla yerinizi ayırtabilirsiniz.',
  },
  {
    id: 'faq-10',
    category: 'Hijyen & Donanım',
    question: 'Soyunma odalarında kilitli dolap, havlu ve duş imkânı var mı?',
    answer:
      'Evet. Her üye için şifreli/kilitli kişisel dolap, sıcak duş kabinleri, saç kurutma makineleri ve gün boyu periyodik temizlenen hijyen alanları standarttır. Antrenman sırasında kişisel küçük havlu ve temiz salon ayakkabısı kullanılması zorunludur.',
  },
  {
    id: 'faq-11',
    category: 'Hijyen & Donanım',
    question: 'Havalandırma ve ekipman bakımı nasıl sağlanıyor?',
    answer:
      'Salonumuzda %100 taze hava beslemeli HEPA filtreli iklimlendirme sistemi kesintisiz çalışır. Tüm kablolu istasyonlar, koşu bantları ve serbest ağırlıklar haftalık teknik kontrol listesiyle denetlenir; ayrıca Geri Bildirim kutusundan bildirilen her teknik detay aynı gün işleme alınır.',
  },
  {
    id: 'faq-12',
    category: 'Hijyen & Donanım',
    question: 'Otopark veya toplu taşıma ulaşımı nasıl?',
    answer:
      'Kadıköy merkez şubemiz Metro, Marmaray ve Metrobüs duraklarına 4–6 dakika yürüme mesafesindedir. Araçla gelen üyelerimiz için anlaşmalı kapalı otoparkta ilk 2 saat ücretsiz kullanım sunulmaktadır.',
  },
  {
    id: 'faq-13',
    category: 'Beslenme & Ölçüm',
    question: 'Vücut yağ-kas ölçümü (InBody) ne sıklıkla yapılıyor?',
    answer:
      'Üyelerimiz her ay ücretsiz olarak segmental vücut analizi ölçümü yaptırabilir. Yağ oranı, kas kütlesi ve bel-kalça ölçümleriniz Antrenmanlarım > Vücut Analizi grafiğinde geçmişe dönük takip edilir.',
  },
  {
    id: 'faq-14',
    category: 'Beslenme & Ölçüm',
    question: 'Beslenme ve makro takibini uygulama içinden yapabilir miyim?',
    answer:
      'Evet. Beslenme Takibi sayfasında günlük kalori, protein, karbonhidrat, yağ ve su hedeflerinizi takip edebilir, sağlıklı tarif kütüphanesine ulaşabilir ve AI Koç üzerinden hedefinize uygun öğün önerileri alabilirsiniz.',
  },
  {
    id: 'faq-15',
    category: 'Beslenme & Ölçüm',
    question: 'Protein bar ve sporcu içecekleri salonda mevcut mu?',
    answer:
      'Toparlanma & Protein Bar bölümümüzde taze whey protein shake, elektrolit içecekleri, soğuk kahve ve şekersiz yüksek proteinli atıştırmalıklar antrenman öncesi ve sonrası için her gün hazırdır.',
  },
];

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'gal-1',
    title: 'Ana Kuvvet & Serbest Ağırlık Platformu',
    subtitle: 'Olimpik barlar, yarışma tipi plakalar ve 6 adet power rack istasyonu',
    category: 'Kuvvet Alanı',
    image: strengthZoneImg,
    alt: 'Akın Fitness Salonu ana kuvvet ve serbest ağırlık platformu',
    areaSqm: '420 m²',
    equipmentHighlight: '6 Power Rack · 2.5–60 kg Dambıl Seti',
    capacityLabel: 'Aynı anda 28 sporcu',
  },
  {
    id: 'gal-2',
    title: 'Panoramik Kardiyo & Kondisyon Katı',
    subtitle: 'Eğim kontrollü koşu bantları, eliptik ve kondisyon bisikletleri',
    category: 'Kardiyo',
    image: cardioZoneImg,
    alt: 'Akın Fitness Salonu kardiyo ve koşu bandı katı',
    areaSqm: '260 m²',
    equipmentHighlight: '18 Akıllı Koşu Bandı · Nabız Takibi',
    capacityLabel: 'Sıra beklemeden kullanım',
  },
  {
    id: 'gal-3',
    title: 'Fonksiyonel Atletizm & Sled Pisti',
    subtitle: '25 metrelik suni çim kızak parkuru, kettlebell ve TRX kafesi',
    category: 'Fonksiyonel Alan',
    image: functionalZoneImg,
    alt: 'Akın Fitness Salonu fonksiyonel antrenman ve sled pisti',
    areaSqm: '210 m²',
    equipmentHighlight: '25 m Sled Track · Kettlebell · Battle Rope',
    capacityLabel: 'Hibrit & Atletik Çalışma',
  },
  {
    id: 'gal-4',
    title: 'Grup Dersleri & Pilates Stüdyosu',
    subtitle: 'Akustik ses yalıtımlı, doğal ışık alan geniş grup stüdyosu',
    category: 'Grup Stüdyosu',
    image: studioClassesImg,
    alt: 'Akın Fitness Salonu grup dersleri ve pilates stüdyosu',
    areaSqm: '185 m²',
    equipmentHighlight: 'Pilates · HIIT · Mobilite · Core',
    capacityLabel: 'Maks. 20 kişilik butik ders',
  },
  {
    id: 'gal-5',
    title: 'Toparlanma Alanı & Protein Bar',
    subtitle: 'Antrenman sonrası taze protein shake, espresso ve dinlenme köşesi',
    category: 'Toparlanma & Bar',
    image: recoveryLoungeImg,
    alt: 'Akın Fitness Salonu toparlanma alanı ve protein bar',
    areaSqm: '115 m²',
    equipmentHighlight: 'Protein Shake · Foam Roller · Masaj Tabancası',
    capacityLabel: 'Ücretsiz Wi-Fi & Lounge',
  },
  {
    id: 'gal-6',
    title: 'Kadıköy Merkez Şube Girişi & Cephe',
    subtitle: 'Kadıköy metro ve sahil hattına yürüme mesafesinde modern giriş',
    category: 'Dış Cephe & Lokasyon',
    image: kadikoyExteriorImg,
    alt: 'Akın Fitness Salonu Kadıköy dış cephe ve ana girişi',
    areaSqm: '1.450 m² Toplam',
    equipmentHighlight: 'QR Temassız Turnike · Anlaşmalı Otopark',
    capacityLabel: '06:30 – 23:00 Açık',
  },
  {
    id: 'gal-7',
    title: 'Üst Sırt & Lat Pulldown İstasyonu',
    subtitle: 'Biyomekanik açılı kablo istasyonları ve ergonomik tutuş barları',
    category: 'Kuvvet Alanı',
    image: latPulldownImg,
    alt: 'Lat Pulldown sırt çalışma istasyonu',
    areaSqm: 'Kuvvet Bölgesi B',
    equipmentHighlight: 'Çift Makara · 5 kg Mikro Artış',
    capacityLabel: 'İzolasyon & Sırt Gelişimi',
  },
  {
    id: 'gal-8',
    title: '45° Leg Press & Alt Vücut Alanı',
    subtitle: 'Ağır yük kapasiteli lineer rulmanlı alt vücut makineleri',
    category: 'Kuvvet Alanı',
    image: legPressImg,
    alt: '45 derece Leg Press bacak çalışma istasyonu',
    areaSqm: 'Kuvvet Bölgesi A',
    equipmentHighlight: '450 kg Yük Kapasitesi · Emniyet Kilidi',
    capacityLabel: 'Bacak & Kalça Performansı',
  },
  {
    id: 'gal-9',
    title: 'Kürek Ergometresi & Metabolik İstasyon',
    subtitle: 'Tam vücut kardiyo ve watt bazlı interval ölçüm ekranları',
    category: 'Kardiyo',
    image: rowingErgImg,
    alt: 'Kürek ergometresi kondisyon istasyonu',
    areaSqm: 'Kardiyo Bölgesi B',
    equipmentHighlight: 'Hava Dirençli · 500m Pace Monitörü',
    capacityLabel: 'Düşük Eklem Baskısı',
  },
  {
    id: 'gal-10',
    title: 'Kavisli (Curved) Sprint Koşu Bandı',
    subtitle: 'Motorsuz doğal koşu mekaniği ile %30 daha yüksek kalori harcaması',
    category: 'Fonksiyonel Alan',
    image: curvedTreadmillImg,
    alt: 'Motorsuz kavisli sprint koşu bandı',
    areaSqm: 'Performans Hattı',
    equipmentHighlight: 'Anlık Hızlanma · Sprint & HIIT',
    capacityLabel: 'Atletik Kondisyon',
  },
];

export const VIRTUAL_TOUR_ZONES: VirtualTourZone[] = [
  {
    id: 'entrance',
    name: 'Karşılama & QR Turnike Girişi',
    shortLabel: '1. Giriş',
    floorLabel: 'Zemin Kat',
    areaSqm: '120 m²',
    description:
      'Kadıköy merkezdeki ana girişimiz, QR kodla saniyeler içinde geçiş sağlayan temassız turnike sistemi ve danışma masasıyla sizi karşılar.',
    image: kadikoyExteriorImg,
    alt: 'Akın Fitness Salonu ana giriş ve dış cephe sanal tur görünümü',
    highlights: [
      'Temassız dijital QR turnike',
      'Ücretsiz tanışma turu ve InBody randevu masası',
      'Anlaşmalı otopark ve metroya 5 dk yürüme',
    ],
    hotspots: [
      {
        id: 'hs-ent-1',
        xPct: 48,
        yPct: 58,
        label: 'QR Turnike & Üye Girişi',
        detail:
          'Telefonunuzdaki dijital QR kodu okutarak fiziksel kart taşımadan saniyeler içinde giriş yaparsınız.',
        spec: 'Anlık canlı doluluk senkronizasyonu',
        targetZoneId: 'strength',
      },
      {
        id: 'hs-ent-2',
        xPct: 76,
        yPct: 44,
        label: 'Resepsiyon & Toparlanma Barı',
        detail:
          'Antrenman öncesi ön kayıt, dolap desteği ve antrenman sonrası protein shake servisi.',
        spec: 'Hafta içi 06:30 – 23:00 açık',
        targetZoneId: 'recovery',
      },
    ],
    nextZoneIds: ['strength', 'recovery'],
  },
  {
    id: 'strength',
    name: 'Ana Kuvvet & Serbest Ağırlık Alanı',
    shortLabel: '2. Kuvvet',
    floorLabel: 'Zemin Kat · Ana Salon',
    areaSqm: '420 m²',
    description:
      '6 olimpik power rack, 2.5–60 kg arası tam dambıl serisi ve biyomekanik açılı plaka yüklemeli makinelerle profesyonel hipertrofi ve kuvvet alanı.',
    image: strengthZoneImg,
    alt: 'Akın Fitness Salonu kuvvet alanı sanal tur görünümü',
    highlights: [
      '6 adet olimpik squat & bench rack',
      'Darbe emici 30 mm kauçuk ağırlık zemini',
      'Sırt, göğüs ve bacak için izole makine hatları',
    ],
    hotspots: [
      {
        id: 'hs-str-1',
        xPct: 28,
        yPct: 52,
        label: 'Olimpik Power Rack Hattı',
        detail:
          'Güvenlik barlı squat ve deadlift platformları; yarışma standardı 20 kg olimpik barlarla donatılmıştır.',
        spec: '6 bağımsız istasyon · Sıra beklemeden çalışma',
      },
      {
        id: 'hs-str-2',
        xPct: 68,
        yPct: 60,
        label: 'Serbest Dambıl & Bench Alanı',
        detail:
          '2.5 kg’dan 60 kg’a kadar çift setli dambıl rafı ve ayarlanabilir profesyonel sehpalar.',
        spec: 'Her ağırlıkta çift set stoğu',
        targetZoneId: 'functional',
      },
      {
        id: 'hs-str-3',
        xPct: 50,
        yPct: 30,
        label: 'HEPA Taze Hava İklimlendirme',
        detail:
          'Yoğun akşam saatlerinde dahi oksijen kalitesini sabit tutan merkezi havalandırma.',
        spec: 'Saatte 8 kez tam hava yenileme',
      },
    ],
    nextZoneIds: ['cardio', 'functional', 'entrance'],
  },
  {
    id: 'cardio',
    name: 'Panoramik Kardiyo & Ergometre Katı',
    shortLabel: '3. Kardiyo',
    floorLabel: '1. Kat · Ön Cephe',
    areaSqm: '260 m²',
    description:
      'Geniş cam cephesiyle gün ışığı alan kardiyo katında koşu bantları, eliptikler, merdiven tırmanıcılar ve kürek ergometreleri bulunur.',
    image: cardioZoneImg,
    alt: 'Akın Fitness Salonu kardiyo katı sanal tur görünümü',
    highlights: [
      '18 adet darbe emici koşu bandı',
      'Kürek ergometresi & merdiven tırmanıcı',
      'Kişisel nabız bölgesi (Zone 2 / HIIT) ekranları',
    ],
    hotspots: [
      {
        id: 'hs-car-1',
        xPct: 36,
        yPct: 56,
        label: 'Akıllı Koşu Bandı Hattı',
        detail:
          'Eklem dostu süspansiyonlu koşu yüzeyleri, %15 eğim seçeneği ve Bluetooth nabız eşleşmesi.',
        spec: '18 cihaz · Geniş aralık yerleşimi',
      },
      {
        id: 'hs-car-2',
        xPct: 74,
        yPct: 48,
        label: 'Fonksiyonel & Sprint Geçişi',
        detail:
          'Kardiyo ısınmanızı tamamladıktan sonra doğrudan sled pisti ve kavisli koşu bantlarına geçebilirsiniz.',
        spec: '15 metre mesafe',
        targetZoneId: 'functional',
      },
    ],
    nextZoneIds: ['strength', 'functional', 'studio'],
  },
  {
    id: 'functional',
    name: 'Fonksiyonel Atletizm & Sled Pisti',
    shortLabel: '4. Fonksiyonel',
    floorLabel: '1. Kat · Doğu Kanadı',
    areaSqm: '210 m²',
    description:
      '25 metrelik kızak (sled) pisti, çok istasyonlu rig kafesi, plyometrik kutular, kettlebell setleri ve kavisli sprint koşu bantlarıyla dinamik performans bölgesi.',
    image: functionalZoneImg,
    alt: 'Akın Fitness Salonu fonksiyonel antrenman bölgesi sanal tur',
    highlights: [
      '25 m suni çim kızak (sled) itme parkuru',
      '4–32 kg arası döküm kettlebell serisi',
      'Motorsuz kavisli koşu bantları & battle rope',
    ],
    hotspots: [
      {
        id: 'hs-fun-1',
        xPct: 46,
        yPct: 68,
        label: '25 Metre Sled Parkuru',
        detail:
          'Patlayıcı bacak kuvveti, kondisyon ve düşük eklem stresli metabolik bitiriciler için özel çim zemin.',
        spec: '2 adet ağır hizmet kızak + hız paraşütü',
      },
      {
        id: 'hs-fun-2',
        xPct: 24,
        yPct: 42,
        label: 'Çoklu Rig & Barfiks Kafesi',
        detail:
          'TRX askı ekipmanları, gymnastic halkalar, sağlık topları ve barfiks istasyonları.',
        spec: 'Aynı anda 12 sporcu çalışabilir',
      },
      {
        id: 'hs-fun-3',
        xPct: 80,
        yPct: 48,
        label: 'Grup Dersleri Stüdyosuna Geç',
        detail: 'Pilates, HIIT ve mobilite derslerinin yapıldığı stüdyo hemen yanda.',
        spec: 'Günlük 8+ grup seansı',
        targetZoneId: 'studio',
      },
    ],
    nextZoneIds: ['studio', 'strength', 'cardio'],
  },
  {
    id: 'studio',
    name: 'Grup Dersleri & Pilates Stüdyosu',
    shortLabel: '5. Stüdyo',
    floorLabel: '1. Kat · Stüdyo',
    areaSqm: '185 m²',
    description:
      'Yumuşak şok emici zemin, boydan boya ayna hattı, dengeli akustik ses sistemi ve maksimum 20 kişilik butik kontenjanla grup dersleri stüdyosu.',
    image: studioClassesImg,
    alt: 'Akın Fitness Salonu grup dersleri stüdyosu sanal tur',
    highlights: [
      'Pilates, Fonksiyonel HIIT, Mobilite ve Core dersleri',
      'Online ders rezervasyonu & bekleme listesi',
      'Her seans sonrası UV & yüzey hijyeni',
    ],
    hotspots: [
      {
        id: 'hs-stu-1',
        xPct: 52,
        yPct: 62,
        label: 'Şok Emici Stüdyo Zemini',
        detail:
          'Sıçrama ve yer egzersizlerinde diz ve bilekleri koruyan çok katmanlı spor parkesi.',
        spec: 'Maks. 20 kişi · Kişi başı 9 m² alan',
      },
      {
        id: 'hs-stu-2',
        xPct: 22,
        yPct: 44,
        label: 'Toparlanma Alanına Geç',
        detail: 'Ders çıkışı protein bar ve soğuma/esneme alanına geçebilirsiniz.',
        spec: 'Zemin kata doğrudan merdiven erişimi',
        targetZoneId: 'recovery',
      },
    ],
    nextZoneIds: ['recovery', 'functional', 'cardio'],
  },
  {
    id: 'recovery',
    name: 'Toparlanma Lounge & Protein Bar',
    shortLabel: '6. Lounge',
    floorLabel: 'Zemin Kat · Lounge',
    areaSqm: '115 m²',
    description:
      'Antrenman sonrası taze hazırlanan protein shake’ler, filtre kahve, masaj tabancası / foam roller istasyonu ve sakin çalışma-dinlenme masaları.',
    image: recoveryLoungeImg,
    alt: 'Akın Fitness Salonu toparlanma alanı ve protein bar sanal tur',
    highlights: [
      'Taze whey protein shake & elektrolit barı',
      'Foam roller ve mobilite ekipmanları',
      'Yüksek hızlı Wi-Fi ve antrenman sonrası dinlenme',
    ],
    hotspots: [
      {
        id: 'hs-rec-1',
        xPct: 38,
        yPct: 54,
        label: 'Protein & Kahve Barı',
        detail:
          'Antrenman sonrası ilk 30 dakika içinde 28 g izole protein shake, soğuk demleme kahve ve şekersiz barlar.',
        spec: 'Üye hesabına hızlı temassız ödeme',
      },
      {
        id: 'hs-rec-2',
        xPct: 72,
        yPct: 60,
        label: 'Kuvvet Alanına Dön',
        detail: 'Ana serbest ağırlık ve makine katına geri dönün.',
        spec: 'Doğrudan geçiş',
        targetZoneId: 'strength',
      },
    ],
    nextZoneIds: ['entrance', 'strength', 'studio'],
  },
];

export const LOCAL_SEO_DISTRICTS: LocalSeoDistrict[] = [
  {
    slug: 'kadikoy-fitness-salonu',
    path: '/kadikoy-fitness-salonu',
    districtName: 'Kadıköy',
    headline: 'Kadıköy Fitness Salonu — 1.450 m² Modern Spor ve Performans Merkezi',
    seoTitle: 'Kadıköy Fitness Salonu | Akın Fitness — QR Giriş, PT & Grup Dersleri',
    seoDescription:
      'Kadıköy merkezde Metro ve Marmaray’a 5 dakika mesafede 1.450 m² fitness salonu. Serbest ağırlık, fonksiyonel sled pisti, canlı doluluk takibi ve ücretsiz deneme turu.',
    heroImage: kadikoyExteriorImg,
    heroAlt: 'Kadıköy merkezdeki Akın Fitness Salonu dış cephe görünümü',
    address: 'Caferağa Mah. Moda Cad. No: 84, Kadıköy / İstanbul',
    neighborhoods: ['Moda', 'Caferağa', 'Rasimpaşa', 'Osmanağa', 'Fenerbahçe', 'Acıbadem'],
    geo: { lat: 40.9879, lng: 29.0285 },
    openingHoursText: 'Hafta içi 06:30 – 23:00 · Hafta sonu 08:00 – 22:00',
    distanceMetrics: [
      { landmark: 'Kadıköy Metro & İskele', time: '5 dk', mode: 'Yürüme' },
      { landmark: 'Ayrılık Çeşmesi Marmaray', time: '7 dk', mode: 'Yürüme' },
      { landmark: 'Söğütlüçeşme Metrobüs', time: '6 dk', mode: 'Yürüme' },
      { landmark: 'Moda Sahili', time: '4 dk', mode: 'Yürüme' },
    ],
    highlights: [
      {
        title: 'Sıra Beklemeden Akşam Antrenmanı',
        detail:
          'Kadıköy’ün en yoğun iş çıkışı saatlerinde bile 6 power rack, 18 koşu bandı ve canlı doluluk göstergesi sayesinde antrenmanınız bölünmez.',
      },
      {
        title: 'Dijital QR Giriş & Akıllı Antrenman Takibi',
        detail:
          'Turnikeden telefonunuzdaki QR kodla geçin; haftalık set hacminizi, 1RM rekorlarınızı ve beslenme makrolarınızı tek panelden yönetin.',
      },
      {
        title: 'Üyeliğe Dahil Butik Grup Dersleri',
        detail:
          'Pilates, Fonksiyonel HIIT, Spinning ve Mobilite derslerine ek ücret ödemeden uygulama üzerinden yerinizi ayırtın.',
      },
    ],
    testimonials: [
      {
        name: 'Mert Demirtaş',
        role: 'Moda · Yazılım Mühendisi',
        result: '6 ayda -9 kg yağ kaybı & 120 kg Deadlift',
        quote:
          'Kadıköy’de akşam 19:00’da squat rack sırası beklemediğim tek salon. Canlı doluluk ekranına bakıp çıkıyorum, 5 dakikada salondayım.',
      },
      {
        name: 'Zeynep Aksoy',
        role: 'Caferağa · Mimar',
        result: 'Haftada 4 gün düzenli Pilates & Kuvvet',
        quote:
          'Soyunma odalarının hijyeni ve havalandırması gerçekten fark yaratıyor. PT desteğiyle bel ağrılarım 2 ayda tamamen geçti.',
      },
    ],
    faqs: [
      {
        question: 'Kadıköy şubesinde ücretsiz deneme antrenmanı nasıl alabilirim?',
        answer:
          'Ön Kayıt sayfasından hedefinizi ve uygun gününüzü seçerek 1 dakikada randevu oluşturabilirsiniz. Eğitmenimiz sizi karşılar ve 1.450 m² alanı birlikte gezersiniz.',
      },
      {
        question: 'Kadıköy Akın Fitness’a araçla gelenler için otopark var mı?',
        answer:
          'Evet, binamızın 80 metre yanında bulunan anlaşmalı kapalı otoparkta üyelerimize ilk 2 saat ücretsiz otopark desteği sağlıyoruz.',
      },
      {
        question: 'Kadıköy fitness salonu üyelik fiyatları ne kadar?',
        answer:
          'Aylık, 3 aylık, 6 aylık ve yıllık şeffaf paketlerimizi Üyelik & QR sayfasında güncel fiyatlarıyla inceleyebilir, öğrenci veya erken kayıt avantajlarından yararlanabilirsiniz.',
      },
    ],
  },
  {
    slug: 'bagdat-caddesi-spor-salonu',
    path: '/bagdat-caddesi-spor-salonu',
    districtName: 'Bağdat Caddesi & Suadiye',
    headline: 'Bağdat Caddesi Spor Salonu — Butik Konfor & Profesyonel Performans',
    seoTitle: 'Bağdat Caddesi Spor Salonu | Akın Fitness — Suadiye & Caddebostan',
    seoDescription:
      'Bağdat Caddesi, Caddebostan ve Suadiye sakinleri için ferah, yüksek tavanlı spor salonu. Birebir PT, Pilates stüdyosu, InBody ölçümü ve protein bar.',
    heroImage: studioClassesImg,
    heroAlt: 'Bağdat Caddesi spor salonu grup stüdyosu ve modern fitness alanı',
    address: 'Caddebostan & Kadıköy Bağlantı Hattı · 10 dk Sahil Yolu Erişimi',
    neighborhoods: ['Caddebostan', 'Suadiye', 'Erenköy', 'Göztepe', 'Feneryolu', 'Kalamış'],
    geo: { lat: 40.9675, lng: 29.0642 },
    openingHoursText: 'Hafta içi 06:30 – 23:00 · Hafta sonu 08:00 – 22:00',
    distanceMetrics: [
      { landmark: 'Caddebostan Sahil', time: '8 dk', mode: 'Araç / Bisiklet' },
      { landmark: 'Feneryolu Marmaray', time: '5 dk', mode: 'Marmaray' },
      { landmark: 'Göztepe Parkı', time: '9 dk', mode: 'Araç' },
      { landmark: 'Kalamış Marina', time: '6 dk', mode: 'Yürüme / Araç' },
    ],
    highlights: [
      {
        title: 'Butik Stüdyo Kalitesinde Grup Dersleri',
        detail:
          'Maksimum 20 kişilik kontenjanla Pilates, Core ve Mobilite seanslarında eğitmeniniz her hareket formunuzu yakından takip eder.',
      },
      {
        title: 'Aylık InBody Segmental Vücut Analizi',
        detail:
          'Bağdat Caddesi’nde estetik, duruş düzeltme veya atletik kondisyon hedefleyen üyelerimiz için her ay ücretsiz kas-yağ ölçümü.',
      },
      {
        title: 'Toparlanma & Taze Protein Bar',
        detail:
          'Sabah koşusu veya iş çıkışı antrenmanınızın ardından soğuk kahveniz ve taze whey shake’iniz hazır.',
      },
    ],
    testimonials: [
      {
        name: 'Selin Yılmazer',
        role: 'Caddebostan · Marka Yöneticisi',
        result: '4 ayda %5.5 yağ oranı düşüşü',
        quote:
          'Kalabalık zincir salonlardan sıkılıp geçtim. Hem ekipman çeşitliliği hem de sakin atmosferiyle kendimi çok rahat hissediyorum.',
      },
      {
        name: 'Burak Tanrıverdi',
        role: 'Suadiye · Diş Hekimi',
        result: '14 haftalık kesintisiz antrenman serisi',
        quote:
          'Uygulamadaki antrenman takip ve beslenme modülü disiplinimi bambaşka seviyeye taşıdı.',
      },
    ],
    faqs: [
      {
        question: 'Bağdat Caddesi’nden salona ulaşım ne kadar sürer?',
        answer:
          'Marmaray ile Feneryolu veya Göztepe istasyonlarından 1–2 durakta, araçla ise sahil yolundan ortalama 8–10 dakikada ulaşabilirsiniz.',
      },
      {
        question: 'Sadece birebir Personal Training için kayıt olabilir miyim?',
        answer:
          'Evet, hedefinize özel 10, 20 veya 30 derslik PT paketlerimizi esnek üyelik seçenekleriyle kombine edebilirsiniz.',
      },
    ],
  },
  {
    slug: 'atasehir-fitness-salonu',
    path: '/atasehir-fitness-salonu',
    districtName: 'Ataşehir',
    headline: 'Ataşehir Fitness Salonu — İş Çıkışı Trafiğine Takılmadan Hızlı Antrenman',
    seoTitle: 'Ataşehir Fitness Salonu | Akın Fitness — Kurumsal Üyelik & Kuvvet',
    seoDescription:
      'Ataşehir ve Kozyatağı çalışanları için 06:30’dan 23:00’e açık modern fitness salonu. Kurumsal şirket avantajları, QR giriş ve fonksiyonel antrenman.',
    heroImage: functionalZoneImg,
    heroAlt: 'Ataşehir fitness salonu fonksiyonel antrenman ve atletizm alanı',
    address: 'Anadolu Yakası Metro Bağlantılı Merkez · Ataşehir’e 12 dk',
    neighborhoods: ['Batı Ataşehir', 'Kozyatağı', 'Barbaros', 'İçerenköy', 'Yenisahra'],
    geo: { lat: 40.9923, lng: 29.1244 },
    openingHoursText: 'Hafta içi 06:30 – 23:00 · Hafta sonu 08:00 – 22:00',
    distanceMetrics: [
      { landmark: 'Yenisahra M4 Metro', time: '9 dk', mode: 'M4 Metro' },
      { landmark: 'Kozyatağı İş Merkezleri', time: '11 dk', mode: 'M4 Metro' },
      { landmark: 'Finans Merkezi Hattı', time: '14 dk', mode: 'Araç' },
      { landmark: 'Ücretsiz Otopark Anlaşması', time: '2 Saat', mode: 'Üyelere Özel' },
    ],
    highlights: [
      {
        title: '06:30 Erken Açılış ile İş Öncesi Enerji',
        detail:
          'Ataşehir ve Finans Merkezi’nde çalışan profesyoneller için sabah 06:30’da açılan geniş duş, kilitli dolap ve espresso servisi.',
      },
      {
        title: 'Masa Başı Çalışanlara Özel Postür & Core Programı',
        detail:
          'Boyun, omuz ve bel gerginliğini çözen fonksiyonel kuvvet ve mobilite rutinleri uzman antrenörlerimizce planlanır.',
      },
      {
        title: 'Kurumsal Şirket Gruplarına Özel Paketler',
        detail:
          '5 kişi ve üzeri ekip kayıtlarında şirket çalışanlarına özel avantajlı yıllık üyelik koşulları sunulur.',
      },
    ],
    testimonials: [
      {
        name: 'Caner Öztürk',
        role: 'Batı Ataşehir · Finans Direktörü',
        result: 'Sabah 07:00 rutini ile 8 ayda +4 kg kas kütlesi',
        quote:
          'M4 metro hattı üzerinde olduğu için işten önce 50 dakikada antrenmanımı bitirip duşumu alıp ofise yetişebiliyorum.',
      },
    ],
    faqs: [
      {
        question: 'Ataşehir’deki şirketimiz için kurumsal fitness üyeliği yapıyor musunuz?',
        answer:
          'Evet. Ön Kayıt formundaki not bölümüne şirket adınızı ve tahmini kişi sayısını yazmanız yeterli; aynı gün kurumsal teklifimizi paylaşıyoruz.',
      },
      {
        question: 'Sabah 06:30’da geldiğimde duş ve saç kurutma alanı hazır oluyor mu?',
        answer:
          'Kesinlikle. Soyunma odalarımız açılış saatinden önce dezenfekte edilir ve tüm sıcak duş kabinleri 06:30’da kullanıma hazırdır.',
      },
    ],
  },
  {
    slug: 'uskudar-fitness-salonu',
    path: '/uskudar-fitness-salonu',
    districtName: 'Üsküdar & Acıbadem',
    headline: 'Üsküdar & Acıbadem Fitness Salonu — Marmaray ile 6 Dakika',
    seoTitle: 'Üsküdar & Acıbadem Fitness Salonu | Akın Fitness — Kadın & Erkek Üyelik',
    seoDescription:
      'Üsküdar, Acıbadem ve Altunizade’den Marmaray ve Metro ile dakikalar içinde ulaşabileceğiniz ferah, yüksek hijyenli fitness ve pilates merkezi.',
    heroImage: strengthZoneImg,
    heroAlt: 'Üsküdar ve Acıbadem fitness salonu modern kuvvet ekipmanları',
    address: 'Acıbadem & Kadıköy M4/Marmaray Hattı · Üsküdar’a 6 dk',
    neighborhoods: ['Acıbadem', 'Altunizade', 'Üsküdar Merkez', 'Koşuyolu', 'Kuzguncuk'],
    geo: { lat: 41.0234, lng: 29.0152 },
    openingHoursText: 'Hafta içi 06:30 – 23:00 · Hafta sonu 08:00 – 22:00',
    distanceMetrics: [
      { landmark: 'Acıbadem M4 Metro', time: '4 dk', mode: 'Metro' },
      { landmark: 'Üsküdar Marmaray', time: '6 dk', mode: 'Marmaray' },
      { landmark: 'Koşuyolu Parkı', time: '7 dk', mode: 'Araç' },
      { landmark: 'Altunizade Metrobüs', time: '8 dk', mode: 'Metrobüs' },
    ],
    highlights: [
      {
        title: 'Yüksek Hijyen ve Konforlu Soyunma Odaları',
        detail:
          'Gün boyu temizlenen geniş duş alanları, ayrı kişisel dolaplar ve taze hava beslemeli iklimlendirme ile güvenli ortam.',
      },
      {
        title: 'Başlangıç Dostu Eğitmen Desteği',
        detail:
          'İlk kez ağırlık çalışacak üyelerimiz için her cihazda doğru oturuş, nefes ve ağırlık ayarı eğitmenlerimizce birebir gösterilir.',
      },
      {
        title: 'Esnek Dondurma & Şeffaf Üyelik',
        detail:
          'Gizli kayıt ücreti veya sürpriz ek masraf yok; tatil dönemlerinizde üyeliğinizi panelden kolayca dondurabilirsiniz.',
      },
    ],
    testimonials: [
      {
        name: 'Elif Nazlı Kaya',
        role: 'Acıbadem · Eczacı',
        result: '5 ayda düzenli kuvvet & 10 km koşu kondisyonu',
        quote:
          'Acıbadem metrosundan tek durakla geliyorum. Hem ekipmanlar yepyeni hem de eğitmenler soru sorduğunuzda gerçekten ilgileniyor.',
      },
    ],
    faqs: [
      {
        question: 'Üsküdar ve Koşuyolu’ndan toplu taşımayla nasıl gelebilirim?',
        answer:
          'Üsküdar’dan Marmaray ile Ayrılık Çeşmesi durağında, Acıbadem’den ise M4 Metro ile Kadıköy durağında inerek 5 dakikada salonumuza yürüyebilirsiniz.',
      },
      {
        question: 'Daha önce hiç spor yapmadım, bana uygun program hazırlanır mı?',
        answer:
          'Evet. Üyelik başlangıcında yaptığımız ücretsiz vücut analizi sonrasında seviyenize uygun 30 günlük adaptasyon programı hazırlanır.',
      },
    ],
  },
  {
    slug: 'besiktas-spor-salonu',
    path: '/besiktas-spor-salonu',
    districtName: 'Beşiktaş & Vapur Hattı',
    headline: 'Beşiktaş’tan Vapur İle 20 Dakikada 1.450 m² Performans Merkezi',
    seoTitle: 'Beşiktaş – Kadıköy Hattı Spor Salonu | Akın Fitness Performans Merkezi',
    seoDescription:
      'Beşiktaş–Kadıköy vapur iskelesine 5 dakika mesafede olimpik serbest ağırlık, fonksiyonel sled pisti, grup dersleri ve profesyonel PT merkezi.',
    heroImage: cardioZoneImg,
    heroAlt: 'Beşiktaş Kadıköy hattı spor salonu kardiyo ve performans alanı',
    address: 'Kadıköy Vapur İskelesi’ne 5 dk Yürüme · Beşiktaş’tan Doğrudan Vapur',
    neighborhoods: ['Beşiktaş İskele', 'Ortaköy', 'Levent', 'Karaköy', 'Kabataş'],
    geo: { lat: 41.0422, lng: 29.0067 },
    openingHoursText: 'Hafta içi 06:30 – 23:00 · Hafta sonu 08:00 – 22:00',
    distanceMetrics: [
      { landmark: 'Beşiktaş – Kadıköy Vapuru', time: '20 dk', mode: 'Vapur + 5 dk Yürüme' },
      { landmark: 'Karaköy – Kadıköy Vapuru', time: '20 dk', mode: 'Vapur + 5 dk Yürüme' },
      { landmark: 'Kabataş İskelesi', time: '22 dk', mode: 'Vapur' },
      { landmark: 'Anadolu Yakası Geçişi', time: 'Kesintisiz', mode: 'Gece 23:00’e Kadar' },
    ],
    highlights: [
      {
        title: 'Avrupa–Anadolu Hattında Yaşayanlar İçin İdeal Lokasyon',
        detail:
          'Beşiktaş veya Karaköy’de çalışıp Anadolu Yakası’nda yaşayan üyelerimiz vapurdan indikleri anda 5 dakikada antrenmana başlar.',
      },
      {
        title: 'Olimpik Ağırlık & Atletik Kondisyon Bir Arada',
        detail:
          'Standart zincir salonlarda bulunmayan 25 m kızak pisti, kavisli koşu bantları ve 60 kg’a kadar serbest dambıl setleri.',
      },
      {
        title: 'Haftalık Challenge & Topluluk Motivasyonu',
        detail:
          'Aylık salon meydan okumalarına katılın, antrenman serinizi koruyun ve rozetler kazanın.',
      },
    ],
    testimonials: [
      {
        name: 'Kerem Arslan',
        role: 'Beşiktaş / Kadıköy · Ürün Tasarımcısı',
        result: 'Yıllık 180+ QR giriş & 100 kg Bench Press',
        quote:
          'Beşiktaş’taki ofisten çıkıp vapurla Kadıköy’e geçtiğimde eve gitmeden direkt salona uğruyorum. Ekipman kalitesi İstanbul’daki en iyilerden.',
      },
    ],
    faqs: [
      {
        question: 'Beşiktaş vapur iskelesinden salona yürümek ne kadar sürer?',
        answer:
          'Kadıköy–Beşiktaş vapur iskelesinden çıktıktan sonra Moda yönüne doğru yalnızca 5 dakikalık düz bir yürüyüşle salonumuza ulaşırsınız.',
      },
      {
        question: 'Sanal tur ile salonu gelmeden önce inceleyebilir miyim?',
        answer:
          'Evet! Sanal Tur sayfamızdan kuvvet, kardiyo, fonksiyonel pist, stüdyo ve protein bar alanlarımızın tamamını etkileşimli noktalarla gezebilirsiniz.',
      },
    ],
  },
];

export function getBlogArticleBySlug(slug?: string): BlogArticle | undefined {
  if (!slug) return undefined;
  return BLOG_ARTICLES.find((article) => article.slug === slug);
}

export function getLocalSeoDistrictByPath(
  pathname: string
): LocalSeoDistrict | undefined {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return LOCAL_SEO_DISTRICTS.find((item) => item.path === normalized);
}
