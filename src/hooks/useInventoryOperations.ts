import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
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
import {
  STARTER_INVENTORY_CATALOG,
  STARTER_LOCKER_SEEDS,
} from '../utils/inventoryHelpers';
import { notifyToast } from '../utils/toast';

export interface CreateInventoryItemInput {
  sku: string;
  name: string;
  category: InventoryCategory;
  brand?: string;
  unit: InventoryUnit;
  stockQty: number;
  minStockAlert: number;
  unitCostTry: number;
  salePriceTry: number;
  notes?: string;
}

export interface AssignLockerInput {
  lockerId: string;
  memberId?: string;
  memberName: string;
  towelIssued: boolean;
  keyDepositTry: number;
  notes?: string;
}

export interface RecordSaleInput {
  item: InventoryItemDoc;
  quantity: number;
  paymentMethod: InventoryPaymentMethod;
  saleDate: string;
  memberId?: string;
  memberName?: string;
  notes?: string;
}

export function useInventoryOperations(user: User | null, actorName: string) {
  const [items, setItems] = useState<InventoryItemDoc[]>([]);
  const [lockers, setLockers] = useState<LockerRentalDoc[]>([]);
  const [sales, setSales] = useState<InventorySaleDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) {
      setItems([]);
      setLockers([]);
      setSales([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    let readyCount = 0;
    const markReady = () => {
      readyCount += 1;
      if (readyCount >= 3) setLoading(false);
    };

    const unsubItems = onSnapshot(
      query(collection(db, 'inventoryItems'), limit(120)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<InventoryItemDoc, 'id'>),
          }))
          .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
        setItems(list);
        markReady();
      },
      (err) => {
        console.error('inventoryItems listener error:', err);
        markReady();
      }
    );

    const unsubLockers = onSnapshot(
      query(collection(db, 'lockerRentals'), limit(120)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<LockerRentalDoc, 'id'>),
          }))
          .sort((a, b) => a.lockerNumber.localeCompare(b.lockerNumber, 'tr'));
        setLockers(list);
        markReady();
      },
      (err) => {
        console.error('lockerRentals listener error:', err);
        markReady();
      }
    );

    const unsubSales = onSnapshot(
      query(collection(db, 'inventorySales'), limit(150)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<InventorySaleDoc, 'id'>),
          }))
          .sort(
            (a, b) =>
              (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0) ||
              b.saleDate.localeCompare(a.saleDate)
          );
        setSales(list);
        markReady();
      },
      (err) => {
        console.error('inventorySales listener error:', err);
        markReady();
      }
    );

    return () => {
      unsubItems();
      unsubLockers();
      unsubSales();
    };
  }, [user]);

  const createInventoryItem = useCallback(
    async (input: CreateInventoryItemInput): Promise<boolean> => {
      if (!user) return false;
      setSaving(true);
      try {
        const payload: Record<string, unknown> = {
          sku: input.sku.trim().toUpperCase().slice(0, 40),
          name: input.name.trim().slice(0, 120),
          category: input.category,
          unit: input.unit,
          stockQty: Math.max(0, Math.round(Number(input.stockQty) || 0)),
          minStockAlert: Math.max(
            0,
            Math.round(Number(input.minStockAlert) || 0)
          ),
          unitCostTry: Math.max(0, Number(input.unitCostTry) || 0),
          salePriceTry: Math.max(0, Number(input.salePriceTry) || 0),
          isActive: true,
          updatedBy: actorName.slice(0, 100),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (input.brand?.trim()) {
          payload.brand = input.brand.trim().slice(0, 80);
        }
        if (input.notes?.trim()) {
          payload.notes = input.notes.trim().slice(0, 240);
        }

        await addDoc(collection(db, 'inventoryItems'), payload);
        notifyToast.success('Ürün envantere eklendi.');
        return true;
      } catch (err) {
        console.error('createInventoryItem error:', err);
        notifyToast.error('Ürün kaydedilemedi.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [user, actorName]
  );

  const adjustItemStock = useCallback(
    async (item: InventoryItemDoc, deltaQty: number): Promise<boolean> => {
      setSaving(true);
      try {
        const nextQty = Math.max(
          0,
          Math.min(100000, Math.round(item.stockQty + deltaQty))
        );
        await updateDoc(doc(db, 'inventoryItems', item.id), {
          stockQty: nextQty,
          updatedBy: actorName.slice(0, 100),
          updatedAt: serverTimestamp(),
        });
        notifyToast.success(
          `${item.name} stoğu güncellendi (${nextQty} ${item.unit}).`
        );
        return true;
      } catch (err) {
        console.error('adjustItemStock error:', err);
        notifyToast.error('Stok güncellenemedi.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [actorName]
  );

  const deleteInventoryItem = useCallback(
    async (itemId: string): Promise<boolean> => {
      setSaving(true);
      try {
        await deleteDoc(doc(db, 'inventoryItems', itemId));
        notifyToast.info('Stok kalemi silindi.');
        return true;
      } catch (err) {
        console.error('deleteInventoryItem error:', err);
        notifyToast.error('Stok kalemi silinemedi.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    []
  );

  const seedStarterCatalog = useCallback(async (): Promise<boolean> => {
    if (!user) return false;
    setSaving(true);
    try {
      const batch = writeBatch(db);
      for (const seed of STARTER_INVENTORY_CATALOG) {
        const ref = doc(collection(db, 'inventoryItems'));
        batch.set(ref, {
          ...seed,
          isActive: true,
          updatedBy: actorName.slice(0, 100),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      notifyToast.success(
        `${STARTER_INVENTORY_CATALOG.length} başlangıç ürünü kataloğa eklendi.`
      );
      return true;
    } catch (err) {
      console.error('seedStarterCatalog error:', err);
      notifyToast.error('Başlangıç kataloğu eklenemedi.');
      return false;
    } finally {
      setSaving(false);
    }
  }, [user, actorName]);

  const createLocker = useCallback(
    async (lockerNumber: string, zone: LockerZone): Promise<boolean> => {
      if (!user) return false;
      const cleanNum = lockerNumber.trim().toUpperCase().slice(0, 20);
      if (!cleanNum) return false;
      setSaving(true);
      try {
        await addDoc(collection(db, 'lockerRentals'), {
          lockerNumber: cleanNum,
          zone,
          status: 'müsait' as LockerStatus,
          towelIssued: false,
          keyDepositTry: 0,
          updatedBy: actorName.slice(0, 100),
          updatedAt: serverTimestamp(),
        });
        notifyToast.success(`${cleanNum} numaralı dolap eklendi.`);
        return true;
      } catch (err) {
        console.error('createLocker error:', err);
        notifyToast.error('Dolap oluşturulamadı.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [user, actorName]
  );

  const seedStarterLockers = useCallback(async (): Promise<boolean> => {
    if (!user) return false;
    setSaving(true);
    try {
      const batch = writeBatch(db);
      for (const seed of STARTER_LOCKER_SEEDS) {
        const ref = doc(collection(db, 'lockerRentals'));
        batch.set(ref, {
          lockerNumber: seed.lockerNumber,
          zone: seed.zone,
          status: 'müsait' as LockerStatus,
          towelIssued: false,
          keyDepositTry: 0,
          updatedBy: actorName.slice(0, 100),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      notifyToast.success(
        `${STARTER_LOCKER_SEEDS.length} soyunma dolabı tanımlandı.`
      );
      return true;
    } catch (err) {
      console.error('seedStarterLockers error:', err);
      notifyToast.error('Başlangıç dolapları oluşturulamadı.');
      return false;
    } finally {
      setSaving(false);
    }
  }, [user, actorName]);

  const assignLocker = useCallback(
    async (input: AssignLockerInput): Promise<boolean> => {
      setSaving(true);
      try {
        const payload: Record<string, unknown> = {
          status: 'kullanımda' as LockerStatus,
          memberName: input.memberName.trim().slice(0, 100),
          towelIssued: input.towelIssued,
          keyDepositTry: Math.max(0, Number(input.keyDepositTry) || 0),
          assignedAt: serverTimestamp(),
          updatedBy: actorName.slice(0, 100),
          updatedAt: serverTimestamp(),
        };
        if (input.memberId?.trim()) {
          payload.memberId = input.memberId.trim();
        }
        if (input.notes?.trim()) {
          payload.notes = input.notes.trim().slice(0, 200);
        }
        await updateDoc(doc(db, 'lockerRentals', input.lockerId), payload);
        notifyToast.success('Dolap & havlu zimmeti kaydedildi.');
        return true;
      } catch (err) {
        console.error('assignLocker error:', err);
        notifyToast.error('Dolap zimmetlenemedi.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [actorName]
  );

  const releaseLocker = useCallback(
    async (lockerId: string): Promise<boolean> => {
      setSaving(true);
      try {
        await updateDoc(doc(db, 'lockerRentals', lockerId), {
          status: 'müsait' as LockerStatus,
          memberId: deleteField(),
          memberName: deleteField(),
          towelIssued: false,
          keyDepositTry: 0,
          returnedAt: serverTimestamp(),
          notes: deleteField(),
          updatedBy: actorName.slice(0, 100),
          updatedAt: serverTimestamp(),
        });
        notifyToast.success('Dolap teslim alındı ve müsait duruma geçti.');
        return true;
      } catch (err) {
        console.error('releaseLocker error:', err);
        notifyToast.error('Dolap teslim alınamadı.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [actorName]
  );

  const setLockerMaintenance = useCallback(
    async (lockerId: string, inMaintenance: boolean): Promise<boolean> => {
      setSaving(true);
      try {
        await updateDoc(doc(db, 'lockerRentals', lockerId), {
          status: (inMaintenance ? 'bakımda' : 'müsait') as LockerStatus,
          towelIssued: false,
          keyDepositTry: 0,
          memberId: deleteField(),
          memberName: deleteField(),
          updatedBy: actorName.slice(0, 100),
          updatedAt: serverTimestamp(),
        });
        notifyToast.info(
          inMaintenance ? 'Dolap bakıma alındı.' : 'Dolap tekrar kullanıma açıldı.'
        );
        return true;
      } catch (err) {
        console.error('setLockerMaintenance error:', err);
        notifyToast.error('Dolap durumu güncellenemedi.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [actorName]
  );

  const recordInventorySale = useCallback(
    async (input: RecordSaleInput): Promise<boolean> => {
      if (!user) return false;
      const qty = Math.max(1, Math.round(Number(input.quantity) || 1));
      if (qty > input.item.stockQty) {
        notifyToast.error(
          `Yetersiz stok! Mevcut stok: ${input.item.stockQty} ${input.item.unit}.`
        );
        return false;
      }

      setSaving(true);
      try {
        const batch = writeBatch(db);
        const itemRef = doc(db, 'inventoryItems', input.item.id);
        const saleRef = doc(collection(db, 'inventorySales'));
        const totalAmountTry =
          Math.round(qty * input.item.salePriceTry * 100) / 100;

        batch.update(itemRef, {
          stockQty: Math.max(0, input.item.stockQty - qty),
          updatedBy: actorName.slice(0, 100),
          updatedAt: serverTimestamp(),
        });

        const salePayload: Record<string, unknown> = {
          itemId: input.item.id,
          itemName: input.item.name.slice(0, 120),
          category: input.item.category,
          quantity: qty,
          unitPriceTry: input.item.salePriceTry,
          totalAmountTry,
          paymentMethod: input.paymentMethod,
          soldBy: user.uid,
          soldByName: actorName.slice(0, 100),
          saleDate: input.saleDate,
          createdAt: serverTimestamp(),
        };
        if (input.memberId?.trim()) {
          salePayload.memberId = input.memberId.trim();
        }
        if (input.memberName?.trim()) {
          salePayload.memberName = input.memberName.trim().slice(0, 100);
        }
        if (input.notes?.trim()) {
          salePayload.notes = input.notes.trim().slice(0, 200);
        }

        batch.set(saleRef, salePayload);
        await batch.commit();
        notifyToast.success(
          `Satış kaydedildi (${totalAmountTry.toLocaleString('tr-TR')} ₺) ve stok otomatik düşüldü.`
        );
        return true;
      } catch (err) {
        console.error('recordInventorySale error:', err);
        notifyToast.error('Satış kaydedilemedi.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [user, actorName]
  );

  return {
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
  };
}
