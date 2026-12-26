import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { X } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MockTestView } from './components/MockTestView';
import { Navbar } from './components/Navbar';
import { OverviewPage } from './components/OverviewPage';
import { PracticeHub } from './components/PracticeHub';
import { ProgressView } from './components/ProgressView';
import { StudyPlansView } from './components/StudyPlansView';
import { VocabularyStudio } from './components/VocabularyStudio';
import {
  auth,
  deletePracticeSession,
  ensureUserProfile,
  getTodayIso,
  loadPracticeSessions,
  loadVocabProgressMap,
  recordVocabReview,
  savePracticeSession,
  signInWithGoogle,
  signOutUser,
  updateUserPreferences,
  upsertVocabBookmark,
  upsertVocabNote,
} from './lib/firebase';
import type {
  AppView,
  PracticeModuleType,
  PracticeSessionRecord,
  SessionSubmitPayload,
  UserProfile,
  VocabProgressRecord,
} from './types';

function AppShell() {
  const [activeView, setActiveView] = useState<AppView>('overview');
  const [practiceModule, setPracticeModule] = useState<PracticeModuleType>('read_select');

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [vocabMap, setVocabMap] = useState<Record<string, VocabProgressRecord>>({});
  const [sessions, setSessions] = useState<PracticeSessionRecord[]>([]);
  const [bannerError, setBannerError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        setAuthLoading(false);
        return;
      }

      try {
        const [loadedProfile, loadedVocab, loadedSessions] = await Promise.all([
          ensureUserProfile(nextUser),
          loadVocabProgressMap(nextUser.uid),
          loadPracticeSessions(nextUser.uid),
        ]);
        setProfile(loadedProfile);
        setVocabMap(loadedVocab);
        setSessions(loadedSessions);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to load your saved study data.';
        setBannerError(
          message.startsWith('{')
            ? 'Could not sync your study profile right now. Please refresh and try again.'
            : message
        );
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const masteredWordsCount = useMemo(
    () => Object.values(vocabMap).filter((item) => item.status === 'mastered').length,
    [vocabMap]
  );

  const handleSignIn = useCallback(async () => {
    setBannerError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was canceled or blocked.';
      setBannerError(msg.includes('popup-closed') ? null : 'Google sign-in could not complete. Please allow popups and try again.');
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setBannerError(null);
    try {
      await signOutUser();
      setVocabMap({});
      setSessions([]);
      setProfile(null);
    } catch {
      setBannerError('Unable to sign out right now. Please try again.');
    }
  }, []);

  const handleStartModule = useCallback((mod: PracticeModuleType) => {
    setPracticeModule(mod);
    setActiveView('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigate = useCallback((view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSaveSession = useCallback(
    async (payload: SessionSubmitPayload) => {
      if (!user || !profile) {
        // Guest session remains in local React memory only
        return;
      }
      try {
        const { session, profileUpdates } = await savePracticeSession(
          user.uid,
          profile,
          payload
        );
        setSessions((prev) => [session, ...prev]);
        setProfile((prev) => (prev ? { ...prev, ...profileUpdates } : prev));
      } catch {
        setBannerError('Could not save this practice session to your account.');
      }
    },
    [user, profile]
  );

  const handleToggleBookmark = useCallback(
    async (wordId: string, saved: boolean) => {
      const existing = vocabMap[wordId];
      if (!user) {
        setVocabMap((prev) => ({
          ...prev,
          [wordId]: existing
            ? { ...existing, saved }
            : {
                userId: 'guest',
                wordId,
                status: 'learning',
                saved,
                attempts: 0,
                correctCount: 0,
                intervalDays: 0,
                nextReviewDate: getTodayIso(),
                personalNote: '',
              },
        }));
        return;
      }
      try {
        const updated = await upsertVocabBookmark(user.uid, wordId, saved, existing);
        setVocabMap((prev) => ({ ...prev, [wordId]: updated }));
      } catch {
        setBannerError('Could not update saved vocabulary word.');
      }
    },
    [user, vocabMap]
  );

  const handleSaveNote = useCallback(
    async (wordId: string, note: string) => {
      const existing = vocabMap[wordId];
      if (!user) {
        setVocabMap((prev) => ({
          ...prev,
          [wordId]: existing
            ? { ...existing, personalNote: note.trim().slice(0, 400) }
            : {
                userId: 'guest',
                wordId,
                status: 'learning',
                saved: true,
                attempts: 0,
                correctCount: 0,
                intervalDays: 0,
                nextReviewDate: getTodayIso(),
                personalNote: note.trim().slice(0, 400),
              },
        }));
        return;
      }
      try {
        const updated = await upsertVocabNote(user.uid, wordId, note, existing);
        setVocabMap((prev) => ({ ...prev, [wordId]: updated }));
      } catch {
        setBannerError('Could not save your vocabulary note.');
      }
    },
    [user, vocabMap]
  );

  const handleReviewWord = useCallback(
    async (wordId: string, rating: 'again' | 'good' | 'mastered') => {
      const existing = vocabMap[wordId];
      if (!user || !profile) {
        const prevAttempts = existing?.attempts || 0;
        const prevCorrect = existing?.correctCount || 0;
        const nextStatus =
          rating === 'mastered' ? 'mastered' : rating === 'good' ? 'reviewing' : 'learning';
        setVocabMap((prev) => ({
          ...prev,
          [wordId]: {
            userId: 'guest',
            wordId,
            status: nextStatus,
            saved: existing?.saved ?? false,
            attempts: prevAttempts + 1,
            correctCount: rating === 'again' ? prevCorrect : prevCorrect + 1,
            intervalDays: rating === 'mastered' ? 7 : rating === 'good' ? 2 : 0,
            nextReviewDate: getTodayIso(),
            personalNote: existing?.personalNote || '',
          },
        }));
        return;
      }
      try {
        const { record, newMasteredTotal } = await recordVocabReview(
          user.uid,
          wordId,
          rating,
          existing,
          profile.totalWordsMastered
        );
        setVocabMap((prev) => ({ ...prev, [wordId]: record }));
        if (newMasteredTotal !== null) {
          setProfile((prev) =>
            prev ? { ...prev, totalWordsMastered: newMasteredTotal } : prev
          );
        }
      } catch {
        setBannerError('Could not record your vocabulary review.');
      }
    },
    [user, profile, vocabMap]
  );

  const handleUpdateGoals = useCallback(
    async (updates: { displayName: string; targetScore: number; dailyGoalMinutes: number }) => {
      if (!user) return;
      try {
        const safe = await updateUserPreferences(user.uid, updates);
        setProfile((prev) => (prev ? { ...prev, ...safe } : prev));
      } catch {
        setBannerError('Could not save your updated study preferences.');
      }
    },
    [user]
  );

  const handleDeleteSession = useCallback(
    async (sessionId: string) => {
      if (!user) return;
      try {
        await deletePracticeSession(user.uid, sessionId);
        setSessions((prev) => prev.filter((s) => s.sessionId !== sessionId));
      } catch {
        setBannerError('Could not remove that session record.');
      }
    },
    [user]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FB] text-slate-900">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        user={user}
        authLoading={authLoading}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      {bannerError && (
        <div
          role="alert"
          className="bg-red-50 border-b border-red-200 px-5 py-3 text-sm text-red-900"
        >
          <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-4">
            <span>{bannerError}</span>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              className="p-1 text-red-700 hover:text-red-900 cursor-pointer"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeView === 'overview' && (
          <OverviewPage
            profile={profile}
            onNavigate={handleNavigate}
            onStartModule={handleStartModule}
          />
        )}
        {activeView === 'practice' && (
          <PracticeHub
            activeModule={practiceModule}
            onSelectModule={setPracticeModule}
            onSaveSession={handleSaveSession}
            isSignedIn={Boolean(user)}
          />
        )}
        {activeView === 'vocabulary' && (
          <VocabularyStudio
            progressMap={vocabMap}
            onToggleBookmark={handleToggleBookmark}
            onSaveNote={handleSaveNote}
            onReviewWord={handleReviewWord}
            onSaveSession={handleSaveSession}
          />
        )}
        {activeView === 'plans' && (
          <StudyPlansView
            onNavigate={handleNavigate}
            onStartModule={handleStartModule}
            onSaveSession={handleSaveSession}
          />
        )}
        {activeView === 'mock-test' && (
          <MockTestView
            onSaveSession={handleSaveSession}
            onOpenProgress={() => handleNavigate('progress')}
          />
        )}
        {activeView === 'progress' && (
          <ProgressView
            userSignedIn={Boolean(user)}
            onSignIn={handleSignIn}
            profile={profile}
            sessions={sessions}
            masteredWordsCount={masteredWordsCount}
            onUpdateGoals={handleUpdateGoals}
            onDeleteSession={handleDeleteSession}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="text-sm font-semibold text-slate-900"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              VerbaPrep
            </span>
            <span aria-hidden="true">·</span>
            <span>Independent preparation studio for the Duolingo English Test</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('practice')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Practice
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('vocabulary')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Vocabulary
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('plans')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Study Plans
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('mock-test')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Mock Test
            </button>
            <span>© {new Date().getFullYear()} VerbaPrep</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
