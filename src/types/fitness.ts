export type GoalId = 'baslangic' | 'kilo-verme' | 'kas-gelistirme' | 'form-koruma';
export type LevelType = 'Başlangıç' | 'Orta' | 'İleri';
export type ContentStatus = 'taslak' | 'onay bekliyor' | 'yayında' | 'reddedildi';
export type RoutineStatus = ContentStatus;
export type RoutineCategory = 'Isınma' | 'Kardiyo' | 'Kuvvet' | 'Esneklik';
export type UserRole = 'kullanici' | 'antrenor' | 'yonetici';

export interface UserRoleDoc {
  userId: string;
  rol: UserRole;
  updatedBy?: string;
  updatedAt?: { seconds?: number };
}

export interface SharedRoutineDoc {
  id: string;
  userId: string;
  authorName: string;
  title: string;
  durationMin: number;
  targetDays: number;
  category: RoutineCategory;
  goal?: GoalId;
  equipments: string[];
  steps: string[];
  status: RoutineStatus;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: { seconds?: number };
  ratingSum?: number;
  ratingCount?: number;
  weekNumber?: number;
  createdAt?: { seconds?: number };
}

export type AppView =
  | 'main'
  | 'explore'
  | 'membership'
  | 'classes'
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'favorites'
  | 'profile'
  | 'share-workout'
  | 'my-workouts'
  | 'nutrition'
  | 'trainer-panel'
  | 'admin-panel'
  | 'pre-register'
  | 'kvkk'
  | 'blog'
  | 'faq'
  | 'gallery'
  | 'virtual-tour'
  | 'local-seo'
  | 'feedback';

export type MuscleRegionId =
  | 'chest'
  | 'lats'
  | 'upper-back'
  | 'lower-back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'core'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'cardio';

export type EquipmentMotionType =
  | 'cable-fly'
  | 'curved-run'
  | 'chest-press'
  | 'water-rower'
  | 'lat-pulldown'
  | 'leg-press';

export interface EquipmentLevelGuide {
  setsReps: string;
  tempo: string;
  weightGuidance: string;
  rest: string;
  tip: string;
}

export interface EquipmentMistake {
  mistake: string;
  whyRisky: string;
  fix: string;
}

export interface EquipmentItem {
  id: string;
  name: string;
  zone: string;
  targetMuscle: string;
  level: LevelType;
  goal: GoalId[];
  duration: string;
  sets: string;
  howToUse: string;
  safetyTip: string;
  image: string;
  videoDurationLabel: string;
  videoMotionType: EquipmentMotionType;
  setupSteps: string[];
  muscleActivation: {
    primary: MuscleRegionId[];
    secondary: MuscleRegionId[];
    primaryLabels: string[];
    secondaryLabels: string[];
    summary: string;
  };
  techniqueComparison: {
    correctTitle: string;
    correctPoints: string[];
    incorrectTitle: string;
    incorrectPoints: string[];
  };
  commonMistakes: EquipmentMistake[];
  levelGuides: Record<LevelType, EquipmentLevelGuide>;
}

export interface ExploreRoutineDoc extends SharedRoutineDoc {
  likesCount?: number;
}

export interface UserProfileData {
  userId: string;
  displayName: string;
  rol?: UserRole;
  goal: GoalId;
  level: LevelType;
  heightCm: number;
  weightKg: number;
  weeklyDays: number;
  kvkkConsent?: boolean;
  kvkkConsentAt?: { seconds?: number };
}

export type SupportedTimezone =
  | 'Europe/Istanbul'
  | 'Europe/Berlin'
  | 'Europe/London'
  | 'UTC';

export interface AppointmentSlotDoc {
  id: string;
  slotId: string;
  slotType: 'tour' | 'pt';
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  trainerId?: string;
  capacity: number;
  bookedCount: number;
  isBlocked?: boolean;
  updatedAt?: { seconds?: number };
}

export interface AppointmentDoc {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  email: string;
  goal: GoalId;
  level: LevelType;
  preferredTime: string;
  appointmentDate?: string;
  appointmentSlot?: string;
  timezone?: string;
  slotId?: string;
  rescheduledFrom?: string;
  cancelReason?: string;
  status: ContentStatus | 'iptal edildi';
}

export interface AdminAppointmentDoc {
  id: string;
  docPath: string;
  sourceType: 'member' | 'guest';
  userId?: string;
  fullName: string;
  phone: string;
  email?: string;
  goal: string;
  level: string;
  preferredTime: string;
  appointmentDate?: string;
  appointmentSlot?: string;
  timezone?: string;
  slotId?: string;
  rescheduledFrom?: string;
  cancelReason?: string;
  status: string;
  reviewedBy?: string;
  reviewedAt?: { seconds?: number };
  createdAt?: { seconds?: number };
}

export interface WorkoutPlanDoc {
  id: string;
  userId: string;
  authorName: string;
  title: string;
  goal: GoalId;
  level: LevelType;
  equipmentSummary: string;
  notes: string;
  status: ContentStatus;
  createdAt?: unknown;
}

export interface GeneratedExercise {
  name: string;
  targetMuscle: string;
  sets: string;
  howTo: string;
  safetyTip: string;
}

export interface GeneratedWorkoutPlan {
  title: string;
  category: RoutineCategory;
  durationMin: number;
  targetDays: number;
  level: string;
  description: string;
  warmupTip: string;
  cooldownTip: string;
  equipments: string[];
  exercises: GeneratedExercise[];
  steps: string[];
  disclaimer?: string;
}

export interface DailyQuota {
  dailyLimit: number;
  usedToday: number;
  remaining: number;
  isLimitReached?: boolean;
  burstLimit?: number;
  burstUsed?: number;
  burstRemaining?: number;
  burstResetInSec?: number;
}

export type MuscleGroup =
  | 'Göğüs'
  | 'Sırt'
  | 'Bacak'
  | 'Omuz'
  | 'Kol'
  | 'Karın / Core'
  | 'Kardiyo / Tüm Vücut';

export interface WorkoutLogDoc {
  id: string;
  userId: string;
  routineId?: string;
  routineTitle: string;
  category: RoutineCategory;
  muscleGroup?: MuscleGroup;
  completedSets: number;
  weightKg: number;
  durationMin: number;
  performedDate: string;
  notes?: string;
  createdAt?: { seconds?: number };
}

export interface WeightLogDoc {
  id: string;
  userId: string;
  weightKg: number;
  bodyFatPct?: number;
  waistCm?: number;
  chestCm?: number;
  armCm?: number;
  recordedDate: string;
  notes?: string;
  createdAt?: { seconds?: number };
}

export interface VolumeProgressionPoint {
  dateLabel: string;
  isoDate: string;
  sessionVolumeKg: number;
  cumulativeVolumeKg: number;
  completedSets: number;
  routineTitle: string;
}

export interface PersonalRecordItem {
  id: string;
  title: string;
  muscleGroup: string;
  maxWeightKg: number;
  maxVolumeKg: number;
  bestDate: string;
  sessionsCount: number;
}

export type BmiCategory = 'Zayıf' | 'Normal' | 'Fazla Kilolu' | 'Obez';

export interface BodyCompositionStats {
  bmi: number | null;
  bmiCategory: BmiCategory | null;
  healthyRangeLabel: string | null;
  latestWeightKg: number | null;
  latestBodyFatPct: number | null;
  bodyFatDeltaPct: number | null;
  latestWaistCm: number | null;
  waistDeltaCm: number | null;
  latestChestCm: number | null;
  latestArmCm: number | null;
}

export interface WorkoutBadge {
  id: string;
  title: string;
  description: string;
  tier: 'bronz' | 'gumus' | 'altin';
  earned: boolean;
  progressCurrent: number;
  progressTarget: number;
}

export interface AiHistoryContext {
  totalSessions: number;
  currentStreakDays: number;
  recentWorkouts: Array<{
    title: string;
    category: RoutineCategory;
    muscleGroup?: string;
    completedSets: number;
    weightKg: number;
    durationMin: number;
    performedDate: string;
  }>;
  topRecords: Array<{
    title: string;
    maxWeightKg: number;
    maxVolumeKg: number;
  }>;
  latestWeightKg?: number;
}

export interface AiFormCoachInput {
  equipmentOrExercise: string;
  question: string;
  level: LevelType;
  injuryNote?: string;
}

export interface AiFormCoachResponse {
  summary: string;
  stepByStepCues: string[];
  commonMistakesToAvoid: string[];
  breathingAndTempo: string;
  safetyWarning: string;
  disclaimer: string;
}

export interface AdminAiUsageDoc {
  id: string;
  docPath: string;
  userId: string;
  date: string;
  count: number;
  windowCount: number;
  updatedAt?: { seconds?: number };
}

export type MembershipPackageId = 'monthly' | 'quarterly' | 'semiannual' | 'yearly';
export type MembershipStatus = 'aktif' | 'dondurulmuş' | 'süresi dolmuş';
export type BillingStatus =
  | 'aktif'
  | 'yenileme_yaklasiyor'
  | 'odeme_basarisiz'
  | 'iptal_edildi';
export type PricingTier = 'standart' | 'ogrenci' | 'kurumsal';
export type InstallmentCount = 1 | 2 | 3 | 6 | 9 | 12;
export type PaymentMethod = 'Kredi / Banka Kartı' | 'Havale / EFT' | 'Salon Veznesi';
export type OnlinePaymentProvider = 'stripe' | 'iyzico';
export type PaymentProviderMode = OnlinePaymentProvider | 'manual';
export type CheckInEntryMethod = 'QR Okuma' | 'Yönetici Girişi';
export type PaymentTransactionType = 'Yeni Üyelik' | 'Üyelik Yenileme' | 'Aidat Tahsilatı';
export type PaymentStatus = 'ödendi' | 'beklemede' | 'gecikmiş' | 'başarısız';
export type PromoCouponKind =
  | 'yuzde'
  | 'sabit_tutar'
  | 'ilk_ay'
  | 'hediye_ceki'
  | 'ogrenci'
  | 'kurumsal';
export type ReferralStatus = 'kayıt_oldu' | 'ödül_verildi';

export interface BillingTaxInfo {
  billingTaxId?: string;
  billingTitle?: string;
  billingTaxOffice?: string;
}

export interface PromoCouponDoc {
  id: string;
  code: string;
  title: string;
  description: string;
  kind: PromoCouponKind;
  discountPct?: number;
  discountTry?: number;
  minAmountTry?: number;
  applicablePackages?: MembershipPackageId[];
  maxUses?: number;
  usedCount: number;
  validFrom?: string;
  validUntil?: string;
  isActive: boolean;
  createdBy: string;
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export interface ReferralCodeDoc {
  id: string;
  code: string;
  ownerId: string;
  ownerName: string;
  rewardDays: number;
  friendDiscountPct: number;
  totalInvites: number;
  completedRewards: number;
  isActive: boolean;
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export interface ReferralRecordDoc {
  id: string;
  inviteeUid: string;
  inviteeName: string;
  referrerUid: string;
  referrerName: string;
  referralCode: string;
  status: ReferralStatus;
  referrerRewardDays: number;
  friendDiscountPct: number;
  rewardAppliedAt?: { seconds?: number };
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export interface MembershipPackageDoc {
  packageId: MembershipPackageId;
  name: string;
  durationMonths: 1 | 3 | 6 | 12;
  priceTry: number;
  description: string;
  features: string[];
  isActive: boolean;
  updatedBy?: string;
  updatedAt?: { seconds?: number };
}

export interface UserMembershipDoc {
  id: string;
  docPath?: string;
  userId: string;
  memberName: string;
  packageId: MembershipPackageId;
  packageName: string;
  durationMonths: 1 | 3 | 6 | 12;
  priceTry: number;
  startDate: string;
  endDate: string;
  status: MembershipStatus;
  frozenAt?: string;
  freezeReason?: string;
  reviewedBy?: string;
  autoRenew?: boolean;
  subscriptionProvider?: OnlinePaymentProvider;
  providerSubscriptionId?: string;
  billingStatus?: BillingStatus;
  installmentCount?: InstallmentCount;
  pricingTier?: PricingTier;
  couponCode?: string;
  referralCodeUsed?: string;
  failedPaymentCount?: number;
  lastPaymentFailureReason?: string;
  lastPaymentFailureAt?: string;
  nextBillingDate?: string;
  renewalGraceUntil?: string;
  referralBonusDaysEarned?: number;
  createdAt?: unknown;
  updatedAt?: { seconds?: number };
}

export interface MembershipPaymentDoc {
  id: string;
  docPath?: string;
  userId: string;
  memberName: string;
  packageId: MembershipPackageId;
  packageName: string;
  durationMonths: 1 | 3 | 6 | 12;
  amountTry: number;
  originalAmountTry?: number;
  discountAmountTry?: number;
  couponCode?: string;
  pricingTier?: PricingTier;
  referralCodeUsed?: string;
  installmentCount?: InstallmentCount;
  monthlyInstallmentTry?: number;
  autoRenew?: boolean;
  providerSubscriptionId?: string;
  paymentMethod: PaymentMethod;
  transactionType: PaymentTransactionType;
  periodStart: string;
  periodEnd: string;
  status: PaymentStatus;
  dueDate?: string;
  paidDate?: string;
  notes?: string;
  paymentProvider?: PaymentProviderMode;
  providerTransactionId?: string;
  receiptNumber?: string;
  cardLast4?: string;
  cardBrand?: string;
  failureReason?: string;
  retryCount?: number;
  eArchiveInvoiceNo?: string;
  eArchiveEttn?: string;
  billingTaxId?: string;
  billingTitle?: string;
  billingTaxOffice?: string;
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export interface GymCheckInDoc {
  id: string;
  docPath?: string;
  userId: string;
  memberName: string;
  qrCode: string;
  checkInDate: string;
  checkInTime: string;
  checkOutTime?: string;
  relatedClassTitle?: string;
  entryMethod: CheckInEntryMethod;
  membershipStatus: MembershipStatus | 'yok';
  createdAt?: { seconds?: number };
}

export type OccupancySourceMode = 'qr_live' | 'manual';

export interface GymOccupancyDoc {
  currentCount: number;
  maxCapacity: number;
  todayDate?: string;
  todayQrCheckIns?: number;
  activeQrSessions?: number;
  hourlyCounts?: Record<string, number>;
  lastQrEventAt?: string;
  sourceMode?: OccupancySourceMode;
  peakHoursNote?: string;
  updatedBy?: string;
  updatedAt?: { seconds?: number };
}

export type GroupClassCategory =
  | 'Pilates'
  | 'Spinning'
  | 'HIIT'
  | 'Yoga'
  | 'Kuvvet'
  | 'Fonksiyonel';

export type GymDayOfWeek =
  | 'Pazartesi'
  | 'Salı'
  | 'Çarşamba'
  | 'Perşembe'
  | 'Cuma'
  | 'Cumartesi'
  | 'Pazar';

export interface GroupClassDoc {
  id: string;
  classId: string;
  title: string;
  category: GroupClassCategory;
  instructorName: string;
  dayOfWeek: GymDayOfWeek;
  classDate: string;
  startTime: string;
  durationMin: number;
  studioRoom: string;
  level: LevelType;
  capacity: number;
  enrolledCount: number;
  waitlistCount?: number;
  isActive: boolean;
  description?: string;
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export interface ClassBookingDoc {
  id: string;
  classId: string;
  classTitle: string;
  userId: string;
  memberName: string;
  status: 'kayıtlı' | 'katıldı';
  bookedAt?: { seconds?: number };
  checkedInAt?: { seconds?: number };
}

export type ClassWaitlistStatus =
  | 'bekliyor'
  | 'kontenjan_açıldı'
  | 'terfi_edildi';

export interface ClassWaitlistDoc {
  id: string;
  classId: string;
  classTitle: string;
  userId: string;
  memberName: string;
  status: ClassWaitlistStatus;
  joinedAt?: { seconds?: number };
  notifiedAt?: { seconds?: number };
  promotedAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export type TrainerProgramStatus = 'taslak' | 'aktif' | 'tamamlandı';
export type FeedbackTopic =
  | 'Performans Değerlendirmesi'
  | 'Form & Teknik'
  | 'Beslenme & Toparlanma'
  | 'Hedef Güncelleme';
export type FeedbackRating = 'Harika' | 'İyi' | 'Geliştirilmeli';
export type TrainingAppointmentStatus =
  | 'beklemede'
  | 'onaylandı'
  | 'tamamlandı'
  | 'iptal edildi';

export interface TrainerAssignmentDoc {
  id: string;
  memberId: string;
  memberName: string;
  trainerId: string;
  trainerName: string;
  specialty?: string;
  status: 'aktif' | 'pasif';
  assignedBy: string;
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export interface TrainerProgramDoc {
  id: string;
  memberId: string;
  memberName: string;
  trainerId: string;
  trainerName: string;
  title: string;
  goal: GoalId;
  level: LevelType;
  category: RoutineCategory;
  durationMin: number;
  weeklyDays: number;
  equipments: string[];
  exercises: string[];
  trainerNotes?: string;
  status: TrainerProgramStatus;
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export interface TrainerFeedbackDoc {
  id: string;
  memberId: string;
  memberName: string;
  trainerId: string;
  trainerName: string;
  topic: FeedbackTopic;
  rating: FeedbackRating;
  message: string;
  relatedDate: string;
  memberRead: boolean;
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export interface TrainerProgressNoteDoc {
  id: string;
  memberId: string;
  memberName: string;
  trainerId: string;
  trainerName: string;
  noteDate: string;
  milestoneTitle: string;
  observation: string;
  nextTarget?: string;
  weightKgSnapshot?: number;
  visibility: 'shared' | 'trainer_only';
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export interface TrainingAppointmentDoc {
  id: string;
  memberId: string;
  memberName: string;
  trainerId: string;
  trainerName: string;
  appointmentDate: string;
  appointmentTime: string;
  timezone?: string;
  durationMin: number;
  focusArea: string;
  notes?: string;
  rescheduledFrom?: string;
  cancelReason?: string;
  status: TrainingAppointmentStatus;
  requestedBy: 'antrenor' | 'uye';
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export type CoachingMessageType = 'text' | 'appointment_sync';

export interface CoachingAppointmentSnapshot {
  appointmentDate: string;
  appointmentTime: string;
  durationMin: number;
  focusArea: string;
  status: TrainingAppointmentStatus;
}

export interface CoachingThreadDoc {
  id: string;
  memberId: string;
  memberName: string;
  trainerId: string;
  trainerName: string;
  lastMessageText: string;
  lastSenderId: string;
  lastSenderRole: UserRole;
  unreadByMember: number;
  unreadByTrainer: number;
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export interface CoachingMessageDoc {
  id: string;
  threadId: string;
  memberId: string;
  trainerId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  messageType: CoachingMessageType;
  relatedAppointmentId?: string;
  appointmentSnapshot?: CoachingAppointmentSnapshot;
  createdAt?: { seconds?: number };
}

export type NotificationType =
  | 'workout_reminder'
  | 'membership_expiry'
  | 'renewal_reminder'
  | 'payment_failed'
  | 'referral_reward'
  | 'new_program'
  | 'program_approved'
  | 'appointment_status'
  | 'inactivity_reminder'
  | 'dues_reminder'
  | 'class_booking'
  | 'class_waitlist'
  | 'trainer_message';

export type NotificationActionView =
  | 'my-workouts'
  | 'membership'
  | 'classes'
  | 'trainer-panel'
  | 'explore'
  | 'profile';

export interface AppNotificationDoc {
  id: string;
  userId: string;
  senderId: string;
  senderName: string;
  type: NotificationType;
  title: string;
  message: string;
  actionView?: NotificationActionView;
  relatedId?: string;
  isRead: boolean;
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export type MealType = 'Kahvaltı' | 'Öğle' | 'Akşam' | 'Ara Öğün';
export type DietaryPreference =
  | 'Dengeli'
  | 'Yüksek Protein'
  | 'Vejetaryen'
  | 'Ekonomik & Pratik';

export type DietaryFilterTag =
  | 'vegan'
  | 'vejetaryen'
  | 'glutensiz'
  | 'laktozsuz'
  | 'kuruyemissiz'
  | 'ketojenik'
  | 'yuksek-protein'
  | 'helal';

export interface WaterReminderSettings {
  enabled: boolean;
  intervalMin: number;
  startHour: number;
  endHour: number;
}

export interface NutritionTargetDoc {
  id: string;
  userId: string;
  goal: GoalId;
  dailyCalorieTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  waterTargetMl: number;
  dietaryTags?: DietaryFilterTag[];
  allergyNotes?: string;
  waterReminderEnabled?: boolean;
  waterReminderIntervalMin?: number;
  waterReminderStartHour?: number;
  waterReminderEndHour?: number;
  updatedAt?: { seconds?: number };
}

export interface MealLogDoc {
  id: string;
  userId: string;
  mealType: MealType;
  foodName: string;
  portionLabel?: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  loggedDate: string;
  notes?: string;
  createdAt?: { seconds?: number };
}

export interface WaterLogDoc {
  id: string;
  userId: string;
  date: string;
  amountMl: number;
  updatedAt?: { seconds?: number };
}

export interface AiNutritionMealSuggestion {
  mealType: MealType;
  title: string;
  portionLabel: string;
  description: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface AiNutritionAdvice {
  strategySummary: string;
  hydrationTip: string;
  prePostWorkoutTip: string;
  sampleMeals: AiNutritionMealSuggestion[];
  disclaimer: string;
}

export type AdminBackupScope =
  | 'full-snapshot'
  | 'memberships-payments'
  | 'workouts-analytics';

export interface AdminBackupDoc {
  id: string;
  backupId: string;
  createdBy: string;
  createdByName: string;
  scope: AdminBackupScope;
  totalRecords: number;
  checksum: string;
  notes?: string;
  createdAt?: { seconds?: number };
}

export interface RoutineReviewDoc {
  id: string;
  routineId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export interface UserFollowDoc {
  id: string;
  userId: string;
  targetUserId: string;
  targetAuthorName: string;
  createdAt?: { seconds?: number };
}

export interface CommunityStatsDoc {
  id: string;
  userId: string;
  displayName: string;
  followersCount: number;
  weeklyScore: number;
  weeklySessions: number;
  publishedRoutinesCount: number;
  totalLikes: number;
  isPublic: boolean;
  updatedAt?: { seconds?: number };
}

export type RoutineReportReason =
  | 'Uygunsuz İçerik'
  | 'Hatalı / Güvensiz Teknik'
  | 'Spam / Reklam'
  | 'Diğer';

export type RoutineReportStatus = 'inceleniyor' | 'çözüldü' | 'reddedildi';

export type RoutineReportResolution =
  | 'yayında_kaldı'
  | 'yayından_kaldırıldı'
  | 'yoksayıldı';

export interface RoutineReportDoc {
  id: string;
  routineId: string;
  routineTitle: string;
  routineAuthorId: string;
  routineAuthorName: string;
  reporterId: string;
  reporterName: string;
  reason: RoutineReportReason;
  details?: string;
  status: RoutineReportStatus;
  resolution?: RoutineReportResolution;
  reviewedBy?: string;
  reviewNote?: string;
  createdAt?: { seconds?: number };
  reviewedAt?: { seconds?: number };
}

export type AdminAuditActionType =
  | 'routine_approve'
  | 'routine_reject'
  | 'bulk_routine_approve'
  | 'bulk_routine_reject'
  | 'report_resolve'
  | 'report_unpublish'
  | 'bulk_report_resolve'
  | 'appointment_approve'
  | 'appointment_reject'
  | 'appointment_reschedule'
  | 'bulk_appointment_decision'
  | 'role_update'
  | 'trainer_assign'
  | 'membership_update'
  | 'package_update'
  | 'coupon_create'
  | 'coupon_update'
  | 'dunning_trigger'
  | 'backup_create'
  | 'csv_import';

export type AdminAuditTargetType =
  | 'routine'
  | 'report'
  | 'appointment'
  | 'user'
  | 'membership'
  | 'package'
  | 'coupon'
  | 'referral'
  | 'groupClass'
  | 'backup';

export interface AdminAuditLogDoc {
  id: string;
  actorId: string;
  actorName: string;
  actionType: AdminAuditActionType;
  targetType: AdminAuditTargetType;
  targetId: string;
  targetTitle: string;
  summary: string;
  itemCount?: number;
  createdAt?: { seconds?: number };
}

export type ChallengeMetricType =
  | 'gym_days'
  | 'volume_kg'
  | 'workout_sessions'
  | 'active_minutes';

export type ChallengeBadgeTier = 'bronz' | 'gumus' | 'altin';

export interface MonthlyChallengeDoc {
  id: string;
  challengeId: string;
  monthKey: string;
  title: string;
  description: string;
  metricType: ChallengeMetricType;
  targetValue: number;
  unitLabel: string;
  badgeId: string;
  badgeTitle: string;
  badgeTier: ChallengeBadgeTier;
  participantsCount: number;
  completedCount: number;
  isActive: boolean;
  createdBy: string;
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export interface ChallengeParticipantDoc {
  id: string;
  challengeId: string;
  userId: string;
  displayName: string;
  monthKey: string;
  currentValue: number;
  targetValue: number;
  progressPct: number;
  isCompleted: boolean;
  badgeTitle: string;
  badgeTier: ChallengeBadgeTier;
  cheersCount: number;
  joinedAt?: { seconds?: number };
  completedAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export interface ChallengeCheerDoc {
  id: string;
  challengeId: string;
  targetUserId: string;
  senderId: string;
  senderName: string;
  createdAt?: { seconds?: number };
}

export type PushSubscriptionChannelMode = 'webpush' | 'fcm' | 'apns' | 'browser';

export interface PushNotificationPreferences {
  enabled: boolean;
  approvedAppointments: boolean;
  upcomingClasses: boolean;
  minutesBefore: number;
}

export interface PushSubscriptionDoc {
  id: string;
  userId: string;
  deviceId: string;
  channelMode: PushSubscriptionChannelMode;
  fcmToken?: string;
  endpoint?: string;
  p256dh?: string;
  auth?: string;
  apnsToken?: string;
  platform?: string;
  enabled: boolean;
  approvedAppointments: boolean;
  upcomingClasses: boolean;
  minutesBefore: number;
  userAgent?: string;
  updatedAt?: { seconds?: number };
}

export type AiCoachIntent =
  | 'chat'
  | 'weekly_summary'
  | 'what_to_eat'
  | 'deload_plan';

export interface DailyWellnessReadiness {
  sleepHours: number;
  sleepQuality: 1 | 2 | 3 | 4 | 5;
  energyLevel: 1 | 2 | 3 | 4 | 5;
  sorenessLevel: 1 | 2 | 3 | 4 | 5;
  stressLevel: 1 | 2 | 3 | 4 | 5;
}

export interface AiCoachMealIdea {
  mealType: MealType;
  title: string;
  portionLabel: string;
  reason: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface AiCoachDeloadProposal {
  targetRoutineId?: string;
  originalTitle: string;
  adaptedTitle: string;
  intensityReductionPct: number;
  recommendedDurationMin: number;
  reason: string;
  adaptedSteps: string[];
  recoveryTips: string[];
}

export interface AiCoachChatReply {
  reply: string;
  highlights: string[];
  mealIdeas?: AiCoachMealIdea[];
  deloadProposal?: AiCoachDeloadProposal;
  readinessAdvice?: string;
  disclaimer: string;
}

export interface AiCoachMessageDoc {
  id: string;
  userId: string;
  role: 'user' | 'assistant';
  intent: AiCoachIntent;
  text: string;
  highlights?: string[];
  mealIdeas?: AiCoachMealIdea[];
  deloadProposal?: AiCoachDeloadProposal;
  readinessScore?: number;
  readinessAdvice?: string;
  disclaimer?: string;
  createdAt?: { seconds?: number };
}

export interface AiMealPhotoEstimate {
  foodName: string;
  mealType: MealType;
  portionLabel: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG?: number;
  confidence: 'yüksek' | 'orta' | 'düşük';
  detectedIngredients: string[];
  allergyWarnings: string[];
  coachNote: string;
  disclaimer: string;
}

export interface HealthyRecipeItem {
  id: string;
  title: string;
  mealType: MealType;
  goalTags: GoalId[];
  dietaryTags: DietaryFilterTag[];
  allergens: string[];
  prepTimeMin: number;
  servings: number;
  portionLabel: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  ingredients: string[];
  steps: string[];
  tip: string;
}

export type BodyMeasurementSource =
  | 'inbody_photo'
  | 'inbody_csv'
  | 'tanita_csv'
  | 'smart_scale'
  | 'manual';

export interface BodyMeasurementDoc {
  id: string;
  userId: string;
  measuredDate: string; // YYYY-MM-DD
  source: BodyMeasurementSource;
  deviceModel?: string;
  weightKg: number;
  bodyFatPct?: number;
  skeletalMuscleKg?: number;
  bodyWaterPct?: number;
  visceralFatLevel?: number;
  bmrKcal?: number;
  bmi?: number;
  inbodyScore?: number;
  waistCm?: number;
  hipCm?: number;
  notes?: string;
  createdAt?: { seconds?: number };
}

export interface AiInbodyScanResult {
  measuredDate?: string;
  deviceModel?: string;
  weightKg: number;
  bodyFatPct?: number;
  skeletalMuscleKg?: number;
  bodyWaterPct?: number;
  visceralFatLevel?: number;
  bmrKcal?: number;
  bmi?: number;
  inbodyScore?: number;
  confidence: 'yüksek' | 'orta' | 'düşük';
  summaryNote: string;
  disclaimer: string;
}

export type ProgressPhotoPose = 'Ön' | 'Yan' | 'Arka';

export interface ProgressPhotoDoc {
  id: string;
  userId: string;
  takenDate: string; // YYYY-MM-DD
  pose: ProgressPhotoPose;
  localPhotoKey: string;
  weightKg?: number;
  bodyFatPct?: number;
  note?: string;
  createdAt?: { seconds?: number };
}

export type HealthActivitySource =
  | 'apple_health'
  | 'google_fit'
  | 'health_connect'
  | 'manual';

export interface HealthActivityLogDoc {
  id: string; // YYYY-MM-DD
  userId: string;
  date: string; // YYYY-MM-DD
  source: HealthActivitySource;
  steps: number;
  sleepHours?: number;
  sleepQuality?: 1 | 2 | 3 | 4 | 5;
  activeCalories?: number;
  restingHeartRate?: number;
  distanceKm?: number;
  updatedAt?: { seconds?: number };
}

export type StaffRoleType = 'antrenor' | 'resepsiyon' | 'temizlik' | 'yonetici';
export type StaffShiftType = 'sabah' | 'ogle' | 'aksam' | 'tam_gun' | 'pt_ozel';
export type StaffShiftStatus = 'planlandı' | 'tamamlandı' | 'iptal';

export interface StaffShiftDoc {
  id: string;
  staffId: string;
  staffName: string;
  staffRole: StaffRoleType;
  shiftDate: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  shiftType: StaffShiftType;
  zone?: string;
  durationHours?: number;
  status: StaffShiftStatus;
  notes?: string;
  createdBy: string;
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export type StaffLeaveType = 'yıllık' | 'hastalık' | 'mazeret' | 'ücretsiz';
export type StaffLeaveStatus = 'beklemede' | 'onaylandı' | 'reddedildi';

export interface StaffLeaveDoc {
  id: string;
  staffId: string;
  staffName: string;
  staffRole: StaffRoleType;
  leaveType: StaffLeaveType;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  dayCount: number;
  reason: string;
  status: StaffLeaveStatus;
  reviewedBy?: string;
  reviewNote?: string;
  reviewedAt?: { seconds?: number };
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export type PayrollStatus = 'taslak' | 'onaylandı' | 'ödendi';

export interface StaffPayrollDoc {
  id: string;
  staffId: string;
  staffName: string;
  staffRole: StaffRoleType;
  periodMonth: string; // YYYY-MM
  baseSalaryTry: number;
  workedHours: number;
  hourlyRateTry: number;
  ptSessionsCount: number;
  ptCommissionPerSessionTry: number;
  salesBonusTry: number;
  deductionsTry: number;
  netTotalTry: number;
  status: PayrollStatus;
  notes?: string;
  paidAt?: { seconds?: number };
  createdBy: string;
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export type InventoryCategory =
  | 'supplement'
  | 'icecek'
  | 'havlu'
  | 'kilit_anahtar'
  | 'aksesuar';
export type InventoryUnit = 'adet' | 'kutu' | 'sise' | 'paket';

export interface InventoryItemDoc {
  id: string;
  sku: string;
  name: string;
  category: InventoryCategory;
  brand?: string;
  unit: InventoryUnit;
  stockQty: number;
  minStockAlert: number;
  unitCostTry: number;
  salePriceTry: number;
  isActive: boolean;
  notes?: string;
  updatedBy?: string;
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export type LockerZone = 'Erkek Soyunma' | 'Kadın Soyunma' | 'VIP Dolap';
export type LockerStatus = 'müsait' | 'kullanımda' | 'bakımda';

export interface LockerRentalDoc {
  id: string;
  lockerNumber: string;
  zone: LockerZone;
  status: LockerStatus;
  memberId?: string;
  memberName?: string;
  towelIssued: boolean;
  keyDepositTry: number;
  assignedAt?: { seconds?: number };
  returnedAt?: { seconds?: number };
  notes?: string;
  updatedBy?: string;
  updatedAt?: { seconds?: number };
}

export type InventoryPaymentMethod =
  | 'nakit'
  | 'kart'
  | 'havale'
  | 'uyelik_bakiyesi';

export interface InventorySaleDoc {
  id: string;
  itemId: string;
  itemName: string;
  category: InventoryCategory;
  quantity: number;
  unitPriceTry: number;
  totalAmountTry: number;
  paymentMethod: InventoryPaymentMethod;
  memberId?: string;
  memberName?: string;
  soldBy: string;
  soldByName: string;
  saleDate: string; // YYYY-MM-DD
  notes?: string;
  createdAt?: { seconds?: number };
}

export type ChurnRiskLevel = 'dusuk' | 'orta' | 'yuksek' | 'kritik';
export type ChurnAlertStatus =
  | 'otomatik_isaretlendi'
  | 'kampanya_gonderildi'
  | 'takipte'
  | 'geri_kazanildi';

export interface ChurnAlertDoc {
  id: string;
  memberId: string;
  memberName: string;
  daysInactive: number;
  autoFlagged14d: boolean;
  riskLevel: ChurnRiskLevel;
  renewalProbability: number;
  status: ChurnAlertStatus;
  recommendedCampaign: string;
  assignedCouponCode?: string;
  lastActionNote?: string;
  lastCampaignSentAt?: { seconds?: number };
  flaggedBy: string;
  flaggedAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export type NpsSegment = 'promoter' | 'passive' | 'detractor';
export type NpsFeedbackTag =
  | 'Ekipman Temizliği'
  | 'Salon Yoğunluğu'
  | 'Eğitmen Desteği'
  | 'Klima & Havalandırma'
  | 'Müzik & Atmosfer'
  | 'Soyunma Odası';

export interface NpsSurveyDoc {
  id: string;
  userId: string;
  memberName: string;
  npsScore: number; // 0-10
  npsSegment: NpsSegment;
  workoutRating: number; // 1-5
  workoutTitle?: string;
  workoutCategory?: RoutineCategory;
  tags?: NpsFeedbackTag[];
  comment?: string;
  createdAt?: { seconds?: number };
}

export type FeedbackTicketType =
  | 'sikayet'
  | 'oneri'
  | 'tesekkur'
  | 'ekipman_ariza'
  | 'hijyen';
export type FeedbackTicketStatus =
  | 'yeni'
  | 'inceleniyor'
  | 'yanitlandi'
  | 'cozuldu';
export type FeedbackTicketPriority = 'dusuk' | 'orta' | 'yuksek';

export interface FeedbackTicketDoc {
  id: string;
  userId: string;
  memberName: string;
  isAnonymous: boolean;
  type: FeedbackTicketType;
  subject: string;
  message: string;
  priority: FeedbackTicketPriority;
  status: FeedbackTicketStatus;
  adminReply?: string;
  repliedBy?: string;
  repliedAt?: { seconds?: number };
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export type BlogCategory =
  | 'Antrenman'
  | 'Beslenme'
  | 'Toparlanma'
  | 'Başlangıç';

export interface BlogArticleSection {
  heading: string;
  paragraphs: string[];
  bulletPoints?: string[];
  callout?: string;
}

export interface BlogArticle {
  slug: string;
  title: string;
  excerpt: string;
  category: BlogCategory;
  readTimeMin: number;
  publishedAt: string; // YYYY-MM-DD
  authorName: string;
  authorTitle: string;
  coverImage: string;
  coverAlt: string;
  keywords: string[];
  keyTakeaways: string[];
  sections: BlogArticleSection[];
}

export type GalleryZoneCategory =
  | 'Kuvvet Alanı'
  | 'Kardiyo'
  | 'Fonksiyonel Alan'
  | 'Grup Stüdyosu'
  | 'Toparlanma & Bar'
  | 'Dış Cephe & Lokasyon';

export interface GalleryItem {
  id: string;
  title: string;
  subtitle: string;
  category: GalleryZoneCategory;
  image: string;
  alt: string;
  areaSqm: string;
  equipmentHighlight: string;
  capacityLabel: string;
}

export interface VirtualTourHotspot {
  id: string;
  xPct: number;
  yPct: number;
  label: string;
  detail: string;
  spec: string;
  targetZoneId?: string;
}

export interface VirtualTourZone {
  id: string;
  name: string;
  shortLabel: string;
  floorLabel: string;
  areaSqm: string;
  description: string;
  image: string;
  alt: string;
  highlights: string[];
  hotspots: VirtualTourHotspot[];
  nextZoneIds: string[];
}

export interface LocalSeoDistrict {
  slug: string;
  path: string;
  districtName: string;
  headline: string;
  seoTitle: string;
  seoDescription: string;
  heroImage: string;
  heroAlt: string;
  address: string;
  neighborhoods: string[];
  geo: { lat: number; lng: number };
  openingHoursText: string;
  distanceMetrics: Array<{ landmark: string; time: string; mode: string }>;
  highlights: Array<{ title: string; detail: string }>;
  testimonials: Array<{
    name: string;
    role: string;
    result: string;
    quote: string;
  }>;
  faqs: Array<{ question: string; answer: string }>;
}




