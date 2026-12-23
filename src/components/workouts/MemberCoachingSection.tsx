import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { CheckCircle2, MessageSquare, Plus, UserCheck, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type {
  SupportedTimezone,
  TrainerAssignmentDoc,
  TrainerFeedbackDoc,
  TrainerProgramDoc,
  TrainerProgressNoteDoc,
  TrainingAppointmentDoc,
} from '../../types/fitness';
import type { MemberRequestAppointmentInput } from '../../hooks/useMemberCoaching';
import CoachingAppointmentRequestForm from './coaching/CoachingAppointmentRequestForm';
import CoachingProgramsAndNotes from './coaching/CoachingProgramsAndNotes';
import CoachingFeedbackAndAppointments from './coaching/CoachingFeedbackAndAppointments';
import CoachingChatPanel from '../coaching/CoachingChatPanel';

interface MemberCoachingSectionProps {
  currentUser?: User | null;
  assignment: TrainerAssignmentDoc | null;
  programs: TrainerProgramDoc[];
  feedbacks: TrainerFeedbackDoc[];
  progressNotes?: TrainerProgressNoteDoc[];
  appointments: TrainingAppointmentDoc[];
  unreadFeedbackCount: number;
  loading: boolean;
  busyKey: string | null;
  error: string;
  onLogTrainerProgram: (program: TrainerProgramDoc) => void;
  onMarkFeedbackRead: (feedbackId: string) => Promise<void>;
  onRequestAppointment: (
    input: MemberRequestAppointmentInput
  ) => Promise<boolean>;
  onCancelAppointment: (
    appointmentId: string,
    cancelReason?: string
  ) => Promise<void>;
  onRescheduleAppointment?: (
    appointmentId: string,
    next: {
      appointmentDate: string;
      appointmentTime: string;
      timezone: SupportedTimezone;
    }
  ) => Promise<boolean>;
}

export default function MemberCoachingSection({
  currentUser = null,
  assignment,
  programs,
  feedbacks,
  progressNotes = [],
  appointments,
  unreadFeedbackCount,
  loading,
  busyKey,
  error,
  onLogTrainerProgram,
  onMarkFeedbackRead,
  onRequestAppointment,
  onCancelAppointment,
  onRescheduleAppointment,
}: MemberCoachingSectionProps) {
  const { t, i18n } = useTranslation();
  const locale: 'tr-TR' | 'en-US' = i18n.language.startsWith('en')
    ? 'en-US'
    : 'tr-TR';
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [showLiveChat, setShowLiveChat] = useState(true);
  const [requestSuccess, setRequestSuccess] = useState('');

  if (loading) {
    return null;
  }

  const hasAnyCoachingData =
    Boolean(assignment) ||
    programs.length > 0 ||
    feedbacks.length > 0 ||
    progressNotes.length > 0 ||
    appointments.length > 0;

  if (!hasAnyCoachingData) {
    return (
      <div className="mb-10 bg-[#1a1d20] border border-white/[0.08] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#121416] border border-white/[0.08] flex items-center justify-center text-[#94a3b8] shrink-0">
            <UserCheck className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#e2e8f0]">
              {t('workouts.coaching.eyebrow')}
            </h2>
            <p className="text-xs text-[#94a3b8] mt-0.5">
              {t('workouts.coaching.emptyDesc')}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-10 space-y-5">
      {/* Üst Başlık ve Antrenör Özeti */}
      <div className="bg-[#1a1d20] border border-[#00ff66]/25 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#00ff66]/15 border border-[#00ff66]/30 flex items-center justify-center text-[#00ff66] shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#00ff66]">
              {t('workouts.coaching.eyebrow')}
            </p>
            <h2 className="text-lg font-bold text-[#e2e8f0]">
              {assignment?.trainerName ||
                t('workouts.coaching.assignedTrainerFallback')}
              {assignment?.specialty ? ` · ${assignment.specialty}` : ''}
            </h2>
            <p className="text-xs text-[#94a3b8] mt-0.5 tabular-nums">
              {t('workouts.coaching.metaSummary', {
                programs: programs.length,
                feedbacks: feedbacks.length,
                unreadPart:
                  unreadFeedbackCount > 0
                    ? t('workouts.coaching.unreadPart', {
                        count: unreadFeedbackCount,
                      })
                    : '',
                appointments: appointments.length,
              })}
            </p>
          </div>
        </div>

        {assignment?.status === 'aktif' && (
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {currentUser && (
              <button
                type="button"
                onClick={() => setShowLiveChat((prev) => !prev)}
                className="px-3.5 py-2 rounded-lg bg-[#121416] border border-cyan-400/35 text-cyan-300 text-xs font-semibold hover:border-cyan-300 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{showLiveChat ? 'Sohbeti Gizle' : 'Antrenörle Sohbet'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowRequestForm((prev) => !prev);
                setRequestSuccess('');
              }}
              className="px-4 py-2 rounded-lg bg-[#00ff66] text-[#121416] text-xs font-semibold hover:bg-[#10b981] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              {showRequestForm ? (
                <>
                  <X className="w-3.5 h-3.5" />
                  <span>{t('workouts.coaching.hideRequest')}</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('workouts.coaching.requestAptBtn')}</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div
          className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300"
          role="alert"
        >
          {error}
        </div>
      )}

      {requestSuccess && (
        <div
          className="p-3.5 rounded-lg bg-[#00ff66]/10 border border-[#00ff66]/30 text-xs text-[#00ff66] flex items-center gap-2"
          role="status"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{requestSuccess}</span>
        </div>
      )}

      {showRequestForm && assignment?.status === 'aktif' && (
        <CoachingAppointmentRequestForm
          trainerName={assignment.trainerName}
          busyKey={busyKey}
          onRequestAppointment={async (input) => {
            setRequestSuccess('');
            return onRequestAppointment(input);
          }}
          onCancel={() => setShowRequestForm(false)}
          onSuccess={() => {
            setShowRequestForm(false);
            setRequestSuccess(t('workouts.coaching.requestSuccess'));
          }}
        />
      )}

      <CoachingProgramsAndNotes
        programs={programs}
        progressNotes={progressNotes}
        locale={locale}
        onLogTrainerProgram={onLogTrainerProgram}
      />

      <CoachingFeedbackAndAppointments
        feedbacks={feedbacks}
        appointments={appointments}
        unreadFeedbackCount={unreadFeedbackCount}
        busyKey={busyKey}
        locale={locale}
        onMarkFeedbackRead={onMarkFeedbackRead}
        onCancelAppointment={onCancelAppointment}
        onRescheduleAppointment={onRescheduleAppointment}
      />

      {showLiveChat && currentUser && assignment?.status === 'aktif' && (
        <CoachingChatPanel
          currentUser={currentUser}
          memberId={assignment.memberId}
          memberName={
            assignment.memberName ||
            currentUser.displayName ||
            currentUser.email?.split('@')[0] ||
            'Üye'
          }
          trainerId={assignment.trainerId}
          trainerName={assignment.trainerName}
          viewerRole="kullanici"
          viewerName={
            assignment.memberName ||
            currentUser.displayName ||
            currentUser.email?.split('@')[0] ||
            'Üye'
          }
          appointments={appointments}
          compact
        />
      )}
    </div>
  );
}
