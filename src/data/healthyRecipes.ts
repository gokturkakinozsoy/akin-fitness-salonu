import type { DietaryFilterTag, HealthyRecipeItem, MealType } from '../types/fitness';

export const DIETARY_FILTER_META: Record<
  DietaryFilterTag,
  { label: string; shortDesc: string }
> = {
  vegan: { label: 'Vegan', shortDesc: 'Hayvansal içerik yok' },
  vejetaryen: { label: 'Vejetaryen', shortDesc: 'Et ve balık içermez' },
  glutensiz: { label: 'Glutensiz', shortDesc: 'Buğday/arpa/çavdar yok' },
  laktozsuz: { label: 'Laktozsuz', shortDesc: 'Süt ve laktoz içermez' },
  kuruyemissiz: { label: 'Kuruyemişsiz', shortDesc: 'Badem/ceviz/fıstık yok' },
  ketojenik: { label: 'Düşük Karbonhidrat / Keto', shortDesc: 'Düşük net karbonhidrat' },
  'yuksek-protein': { label: 'Yüksek Protein', shortDesc: '25g+ protein' },
  helal: { label: 'Helal', shortDesc: 'Helal içerikli' },
};

export const HEALTHY_RECIPES_CATALOG: HealthyRecipeItem[] = [
  {
    id: 'rec_kirmizi_mercimek_bowl',
    title: 'Fırınlanmış Nohut & Kırmızı Mercimek Protein Kasesi',
    mealType: 'Öğle',
    goalTags: ['kilo-verme', 'form-koruma', 'baslangic'],
    dietaryTags: ['vegan', 'vejetaryen', 'glutensiz', 'laktozsuz', 'kuruyemissiz', 'yuksek-protein', 'helal'],
    allergens: [],
    prepTimeMin: 20,
    servings: 1,
    portionLabel: '1 büyük kase (~380g)',
    calories: 470,
    proteinG: 28,
    carbsG: 58,
    fatG: 12,
    ingredients: [
      '120 g haşlanmış kırmızı mercimek',
      '100 g baharatlı fırınlanmış nohut',
      '1 kase roka ve taze ıspanak',
      '1/2 adet avokado veya 1 tatlı kaşığı zeytinyağı',
      'Limon suyu, kimyon, sumak ve tuz',
    ],
    steps: [
      'Haşlanmış nohutları kimyon, kırmızı toz biber ve 1 çay kaşığı zeytinyağıyla 12 dk fırınlayın.',
      'Kase tabanına yeşillikleri ve ılık mercimeği yerleştirin.',
      'Üzerine çıtır nohutları ekleyip limonlu sosla servis edin.',
    ],
    tip: 'Tamamen bitkisel ve glutensiz; yüksek lif sayesinde uzun süre tokluk sağlar.',
  },
  {
    id: 'rec_izgara_tavuk_kinoa',
    title: 'Limon Kekikli Izgara Tavuk & Kinoa Tabağı',
    mealType: 'Öğle',
    goalTags: ['kas-gelistirme', 'form-koruma', 'kilo-verme'],
    dietaryTags: ['glutensiz', 'laktozsuz', 'kuruyemissiz', 'yuksek-protein', 'helal'],
    allergens: [],
    prepTimeMin: 22,
    servings: 1,
    portionLabel: '1 porsiyon (~400g)',
    calories: 540,
    proteinG: 48,
    carbsG: 46,
    fatG: 14,
    ingredients: [
      '180 g tavuk göğsü',
      '60 g kuru kinoa (haşlanmış ~160 g)',
      '100 g közlenmiş kapya biber ve kabak',
      '1 tatlı kaşığı zeytinyağı, taze kekik, limon kabuğu',
    ],
    steps: [
      'Kinoayı 1:2 su oranında 14 dakika haşlayın.',
      'Tavuk göğsünü kekik, karabiber ve limonla marine edip döküm tavada 6-7 dk mühürleyin.',
      'Közlenmiş sebzeler ve kinoa ile tabaklayın.',
    ],
    tip: 'Antrenman sonrası glikojen depolarını doldururken 48g temiz protein sunar.',
  },
  {
    id: 'rec_somon_avokado_keto',
    title: 'Fırın Somon, Kuşkonmaz & Avokado Salatası',
    mealType: 'Akşam',
    goalTags: ['kilo-verme', 'form-koruma', 'kas-gelistirme'],
    dietaryTags: ['glutensiz', 'laktozsuz', 'kuruyemissiz', 'ketojenik', 'yuksek-protein', 'helal'],
    allergens: ['balık'],
    prepTimeMin: 18,
    servings: 1,
    portionLabel: '1 porsiyon (~350g)',
    calories: 510,
    proteinG: 39,
    carbsG: 9,
    fatG: 34,
    ingredients: [
      '170 g fileto somon',
      '120 g kuşkonmaz veya brokoli',
      '1/2 adet olgun avokado',
      'Dereotu, limon suyu, deniz tuzu',
    ],
    steps: [
      'Somonu ve sebzeleri 190°C fırında 14 dakika pişirin.',
      'Avokado dilimleri ve limonlu dereotuyla sıcak servis edin.',
    ],
    tip: 'Omega-3 açısından zengin, düşük karbonhidratlı toparlanma akşam öğünü.',
  },
  {
    id: 'rec_tofu_scramble',
    title: 'Zerdeçallı Yüksek Protein Tofu Scramble',
    mealType: 'Kahvaltı',
    goalTags: ['kilo-verme', 'baslangic', 'form-koruma'],
    dietaryTags: ['vegan', 'vejetaryen', 'glutensiz', 'laktozsuz', 'kuruyemissiz', 'ketojenik', 'yuksek-protein', 'helal'],
    allergens: ['soya'],
    prepTimeMin: 12,
    servings: 1,
    portionLabel: '1 tava (~300g)',
    calories: 360,
    proteinG: 29,
    carbsG: 11,
    fatG: 21,
    ingredients: [
      '200 g sert tofu (ufalanmış)',
      '60 g mantar ve 1 avuç ıspanak',
      '1 çay kaşığı zerdeçal, karabiber, besin mayası',
      '1 tatlı kaşığı zeytinyağı',
    ],
    steps: [
      'Mantar ve ıspanakları zeytinyağında 3 dakika soteleyin.',
      'Ufalanmış tofuyu ve baharatları ekleyip 5 dakika karıştırarak pişirin.',
    ],
    tip: 'Yumurtasız, vegan ve ketojenik uyumlu pratik sabah proteini.',
  },
  {
    id: 'rec_lorlu_ispanak_omlet',
    title: 'Lor Peynirli & Ispanaklı 3 Yumurtalı Sporcu Omleti',
    mealType: 'Kahvaltı',
    goalTags: ['kas-gelistirme', 'kilo-verme', 'form-koruma'],
    dietaryTags: ['vejetaryen', 'glutensiz', 'kuruyemissiz', 'ketojenik', 'yuksek-protein', 'helal'],
    allergens: ['yumurta', 'süt'],
    prepTimeMin: 10,
    servings: 1,
    portionLabel: '1 büyük omlet (~280g)',
    calories: 390,
    proteinG: 34,
    carbsG: 7,
    fatG: 24,
    ingredients: [
      '3 adet orta boy yumurta',
      '80 g az yağlı tuzsuz lor peyniri',
      '1 avuç doğranmış ıspanak ve maydanoz',
      '1 çay kaşığı zeytinyağı, pul biber',
    ],
    steps: [
      'Yumurtaları lor peyniri ve baharatlarla çırpın.',
      'Yapışmaz tavada ıspanakları 1 dk çevirin, ardından karışımı döküp kısık ateşte pişirin.',
    ],
    tip: 'Düşük bütçeli, glutensiz ve sabah saatlerinde yüksek biyoyararlanımlı protein.',
  },
  {
    id: 'rec_chia_yulaf_vegan',
    title: 'Chia & Bezelye Proteinli Glutensiz Gece Yulafı',
    mealType: 'Kahvaltı',
    goalTags: ['kas-gelistirme', 'baslangic', 'form-koruma'],
    dietaryTags: ['vegan', 'vejetaryen', 'glutensiz', 'laktozsuz', 'kuruyemissiz', 'yuksek-protein', 'helal'],
    allergens: [],
    prepTimeMin: 5,
    servings: 1,
    portionLabel: '1 kavanoz (~330g)',
    calories: 430,
    proteinG: 30,
    carbsG: 52,
    fatG: 11,
    ingredients: [
      '55 g sertifikalı glutensiz yulaf ezmesi',
      '1 ölçek (30 g) vanilyalı bezelye proteini',
      '1 yemek kaşığı chia tohumu',
      '220 ml şekersiz yulaf veya hindistan cevizi sütü',
      '80 g yaban mersini veya çilek',
    ],
    steps: [
      'Tüm kuru malzemeleri kavanozda karıştırıp bitkisel sütü ekleyin.',
      'Buzdolabında en az 4 saat (veya gece boyu) dinlendirin; servis öncesi meyve ekleyin.',
    ],
    tip: 'Sabah antrenmanından 60-90 dk önce mideyi yormadan dengeli enerji verir.',
  },
  {
    id: 'rec_hindi_kofte_tatli_patates',
    title: 'Fırın Hindi Köfte & Baharatlı Tatlı Patates',
    mealType: 'Akşam',
    goalTags: ['kas-gelistirme', 'form-koruma'],
    dietaryTags: ['glutensiz', 'laktozsuz', 'kuruyemissiz', 'yuksek-protein', 'helal'],
    allergens: [],
    prepTimeMin: 25,
    servings: 1,
    portionLabel: '1 tabak (~410g)',
    calories: 560,
    proteinG: 44,
    carbsG: 54,
    fatG: 16,
    ingredients: [
      '180 g yağsız hindi kıyma',
      '200 g dilimlenmiş tatlı patates',
      'Rendelenmiş soğan, sarımsak, kimyon, kekik',
      '100 g buharda brokoli',
    ],
    steps: [
      'Tatlı patates dilimlerini 200°C fırında 20 dk pişirin.',
      'Hindi kıymayı baharatlarla yoğurup şekil verin, yağsız tavada veya fırında 12 dk pişirin.',
      'Buharda brokoli eşliğinde servis edin.',
    ],
    tip: 'Glisemik indeksi dengeli karbonhidrat ve yağsız kas desteği.',
  },
  {
    id: 'rec_suzme_yogurt_parfe',
    title: 'Süzme Yoğurt, Kabak Çekirdeği & Orman Meyveli Parfe',
    mealType: 'Ara Öğün',
    goalTags: ['kilo-verme', 'form-koruma', 'baslangic'],
    dietaryTags: ['vejetaryen', 'glutensiz', 'kuruyemissiz', 'helal'],
    allergens: ['süt'],
    prepTimeMin: 5,
    servings: 1,
    portionLabel: '1 kase (~260g)',
    calories: 275,
    proteinG: 21,
    carbsG: 24,
    fatG: 10,
    ingredients: [
      '200 g az yağlı süzme yoğurt',
      '60 g yaban mersini / frambuaz',
      '1 yemek kaşığı çiğ kabak çekirdeği',
      '1 çay kaşığı tarçın',
    ],
    steps: [
      'Süzme yoğurdu tarçınla çırpın.',
      'Üzerine meyveler ve kabak çekirdeğini ekleyip soğuk tüketin.',
    ],
    tip: 'Kuruyemiş alerjisi olanlar için çinko ve magnezyum zengini çıtır ara öğün.',
  },
  {
    id: 'rec_edamame_avokado_salata',
    title: 'Susamlı Edamame, Salatalık & Kinoa Ara Kasesi',
    mealType: 'Ara Öğün',
    goalTags: ['kilo-verme', 'form-koruma', 'baslangic'],
    dietaryTags: ['vegan', 'vejetaryen', 'glutensiz', 'laktozsuz', 'kuruyemissiz', 'helal'],
    allergens: ['soya', 'susam'],
    prepTimeMin: 10,
    servings: 1,
    portionLabel: '1 kase (~240g)',
    calories: 290,
    proteinG: 19,
    carbsG: 26,
    fatG: 12,
    ingredients: [
      '130 g ayıklanmış haşlanmış edamame',
      '1 adet doğranmış salatalık',
      '40 g haşlanmış kinoa',
      '1 çay kaşığı susam yağı, pirinç sirkesi ve taze soğan',
    ],
    steps: [
      'Haşlanmış edamame ve kinoayı soğutun.',
      'Salatalık ve sosla harmanlayıp tüketin.',
    ],
    tip: 'Öğleden sonra kan şekeri düşüşünü engelleyen ferah bitkisel ara öğün.',
  },
  {
    id: 'rec_ton_balikli_grek_salata',
    title: 'Zeytinyağlı Ton Balıklı & Avokadolu Protein Salatası',
    mealType: 'Öğle',
    goalTags: ['kilo-verme', 'baslangic'],
    dietaryTags: ['glutensiz', 'laktozsuz', 'kuruyemissiz', 'ketojenik', 'yuksek-protein', 'helal'],
    allergens: ['balık'],
    prepTimeMin: 8,
    servings: 1,
    portionLabel: '1 büyük kase (~340g)',
    calories: 410,
    proteinG: 38,
    carbsG: 12,
    fatG: 23,
    ingredients: [
      '160 g süzülmüş light ton balığı',
      '1/2 avokado, çeri domates, salatalık, kırmızı soğan',
      'Bol akdeniz yeşilliği ve limon',
    ],
    steps: [
      'Sebzeleri iri doğrayıp kaseye alın.',
      'Ton balığı ve avokadoyu ekleyip limonlu zeytinyağı gezdirin.',
    ],
    tip: 'Pişirme gerektirmeyen, 8 dakikada hazır yüksek proteinli öğle seçeneği.',
  },
  {
    id: 'rec_karabugday_krep_protein',
    title: 'Karabuğday Unlu Muzlu Protein Krep',
    mealType: 'Kahvaltı',
    goalTags: ['kas-gelistirme', 'form-koruma'],
    dietaryTags: ['vejetaryen', 'glutensiz', 'laktozsuz', 'kuruyemissiz', 'yuksek-protein', 'helal'],
    allergens: ['yumurta'],
    prepTimeMin: 12,
    servings: 1,
    portionLabel: '3 adet krep (~290g)',
    calories: 455,
    proteinG: 32,
    carbsG: 54,
    fatG: 11,
    ingredients: [
      '45 g karabuğday unu (glutensiz)',
      '2 adet yumurta + 2 yumurta beyazı',
      '1/2 olgun ezilmiş muz',
      '50 ml laktozsuz veya bitkisel süt, tarçın',
    ],
    steps: [
      'Tüm malzemeleri blenderda pürüzsüz hale getirin.',
      'Hafif yağlanmış tavada her iki yüzünü 2şer dakika pişirin.',
    ],
    tip: 'Glutensiz ve laktozsuz; ağır bacak veya sırt antrenmanı öncesi ideal karbonhidrat kaynağı.',
  },
  {
    id: 'rec_mercimek_makarna_bolonez_vegan',
    title: 'Kırmızı Mercimek Makarnalı Mantar Soslu Vegan Bolonez',
    mealType: 'Akşam',
    goalTags: ['kas-gelistirme', 'form-koruma'],
    dietaryTags: ['vegan', 'vejetaryen', 'glutensiz', 'laktozsuz', 'kuruyemissiz', 'yuksek-protein', 'helal'],
    allergens: [],
    prepTimeMin: 18,
    servings: 1,
    portionLabel: '1 tabak (~380g)',
    calories: 520,
    proteinG: 31,
    carbsG: 68,
    fatG: 12,
    ingredients: [
      '90 g kuru kırmızı mercimek makarnası (glutensiz)',
      '150 g ince kıyılmış kültür mantarı',
      '150 g rendelenmiş domates, sarımsak, fesleğen',
      '1 yemek kaşığı zeytinyağı',
    ],
    steps: [
      'Makarnayı paket süresine göre 7-8 dakika haşlayın.',
      'Mantarları sarımsak ve zeytinyağıyla kavurup domates sosunu ekleyin.',
      'Süzülen makarnayı sosla birleştirip taze fesleğenle servis edin.',
    ],
    tip: 'Tek tabakta 31g bitkisel protein ve sıfır alerjen; antrenman sonrası kas onarımı için birebir.',
  },
];

export function filterRecipesByDietAndAllergy(params: {
  recipes?: HealthyRecipeItem[];
  dietaryTags: DietaryFilterTag[];
  allergyNotes?: string;
  mealType?: MealType | 'Tümü';
  searchQuery?: string;
}): HealthyRecipeItem[] {
  const source = params.recipes ?? HEALTHY_RECIPES_CATALOG;
  const requiredTags = params.dietaryTags || [];
  const rawAllergyTokens = (params.allergyNotes || '')
    .toLocaleLowerCase('tr-TR')
    .split(/[,;/\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
  const query = (params.searchQuery || '').trim().toLocaleLowerCase('tr-TR');

  return source.filter((recipe) => {
    if (params.mealType && params.mealType !== 'Tümü' && recipe.mealType !== params.mealType) {
      return false;
    }

    for (const tag of requiredTags) {
      if (!recipe.dietaryTags.includes(tag)) {
        return false;
      }
    }

    if (rawAllergyTokens.length > 0) {
      const searchableIngredients = [
        recipe.title,
        ...recipe.allergens,
        ...recipe.ingredients,
      ]
        .join(' ')
        .toLocaleLowerCase('tr-TR');
      for (const token of rawAllergyTokens) {
        if (searchableIngredients.includes(token)) {
          return false;
        }
      }
    }

    if (query) {
      const haystack = [recipe.title, recipe.tip, ...recipe.ingredients]
        .join(' ')
        .toLocaleLowerCase('tr-TR');
      if (!haystack.includes(query)) {
        return false;
      }
    }

    return true;
  });
}
