import React, { useState, useEffect, useRef } from 'react';
import {
  Dumbbell,
  TrendingUp,
  TableProperties,
  CheckCircle2,
  Timer,
  Utensils,
  Play,
  Pause,
  X,
  Sparkles,
  Check,
  FileText,
  Download,
  WifiOff,
  Cloud,
  LogIn,
  LogOut,
  Bell,
  PictureInPicture2,
  Maximize2,
  Sun,
  Moon,
  Smartphone,
  CalendarClock
} from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  doc,
  onSnapshot,
  setDoc,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import {
  auth,
  db,
  signInWithGoogle,
  signOutUser,
  handleFirestoreError,
  OperationType
} from './firebase';
import {
  PROGRAMS,
  INITIAL_WEEKLY_HISTORY,
  ExerciseVariant,
  WeeklyHistoryEntry
} from './data/workoutData';
import { ExerciseCard, LoggedSet } from './components/ExerciseCard';
import { ProgressionView, CompletedSessionRecord } from './components/ProgressionView';
import { ReferencesAndCoachView } from './components/ReferencesAndCoachView';
import {
  NutritionHealthView,
  PersistedNutritionState,
  DEFAULT_NUTRITION_STATE
} from './components/NutritionHealthView';
import { WeeklyReportModal } from './components/WeeklyReportModal';
import { RestTimerModal } from './components/RestTimerModal';
import {
  getOrCreateDeviceId,
  saveStateToDeviceDB,
  loadStateFromDeviceDB
} from './utils/deviceStorage';
import { rolloverNutritionDay, toLocalDateKey } from './utils/nutritionCoach';
import { usePWAInstall, useOnlineStatus } from './utils/usePWA';
import {
  getNotificationPermissionState,
  registerPushServiceWorker,
  subscribeToWebPush,
  requestNotificationAndPushSubscription,
  scheduleBackgroundRestPush,
  cancelBackgroundRestPush,
  sendTestWebPush,
  triggerTimerFinishedNotification,
  createBackgroundTickerWorker,
  isIOSDevice,
  isIOSChrome,
  requestScreenWakeLock,
  releaseScreenWakeLock,
  refreshPushSubscription,
  getIOSAutoShortcutEnabled,
  setIOSAutoShortcutEnabled,
  launchIOSNativeTimer
} from './utils/backgroundTimer';
import {
  WEEKDAYS_FR,
  WeekdayFr,
  computeAdaptedWeeklySchedule,
  getTodayWeekdayFr,
  BodyMeasurementEntry,
  DEFAULT_BODY_MEASUREMENTS
} from './utils/openGymEngine';

type ActiveTab = 'workout' | 'progression' | 'references' | 'nutrition';

interface PersistedAppState {
  activeProgramId: 'pplul' | 'ulul';
  selectedDayIdByProgram: Record<'pplul' | 'ulul', string>;
  selectedVariantBySlot: Record<string, string>;
  loggedSetsByDayAndSlot: Record<string, LoggedSet[]>;
  completedSessions: Record<string, CompletedSessionRecord>;
  weeklyHistoryByBenchmark: Record<string, WeeklyHistoryEntry[]>;
  nutritionState: PersistedNutritionState;
  lastSavedAt: string;
}

const STORAGE_KEY = 'ironpulse_basicfit_kg_v2';

const buildInitialSetsForVariant = (variant: ExerciseVariant): LoggedSet[] => {
  return Array.from({ length: variant.setsCount }, (_, index) => ({
    setNumber: index + 1,
    weight: variant.defaultWeight,
    reps: variant.defaultReps,
    completed: false
  }));
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('workout');
  const [deviceId] = useState<string>(() => getOrCreateDeviceId());
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSInstallModal, setShowIOSInstallModal] = useState(false);
  const [isWeeklyReportOpen, setIsWeeklyReportOpen] = useState(false);

  // Apple iOS 18 Dual Theme (Dark Mode default, persisted in localStorage)
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem('ironpulse_theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('ironpulse_theme', theme);
    } catch {
      // Ignore storage error
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#000000' : '#F2F2F7');
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Firebase Auth & Cloud Sync State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const cloudCreatedAtRef = useRef<Timestamp | null>(null);
  const isApplyingRemoteSnapshotRef = useRef<boolean>(false);
  const hasHydratedRemoteRef = useRef<boolean>(false);

  // Initial synchronous load from localStorage, then hydrated from IndexedDB if needed
  const [appState, setAppState] = useState<PersistedAppState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.activeProgramId && parsed.weeklyHistoryByBenchmark) {
          return {
            ...parsed,
            nutritionState: {
              ...DEFAULT_NUTRITION_STATE,
              ...(parsed.nutritionState || {})
            }
          };
        }
      }
    } catch {
      // Fallback to default state
    }

    return {
      activeProgramId: 'pplul',
      selectedDayIdByProgram: {
        pplul: 'pplul-d1-push',
        ulul: 'ulul-d1-upper-a'
      },
      selectedVariantBySlot: {},
      loggedSetsByDayAndSlot: {},
      completedSessions: {},
      weeklyHistoryByBenchmark: INITIAL_WEEKLY_HISTORY,
      nutritionState: DEFAULT_NUTRITION_STATE,
      lastSavedAt: new Date().toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit'
      })
    };
  });

  // Hydrate from IndexedDB per-device store on mount
  useEffect(() => {
    let mounted = true;
    loadStateFromDeviceDB<PersistedAppState>(STORAGE_KEY).then((stored) => {
      if (mounted && stored && stored.activeProgramId && stored.weeklyHistoryByBenchmark) {
        setAppState({
          ...stored,
          nutritionState: {
            ...DEFAULT_NUTRITION_STATE,
            ...(stored.nutritionState || {})
          }
        });
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Save to both localStorage and IndexedDB on every state change
  useEffect(() => {
    saveStateToDeviceDB(STORAGE_KEY, appState);
  }, [appState]);

  // Clôture nutrition automatique à minuit : archive la journée puis remet à zéro
  // repas cochés, boosters, eau et créatine (vérifié au lancement, au retour au
  // premier plan et chaque minute tant que l'app est ouverte).
  const nutritionTrackingDate = appState.nutritionState?.trackingDate;
  useEffect(() => {
    const runRollover = () => {
      const todayKey = toLocalDateKey();
      setAppState((prev) => {
        const next = rolloverNutritionDay(prev.nutritionState || DEFAULT_NUTRITION_STATE, todayKey);
        return next ? { ...prev, nutritionState: next } : prev;
      });
    };
    runRollover();
    const intervalId = window.setInterval(runRollover, 60_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') runRollover();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [nutritionTrackingDate]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setIsAuthReady(true);
      if (!user) {
        cloudCreatedAtRef.current = null;
        hasHydratedRemoteRef.current = false;
      }
    });
    return () => unsubscribe();
  }, []);

  // Real-time Firestore listener when user is authenticated
  useEffect(() => {
    if (!isAuthReady || !currentUser) return;

    const path = `userWorkouts/${currentUser.uid}`;
    const docRef = doc(db, 'userWorkouts', currentUser.uid);

    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          if (data.createdAt) {
            cloudCreatedAtRef.current = data.createdAt as Timestamp;
          }
          isApplyingRemoteSnapshotRef.current = true;
          hasHydratedRemoteRef.current = true;
          setAppState({
            activeProgramId: data.activeProgramId === 'ulul' ? 'ulul' : 'pplul',
            selectedDayIdByProgram: data.selectedDayIdByProgram || {
              pplul: 'pplul-d1-push',
              ulul: 'ulul-d1-upper-a'
            },
            selectedVariantBySlot: data.selectedVariantBySlot || {},
            loggedSetsByDayAndSlot: data.loggedSetsByDayAndSlot || {},
            completedSessions: data.completedSessions || {},
            weeklyHistoryByBenchmark:
              data.weeklyHistoryByBenchmark || INITIAL_WEEKLY_HISTORY,
            nutritionState: {
              ...DEFAULT_NUTRITION_STATE,
              ...(data.nutritionState || {})
            },
            lastSavedAt:
              typeof data.lastSavedAt === 'string' && data.lastSavedAt.length > 0
                ? data.lastSavedAt
                : new Date().toLocaleTimeString('fr-FR', {
                    hour: '2-digit',
                    minute: '2-digit'
                  })
          });
        } else {
          hasHydratedRemoteRef.current = true;
          const payload = {
            ownerId: currentUser.uid,
            activeProgramId: appState.activeProgramId,
            selectedDayIdByProgram: appState.selectedDayIdByProgram,
            selectedVariantBySlot: appState.selectedVariantBySlot,
            loggedSetsByDayAndSlot: appState.loggedSetsByDayAndSlot,
            completedSessions: appState.completedSessions,
            weeklyHistoryByBenchmark: appState.weeklyHistoryByBenchmark,
            nutritionState: appState.nutritionState || DEFAULT_NUTRITION_STATE,
            lastSavedAt: (appState.lastSavedAt || '12:00').slice(0, 32),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          };
          setDoc(docRef, payload).catch((err) => {
            handleFirestoreError(err, OperationType.CREATE, path);
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );

    return () => unsubscribe();
  }, [isAuthReady, currentUser]);

  // Sync local appState changes to Firestore when authenticated
  useEffect(() => {
    if (!isAuthReady || !currentUser || !hasHydratedRemoteRef.current) return;
    if (isApplyingRemoteSnapshotRef.current) {
      isApplyingRemoteSnapshotRef.current = false;
      return;
    }

    const path = `userWorkouts/${currentUser.uid}`;
    const docRef = doc(db, 'userWorkouts', currentUser.uid);
    const isUpdate = Boolean(cloudCreatedAtRef.current);

    const payload = {
      ownerId: currentUser.uid,
      activeProgramId: appState.activeProgramId,
      selectedDayIdByProgram: appState.selectedDayIdByProgram,
      selectedVariantBySlot: appState.selectedVariantBySlot,
      loggedSetsByDayAndSlot: appState.loggedSetsByDayAndSlot,
      completedSessions: appState.completedSessions,
      weeklyHistoryByBenchmark: appState.weeklyHistoryByBenchmark,
      nutritionState: appState.nutritionState || DEFAULT_NUTRITION_STATE,
      lastSavedAt: (appState.lastSavedAt || '12:00').slice(0, 32),
      createdAt: cloudCreatedAtRef.current ? cloudCreatedAtRef.current : serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    setDoc(docRef, payload).catch((err) => {
      handleFirestoreError(
        err,
        isUpdate ? OperationType.UPDATE : OperationType.CREATE,
        path
      );
    });
  }, [appState, isAuthReady, currentUser]);

  // Out-of-App Background Rest Timer State (Wall-Clock + Service Worker + PiP)
  const [restSecondsLeft, setRestSecondsLeft] = useState<number>(0);
  const [restTotalSeconds, setRestTotalSeconds] = useState<number>(90);
  const [restTimerRunning, setRestTimerRunning] = useState<boolean>(false);
  const [restContextLabel, setRestContextLabel] = useState<string>('');
  const [restFinishedBanner, setRestFinishedBanner] = useState<boolean>(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(
    () => getNotificationPermissionState()
  );
  const [isPiPActive, setIsPiPActive] = useState<boolean>(false);
  const [isRestModalOpen, setIsRestModalOpen] = useState<boolean>(false);
  const [wakeLockActive, setWakeLockActive] = useState<boolean>(false);
  // iPhone : lance automatiquement le vrai minuteur Horloge (raccourci « ReposSalle »)
  // à chaque série validée. Fiable à 100 %, contrairement au Web Push sur iOS.
  const [iosAutoShortcut, setIosAutoShortcut] = useState<boolean>(() => getIOSAutoShortcutEnabled());

  const restEndTimeMsRef = useRef<number | null>(null);
  const restContextLabelRef = useRef<string>('');
  const pipVideoRef = useRef<HTMLVideoElement | null>(null);
  const pipCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [saveToastText, setSaveToastText] = useState<string | null>(null);

  const triggerSaveNotification = (message: string) => {
    setSaveToastText(message);
    window.setTimeout(() => {
      setSaveToastText((current) => (current === message ? null : current));
    }, 2400);
  };

  // Register /sw.js and explicitly request Notification permission at app launch
  useEffect(() => {
    let active = true;
    const initPushArchitecture = async () => {
      await registerPushServiceWorker();
      if (!active) return;

      const currentPerm = getNotificationPermissionState();
      setNotifPermission(currentPerm);

      if (currentPerm === 'default' && typeof window !== 'undefined' && 'Notification' in window) {
        try {
          const requested = await Notification.requestPermission();
          if (!active) return;
          setNotifPermission(requested);
          if (requested === 'granted') {
            await subscribeToWebPush();
          }
        } catch {
          // Some browsers require a user gesture — visible banner button handles that cleanly
        }
      } else if (currentPerm === 'granted') {
        await subscribeToWebPush();
      }
    };

    initPushArchitecture();

    // Au retour au premier plan, on revérifie l'abonnement Push (clé VAPID changée,
    // abonnement révoqué par iOS…) — au plus une fois toutes les 10 minutes.
    let lastRefreshMs = Date.now();
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastRefreshMs < 10 * 60_000) return;
      lastRefreshMs = Date.now();
      refreshPushSubscription().catch(() => {});
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const handleToggleIOSAutoShortcut = () => {
    setIosAutoShortcut((prev) => {
      const next = !prev;
      setIOSAutoShortcutEnabled(next);
      triggerSaveNotification(
        next
          ? 'Minuteur iPhone automatique activé ✓ (raccourci ReposSalle à chaque série)'
          : 'Minuteur iPhone automatique désactivé'
      );
      return next;
    });
  };

  const handleAdjustTimerSeconds = (deltaSec: number) => {
    if (!restEndTimeMsRef.current) return;
    const newEndTime = restEndTimeMsRef.current + deltaSec * 1000;
    const rem = Math.max(1, Math.ceil((newEndTime - Date.now()) / 1000));
    restEndTimeMsRef.current = newEndTime;
    setRestTotalSeconds((prev) => Math.max(rem, prev + deltaSec));
    setRestSecondsLeft(rem);
    try {
      localStorage.setItem(
        'ironpulse_active_rest_timer',
        JSON.stringify({
          endTimeMs: newEndTime,
          totalSec: Math.max(rem, restTotalSeconds + deltaSec),
          label: restContextLabelRef.current
        })
      );
    } catch {
      // Ignore storage error
    }
    if (!(iosAutoShortcut && isIOSDevice())) {
      scheduleBackgroundRestPush(rem, restContextLabelRef.current, deviceId);
    }
    triggerSaveNotification(`${deltaSec > 0 ? '+' : ''}${deltaSec}s`);
  };

  const handleSetPresetTimer = (presetSec: number) => {
    startOutOfAppRestTimer(presetSec, restContextLabel || `Repos ${presetSec}s`);
  };

  const handleSkipRestTimer = () => {
    restEndTimeMsRef.current = null;
    setRestSecondsLeft(0);
    setRestTimerRunning(false);
    setRestFinishedBanner(true);
    try {
      localStorage.removeItem('ironpulse_active_rest_timer');
    } catch {}
    cancelBackgroundRestPush(deviceId);
    setIsRestModalOpen(false);
  };

  const handleToggleWakeLock = async () => {
    if (wakeLockActive) {
      await releaseScreenWakeLock();
      setWakeLockActive(false);
      triggerSaveNotification('Veille écran standard rétablie');
    } else {
      const success = await requestScreenWakeLock();
      if (success) {
        setWakeLockActive(true);
        triggerSaveNotification('Mode Écran Allumé activé ✓ (Ne se verrouille plus)');
      } else {
        triggerSaveNotification('Mode Écran Allumé non supporté par ce navigateur');
      }
    }
  };

  const startOutOfAppRestTimer = (durationSec: number, label: string) => {
    const cleanSec = Math.max(1, Math.round(durationSec));
    const endTimeMs = Date.now() + cleanSec * 1000;

    restEndTimeMsRef.current = endTimeMs;
    restContextLabelRef.current = label;

    setRestTotalSeconds(cleanSec);
    setRestSecondsLeft(cleanSec);
    setRestContextLabel(label);
    setRestTimerRunning(true);
    setRestFinishedBanner(false);

    if (wakeLockActive) {
      requestScreenWakeLock().catch(() => {});
    }

    try {
      localStorage.setItem(
        'ironpulse_active_rest_timer',
        JSON.stringify({ endTimeMs, totalSec: cleanSec, label })
      );
    } catch {
      // Ignore storage error
    }

    // iPhone + option activée : vrai minuteur Horloge, et pas de Web Push en
    // doublon (sinon deux alertes à la fin du repos).
    if (iosAutoShortcut && isIOSDevice()) {
      launchIOSNativeTimer(cleanSec);
      cancelBackgroundRestPush(deviceId);
      return;
    }

    // Schedule reliable server Web Push (with SW TimestampTrigger / local fallback)
    if (getNotificationPermissionState() === 'default') {
      requestNotificationAndPushSubscription().then(({ permission }) => {
        setNotifPermission(permission);
        if (permission === 'granted') {
          scheduleBackgroundRestPush(cleanSec, label, deviceId);
        }
      });
    } else if (getNotificationPermissionState() === 'granted') {
      scheduleBackgroundRestPush(cleanSec, label, deviceId);
    }
  };

  const handleEnableNotifications = async () => {
    if (isIOSChrome()) {
      setShowIOSInstallModal(true);
      triggerSaveNotification('Sur iPhone : ajoute l’app via Safari pour les Web Push');
      return;
    }

    const { permission, subscription } = await requestNotificationAndPushSubscription();
    setNotifPermission(permission);

    if (permission === 'granted') {
      if (restTimerRunning && restSecondsLeft > 0) {
        await scheduleBackgroundRestPush(
          restSecondsLeft,
          restContextLabelRef.current || 'Récupération',
          deviceId
        );
        triggerSaveNotification('Alertes Push programmées sur votre minuteur ✓');
      } else if (subscription) {
        const sent = await sendTestWebPush();
        triggerSaveNotification(
          sent
            ? 'Notifications Push activées ✓ (Test envoyé)'
            : 'Notifications activées ✓'
        );
      } else {
        triggerSaveNotification('Notifications activées ✓ (Mode Service Worker local)');
      }
    } else if (isIOSDevice()) {
      setShowIOSInstallModal(true);
    } else {
      triggerSaveNotification('Autorise les notifications dans les réglages du navigateur');
    }
  };

  // Restore any active timer on app launch / reload
  useEffect(() => {
    try {
      const raw = localStorage.getItem('ironpulse_active_rest_timer');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.endTimeMs) {
        const remainingSec = Math.ceil((parsed.endTimeMs - Date.now()) / 1000);
        if (remainingSec > 0) {
          restEndTimeMsRef.current = parsed.endTimeMs;
          const contextLabel = parsed.label || 'Récupération';
          restContextLabelRef.current = contextLabel;
          setRestTotalSeconds(parsed.totalSec || remainingSec);
          setRestSecondsLeft(remainingSec);
          setRestContextLabel(contextLabel);
          setRestTimerRunning(true);
          if (!(getIOSAutoShortcutEnabled() && isIOSDevice())) {
            scheduleBackgroundRestPush(remainingSec, contextLabel, deviceId);
          }
        } else {
          localStorage.removeItem('ironpulse_active_rest_timer');
        }
      }
    } catch {
      // Ignore
    }
  }, [deviceId]);

  // Wall-clock + Web Worker ticker (syncs cleanly whenever the app returns to foreground)
  useEffect(() => {
    if (!restTimerRunning) return;

    const checkRemainingTime = () => {
      const targetEnd = restEndTimeMsRef.current;
      if (!targetEnd) return;
      const diffMs = targetEnd - Date.now();

      if (diffMs <= 0) {
        restEndTimeMsRef.current = null;
        setRestSecondsLeft(0);
        setRestTimerRunning(false);
        setRestFinishedBanner(true);
        try {
          localStorage.removeItem('ironpulse_active_rest_timer');
        } catch {
          // Ignore
        }
        triggerTimerFinishedNotification(restContextLabelRef.current);
      } else {
        setRestSecondsLeft(Math.ceil(diffMs / 1000));
      }
    };

    const stopWorker = createBackgroundTickerWorker(checkRemainingTime);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkRemainingTime();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      stopWorker();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [restTimerRunning]);

  // Synchronize when timer expires via Service Worker Web Push or local fallback
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    const handleSwMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'REST_TIMER_EXPIRED') {
        restEndTimeMsRef.current = null;
        setRestSecondsLeft(0);
        setRestTimerRunning(false);
        setRestFinishedBanner(true);
        try {
          localStorage.removeItem('ironpulse_active_rest_timer');
        } catch {}
      }
    };
    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    };
  }, []);

  // Update Picture-in-Picture (PiP) Floating Mini-Timer canvas whenever seconds change
  useEffect(() => {
    const canvas = pipCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isDone = restSecondsLeft === 0 && restFinishedBanner;
    ctx.fillStyle = isDone ? '#064E3B' : '#0B0F17';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Border
    ctx.strokeStyle = isDone ? '#10B981' : '#FF6B00';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);

    // Header text
    ctx.fillStyle = isDone ? '#6EE7B7' : '#FF6B00';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      isDone ? '🔥 REPOS TERMINÉ !' : 'IRONPULSE · REPOS',
      canvas.width / 2,
      34
    );

    // Big Countdown Time
    const m = Math.floor(restSecondsLeft / 60);
    const s = restSecondsLeft % 60;
    const timeStr = isDone ? 'GO SÉRIE !' : `${m}:${s < 10 ? '0' : ''}${s}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = isDone ? 'bold 38px sans-serif' : 'bold 56px monospace';
    ctx.fillText(timeStr, canvas.width / 2, 96);

    // Exercise label
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '13px sans-serif';
    const shortLabel = (restContextLabel || 'Chronomètre').slice(0, 28);
    ctx.fillText(shortLabel, canvas.width / 2, 126);

    // Progress bar at bottom
    const pct = restTotalSeconds > 0 ? Math.max(0, restSecondsLeft / restTotalSeconds) : 0;
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(20, 140, canvas.width - 40, 10);
    ctx.fillStyle = isDone ? '#10B981' : '#FF6B00';
    ctx.fillRect(20, 140, (canvas.width - 40) * (isDone ? 1 : pct), 10);
  }, [restSecondsLeft, restFinishedBanner, restContextLabel, restTotalSeconds]);

  const handleTogglePiPTimer = async () => {
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        setIsPiPActive(false);
        return;
      }

      let canvas = pipCanvasRef.current;
      if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.width = 300;
        canvas.height = 164;
        pipCanvasRef.current = canvas;
      }

      let video = pipVideoRef.current;
      if (!video) {
        video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        pipVideoRef.current = video;
      }

      const captureFn = (
        canvas as HTMLCanvasElement & { captureStream?: (fps?: number) => MediaStream }
      ).captureStream;

      if (typeof captureFn === 'function' && !video.srcObject) {
        video.srcObject = captureFn.call(canvas, 15);
      }

      await video.play();
      if ('requestPictureInPicture' in video) {
        await (video as HTMLVideoElement & { requestPictureInPicture: () => Promise<void> }).requestPictureInPicture();
        setIsPiPActive(true);
        video.addEventListener(
          'leavepictureinpicture',
          () => setIsPiPActive(false),
          { once: true }
        );
      } else {
        triggerSaveNotification('Utilise le bouton Notif Tel pour le rappel hors-appli');
      }
    } catch {
      triggerSaveNotification('Active un timer avant d’ouvrir la bulle hors-appli');
    }
  };

  const handleGoogleAuth = async () => {
    try {
      if (currentUser) {
        await signOutUser();
        triggerSaveNotification('Déconnecté du Cloud');
      } else {
        await signInWithGoogle();
        triggerSaveNotification('Synchronisation Cloud activée ✓');
      }
    } catch {
      triggerSaveNotification('Connexion annulée');
    }
  };

  const activeProgram = PROGRAMS[appState.activeProgramId];
  const currentDayId =
    appState.selectedDayIdByProgram[appState.activeProgramId] ||
    activeProgram.days[0].dayId;
  const currentDay =
    activeProgram.days.find((d) => d.dayId === currentDayId) || activeProgram.days[0];

  const getSetsForSlot = (
    dayId: string,
    slotId: string,
    defaultVariant: ExerciseVariant
  ): LoggedSet[] => {
    const key = `${dayId}__${slotId}`;
    return appState.loggedSetsByDayAndSlot[key] || buildInitialSetsForVariant(defaultVariant);
  };

  const handleSelectProgram = (programId: 'pplul' | 'ulul') => {
    setAppState((prev) => ({
      ...prev,
      activeProgramId: programId,
      lastSavedAt: new Date().toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit'
      })
    }));
    triggerSaveNotification(
      programId === 'pplul'
        ? 'Programme PPLUL (5 Jours) activé'
        : 'Programme Double UL (4 Jours) activé'
    );
  };

  const handleSelectDay = (dayId: string) => {
    setAppState((prev) => ({
      ...prev,
      selectedDayIdByProgram: {
        ...prev.selectedDayIdByProgram,
        [prev.activeProgramId]: dayId
      }
    }));
  };

  const handleSelectVariant = (slotId: string, newVariant: ExerciseVariant) => {
    const key = `${currentDay.dayId}__${slotId}`;
    setAppState((prev) => {
      const existingSets =
        prev.loggedSetsByDayAndSlot[key] || buildInitialSetsForVariant(newVariant);

      const updatedSets = existingSets.map((s) =>
        s.completed
          ? s
          : {
              ...s,
              weight: newVariant.defaultWeight,
              reps: newVariant.defaultReps
            }
      );

      return {
        ...prev,
        selectedVariantBySlot: {
          ...prev.selectedVariantBySlot,
          [key]: newVariant.variantId
        },
        loggedSetsByDayAndSlot: {
          ...prev.loggedSetsByDayAndSlot,
          [key]: updatedSets
        },
        lastSavedAt: new Date().toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit'
        })
      };
    });
    triggerSaveNotification(`Variante : ${newVariant.name}`);
  };

  const handleUpdateSet = (
    slotId: string,
    setIndex: number,
    field: 'weight' | 'reps',
    value: number
  ) => {
    const slot = currentDay.slots.find((s) => s.slotId === slotId);
    if (!slot) return;
    const key = `${currentDay.dayId}__${slotId}`;
    const activeVariantId =
      appState.selectedVariantBySlot[key] || slot.variants[0].variantId;
    const activeVariant =
      slot.variants.find((v) => v.variantId === activeVariantId) || slot.variants[0];

    setAppState((prev) => {
      const currentSets =
        prev.loggedSetsByDayAndSlot[key] || buildInitialSetsForVariant(activeVariant);
      const nextSets = currentSets.map((item, idx) => {
        if (idx === setIndex) {
          return { ...item, [field]: value };
        }
        // When updating weight on a set, automatically adapt all following sets
        if (field === 'weight' && idx > setIndex) {
          return { ...item, weight: value };
        }
        return item;
      });

      return {
        ...prev,
        loggedSetsByDayAndSlot: {
          ...prev.loggedSetsByDayAndSlot,
          [key]: nextSets
        },
        lastSavedAt: new Date().toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit'
        })
      };
    });
  };

  const handleToggleSetComplete = (
    slotId: string,
    setIndex: number,
    activeVariant: ExerciseVariant
  ) => {
    const key = `${currentDay.dayId}__${slotId}`;
    const initialSets =
      appState.loggedSetsByDayAndSlot[key] || buildInitialSetsForVariant(activeVariant);
    const targetSet = initialSets[setIndex];
    const willBeCompleted = targetSet ? !targetSet.completed : true;

    if (willBeCompleted) {
      startOutOfAppRestTimer(
        activeVariant.recommendedRestSeconds,
        `${activeVariant.name} — Série ${setIndex + 1}`
      );
    }

    setAppState((prev) => {
      const currentSets =
        prev.loggedSetsByDayAndSlot[key] || buildInitialSetsForVariant(activeVariant);
      const isTargetSetCompleted = currentSets[setIndex]?.completed;
      const nextCompletedVal = !isTargetSetCompleted;

      const nextSets = currentSets.map((item, idx) =>
        idx === setIndex ? { ...item, completed: nextCompletedVal } : item
      );

      const nextLoggedMap = {
        ...prev.loggedSetsByDayAndSlot,
        [key]: nextSets
      };

      const benchmarkId = activeVariant.benchmarkId;
      const existingHistory =
        prev.weeklyHistoryByBenchmark[benchmarkId] ||
        INITIAL_WEEKLY_HISTORY[benchmarkId] ||
        [];

      let nextHistoryForBench = [...existingHistory];
      if (nextCompletedVal && nextHistoryForBench.length > 0) {
        const completedSetsOfSlot = nextSets.filter((s) => s.completed);
        const bestSet = completedSetsOfSlot.reduce(
          (best, cur) => (cur.weight >= best.weight ? cur : best),
          targetSet || currentSets[0]
        );
        const lastIdx = nextHistoryForBench.length - 1;
        nextHistoryForBench[lastIdx] = {
          weekLabel: 'Sem. Actuelle',
          weight: bestSet.weight,
          reps: bestSet.reps,
          isTargetAchieved: bestSet.weight >= activeVariant.defaultWeight
        };
      }

      const allDaySlotsDone =
        !currentDay.isRestDay &&
        currentDay.slots.length > 0 &&
        currentDay.slots.every((s) => {
          const sKey = `${currentDay.dayId}__${s.slotId}`;
          const sList = nextLoggedMap[sKey] || [];
          return sList.length > 0 && sList.every((st) => st.completed);
        });

      const nextCompletedSessions = { ...prev.completedSessions };
      const nextMonthlyDays = {
        ...(prev.nutritionState?.monthlyValidatedDays || {})
      };

      if (allDaySlotsDone && !nextCompletedSessions[currentDay.dayId]) {
        let totalSetsCount = 0;
        let totalVolume = 0;
        currentDay.slots.forEach((s) => {
          const sKey = `${currentDay.dayId}__${s.slotId}`;
          const sList = nextLoggedMap[sKey] || [];
          sList.forEach((st) => {
            if (st.completed) {
              totalSetsCount += 1;
              totalVolume += st.weight * st.reps;
            }
          });
        });

        nextCompletedSessions[currentDay.dayId] = {
          dayId: currentDay.dayId,
          programId: prev.activeProgramId,
          completedAt: new Date().toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit'
          }),
          totalSets: totalSetsCount,
          totalVolumeKg: Math.round(totalVolume)
        };

        // Automatically light up the next available square (1..30) in green
        for (let d = 1; d <= 30; d++) {
          if (!nextMonthlyDays[String(d)]) {
            nextMonthlyDays[String(d)] = {
              dayNumber: d,
              label: `${currentDay.shortLabel} (${currentDay.dayId})`,
              completedAt: new Date().toLocaleDateString('fr-FR', {
                day: '2-digit',
                month: '2-digit'
              })
            };
            break;
          }
        }
      }

      return {
        ...prev,
        loggedSetsByDayAndSlot: nextLoggedMap,
        completedSessions: nextCompletedSessions,
        nutritionState: {
          ...(prev.nutritionState || DEFAULT_NUTRITION_STATE),
          monthlyValidatedDays: nextMonthlyDays
        },
        weeklyHistoryByBenchmark: {
          ...prev.weeklyHistoryByBenchmark,
          [benchmarkId]: nextHistoryForBench
        },
        lastSavedAt: new Date().toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit'
        })
      };
    });

    triggerSaveNotification('Série enregistrée ✓');
  };

  const handleAddSet = (slotId: string, defaultWeight: number, defaultReps: number) => {
    const slot = currentDay.slots.find((s) => s.slotId === slotId);
    if (!slot) return;
    const key = `${currentDay.dayId}__${slotId}`;
    const activeVariantId =
      appState.selectedVariantBySlot[key] || slot.variants[0].variantId;
    const activeVariant =
      slot.variants.find((v) => v.variantId === activeVariantId) || slot.variants[0];

    setAppState((prev) => {
      const currentSets =
        prev.loggedSetsByDayAndSlot[key] || buildInitialSetsForVariant(activeVariant);
      const nextSetNumber = currentSets.length + 1;
      const lastSet = currentSets[currentSets.length - 1];

      return {
        ...prev,
        loggedSetsByDayAndSlot: {
          ...prev.loggedSetsByDayAndSlot,
          [key]: [
            ...currentSets,
            {
              setNumber: nextSetNumber,
              weight: lastSet ? lastSet.weight : defaultWeight,
              reps: lastSet ? lastSet.reps : defaultReps,
              completed: false
            }
          ]
        },
        lastSavedAt: new Date().toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit'
        })
      };
    });
  };

  const handleRemoveSet = (slotId: string) => {
    const slot = currentDay.slots.find((s) => s.slotId === slotId);
    if (!slot) return;
    const key = `${currentDay.dayId}__${slotId}`;
    const activeVariantId =
      appState.selectedVariantBySlot[key] || slot.variants[0].variantId;
    const activeVariant =
      slot.variants.find((v) => v.variantId === activeVariantId) || slot.variants[0];

    setAppState((prev) => {
      const currentSets =
        prev.loggedSetsByDayAndSlot[key] || buildInitialSetsForVariant(activeVariant);
      if (currentSets.length <= 1) return prev;
      const nextSets = currentSets.slice(0, -1);

      return {
        ...prev,
        loggedSetsByDayAndSlot: {
          ...prev.loggedSetsByDayAndSlot,
          [key]: nextSets
        },
        lastSavedAt: new Date().toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit'
        })
      };
    });
    triggerSaveNotification('Série retirée');
  };

  const customWeekdayOverrides =
    appState.nutritionState?.customWeekdayOverrides || {};
  const bodyMeasurements =
    appState.nutritionState?.bodyMeasurements || DEFAULT_BODY_MEASUREMENTS;
  const monthlyValidatedDays =
    appState.nutritionState?.monthlyValidatedDays || {};

  const { adaptedDays, hasAnyShift, coachAdaptationSummary } =
    computeAdaptedWeeklySchedule(
      activeProgram,
      appState.completedSessions,
      customWeekdayOverrides
    );

  const currentAdaptedSlot =
    adaptedDays.find((d) => d.dayPlan.dayId === currentDay.dayId) || adaptedDays[0];

  const handleFinishSession = (
    dayId: string,
    dayTitle: string,
    chosenWeekday?: WeekdayFr
  ) => {
    setAppState((prev) => {
      const alreadyDone = Boolean(prev.completedSessions[dayId]);
      const nextCompleted = { ...prev.completedSessions };
      const targetDay = activeProgram.days.find((d) => d.dayId === dayId);
      const currentOverrides = {
        ...(prev.nutritionState?.customWeekdayOverrides || {})
      };
      const nextMonthlyDays = {
        ...(prev.nutritionState?.monthlyValidatedDays || {})
      };

      if (alreadyDone && !chosenWeekday) {
        delete nextCompleted[dayId];
        // Also uncheck the latest square associated with this dayId if present
        const matchingKey = Object.keys(nextMonthlyDays)
          .reverse()
          .find((k) => nextMonthlyDays[k]?.label.includes(dayId));
        if (matchingKey) {
          delete nextMonthlyDays[matchingKey];
        }
        triggerSaveNotification(`Séance réouverte : ${dayTitle}`);
      } else {
        let totalSets = 0;
        let totalVolume = 0;
        if (targetDay) {
          targetDay.slots.forEach((s) => {
            const sKey = `${dayId}__${s.slotId}`;
            const setsList =
              prev.loggedSetsByDayAndSlot[sKey] || buildInitialSetsForVariant(s.variants[0]);
            setsList.forEach((st) => {
              if (st.completed) {
                totalSets += 1;
                totalVolume += st.weight * st.reps;
              }
            });
          });
        }

        const effectiveChosenDay: WeekdayFr =
          chosenWeekday ||
          currentOverrides[dayId] ||
          prev.completedSessions[dayId]?.actualWeekday ||
          ((targetDay?.weekdayName as WeekdayFr) ?? getTodayWeekdayFr());

        currentOverrides[dayId] = effectiveChosenDay;

        nextCompleted[dayId] = {
          dayId,
          programId: prev.activeProgramId,
          completedAt: new Date().toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: '2-digit'
          }),
          actualWeekday: effectiveChosenDay,
          totalSets,
          totalVolumeKg: Math.round(totalVolume)
        };

        // Light up the next available square (1..30) in green if not already recorded for this session
        const alreadyHasSquare = Object.values(nextMonthlyDays).some((entry) =>
          entry.label.includes(dayId)
        );
        if (!alreadyHasSquare) {
          for (let d = 1; d <= 30; d++) {
            if (!nextMonthlyDays[String(d)]) {
              nextMonthlyDays[String(d)] = {
                dayNumber: d,
                label: `${targetDay?.shortLabel || dayTitle} (${effectiveChosenDay} · ${dayId})`,
                completedAt: new Date().toLocaleDateString('fr-FR', {
                  day: '2-digit',
                  month: '2-digit'
                })
              };
              break;
            }
          }
        }

        const wasDelayed =
          targetDay && effectiveChosenDay !== targetDay.weekdayName;
        triggerSaveNotification(
          wasDelayed
            ? `Validée sur ${effectiveChosenDay} → Carré vert +1 & semaine adaptée ✓`
            : `Séance validée (${effectiveChosenDay}) → Carré vert +1 ✓`
        );
      }

      return {
        ...prev,
        completedSessions: nextCompleted,
        nutritionState: {
          ...(prev.nutritionState || DEFAULT_NUTRITION_STATE),
          customWeekdayOverrides: currentOverrides,
          monthlyValidatedDays: nextMonthlyDays
        },
        lastSavedAt: new Date().toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit'
        })
      };
    });
  };

  const handleToggleMonthlySquare = (dayNumber: number) => {
    setAppState((prev) => {
      const nextMonthly = {
        ...(prev.nutritionState?.monthlyValidatedDays || {})
      };
      const key = String(dayNumber);
      if (nextMonthly[key]) {
        delete nextMonthly[key];
      } else {
        nextMonthly[key] = {
          dayNumber,
          label: `Jour ${dayNumber} validé`,
          completedAt: new Date().toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: '2-digit'
          })
        };
      }
      return {
        ...prev,
        nutritionState: {
          ...(prev.nutritionState || DEFAULT_NUTRITION_STATE),
          monthlyValidatedDays: nextMonthly
        },
        lastSavedAt: new Date().toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit'
        })
      };
    });
    triggerSaveNotification(`Carré J${dayNumber}/30 mis à jour ✓`);
  };

  const handleResetMonthlySquares = () => {
    setAppState((prev) => ({
      ...prev,
      nutritionState: {
        ...(prev.nutritionState || DEFAULT_NUTRITION_STATE),
        monthlyValidatedDays: {}
      },
      lastSavedAt: new Date().toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit'
      })
    }));
    triggerSaveNotification('Grille 30 jours réinitialisée pour un nouveau mois ✓');
  };

  const handleChangeSessionWeekday = (dayId: string, newWeekday: WeekdayFr) => {
    setAppState((prev) => {
      const nextOverrides = {
        ...(prev.nutritionState?.customWeekdayOverrides || {}),
        [dayId]: newWeekday
      };
      const nextCompleted = { ...prev.completedSessions };
      if (nextCompleted[dayId]) {
        nextCompleted[dayId] = {
          ...nextCompleted[dayId],
          actualWeekday: newWeekday
        };
      }
      return {
        ...prev,
        completedSessions: nextCompleted,
        nutritionState: {
          ...(prev.nutritionState || DEFAULT_NUTRITION_STATE),
          customWeekdayOverrides: nextOverrides
        },
        lastSavedAt: new Date().toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit'
        })
      };
    });
    triggerSaveNotification(`Jour adapté → ${newWeekday} (Planning recalculé ✓)`);
  };

  const handleResetCustomWeekdays = () => {
    setAppState((prev) => {
      const nextCompleted = { ...prev.completedSessions };
      Object.keys(nextCompleted).forEach((k) => {
        const dPlan = activeProgram.days.find((d) => d.dayId === k);
        if (dPlan && nextCompleted[k]) {
          nextCompleted[k] = {
            ...nextCompleted[k],
            actualWeekday: dPlan.weekdayName as WeekdayFr
          };
        }
      });
      return {
        ...prev,
        completedSessions: nextCompleted,
        nutritionState: {
          ...(prev.nutritionState || DEFAULT_NUTRITION_STATE),
          customWeekdayOverrides: {}
        },
        lastSavedAt: new Date().toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit'
        })
      };
    });
    triggerSaveNotification('Jours de la semaine réinitialisés par défaut ✓');
  };

  const handleAddBodyMeasurement = (entry: Omit<BodyMeasurementEntry, 'id'>) => {
    setAppState((prev) => {
      const existing =
        prev.nutritionState?.bodyMeasurements || DEFAULT_BODY_MEASUREMENTS;
      const nextList: BodyMeasurementEntry[] = [
        ...existing,
        {
          ...entry,
          id: `meas-${Date.now()}`
        }
      ];
      return {
        ...prev,
        nutritionState: {
          ...(prev.nutritionState || DEFAULT_NUTRITION_STATE),
          bodyMeasurements: nextList
        },
        lastSavedAt: new Date().toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit'
        })
      };
    });
    triggerSaveNotification('Mensurations enregistrées ✓');
  };

  const handleResetCurrentWeek = () => {
    setAppState((prev) => ({
      ...prev,
      completedSessions: {},
      loggedSetsByDayAndSlot: {},
      nutritionState: {
        ...(prev.nutritionState || DEFAULT_NUTRITION_STATE),
        customWeekdayOverrides: {}
      },
      lastSavedAt: new Date().toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit'
      })
    }));
    triggerSaveNotification('Nouvelle semaine initialisée (3 séries par défaut)');
  };

  const handleExportJSONBackup = () => {
    const payload = JSON.stringify({ deviceId, ...appState }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `IronPulse-Memoire-${deviceId}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportJSONBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && parsed.activeProgramId && parsed.weeklyHistoryByBenchmark) {
          setAppState({
            activeProgramId: parsed.activeProgramId,
            selectedDayIdByProgram: parsed.selectedDayIdByProgram || {
              pplul: 'pplul-d1-push',
              ulul: 'ulul-d1-upper-a'
            },
            selectedVariantBySlot: parsed.selectedVariantBySlot || {},
            loggedSetsByDayAndSlot: parsed.loggedSetsByDayAndSlot || {},
            completedSessions: parsed.completedSessions || {},
            weeklyHistoryByBenchmark:
              parsed.weeklyHistoryByBenchmark || INITIAL_WEEKLY_HISTORY,
            nutritionState: {
              ...DEFAULT_NUTRITION_STATE,
              ...(parsed.nutritionState || {})
            },
            lastSavedAt: new Date().toLocaleTimeString('fr-FR', {
              hour: '2-digit',
              minute: '2-digit'
            })
          });
          triggerSaveNotification('Mémoire appareil restaurée ✓');
        }
      } catch {
        triggerSaveNotification('Fichier de sauvegarde invalide');
      }
    };
    reader.readAsText(file);
  };

  const handleUpdateNutritionState = (
    updater: (prev: PersistedNutritionState) => PersistedNutritionState
  ) => {
    setAppState((prev) => ({
      ...prev,
      nutritionState: updater(prev.nutritionState || DEFAULT_NUTRITION_STATE),
      lastSavedAt: new Date().toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit'
      })
    }));
  };

  const totalDaySets = currentDay.slots.reduce((acc, slot) => {
    const key = `${currentDay.dayId}__${slot.slotId}`;
    const vId = appState.selectedVariantBySlot[key] || slot.variants[0].variantId;
    const v = slot.variants.find((item) => item.variantId === vId) || slot.variants[0];
    const sets = getSetsForSlot(currentDay.dayId, slot.slotId, v);
    return acc + sets.length;
  }, 0);

  const completedDaySets = currentDay.slots.reduce((acc, slot) => {
    const key = `${currentDay.dayId}__${slot.slotId}`;
    const vId = appState.selectedVariantBySlot[key] || slot.variants[0].variantId;
    const v = slot.variants.find((item) => item.variantId === vId) || slot.variants[0];
    const sets = getSetsForSlot(currentDay.dayId, slot.slotId, v);
    return acc + sets.filter((s) => s.completed).length;
  }, 0);

  const isCurrentSessionGreen = Boolean(appState.completedSessions[currentDay.dayId]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const sessionProgressRatio =
    totalDaySets > 0 ? Math.min(1, completedDaySets / totalDaySets) : 0;
  const sessionRingCircumference = 2 * Math.PI * 18;
  const sessionRingOffset = sessionRingCircumference * (1 - sessionProgressRatio);

  return (
    <div className="min-h-screen bg-[#F2F2F7] dark:bg-black text-[#1D1D1F] dark:text-[#F5F5F7] pb-24 md:pb-12 transition-colors">
      {/* STRICT 3-ZONE APPLE TRANSLUCENT TOP BAR */}
      <header className="sticky top-0 z-30 h-13 apple-glass border-b border-black/[0.08] dark:border-white/[0.1] px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Zone 1: Clean Apple wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('workout');
          }}
          className="text-[17px] font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] whitespace-nowrap shrink-0 font-display"
        >
          IronPulse
        </a>

        {/* Zone 2: Concise single-line Apple navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-[#6E6E73] dark:text-[#98989D]">
          <button
            onClick={() => setActiveTab('workout')}
            className={`transition-colors whitespace-nowrap shrink-0 py-1.5 ${
              activeTab === 'workout'
                ? 'text-[#007AFF] dark:text-[#0A84FF] font-semibold'
                : 'hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            Séance
          </button>
          <button
            onClick={() => setActiveTab('progression')}
            className={`transition-colors whitespace-nowrap shrink-0 py-1.5 ${
              activeTab === 'progression'
                ? 'text-[#007AFF] dark:text-[#0A84FF] font-semibold'
                : 'hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            Progression
          </button>
          <button
            onClick={() => setActiveTab('references')}
            className={`transition-colors whitespace-nowrap shrink-0 py-1.5 ${
              activeTab === 'references'
                ? 'text-[#007AFF] dark:text-[#0A84FF] font-semibold'
                : 'hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            Repères +1
          </button>
          <button
            onClick={() => setActiveTab('nutrition')}
            className={`transition-colors whitespace-nowrap shrink-0 py-1.5 ${
              activeTab === 'nutrition'
                ? 'text-[#007AFF] dark:text-[#0A84FF] font-semibold'
                : 'hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            Santé &amp; Nutrition
          </button>
        </nav>

        {/* Zone 3: 1 primary Apple action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsWeeklyReportOpen(true)}
            className="min-h-[34px] px-3.5 py-1.5 text-[13px] font-semibold text-white bg-[#007AFF] dark:bg-[#0A84FF] hover:bg-[#0066D6] active:scale-[0.98] rounded-full transition-all whitespace-nowrap shrink-0 shadow-[0_1px_2px_rgba(0,122,255,0.28)]"
          >
            Bilan Hebdo
          </button>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="max-w-6xl mx-auto px-3.5 sm:px-6 pt-5 space-y-5">
        {/* APPLE WORKSPACE CONTROL BAR: Segmented Program Switcher + Utility Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div
              className="grid grid-cols-2 apple-segmented w-full sm:w-auto sm:min-w-[300px]"
              role="tablist"
              aria-label="Choix du programme"
            >
              <button
                role="tab"
                aria-selected={appState.activeProgramId === 'pplul'}
                onClick={() => handleSelectProgram('pplul')}
                className={`min-h-[34px] px-3.5 py-1 rounded-[9px] text-[13px] font-semibold transition-all whitespace-nowrap ${
                  appState.activeProgramId === 'pplul'
                    ? 'apple-segmented-active'
                    : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                }`}
              >
                PPLUL · 5 Jours
              </button>
              <button
                role="tab"
                aria-selected={appState.activeProgramId === 'ulul'}
                onClick={() => handleSelectProgram('ulul')}
                className={`min-h-[34px] px-3.5 py-1 rounded-[9px] text-[13px] font-semibold transition-all whitespace-nowrap ${
                  appState.activeProgramId === 'ulul'
                    ? 'apple-segmented-active'
                    : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                }`}
              >
                ULUL · 4 Jours
              </button>
            </div>

            <div className="text-[12px] text-[#6E6E73] dark:text-[#98989D] flex items-center gap-1.5 px-1">
              <span>{deviceId}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#1D833A] dark:text-[#30D158]">
                {saveToastText ? saveToastText : `Sauvegardé ${appState.lastSavedAt}`}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Quick Web Timer Launcher */}
            <button
              type="button"
              onClick={() => setIsRestModalOpen(true)}
              className="min-h-[34px] px-3 py-1 rounded-full font-medium text-[12px] flex items-center gap-1.5 border bg-white dark:bg-[#1C1C1E] border-black/[0.08] dark:border-white/[0.12] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E] transition-colors whitespace-nowrap"
              title="Ouvrir le minuteur de repos (Web & iOS)"
            >
              <Timer className="w-3.5 h-3.5 text-[#FF9500] dark:text-[#FF9F0A]" />
              <span className="tabular-nums">
                {restSecondsLeft > 0 ? `Repos ${formatTimer(restSecondsLeft)}` : 'Minuteur'}
              </span>
            </button>

            {/* Dark / Light Mode Toggle */}
            <button
              type="button"
              onClick={handleToggleTheme}
              className="min-h-[34px] px-3 py-1 rounded-full font-medium text-[12px] flex items-center gap-1.5 border bg-white dark:bg-[#1C1C1E] border-black/[0.08] dark:border-white/[0.12] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E] transition-colors whitespace-nowrap"
              title={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
              aria-label={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#FF9F0A]" />
                  <span>Mode clair</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#007AFF]" />
                  <span>Mode sombre</span>
                </>
              )}
            </button>

            {/* Notification Push Timer Button */}
            <button
              onClick={handleEnableNotifications}
              className={`min-h-[34px] px-3 py-1 rounded-full font-medium text-[12px] flex items-center gap-1.5 border transition-colors whitespace-nowrap ${
                notifPermission === 'granted'
                  ? 'bg-[#34C759]/12 dark:bg-[#30D158]/16 border-[#34C759]/30 dark:border-[#30D158]/35 text-[#1D833A] dark:text-[#30D158]'
                  : 'bg-white dark:bg-[#1C1C1E] border-black/[0.08] dark:border-white/[0.12] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E]'
              }`}
              title="Recevoir une notification Web Push à la fin du minuteur même lorsque vous utilisez une autre application"
            >
              <Bell
                className={`w-3.5 h-3.5 ${
                  notifPermission === 'granted'
                    ? 'text-[#34C759] dark:text-[#30D158]'
                    : 'text-[#007AFF] dark:text-[#0A84FF]'
                }`}
              />
              <span>{notifPermission === 'granted' ? 'Push actifs' : 'Alertes Push'}</span>
            </button>

            {/* Firebase Cloud Sync Button */}
            <button
              onClick={handleGoogleAuth}
              className={`min-h-[34px] px-3 py-1 rounded-full font-medium text-[12px] flex items-center gap-1.5 border transition-colors whitespace-nowrap ${
                currentUser
                  ? 'bg-[#007AFF]/10 dark:bg-[#0A84FF]/18 border-[#007AFF]/25 dark:border-[#0A84FF]/35 text-[#007AFF] dark:text-[#0A84FF]'
                  : 'bg-white dark:bg-[#1C1C1E] border-black/[0.08] dark:border-white/[0.12] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E]'
              }`}
              title={
                currentUser
                  ? `Synchronisé dans le Cloud (${currentUser.email}) — Cliquer pour déconnecter`
                  : 'Synchroniser mes séances dans le Cloud Google'
              }
            >
              <Cloud className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
              {currentUser ? (
                <>
                  <span>iCloud / Sync ✓</span>
                  <LogOut className="w-3 h-3 opacity-70" />
                </>
              ) : (
                <>
                  <span>Synchroniser</span>
                  <LogIn className="w-3 h-3 opacity-70" />
                </>
              )}
            </button>

            {/* In-App PWA Install Button */}
            {!isInstalled && isInstallable && (
              <button
                onClick={install}
                className="min-h-[34px] px-3 py-1 rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7] hover:bg-black dark:hover:bg-white text-white dark:text-[#1D1D1F] font-medium text-[12px] flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Installer</span>
              </button>
            )}

            {!isInstalled && !isInstallable && isIOS && (
              <button
                onClick={() => setShowIOSInstallModal(true)}
                className="min-h-[34px] px-3 py-1 rounded-full bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] text-[#007AFF] dark:text-[#0A84FF] hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E] font-medium text-[12px] flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Guide iPhone</span>
              </button>
            )}
          </div>
        </div>

        {/* VISIBLE WEB PUSH PERMISSION BANNER WHENEVER NOT GRANTED */}
        {notifPermission !== 'granted' && notifPermission !== 'unsupported' && (
          <div className="bg-white dark:bg-[#1C1C1E] border border-[#007AFF]/30 dark:border-[#0A84FF]/35 rounded-[18px] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_2px_10px_rgba(0,0,0,0.04)] dark:shadow-none">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-[12px] bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Notifications Push du minuteur de repos
                </div>
                <p className="text-[12px] text-[#6E6E73] dark:text-[#98989D] leading-snug">
                  {notifPermission === 'denied'
                    ? 'Les notifications sont bloquées dans votre navigateur. Réactivez-les dans les réglages pour recevoir l’alerte même sur TikTok ou écran verrouillé.'
                    : 'Activez les notifications Push (Service Worker) pour être prévenu à la fin du repos même si une autre app met le navigateur en veille.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleEnableNotifications}
              className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] hover:bg-[#0066D6] text-white text-[12px] font-semibold shrink-0 self-start sm:self-auto transition-colors"
            >
              {notifPermission === 'denied' ? 'Voir les réglages' : 'Activer les notifications'}
            </button>
          </div>
        )}

        {/* OFFLINE BANNER WHEN NO NETWORK IN GYM */}
        {!isOnline && (
          <div className="bg-[#FF9500]/12 dark:bg-[#FF9F0A]/16 border border-[#FF9500]/30 dark:border-[#FF9F0A]/35 rounded-[16px] px-4 py-2.5 flex items-center gap-2.5 text-[13px] text-[#8F4700] dark:text-[#FF9F0A]">
            <WifiOff className="w-4 h-4 text-[#FF9500] dark:text-[#FF9F0A] shrink-0" />
            <span>
              Mode Hors-Connexion actif — Vos séries, animations et charges sont enregistrées localement ({deviceId}).
            </span>
          </div>
        )}

        {/* TAB 1: WORKOUT SESSION VIEW */}
        {activeTab === 'workout' && (
          <div className="space-y-5">
            {/* Apple Calendar-Style Horizontal Day Selector */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between text-[12px] text-[#6E6E73] dark:text-[#98989D] px-1 flex-wrap gap-2">
                <span className="font-semibold uppercase tracking-[0.04em] text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                  Planning de la semaine · {activeProgram.code}
                </span>
                <div className="flex items-center gap-4">
                  {hasAnyShift && (
                    <button
                      onClick={handleResetCustomWeekdays}
                      className="text-[#FF9500] dark:text-[#FF9F0A] hover:text-[#C25E00] font-semibold whitespace-nowrap flex items-center gap-1"
                    >
                      <CalendarClock className="w-3.5 h-3.5" />
                      <span>Rétablir les jours</span>
                    </button>
                  )}
                  <button
                    onClick={() => setActiveTab('progression')}
                    className="text-[#007AFF] dark:text-[#0A84FF] hover:text-[#0066D6] font-semibold whitespace-nowrap"
                  >
                    Voir progression →
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {adaptedDays.map((slot) => {
                  const {
                    dayPlan: day,
                    originalWeekday,
                    effectiveWeekday,
                    wasShifted,
                    isCompleted
                  } = slot;
                  const isSelected = day.dayId === currentDay.dayId;

                  return (
                    <button
                      key={day.dayId}
                      onClick={() => handleSelectDay(day.dayId)}
                      className={`min-h-[64px] p-3 rounded-[16px] border text-left transition-all flex flex-col justify-between ${
                        isSelected
                          ? isCompleted
                            ? 'bg-[#34C759] dark:bg-[#30D158] border-[#2DB84F] dark:border-[#30D158] text-white shadow-[0_4px_14px_rgba(52,199,89,0.28)]'
                            : 'bg-[#007AFF] dark:bg-[#0A84FF] border-[#0066D6] dark:border-[#0A84FF] text-white shadow-[0_4px_14px_rgba(0,122,255,0.28)]'
                          : isCompleted
                          ? 'bg-white dark:bg-[#1C1C1E] border-[#34C759]/45 dark:border-[#30D158]/45 text-[#1D1D1F] dark:text-[#F5F5F7] hover:border-[#34C759] dark:hover:border-[#30D158]'
                          : wasShifted
                          ? 'bg-white dark:bg-[#1C1C1E] border-[#FF9500]/50 dark:border-[#FF9F0A]/50 text-[#1D1D1F] dark:text-[#F5F5F7] hover:border-[#FF9500] dark:hover:border-[#FF9F0A]'
                          : 'bg-white dark:bg-[#1C1C1E] border-black/[0.06] dark:border-white/[0.1] text-[#1D1D1F] dark:text-[#F5F5F7] hover:border-black/[0.14] dark:hover:border-white/[0.2]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 w-full">
                        <span
                          className={`text-[11px] font-semibold uppercase tracking-[0.03em] truncate ${
                            isSelected
                              ? 'text-white/90'
                              : isCompleted
                              ? 'text-[#1D833A] dark:text-[#30D158]'
                              : wasShifted
                              ? 'text-[#C25E00] dark:text-[#FF9F0A]'
                              : 'text-[#6E6E73] dark:text-[#98989D]'
                          }`}
                        >
                          {effectiveWeekday.slice(0, 3)}
                          {wasShifted ? ` (ex ${originalWeekday.slice(0, 3)})` : ''}
                        </span>
                        {isCompleted ? (
                          <span
                            className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-white text-[#1D833A]'
                                : 'bg-[#34C759] dark:bg-[#30D158] text-white'
                            }`}
                          >
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        ) : day.isRestDay ? (
                          <span
                            className={`text-[10px] font-medium ${
                              isSelected ? 'text-white/80' : 'text-[#86868B] dark:text-[#8E8E93]'
                            }`}
                          >
                            Repos
                          </span>
                        ) : null}
                      </div>
                      <div
                        className={`font-semibold text-[13px] mt-1 truncate ${
                          isSelected ? 'text-white' : 'text-[#1D1D1F] dark:text-[#F5F5F7]'
                        }`}
                      >
                        {day.shortLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Dynamic Adaptation Info Banner when user shifted a workout day */}
            {hasAnyShift && (
              <div className="bg-white dark:bg-[#1C1C1E] border border-[#FF9500]/35 dark:border-[#FF9F0A]/40 rounded-[16px] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-[13px] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-[0_2px_8px_rgba(0,0,0,0.03)] dark:shadow-none">
                <div className="flex items-center gap-2.5">
                  <CalendarClock className="w-4 h-4 text-[#FF9500] dark:text-[#FF9F0A] shrink-0" />
                  <span>{coachAdaptationSummary}</span>
                </div>
                <button
                  type="button"
                  onClick={handleResetCustomWeekdays}
                  className="px-3 py-1.5 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] text-[12px] font-semibold shrink-0 self-start sm:self-auto transition-colors"
                >
                  Réinitialiser les jours
                </button>
              </div>
            )}

            {/* Apple Health Large-Title Session Header Card with Activity Progress Ring */}
            <section
              className={`apple-card p-5 sm:p-6 transition-colors ${
                isCurrentSessionGreen ? 'ring-1 ring-[#34C759]/45 dark:ring-[#30D158]/50' : ''
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#6E6E73] dark:text-[#98989D] font-medium">
                    <span className="font-semibold text-[#007AFF] dark:text-[#0A84FF]">{activeProgram.code}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#1D1D1F] dark:text-[#F5F5F7] font-semibold">
                      {currentAdaptedSlot?.effectiveWeekday || currentDay.weekdayName}
                    </span>
                    {currentAdaptedSlot?.wasShifted && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#C25E00] dark:text-[#FF9F0A] font-semibold">
                          Adapté (prévu {currentDay.weekdayName})
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{currentDay.focusTags.join(' · ')}</span>
                    {!currentDay.isRestDay && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">~{currentDay.estimatedMinutes} min</span>
                      </>
                    )}
                  </div>

                  <h1 className="text-[24px] sm:text-[28px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] leading-tight tracking-[-0.025em]">
                    {currentDay.title}
                  </h1>
                  <p className="text-[14px] text-[#6E6E73] dark:text-[#98989D] max-w-2xl">
                    {currentDay.subtitle}
                  </p>
                </div>

                {!currentDay.isRestDay && (
                  <div className="flex flex-col sm:flex-row lg:items-center justify-between gap-3.5 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-black/[0.06] dark:border-white/[0.08]">
                    {/* Apple Fitness Activity Progress Ring */}
                    <div className="flex items-center gap-3">
                      <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
                        <svg className="w-full h-full -rotate-90" viewBox="0 0 44 44">
                          <circle
                            cx="22"
                            cy="22"
                            r="18"
                            fill="transparent"
                            stroke="rgba(52, 199, 89, 0.2)"
                            strokeWidth="4.5"
                          />
                          <circle
                            cx="22"
                            cy="22"
                            r="18"
                            fill="transparent"
                            stroke={isCurrentSessionGreen ? '#30D158' : '#0A84FF'}
                            strokeWidth="4.5"
                            strokeDasharray={sessionRingCircumference}
                            strokeDashoffset={sessionRingOffset}
                            strokeLinecap="round"
                            className="transition-all duration-300"
                          />
                        </svg>
                        <span className="absolute text-[11px] font-bold font-mono text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">
                          {Math.round(sessionProgressRatio * 100)}%
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D] block">
                          Séries validées
                        </span>
                        <span className="font-mono text-[15px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">
                          {completedDaySets}/{totalDaySets}
                        </span>
                      </div>
                    </div>

                    {/* Day Picker ("Fait quel jour ?") */}
                    <div className="flex items-center gap-2 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[14px] px-3 py-2">
                      <CalendarClock className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF] shrink-0" />
                      <div className="flex flex-col">
                        <label
                          htmlFor="session-actual-weekday"
                          className="text-[10px] text-[#6E6E73] dark:text-[#98989D] font-medium leading-none"
                        >
                          Jour effectué
                        </label>
                        <div className="flex items-center gap-2 mt-1">
                          <select
                            id="session-actual-weekday"
                            value={
                              currentAdaptedSlot?.effectiveWeekday ||
                              (currentDay.weekdayName as WeekdayFr)
                            }
                            onChange={(e) =>
                              handleChangeSessionWeekday(
                                currentDay.dayId,
                                e.target.value as WeekdayFr
                              )
                            }
                            className="bg-transparent text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none cursor-pointer"
                          >
                            {WEEKDAYS_FR.map((wk) => (
                              <option
                                key={wk}
                                value={wk}
                                className="bg-white dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7]"
                              >
                                {wk}{' '}
                                {wk === currentDay.weekdayName ? '(Prévu)' : '(Décalé)'}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              const todayFr = getTodayWeekdayFr();
                              handleFinishSession(
                                currentDay.dayId,
                                currentDay.title,
                                todayFr
                              );
                            }}
                            className="px-2 py-0.5 rounded-full bg-white dark:bg-[#1C1C1E] text-[#007AFF] dark:text-[#0A84FF] hover:bg-[#007AFF] dark:hover:bg-[#0A84FF] hover:text-white dark:hover:text-white text-[11px] font-semibold shadow-2xs transition-colors whitespace-nowrap"
                            title={`Valider cette séance sur aujourd'hui (${getTodayWeekdayFr()}) et adapter le reste de la semaine`}
                          >
                            Aujourd&apos;hui
                          </button>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleFinishSession(
                          currentDay.dayId,
                          currentDay.title,
                          isCurrentSessionGreen
                            ? undefined
                            : currentAdaptedSlot?.effectiveWeekday ||
                                (currentDay.weekdayName as WeekdayFr)
                        )
                      }
                      className={`min-h-[44px] px-5 py-2.5 rounded-full font-semibold text-[14px] flex items-center justify-center gap-2 transition-all active:scale-[0.98] whitespace-nowrap ${
                        isCurrentSessionGreen
                          ? 'bg-[#34C759] dark:bg-[#30D158] text-white shadow-[0_3px_12px_rgba(52,199,89,0.3)]'
                          : 'bg-[#007AFF] dark:bg-[#0A84FF] hover:bg-[#0066D6] text-white shadow-[0_3px_12px_rgba(0,122,255,0.28)]'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {isCurrentSessionGreen
                          ? `Séance validée (${
                              currentAdaptedSlot?.effectiveWeekday || currentDay.weekdayName
                            })`
                          : `Valider (${
                              currentAdaptedSlot?.effectiveWeekday || currentDay.weekdayName
                            })`}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* Exercise Cards Grid or Rest Day Card */}
            {currentDay.isRestDay ? (
              <div className="apple-card p-8 text-center max-w-xl mx-auto my-4 space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-[#34C759]/12 dark:bg-[#30D158]/20 text-[#34C759] dark:text-[#30D158] flex items-center justify-center mx-auto">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-[20px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    Journée de Récupération ({currentAdaptedSlot?.effectiveWeekday || currentDay.weekdayName})
                  </h2>
                  <p className="text-[14px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
                    La surcharge progressive (+1 cran) se construit pendant le repos. Profitez de cette journée sans salle pour récupérer et viser 7 à 8 heures de sommeil.
                  </p>
                </div>
                <div className="pt-2 flex justify-center gap-2.5 flex-wrap">
                  <button
                    onClick={() => setActiveTab('progression')}
                    className="min-h-[42px] px-4 py-2 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors"
                  >
                    Récupération &amp; Courbes
                  </button>
                  <button
                    onClick={() => setActiveTab('nutrition')}
                    className="min-h-[42px] px-4 py-2 rounded-full bg-[#34C759] dark:bg-[#30D158] hover:bg-[#2DB84F] text-white text-[13px] font-semibold transition-colors"
                  >
                    Nutrition (Jour Repos)
                  </button>
                  <button
                    onClick={() => setIsWeeklyReportOpen(true)}
                    className="min-h-[42px] px-4 py-2 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] hover:bg-[#0066D6] text-white text-[13px] font-semibold transition-colors"
                  >
                    Bilan Hebdo
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                {currentDay.slots.map((slot) => {
                  const slotKey = `${currentDay.dayId}__${slot.slotId}`;
                  const selectedVariantId =
                    appState.selectedVariantBySlot[slotKey] || slot.variants[0].variantId;
                  const activeVariant =
                    slot.variants.find((v) => v.variantId === selectedVariantId) ||
                    slot.variants[0];
                  const sets = getSetsForSlot(
                    currentDay.dayId,
                    slot.slotId,
                    activeVariant
                  );
                  const weeklyHistory =
                    appState.weeklyHistoryByBenchmark[activeVariant.benchmarkId] ||
                    INITIAL_WEEKLY_HISTORY[activeVariant.benchmarkId] ||
                    [];

                  return (
                    <ExerciseCard
                      key={slot.slotId}
                      slot={slot}
                      selectedVariantId={selectedVariantId}
                      sets={sets}
                      weeklyHistory={weeklyHistory}
                      onSelectVariant={handleSelectVariant}
                      onUpdateSet={handleUpdateSet}
                      onToggleSetComplete={handleToggleSetComplete}
                      onAddSet={handleAddSet}
                      onRemoveSet={handleRemoveSet}
                    />
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PROGRESSION, DYNAMIC SCHEDULE & OPENGYM RECOVERY VIEW */}
        {activeTab === 'progression' && (
          <ProgressionView
            activeProgram={activeProgram}
            completedSessions={appState.completedSessions}
            customWeekdayOverrides={customWeekdayOverrides}
            monthlyValidatedDays={monthlyValidatedDays}
            weeklyHistoryByBenchmark={appState.weeklyHistoryByBenchmark}
            bodyMeasurements={bodyMeasurements}
            onToggleDayCompletedManual={handleFinishSession}
            onToggleMonthlySquare={handleToggleMonthlySquare}
            onResetMonthlySquares={handleResetMonthlySquares}
            onChangeSessionWeekday={handleChangeSessionWeekday}
            onResetCustomWeekdays={handleResetCustomWeekdays}
            onAddBodyMeasurement={handleAddBodyMeasurement}
            onJumpToWorkoutDay={(dayId) => {
              handleSelectDay(dayId);
              setActiveTab('workout');
            }}
            onResetCurrentWeekCheckboxes={handleResetCurrentWeek}
            onOpenWeeklyReport={() => setIsWeeklyReportOpen(true)}
          />
        )}

        {/* TAB 3: BENCHMARK REFERENCES (+1 CRAN) & COACH COMPARATOR */}
        {activeTab === 'references' && (
          <ReferencesAndCoachView
            activeProgramId={appState.activeProgramId}
            weeklyHistoryByBenchmark={appState.weeklyHistoryByBenchmark}
            onSelectProgram={(progId) => {
              handleSelectProgram(progId);
              setActiveTab('workout');
            }}
          />
        )}

        {/* TAB 4: SANTÉ & NUTRITIONNISTE SPORTIF (< 50 € / SEMAINE) */}
        {activeTab === 'nutrition' && (
          <NutritionHealthView
            isCurrentWorkoutDayRest={currentDay.isRestDay}
            currentWorkoutDayTitle={`${currentDay.weekdayName} · ${currentDay.shortLabel}`}
            nutritionState={appState.nutritionState || DEFAULT_NUTRITION_STATE}
            onUpdateNutritionState={handleUpdateNutritionState}
          />
        )}
      </main>

      {/* APPLE DYNAMIC ISLAND / LIVE ACTIVITY FLOATING REST TIMER CAPSULE */}
      {(restSecondsLeft > 0 || restContextLabel || restFinishedBanner) && (
        <div
          className={`fixed bottom-[76px] md:bottom-5 left-3 right-3 z-40 max-w-xl mx-auto backdrop-blur-2xl border rounded-[24px] px-3.5 py-2.5 shadow-[0_14px_36px_rgba(0,0,0,0.22)] transition-colors ${
            restFinishedBanner && restSecondsLeft === 0
              ? 'bg-[#1D833A]/95 border-[#34C759]/60 text-white'
              : 'bg-[#1C1C1E]/95 border-white/12 text-white'
          }`}
        >
          <div className="flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => setIsRestModalOpen(true)}
              className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-90 transition-opacity cursor-pointer group"
              title="Ouvrir le minuteur plein écran"
            >
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
                  restFinishedBanner && restSecondsLeft === 0
                    ? 'bg-white text-[#1D833A]'
                    : 'bg-[#FF9500]/20 text-[#FF9500]'
                }`}
              >
                <Timer className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[16px] font-bold text-white leading-none tabular-nums">
                    {restSecondsLeft > 0
                      ? formatTimer(restSecondsLeft)
                      : 'Repos terminé'}
                  </span>
                  <span className="text-[11px] font-medium text-white/70 flex items-center gap-0.5">
                    <Maximize2 className="w-3 h-3" />
                    <span className="hidden sm:inline">Agrandir</span>
                  </span>
                  {wakeLockActive && (
                    <span className="text-[10px] text-[#FFD60A] hidden sm:inline">
                      · Écran actif
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-white/70 truncate mt-0.5">
                  {restContextLabel || 'Minuteur de repos'}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              {[60, 90, 120].map((preset) => (
                <button
                  key={preset}
                  onClick={() =>
                    startOutOfAppRestTimer(
                      preset,
                      restContextLabel || `Repos ${preset}s`
                    )
                  }
                  className="hidden sm:flex min-h-[32px] px-2.5 rounded-full bg-white/10 hover:bg-white/20 font-mono text-[11px] font-semibold text-white items-center justify-center transition-colors"
                >
                  {preset}s
                </button>
              ))}

              {/* Out-of-App Floating PiP Button */}
              <button
                onClick={handleTogglePiPTimer}
                className={`min-h-[34px] px-2.5 rounded-full text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                  isPiPActive
                    ? 'bg-[#34C759] text-white'
                    : 'bg-white/12 hover:bg-white/20 text-white'
                }`}
                title="Ouvrir le minuteur flottant hors de l'application (Picture-in-Picture)"
              >
                <PictureInPicture2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">PiP</span>
              </button>

              {/* Wake lock quick toggle */}
              <button
                onClick={handleToggleWakeLock}
                className={`min-h-[34px] min-w-[34px] rounded-full flex items-center justify-center transition-colors ${
                  wakeLockActive
                    ? 'bg-[#FF9500] text-white'
                    : 'bg-white/12 hover:bg-white/20 text-white/80'
                }`}
                title="Garder l'écran allumé"
                aria-label="Garder l'écran allumé"
              >
                <Sun className="w-3.5 h-3.5" />
              </button>

              {notifPermission !== 'granted' && (
                <button
                  onClick={handleEnableNotifications}
                  className="min-h-[34px] min-w-[34px] rounded-full bg-white/12 hover:bg-white/20 text-[#FF9500] flex items-center justify-center transition-colors"
                  title="Activer la notification à la fin du timer"
                  aria-label="Activer les notifications"
                >
                  <Bell className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                onClick={() => {
                  if (restTimerRunning) {
                    setRestTimerRunning(false);
                    restEndTimeMsRef.current = null;
                    cancelBackgroundRestPush(deviceId);
                  } else if (restSecondsLeft > 0) {
                    startOutOfAppRestTimer(
                      restSecondsLeft,
                      restContextLabel || 'Chronomètre'
                    );
                  } else {
                    startOutOfAppRestTimer(90, restContextLabel || 'Chronomètre 90s');
                  }
                }}
                className="min-h-[34px] min-w-[34px] rounded-full bg-[#007AFF] dark:bg-[#0A84FF] hover:bg-[#0066D6] text-white flex items-center justify-center transition-colors"
                aria-label={restTimerRunning ? 'Pause' : 'Reprendre'}
              >
                {restTimerRunning ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
              </button>

              <button
                onClick={() => {
                  restEndTimeMsRef.current = null;
                  setRestSecondsLeft(0);
                  setRestTimerRunning(false);
                  setRestContextLabel('');
                  setRestFinishedBanner(false);
                  try {
                    localStorage.removeItem('ironpulse_active_rest_timer');
                  } catch {
                    // Ignore
                  }
                  cancelBackgroundRestPush(deviceId);
                }}
                className="min-h-[34px] min-w-[34px] rounded-full bg-white/12 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors"
                aria-label="Fermer le chronomètre"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Native iOS Shortcuts Timer Action Row */}
          {(() => {
            const iosDurationSec = Math.max(
              1,
              Math.round(restSecondsLeft > 0 ? restSecondsLeft : restTotalSeconds || 90)
            );
            const iosShortcutHref = `shortcuts://run-shortcut?name=ReposSalle&input=text&text=${iosDurationSec}`;
            return (
              <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                <span className="text-[11px] text-white/70 truncate">
                  Raccourci iPhone natif (ReposSalle)
                </span>
                <a
                  href={iosShortcutHref}
                  className="min-h-[32px] px-3 py-1 rounded-full bg-[#FF9F0A] hover:bg-[#FFB340] text-[#1C1C1E] font-semibold text-[11px] flex items-center gap-1.5 shrink-0 transition-colors whitespace-nowrap"
                  title={`Ouvrir shortcuts://run-shortcut?name=ReposSalle&input=text&text=${iosDurationSec}`}
                >
                  <Smartphone className="w-3.5 h-3.5 shrink-0" />
                  <span>Lancer le minuteur iOS ({iosDurationSec}s)</span>
                </a>
              </div>
            );
          })()}
        </div>
      )}

      {/* AUTHENTIC iOS FROSTED BOTTOM TAB BAR */}
      <nav
        aria-label="Navigation principale mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[64px] apple-glass border-t border-black/[0.08] dark:border-white/[0.1] grid grid-cols-5 items-center px-1 pb-1"
      >
        <button
          onClick={() => setActiveTab('workout')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
            activeTab === 'workout'
              ? 'text-[#007AFF] dark:text-[#0A84FF]'
              : 'text-[#86868B] dark:text-[#8E8E93]'
          }`}
        >
          <Dumbbell className="w-5 h-5" />
          <span className="text-[10px] font-medium">Séance</span>
        </button>

        <button
          onClick={() => setActiveTab('progression')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
            activeTab === 'progression'
              ? 'text-[#007AFF] dark:text-[#0A84FF]'
              : 'text-[#86868B] dark:text-[#8E8E93]'
          }`}
        >
          <TrendingUp className="w-5 h-5" />
          <span className="text-[10px] font-medium">Progrès</span>
        </button>

        <button
          onClick={() => setActiveTab('references')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
            activeTab === 'references'
              ? 'text-[#007AFF] dark:text-[#0A84FF]'
              : 'text-[#86868B] dark:text-[#8E8E93]'
          }`}
        >
          <TableProperties className="w-5 h-5" />
          <span className="text-[10px] font-medium">Repères</span>
        </button>

        <button
          onClick={() => setActiveTab('nutrition')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
            activeTab === 'nutrition'
              ? 'text-[#007AFF] dark:text-[#0A84FF]'
              : 'text-[#86868B] dark:text-[#8E8E93]'
          }`}
        >
          <Utensils className="w-5 h-5" />
          <span className="text-[10px] font-medium">Santé</span>
        </button>

        <button
          onClick={() => setIsWeeklyReportOpen(true)}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[#86868B] dark:text-[#8E8E93] hover:text-[#007AFF] dark:hover:text-[#0A84FF] transition-colors"
        >
          <FileText className="w-5 h-5" />
          <span className="text-[10px] font-medium">Bilan</span>
        </button>
      </nav>

      {/* iOS SHEET MODAL: Safari & Web Push Minuteur Guide */}
      {showIOSInstallModal && (
        <div
          className="fixed inset-0 z-50 bg-black/45 dark:bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowIOSInstallModal(false)}
        >
          <div
            className="bg-white dark:bg-[#1C1C1E] border-t sm:border border-black/[0.06] dark:border-white/[0.1] rounded-t-[28px] sm:rounded-[24px] p-5 sm:p-6 max-w-md w-full space-y-4 shadow-[0_24px_60px_rgba(0,0,0,0.22)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.65)] text-left"
            onClick={(e) => e.stopPropagation()}
          >
            {/* iOS Grab Handle */}
            <div className="w-10 h-1 bg-black/15 dark:bg-white/25 rounded-full mx-auto sm:hidden -mt-1 mb-1" />

            <div className="flex items-start justify-between gap-3 pb-3 border-b border-black/[0.07] dark:border-white/[0.08]">
              <div>
                <h3 className="text-[18px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Web Push &amp; Alertes sur iPhone
                </h3>
                <span className="text-[12px] text-[#6E6E73] dark:text-[#98989D]">
                  {isIOSChrome()
                    ? 'Navigateur détecté : Chrome iOS'
                    : 'Appareil détecté : Apple iPhone (iOS)'}
                </span>
              </div>
              <button
                onClick={() => setShowIOSInstallModal(false)}
                className="w-8 h-8 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] flex items-center justify-center shrink-0 transition-colors"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOSChrome() && (
              <div className="bg-[#FF9500]/10 dark:bg-[#FF9F0A]/14 border border-[#FF9500]/25 dark:border-[#FF9F0A]/30 rounded-[14px] p-3 space-y-1">
                <div className="font-semibold text-[13px] text-[#8F4700] dark:text-[#FF9F0A]">
                  Notifications Push sur iOS (Safari requis)
                </div>
                <p className="text-[12px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
                  Apple réserve les notifications Web Push en arrière-plan (même si vous ouvrez TikTok ou verrouillez l’écran) aux apps ajoutées à l’écran d’accueil depuis Safari.
                </p>
              </div>
            )}

            <div className="space-y-2.5 text-[13px] text-[#1D1D1F] dark:text-[#F5F5F7]">
              <div className="bg-[#007AFF]/8 dark:bg-[#0A84FF]/14 border border-[#007AFF]/20 dark:border-[#0A84FF]/30 rounded-[16px] p-3.5 space-y-1">
                <div className="font-semibold text-[#007AFF] dark:text-[#0A84FF]">
                  1. Activer les Web Push natives sur iPhone
                </div>
                <ol className="text-[12px] text-[#6E6E73] dark:text-[#98989D] list-decimal list-inside space-y-1">
                  <li>Ouvrez IronPulse dans <strong className="text-[#1D1D1F] dark:text-[#F5F5F7]">Safari</strong></li>
                  <li>Touchez le bouton <strong className="text-[#1D1D1F] dark:text-[#F5F5F7]">Partager</strong></li>
                  <li>Sélectionnez <strong className="text-[#1D1D1F] dark:text-[#F5F5F7]">Sur l’écran d’accueil</strong></li>
                  <li>Lancez l’app depuis l’icône et appuyez sur <strong className="text-[#1D1D1F] dark:text-[#F5F5F7]">Activer les notifications</strong></li>
                </ol>
              </div>

              <div className="bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[16px] p-3.5 space-y-1">
                <div className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  2. Fiabilité serveur hors-application
                </div>
                <p className="text-[12px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
                  Une fois activé, notre serveur déclenche votre notification Push exactement à la fin du repos, même si le navigateur est totalement suspendu par TikTok ou Instagram.
                </p>
              </div>

              <div className="bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[16px] p-3.5 space-y-1">
                <div className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  3. Fenêtre flottante Picture-in-Picture
                </div>
                <p className="text-[12px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
                  Appuyez sur <strong className="text-[#1D1D1F] dark:text-[#F5F5F7]">PiP</strong> dans la barre du minuteur pour garder le compte à rebours visible par-dessus vos autres applications.
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowIOSInstallModal(false)}
              className="w-full min-h-[44px] rounded-full bg-[#007AFF] dark:bg-[#0A84FF] hover:bg-[#0066D6] text-white font-semibold text-[14px] transition-colors"
            >
              Continuer l&apos;entraînement
            </button>
          </div>
        </div>
      )}

      {/* WEEKLY STATS DOCUMENT & BACKUP MODAL */}
      <WeeklyReportModal
        isOpen={isWeeklyReportOpen}
        onClose={() => setIsWeeklyReportOpen(false)}
        deviceId={deviceId}
        activeProgram={activeProgram}
        selectedVariantBySlot={appState.selectedVariantBySlot}
        loggedSetsByDayAndSlot={appState.loggedSetsByDayAndSlot}
        completedSessions={appState.completedSessions}
        weeklyHistoryByBenchmark={appState.weeklyHistoryByBenchmark}
        onExportJSONBackup={handleExportJSONBackup}
        onImportJSONBackup={handleImportJSONBackup}
      />

      {/* FULL SCREEN / EXPANDED REST TIMER MODAL ("VRAI MINUTEUR") */}
      <RestTimerModal
        isOpen={isRestModalOpen}
        onClose={() => setIsRestModalOpen(false)}
        secondsLeft={restSecondsLeft}
        totalSeconds={restTotalSeconds}
        isRunning={restTimerRunning}
        contextLabel={restContextLabel}
        isFinished={restFinishedBanner && restSecondsLeft === 0}
        onTogglePlayPause={() => {
          if (restTimerRunning) {
            setRestTimerRunning(false);
            restEndTimeMsRef.current = null;
            cancelBackgroundRestPush(deviceId);
          } else if (restSecondsLeft > 0) {
            startOutOfAppRestTimer(restSecondsLeft, restContextLabel || 'Chronomètre');
          } else {
            startOutOfAppRestTimer(90, restContextLabel || 'Chronomètre 90s');
          }
        }}
        onAdjustSeconds={handleAdjustTimerSeconds}
        onSetPreset={handleSetPresetTimer}
        onSkipRest={handleSkipRestTimer}
        isPiPActive={isPiPActive}
        onTogglePiP={handleTogglePiPTimer}
        wakeLockActive={wakeLockActive}
        onToggleWakeLock={handleToggleWakeLock}
        isIOS={isIOS || isIOSDevice()}
        notifPermission={notifPermission}
        iosAutoShortcut={iosAutoShortcut}
        onToggleIOSAutoShortcut={handleToggleIOSAutoShortcut}
        onRequestNotifications={handleEnableNotifications}
      />
    </div>
  );
}
