import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ChurnAlertDoc,
  ChurnAlertStatus,
  FeedbackTicketDoc,
  FeedbackTicketPriority,
  FeedbackTicketStatus,
  FeedbackTicketType,
  NpsFeedbackTag,
  NpsSurveyDoc,
  RoutineCategory,
} from '../types/fitness';
import {
  classifyNpsSegment,
  type MemberChurnPrediction,
} from '../utils/churnPrediction';
import { createNotification } from './notificationService';

export const ALLOWED_NPS_TAGS: readonly NpsFeedbackTag[] = [
  'Ekipman Temizliği',
  'Salon Yoğunluğu',
  'Eğitmen Desteği',
  'Klima & Havalandırma',
  'Müzik & Atmosfer',
  'Soyunma Odası',
] as const;

export async function fetchAllChurnAlerts(): Promise<ChurnAlertDoc[]> {
  const path = 'churnAlerts';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ChurnAlertDoc, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function autoFlagInactiveMembers14d(params: {
  predictions: MemberChurnPrediction[];
  existingAlerts: ChurnAlertDoc[];
  adminName: string;
}): Promise<number> {
  const { predictions, existingAlerts, adminName } = params;
  const existingMap = new Map(existingAlerts.map((a) => [a.memberId, a]));
  const targets = predictions.filter((p) => p.autoFlagged14d);
  if (targets.length === 0) return 0;

  const safeAdmin = (adminName || 'Yönetici').trim().slice(0, 100) || 'Yönetici';
  const batch = writeBatch(db);
  let touched = 0;

  for (const p of targets.slice(0, 50)) {
    const prev = existingMap.get(p.memberId);
    const ref = doc(db, 'churnAlerts', p.memberId);
    const safeName = (p.memberName || 'Üye').trim().slice(0, 100) || 'Üye';
    const safeCampaign = p.campaign.title.trim().slice(0, 160);

    if (!prev) {
      batch.set(ref, {
        memberId: p.memberId,
        memberName: safeName,
        daysInactive: Math.max(0, Math.min(3650, Math.round(p.daysInactive))),
        autoFlagged14d: true,
        riskLevel: p.riskLevel,
        renewalProbability: Math.max(0, Math.min(100, Math.round(p.renewalProbability))),
        status: 'otomatik_isaretlendi',
        recommendedCampaign: safeCampaign,
        ...(p.campaign.suggestedCouponCode
          ? { assignedCouponCode: p.campaign.suggestedCouponCode }
          : {}),
        flaggedBy: safeAdmin,
        flaggedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      touched += 1;
    } else if (
      prev.status !== 'geri_kazanildi' &&
      (prev.daysInactive !== p.daysInactive ||
        prev.renewalProbability !== p.renewalProbability ||
        prev.riskLevel !== p.riskLevel)
    ) {
      batch.update(ref, {
        memberName: safeName,
        daysInactive: Math.max(0, Math.min(3650, Math.round(p.daysInactive))),
        autoFlagged14d: true,
        riskLevel: p.riskLevel,
        renewalProbability: Math.max(0, Math.min(100, Math.round(p.renewalProbability))),
        recommendedCampaign: safeCampaign,
        flaggedBy: safeAdmin,
        updatedAt: serverTimestamp(),
      });
      touched += 1;
    }
  }

  if (touched === 0) return 0;
  try {
    await batch.commit();
    return touched;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'churnAlerts');
  }
}

export async function dispatchChurnRetentionCampaign(params: {
  prediction: MemberChurnPrediction;
  adminUid: string;
  adminName: string;
  customMessage?: string;
  couponCode?: string;
}): Promise<void> {
  const { prediction, adminUid, adminName, customMessage, couponCode } = params;
  const safeAdmin = (adminName || 'Yönetici').trim().slice(0, 100) || 'Yönetici';
  const safeName = (prediction.memberName || 'Üye').trim().slice(0, 100) || 'Üye';
  const cleanCoupon = couponCode?.trim().toUpperCase().slice(0, 32) || '';
  const message = (customMessage?.trim() || prediction.campaign.messageTemplate).slice(
    0,
    500
  );

  // 1. Send member notification
  await createNotification({
    recipientUserId: prediction.memberId,
    senderId: adminUid,
    senderName: safeAdmin,
    type: 'inactivity_reminder',
    title: prediction.campaign.title.slice(0, 120),
    message,
    actionView: 'membership',
  });

  // 2. Persist or update churnAlerts/{memberId}
  const alertRef = doc(db, 'churnAlerts', prediction.memberId);
  const path = `churnAlerts/${prediction.memberId}`;
  try {
    if (prediction.savedAlert) {
      await updateDoc(alertRef, {
        memberName: safeName,
        daysInactive: Math.max(0, Math.min(3650, Math.round(prediction.daysInactive))),
        autoFlagged14d: prediction.autoFlagged14d,
        riskLevel: prediction.riskLevel,
        renewalProbability: Math.max(
          0,
          Math.min(100, Math.round(prediction.renewalProbability))
        ),
        status: 'kampanya_gonderildi' as ChurnAlertStatus,
        recommendedCampaign: prediction.campaign.title.slice(0, 160),
        ...(cleanCoupon ? { assignedCouponCode: cleanCoupon } : {}),
        lastActionNote: `Kampanya bildirimi gönderildi${cleanCoupon ? ` (${cleanCoupon})` : ''}.`.slice(
          0,
          300
        ),
        lastCampaignSentAt: serverTimestamp(),
        flaggedBy: safeAdmin,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(alertRef, {
        memberId: prediction.memberId,
        memberName: safeName,
        daysInactive: Math.max(0, Math.min(3650, Math.round(prediction.daysInactive))),
        autoFlagged14d: prediction.autoFlagged14d,
        riskLevel: prediction.riskLevel,
        renewalProbability: Math.max(
          0,
          Math.min(100, Math.round(prediction.renewalProbability))
        ),
        status: 'kampanya_gonderildi' as ChurnAlertStatus,
        recommendedCampaign: prediction.campaign.title.slice(0, 160),
        ...(cleanCoupon ? { assignedCouponCode: cleanCoupon } : {}),
        lastActionNote: `Kampanya bildirimi gönderildi${cleanCoupon ? ` (${cleanCoupon})` : ''}.`.slice(
          0,
          300
        ),
        lastCampaignSentAt: serverTimestamp(),
        flaggedBy: safeAdmin,
        flaggedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateChurnAlertStatus(params: {
  prediction: MemberChurnPrediction;
  status: ChurnAlertStatus;
  note?: string;
  adminName: string;
}): Promise<void> {
  const { prediction, status, note, adminName } = params;
  const safeAdmin = (adminName || 'Yönetici').trim().slice(0, 100) || 'Yönetici';
  const safeName = (prediction.memberName || 'Üye').trim().slice(0, 100) || 'Üye';
  const alertRef = doc(db, 'churnAlerts', prediction.memberId);
  const path = `churnAlerts/${prediction.memberId}`;

  try {
    if (prediction.savedAlert) {
      await updateDoc(alertRef, {
        status,
        ...(note !== undefined ? { lastActionNote: note.trim().slice(0, 300) } : {}),
        flaggedBy: safeAdmin,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(alertRef, {
        memberId: prediction.memberId,
        memberName: safeName,
        daysInactive: Math.max(0, Math.min(3650, Math.round(prediction.daysInactive))),
        autoFlagged14d: prediction.autoFlagged14d,
        riskLevel: prediction.riskLevel,
        renewalProbability: Math.max(
          0,
          Math.min(100, Math.round(prediction.renewalProbability))
        ),
        status,
        recommendedCampaign: prediction.campaign.title.slice(0, 160),
        ...(note ? { lastActionNote: note.trim().slice(0, 300) } : {}),
        flaggedBy: safeAdmin,
        flaggedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ==========================================
// NPS & Post-Workout Short Rating Surveys
// ==========================================

export interface SubmitNpsSurveyInput {
  userId: string;
  memberName: string;
  npsScore: number;
  workoutRating: number;
  workoutTitle?: string;
  workoutCategory?: RoutineCategory;
  tags?: NpsFeedbackTag[];
  comment?: string;
}

export async function submitNpsSurvey(
  input: SubmitNpsSurveyInput
): Promise<string> {
  const path = 'npsSurveys';
  const safeScore = Math.max(0, Math.min(10, Math.round(input.npsScore)));
  const safeRating = Math.max(1, Math.min(5, Math.round(input.workoutRating)));
  const safeName = (input.memberName || 'Üye').trim().slice(0, 100) || 'Üye';
  const safeTags = (input.tags || [])
    .filter((tag): tag is NpsFeedbackTag =>
      (ALLOWED_NPS_TAGS as readonly string[]).includes(tag)
    )
    .slice(0, 4);

  const payload: Record<string, unknown> = {
    userId: input.userId,
    memberName: safeName,
    npsScore: safeScore,
    npsSegment: classifyNpsSegment(safeScore),
    workoutRating: safeRating,
    createdAt: serverTimestamp(),
  };

  if (input.workoutTitle?.trim()) {
    payload.workoutTitle = input.workoutTitle.trim().slice(0, 120);
  }
  if (input.workoutCategory) {
    payload.workoutCategory = input.workoutCategory;
  }
  if (safeTags.length > 0) {
    payload.tags = safeTags;
  }
  if (input.comment?.trim()) {
    payload.comment = input.comment.trim().slice(0, 400);
  }

  try {
    const ref = await addDoc(collection(db, path), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchAllNpsSurveys(): Promise<NpsSurveyDoc[]> {
  const path = 'npsSurveys';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<NpsSurveyDoc, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUserNpsSurveys(userId: string): Promise<NpsSurveyDoc[]> {
  const path = 'npsSurveys';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', userId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<NpsSurveyDoc, 'id'>),
      }))
      .sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ==========================================
// Complaint & Suggestion Box (Feedback Tickets)
// ==========================================

export interface SubmitFeedbackTicketInput {
  userId: string;
  memberName: string;
  isAnonymous: boolean;
  type: FeedbackTicketType;
  subject: string;
  message: string;
  priority: FeedbackTicketPriority;
}

export async function submitFeedbackTicket(
  input: SubmitFeedbackTicketInput
): Promise<string> {
  const path = 'feedbackTickets';
  const safeName = (input.memberName || 'Üye').trim().slice(0, 100) || 'Üye';
  const safeSubject = input.subject.trim().slice(0, 120);
  const safeMessage = input.message.trim().slice(0, 1000);

  if (safeSubject.length < 3 || safeMessage.length < 10) {
    throw new Error('Konu en az 3, mesaj en az 10 karakter olmalıdır.');
  }

  try {
    const ref = await addDoc(collection(db, path), {
      userId: input.userId,
      memberName: safeName,
      isAnonymous: Boolean(input.isAnonymous),
      type: input.type,
      subject: safeSubject,
      message: safeMessage,
      priority: input.priority,
      status: 'yeni' as FeedbackTicketStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchAllFeedbackTickets(): Promise<FeedbackTicketDoc[]> {
  const path = 'feedbackTickets';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<FeedbackTicketDoc, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUserFeedbackTickets(
  userId: string
): Promise<FeedbackTicketDoc[]> {
  const path = 'feedbackTickets';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', userId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FeedbackTicketDoc, 'id'>),
      }))
      .sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function replyToFeedbackTicket(params: {
  ticket: FeedbackTicketDoc;
  status: FeedbackTicketStatus;
  priority: FeedbackTicketPriority;
  adminReply?: string;
  adminUid: string;
  adminName: string;
  notifyMember?: boolean;
}): Promise<void> {
  const { ticket, status, priority, adminReply, adminUid, adminName, notifyMember } =
    params;
  const path = `feedbackTickets/${ticket.id}`;
  const safeAdmin = (adminName || 'Yönetici').trim().slice(0, 100) || 'Yönetici';
  const cleanReply = adminReply?.trim().slice(0, 800) || '';

  const updatePayload: Record<string, unknown> = {
    status,
    priority,
    updatedAt: serverTimestamp(),
  };

  if (cleanReply) {
    updatePayload.adminReply = cleanReply;
    updatePayload.repliedBy = safeAdmin;
    updatePayload.repliedAt = serverTimestamp();
  }

  try {
    await updateDoc(doc(db, 'feedbackTickets', ticket.id), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  if (notifyMember && cleanReply && ticket.userId) {
    try {
      await createNotification({
        recipientUserId: ticket.userId,
        senderId: adminUid,
        senderName: safeAdmin,
        type: 'appointment_status',
        title: `Geri Bildiriminiz Yanıtlandı: ${ticket.subject}`.slice(0, 120),
        message: cleanReply.slice(0, 500),
        actionView: 'profile',
        relatedId: ticket.id,
      });
    } catch {
      // İkincil bildirim hatası ana yanıt kaydını bozmaz.
    }
  }
}
