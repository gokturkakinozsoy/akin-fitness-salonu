import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';
import type {
  CoachingAppointmentSnapshot,
  CoachingMessageDoc,
  CoachingThreadDoc,
  TrainingAppointmentDoc,
  UserRole,
} from '../types/fitness';
import {
  createCoachingAppointmentSnapshot,
  markCoachingThreadRead,
  sendCoachingMessage,
} from '../services/coachingChatService';
import {
  useFirestoreCollectionQuery,
  useFirestoreDocumentQuery,
} from './useFirestoreSubscriptionQuery';

interface UseCoachingChatParams {
  currentUser: User | null;
  memberId: string | null;
  memberName: string;
  trainerId: string | null;
  trainerName: string;
  viewerRole: UserRole;
  viewerName: string;
  enabled?: boolean;
}

export function useCoachingChat({
  currentUser,
  memberId,
  memberName,
  trainerId,
  trainerName,
  viewerRole,
  viewerName,
  enabled = true,
}: UseCoachingChatParams) {
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState('');

  const isActive = Boolean(enabled && currentUser && memberId && trainerId);
  const safeMemberId = memberId || 'none';

  const { data: thread, isLoading: threadLoading } =
    useFirestoreDocumentQuery<CoachingThreadDoc | null>({
      queryKey: ['coachingThread', safeMemberId],
      firestorePath: `coachingThreads/${safeMemberId}`,
      enabled: isActive,
      initialData: null,
      silentError: true,
      buildRef: () => doc(db, 'coachingThreads', safeMemberId),
      mapSnapshot: (snap) => {
        if (!snap.exists()) return null;
        return {
          id: snap.id,
          ...(snap.data() as Omit<CoachingThreadDoc, 'id'>),
        };
      },
    });

  const { data: messages, isLoading: messagesLoading } =
    useFirestoreCollectionQuery<CoachingMessageDoc>({
      queryKey: ['coachingMessages', safeMemberId],
      firestorePath: `coachingThreads/${safeMemberId}/messages`,
      enabled: isActive,
      initialData: [],
      silentError: true,
      buildQuery: () =>
        query(
          collection(db, 'coachingThreads', safeMemberId, 'messages'),
          orderBy('createdAt', 'asc'),
          limit(100)
        ),
      mapSnapshot: (snap) => {
        const list: CoachingMessageDoc[] = [];
        snap.forEach((docSnap) => {
          list.push({
            id: docSnap.id,
            ...(docSnap.data() as Omit<CoachingMessageDoc, 'id'>),
          });
        });
        return list;
      },
    });

  const unreadCount = useMemo(() => {
    if (!thread) return 0;
    return viewerRole === 'kullanici'
      ? thread.unreadByMember
      : thread.unreadByTrainer;
  }, [thread, viewerRole]);

  const markAsRead = useCallback(async () => {
    if (!isActive || !memberId || !thread) return;
    await markCoachingThreadRead({
      memberId,
      readerRole: viewerRole,
      existingThread: thread,
    });
  }, [isActive, memberId, thread, viewerRole]);

  // Sohbet paneli açıkken gelen yeni mesajları otomatik okundu işaretle
  useEffect(() => {
    if (!isActive || unreadCount <= 0) return;
    void markAsRead();
  }, [isActive, unreadCount, markAsRead]);

  const sendMessage = useCallback(
    async (
      text: string,
      options?: {
        relatedAppointmentId?: string;
        appointmentSnapshot?: CoachingAppointmentSnapshot;
      }
    ): Promise<boolean> => {
      if (!currentUser || !memberId || !trainerId) return false;
      const clean = text.trim();
      if (!clean) return false;

      setChatError('');
      setSending(true);
      try {
        await sendCoachingMessage({
          memberId,
          memberName,
          trainerId,
          trainerName,
          senderUser: currentUser,
          senderName: viewerName,
          senderRole: viewerRole,
          text: clean,
          messageType: options?.appointmentSnapshot ? 'appointment_sync' : 'text',
          relatedAppointmentId: options?.relatedAppointmentId,
          appointmentSnapshot: options?.appointmentSnapshot,
          existingThread: thread,
        });
        return true;
      } catch (err) {
        setChatError(
          err instanceof Error
            ? err.message
            : 'Mesaj gönderilirken bir hata oluştu.'
        );
        return false;
      } finally {
        setSending(false);
      }
    },
    [
      currentUser,
      memberId,
      memberName,
      trainerId,
      trainerName,
      viewerName,
      viewerRole,
      thread,
    ]
  );

  const shareAppointmentInChat = useCallback(
    async (apt: TrainingAppointmentDoc, customNote?: string): Promise<boolean> => {
      const snapshot = createCoachingAppointmentSnapshot(apt);
      const summaryText =
        customNote?.trim() ||
        `1:1 randevu takvimi paylaşıldı: ${apt.appointmentDate} · ${apt.appointmentTime} (${apt.focusArea}, ${apt.durationMin} dk)`;
      return sendMessage(summaryText, {
        relatedAppointmentId: apt.id,
        appointmentSnapshot: snapshot,
      });
    },
    [sendMessage]
  );

  return {
    thread,
    messages,
    unreadCount,
    loading: threadLoading || messagesLoading,
    sending,
    chatError,
    sendMessage,
    shareAppointmentInChat,
    markAsRead,
  };
}

export function useTrainerCoachingThreads(
  currentUser: User | null,
  isAdmin: boolean
) {
  const uid = currentUser?.uid ?? 'anon';
  const { data: threads, isLoading } =
    useFirestoreCollectionQuery<CoachingThreadDoc>({
      queryKey: ['trainerCoachingThreads', uid, isAdmin ? 'admin' : 'trainer'],
      firestorePath: 'coachingThreads',
      enabled: Boolean(currentUser),
      initialData: [],
      silentError: true,
      buildQuery: () =>
        isAdmin
          ? query(collection(db, 'coachingThreads'), limit(100))
          : query(
              collection(db, 'coachingThreads'),
              where('trainerId', '==', uid),
              limit(100)
            ),
      mapSnapshot: (snap) => {
        const list: CoachingThreadDoc[] = [];
        snap.forEach((docSnap) => {
          list.push({
            id: docSnap.id,
            ...(docSnap.data() as Omit<CoachingThreadDoc, 'id'>),
          });
        });
        list.sort((a, b) => (b.updatedAt?.seconds ?? 0) - (a.updatedAt?.seconds ?? 0));
        return list;
      },
    });

  const totalUnreadForTrainer = useMemo(
    () => threads.reduce((acc, t) => acc + (t.unreadByTrainer || 0), 0),
    [threads]
  );

  const threadByMemberId = useMemo(() => {
    const map = new Map<string, CoachingThreadDoc>();
    for (const t of threads) {
      map.set(t.memberId, t);
    }
    return map;
  }, [threads]);

  return {
    threads,
    totalUnreadForTrainer,
    threadByMemberId,
    loading: isLoading,
  };
}
