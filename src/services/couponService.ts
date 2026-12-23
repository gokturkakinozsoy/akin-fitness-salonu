import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_CAMPAIGN_COUPONS,
  normalizePromoCode,
  validatePromoCouponRule,
} from '../../shared/pricing/membershipPricing';
import type {
  MembershipPackageId,
  PromoCouponDoc,
  PromoCouponKind,
} from '../types/fitness';

export interface SavePromoCouponInput {
  code: string;
  title: string;
  description: string;
  kind: PromoCouponKind;
  discountPct?: number;
  discountTry?: number;
  minAmountTry?: number;
  applicablePackages?: MembershipPackageId[];
  maxUses?: number;
  validFrom?: string;
  validUntil?: string;
  isActive: boolean;
}

export async function listActivePromoCoupons(): Promise<PromoCouponDoc[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'promoCoupons'),
        where('isActive', '==', true),
        limit(50)
      )
    );
    const list: PromoCouponDoc[] = [];
    snap.forEach((d) => {
      list.push({
        id: d.id,
        ...(d.data() as Omit<PromoCouponDoc, 'id'>),
      });
    });
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'promoCoupons');
    return [];
  }
}

export async function lookupAndValidatePromoCoupon(params: {
  rawCode: string;
  packageId: MembershipPackageId;
  basePriceTry: number;
  isFirstMembership?: boolean;
}): Promise<
  | { ok: true; coupon: PromoCouponDoc }
  | { ok: false; error: string }
> {
  const code = normalizePromoCode(params.rawCode);
  if (!code || code.length < 3) {
    return { ok: false, error: 'Lütfen geçerli bir kupon veya hediye çeki kodu girin.' };
  }

  try {
    const snap = await getDoc(doc(db, 'promoCoupons', code));
    if (!snap.exists()) {
      return { ok: false, error: `"${code}" kodu sistemde bulunamadı.` };
    }
    const coupon: PromoCouponDoc = {
      id: snap.id,
      ...(snap.data() as Omit<PromoCouponDoc, 'id'>),
    };
    const check = validatePromoCouponRule(coupon, {
      basePriceTry: params.basePriceTry,
      packageId: params.packageId,
      isFirstMembership: params.isFirstMembership,
    });
    if (!check.valid) {
      return { ok: false, error: check.reason || 'Kupon bu işlem için geçerli değil.' };
    }
    return { ok: true, coupon };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `promoCoupons/${code}`);
    return { ok: false, error: 'Kupon doğrulanırken bir hata oluştu.' };
  }
}

export async function savePromoCoupon(
  input: SavePromoCouponInput,
  adminName: string
): Promise<PromoCouponDoc> {
  const code = normalizePromoCode(input.code);
  if (code.length < 3) {
    throw new Error('Kupon kodu en az 3 karakter olmalıdır.');
  }

  const ref = doc(db, 'promoCoupons', code);
  const existingSnap = await getDoc(ref);
  const existingData = existingSnap.exists()
    ? (existingSnap.data() as PromoCouponDoc)
    : null;

  const payload: Record<string, unknown> = {
    code,
    title: input.title.trim().slice(0, 100),
    description: input.description.trim().slice(0, 260),
    kind: input.kind,
    usedCount: existingData?.usedCount ?? 0,
    isActive: Boolean(input.isActive),
    createdBy: existingData?.createdBy || adminName.trim().slice(0, 100) || 'Yönetici',
    createdAt: existingData?.createdAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (typeof input.discountPct === 'number' && input.discountPct > 0) {
    payload.discountPct = Math.min(100, Math.round(input.discountPct));
  }
  if (typeof input.discountTry === 'number' && input.discountTry > 0) {
    payload.discountTry = Math.min(500000, Math.round(input.discountTry));
  }
  if (typeof input.minAmountTry === 'number' && input.minAmountTry > 0) {
    payload.minAmountTry = Math.min(500000, Math.round(input.minAmountTry));
  }
  if (input.applicablePackages && input.applicablePackages.length > 0) {
    payload.applicablePackages = input.applicablePackages;
  }
  if (typeof input.maxUses === 'number' && input.maxUses >= 1) {
    payload.maxUses = Math.round(input.maxUses);
  }
  if (input.validFrom && input.validFrom.trim()) {
    payload.validFrom = input.validFrom.trim();
  }
  if (input.validUntil && input.validUntil.trim()) {
    payload.validUntil = input.validUntil.trim();
  }

  try {
    await setDoc(ref, payload);
    return {
      id: code,
      code,
      title: payload.title as string,
      description: payload.description as string,
      kind: input.kind,
      discountPct: payload.discountPct as number | undefined,
      discountTry: payload.discountTry as number | undefined,
      minAmountTry: payload.minAmountTry as number | undefined,
      applicablePackages: payload.applicablePackages as
        | MembershipPackageId[]
        | undefined,
      maxUses: payload.maxUses as number | undefined,
      usedCount: payload.usedCount as number,
      validFrom: payload.validFrom as string | undefined,
      validUntil: payload.validUntil as string | undefined,
      isActive: input.isActive,
      createdBy: payload.createdBy as string,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `promoCoupons/${code}`);
    throw err;
  }
}

export async function togglePromoCouponActive(
  code: string,
  isActive: boolean
): Promise<void> {
  const cleanCode = normalizePromoCode(code);
  try {
    await updateDoc(doc(db, 'promoCoupons', cleanCode), {
      isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `promoCoupons/${cleanCode}`);
    throw err;
  }
}

export async function deletePromoCoupon(code: string): Promise<void> {
  const cleanCode = normalizePromoCode(code);
  try {
    await deleteDoc(doc(db, 'promoCoupons', cleanCode));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `promoCoupons/${cleanCode}`);
    throw err;
  }
}

export async function incrementPromoCouponUsage(code: string): Promise<void> {
  const cleanCode = normalizePromoCode(code);
  if (!cleanCode) return;
  try {
    const ref = doc(db, 'promoCoupons', cleanCode);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const data = snap.data() as PromoCouponDoc;
    if (!data.isActive) return;
    if (typeof data.maxUses === 'number' && data.usedCount >= data.maxUses) {
      return;
    }
    await updateDoc(ref, {
      usedCount: (data.usedCount || 0) + 1,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Kullanım sayacı hatası ödeme kaydını bloke etmesin
  }
}

export async function seedDefaultCampaignCoupons(
  adminName: string
): Promise<number> {
  let count = 0;
  for (const preset of DEFAULT_CAMPAIGN_COUPONS) {
    await savePromoCoupon(
      {
        code: preset.code,
        title: preset.title,
        description: preset.description,
        kind: preset.kind,
        discountPct: preset.discountPct,
        discountTry: preset.discountTry,
        minAmountTry: preset.minAmountTry,
        applicablePackages: preset.applicablePackages as MembershipPackageId[],
        maxUses: preset.maxUses,
        isActive: true,
      },
      adminName
    );
    count++;
  }
  return count;
}
