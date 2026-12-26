import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  PracticeSessionRecord,
  SessionModuleType,
  SessionSubmitPayload,
  UserProfile,
  VocabProgressRecord,
  VocabStatus,
} from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await firebaseSignOut(auth);
}

// --- Defensive Validation & Normalization Helpers ---
const SAFE_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

function clampInt(val: number, min: number, max: number): number {
  return Math.round(clampNumber(val, min, max));
}

function sanitizeId(raw: string, maxLen: number): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, maxLen);
  return cleaned.length > 0 && SAFE_ID_REGEX.test(cleaned) ? cleaned : 'item_1';
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayIso(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + Math.max(0, Math.round(days)));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function createDefaultProfile(user: User): Omit<UserProfile, 'createdAt' | 'updatedAt'> {
  const safeName = (user.displayName || 'Student').trim().slice(0, 80) || 'Student';
  return {
    userId: user.uid,
    displayName: safeName,
    targetScore: 120,
    dailyGoalMinutes: 25,
    estimatedOverall: 95,
    estimatedLiteracy: 95,
    estimatedComprehension: 95,
    estimatedConversation: 90,
    estimatedProduction: 90,
    streakDays: 0,
    lastPracticeDate: '',
    totalSessions: 0,
    totalWordsMastered: 0,
    totalMinutesPracticed: 0,
  };
}

function timestampToIso(value: unknown): string | undefined {
  if (value && typeof value === 'object' && 'toDate' in value) {
    try {
      const ts = value as Timestamp;
      return ts.toDate().toISOString();
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const base = createDefaultProfile(user);
    await setDoc(ref, {
      ...base,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return base;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  userId: string,
  updates: { displayName: string; targetScore: number; dailyGoalMinutes: number }
): Promise<{ displayName: string; targetScore: number; dailyGoalMinutes: number }> {
  const path = `users/${userId}`;
  const safeUpdates = {
    displayName: updates.displayName.trim().slice(0, 80) || 'Student',
    targetScore: clampInt(updates.targetScore, 60, 160),
    dailyGoalMinutes: clampInt(updates.dailyGoalMinutes, 10, 180),
  };
  try {
    await updateDoc(doc(db, 'users', userId), {
      ...safeUpdates,
      updatedAt: serverTimestamp(),
    });
    return safeUpdates;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadVocabProgressMap(
  userId: string
): Promise<Record<string, VocabProgressRecord>> {
  const path = `users/${userId}/vocabProgress`;
  try {
    const q = query(
      collection(db, 'users', userId, 'vocabProgress'),
      where('userId', '==', userId),
      limit(200)
    );
    const snap = await getDocs(q);
    const map: Record<string, VocabProgressRecord> = {};
    snap.forEach((docSnap) => {
      const data = docSnap.data() as VocabProgressRecord;
      map[data.wordId] = data;
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertVocabBookmark(
  userId: string,
  wordId: string,
  saved: boolean,
  existing?: VocabProgressRecord
): Promise<VocabProgressRecord> {
  const safeWordId = sanitizeId(wordId, 64);
  const path = `users/${userId}/vocabProgress/${safeWordId}`;
  const ref = doc(db, 'users', userId, 'vocabProgress', safeWordId);

  try {
    if (existing) {
      await updateDoc(ref, {
        saved,
        updatedAt: serverTimestamp(),
      });
      return { ...existing, saved };
    }
    const record: Omit<VocabProgressRecord, 'createdAt' | 'updatedAt'> = {
      userId,
      wordId: safeWordId,
      status: 'learning',
      saved,
      attempts: 0,
      correctCount: 0,
      intervalDays: 0,
      nextReviewDate: getTodayIso(),
      personalNote: '',
    };
    await setDoc(ref, {
      ...record,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertVocabNote(
  userId: string,
  wordId: string,
  personalNote: string,
  existing?: VocabProgressRecord
): Promise<VocabProgressRecord> {
  const safeWordId = sanitizeId(wordId, 64);
  const safeNote = personalNote.trim().slice(0, 400);
  const path = `users/${userId}/vocabProgress/${safeWordId}`;
  const ref = doc(db, 'users', userId, 'vocabProgress', safeWordId);

  try {
    if (existing) {
      await updateDoc(ref, {
        personalNote: safeNote,
        updatedAt: serverTimestamp(),
      });
      return { ...existing, personalNote: safeNote };
    }
    const record: Omit<VocabProgressRecord, 'createdAt' | 'updatedAt'> = {
      userId,
      wordId: safeWordId,
      status: 'learning',
      saved: true,
      attempts: 0,
      correctCount: 0,
      intervalDays: 0,
      nextReviewDate: getTodayIso(),
      personalNote: safeNote,
    };
    await setDoc(ref, {
      ...record,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function recordVocabReview(
  userId: string,
  wordId: string,
  rating: 'again' | 'good' | 'mastered',
  existing?: VocabProgressRecord,
  currentMasteredTotal?: number
): Promise<{ record: VocabProgressRecord; newMasteredTotal: number | null }> {
  const safeWordId = sanitizeId(wordId, 64);
  const path = `users/${userId}/vocabProgress/${safeWordId}`;
  const ref = doc(db, 'users', userId, 'vocabProgress', safeWordId);

  const prevAttempts = existing ? existing.attempts : 0;
  const prevCorrect = existing ? existing.correctCount : 0;
  const prevInterval = existing ? existing.intervalDays : 0;
  const prevStatus = existing ? existing.status : 'learning';

  const attempts = clampInt(prevAttempts + 1, 0, 10000);
  const isSuccess = rating !== 'again';
  const correctCount = clampInt(isSuccess ? prevCorrect + 1 : prevCorrect, 0, attempts);

  let status: VocabStatus = 'learning';
  let intervalDays = 1;
  if (rating === 'again') {
    status = 'learning';
    intervalDays = 0;
  } else if (rating === 'good') {
    status = prevInterval >= 3 ? 'mastered' : 'reviewing';
    intervalDays = Math.min(30, prevInterval === 0 ? 1 : prevInterval * 2);
  } else {
    status = 'mastered';
    intervalDays = Math.min(60, Math.max(7, prevInterval * 2));
  }

  const nextReviewDate = addDaysIso(intervalDays);

  try {
    let record: VocabProgressRecord;
    if (existing) {
      await updateDoc(ref, {
        status,
        attempts,
        correctCount,
        intervalDays,
        nextReviewDate,
        updatedAt: serverTimestamp(),
      });
      record = {
        ...existing,
        status,
        attempts,
        correctCount,
        intervalDays,
        nextReviewDate,
      };
    } else {
      record = {
        userId,
        wordId: safeWordId,
        status,
        saved: false,
        attempts,
        correctCount,
        intervalDays,
        nextReviewDate,
        personalNote: '',
      };
      await setDoc(ref, {
        ...record,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    let newMasteredTotal: number | null = null;
    if (typeof currentMasteredTotal === 'number') {
      const wasMastered = prevStatus === 'mastered';
      const isNowMastered = status === 'mastered';
      if (wasMastered !== isNowMastered) {
        newMasteredTotal = clampInt(
          currentMasteredTotal + (isNowMastered ? 1 : -1),
          0,
          10000
        );
        await updateDoc(doc(db, 'users', userId), {
          totalWordsMastered: newMasteredTotal,
          updatedAt: serverTimestamp(),
        });
      }
    }

    return { record, newMasteredTotal };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadPracticeSessions(
  userId: string
): Promise<PracticeSessionRecord[]> {
  const path = `users/${userId}/practiceSessions`;
  try {
    const q = query(
      collection(db, 'users', userId, 'practiceSessions'),
      where('userId', '==', userId),
      limit(50)
    );
    const snap = await getDocs(q);
    const rows: PracticeSessionRecord[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as PracticeSessionRecord;
      rows.push({
        ...data,
        createdAtIso: timestampToIso(data.createdAt),
      });
    });
    rows.sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function blendSubscore(current: number, incomingScore: number): number {
  return clampInt(current * 0.72 + incomingScore * 0.28, 10, 160);
}

export function computeUpdatedProfileStats(
  profile: UserProfile,
  moduleType: SessionModuleType,
  detScore: number,
  durationSeconds: number
): Pick<
  UserProfile,
  | 'estimatedOverall'
  | 'estimatedLiteracy'
  | 'estimatedComprehension'
  | 'estimatedConversation'
  | 'estimatedProduction'
  | 'streakDays'
  | 'lastPracticeDate'
  | 'totalSessions'
  | 'totalMinutesPracticed'
> {
  const score = clampInt(detScore, 10, 160);
  let lit = profile.estimatedLiteracy;
  let comp = profile.estimatedComprehension;
  let conv = profile.estimatedConversation;
  let prod = profile.estimatedProduction;

  if (moduleType === 'read_select' || moduleType === 'vocab_quiz') {
    lit = blendSubscore(lit, score);
    comp = blendSubscore(comp, score);
  } else if (moduleType === 'fill_blanks') {
    lit = blendSubscore(lit, score);
    comp = blendSubscore(comp, score);
  } else if (moduleType === 'listen_type') {
    comp = blendSubscore(comp, score);
    conv = blendSubscore(conv, score);
  } else if (moduleType === 'write_photo') {
    lit = blendSubscore(lit, score);
    prod = blendSubscore(prod, score);
  } else if (moduleType === 'speak_prompt') {
    conv = blendSubscore(conv, score);
    prod = blendSubscore(prod, score);
  } else if (moduleType === 'mock_test') {
    lit = blendSubscore(lit, score);
    comp = blendSubscore(comp, score);
    conv = blendSubscore(conv, score);
    prod = blendSubscore(prod, score);
  }

  const estimatedOverall = clampInt(
    Math.round(((lit + comp + conv + prod) / 4) / 5) * 5,
    10,
    160
  );

  const today = getTodayIso();
  const yesterday = getYesterdayIso();
  let streakDays = profile.streakDays;
  if (profile.lastPracticeDate === today) {
    streakDays = Math.max(1, profile.streakDays);
  } else if (profile.lastPracticeDate === yesterday) {
    streakDays = clampInt(profile.streakDays + 1, 1, 3650);
  } else {
    streakDays = 1;
  }

  const minutesAdded = Math.max(1, Math.round(durationSeconds / 60));

  return {
    estimatedOverall,
    estimatedLiteracy: lit,
    estimatedComprehension: comp,
    estimatedConversation: conv,
    estimatedProduction: prod,
    streakDays,
    lastPracticeDate: today,
    totalSessions: clampInt(profile.totalSessions + 1, 0, 100000),
    totalMinutesPracticed: clampInt(profile.totalMinutesPracticed + minutesAdded, 0, 100000),
  };
}

export async function savePracticeSession(
  userId: string,
  profile: UserProfile,
  payload: SessionSubmitPayload
): Promise<{
  session: PracticeSessionRecord;
  profileUpdates: ReturnType<typeof computeUpdatedProfileStats>;
}> {
  const sessionId = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `users/${userId}/practiceSessions/${sessionId}`;

  const safeSession: Omit<PracticeSessionRecord, 'createdAt' | 'createdAtIso'> = {
    userId,
    sessionId,
    moduleType: payload.moduleType,
    promptId: sanitizeId(payload.promptId, 80),
    promptTitle: payload.promptTitle.trim().slice(0, 160) || 'Practice Session',
    detScore: clampInt(payload.detScore, 10, 160),
    accuracyPct: clampInt(payload.accuracyPct, 0, 100),
    durationSeconds: clampInt(payload.durationSeconds, 0, 3600),
    wordCount: clampInt(payload.wordCount, 0, 2000),
    responseText: payload.responseText.slice(0, 3000),
    feedbackSummary: payload.feedbackSummary.slice(0, 1000),
  };

  const profileUpdates = computeUpdatedProfileStats(
    profile,
    safeSession.moduleType,
    safeSession.detScore,
    safeSession.durationSeconds
  );

  try {
    await setDoc(doc(db, 'users', userId, 'practiceSessions', sessionId), {
      ...safeSession,
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'users', userId), {
      ...profileUpdates,
      updatedAt: serverTimestamp(),
    });

    return {
      session: {
        ...safeSession,
        createdAtIso: new Date().toISOString(),
      },
      profileUpdates,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePracticeSession(
  userId: string,
  sessionId: string
): Promise<void> {
  const safeId = sanitizeId(sessionId, 128);
  const path = `users/${userId}/practiceSessions/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'practiceSessions', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
