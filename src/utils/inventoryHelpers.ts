import type {
  InventoryCategory,
  InventoryItemDoc,
  InventoryPaymentMethod,
  InventorySaleDoc,
  InventoryUnit,
  LockerRentalDoc,
  LockerStatus,
  LockerZone,
} from '../types/fitness';

export const INVENTORY_CATEGORY_LABELS: Record<InventoryCategory, string> = {
  supplement: 'Supplement',
  icecek: 'Sporcu İçeceği',
  havlu: 'Havlu & Tekstil',
  kilit_anahtar: 'Kilit & Anahtar',
  aksesuar: 'Ekipman & Aksesuar',
};

export const INVENTORY_UNIT_LABELS: Record<InventoryUnit, string> = {
  adet: 'Adet',
  kutu: 'Kutu',
  sise: 'Şişe',
  paket: 'Paket',
};

export const PAYMENT_METHOD_LABELS: Record<InventoryPaymentMethod, string> = {
  nakit: 'Nakit',
  kart: 'Kredi / Banka Kartı',
  havale: 'Havale / EFT',
  uyelik_bakiyesi: 'Üyelik Bakiyesi',
};

export const LOCKER_STATUS_LABELS: Record<LockerStatus, string> = {
  müsait: 'Müsait',
  kullanımda: 'Kullanımda',
  bakımda: 'Bakımda',
};

export const LOCKER_ZONES: LockerZone[] = [
  'Erkek Soyunma',
  'Kadın Soyunma',
  'VIP Dolap',
];

export interface StarterInventorySeed {
  sku: string;
  name: string;
  category: InventoryCategory;
  brand: string;
  unit: InventoryUnit;
  stockQty: number;
  minStockAlert: number;
  unitCostTry: number;
  salePriceTry: number;
  notes?: string;
}

export const STARTER_INVENTORY_CATALOG: StarterInventorySeed[] = [
  {
    sku: 'SUP-WHEY-2KG',
    name: 'Whey Protein İzole 2 kg (Çikolata)',
    category: 'supplement',
    brand: 'Akın Pro Nutrition',
    unit: 'kutu',
    stockQty: 14,
    minStockAlert: 4,
    unitCostTry: 1450,
    salePriceTry: 2190,
  },
  {
    sku: 'SUP-CREA-300',
    name: 'Mikronize Kreatin Monohidrat 300 gr',
    category: 'supplement',
    brand: 'Akın Pro Nutrition',
    unit: 'kutu',
    stockQty: 18,
    minStockAlert: 5,
    unitCostTry: 390,
    salePriceTry: 650,
  },
  {
    sku: 'SUP-BCAA-400',
    name: 'BCAA + Elektrolit 400 gr (Limon)',
    category: 'supplement',
    brand: 'Akın Pro Nutrition',
    unit: 'kutu',
    stockQty: 10,
    minStockAlert: 3,
    unitCostTry: 460,
    salePriceTry: 790,
  },
  {
    sku: 'DRK-ISO-500',
    name: 'İzotonik Sporcu İçeceği 500 ml',
    category: 'icecek',
    brand: 'HydraFit',
    unit: 'sise',
    stockQty: 42,
    minStockAlert: 12,
    unitCostTry: 24,
    salePriceTry: 55,
  },
  {
    sku: 'TXT-HAVLU-L',
    name: 'Mikrofiber Antrenman Havlusu (50×100 cm)',
    category: 'havlu',
    brand: 'Akın Club',
    unit: 'adet',
    stockQty: 30,
    minStockAlert: 8,
    unitCostTry: 95,
    salePriceTry: 190,
  },
  {
    sku: 'ACC-KILIT-01',
    name: 'Şifreli Soyunma Dolabı Kilidi',
    category: 'kilit_anahtar',
    brand: 'SafeLock',
    unit: 'adet',
    stockQty: 22,
    minStockAlert: 6,
    unitCostTry: 75,
    salePriceTry: 160,
  },
];

export interface StarterLockerSeed {
  lockerNumber: string;
  zone: LockerZone;
}

export const STARTER_LOCKER_SEEDS: StarterLockerSeed[] = [
  { lockerNumber: 'E-01', zone: 'Erkek Soyunma' },
  { lockerNumber: 'E-02', zone: 'Erkek Soyunma' },
  { lockerNumber: 'E-03', zone: 'Erkek Soyunma' },
  { lockerNumber: 'E-04', zone: 'Erkek Soyunma' },
  { lockerNumber: 'K-01', zone: 'Kadın Soyunma' },
  { lockerNumber: 'K-02', zone: 'Kadın Soyunma' },
  { lockerNumber: 'K-03', zone: 'Kadın Soyunma' },
  { lockerNumber: 'K-04', zone: 'Kadın Soyunma' },
  { lockerNumber: 'V-01', zone: 'VIP Dolap' },
  { lockerNumber: 'V-02', zone: 'VIP Dolap' },
];

export interface InventorySummaryStats {
  totalSkuCount: number;
  lowStockCount: number;
  totalStockRetailValueTry: number;
  occupiedLockersCount: number;
  issuedTowelsCount: number;
  todaySalesTotalTry: number;
  monthSalesTotalTry: number;
}

export function computeInventorySummary(
  items: InventoryItemDoc[],
  lockers: LockerRentalDoc[],
  sales: InventorySaleDoc[],
  todayDateStr: string
): InventorySummaryStats {
  const monthPrefix = todayDateStr.slice(0, 7);
  const activeItems = items.filter((it) => it.isActive);
  const lowStockCount = activeItems.filter(
    (it) => it.stockQty <= it.minStockAlert
  ).length;
  const totalStockRetailValueTry = Math.round(
    activeItems.reduce((sum, it) => sum + it.stockQty * it.salePriceTry, 0)
  );
  const occupiedLockersCount = lockers.filter(
    (l) => l.status === 'kullanımda'
  ).length;
  const issuedTowelsCount = lockers.filter(
    (l) => l.status === 'kullanımda' && l.towelIssued
  ).length;

  const todaySalesTotalTry = Math.round(
    sales
      .filter((s) => s.saleDate === todayDateStr)
      .reduce((sum, s) => sum + (Number(s.totalAmountTry) || 0), 0)
  );
  const monthSalesTotalTry = Math.round(
    sales
      .filter((s) => s.saleDate.startsWith(monthPrefix))
      .reduce((sum, s) => sum + (Number(s.totalAmountTry) || 0), 0)
  );

  return {
    totalSkuCount: activeItems.length,
    lowStockCount,
    totalStockRetailValueTry,
    occupiedLockersCount,
    issuedTowelsCount,
    todaySalesTotalTry,
    monthSalesTotalTry,
  };
}

function escapeCsvCell(value: string | number | undefined): string {
  const text = String(value ?? '');
  if (/[",;\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildInventorySalesCsv(sales: InventorySaleDoc[]): string {
  const headers = [
    'Tarih',
    'Ürün',
    'Kategori',
    'Adet',
    'Birim Fiyat (TL)',
    'Toplam (TL)',
    'Ödeme Yöntemi',
    'Üye',
    'Satışı Yapan',
    'Not',
  ];

  const rows = sales.map((s) =>
    [
      s.saleDate,
      s.itemName,
      INVENTORY_CATEGORY_LABELS[s.category] || s.category,
      s.quantity,
      s.unitPriceTry,
      s.totalAmountTry,
      PAYMENT_METHOD_LABELS[s.paymentMethod] || s.paymentMethod,
      s.memberName || 'Misafir / Peşin',
      s.soldByName,
      s.notes || '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return ['\uFEFF' + headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function downloadInventorySalesCsv(
  sales: InventorySaleDoc[],
  dateLabel = 'tum-satislar'
): void {
  const csv = buildInventorySalesCsv(sales);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `akin-fitness-satis-defteri-${dateLabel}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
