import React, { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  Download,
  KeyRound,
  Package,
  Plus,
  Receipt,
  RefreshCw,
  ShoppingCart,
  Trash2,
  Wrench,
} from 'lucide-react';
import type { AdminUserOption } from '../../hooks/useAdminPanelData';
import { useInventoryOperations } from '../../hooks/useInventoryOperations';
import type {
  InventoryCategory,
  InventoryPaymentMethod,
  InventoryUnit,
  LockerZone,
} from '../../types/fitness';
import {
  computeInventorySummary,
  downloadInventorySalesCsv,
  INVENTORY_CATEGORY_LABELS,
  INVENTORY_UNIT_LABELS,
  LOCKER_STATUS_LABELS,
  LOCKER_ZONES,
  PAYMENT_METHOD_LABELS,
} from '../../utils/inventoryHelpers';

interface InventoryAdminTabProps {
  user: User;
  adminName: string;
  registeredUsers: AdminUserOption[];
  todayDateStr: string;
}

type InventorySubTab = 'stock' | 'lockers' | 'sales';

export default function InventoryAdminTab({
  user,
  adminName,
  registeredUsers,
  todayDateStr,
}: InventoryAdminTabProps) {
  const {
    items,
    lockers,
    sales,
    loading,
    saving,
    createInventoryItem,
    adjustItemStock,
    deleteInventoryItem,
    seedStarterCatalog,
    createLocker,
    seedStarterLockers,
    assignLocker,
    releaseLocker,
    setLockerMaintenance,
    recordInventorySale,
  } = useInventoryOperations(user, adminName);

  const [subTab, setSubTab] = useState<InventorySubTab>('stock');
  const [categoryFilter, setCategoryFilter] = useState<InventoryCategory | 'all'>(
    'all'
  );

  // Yeni ürün formu
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<InventoryCategory>('supplement');
  const [brand, setBrand] = useState('');
  const [unit, setUnit] = useState<InventoryUnit>('kutu');
  const [stockQty, setStockQty] = useState(10);
  const [minStockAlert, setMinStockAlert] = useState(3);
  const [unitCostTry, setUnitCostTry] = useState(500);
  const [salePriceTry, setSalePriceTry] = useState(850);

  // Dolap ekleme & zimmetleme state
  const [newLockerNumber, setNewLockerNumber] = useState('');
  const [newLockerZone, setNewLockerZone] = useState<LockerZone>('Erkek Soyunma');
  const [selectedLockerId, setSelectedLockerId] = useState<string>('');
  const [lockerMemberId, setLockerMemberId] = useState<string>('');
  const [lockerMemberName, setLockerMemberName] = useState('');
  const [lockerTowelIssued, setLockerTowelIssued] = useState(true);
  const [lockerDepositTry, setLockerDepositTry] = useState(100);

  // Hızlı kasa satışı state
  const [saleItemId, setSaleItemId] = useState<string>('');
  const [saleQty, setSaleQty] = useState(1);
  const [salePaymentMethod, setSalePaymentMethod] =
    useState<InventoryPaymentMethod>('kart');
  const [saleMemberId, setSaleMemberId] = useState<string>('');
  const [saleNotes, setSaleNotes] = useState('');

  const summary = useMemo(
    () => computeInventorySummary(items, lockers, sales, todayDateStr),
    [items, lockers, sales, todayDateStr]
  );

  const filteredItems = useMemo(() => {
    if (categoryFilter === 'all') return items;
    return items.filter((it) => it.category === categoryFilter);
  }, [items, categoryFilter]);

  const sellableItems = useMemo(
    () => items.filter((it) => it.isActive && it.stockQty > 0),
    [items]
  );

  const activeSaleItem = useMemo(
    () =>
      sellableItems.find((it) => it.id === saleItemId) || sellableItems[0] || null,
    [sellableItems, saleItemId]
  );

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await createInventoryItem({
      sku,
      name,
      category,
      brand,
      unit,
      stockQty,
      minStockAlert,
      unitCostTry,
      salePriceTry,
    });
    if (ok) {
      setSku('');
      setName('');
      setBrand('');
    }
  };

  const handleCreateLocker = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await createLocker(newLockerNumber, newLockerZone);
    if (ok) {
      setNewLockerNumber('');
    }
  };

  const handleAssignLockerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLockerId) return;
    const foundUser = registeredUsers.find((u) => u.userId === lockerMemberId);
    const resolvedName = lockerMemberName.trim() || foundUser?.displayName || '';
    if (!resolvedName) return;
    const ok = await assignLocker({
      lockerId: selectedLockerId,
      memberId: lockerMemberId || undefined,
      memberName: resolvedName,
      towelIssued: lockerTowelIssued,
      keyDepositTry: lockerDepositTry,
    });
    if (ok) {
      setSelectedLockerId('');
      setLockerMemberId('');
      setLockerMemberName('');
    }
  };

  const handleRecordSaleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSaleItem) return;
    const foundMember = registeredUsers.find((u) => u.userId === saleMemberId);
    const ok = await recordInventorySale({
      item: activeSaleItem,
      quantity: saleQty,
      paymentMethod: salePaymentMethod,
      saleDate: todayDateStr,
      memberId: foundMember?.userId,
      memberName: foundMember?.displayName,
      notes: saleNotes,
    });
    if (ok) {
      setSaleQty(1);
      setSaleNotes('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Üst Başlık ve Sekmeler */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#00ff66]">
            Salon Kasa & Envanter
          </span>
          <h2 className="font-display text-2xl font-bold text-[#f1f5f9] mt-1">
            Stok, Dolap Zimmeti & Satış Takibi
          </h2>
          <p className="text-sm text-[#94a3b8] mt-1">
            Supplement ve içecek stoğunu izleyin, havlu & kilit dolabı teslimlerini yönetin ve kasa satışlarını anlık stok düşümüyle kaydedin.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Stok ve envanter bölümleri"
          className="inline-flex rounded-xl bg-[#16191c] border border-white/[0.08] p-1"
        >
          {(
            [
              {
                id: 'stock',
                label: `Ürün Stoğu${summary.lowStockCount > 0 ? ` (${summary.lowStockCount} kritik)` : ''}`,
                icon: Package,
              },
              { id: 'lockers', label: 'Havlu & Dolap', icon: KeyRound },
              { id: 'sales', label: 'Satış & Kasa', icon: ShoppingCart },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#00ff66] text-[#121416]'
                    : 'text-[#94a3b8] hover:text-[#e2e8f0]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 KPI Kartı */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#16191c] border border-white/[0.08] rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#94a3b8]">
            <span>Aktif Stok Değeri</span>
            <Package className="w-4 h-4 text-[#00ff66]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#f1f5f9] mt-2 tabular-nums">
            {summary.totalStockRetailValueTry.toLocaleString('tr-TR')} ₺
          </p>
          <p className="text-[11px] text-[#94a3b8] mt-1 tabular-nums">
            {summary.totalSkuCount} aktif kalem
          </p>
        </div>

        <div className="bg-[#16191c] border border-white/[0.08] rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#94a3b8]">
            <span>Kritik Stok Uyarısı</span>
            <AlertTriangle
              className={`w-4 h-4 ${
                summary.lowStockCount > 0 ? 'text-amber-400' : 'text-[#00ff66]'
              }`}
            />
          </div>
          <p
            className={`font-display text-2xl font-bold mt-2 tabular-nums ${
              summary.lowStockCount > 0 ? 'text-amber-400' : 'text-[#00ff66]'
            }`}
          >
            {summary.lowStockCount}
          </p>
          <p className="text-[11px] text-[#94a3b8] mt-1">
            Minimum eşik altındaki ürün
          </p>
        </div>

        <div className="bg-[#16191c] border border-white/[0.08] rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#94a3b8]">
            <span>Dolap & Havlu Zimmeti</span>
            <KeyRound className="w-4 h-4 text-[#38bdf8]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#f1f5f9] mt-2 tabular-nums">
            {summary.occupiedLockersCount} / {lockers.length}
          </p>
          <p className="text-[11px] text-[#94a3b8] mt-1 tabular-nums">
            {summary.issuedTowelsCount} adet havlu teslim edildi
          </p>
        </div>

        <div className="bg-[#16191c] border border-[#00ff66]/25 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#94a3b8]">
            <span>Bu Ay Kasa Satışı</span>
            <Receipt className="w-4 h-4 text-[#00ff66]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#00ff66] mt-2 tabular-nums">
            {summary.monthSalesTotalTry.toLocaleString('tr-TR')} ₺
          </p>
          <p className="text-[11px] text-[#94a3b8] mt-1 tabular-nums">
            Bugün: {summary.todaySalesTotalTry.toLocaleString('tr-TR')} ₺
          </p>
        </div>
      </div>

      {/* 1. SUPPLEMENT & ÜRÜN STOĞU */}
      {subTab === 'stock' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateItem}
            className="lg:col-span-4 bg-[#16191c] border border-white/[0.08] rounded-xl p-5 space-y-3.5 h-fit"
          >
            <h3 className="text-sm font-bold text-[#f1f5f9]">
              Yeni Stok Kalemi Ekle
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Stok Kodu (SKU)
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={40}
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="SUP-WHEY-01"
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Kategori
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as InventoryCategory)
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0]"
                >
                  {Object.entries(INVENTORY_CATEGORY_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#94a3b8] mb-1">
                Ürün Adı
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Örn. Whey Protein İzole 2 kg"
                className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">Marka</label>
                <input
                  type="text"
                  maxLength={80}
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Opsiyonel"
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">Birim</label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as InventoryUnit)}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0]"
                >
                  {Object.entries(INVENTORY_UNIT_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Başlangıç Stoğu
                </label>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  required
                  value={stockQty}
                  onChange={(e) => setStockQty(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Kritik Uyarı Eşiği
                </label>
                <input
                  type="number"
                  min={0}
                  max={10000}
                  required
                  value={minStockAlert}
                  onChange={(e) => setMinStockAlert(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Alış Maliyeti (₺)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5}
                  required
                  value={unitCostTry}
                  onChange={(e) => setUnitCostTry(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Satış Fiyatı (₺)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5}
                  required
                  value={salePriceTry}
                  onChange={(e) => setSalePriceTry(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] tabular-nums"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-bold hover:bg-[#10b981] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>Ürünü Kaydet</span>
            </button>
          </form>

          <div className="lg:col-span-8 bg-[#16191c] border border-white/[0.08] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    categoryFilter === 'all'
                      ? 'bg-[#00ff66] text-[#121416]'
                      : 'bg-[#121416] text-[#94a3b8] hover:text-[#e2e8f0]'
                  }`}
                >
                  Tümü ({items.length})
                </button>
                {(Object.keys(INVENTORY_CATEGORY_LABELS) as InventoryCategory[]).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                        categoryFilter === cat
                          ? 'bg-[#00ff66] text-[#121416]'
                          : 'bg-[#121416] text-[#94a3b8] hover:text-[#e2e8f0]'
                      }`}
                    >
                      {INVENTORY_CATEGORY_LABELS[cat]}
                    </button>
                  )
                )}
              </div>

              {items.length === 0 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void seedStarterCatalog()}
                  className="px-3 py-1.5 rounded-lg bg-[#121416] border border-[#00ff66]/40 text-[#00ff66] text-xs font-semibold hover:bg-[#00ff66]/10 cursor-pointer"
                >
                  Örnek Supplement & Havlu Kataloğu Yükle
                </button>
              )}
            </div>

            {loading ? (
              <p className="text-xs text-[#94a3b8] py-6">Stoklar yükleniyor...</p>
            ) : filteredItems.length === 0 ? (
              <p className="text-xs text-[#94a3b8] py-8 text-center">
                Bu kategoride stok kalemi bulunmuyor.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-[#94a3b8]">
                      <th className="py-2.5 pr-3 font-semibold">Ürün / SKU</th>
                      <th className="py-2.5 px-3 font-semibold">Kategori</th>
                      <th className="py-2.5 px-3 font-semibold">Stok</th>
                      <th className="py-2.5 px-3 font-semibold">Satış / Maliyet</th>
                      <th className="py-2.5 pl-3 text-right font-semibold">
                        Hızlı Stok
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredItems.map((it) => {
                      const isLow = it.stockQty <= it.minStockAlert;
                      return (
                        <tr key={it.id} className="hover:bg-white/[0.02]">
                          <td className="py-3 pr-3">
                            <p className="font-semibold text-[#e2e8f0]">
                              {it.name}
                            </p>
                            <p className="text-[11px] text-[#94a3b8] tabular-nums">
                              {it.sku}
                              {it.brand ? ` · ${it.brand}` : ''}
                            </p>
                          </td>
                          <td className="py-3 px-3 text-[#cbd5e1]">
                            {INVENTORY_CATEGORY_LABELS[it.category]}
                          </td>
                          <td className="py-3 px-3 tabular-nums">
                            <span
                              className={`font-bold ${
                                isLow ? 'text-amber-400' : 'text-[#00ff66]'
                              }`}
                            >
                              {it.stockQty} {INVENTORY_UNIT_LABELS[it.unit]}
                            </span>
                            {isLow && (
                              <span className="block text-[10px] text-amber-300">
                                Kritik (≤ {it.minStockAlert})
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 tabular-nums">
                            <p className="font-semibold text-[#e2e8f0]">
                              {it.salePriceTry.toLocaleString('tr-TR')} ₺
                            </p>
                            <p className="text-[11px] text-[#94a3b8]">
                              Maliyet: {it.unitCostTry.toLocaleString('tr-TR')} ₺
                            </p>
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => void adjustItemStock(it, 5)}
                                className="px-2 py-1 rounded bg-[#00ff66]/15 text-[#00ff66] hover:bg-[#00ff66]/25 font-bold cursor-pointer tabular-nums"
                              >
                                +5
                              </button>
                              <button
                                type="button"
                                disabled={saving || it.stockQty === 0}
                                onClick={() => void adjustItemStock(it, -1)}
                                className="px-2 py-1 rounded bg-white/[0.06] text-[#cbd5e1] hover:bg-white/[0.12] font-semibold cursor-pointer tabular-nums disabled:opacity-40"
                              >
                                -1
                              </button>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => void deleteInventoryItem(it.id)}
                                className="p-1.5 rounded text-[#94a3b8] hover:text-red-400 cursor-pointer"
                                aria-label="Ürünü sil"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. HAVLU & KİLİT DOLABI */}
      {subTab === 'lockers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-5">
            {/* Dolap Zimmet Formu */}
            <form
              onSubmit={handleAssignLockerSubmit}
              className="bg-[#16191c] border border-white/[0.08] rounded-xl p-5 space-y-3.5"
            >
              <h3 className="text-sm font-bold text-[#f1f5f9]">
                Dolap & Havlu Zimmetle
              </h3>

              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Müsait Dolap Seç
                </label>
                <select
                  required
                  value={selectedLockerId}
                  onChange={(e) => setSelectedLockerId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0]"
                >
                  <option value="">Dolap seçin...</option>
                  {lockers
                    .filter((l) => l.status === 'müsait')
                    .map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.lockerNumber} — {l.zone}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Kayıtlı Üye (Opsiyonel)
                </label>
                <select
                  value={lockerMemberId}
                  onChange={(e) => {
                    const uid = e.target.value;
                    setLockerMemberId(uid);
                    const found = registeredUsers.find((u) => u.userId === uid);
                    if (found) setLockerMemberName(found.displayName);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0]"
                >
                  <option value="">Manuel misafir / üye adı</option>
                  {registeredUsers.map((u) => (
                    <option key={u.userId} value={u.userId}>
                      {u.displayName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#94a3b8] mb-1">
                  Üye Adı Soyadı
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={lockerMemberName}
                  onChange={(e) => setLockerMemberName(e.target.value)}
                  placeholder="Üye adı..."
                  className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 items-center">
                <label className="inline-flex items-center gap-2 text-xs text-[#e2e8f0] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={lockerTowelIssued}
                    onChange={(e) => setLockerTowelIssued(e.target.checked)}
                    className="accent-[#00ff66] w-4 h-4"
                  />
                  <span>Havlu Verildi</span>
                </label>

                <div>
                  <label className="block text-[11px] text-[#94a3b8] mb-1">
                    Kilit Depozitosu (₺)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    step={25}
                    value={lockerDepositTry}
                    onChange={(e) => setLockerDepositTry(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0] tabular-nums"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving || !selectedLockerId}
                className="w-full py-2.5 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-bold hover:bg-[#10b981] cursor-pointer disabled:opacity-50"
              >
                Zimmeti Başlat
              </button>
            </form>

            {/* Yeni Dolap Ekle */}
            <form
              onSubmit={handleCreateLocker}
              className="bg-[#16191c] border border-white/[0.08] rounded-xl p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-[#f1f5f9]">
                Yeni Dolap Tanımla
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  maxLength={20}
                  value={newLockerNumber}
                  onChange={(e) => setNewLockerNumber(e.target.value)}
                  placeholder="Örn. E-05"
                  className="px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0]"
                />
                <select
                  value={newLockerZone}
                  onChange={(e) => setNewLockerZone(e.target.value as LockerZone)}
                  className="px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0]"
                >
                  {LOCKER_ZONES.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2 rounded-lg bg-[#121416] border border-white/[0.12] hover:border-[#00ff66] text-xs font-semibold text-[#e2e8f0] cursor-pointer"
              >
                Dolap Ekle
              </button>
            </form>
          </div>

          <div className="lg:col-span-8 bg-[#16191c] border border-white/[0.08] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#f1f5f9]">
                Soyunma Dolapları Haritası ({lockers.length})
              </h3>
              {lockers.length === 0 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void seedStarterLockers()}
                  className="px-3 py-1.5 rounded-lg bg-[#121416] border border-[#00ff66]/40 text-[#00ff66] text-xs font-semibold hover:bg-[#00ff66]/10 cursor-pointer"
                >
                  10 Başlangıç Dolabı Oluştur
                </button>
              )}
            </div>

            {lockers.length === 0 ? (
              <p className="text-xs text-[#94a3b8] py-8 text-center">
                Henüz tanımlı soyunma dolabı yok. Sol alttan dolap ekleyebilir veya 10 başlangıç dolabını tek tıkla oluşturabilirsiniz.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {lockers.map((lk) => {
                  const statusColor =
                    lk.status === 'müsait'
                      ? 'border-[#00ff66]/30 text-[#00ff66]'
                      : lk.status === 'kullanımda'
                      ? 'border-[#38bdf8]/40 text-[#38bdf8]'
                      : 'border-amber-400/35 text-amber-400';

                  return (
                    <div
                      key={lk.id}
                      className={`p-3.5 rounded-xl bg-[#121416] border ${statusColor.split(' ')[0]} space-y-2.5`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-display text-base font-bold text-[#f1f5f9] tabular-nums">
                            {lk.lockerNumber}
                          </span>
                          <span className="block text-[11px] text-[#94a3b8]">
                            {lk.zone}
                          </span>
                        </div>
                        <span
                          className={`text-[11px] font-bold ${statusColor.split(' ')[1]}`}
                        >
                          {LOCKER_STATUS_LABELS[lk.status]}
                        </span>
                      </div>

                      {lk.status === 'kullanımda' ? (
                        <div className="text-xs space-y-1 text-[#cbd5e1]">
                          <p className="font-semibold text-[#f1f5f9]">
                            {lk.memberName}
                          </p>
                          <p className="text-[11px] text-[#94a3b8] tabular-nums">
                            Havlu: {lk.towelIssued ? 'Teslim Edildi' : 'Yok'} ·
                            Depozito: {lk.keyDepositTry} ₺
                          </p>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void releaseLocker(lk.id)}
                            className="mt-1.5 w-full py-1.5 rounded-lg bg-[#00ff66]/15 text-[#00ff66] hover:bg-[#00ff66]/25 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Teslim Al & Boşalt
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 pt-1">
                          {lk.status === 'müsait' && (
                            <button
                              type="button"
                              onClick={() => setSelectedLockerId(lk.id)}
                              className="flex-1 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-[#e2e8f0] cursor-pointer"
                            >
                              Seç
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              void setLockerMaintenance(
                                lk.id,
                                lk.status !== 'bakımda'
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-amber-500/15 text-[11px] text-[#94a3b8] hover:text-amber-300 inline-flex items-center gap-1 cursor-pointer"
                            title="Bakım durumu"
                          >
                            <Wrench className="w-3 h-3" />
                            <span>
                              {lk.status === 'bakımda' ? 'Aktif Et' : 'Bakım'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. SATIŞ & KASA TAKİBİ */}
      {subTab === 'sales' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleRecordSaleSubmit}
            className="lg:col-span-4 bg-[#16191c] border border-white/[0.08] rounded-xl p-5 space-y-4 h-fit"
          >
            <h3 className="text-sm font-bold text-[#f1f5f9]">
              Hızlı Kasa Satışı Kaydet
            </h3>

            {sellableItems.length === 0 ? (
              <p className="text-xs text-amber-300">
                Satış yapabilmek için önce "Ürün Stoğu" sekmesinden stoğu olan en az 1 ürün ekleyin.
              </p>
            ) : (
              <>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-[#94a3b8] mb-1">
                      Satılacak Ürün
                    </label>
                    <select
                      value={activeSaleItem?.id || ''}
                      onChange={(e) => setSaleItemId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0]"
                    >
                      {sellableItems.map((it) => (
                        <option key={it.id} value={it.id}>
                          {it.name} — {it.salePriceTry.toLocaleString('tr-TR')} ₺ (Stok:{' '}
                          {it.stockQty})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#94a3b8] mb-1">
                        Adet
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={activeSaleItem?.stockQty || 1}
                        required
                        value={saleQty}
                        onChange={(e) => setSaleQty(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-sm text-[#e2e8f0] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#94a3b8] mb-1">
                        Ödeme Yöntemi
                      </label>
                      <select
                        value={salePaymentMethod}
                        onChange={(e) =>
                          setSalePaymentMethod(
                            e.target.value as InventoryPaymentMethod
                          )
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0]"
                      >
                        {Object.entries(PAYMENT_METHOD_LABELS).map(([k, lbl]) => (
                          <option key={k} value={k}>
                            {lbl}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-[#94a3b8] mb-1">
                      Üye (Opsiyonel)
                    </label>
                    <select
                      value={saleMemberId}
                      onChange={(e) => setSaleMemberId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0]"
                    >
                      <option value="">Misafir / Peşin Satış</option>
                      {registeredUsers.map((u) => (
                        <option key={u.userId} value={u.userId}>
                          {u.displayName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-[#94a3b8] mb-1">
                      Satış Notu
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      value={saleNotes}
                      onChange={(e) => setSaleNotes(e.target.value)}
                      placeholder="Örn. Antrenman sonrası kasa satışı"
                      className="w-full px-3 py-2 rounded-lg bg-[#121416] border border-white/[0.1] text-xs text-[#e2e8f0]"
                    />
                  </div>
                </div>

                {activeSaleItem && (
                  <div className="p-3.5 rounded-xl bg-[#121416] border border-[#00ff66]/25 flex items-center justify-between tabular-nums">
                    <span className="text-xs text-[#94a3b8]">
                      Toplam Tutar ({saleQty} ×{' '}
                      {activeSaleItem.salePriceTry.toLocaleString('tr-TR')} ₺)
                    </span>
                    <span className="font-display text-xl font-bold text-[#00ff66]">
                      {(saleQty * activeSaleItem.salePriceTry).toLocaleString(
                        'tr-TR'
                      )}{' '}
                      ₺
                    </span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={saving || !activeSaleItem}
                  className="w-full py-2.5 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-bold hover:bg-[#10b981] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>Satışı Onayla ve Stoktan Düş</span>
                </button>
              </>
            )}
          </form>

          <div className="lg:col-span-8 bg-[#16191c] border border-white/[0.08] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#f1f5f9]">
                Kasa Satış Defteri ({sales.length})
              </h3>
              {sales.length > 0 && (
                <button
                  type="button"
                  onClick={() => downloadInventorySalesCsv(sales, todayDateStr)}
                  className="px-3 py-1.5 rounded-lg bg-[#121416] border border-white/[0.12] hover:border-[#00ff66] text-xs font-semibold text-[#e2e8f0] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#00ff66]" />
                  <span>CSV Satış Raporu</span>
                </button>
              )}
            </div>

            {sales.length === 0 ? (
              <p className="text-xs text-[#94a3b8] py-8 text-center">
                Henüz kaydedilmiş ürün satışı bulunmuyor.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-[#94a3b8]">
                      <th className="py-2.5 pr-3 font-semibold">Tarih</th>
                      <th className="py-2.5 px-3 font-semibold">Ürün</th>
                      <th className="py-2.5 px-3 font-semibold">Üye / Ödeme</th>
                      <th className="py-2.5 pl-3 text-right font-semibold">
                        Tutar
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {sales.map((sl) => (
                      <tr key={sl.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 pr-3 tabular-nums text-[#94a3b8]">
                          {sl.saleDate}
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-[#e2e8f0]">
                            {sl.itemName}
                          </p>
                          <p className="text-[11px] text-[#94a3b8] tabular-nums">
                            {sl.quantity} adet ×{' '}
                            {sl.unitPriceTry.toLocaleString('tr-TR')} ₺
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <p className="text-[#e2e8f0]">
                            {sl.memberName || 'Misafir / Peşin'}
                          </p>
                          <p className="text-[11px] text-[#94a3b8]">
                            {PAYMENT_METHOD_LABELS[sl.paymentMethod]} ·{' '}
                            {sl.soldByName}
                          </p>
                        </td>
                        <td className="py-3 pl-3 text-right font-display font-bold text-[#00ff66] tabular-nums">
                          {sl.totalAmountTry.toLocaleString('tr-TR')} ₺
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
