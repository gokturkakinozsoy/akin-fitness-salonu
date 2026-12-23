import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_REFERRAL_FRIEND_DISCOUNT_PCT,
  DEFAULT_REFERRAL_REWARD_DAYS,
  normalizePromoCode,
} from '../../shared/pricing/membershipPricing';
import type {
  ReferralCodeDoc,
  ReferralRecordDoc,
  UserMembershipDoc,
} from '../types/fitness';
import { createNotification } from './notificationService';

const PENDING_REFERRAL_STORAGE_KEY = 'akin_pending_referral_code';

export function savePendingReferralCode(rawCode: string): string {
  const code = normalizePromoCode(rawCode);
  if (!code || code.length < 4) return '';
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(PENDING_REFERRAL_STORAGE_KEY, code);
    }
  } catch {
    // ignore storage errors
  }
  return code;
}

export function getPendingReferralCode(): string {
  try {
    if (typeof window !== 'undefined') {
      return normalizePromoCode(
        window.localStorage.getItem(PENDING_REFERRAL_STORAGE_KEY) || ''
      );
    }
  } catch {
    // ignore
  }
  return '';
}

export function clearPendingReferralCode(): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(PENDING_REFERRAL_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export function generateDeterministicReferralCode(
  uid: string,
  displayName?: string
): string {
  const namePrefix = (displayName || 'AKIN')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4)
    .padEnd(4, 'X');
  const uidSuffix = uid
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(-5)
    .padStart(5, '7');
  return `${namePrefix}-${uidSuffix}`;
}

export function buildReferralShareLinks(code: string, origin?: string): {
  registerLink: string;
  membershipLink: string;
} {
  const baseOrigin =
    origin ||
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://akinfitness.app');
  const encoded = encodeURIComponent(code);
  return {
    registerLink: `${baseOrigin}/kayit?ref=${encoded}`,
    membershipLink: `${baseOrigin}/uyelik?ref=${encoded}`,
  };
}

function addDaysToIsoDate(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  const ny = dt.getUTCFullYear();
  const nm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const nd = String(dt.getUTCDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export async function getOrCreateMemberReferralCode(
  uid: string,
  displayName: string
): Promise<ReferralCodeDoc | null> {
  if (!uid) return null;
  const cleanName = (displayName || 'Akın Fitness Üyesi').trim().slice(0, 100);

  try {
    const existingQuery = query(
      collection(db, 'referralCodes'),
      where('ownerId', '==', uid),
      limit(1)
    );
    const snap = await getDocs(existingQuery);
    if (!snap.empty) {
      const firstDoc = snap.docs[0];
      return {
        id: firstDoc.id,
        ...(firstDoc.data() as Omit<ReferralCodeDoc, 'id'>),
      };
    }

    const code = generateDeterministicReferralCode(uid, cleanName);
    const codeRef = doc(db, 'referralCodes', code);
    const directSnap = await getDoc(codeRef);
    if (directSnap.exists()) {
      const data = directSnap.data() as Omit<ReferralCodeDoc, 'id'>;
      if (data.ownerId === uid) {
        return { id: directSnap.id, ...data };
      }
    }

    const finalCode = directSnap.exists()
      ? `${code.slice(0, 7)}${Math.floor(10 + Math.random() * 89)}`
      : code;
    const finalRef = doc(db, 'referralCodes', finalCode);
    const payload = {
      code: finalCode,
      ownerId: uid,
      ownerName: cleanName,
      rewardDays: DEFAULT_REFERRAL_REWARD_DAYS,
      friendDiscountPct: DEFAULT_REFERRAL_FRIEND_DISCOUNT_PCT,
      totalInvites: 0,
      completedRewards: 0,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(finalRef, payload);

    return {
      id: finalCode,
      code: finalCode,
      ownerId: uid,
      ownerName: cleanName,
      rewardDays: DEFAULT_REFERRAL_REWARD_DAYS,
      friendDiscountPct: DEFAULT_REFERRAL_FRIEND_DISCOUNT_PCT,
      totalInvites: 0,
      completedRewards: 0,
      isActive: true,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'referralCodes');
    return null;
  }
}

export async function lookupReferralCode(
  rawCode: string,
  currentUserId?: string
): Promise<
  | { ok: true; referral: ReferralCodeDoc }
  | { ok: false; error: string }
> {
  const code = normalizePromoCode(rawCode);
  if (!code || code.length < 4) {
    return { ok: false, error: 'Lütfen geçerli bir davet kodu girin.' };
  }

  try {
    const snap = await getDoc(doc(db, 'referralCodes', code));
    if (!snap.exists()) {
      return { ok: false, error: 'Bu davet kodu sistemde bulunamadı.' };
    }
    const data = snap.data() as Omit<ReferralCodeDoc, 'id'>;
    if (!data.isActive) {
      return { ok: false, error: 'Bu davet kodu şu anda aktif değil.' };
    }
    if (currentUserId && data.ownerId === currentUserId) {
      return {
        ok: false,
        error: 'Kendi davet kodunuzu kendi hesabınızda kullanamazsınız.',
      };
    }
    return { ok: true, referral: { id: snap.id, ...data } };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `referralCodes/${code}`);
    return { ok: false, error: 'Davet kodu doğrulanırken bir hata oluştu.' };
  }
}

export async function registerReferralOnSignup(params: {
  inviteeUid: string;
  inviteeName: string;
  rawCode: string;
}): Promise<{ ok: boolean; referrerName?: string; error?: string }> {
  const code = normalizePromoCode(params.rawCode);
  if (!code || !params.inviteeUid) {
    return { ok: false, error: 'Geçersiz davet kodu.' };
  }

  const lookup = await lookupReferralCode(code, params.inviteeUid);
  if (!lookup.ok) {
    return { ok: false, error: lookup.error };
  }

  const refDoc = lookup.referral;
  const inviteeRef = doc(db, 'referrals', params.inviteeUid);
  const codeRef = doc(db, 'referralCodes', refDoc.code);

  try {
    const existing = await getDoc(inviteeRef);
    if (existing.exists()) {
      clearPendingReferralCode();
      return { ok: true, referrerName: refDoc.ownerName };
    }

    const batch = writeBatch(db);
    batch.set(inviteeRef, {
      inviteeUid: params.inviteeUid,
      inviteeName: (params.inviteeName || 'Yeni Üye').trim().slice(0, 100),
      referrerUid: refDoc.ownerId,
      referrerName: refDoc.ownerName,
      referralCode: refDoc.code,
      status: 'kayıt_oldu',
      referrerRewardDays: refDoc.rewardDays || DEFAULT_REFERRAL_REWARD_DAYS,
      friendDiscountPct:
        refDoc.friendDiscountPct || DEFAULT_REFERRAL_FRIEND_DISCOUNT_PCT,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(codeRef, {
      totalInvites: (refDoc.totalInvites || 0) + 1,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    clearPendingReferralCode();
    return { ok: true, referrerName: refDoc.ownerName };
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `referrals/${params.inviteeUid}`
    );
    return { ok: false, error: 'Davet kaydı tamamlanamadı.' };
  }
}

export async function fetchMemberReferralOverview(uid: string): Promise<{
  myCode: ReferralCodeDoc | null;
  invitedFriends: ReferralRecordDoc[];
  incomingReferral: ReferralRecordDoc | null;
}> {
  if (!uid) {
    return { myCode: null, invitedFriends: [], incomingReferral: null };
  }

  try {
    const [codeSnap, sentSnap, incomingSnap] = await Promise.all([
      getDocs(
        query(collection(db, 'referralCodes'), where('ownerId', '==', uid), limit(1))
      ),
      getDocs(
        query(
          collection(db, 'referrals'),
          where('referrerUid', '==', uid),
          limit(50)
        )
      ),
      getDoc(doc(db, 'referrals', uid)),
    ]);

    const myCode = !codeSnap.empty
      ? {
          id: codeSnap.docs[0].id,
          ...(codeSnap.docs[0].data() as Omit<ReferralCodeDoc, 'id'>),
        }
      : null;

    const invitedFriends: ReferralRecordDoc[] = [];
    sentSnap.forEach((d) => {
      invitedFriends.push({
        id: d.id,
        ...(d.data() as Omit<ReferralRecordDoc, 'id'>),
      });
    });
    invitedFriends.sort(
      (a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0)
    );

    const incomingReferral = incomingSnap.exists()
      ? {
          id: incomingSnap.id,
          ...(incomingSnap.data() as Omit<ReferralRecordDoc, 'id'>),
        }
      : null;

    return { myCode, invitedFriends, incomingReferral };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'referrals');
    return { myCode: null, invitedFriends: [], incomingReferral: null };
  }
}

/**
 * Davet edilen üye ilk üyeliğini satın aldığında iki tarafa da ödülü uygular:
 * - Davet edilen üye indirim + bonus gün kazanır (satın alma akışında yansıtılır)
 * - Davet eden üyenin mevcut üyeliği varsa +30 gün uzatılır ve bildirim gider
 */
export async function claimReferralRewardOnPurchase(params: {
  inviteeUid: string;
  inviteeName: string;
  referralCodeUsed?: string;
}): Promise<{ rewarded: boolean; rewardDays: number; referrerName?: string }> {
  if (!params.inviteeUid) return { rewarded: false, rewardDays: 0 };

  try {
    // Eğer üye doğrudan /uyelik ekranında davet kodu girdiyse önce referans kaydını oluştur
    const referralRef = doc(db, 'referrals', params.inviteeUid);
    let snap = await getDoc(referralRef);

    if (!snap.exists() && params.referralCodeUsed) {
      await registerReferralOnSignup({
        inviteeUid: params.inviteeUid,
        inviteeName: params.inviteeName,
        rawCode: params.referralCodeUsed,
      });
      snap = await getDoc(referralRef);
    }

    if (!snap.exists()) {
      return { rewarded: false, rewardDays: 0 };
    }

    const record = snap.data() as Omit<ReferralRecordDoc, 'id'>;
    if (record.status === 'ödül_verildi') {
      return { rewarded: false, rewardDays: 0 };
    }

    const rewardDays = record.referrerRewardDays || DEFAULT_REFERRAL_REWARD_DAYS;
    const codeRef = doc(db, 'referralCodes', record.referralCode);
    const codeSnap = await getDoc(codeRef);

    const batch = writeBatch(db);
    batch.update(referralRef, {
      status: 'ödül_verildi',
      rewardAppliedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (codeSnap.exists()) {
      const codeData = codeSnap.data() as ReferralCodeDoc;
      batch.update(codeRef, {
        completedRewards: (codeData.completedRewards || 0) + 1,
        updatedAt: serverTimestamp(),
      });
    }

    // Davet eden üyenin aktif üyeliği varsa +30 gün uzat (kurallar atomik olarak bunu doğrular)
    try {
      const referrerMemRef = doc(
        db,
        'users',
        record.referrerUid,
        'memberships',
        'current'
      );
      const referrerMemSnap = await getDoc(referrerMemRef);
      if (referrerMemSnap.exists()) {
        const memData = referrerMemSnap.data() as UserMembershipDoc;
        const extendedEnd = addDaysToIsoDate(memData.endDate, rewardDays);
        batch.update(referrerMemRef, {
          endDate: extendedEnd,
          nextBillingDate: memData.autoRenew ? extendedEnd : memData.nextBillingDate || '',
          referralBonusDaysEarned:
            (memData.referralBonusDaysEarned || 0) + rewardDays,
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Davet eden üyenin üyelik dokümanı okunamazsa yalnızca referans durumunu güncelle
    }

    await batch.commit();

    // Her iki tarafa da ödül bildirimi gönder
    void createNotification({
      recipientUserId: record.referrerUid,
      senderId: params.inviteeUid,
      senderName: params.inviteeName || 'Akın Fitness Üyesi',
      type: 'referral_reward',
      title: `Arkadaş Daveti Ödülün Hazır (+${rewardDays} Gün)!`,
      message: `${params.inviteeName} davet kodunla (${record.referralCode}) üyeliğini başlattı. Üyeliğine +${rewardDays} gün ücretsiz kullanım eklendi!`,
      actionView: 'membership',
      relatedId: record.referralCode,
    });

    void createNotification({
      recipientUserId: params.inviteeUid,
      senderId: params.inviteeUid,
      senderName: 'Akın Fitness Salonu',
      type: 'referral_reward',
      title: `Hoş Geldin Davet Ödülü (+${rewardDays} Gün)!`,
      message: `${record.referrerName} davetiyle (${record.referralCode}) ilk üyeliğini başlattın. İndirimin ve +${rewardDays} gün hediye üyelik süren tanımlandı.`,
      actionView: 'membership',
      relatedId: record.referralCode,
    });

    clearPendingReferralCode();
    return {
      rewarded: true,
      rewardDays,
      referrerName: record.referrerName,
    };
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `referrals/${params.inviteeUid}`
    );
    return { rewarded: false, rewardDays: 0 };
  }
}
