import type { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  CoachingAppointmentSnapshot,
  CoachingMessageType,
  CoachingThreadDoc,
  TrainingAppointmentDoc,
  UserRole,
} from '../types/fitness';

export interface SendCoachingMessageInput {
  memberId: string;
  memberName: string;
  trainerId: string;
  trainerName: string;
  senderUser: User;
  senderName: string;
  senderRole: UserRole;
  text: string;
  messageType?: CoachingMessageType;
  relatedAppointmentId?: string;
  appointmentSnapshot?: CoachingAppointmentSnapshot;
  existingThread?: CoachingThreadDoc | null;
}

export function createCoachingAppointmentSnapshot(
  apt: Pick<
    TrainingAppointmentDoc,
    'appointmentDate' | 'appointmentTime' | 'durationMin' | 'focusArea' | 'status'
  >
): CoachingAppointmentSnapshot {
  return {
    appointmentDate: apt.appointmentDate,
    appointmentTime: apt.appointmentTime,
    durationMin: Math.max(15, Math.min(180, Math.round(apt.durationMin || 60))),
    focusArea: apt.focusArea.trim().slice(0, 120),
    status: apt.status,
  };
}

export async function sendCoachingMessage(
  input: SendCoachingMessageInput
): Promise<string> {
  const cleanText = input.text.trim().slice(0, 1000);
  if (!cleanText) {
    throw new Error('Mesaj metni boş olamaz.');
  }

  const threadRef = doc(db, 'coachingThreads', input.memberId);
  const messageId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const msgRef = doc(db, 'coachingThreads', input.memberId, 'messages', messageId);

  let threadData = input.existingThread ?? null;
  if (threadData === undefined || threadData === null) {
    try {
      const snap = await getDoc(threadRef);
      if (snap.exists()) {
        threadData = {
          id: snap.id,
          ...(snap.data() as Omit<CoachingThreadDoc, 'id'>),
        };
      }
    } catch {
      threadData = null;
    }
  }

  const senderIsMember = input.senderRole === 'kullanici';
  const safeMemberName = input.memberName.trim().slice(0, 100) || 'Üye';
  const safeTrainerName = input.trainerName.trim().slice(0, 100) || 'Antrenör';
  const safeSenderName = input.senderName.trim().slice(0, 100) || 'Kullanıcı';
  const previewText = cleanText.slice(0, 300);

  const nextUnreadByMember = senderIsMember
    ? 0
    : Math.min(9999, (threadData?.unreadByMember ?? 0) + 1);
  const nextUnreadByTrainer = senderIsMember
    ? Math.min(9999, (threadData?.unreadByTrainer ?? 0) + 1)
    : 0;

  const batch = writeBatch(db);

  if (threadData) {
    batch.update(threadRef, {
      memberName: safeMemberName,
      trainerId: input.trainerId,
      trainerName: safeTrainerName,
      lastMessageText: previewText,
      lastSenderId: input.senderUser.uid,
      lastSenderRole: input.senderRole,
      unreadByMember: nextUnreadByMember,
      unreadByTrainer: nextUnreadByTrainer,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(threadRef, {
      memberId: input.memberId,
      memberName: safeMemberName,
      trainerId: input.trainerId,
      trainerName: safeTrainerName,
      lastMessageText: previewText,
      lastSenderId: input.senderUser.uid,
      lastSenderRole: input.senderRole,
      unreadByMember: nextUnreadByMember,
      unreadByTrainer: nextUnreadByTrainer,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const messagePayload: Record<string, unknown> = {
    threadId: input.memberId,
    memberId: input.memberId,
    trainerId: input.trainerId,
    senderId: input.senderUser.uid,
    senderName: safeSenderName,
    senderRole: input.senderRole,
    text: cleanText,
    messageType: input.messageType || 'text',
    createdAt: serverTimestamp(),
  };

  if (input.relatedAppointmentId) {
    messagePayload.relatedAppointmentId = input.relatedAppointmentId;
  }
  if (input.appointmentSnapshot) {
    messagePayload.appointmentSnapshot = input.appointmentSnapshot;
  }

  batch.set(msgRef, messagePayload);

  // Karşı tarafa anlık bildirim ve push uyarısı ilet
  const recipientId = senderIsMember ? input.trainerId : input.memberId;
  if (recipientId && recipientId !== input.senderUser.uid) {
    const notifId = `chat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const notifRef = doc(db, 'users', recipientId, 'notifications', notifId);
    const isApptSync = input.messageType === 'appointment_sync';
    const notifTitle = isApptSync
      ? `Randevu Takvim Paylaşımı: ${safeSenderName}`
      : senderIsMember
      ? `Yeni Üye Mesajı: ${safeSenderName}`
      : `Antrenöründen Yeni Mesaj: ${safeSenderName}`;
    const notifBody =
      cleanText.length >= 5
        ? cleanText.slice(0, 480)
        : `${safeSenderName} size yeni bir mesaj gönderdi.`;

    batch.set(notifRef, {
      userId: recipientId,
      senderId: input.senderUser.uid,
      senderName: safeSenderName,
      type: 'trainer_message',
      title: notifTitle.slice(0, 120),
      message: notifBody,
      actionView: senderIsMember ? 'trainer-panel' : 'my-workouts',
      relatedId: input.memberId,
      isRead: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return messageId;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `coachingThreads/${input.memberId}/messages/${messageId}`
    );
    throw error;
  }
}

export async function markCoachingThreadRead(params: {
  memberId: string;
  readerRole: UserRole;
  existingThread: CoachingThreadDoc | null;
}): Promise<void> {
  const { memberId, readerRole, existingThread } = params;
  if (!existingThread) return;

  const isMember = readerRole === 'kullanici';
  const currentUnread = isMember
    ? existingThread.unreadByMember
    : existingThread.unreadByTrainer;
  if (currentUnread <= 0) return;

  const threadRef = doc(db, 'coachingThreads', memberId);
  try {
    await updateDoc(threadRef, {
      ...(isMember ? { unreadByMember: 0 } : { unreadByTrainer: 0 }),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Okundu sayacı güncellenemezse akışı kesme
  }
}
