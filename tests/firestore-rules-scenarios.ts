import fs from 'fs';
import path from 'path';
import assert from 'assert';

const rootDir = process.cwd();
const rulesText = fs.readFileSync(path.join(rootDir, 'firestore.rules'), 'utf-8');
const indexesJson = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'firestore.indexes.json'), 'utf-8')
) as {
  indexes: Array<{
    collectionGroup: string;
    queryScope: string;
    fields: Array<{ fieldPath: string; order: string }>;
  }>;
};
const blueprintJson = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'firebase-blueprint.json'), 'utf-8')
) as {
  firestore: Record<string, unknown>;
};

function extractMatchBlock(source: string, headerPattern: RegExp): string {
  const match = headerPattern.exec(source);
  assert(match, `Rule block not found for pattern: ${headerPattern}`);
  const start = match.index;
  const bodyStart = source.indexOf('{', start + match[0].length);
  assert(bodyStart !== -1, `Rule body not found for pattern: ${headerPattern}`);
  let depth = 0;
  for (let i = bodyStart; i < source.length; i++) {
    const ch = source[i];
    if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return source.slice(start, i + 1);
      }
    }
  }
  throw new Error(`Unclosed rule block for pattern: ${headerPattern}`);
}

const scenarios: Array<{ name: string; run: () => void }> = [
  // 1. Default Deny & Blueprint Coverage
  {
    name: '[Global] Varsayılan catch-all kuralı tüm tanımsız koleksiyonları reddeder',
    run: () => {
      const catchAll = extractMatchBlock(rulesText, /match \/\{document=\*\*\}/);
      assert(catchAll.includes('allow read, write: if false;'));
    },
  },
  {
    name: '[Blueprint] Blueprint içindeki tüm koleksiyon yolları firestore.rules içinde tanımlıdır',
    run: () => {
      const rulePaths = [
        'match /admins/{adminId}',
        'match /userRoles/{userId}',
        'match /users/{userId}',
        'match /favorites/{equipmentId}',
        'match /likedRoutines/{routineId}',
        'match /aiUsage/{dateStr}',
        'match /workoutLogs/{logId}',
        'match /weightLogs/{logId}',
        'match /memberships/{membershipId}',
        'match /payments/{paymentId}',
        'match /checkIns/{checkInId}',
        'match /appointments/{appointmentId}',
        'match /notifications/{notificationId}',
        'match /nutritionTargets/{targetId}',
        'match /mealLogs/{mealId}',
        'match /waterLogs/{dateStr}',
        'match /membershipPackages/{packageId}',
        'match /publicAppointments/{appointmentId}',
        'match /appointmentSlots/{slotId}',
        'match /gymStatus/{statusId}',
        'match /groupClasses/{classId}',
        'match /bookings/{userId}',
        'match /workoutPlans/{planId}',
        'match /sharedRoutines/{routineId}',
        'match /trainerAssignments/{memberId}',
        'match /trainerPrograms/{programId}',
        'match /trainerFeedback/{feedbackId}',
        'match /trainerProgressNotes/{noteId}',
        'match /trainingAppointments/{appointmentId}',
        'match /adminBackups/{backupId}',
        'match /following/{targetUserId}',
        'match /reviews/{userId}',
        'match /communityStats/{userId}',
        'match /routineReports/{reportId}',
        'match /adminAuditLogs/{logId}',
        'match /monthlyChallenges/{challengeId}',
        'match /participants/{userId}',
        'match /cheers/{senderId}',
        'match /pushSubscriptions/{deviceId}',
        'match /promoCoupons/{couponCode}',
        'match /referralCodes/{referralCode}',
        'match /referrals/{inviteeUid}',
        'match /waitlist/{userId}',
        'match /coachingThreads/{memberId}',
        'match /messages/{messageId}',
        'match /aiCoachMessages/{messageId}',
        'match /bodyMeasurements/{measurementId}',
        'match /progressPhotos/{photoId}',
        'match /healthActivityLogs/{dateStr}',
        'match /staffShifts/{shiftId}',
        'match /staffLeaves/{leaveId}',
        'match /staffPayrollRecords/{payrollId}',
        'match /inventoryItems/{itemId}',
        'match /lockerRentals/{lockerId}',
        'match /inventorySales/{saleId}',
      ];
      for (const expected of rulePaths) {
        assert(rulesText.includes(expected), `Missing rule block: ${expected}`);
      }
      assert(Object.keys(blueprintJson.firestore).length === 58);
    },
  },

  // 2. AdminPanelPage Scenarios
  {
    name: '[AdminPanelPage] Yönetici kaydı (/admins) istemciden yazılamaz ve listelenemez',
    run: () => {
      const adminsBlock = extractMatchBlock(rulesText, /match \/admins\/\{adminId\}/);
      assert(adminsBlock.includes('allow list, write: if false;'));
    },
  },
  {
    name: '[AdminPanelPage] Doğrulanmış proje sahibi e-postası (email_verified == true), admins/{uid}, userRoles/{uid} veya custom claims ile yönetici kontrol edilir',
    run: () => {
      const bootFn = extractMatchBlock(rulesText, /function isBootstrappedAdmin\(\)/);
      assert(
        bootFn.includes('request.auth.token.email_verified == true'),
        'Bootstrapped admin rule must require email_verified == true'
      );
      assert(
        bootFn.includes("request.auth.token.email == 'akinozsoy33@gmail.com'"),
        'Bootstrapped admin rule must match project owner email'
      );
      const isAdminFn = extractMatchBlock(rulesText, /function isAdmin\(\)/);
      assert(isAdminFn.includes('isBootstrappedAdmin()'));
      assert(isAdminFn.includes('request.auth.token.admin == true'));
      assert(isAdminFn.includes('admins/$(request.auth.uid)'));
      assert(isAdminFn.includes('userRoles/$(request.auth.uid)'));
    },
  },
  {
    name: '[AdminPanelPage] Rol alanı /users profil dokümanından ayrılmıştır ve kullanıcı kendi kendine rol yükseltemez',
    run: () => {
      const usersBlock = extractMatchBlock(rulesText, /match \/users\/\{userId\}/);
      assert(usersBlock.includes("!('rol' in incoming())"));
      assert(
        !usersBlock.includes("affectedKeys().hasOnly(['displayName', 'rol'")
      );
      const userRolesBlock = extractMatchBlock(
        rulesText,
        /match \/userRoles\/\{userId\}/
      );
      assert(userRolesBlock.includes("incoming().rol == 'kullanici'"));
      assert(userRolesBlock.includes('allow update: if isAdmin()'));
    },
  },
  {
    name: '[AdminPanelPage] Ziyaretçi ön kayıtları (publicAppointments) yalnızca yönetici tarafından okunabilir/güncellenebilir',
    run: () => {
      const pubAptBlock = extractMatchBlock(
        rulesText,
        /match \/publicAppointments\/\{appointmentId\}/
      );
      assert(pubAptBlock.includes('allow get, list: if isAdmin();'));
      assert(pubAptBlock.includes('allow update: if isAdmin()'));
      assert(pubAptBlock.includes('allow delete: if isAdmin()'));
      assert(pubAptBlock.includes('incoming().reviewedAt == request.time'));
    },
  },
  {
    name: '[AdminPanelPage] CollectionGroup appointments sorgusu yetkisiz kullanıcının diğer üyelerin randevularını okumasını engeller',
    run: () => {
      const cgBlock = extractMatchBlock(
        rulesText,
        /match \/\{path=\*\*\}\/appointments\/\{appointmentId\}/
      );
      assert(
        cgBlock.includes(
          'allow get, list: if (isSignedIn() && resource.data.userId == request.auth.uid) || isAdmin();'
        )
      );
      assert(!cgBlock.includes('allow write') && !cgBlock.includes('allow update'));
    },
  },
  {
    name: '[AdminPanelPage] CollectionGroup aiUsage sorgusu yalnızca yöneticiye veya verinin kendi sahibine açıktır',
    run: () => {
      const cgAiBlock = extractMatchBlock(
        rulesText,
        /match \/\{path=\*\*\}\/aiUsage\/\{dateStr\}/
      );
      assert(
        cgAiBlock.includes(
          'allow get, list: if (isSignedIn() && resource.data.userId == request.auth.uid) || isAdmin();'
        )
      );
      assert(!cgAiBlock.includes('allow write') && !cgAiBlock.includes('allow create'));
    },
  },
  {
    name: '[Membership] Üyelik paketi fiyatları yalnızca yönetici tarafından oluşturulabilir ve güncellenebilir',
    run: () => {
      const pkgBlock = extractMatchBlock(
        rulesText,
        /match \/membershipPackages\/\{packageId\}/
      );
      assert(pkgBlock.includes('allow list: if resource.data.isActive == true || isAdmin();'));
      assert(pkgBlock.includes('allow create, update: if isAdmin()'));
      assert(pkgBlock.includes('allow delete: if false;'));
    },
  },
  {
    name: '[Membership] Üye dondurma/aktif etme işleminde bitiş tarihini değiştiremez, yenilemede paket fiyatı doğrulanır',
    run: () => {
      const memBlock = extractMatchBlock(
        rulesText,
        /match \/memberships\/\{membershipId\}/
      );
      assert(memBlock.includes('matchesConfiguredPackage(incoming().packageId, incoming().durationMonths, incoming().priceTry)'));
      assert(memBlock.includes("affectedKeys().hasOnly(['status', 'frozenAt', 'freezeReason', 'updatedAt'])"));
      assert(memBlock.includes('allow delete: if isAdmin()'));
    },
  },
  {
    name: '[Membership] Ödeme geçmişi kayıtları silinemez ve yalnızca sahibi/yönetici tarafından okunabilir',
    run: () => {
      const payBlock = extractMatchBlock(
        rulesText,
        /match \/payments\/\{paymentId\}/
      );
      assert(payBlock.includes('allow list: if (isOwner(userId) && resource.data.userId == request.auth.uid) || isAdmin();'));
      assert(payBlock.includes('allow delete: if false;'));
      const cgPayBlock = extractMatchBlock(
        rulesText,
        /match \/\{path=\*\*\}\/payments\/\{paymentId\}/
      );
      assert(cgPayBlock.includes('allow get, list: if (isSignedIn() && resource.data.userId == request.auth.uid) || isAdmin();'));
    },
  },
  {
    name: '[CheckIn] QR giriş kayıtları yalnızca sahibi veya yönetici tarafından oluşturulabilir ve yönetici tarafından listelenebilir',
    run: () => {
      const checkInBlock = extractMatchBlock(
        rulesText,
        /match \/checkIns\/\{checkInId\}/
      );
      assert(checkInBlock.includes('allow list: if (isOwner(userId) && resource.data.userId == request.auth.uid) || isAdmin();'));
      assert(checkInBlock.includes('isValidCheckIn(incoming(), userId)'));
      assert(checkInBlock.includes('allow delete: if isAdmin()'));
      const cgCheckInBlock = extractMatchBlock(
        rulesText,
        /match \/\{path=\*\*\}\/checkIns\/\{checkInId\}/
      );
      assert(cgCheckInBlock.includes('allow get, list: if (isSignedIn() && resource.data.userId == request.auth.uid) || isAdmin();'));
    },
  },
  {
    name: '[AdminAnalytics] CollectionGroup favorites ve workoutLogs sorguları yalnızca yöneticiye veya verinin kendi sahibine açıktır',
    run: () => {
      const cgFavBlock = extractMatchBlock(
        rulesText,
        /match \/\{path=\*\*\}\/favorites\/\{equipmentId\}/
      );
      assert(
        cgFavBlock.includes(
          'allow get, list: if (isSignedIn() && resource.data.userId == request.auth.uid) || isAdmin();'
        )
      );
      assert(!cgFavBlock.includes('allow write') && !cgFavBlock.includes('allow create'));

      const cgLogsBlock = extractMatchBlock(
        rulesText,
        /match \/\{path=\*\*\}\/workoutLogs\/\{logId\}/
      );
      assert(
        cgLogsBlock.includes(
          'allow get, list: if (isSignedIn() && resource.data.userId == request.auth.uid) || isAdmin();'
        )
      );
      assert(!cgLogsBlock.includes('allow write') && !cgLogsBlock.includes('allow create'));
    },
  },

  // 3. PreRegistrationPage Scenarios
  {
    name: '[PreRegistrationPage] Misafir başvurusu yalnızca onay bekliyor statüsüyle oluşturulabilir, review alanları enjekte edilemez',
    run: () => {
      const pubAptBlock = extractMatchBlock(
        rulesText,
        /match \/publicAppointments\/\{appointmentId\}/
      );
      assert(pubAptBlock.includes("incoming().status == 'onay bekliyor'"));
      assert(pubAptBlock.includes("!('reviewedBy' in incoming())"));
      assert(pubAptBlock.includes("!('reviewedAt' in incoming())"));
      assert(pubAptBlock.includes('incoming().createdAt == request.time'));
    },
  },
  {
    name: '[PreRegistrationPage] Üye randevusunda başkasının UID’si ile kayıt açma veya başkasının randevusunu silme engellenir',
    run: () => {
      const aptBlock = extractMatchBlock(
        rulesText,
        /match \/appointments\/\{appointmentId\}/
      );
      assert(aptBlock.includes('allow create: if isOwner(userId)'));
      assert(aptBlock.includes('incoming().userId == request.auth.uid'));
      assert(aptBlock.includes("incoming().status == 'onay bekliyor'"));
      assert(aptBlock.includes('allow delete: if (isOwner(userId) || isAdmin())'));
    },
  },

  // 4. FavoritesPage Scenarios
  {
    name: '[FavoritesPage] Favoriler yalnızca belge sahibi kullanıcı tarafından okunabilir, eklenebilir ve silinebilir',
    run: () => {
      const favBlock = extractMatchBlock(rulesText, /match \/favorites\/\{equipmentId\}/);
      assert(favBlock.includes('allow get: if isOwner(userId)'));
      assert(favBlock.includes('allow list: if isOwner(userId) && resource.data.userId == request.auth.uid;'));
      assert(favBlock.includes('allow create: if isOwner(userId)'));
      assert(favBlock.includes('allow delete: if isOwner(userId)'));
      assert(!favBlock.includes('allow update'));
    },
  },

  // 5. MyWorkoutsPage & ShareWorkoutPage Scenarios
  {
    name: '[ShareWorkoutPage] Yeni antrenman oluşturulurken yalnızca taslak veya onay bekliyor ve likesCount==0 kabul edilir',
    run: () => {
      const routinesBlock = extractMatchBlock(
        rulesText,
        /match \/sharedRoutines\/\{routineId\}/
      );
      assert(routinesBlock.includes('isOwnerAllowedStatus(incoming().status)'));
      assert(routinesBlock.includes("(!('likesCount' in incoming()) || incoming().likesCount == 0)"));
      assert(routinesBlock.includes("!('rejectionReason' in incoming())"));
      assert(routinesBlock.includes("!('reviewedBy' in incoming())"));
      assert(routinesBlock.includes("!('reviewedAt' in incoming())"));
    },
  },
  {
    name: '[MyWorkoutsPage] Üye kendi antrenmanını yayında yapamaz ve ret gerekçesini değiştiremez',
    run: () => {
      const routinesBlock = extractMatchBlock(
        rulesText,
        /match \/sharedRoutines\/\{routineId\}/
      );
      const updateSection = routinesBlock.slice(routinesBlock.indexOf('allow update:'));
      const ownerUpdateSnippet = updateSection.slice(
        updateSection.indexOf('resource.data.userId == request.auth.uid'),
        updateSection.indexOf('isAdminDecisionStatus')
      );
      assert(ownerUpdateSnippet.includes('isOwnerAllowedStatus(incoming().status)'));
      assert(!ownerUpdateSnippet.includes("'rejectionReason'"));
      assert(!ownerUpdateSnippet.includes("'likesCount'"));
      assert(!ownerUpdateSnippet.includes("'reviewedBy'"));
    },
  },
  {
    name: '[ExplorePage] Beğeni sayısı yalnızca atomik batch +1/-1 ile ve likedRoutines alt koleksiyonu eşliğinde değişebilir',
    run: () => {
      const likeFn = extractMatchBlock(rulesText, /function isAtomicLikeIncrement/);
      const unlikeFn = extractMatchBlock(rulesText, /function isAtomicLikeDecrement/);
      assert(likeFn.includes('existsAfter('));
      assert(likeFn.includes("affectedKeys().hasOnly(['likesCount', 'updatedAt'])"));
      assert(unlikeFn.includes('!existsAfter('));
      assert(unlikeFn.includes("affectedKeys().hasOnly(['likesCount', 'updatedAt'])"));
    },
  },
  {
    name: '[MyWorkoutsPage] Başka bir kullanıcının taslak veya reddedilmiş antrenmanı okunamaz/silinemez',
    run: () => {
      const routinesBlock = extractMatchBlock(
        rulesText,
        /match \/sharedRoutines\/\{routineId\}/
      );
      assert(
        routinesBlock.includes(
          "resource.data.status in ['yayında', 'yayinda'] ||\n        (isSignedIn() && resource.data.userId == request.auth.uid) ||\n        isAdmin()"
        )
      );
      assert(
        routinesBlock.includes(
          'allow delete: if isSignedIn()\n        && isValidId(routineId)\n        && (resource.data.userId == request.auth.uid || isAdmin());'
        )
      );
    },
  },
  {
    name: '[MyWorkoutsPage] Antrenman ilerleme kayıtları (workoutLogs) sahibi, yönetici veya atanan antrenör tarafından okunabilir; yalnızca sahibi ekleyebilir/silebilir',
    run: () => {
      const logsBlock = extractMatchBlock(rulesText, /match \/workoutLogs\/\{logId\}/);
      assert(logsBlock.includes('allow get: if (isOwner(userId) || isAdmin() || isAssignedTrainerFor(userId))'));
      assert(logsBlock.includes('allow list: if (isOwner(userId) && resource.data.userId == request.auth.uid) || isAdmin() || (isAssignedTrainerFor(userId) && resource.data.userId == userId);'));
      assert(logsBlock.includes('allow create: if isOwner(userId)'));
      assert(logsBlock.includes('isValidWorkoutLog(incoming(), userId)'));
      assert(logsBlock.includes('allow delete: if isOwner(userId)'));
      assert(!logsBlock.includes('allow update'));
    },
  },
  {
    name: '[MyWorkoutsPage] Kilo ve vücut ölçüm kayıtları (weightLogs) yalnızca sahibi tarafından eklenebilir ve sınırlandırılır',
    run: () => {
      const weightBlock = extractMatchBlock(rulesText, /match \/weightLogs\/\{logId\}/);
      assert(weightBlock.includes('allow get: if (isOwner(userId) || isAdmin() || isAssignedTrainerFor(userId))'));
      assert(weightBlock.includes('allow list: if (isOwner(userId) && resource.data.userId == request.auth.uid) || isAdmin() || (isAssignedTrainerFor(userId) && resource.data.userId == userId);'));
      assert(weightBlock.includes('allow create: if isOwner(userId)'));
      assert(weightBlock.includes('isValidWeightLog(incoming(), userId)'));
      assert(weightBlock.includes('allow delete: if isOwner(userId)'));
      assert(!weightBlock.includes('allow update'));

      const weightValidator = extractMatchBlock(rulesText, /function isValidWeightLog/);
      assert(weightValidator.includes("'bodyFatPct'"));
      assert(weightValidator.includes("'waistCm'"));
      assert(weightValidator.includes("'chestCm'"));
      assert(weightValidator.includes("'armCm'"));

      const routineValidator = extractMatchBlock(rulesText, /function isValidSharedRoutine/);
      assert(routineValidator.includes("'weekNumber'"));
    },
  },

  // 5b. Trainer System RBAC & Master Gate Scenarios
  {
    name: '[Trainer] Antrenör rolü yalnızca yönetici tarafından atanabilir ve atamalar aktif antrenör doğrulaması yapar',
    run: () => {
      const userRolesBlock = extractMatchBlock(
        rulesText,
        /match \/userRoles\/\{userId\}/
      );
      assert(userRolesBlock.includes("incoming().rol in ['kullanici', 'antrenor']"));
      assert(
        userRolesBlock.includes(
          "affectedKeys().hasOnly(['rol', 'updatedBy', 'updatedAt'])"
        )
      );

      const assignBlock = extractMatchBlock(
        rulesText,
        /match \/trainerAssignments\/\{memberId\}/
      );
      assert(assignBlock.includes('allow create: if isAdmin()'));
      assert(assignBlock.includes('isTargetUserTrainer(incoming().trainerId)'));
      assert(assignBlock.includes('allow delete: if isAdmin()'));
    },
  },
  {
    name: '[Trainer] Antrenör özel program ve geri bildirim işlemleri yalnızca kendisine aktif atanmış üyeler için geçerlidir',
    run: () => {
      const progBlock = extractMatchBlock(
        rulesText,
        /match \/trainerPrograms\/\{programId\}/
      );
      assert(progBlock.includes('isAssignedTrainerFor(incoming().memberId)'));
      assert(progBlock.includes('isAssignedTrainerFor(existing().memberId)'));
      assert(progBlock.includes('incoming().memberId == existing().memberId'));
      assert(progBlock.includes('incoming().trainerId == existing().trainerId'));

      const fbBlock = extractMatchBlock(
        rulesText,
        /match \/trainerFeedback\/\{feedbackId\}/
      );
      assert(fbBlock.includes('incoming().memberRead == false'));
      assert(fbBlock.includes("affectedKeys().hasOnly(['memberRead', 'updatedAt'])"));
      assert(fbBlock.includes('isAssignedTrainerFor(existing().memberId)'));
    },
  },
  {
    name: '[Trainer] Birebir antrenman randevuları yalnızca ilgili antrenör veya üye tarafından oluşturulur ve terminal durumlar kilitlenir',
    run: () => {
      const aptBlock = extractMatchBlock(
        rulesText,
        /match \/trainingAppointments\/\{appointmentId\}/
      );
      assert(aptBlock.includes("incoming().requestedBy == 'antrenor'"));
      assert(aptBlock.includes("incoming().requestedBy == 'uye'"));
      assert(aptBlock.includes("!(existing().status in ['tamamlandı', 'iptal edildi'])"));
      assert(aptBlock.includes("incoming().status == 'iptal edildi'"));
    },
  },
  {
    name: '[Notifications] Bildirimler yalnızca sahibi veya yöneticisi tarafından okunabilir; gönderim yetkisi rol ve aktif atama ile sınırlandırılır',
    run: () => {
      const notifBlock = extractMatchBlock(
        rulesText,
        /match \/notifications\/\{notificationId\}/
      );
      assert(notifBlock.includes('allow get: if (isOwner(userId) || isAdmin())'));
      assert(
        notifBlock.includes(
          'allow list: if (isOwner(userId) && resource.data.userId == request.auth.uid) || isAdmin();'
        )
      );
      assert(notifBlock.includes('incoming().senderId == request.auth.uid'));
      assert(notifBlock.includes('incoming().isRead == false'));
      assert(notifBlock.includes('isAssignedTrainerFor(userId)'));
      assert(notifBlock.includes("affectedKeys().hasOnly(['isRead', 'updatedAt'])"));
    },
  },
  {
    name: '[Nutrition] Beslenme hedefleri, öğün kayıtları ve su takibi yalnızca sahibi tarafından değiştirilebilir; antrenör ve yönetici yalnızca okuyabilir',
    run: () => {
      const targetBlock = extractMatchBlock(
        rulesText,
        /match \/nutritionTargets\/\{targetId\}/
      );
      assert(targetBlock.includes('allow create: if isOwner(userId)'));
      assert(targetBlock.includes('allow update: if isOwner(userId)'));
      assert(targetBlock.includes('isAssignedTrainerFor(userId)'));
      assert(targetBlock.includes('isValidNutritionTarget(incoming(), userId)'));

      const mealBlock = extractMatchBlock(
        rulesText,
        /match \/mealLogs\/\{mealId\}/
      );
      assert(mealBlock.includes('allow create: if isOwner(userId)'));
      assert(mealBlock.includes('allow delete: if isOwner(userId)'));
      assert(mealBlock.includes('isValidMealLog(incoming(), userId)'));

      const waterBlock = extractMatchBlock(
        rulesText,
        /match \/waterLogs\/\{dateStr\}/
      );
      assert(waterBlock.includes('isValidDateId(dateStr)'));
      assert(waterBlock.includes('allow create: if isOwner(userId)'));
      assert(waterBlock.includes("affectedKeys().hasOnly(['amountMl', 'updatedAt'])"));
    },
  },
  {
    name: '[KVKK] Kullanıcı açık rıza kaydını güncelleyebilir ve yalnızca standart üye hesabını kendi silebilir',
    run: () => {
      const usersBlock = extractMatchBlock(rulesText, /match \/users\/\{userId\}/);
      assert(usersBlock.includes("'kvkkConsent', 'kvkkConsentAt'"));
      assert(usersBlock.includes('allow delete: if isValidId(userId)'));
      assert(usersBlock.includes('userRoles/$(userId)'));
      assert(usersBlock.includes("data.rol == 'kullanici'"));
    },
  },
  {
    name: '[Backup] Yönetici veri yedekleme kayıtları (adminBackups) yalnızca yönetici tarafından okunabilir ve oluşturulabilir',
    run: () => {
      const backupBlock = extractMatchBlock(rulesText, /match \/adminBackups\/\{backupId\}/);
      assert(backupBlock.includes('allow get, list: if isAdmin();'));
      assert(backupBlock.includes('allow create: if isAdmin()'));
      assert(backupBlock.includes('isValidAdminBackup(incoming(), backupId)'));
      assert(backupBlock.includes('allow update: if false;'));
      assert(backupBlock.includes('allow delete: if isAdmin()'));
    },
  },
  {
    name: '[CalendarSlots] Randevu takvimi kontenjan slotları yalnızca +1/-1 atomik artış veya yetkili tarafından güncellenebilir',
    run: () => {
      const slotBlock = extractMatchBlock(rulesText, /match \/appointmentSlots\/\{slotId\}/);
      assert(slotBlock.includes('isValidSlotId(slotId)'));
      assert(slotBlock.includes("affectedKeys().hasOnly(['bookedCount', 'updatedAt'])"));
      assert(slotBlock.includes('incoming().bookedCount == existing().bookedCount + 1'));
      assert(slotBlock.includes('incoming().bookedCount == existing().bookedCount - 1'));
      assert(slotBlock.includes('allow delete: if isAdmin()'));
    },
  },
  {
    name: '[OccupancyAndClasses] Salon doluluk göstergesi ve grup dersi kayıtları atomik kapasite sınırıyla korunur',
    run: () => {
      const occBlock = extractMatchBlock(rulesText, /match \/gymStatus\/\{statusId\}/);
      assert(occBlock.includes("statusId == 'occupancy'"));
      assert(occBlock.includes('incoming().currentCount == existing().currentCount + 1'));
      assert(occBlock.includes('allow delete: if false;'));

      const classBlock = extractMatchBlock(rulesText, /match \/groupClasses\/\{classId\}/);
      assert(classBlock.includes('isAtomicClassEnrollIncrement(classId)'));
      assert(classBlock.includes('isAtomicClassEnrollDecrement(classId)'));
      assert(classBlock.includes('allow delete: if isAdmin()'));

      const bookingBlock = extractMatchBlock(rulesText, /match \/bookings\/\{userId\}/);
      assert(bookingBlock.includes("incoming().status == 'kayıtlı'"));
      assert(bookingBlock.includes("affectedKeys().hasOnly(['status', 'checkedInAt'])"));
    },
  },
  {
    name: '[DuesAndProgress] Üye yalnızca bekleyen/gecikmiş aidatı kendi ödeyebilir; antrenör ilerleme notları atama kapısından geçer',
    run: () => {
      const payBlock = extractMatchBlock(rulesText, /match \/payments\/\{paymentId\}/);
      assert(payBlock.includes("existing().status in ['beklemede', 'gecikmiş']"));
      assert(payBlock.includes("incoming().status == 'ödendi'"));
      assert(payBlock.includes('incoming().amountTry == existing().amountTry'));

      const notesBlock = extractMatchBlock(rulesText, /match \/trainerProgressNotes\/\{noteId\}/);
      assert(notesBlock.includes("resource.data.visibility == 'shared'"));
      assert(notesBlock.includes('isAssignedTrainerFor(incoming().memberId)'));
      assert(notesBlock.includes('isAssignedTrainerFor(existing().memberId)'));
    },
  },

  // 6. Composite Index Coverage Scenarios
  {
    name: '[Indexes] Keşfet, Antrenmanlarım ve Yönetici Paneli sorguları için gerekli bileşik indeksler tanımlıdır',
    run: () => {
      const hasIndex = (group: string, scope: string, fields: string[]) =>
        indexesJson.indexes.some(
          (idx) =>
            idx.collectionGroup === group &&
            idx.queryScope === scope &&
            idx.fields.length === fields.length &&
            idx.fields.every((f, i) => f.fieldPath === fields[i])
        );

      assert(hasIndex('sharedRoutines', 'COLLECTION', ['status', 'createdAt']));
      assert(hasIndex('sharedRoutines', 'COLLECTION', ['status', 'likesCount']));
      assert(hasIndex('sharedRoutines', 'COLLECTION', ['userId', 'createdAt']));
      assert(hasIndex('workoutPlans', 'COLLECTION', ['userId', 'createdAt']));
      assert(hasIndex('publicAppointments', 'COLLECTION', ['status', 'createdAt']));
      assert(hasIndex('appointments', 'COLLECTION_GROUP', ['status', 'createdAt']));
      assert(hasIndex('communityStats', 'COLLECTION', ['isPublic', 'weeklyScore']));
      assert(hasIndex('routineReports', 'COLLECTION', ['status', 'createdAt']));
      assert(hasIndex('adminAuditLogs', 'COLLECTION', ['actionType', 'createdAt']));
    },
  },
  {
    name: '[Community] Program yorumları/puanlamaları ve kullanıcı takibi atomik batch sınırlarıyla korunur',
    run: () => {
      const reviewWriteFn = extractMatchBlock(rulesText, /function isAtomicReviewWrite/);
      const reviewDeleteFn = extractMatchBlock(rulesText, /function isAtomicReviewDelete/);
      assert(reviewWriteFn.includes('getAfter('));
      assert(reviewWriteFn.includes("affectedKeys().hasOnly(['ratingSum', 'ratingCount', 'updatedAt'])"));
      assert(reviewDeleteFn.includes('!existsAfter('));

      const reviewsBlock = extractMatchBlock(rulesText, /match \/reviews\/\{userId\}/);
      assert(reviewsBlock.includes('isValidRoutineReview(incoming(), routineId, userId)'));
      assert(reviewsBlock.includes('allow delete: if (isOwner(userId) || isAdmin())'));

      const followBlock = extractMatchBlock(rulesText, /match \/following\/\{targetUserId\}/);
      assert(followBlock.includes('isValidUserFollow(incoming(), userId, targetUserId)'));
      assert(followBlock.includes('allow list: if isOwner(userId) && resource.data.userId == request.auth.uid;'));

      const statsBlock = extractMatchBlock(rulesText, /match \/communityStats\/\{userId\}/);
      assert(statsBlock.includes('resource.data.isPublic == true'));
      assert(statsBlock.includes('isAtomicFollowIncrement(userId)'));
      assert(statsBlock.includes('isAtomicFollowDecrement(userId)'));
    },
  },
  {
    name: '[ModerationAndAudit] Rutin raporlama kuyruğu ve yönetici denetim kayıtları (adminAuditLogs) değişmezlik ilkesiyle korunur',
    run: () => {
      const reportBlock = extractMatchBlock(rulesText, /match \/routineReports\/\{reportId\}/);
      assert(reportBlock.includes("incoming().status == 'inceleniyor'"));
      assert(reportBlock.includes("!('reviewedBy' in incoming())"));
      assert(reportBlock.includes('allow update: if isAdmin()'));

      const auditBlock = extractMatchBlock(rulesText, /match \/adminAuditLogs\/\{logId\}/);
      assert(auditBlock.includes('allow get, list: if isAdmin();'));
      assert(auditBlock.includes('allow create: if isAdmin()'));
      assert(auditBlock.includes('allow update, delete: if false;'));
    },
  },
  {
    name: '[Challenges] Aylık meydan okuma katılımı, ilerleme eşitlemesi ve mikro topluluk destekleri atomik batch sınırlarıyla korunur',
    run: () => {
      const challengeBlock = extractMatchBlock(rulesText, /match \/monthlyChallenges\/\{challengeId\}/);
      assert(challengeBlock.includes('isValidMonthlyChallenge(incoming(), challengeId)'));
      assert(challengeBlock.includes('isAtomicChallengeJoin(challengeId)'));
      assert(challengeBlock.includes('isAtomicChallengeLeave(challengeId)'));
      assert(challengeBlock.includes('isAtomicChallengeCompletionSync(challengeId)'));
      assert(challengeBlock.includes('allow delete: if isAdmin()'));

      const participantBlock = extractMatchBlock(rulesText, /match \/participants\/\{userId\}/);
      assert(participantBlock.includes('allow list: if resource.data.challengeId == challengeId;'));
      assert(participantBlock.includes('isValidChallengeParticipant(incoming(), challengeId, userId)'));
      assert(participantBlock.includes('isAtomicChallengeCheerIncrement(challengeId, userId)'));
      assert(participantBlock.includes('incoming().cheersCount == 0'));

      const cheerBlock = extractMatchBlock(rulesText, /match \/cheers\/\{senderId\}/);
      assert(cheerBlock.includes('senderId != userId'));
      assert(cheerBlock.includes('isValidChallengeCheer(incoming(), challengeId, userId, senderId)'));
      assert(cheerBlock.includes('allow update: if false;'));

      const hasChallengeIdx = indexesJson.indexes.some(
        (idx) =>
          idx.collectionGroup === 'monthlyChallenges' &&
          idx.fields.map((f) => f.fieldPath).join(',') === 'isActive,monthKey'
      );
      assert(hasChallengeIdx, 'Missing monthlyChallenges composite index');
    },
  },
  {
    name: '[PushNotifications] Web Push abonelikleri yalnızca sahip tarafından yazılabilir ve token boyutu sınırlandırılır',
    run: () => {
      const pushFn = extractMatchBlock(rulesText, /function isValidPushSubscription/);
      assert(pushFn.includes("data.channelMode in ['webpush', 'fcm', 'apns', 'browser']"));
      assert(pushFn.includes("optStr(data, 'fcmToken', 512)"));
      assert(pushFn.includes('data.minutesBefore >= 15 && data.minutesBefore <= 120'));
      assert(pushFn.includes('data.updatedAt == request.time'));

      const pushBlock = extractMatchBlock(rulesText, /match \/pushSubscriptions\/\{deviceId\}/);
      assert(
        pushBlock.includes(
          'allow get: if (isOwner(userId) || isAdmin() || isAssignedTrainerFor(userId))'
        )
      );
      assert(pushBlock.includes('allow create, update: if isOwner(userId)'));
      assert(
        pushBlock.includes(
          'allow delete: if (isOwner(userId) || isAdmin()) && isValidId(userId) && isValidId(deviceId)'
        )
      );
      assert(pushBlock.includes('isValidPushSubscription(incoming(), userId, deviceId)'));
    },
  },
  {
    name: '[SanalPOS] Ödeme kayıtları yalnızca izin verilen POS sağlayıcısı, makbuz ve maskelenmiş kart alanlarını kabul eder',
    run: () => {
      const paymentFn = extractMatchBlock(rulesText, /function isValidPayment/);
      assert(paymentFn.includes("data.paymentProvider in ['stripe', 'iyzico', 'manual']"));
      assert(paymentFn.includes("data.cardLast4.matches('^[0-9]{4}$')"));
      assert(paymentFn.includes('data.receiptNumber.size() <= 64'));
      assert(paymentFn.includes('data.providerTransactionId.size() <= 128'));

      const payBlock = extractMatchBlock(rulesText, /match \/payments\/\{paymentId\}/);
      assert(payBlock.includes("'receiptNumber'"));
      assert(payBlock.includes("'providerTransactionId'"));
      assert(payBlock.includes('incoming().amountTry == existing().amountTry'));
    },
  },
  {
    name: '[KuponVeKampanya] İndirim kuponları ve hediye çekleri yalnızca yönetici tarafından oluşturulabilir, üyeler yalnızca +1 kullanım sayacı artırabilir',
    run: () => {
      const couponBlock = extractMatchBlock(rulesText, /match \/promoCoupons\/\{couponCode\}/);
      assert(couponBlock.includes('allow create: if isAdmin()'));
      assert(couponBlock.includes('allow delete: if isAdmin()'));
      assert(couponBlock.includes('incoming().usedCount == existing().usedCount + 1'));
      assert(couponBlock.includes("affectedKeys().hasOnly(['usedCount', 'updatedAt'])"));
    },
  },
  {
    name: '[ReferansSistemi] Kendi kendini davet etme engellenir ve referans ödülleri yalnızca geçerli davet kodu ile tek sefer uygulanabilir',
    run: () => {
      const refCodeBlock = extractMatchBlock(rulesText, /match \/referralCodes\/\{referralCode\}/);
      assert(refCodeBlock.includes('incoming().totalInvites == 0'));
      assert(refCodeBlock.includes('existing().ownerId != request.auth.uid'));

      const refBlock = extractMatchBlock(rulesText, /match \/referrals\/\{inviteeUid\}/);
      assert(refBlock.includes('incoming().referrerUid != request.auth.uid'));
      assert(refBlock.includes("incoming().status == 'kayıt_oldu'"));
      assert(refBlock.includes("existing().status == 'kayıt_oldu'"));
      assert(refBlock.includes("incoming().status == 'ödül_verildi'"));
    },
  },
  {
    name: '[AbonelikVeEArsiv] Otomatik yenileme, taksit, başarısız ödeme kurtarma ve e-Arşiv fatura alanları şemada doğrulanır',
    run: () => {
      const memValidator = extractMatchBlock(rulesText, /function isValidMembership\(/);
      assert(memValidator.includes("'autoRenew'"));
      assert(memValidator.includes("'billingStatus'"));
      assert(memValidator.includes("'installmentCount'"));

      const payValidator = extractMatchBlock(rulesText, /function isValidPayment/);
      assert(payValidator.includes("'başarısız'"));
      assert(payValidator.includes("'eArchiveInvoiceNo'"));
      assert(payValidator.includes("'eArchiveEttn'"));
      assert(payValidator.includes("data.billingTaxId.matches('^[0-9]{10,11}$')"));
    },
  },
  {
    name: '[YedekListesi] Dolu grup dersleri için atomik yedek listesi sırası ve kontenjan açıldı push bildirimi doğrulanır',
    run: () => {
      const waitlistFn = extractMatchBlock(rulesText, /function isValidClassWaitlist/);
      assert(waitlistFn.includes("data.status in ['bekliyor', 'kontenjan_açıldı', 'terfi_edildi']"));
      assert(waitlistFn.includes('data.updatedAt == request.time'));

      const joinFn = extractMatchBlock(rulesText, /function isAtomicClassWaitlistJoin/);
      assert(joinFn.includes('existing().enrolledCount >= existing().capacity'));
      assert(joinFn.includes("affectedKeys().hasOnly(['waitlistCount', 'updatedAt'])"));

      const claimFn = extractMatchBlock(rulesText, /function isAtomicClassWaitlistClaim/);
      assert(claimFn.includes('existing().enrolledCount < existing().capacity'));
      assert(claimFn.includes("affectedKeys().hasOnly(['enrolledCount', 'waitlistCount', 'updatedAt'])"));

      const waitlistBlock = extractMatchBlock(rulesText, /match \/waitlist\/\{userId\}/);
      assert(waitlistBlock.includes("incoming().status == 'bekliyor'"));
      assert(waitlistBlock.includes("incoming().status == 'kontenjan_açıldı'"));
      assert(waitlistBlock.includes('!existsAfter(/databases/$(database)/documents/groupClasses/$(classId)/bookings/$(request.auth.uid))'));

      const notifBlock = extractMatchBlock(rulesText, /match \/notifications\/\{notificationId\}/);
      assert(notifBlock.includes("'class_waitlist'"));
      assert(notifBlock.includes("'trainer_message'"));
    },
  },
  {
    name: '[AntrenorSohbet] Gerçek zamanlı antrenör-üye mesajlaşması aktif atama ile sınırlandırılır ve mesajlar değiştirilemez',
    run: () => {
      const threadFn = extractMatchBlock(rulesText, /function isValidCoachingThread/);
      assert(threadFn.includes("data.lastSenderRole in ['kullanici', 'antrenor', 'yonetici']"));
      assert(threadFn.includes('data.unreadByMember >= 0'));

      const msgFn = extractMatchBlock(rulesText, /function isValidCoachingMessage/);
      assert(msgFn.includes('data.senderId == request.auth.uid'));
      assert(msgFn.includes("data.messageType in ['text', 'appointment_sync']"));
      assert(msgFn.includes('data.text.size() <= 1000'));

      const threadBlock = extractMatchBlock(rulesText, /match \/coachingThreads\/\{memberId\}/);
      assert(threadBlock.includes('isAssignedTrainerFor(memberId)'));
      assert(threadBlock.includes('isValidCoachingThread(incoming(), memberId)'));

      const msgBlock = extractMatchBlock(rulesText, /match \/messages\/\{messageId\}/);
      assert(msgBlock.includes('isValidCoachingMessage(incoming(), memberId)'));
      assert(msgBlock.includes('allow update: if false;'));
    },
  },
  {
    name: '[CanliDoluluk] QR girişlerden beslenen anlık doluluk ve saatlik dağılım şeması sınırlandırılır',
    run: () => {
      const occFn = extractMatchBlock(rulesText, /function isValidGymOccupancy/);
      assert(occFn.includes("'todayQrCheckIns'"));
      assert(occFn.includes("'activeQrSessions'"));
      assert(occFn.includes("'hourlyCounts'"));
      assert(occFn.includes("data.sourceMode in ['qr_live', 'manual']"));
      assert(occFn.includes('data.hourlyCounts.size() <= 18'));

      const occBlock = extractMatchBlock(rulesText, /match \/gymStatus\/\{statusId\}/);
      assert(occBlock.includes('incoming().currentCount == existing().currentCount + 1'));
      assert(occBlock.includes('incoming().currentCount == existing().currentCount - 1'));
    },
  },
  {
    name: '[AiKocSohbeti] Kişisel AI Koç sohbet geçmişi yalnızca kullanıcıya özeldir ve mesajlar değiştirilemez',
    run: () => {
      const aiMsgFn = extractMatchBlock(rulesText, /function isValidAiCoachMessage/);
      assert(aiMsgFn.includes("data.role in ['user', 'assistant']"));
      assert(aiMsgFn.includes("data.intent in ['chat', 'weekly_summary', 'what_to_eat', 'deload_plan']"));
      assert(aiMsgFn.includes('data.text.size() <= 2500'));
      assert(aiMsgFn.includes('data.deloadProposal.intensityReductionPct <= 60'));

      const aiMsgBlock = extractMatchBlock(rulesText, /match \/aiCoachMessages\/\{messageId\}/);
      assert(aiMsgBlock.includes('isOwner(userId)'));
      assert(aiMsgBlock.includes('isValidAiCoachMessage(incoming(), userId)'));
      assert(aiMsgBlock.includes('allow update: if false;'));
    },
  },
  {
    name: '[BeslenmeEkOzellikler] Diyet/alerji filtreleri ve su hatırlatıcı tercihleri sıkı izin listesiyle sınırlandırılır',
    run: () => {
      const targetFn = extractMatchBlock(rulesText, /function isValidNutritionTarget/);
      assert(targetFn.includes("'dietaryTags'"));
      assert(targetFn.includes("data.dietaryTags.hasOnly(['vegan', 'vejetaryen', 'glutensiz', 'laktozsuz', 'kuruyemissiz', 'ketojenik', 'yuksek-protein', 'helal'])"));
      assert(targetFn.includes("optInt(data, 'waterReminderIntervalMin', 30, 240)"));
    },
  },
  {
    name: '[VucutAnaliziEntegrasyon] InBody ölçümleri, gelişim fotoğrafı meta verileri ve HealthKit/Fit kayıtları sahiplikle korunur',
    run: () => {
      const bodyFn = extractMatchBlock(rulesText, /function isValidBodyMeasurement/);
      assert(bodyFn.includes("data.source in ['inbody_photo', 'inbody_csv', 'tanita_csv', 'smart_scale', 'manual']"));
      assert(bodyFn.includes('data.skeletalMuscleKg <= 120'));

      const bodyBlock = extractMatchBlock(rulesText, /match \/bodyMeasurements\/\{measurementId\}/);
      assert(bodyBlock.includes('isOwner(userId)'));
      assert(bodyBlock.includes('isValidBodyMeasurement(incoming(), userId)'));
      assert(bodyBlock.includes('allow update: if false;'));

      const photoBlock = extractMatchBlock(rulesText, /match \/progressPhotos\/\{photoId\}/);
      assert(photoBlock.includes('allow get: if isOwner(userId)'));
      assert(!photoBlock.includes('isAdmin()'));
      assert(photoBlock.includes('isValidProgressPhoto(incoming(), userId)'));

      const healthBlock = extractMatchBlock(rulesText, /match \/healthActivityLogs\/\{dateStr\}/);
      assert(healthBlock.includes('isValidDateId(dateStr)'));
      assert(healthBlock.includes('isValidHealthActivityLog(incoming(), userId, dateStr)'));
    },
  },
  {
    name: '[PersonelVardiya] Vardiya, izin ve maaş/prim bordrosu rol bazlı izolasyon ve terminal durum kilidiyle korunur',
    run: () => {
      const shiftBlock = extractMatchBlock(rulesText, /match \/staffShifts\/\{shiftId\}/);
      assert(shiftBlock.includes('isTrainer() && resource.data.staffId == request.auth.uid'));
      assert(shiftBlock.includes('isValidStaffShift(incoming())'));

      const leaveBlock = extractMatchBlock(rulesText, /match \/staffLeaves\/\{leaveId\}/);
      assert(leaveBlock.includes("incoming().status == 'beklemede'"));
      assert(leaveBlock.includes("existing().status == 'beklemede'"));
      assert(leaveBlock.includes("incoming().status in ['onaylandı', 'reddedildi']"));

      const payrollBlock = extractMatchBlock(rulesText, /match \/staffPayrollRecords\/\{payrollId\}/);
      assert(payrollBlock.includes('isTrainer() && resource.data.staffId == request.auth.uid'));
      assert(payrollBlock.includes("existing().status != 'ödendi'"));
      assert(payrollBlock.includes("existing().status == 'taslak'"));
    },
  },
  {
    name: '[StokEnvanter] Supplement envanteri, dolap/havlu zimmeti ve değiştirilemez satış defteri yönetici kontrolündedir',
    run: () => {
      const itemBlock = extractMatchBlock(rulesText, /match \/inventoryItems\/\{itemId\}/);
      assert(itemBlock.includes('isValidInventoryItem(incoming())'));
      assert(itemBlock.includes('isTrainer() && resource.data.isActive == true'));

      const lockerBlock = extractMatchBlock(rulesText, /match \/lockerRentals\/\{lockerId\}/);
      assert(lockerBlock.includes('isValidLockerRental(incoming())'));
      assert(lockerBlock.includes('incoming().lockerNumber == existing().lockerNumber'));

      const saleBlock = extractMatchBlock(rulesText, /match \/inventorySales\/\{saleId\}/);
      assert(saleBlock.includes('isValidInventorySale(incoming())'));
      assert(saleBlock.includes('exists(/databases/$(database)/documents/inventoryItems/$(incoming().itemId))'));
      assert(saleBlock.includes('allow update, delete: if false;'));
    },
  },
];

let passed = 0;
for (const scenario of scenarios) {
  scenario.run();
  passed++;
  console.log(`PASS: ${scenario.name}`);
}
console.log(`\nToplam ${passed}/${scenarios.length} Firestore kural ve indeks senaryosu başarıyla doğrulandı.`);

