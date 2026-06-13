import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { UserProfile, JournalEntry, ChatMessage, MemorySegment, AchievementBadge, FutureLetter, InsightItem } from './types';
import { isFirebaseActive, db, auth, signOut, signInWithPopup, GoogleAuthProvider, handleFirestoreError, OperationType } from './firebase';
import { collection, doc, setDoc, getDoc, getDocs, query, orderBy } from 'firebase/firestore';

interface SakhiState {
  isOnboarded: boolean;
  userProfile: UserProfile | null;
  journals: JournalEntry[];
  conversations: ChatMessage[];
  memories: MemorySegment[];
  achievements: AchievementBadge[];
  futureLetters: FutureLetter[];
  insights: InsightItem[];
  isChatLoading: boolean;
  isJournalLoading: boolean;
  isLetterLoading: boolean;
  isInsightLoading: boolean;
  greetingText: string;
  firebaseUser: any | null;
  isAuthLoading: boolean;

  // Actions
  onboardUser: (name: string, examType: any, targetDate: string, dreamGoal: string, stressFactors: string[]) => Promise<void>;
  updateProfile: (profile: Partial<UserProfile>) => Promise<void>;
  addJournalEntry: (content: string, type: 'text' | 'voice', audioBase64?: string) => Promise<JournalEntry | null>;
  sendMessageToSakhi: (text: string) => Promise<void>;
  clearConversation: () => Promise<void>;
  generateFutureLetter: () => Promise<FutureLetter | null>;
  loadHiddenPatterns: () => Promise<void>;
  toggleComfortMode: (active: boolean) => Promise<void>;
  incrementStreak: () => void;
  triggerInitialSync: (userId: string) => Promise<void>;
  signUserOut: () => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  setFirebaseUser: (user: any) => void;
}

// Predefined available Achievements to earn
export const BADGE_DEFINITIONS = [
  { badgeType: 'first_step', title: 'The Covenant', description: 'Begin your journey with Sakhi' },
  { badgeType: 'streak_3', title: 'Trident Grit', description: 'Active for 3 check-in days' },
  { badgeType: 'streak_7', title: 'Saptarishi consistency', description: 'Active for 7 check-in days in a row' },
  { badgeType: 'journal_pioneered', title: 'Uncensored Heart', description: 'Log your first open-ended study journal entry' },
  { badgeType: 'voice_whisperer', title: 'Warm Whispers', description: 'Record a native voice journal entry' },
  { badgeType: 'future_destiny', title: 'Chronicles of IIT', description: 'Generate your first personal Future Self Letter' },
  { badgeType: 'pattern_disposed', title: 'Self-Realized', description: 'Uncover hidden stress triggers using Sakhi Notices' }
];

export const useSakhiStore = create<SakhiState>()(
  persist(
    (set, get) => ({
      isOnboarded: false,
      userProfile: null,
      journals: [],
      conversations: [],
      memories: [],
      achievements: [],
      futureLetters: [],
      insights: [
        {
          id: 'init-notice',
          userId: 'local',
          insightText: "Welcome to Sakhi! I will look out for you. After you log mock test days or study stress, I will highlight hidden triggers here.",
          type: 'notice',
          detectedAt: new Date().toISOString()
        }
      ],
      isChatLoading: false,
      isJournalLoading: false,
      isLetterLoading: false,
      isInsightLoading: false,
      greetingText: "Good day, Warrior 🌅",
      firebaseUser: null,
      isAuthLoading: false,

      setFirebaseUser: (user) => set({ firebaseUser: user }),

      loginWithGoogle: async () => {
        if (!isFirebaseActive || !auth) return;
        set({ isAuthLoading: true });
        try {
          const provider = new GoogleAuthProvider();
          const result = await signInWithPopup(auth, provider);
          set({ firebaseUser: result.user, isAuthLoading: false });
        } catch (error) {
          console.error("Google login failed:", error);
          set({ isAuthLoading: false });
          throw error;
        }
      },

      // Synchronize with Firebase if user is logged in
      triggerInitialSync: async (userId: string) => {
        if (!isFirebaseActive || !db) return;
        try {
          console.log(`Syncing collection sub-resources for live user: ${userId}`);

          // Fetch user profile first to verify onboarding
          let profileDoc;
          try {
            profileDoc = await getDoc(doc(db, 'users', userId));
          } catch (e) {
            handleFirestoreError(e, OperationType.GET, `users/${userId}`);
            return;
          }
          if (profileDoc.exists()) {
            set({ userProfile: profileDoc.data() as UserProfile, isOnboarded: true });
          }

          // Fetch journals
          let journalsSnap;
          try {
            journalsSnap = await getDocs(query(collection(db, 'users', userId, 'journals'), orderBy('createdAt', 'desc')));
          } catch (e) {
            handleFirestoreError(e, OperationType.LIST, `users/${userId}/journals`);
            return;
          }
          const dbJournals = journalsSnap.docs.map(doc => doc.data() as JournalEntry);

          // Fetch achievements
          let achievementsSnap;
          try {
            achievementsSnap = await getDocs(collection(db, 'users', userId, 'achievements'));
          } catch (e) {
            handleFirestoreError(e, OperationType.LIST, `users/${userId}/achievements`);
            return;
          }
          const dbAchievements = achievementsSnap.docs.map(doc => doc.data() as AchievementBadge);

          // Fetch memories
          let memoriesSnap;
          try {
            memoriesSnap = await getDocs(collection(db, 'users', userId, 'memories'));
          } catch (e) {
            handleFirestoreError(e, OperationType.LIST, `users/${userId}/memories`);
            return;
          }
          const dbMemories = memoriesSnap.docs.map(doc => doc.data() as MemorySegment);

          // Fetch insights
          let insightsSnap;
          try {
            insightsSnap = await getDocs(collection(db, 'users', userId, 'insights'));
          } catch (e) {
            handleFirestoreError(e, OperationType.LIST, `users/${userId}/insights`);
            return;
          }
          const dbInsights = insightsSnap.docs.map(doc => doc.data() as InsightItem);

          // Fetch letters
          let lettersSnap;
          try {
            lettersSnap = await getDocs(collection(db, 'users', userId, 'futureLetters'));
          } catch (e) {
            handleFirestoreError(e, OperationType.LIST, `users/${userId}/futureLetters`);
            return;
          }
          const dbLetters = lettersSnap.docs.map(doc => doc.data() as FutureLetter);

          // Fetch conversations
          let conversationsSnap;
          try {
            conversationsSnap = await getDocs(query(collection(db, 'users', userId, 'conversations'), orderBy('timestamp', 'asc')));
          } catch (e) {
            handleFirestoreError(e, OperationType.LIST, `users/${userId}/conversations`);
            return;
          }
          const dbConversations = conversationsSnap.docs.map(doc => doc.data() as ChatMessage);

          set({
            journals: dbJournals.length > 0 ? dbJournals : get().journals,
            achievements: dbAchievements.length > 0 ? dbAchievements : get().achievements,
            memories: dbMemories.length > 0 ? dbMemories : get().memories,
            insights: dbInsights.length > 0 ? dbInsights : get().insights,
            futureLetters: dbLetters.length > 0 ? dbLetters : get().futureLetters,
            conversations: dbConversations.length > 0 ? dbConversations : get().conversations,
          });
        } catch (e) {
          console.error("Firestore initial sync failed:", e);
        }
      },

      signUserOut: async () => {
        if (isFirebaseActive && auth) {
          await signOut(auth);
        }
        set({
          firebaseUser: null,
          isOnboarded: false,
          userProfile: null,
          journals: [],
          conversations: [],
          memories: [],
          achievements: [],
          futureLetters: [],
          insights: []
        });
      },

      onboardUser: async (name, examType, targetDate, dreamGoal, stressFactors) => {
        const userId = auth?.currentUser?.uid || 'local-student';
        const newProfile: UserProfile = {
          userId,
          name,
          examType,
          targetDate,
          dreamGoal,
          stressFactors,
          streak: 1,
          lastCheckInDate: new Date().toISOString().split('T')[0],
          createdAt: new Date().toISOString(),
          comfortMode: false,
        };

        // Award the onboard badge immediately
        const firstBadge: AchievementBadge = {
          id: 'first-step-' + Date.now(),
          userId,
          title: 'The Covenant',
          description: 'Begin your journey with Sakhi',
          badgeType: 'first_step',
          unlockedAt: new Date().toISOString()
        };

        set({
          isOnboarded: true,
          userProfile: newProfile,
          achievements: [firstBadge]
        });

        // Sync with Firebase
        if (isFirebaseActive && db && auth?.currentUser) {
          try {
            await setDoc(doc(db, 'users', userId), newProfile);
          } catch (e) {
            handleFirestoreError(e, OperationType.WRITE, `users/${userId}`);
          }
          try {
            await setDoc(doc(db, 'users', userId, 'achievements', firstBadge.id), firstBadge);
          } catch (e) {
            handleFirestoreError(e, OperationType.WRITE, `users/${userId}/achievements/${firstBadge.id}`);
          }
        }
      },

      updateProfile: async (profile) => {
        const current = get().userProfile;
        if (!current) return;
        const updated = { ...current, ...profile };
        set({ userProfile: updated });

        if (isFirebaseActive && db && auth?.currentUser) {
          try {
            await setDoc(doc(db, 'users', current.userId), updated);
          } catch (e) {
            handleFirestoreError(e, OperationType.WRITE, `users/${current.userId}`);
          }
        }
      },

      incrementStreak: () => {
        const profile = get().userProfile;
        if (!profile) return;
        const today = new Date().toISOString().split('T')[0];

        if (profile.lastCheckInDate === today) return; // already checked in today

        let newStreak = profile.streak;
        if (profile.lastCheckInDate) {
          const lastDate = new Date(profile.lastCheckInDate);
          const diffTime = Math.abs(new Date(today).getTime() - lastDate.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          if (diffDays === 1) {
            newStreak += 1;
          } else if (diffDays > 1) {
            newStreak = 1; // reset streak
          }
        } else {
          newStreak = 1;
        }

        // Check for achievement streak badges
        const earnedBadges = [...get().achievements];
        if (newStreak >= 3 && !earnedBadges.some(a => a.badgeType === 'streak_3')) {
          earnedBadges.push({
            id: 'streak-3-' + Date.now(),
            userId: profile.userId,
            title: 'Trident Grit',
            description: 'Active for 3 check-in days',
            badgeType: 'streak_3',
            unlockedAt: new Date().toISOString()
          });
        }
        if (newStreak >= 7 && !earnedBadges.some(a => a.badgeType === 'streak_7')) {
          earnedBadges.push({
            id: 'streak-7-' + Date.now(),
            userId: profile.userId,
            title: 'Saptarishi consistency',
            description: 'Active for 7 check-in days in a row',
            badgeType: 'streak_7',
            unlockedAt: new Date().toISOString()
          });
        }

        get().updateProfile({
          streak: newStreak,
          lastCheckInDate: today
        });

        set({ achievements: earnedBadges });
      },

      addJournalEntry: async (content, type, audioBase64) => {
        const profile = get().userProfile;
        if (!profile) return null;

        set({ isJournalLoading: true });
        try {
          const response = await fetch('/api/journal/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              content,
              type,
              audioBase64,
              userProfile: profile
            })
          });

          if (!response.ok) throw new Error("Failed to process journal");
          const data = await response.json();

          const newEntry: JournalEntry = {
            id: 'journal-' + Date.now(),
            userId: profile.userId,
            content: data.transcribedContent || content,
            type,
            audioBase64,
            analysis: data.analysis,
            createdAt: new Date().toISOString()
          };

          const updatedJournals = [newEntry, ...get().journals];
          const currentAchievements = [...get().achievements];

          // Auto unlock journaling badges
          if (!currentAchievements.some(b => b.badgeType === 'journal_pioneered')) {
            currentAchievements.push({
              id: 'badge-journal-first-' + Date.now(),
              userId: profile.userId,
              title: 'Uncensored Heart',
              badgeType: 'journal_pioneered',
              description: 'Log your first open-ended study journal entry',
              unlockedAt: new Date().toISOString()
            });
          }
          if (type === 'voice' && !currentAchievements.some(b => b.badgeType === 'voice_whisperer')) {
            currentAchievements.push({
              id: 'badge-voice-first-' + Date.now(),
              userId: profile.userId,
              title: 'Warm Whispers',
              badgeType: 'voice_whisperer',
              description: 'Record a native voice journal entry',
              unlockedAt: new Date().toISOString()
            });
          }

          // Gather memory keywords if we detect positive things or weaknesses
          const newMemories = [...get().memories];
          if (newEntry.analysis.triggers && newEntry.analysis.triggers.length > 0) {
            newEntry.analysis.triggers.forEach((trigger, idx) => {
              if (newMemories.length < 15 && !newMemories.some(m => m.text.toLowerCase().includes(trigger.toLowerCase()))) {
                newMemories.push({
                  id: 'mem-trigger-' + idx + '-' + Date.now(),
                  userId: profile.userId,
                  text: `Struggled with ${trigger} in mock evaluations.`,
                  category: 'weakness',
                  createdAt: new Date().toISOString()
                });
              }
            });
          }

          if (newEntry.analysis.smallWin) {
            newMemories.push({
              id: 'mem-win-' + Date.now(),
              userId: profile.userId,
              text: `${newEntry.analysis.smallWin.title}: ${newEntry.analysis.smallWin.description}`,
              category: 'achievement',
              createdAt: new Date().toISOString()
            });
          }

          // Watchdog alerts/notices from Gemini response
          const updatedInsights = [...get().insights];
          if (newEntry.analysis.burnoutNotice) {
            updatedInsights.push({
              id: 'notice-burnout-' + Date.now(),
              userId: profile.userId,
              insightText: newEntry.analysis.burnoutNotice,
              type: 'burnout_warning',
              detectedAt: new Date().toISOString()
            });
          }

          // Trigger Comfort mode automatically if deep fatigue is recognized
          let comfortToggle = profile.comfortMode;
          if (newEntry.analysis.emotions.some(e => ['burnout', 'exhaustion', 'anxiety', 'panic', 'despair', 'heavy anxiety', 'self-doubt'].includes(e.toLowerCase()))) {
            comfortToggle = true;
          }

          set({
            journals: updatedJournals,
            achievements: currentAchievements,
            memories: newMemories,
            insights: updatedInsights,
            isJournalLoading: false
          });

          // Commit to profile state & comfort mode
          get().updateProfile({ comfortMode: comfortToggle });
          get().incrementStreak();

          // Sync individual records with live Firebase Firestore
          if (isFirebaseActive && db && auth?.currentUser) {
            try {
              await setDoc(doc(db, 'users', profile.userId, 'journals', newEntry.id), newEntry);
            } catch (e) {
              handleFirestoreError(e, OperationType.WRITE, `users/${profile.userId}/journals/${newEntry.id}`);
            }
            for (const ach of currentAchievements) {
              try {
                await setDoc(doc(db, 'users', profile.userId, 'achievements', ach.id), ach);
              } catch (e) {
                handleFirestoreError(e, OperationType.WRITE, `users/${profile.userId}/achievements/${ach.id}`);
              }
            }
            for (const mem of newMemories) {
              try {
                await setDoc(doc(db, 'users', profile.userId, 'memories', mem.id), mem);
              } catch (e) {
                handleFirestoreError(e, OperationType.WRITE, `users/${profile.userId}/memories/${mem.id}`);
              }
            }
            for (const ins of updatedInsights) {
              try {
                await setDoc(doc(db, 'users', profile.userId, 'insights', ins.id), ins);
              } catch (e) {
                handleFirestoreError(e, OperationType.WRITE, `users/${profile.userId}/insights/${ins.id}`);
              }
            }
          }

          return newEntry;

        } catch (error) {
          console.error("Journal submission error:", error);
          set({ isJournalLoading: false });
          return null;
        }
      },

      sendMessageToSakhi: async (text) => {
        const profile = get().userProfile;
        if (!profile) return;

        const userMsg: ChatMessage = {
          id: 'msg-' + Date.now(),
          userId: profile.userId,
          role: 'user',
          message: text,
          timestamp: new Date().toISOString()
        };

        // Append locally first
        const updatedConversations = [...get().conversations, userMsg];
        set({
          conversations: updatedConversations,
          isChatLoading: true
        });

        if (isFirebaseActive && db && auth?.currentUser) {
          try {
            await setDoc(doc(db, 'users', profile.userId, 'conversations', userMsg.id), userMsg);
          } catch (e) {
            handleFirestoreError(e, OperationType.WRITE, `users/${profile.userId}/conversations/${userMsg.id}`);
          }
        }

        try {
          const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              messages: updatedConversations,
              userProfile: profile,
              comfortMode: profile.comfortMode
            })
          });

          if (!response.ok) throw new Error("Failed to get response");
          const data = await response.json();

          const modelMsg: ChatMessage = {
            id: 'msg-model-' + Date.now(),
            userId: profile.userId,
            role: 'model',
            message: data.reply,
            timestamp: new Date().toISOString()
          };

          const finalConversations = [...updatedConversations, modelMsg];
          set({
            conversations: finalConversations,
            isChatLoading: false
          });

          if (isFirebaseActive && db && auth?.currentUser) {
            try {
              await setDoc(doc(db, 'users', profile.userId, 'conversations', modelMsg.id), modelMsg);
            } catch (e) {
              handleFirestoreError(e, OperationType.WRITE, `users/${profile.userId}/conversations/${modelMsg.id}`);
            }
          }

        } catch (error) {
          console.error("Failed chat sending:", error);
          set({ isChatLoading: false });
        }
      },

      clearConversation: async () => {
        const profile = get().userProfile;
        if (!profile) return;
        set({ conversations: [] });

        if (isFirebaseActive && db) {
          try {
            // Delete messages from Firestore if needed, or simply clear client view.
            console.log("Speech log cleared locally.");
          } catch (e) {
            console.error(e);
          }
        }
      },

      generateFutureLetter: async () => {
        const profile = get().userProfile;
        if (!profile) return null;

        set({ isLetterLoading: true });
        try {
          // Compile struggle context from general journals/memories
          const struggleContext = get().journals.slice(0, 3).map(j => j.content).join(", ") 
            || profile.stressFactors.join(", ");
          const recentAcheivements = get().achievements.map(a => a.title).join(", ") 
            || "taking consistent steps towards your dream";

          const response = await fetch('/api/future-letter', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userProfile: profile,
              struggleContext,
              recentAcheivements
            })
          });

          if (!response.ok) throw new Error("Future letter API failed");
          const data = await response.json();

          const newLetter: FutureLetter = {
            id: 'letter-' + Date.now(),
            userId: profile.userId,
            title: data.title,
            letterContent: data.letterContent,
            generatedAt: new Date().toISOString()
          };

          const updatedLetters = [newLetter, ...get().futureLetters];
          const updatedAchievements = [...get().achievements];

          // Unlock future letter badge
          if (!updatedAchievements.some(b => b.badgeType === 'future_destiny')) {
            updatedAchievements.push({
              id: 'badge-future-' + Date.now(),
              userId: profile.userId,
              title: 'Chronicles of IIT',
              description: 'Generate your first personal Future Self Letter',
              badgeType: 'future_destiny',
              unlockedAt: new Date().toISOString()
            });
          }

          set({
            futureLetters: updatedLetters,
            achievements: updatedAchievements,
            isLetterLoading: false
          });

          if (isFirebaseActive && db && auth?.currentUser) {
            try {
              await setDoc(doc(db, 'users', profile.userId, 'futureLetters', newLetter.id), newLetter);
            } catch (e) {
              handleFirestoreError(e, OperationType.WRITE, `users/${profile.userId}/futureLetters/${newLetter.id}`);
            }
            for (const ach of updatedAchievements) {
              try {
                await setDoc(doc(db, 'users', profile.userId, 'achievements', ach.id), ach);
              } catch (e) {
                handleFirestoreError(e, OperationType.WRITE, `users/${profile.userId}/achievements/${ach.id}`);
              }
            }
          }

          return newLetter;

        } catch (error) {
          console.error("Failed to generate future self letter:", error);
          set({ isLetterLoading: false });
          return null;
        }
      },

      loadHiddenPatterns: async () => {
        const profile = get().userProfile;
        if (!profile) return;

        set({ isInsightLoading: true });
        try {
          const response = await fetch('/api/insights/pattern', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              journals: get().journals,
              userProfile: profile
            })
          });

          if (!response.ok) throw new Error("Failed patterns retrieval");
          const data = await response.json();

          const insightsList: InsightItem[] = data.patterns.map((p: any, idx: number) => ({
            id: 'pattern-discovered-' + idx + '-' + Date.now(),
            userId: profile.userId,
            insightText: p.insightText,
            type: p.type,
            detectedAt: new Date().toISOString()
          }));

          const updatedAchievements = [...get().achievements];
          if (insightsList.length > 0 && !updatedAchievements.some(a => a.badgeType === 'pattern_disposed')) {
            updatedAchievements.push({
              id: 'badge-insight-' + Date.now(),
              userId: profile.userId,
              title: 'Self-Realized',
              description: 'Uncover hidden stress triggers using Sakhi Notices',
              badgeType: 'pattern_disposed',
              unlockedAt: new Date().toISOString()
            });
          }

          set({
            insights: insightsList.length > 0 ? insightsList : get().insights,
            achievements: updatedAchievements,
            isInsightLoading: false
          });

          if (isFirebaseActive && db && auth?.currentUser && insightsList.length > 0) {
            for (const ins of insightsList) {
              try {
                await setDoc(doc(db, 'users', profile.userId, 'insights', ins.id), ins);
              } catch (e) {
                handleFirestoreError(e, OperationType.WRITE, `users/${profile.userId}/insights/${ins.id}`);
              }
            }
            for (const ach of updatedAchievements) {
              try {
                await setDoc(doc(db, 'users', profile.userId, 'achievements', ach.id), ach);
              } catch (e) {
                handleFirestoreError(e, OperationType.WRITE, `users/${profile.userId}/achievements/${ach.id}`);
              }
            }
          }

        } catch (error) {
          console.error("Pattern load error:", error);
          set({ isInsightLoading: false });
        }
      },

      toggleComfortMode: async (active) => {
        await get().updateProfile({ comfortMode: active });
      }
    }),
    {
      name: 'sakhi-local-storage-v1', // localstorage persistent key
    }
  )
);
