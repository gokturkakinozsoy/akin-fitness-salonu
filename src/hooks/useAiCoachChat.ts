import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AiCoachChatReply,
  AiCoachDeloadProposal,
  AiCoachIntent,
  AiCoachMessageDoc,
  DailyQuota,
  SharedRoutineDoc,
} from '../types/fitness';
import {
  AiLimitReachedError,
  askAiCoachChat,
  type AskAiCoachChatInput,
  fetchAiUsageStatus,
  saveDeloadProposalAsRoutine,
} from '../services/aiService';
import { useFirestoreCollectionQuery } from './useFirestoreSubscriptionQuery';

export function useAiCoachChat(user: User | null) {
  const uid = user?.uid ?? 'anon';
  const [sending, setSending] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [savingDeloadKey, setSavingDeloadKey] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [quota, setQuota] = useState<DailyQuota | null>(null);

  const { data: messages, isLoading: loading } =
    useFirestoreCollectionQuery<AiCoachMessageDoc>({
      queryKey: ['aiCoachMessages', uid],
      firestorePath: `users/${uid}/aiCoachMessages`,
      enabled: Boolean(user),
      silentError: true,
      initialData: [],
      buildQuery: () =>
        query(
          collection(db, 'users', uid, 'aiCoachMessages'),
          where('userId', '==', uid),
          limit(30)
        ),
      mapSnapshot: (snap) => {
        const list: AiCoachMessageDoc[] = [];
        snap.forEach((docSnap) => {
          list.push({
            id: docSnap.id,
            ...(docSnap.data() as Omit<AiCoachMessageDoc, 'id'>),
          });
        });
        list.sort((a, b) => {
          const aSec = a.createdAt?.seconds ?? Number.MAX_SAFE_INTEGER;
          const bSec = b.createdAt?.seconds ?? Number.MAX_SAFE_INTEGER;
          if (aSec !== bSec) return aSec - bSec;
          return a.id.localeCompare(b.id);
        });
        return list;
      },
    });

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchAiUsageStatus(user)
      .then((status) => {
        if (active && status) setQuota(status);
      })
      .catch(() => {
        // Kota ön bilgisi opsiyoneldir
      });
    return () => {
      active = false;
    };
  }, [user]);

  const sendMessage = async (
    payload: Omit<AskAiCoachChatInput, 'conversationHistory'>
  ): Promise<AiCoachChatReply | null> => {
    if (!user) {
      setError('AI Koç sohbeti için lütfen giriş yapın.');
      return null;
    }

    const cleanText = payload.message.trim().slice(0, 600);
    if (cleanText.length < 2) {
      setError('Lütfen koçunuza en az 2 karakterlik bir mesaj yazın.');
      return null;
    }

    setError('');
    setSending(true);

    const history = messages.slice(-6).map((m) => ({
      role: m.role,
      text: m.text.slice(0, 500),
    }));

    const nowMs = Date.now();
    const userMsgId = `m_${nowMs}_u`;
    const userMsgPath = `users/${user.uid}/aiCoachMessages/${userMsgId}`;

    try {
      await setDoc(doc(db, 'users', user.uid, 'aiCoachMessages', userMsgId), {
        userId: user.uid,
        role: 'user',
        intent: payload.intent,
        text: cleanText,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, userMsgPath);
    }

    try {
      const result = await askAiCoachChat(user, {
        ...payload,
        message: cleanText,
        conversationHistory: history,
      });

      if (result.usage) {
        setQuota(result.usage);
      }

      const assistantMsgId = `m_${Date.now() + 1}_a`;
      const assistantPayload: Record<string, unknown> = {
        userId: user.uid,
        role: 'assistant',
        intent: payload.intent as AiCoachIntent,
        text: result.reply.reply.slice(0, 2500),
        highlights: (result.reply.highlights || [])
          .map((h) => h.slice(0, 260))
          .slice(0, 6),
        disclaimer: result.reply.disclaimer.slice(0, 360),
        createdAt: serverTimestamp(),
      };

      if (result.reply.mealIdeas && result.reply.mealIdeas.length > 0) {
        assistantPayload.mealIdeas = result.reply.mealIdeas.slice(0, 4);
      }

      if (result.reply.deloadProposal) {
        const dp = result.reply.deloadProposal;
        const cleanProposal: Record<string, unknown> = {
          originalTitle: dp.originalTitle.slice(0, 140),
          adaptedTitle: dp.adaptedTitle.slice(0, 140),
          intensityReductionPct: Math.max(
            5,
            Math.min(60, Math.round(dp.intensityReductionPct))
          ),
          recommendedDurationMin: Math.max(
            15,
            Math.min(120, Math.round(dp.recommendedDurationMin))
          ),
          reason: dp.reason.slice(0, 400),
          adaptedSteps: dp.adaptedSteps.slice(0, 20),
          recoveryTips: dp.recoveryTips.slice(0, 6),
        };
        if (dp.targetRoutineId) {
          cleanProposal.targetRoutineId = dp.targetRoutineId.slice(0, 100);
        }
        assistantPayload.deloadProposal = cleanProposal;
      }

      if (typeof result.readinessScore === 'number') {
        assistantPayload.readinessScore = Math.max(
          0,
          Math.min(100, Math.round(result.readinessScore))
        );
      }

      if (result.reply.readinessAdvice) {
        assistantPayload.readinessAdvice = result.reply.readinessAdvice.slice(0, 500);
      }

      try {
        await setDoc(
          doc(db, 'users', user.uid, 'aiCoachMessages', assistantMsgId),
          assistantPayload
        );
      } catch (saveErr) {
        handleFirestoreError(
          saveErr,
          OperationType.CREATE,
          `users/${user.uid}/aiCoachMessages/${assistantMsgId}`
        );
      }

      return result.reply;
    } catch (err) {
      if (err instanceof AiLimitReachedError) {
        setError(err.message);
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'AI Koç şu anda yanıt veremiyor. Lütfen tekrar deneyin.'
        );
      }
      return null;
    } finally {
      setSending(false);
    }
  };

  const clearHistory = async () => {
    if (!user || messages.length === 0) return;
    setClearing(true);
    setError('');
    try {
      const batch = writeBatch(db);
      for (const msg of messages) {
        batch.delete(doc(db, 'users', user.uid, 'aiCoachMessages', msg.id));
      }
      await batch.commit();
    } catch (err) {
      setError('Sohbet geçmişi temizlenemedi.');
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `users/${user.uid}/aiCoachMessages`
      );
    } finally {
      setClearing(false);
    }
  };

  const applyDeloadProposal = async (
    proposal: AiCoachDeloadProposal,
    sourceRoutine?: SharedRoutineDoc | null,
    key?: string
  ): Promise<boolean> => {
    if (!user) return false;
    setSavingDeloadKey(key || proposal.adaptedTitle);
    setError('');
    try {
      await saveDeloadProposalAsRoutine(user, proposal, sourceRoutine);
      return true;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Hafifletilmiş plan kaydedilemedi.'
      );
      return false;
    } finally {
      setSavingDeloadKey(null);
    }
  };

  return {
    messages,
    loading,
    sending,
    clearing,
    savingDeloadKey,
    error,
    quota,
    sendMessage,
    clearHistory,
    applyDeloadProposal,
  };
}
