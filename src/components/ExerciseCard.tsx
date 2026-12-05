import React, { useState, useEffect, useRef } from 'react';
import {
  Check,
  Repeat,
  TrendingUp,
  Plus,
  Minus,
  ChevronDown,
  ChevronUp,
  Trash2,
  Play,
  Pause,
  Film,
  BookOpen,
  Trophy,
  AlertTriangle,
  Sliders,
  ShieldCheck,
  History
} from 'lucide-react';
import {
  WorkoutExerciseSlot,
  ExerciseVariant,
  WeeklyHistoryEntry,
  MUSCLE_ZONE_LABELS,
  getNextBasicFitWeight,
  getNearbyBasicFitWeights
} from '../data/workoutData';
import { AnatomyDiagram } from './AnatomyDiagram';
import { getBasicFitMovementGuide } from '../data/basicFitMovementGuides';
import {
  evaluateOpenGymProgression,
  getBestOneRMFromSets
} from '../utils/openGymEngine';
import {
  renderAnatomicalMuscleVideoFrame,
  resolveVideoMotionProfile
} from '../utils/anatomicalVideoRenderer';

export interface LoggedSet {
  setNumber: number;
  weight: number;
  reps: number;
  completed: boolean;
}

interface ExerciseCardProps {
  slot: WorkoutExerciseSlot;
  selectedVariantId: string;
  sets: LoggedSet[];
  weeklyHistory: WeeklyHistoryEntry[];
  onSelectVariant: (slotId: string, variant: ExerciseVariant) => void;
  onUpdateSet: (slotId: string, setIndex: number, field: 'weight' | 'reps', value: number) => void;
  onToggleSetComplete: (
    slotId: string,
    setIndex: number,
    variant: ExerciseVariant
  ) => void;
  onAddSet: (slotId: string, defaultWeight: number, defaultReps: number) => void;
  onRemoveSet: (slotId: string) => void;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
  slot,
  selectedVariantId,
  sets,
  weeklyHistory,
  onSelectVariant,
  onUpdateSet,
  onToggleSetComplete,
  onAddSet,
  onRemoveSet
}) => {
  // Hidden by default; user clicks to reveal Basic-Fit movement sheet, volumetric muscle video & OpenGym 1RM
  const [showDetails, setShowDetails] = useState<boolean>(false);
  const [guideSubTab, setGuideSubTab] = useState<'steps' | 'video' | 'opengym'>('video');
  const [showMiniChart, setShowMiniChart] = useState<boolean>(false);
  const [showTitleHistory, setShowTitleHistory] = useState<boolean>(false);
  const [isVideoPaused, setIsVideoPaused] = useState<boolean>(false);
  const [isSlowMotion, setIsSlowMotion] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeVariant =
    slot.variants.find((v) => v.variantId === selectedVariantId) || slot.variants[0];

  const movementGuide = getBasicFitMovementGuide(activeVariant);
  const openGymVerdict = evaluateOpenGymProgression(activeVariant, sets, weeklyHistory);
  const oneRMStats = getBestOneRMFromSets(sets);

  const completedSetsCount = sets.filter((s) => s.completed).length;
  const allSetsDone = sets.length > 0 && completedSetsCount === sets.length;

  const maxHistWeight = Math.max(
    ...weeklyHistory.map((h) => h.weight),
    activeVariant.defaultWeight,
    10
  );
  const minHistWeight = Math.max(
    0,
    Math.min(...weeklyHistory.map((h) => h.weight)) * 0.85
  );

  // 3 dernières séances issues de weeklyHistoryByBenchmark
  const lastThreeSessions = weeklyHistory.slice(-3);
  const maxLastThreeWeight =
    lastThreeSessions.length > 0
      ? Math.max(...lastThreeSessions.map((entry) => entry.weight))
      : activeVariant.defaultWeight;

  const primaryMuscleNames = activeVariant.primaryMuscles
    .map((m) => MUSCLE_ZONE_LABELS[m])
    .join(', ');

  const referenceWeight = sets[0]?.weight ?? activeVariant.defaultWeight;
  const nearbyBasicFitWeights = getNearbyBasicFitWeights(referenceWeight, activeVariant);

  // Drive the volumetric anatomical muscle video stream when expanded
  useEffect(() => {
    if (!showDetails || guideSubTab !== 'video') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const profile = resolveVideoMotionProfile(
      activeVariant.name,
      activeVariant.equipmentType
    );

    let animFrameId = 0;
    let lastTimestamp = performance.now();
    let elapsedSeconds = 0;

    // Also attach MediaStream from canvas to <video> element when supported
    const videoEl = videoRef.current;
    const captureFn = (
      canvas as HTMLCanvasElement & { captureStream?: (fps?: number) => MediaStream }
    ).captureStream;

    let activeStream: MediaStream | null = null;
    if (videoEl && typeof captureFn === 'function') {
      try {
        activeStream = captureFn.call(canvas, 30);
        videoEl.srcObject = activeStream;
        videoEl.play().catch(() => {
          // Muted autoplay fallback
        });
      } catch {
        // Ignore if captureStream is restricted on iOS WebKit
      }
    }

    const renderFrame = (now: number) => {
      const dt = (now - lastTimestamp) / 1000;
      lastTimestamp = now;

      if (!isVideoPaused) {
        elapsedSeconds += dt * (isSlowMotion ? 0.45 : 1);
      }

      renderAnatomicalMuscleVideoFrame(
        ctx,
        canvas.width,
        canvas.height,
        profile,
        elapsedSeconds,
        activeVariant.primaryMuscles,
        activeVariant.secondaryMuscles,
        primaryMuscleNames
      );

      animFrameId = requestAnimationFrame(renderFrame);
    };

    animFrameId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(animFrameId);
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [
    showDetails,
    guideSubTab,
    activeVariant.name,
    activeVariant.equipmentType,
    activeVariant.primaryMuscles,
    activeVariant.secondaryMuscles,
    primaryMuscleNames,
    isVideoPaused,
    isSlowMotion
  ]);

  return (
    <article
      className={`apple-card p-4 sm:p-5 transition-all ${
        allSetsDone ? 'ring-1 ring-[#34C759]/50 dark:ring-[#30D158]/50' : ''
      }`}
    >
      {/* Header: Slot Metadata + Exercise Title + Quick Media & Progress */}
      <div className="flex items-start justify-between gap-3 mb-3.5">
        <div className="min-w-0">
          <div className="text-[12px] text-[#6E6E73] dark:text-[#98989D] font-medium flex items-center gap-1.5 flex-wrap">
            <span>{slot.slotTitle}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[#007AFF] dark:text-[#0A84FF] font-semibold">
              {activeVariant.repsRangeText}
            </span>
            {(openGymVerdict.isWeightPR || openGymVerdict.is1RMPR) && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#C25E00] dark:text-[#FF9F0A] font-semibold">
                  <Trophy className="w-3.5 h-3.5 text-[#FF9500] dark:text-[#FF9F0A]" />
                  <span>Record PR</span>
                </span>
              </>
            )}
          </div>
          <div className="relative group/title mt-0.5">
            <h3 className="text-[17px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] tracking-[-0.02em] leading-snug">
              <button
                type="button"
                onClick={() => setShowTitleHistory((prev) => !prev)}
                aria-expanded={showTitleHistory}
                className="inline-flex items-center gap-1.5 text-left hover:text-[#007AFF] dark:hover:text-[#0A84FF] transition-colors focus:outline-none cursor-pointer"
                title="Afficher l'historique de charge maximale des 3 dernières séances"
              >
                <span>{activeVariant.name}</span>
                <span
                  className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold align-middle transition-colors shrink-0 ${
                    showTitleHistory
                      ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                      : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#98989D] group-hover/title:text-[#007AFF] dark:group-hover/title:text-[#0A84FF]'
                  }`}
                >
                  <History className="w-3 h-3" />
                  <span className="font-mono tabular-nums">3 séances</span>
                  {showTitleHistory ? (
                    <ChevronUp className="w-2.5 h-2.5" />
                  ) : (
                    <ChevronDown className="w-2.5 h-2.5" />
                  )}
                </span>
              </button>
            </h3>

            {/* Infobulle au survol (desktop) lorsque la vue déroulante n'est pas verrouillée ouverte */}
            {!showTitleHistory && lastThreeSessions.length > 0 && (
              <div
                role="tooltip"
                className="hidden sm:group-hover/title:block absolute left-0 top-full mt-1.5 z-30 w-72 p-3 rounded-[16px] bg-white/95 dark:bg-[#2C2C2E]/95 backdrop-blur-xl border border-black/[0.08] dark:border-white/[0.12] shadow-[0_12px_32px_rgba(0,0,0,0.16)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.55)] pointer-events-none"
              >
                <div className="flex items-center justify-between gap-2 pb-1.5 mb-2 border-b border-black/[0.06] dark:border-white/[0.08]">
                  <span className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#98989D] flex items-center gap-1">
                    <History className="w-3 h-3 text-[#007AFF] dark:text-[#0A84FF]" />
                    <span>3 dernières séances</span>
                  </span>
                  <span className="font-mono text-[11px] font-bold text-[#1D833A] dark:text-[#30D158] tabular-nums">
                    Max : {maxLastThreeWeight} {activeVariant.unit}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {lastThreeSessions.map((session, idx) => {
                    const isPeak = session.weight === maxLastThreeWeight;
                    return (
                      <div
                        key={`${session.weekLabel}-${idx}`}
                        className="flex items-center justify-between text-[11px] tabular-nums"
                      >
                        <span className="text-[#6E6E73] dark:text-[#98989D] font-medium">
                          {idx + 1}. {session.weekLabel}
                        </span>
                        <span
                          className={`font-mono font-semibold ${
                            isPeak
                              ? 'text-[#1D833A] dark:text-[#30D158]'
                              : 'text-[#1D1D1F] dark:text-[#F5F5F7]'
                          }`}
                        >
                          {session.weight} {activeVariant.unit} × {session.reps}
                          {isPeak ? ' ★' : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Petite vue déroulante au clic / toucher sur le titre (mobile & desktop) */}
            {showTitleHistory && lastThreeSessions.length > 0 && (
              <div className="mt-2 p-3 rounded-[14px] bg-[#F2F2F7] dark:bg-[#2C2C2E] border border-black/[0.06] dark:border-white/[0.09] space-y-2 animate-in fade-in duration-150">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                    <span>Charge max · 3 dernières séances</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#34C759]/14 dark:bg-[#30D158]/20 text-[#1D833A] dark:text-[#30D158] font-mono text-[11px] font-bold tabular-nums">
                    Record 3 séances : {maxLastThreeWeight} {activeVariant.unit}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {lastThreeSessions.map((session, idx) => {
                    const isPeak = session.weight === maxLastThreeWeight;
                    const prevSession = idx > 0 ? lastThreeSessions[idx - 1] : null;
                    const diffKg = prevSession
                      ? Number((session.weight - prevSession.weight).toFixed(2))
                      : 0;

                    return (
                      <div
                        key={`${session.weekLabel}-${idx}`}
                        className={`p-2 rounded-[10px] border transition-colors ${
                          isPeak
                            ? 'bg-white dark:bg-[#1C1C1E] border-[#34C759]/45 dark:border-[#30D158]/50'
                            : 'bg-white/75 dark:bg-[#1C1C1E]/80 border-black/[0.05] dark:border-white/[0.07]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[10px] text-[#6E6E73] dark:text-[#98989D] font-medium">
                          <span className="truncate">{session.weekLabel}</span>
                          {isPeak && (
                            <Trophy className="w-3 h-3 text-[#34C759] dark:text-[#30D158] shrink-0" />
                          )}
                        </div>
                        <div className="font-mono text-[13px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums mt-0.5">
                          {session.weight} <span className="text-[10px] font-normal">{activeVariant.unit}</span>
                        </div>
                        <div className="flex items-center justify-between gap-1 mt-0.5 text-[10px] font-mono tabular-nums">
                          <span className="text-[#6E6E73] dark:text-[#98989D]">
                            {session.reps} reps
                          </span>
                          {diffKg !== 0 && (
                            <span
                              className={
                                diffKg > 0
                                  ? 'text-[#1D833A] dark:text-[#30D158] font-semibold'
                                  : 'text-[#C25E00] dark:text-[#FF9F0A]'
                              }
                            >
                              {diffKg > 0 ? `+${diffKg}` : diffKg}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setShowDetails((prev) => !prev);
              setGuideSubTab('video');
            }}
            aria-expanded={showDetails}
            className={`min-h-[36px] px-3 rounded-full flex items-center gap-1.5 text-[12px] font-semibold transition-all ${
              showDetails
                ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white shadow-[0_2px_8px_rgba(0,122,255,0.28)]'
                : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C]'
            }`}
            title={
              showDetails
                ? 'Masquer la vidéo anatomique et la fiche'
                : 'Ouvrir la vidéo anatomique et les détails'
            }
            aria-label={showDetails ? 'Masquer la fiche' : 'Ouvrir la fiche'}
          >
            <Film className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Vidéo</span>
            {showDetails ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          <div
            className={`min-h-[36px] px-3 rounded-full flex items-center justify-center font-mono text-[12px] font-bold tabular-nums ${
              allSetsDone
                ? 'bg-[#34C759]/14 dark:bg-[#30D158]/20 text-[#1D833A] dark:text-[#30D158]'
                : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#98989D]'
            }`}
          >
            {completedSetsCount}/{sets.length}
          </div>
        </div>
      </div>

      {/* Variant Switcher Bar */}
      {slot.variants.length > 1 && (
        <div className="mb-3.5">
          <div className="flex items-center justify-between text-[11px] text-[#6E6E73] dark:text-[#98989D] mb-1.5 px-0.5">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Repeat className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
              <span>Variantes disponibles</span>
            </span>
            <span className="font-mono text-[11px] text-[#86868B] dark:text-[#98989D]">
              {slot.variants.length} choix
            </span>
          </div>
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar apple-segmented">
            {slot.variants.map((variant, idx) => {
              const isSelected = variant.variantId === activeVariant.variantId;
              return (
                <button
                  key={variant.variantId}
                  onClick={() => onSelectVariant(slot.slotId, variant)}
                  className={`min-h-[34px] px-3 py-1 rounded-[9px] text-[12px] font-medium transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    isSelected
                      ? 'apple-segmented-active font-semibold'
                      : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  <span
                    className={`font-mono text-[11px] ${
                      isSelected
                        ? 'text-[#007AFF] dark:text-[#0A84FF] font-semibold'
                        : 'text-[#86868B] dark:text-[#98989D]'
                    }`}
                  >
                    {idx === 0 ? '★ N°1' : `Alt ${idx}`}
                  </span>
                  <span>{variant.name}</span>
                  <span className="font-mono text-[11px] text-[#86868B] dark:text-[#98989D]">
                    ({variant.targetLoadText})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Apple Health Grouped Metrics Strip */}
      <div className="grid grid-cols-4 gap-2 p-3 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[14px] mb-3.5 text-[12px]">
        <div>
          <span className="block text-[10px] font-medium text-[#6E6E73] dark:text-[#98989D]">
            Ancien
          </span>
          <span className="font-mono text-[12px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">
            {activeVariant.oldBenchmarkText}
          </span>
        </div>
        <div>
          <span className="block text-[10px] font-medium text-[#1D833A] dark:text-[#30D158]">
            Cible +1
          </span>
          <span className="font-mono text-[12px] font-bold text-[#1D833A] dark:text-[#30D158] tabular-nums">
            {activeVariant.targetLoadText}
          </span>
        </div>
        <div>
          <span className="block text-[10px] font-medium text-[#007AFF] dark:text-[#0A84FF]">
            1RM Estimé
          </span>
          <span className="font-mono text-[12px] font-bold text-[#007AFF] dark:text-[#0A84FF] tabular-nums">
            {oneRMStats.consensus1RM > 0
              ? `${oneRMStats.consensus1RM} ${activeVariant.unit}`
              : 'Poids corps'}
          </span>
        </div>
        <div>
          <span className="block text-[10px] font-medium text-[#6E6E73] dark:text-[#98989D]">
            Repos
          </span>
          <span className="font-mono text-[12px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">
            {activeVariant.recommendedRestSeconds}s
          </span>
        </div>
      </div>

      {/* Collapsible Movement Guide & Mini Chart Bar — min-w-0 guarantees fit on narrow screens */}
      <div className="flex items-center gap-2 mb-3.5 min-w-0">
        <button
          type="button"
          onClick={() => setShowDetails((prev) => !prev)}
          aria-expanded={showDetails}
          className={`flex-1 min-w-0 min-h-[38px] px-3 py-1.5 rounded-[12px] text-[12px] font-semibold flex items-center justify-between gap-2 transition-colors ${
            showDetails
              ? 'bg-[#007AFF]/10 dark:bg-[#0A84FF]/18 text-[#007AFF] dark:text-[#0A84FF]'
              : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C]'
          }`}
        >
          <span className="min-w-0 flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF] shrink-0" />
            <span className="truncate">Guide, Réglages &amp; Vidéo</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[#007AFF] dark:text-[#0A84FF] shrink-0 text-[11px] sm:text-[12px]">
            <span className="hidden xs:inline sm:inline">
              {showDetails ? 'Masquer' : 'Ouvrir'}
            </span>
            {showDetails ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setShowMiniChart((prev) => !prev)}
          aria-expanded={showMiniChart}
          className={`min-h-[38px] px-3 py-1.5 rounded-[12px] text-[12px] font-semibold flex items-center gap-1.5 shrink-0 transition-colors whitespace-nowrap ${
            showMiniChart
              ? 'bg-[#34C759]/14 dark:bg-[#30D158]/20 text-[#1D833A] dark:text-[#30D158]'
              : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C]'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5 text-[#34C759] dark:text-[#30D158]" />
          <span>Courbe</span>
        </button>
      </div>

      {/* Collapsible Basic-Fit Movement Sheet + Video + OpenGym 1RM */}
      {showDetails && (
        <div className="mb-4 space-y-3 p-3.5 bg-[#F2F2F7] dark:bg-[#2C2C2E]/75 rounded-[16px]">
          {/* iOS Segmented Sub-navigation */}
          <div className="grid grid-cols-3 apple-segmented">
            <button
              type="button"
              onClick={() => setGuideSubTab('steps')}
              className={`min-h-[34px] px-2 py-1 rounded-[9px] text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-all ${
                guideSubTab === 'steps'
                  ? 'apple-segmented-active'
                  : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Exécution</span>
            </button>
            <button
              type="button"
              onClick={() => setGuideSubTab('video')}
              className={`min-h-[34px] px-2 py-1 rounded-[9px] text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-all ${
                guideSubTab === 'video'
                  ? 'apple-segmented-active'
                  : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              <Film className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Vidéo &amp; Muscles</span>
            </button>
            <button
              type="button"
              onClick={() => setGuideSubTab('opengym')}
              className={`min-h-[34px] px-2 py-1 rounded-[9px] text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-all ${
                guideSubTab === 'opengym'
                  ? 'apple-segmented-active'
                  : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">1RM</span>
            </button>
          </div>

          {/* SUB-TAB 1: STEP-BY-STEP MOVEMENT SHEET */}
          {guideSubTab === 'steps' && (
            <div className="space-y-2.5 text-[13px]">
              {/* Machine Ref & Tempo Banner */}
              <div className="p-3 rounded-[14px] bg-white dark:bg-[#1C1C1E] border border-black/[0.05] dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] uppercase tracking-[0.04em] text-[#007AFF] dark:text-[#0A84FF] font-semibold block">
                    {movementGuide.basicFitZone}
                  </span>
                  <div className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] text-[14px]">
                    {movementGuide.machineRef}
                  </div>
                </div>
                <div className="sm:text-right shrink-0">
                  <span className="font-mono text-[12px] font-semibold text-[#6E6E73] dark:text-[#98989D]">
                    {movementGuide.tempoCode}
                  </span>
                </div>
              </div>

              {/* Machine Adjustments */}
              <div className="p-3.5 rounded-[14px] bg-white dark:bg-[#1C1C1E] border border-black/[0.05] dark:border-white/[0.08] space-y-2">
                <div className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center gap-1.5 text-[13px]">
                  <Sliders className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
                  <span>Réglages avant de démarrer</span>
                </div>
                <ul className="space-y-1.5">
                  {movementGuide.seatAndPinSetup.map((step, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 text-[#1D1D1F] dark:text-[#F5F5F7] text-[12px] leading-relaxed"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#007AFF]/10 dark:bg-[#0A84FF]/18 text-[#007AFF] dark:text-[#0A84FF] font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 4 Biomechanical Execution Phases */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {movementGuide.executionPhases.map((phase, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-[14px] bg-white dark:bg-[#1C1C1E] border border-black/[0.05] dark:border-white/[0.08] flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] text-[13px]">
                          {phase.phaseTitle}
                        </span>
                        <span className="font-mono text-[11px] text-[#007AFF] dark:text-[#0A84FF] font-semibold">
                          {phase.durationTag}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
                        {phase.cue}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Breathing + Common Mistakes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="p-3 rounded-[14px] bg-[#34C759]/8 dark:bg-[#30D158]/12 border border-[#34C759]/20 dark:border-[#30D158]/30 space-y-1">
                  <div className="font-semibold text-[#1D833A] dark:text-[#30D158] flex items-center gap-1.5 text-[12px]">
                    <ShieldCheck className="w-4 h-4 text-[#34C759] dark:text-[#30D158] shrink-0" />
                    <span>Sécurité &amp; Respiration</span>
                  </div>
                  <p className="text-[12px] text-[#1D1D1F] dark:text-[#F5F5F7] leading-relaxed">
                    <strong>Respiration :</strong> {movementGuide.breathingCue}
                  </p>
                  <p className="text-[12px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
                    <strong>Focus :</strong> {movementGuide.jointProtectionProTip}
                  </p>
                </div>

                <div className="p-3 rounded-[14px] bg-[#FF9500]/10 dark:bg-[#FF9F0A]/14 border border-[#FF9500]/25 dark:border-[#FF9F0A]/30 space-y-1">
                  <div className="font-semibold text-[#8F4700] dark:text-[#FF9F0A] flex items-center gap-1.5 text-[12px]">
                    <AlertTriangle className="w-4 h-4 text-[#FF9500] dark:text-[#FF9F0A] shrink-0" />
                    <span>Points de vigilance</span>
                  </div>
                  <ul className="space-y-1 text-[12px] text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {movementGuide.commonMistakes.map((err, i) => (
                      <li key={i} className="flex items-start gap-1.5 leading-snug">
                        <span className="text-[#FF3B30] dark:text-[#FF453A] font-bold">✕</span>
                        <span>{err}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB 2: BIOMECHANICAL VIDEO LOOP + ANATOMY DIAGRAM */}
          {guideSubTab === 'video' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                  Démonstration · {activeVariant.name}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsSlowMotion((prev) => !prev)}
                    className={`min-h-[30px] px-2.5 rounded-full font-mono text-[11px] font-semibold transition-colors ${
                      isSlowMotion
                        ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                        : 'bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#3A3A3C]'
                    }`}
                  >
                    {isSlowMotion ? '0.5x' : '1x'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsVideoPaused((prev) => !prev)}
                    className="min-h-[30px] px-3 rounded-full bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#3A3A3C] text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                  >
                    {isVideoPaused ? (
                      <>
                        <Play className="w-3 h-3 text-[#007AFF] dark:text-[#0A84FF]" />
                        <span>Lecture</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-3 h-3 text-[#1D1D1F] dark:text-[#F5F5F7]" />
                        <span>Pause</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="relative rounded-[16px] overflow-hidden bg-[#111113] border border-black/[0.06] dark:border-white/[0.08] shadow-[0_6px_20px_rgba(0,0,0,0.18)]">
                <canvas
                  ref={canvasRef}
                  width={420}
                  height={210}
                  className="w-full aspect-[2/1] h-auto block bg-[#0B0F17]"
                  aria-label={`Animation vidéo musculaire anatomique pour ${activeVariant.name}`}
                />
                <video
                  ref={videoRef}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="sr-only"
                  aria-hidden="true"
                />
                <div className="px-3.5 py-2.5 bg-[#1C1C1E] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-white/80">
                    Muscles : <strong className="text-[#FF9F0A]">{primaryMuscleNames}</strong>
                  </span>
                  <span className="font-mono text-[#30D158] font-semibold">
                    Tempo 2-1-1 · {activeVariant.defaultWeight} {activeVariant.unit}
                  </span>
                </div>
              </div>

              <AnatomyDiagram
                primaryMuscles={activeVariant.primaryMuscles}
                secondaryMuscles={activeVariant.secondaryMuscles}
                equipmentType={activeVariant.equipmentType}
                exerciseName={activeVariant.name}
                compact
              />
            </div>
          )}

          {/* SUB-TAB 3: OPENGYM 1RM CALCULATOR */}
          {guideSubTab === 'opengym' && (
            <div className="space-y-2.5 text-[13px]">
              <div className="p-3.5 rounded-[14px] bg-white dark:bg-[#1C1C1E] border border-black/[0.05] dark:border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[12px] font-semibold text-[#007AFF] dark:text-[#0A84FF]">
                    {openGymVerdict.badgeText}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSet(slot.slotId, 0, 'weight', openGymVerdict.nextSessionWeight)
                    }
                    className="min-h-[32px] px-3 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] hover:bg-[#0066D6] text-white font-semibold text-[12px] transition-colors"
                  >
                    Appliquer {openGymVerdict.nextSessionWeight} {activeVariant.unit}
                  </button>
                </div>
                <p className="text-[12px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
                  {openGymVerdict.recommendationText}
                </p>
              </div>

              {oneRMStats.consensus1RM > 0 && (
                <div className="p-3.5 rounded-[14px] bg-white dark:bg-[#1C1C1E] border border-black/[0.05] dark:border-white/[0.08] space-y-3">
                  <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] pb-2.5">
                    <div>
                      <span className="text-[11px] text-[#6E6E73] dark:text-[#98989D] block">
                        Force Max Théorique (1RM)
                      </span>
                      <span className="font-mono text-[18px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">
                        {oneRMStats.consensus1RM} {activeVariant.unit}{' '}
                        <span className="text-[11px] text-[#6E6E73] dark:text-[#98989D] font-normal">
                          (basé sur {oneRMStats.bestSetWeight}×{oneRMStats.bestSetReps})
                        </span>
                      </span>
                    </div>
                    <div className="text-right font-mono text-[11px] text-[#6E6E73] dark:text-[#98989D] space-y-0.5">
                      <div>
                        Epley : {oneRMStats.epley} {activeVariant.unit}
                      </div>
                      <div>
                        Brzycki : {oneRMStats.brzycki} {activeVariant.unit}
                      </div>
                    </div>
                  </div>

                  {/* Rep-Max Table */}
                  <div className="grid grid-cols-6 gap-1.5 text-center">
                    {oneRMStats.repMaxTable.map((row) => (
                      <div key={row.reps} className="p-2 rounded-[10px] bg-[#F2F2F7] dark:bg-[#2C2C2E]">
                        <span className="block font-mono text-[10px] text-[#6E6E73] dark:text-[#98989D]">
                          {row.reps}RM
                        </span>
                        <span className="font-mono text-[12px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">
                          {row.estimatedWeight}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Mini Weekly Bar Chart */}
      {showMiniChart && (
        <div className="mb-3.5 p-3.5 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[14px]">
          <div className="flex items-center justify-between text-[12px] mb-2">
            <span className="text-[#1D1D1F] dark:text-[#F5F5F7] font-semibold">
              Progression Hebdo ({activeVariant.unit})
            </span>
            <span className="font-mono text-[#1D833A] dark:text-[#30D158] font-semibold">
              Cible : {activeVariant.defaultWeight} {activeVariant.unit}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2 items-end h-24 pt-2 px-1">
            {weeklyHistory.map((item, idx) => {
              const heightPct = Math.max(
                22,
                Math.min(
                  100,
                  ((item.weight - minHistWeight) / (maxHistWeight - minHistWeight || 1)) * 85 +
                    15
                )
              );
              const isCurrent = idx === weeklyHistory.length - 1;
              return (
                <div
                  key={item.weekLabel}
                  className="flex flex-col items-center h-full justify-end"
                >
                  <span
                    className={`font-mono text-[10px] mb-1 tabular-nums ${
                      isCurrent
                        ? 'text-[#007AFF] dark:text-[#0A84FF] font-bold'
                        : 'text-[#6E6E73] dark:text-[#98989D]'
                    }`}
                  >
                    {item.weight}×{item.reps}
                  </span>
                  <div
                    className={`w-full max-w-[30px] rounded-t-md transition-all ${
                      isCurrent
                        ? 'bg-[#007AFF] dark:bg-[#0A84FF]'
                        : 'bg-black/[0.14] dark:bg-white/[0.18]'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="font-mono text-[10px] text-[#6E6E73] dark:text-[#98989D] mt-1">
                    {item.weekLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Basic-Fit Weight Selector Strip */}
      <div className="mb-3.5 px-3 py-2 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[12px] flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[11px] text-[#6E6E73] dark:text-[#98989D] font-medium">
          Crans rapides ({activeVariant.unit})
        </span>
        <div className="flex items-center gap-1 flex-wrap">
          {nearbyBasicFitWeights.map((w) => {
            const isSelectedWeight = Math.abs(referenceWeight - w) < 0.1;
            return (
              <button
                key={w}
                type="button"
                onClick={() => onUpdateSet(slot.slotId, 0, 'weight', w)}
                className={`min-h-[28px] px-2.5 rounded-full font-mono text-[11px] font-semibold transition-all tabular-nums ${
                  isSelectedWeight
                    ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white shadow-2xs'
                    : 'bg-white dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-white/70 dark:hover:bg-[#3A3A3C] border border-black/[0.06] dark:border-white/[0.08]'
                }`}
                title={`Appliquer ${w} ${activeVariant.unit} sur les séries`}
              >
                {w}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sets Logger Table (iOS Inset Grouped Rows) */}
      <div className="space-y-1.5">
        <div className="grid grid-cols-12 gap-1.5 px-2 text-[11px] font-semibold text-[#86868B] dark:text-[#98989D] uppercase tracking-[0.03em]">
          <div className="col-span-2">Série</div>
          <div className="col-span-5 text-center">Charge ({activeVariant.unit})</div>
          <div className="col-span-3 text-center">Reps</div>
          <div className="col-span-2 text-right">Fait</div>
        </div>

        {sets.map((setItem, idx) => (
          <div
            key={setItem.setNumber}
            className={`grid grid-cols-12 gap-1.5 items-center px-2 py-1.5 rounded-[14px] border transition-colors ${
              setItem.completed
                ? 'bg-[#34C759]/10 dark:bg-[#30D158]/14 border-[#34C759]/30 dark:border-[#30D158]/35'
                : 'bg-[#F2F2F7]/75 dark:bg-[#2C2C2E]/80 border-transparent'
            }`}
          >
            {/* Set Number */}
            <div className="col-span-2 flex items-center">
              <span
                className={`w-7 h-7 rounded-full font-mono text-[12px] font-bold flex items-center justify-center tabular-nums ${
                  setItem.completed
                    ? 'bg-[#34C759] dark:bg-[#30D158] text-white'
                    : 'bg-white dark:bg-[#1C1C1E] text-[#6E6E73] dark:text-[#98989D] border border-black/[0.06] dark:border-white/[0.08]'
                }`}
              >
                {setItem.setNumber}
              </span>
            </div>

            {/* Weight Stepper */}
            <div className="col-span-5 flex items-center justify-center gap-1">
              <button
                type="button"
                onClick={() =>
                  onUpdateSet(
                    slot.slotId,
                    idx,
                    'weight',
                    getNextBasicFitWeight(setItem.weight, -1, activeVariant)
                  )
                }
                className="min-h-[36px] min-w-[32px] rounded-[10px] bg-white dark:bg-[#1C1C1E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] border border-black/[0.07] dark:border-white/[0.09] text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center transition-colors"
                aria-label="Cran inférieur"
                title="Cran inférieur"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <input
                type="number"
                step="0.5"
                value={setItem.weight}
                onChange={(e) =>
                  onUpdateSet(slot.slotId, idx, 'weight', Math.max(0, Number(e.target.value)))
                }
                className="w-13 sm:w-15 min-h-[36px] bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] rounded-[10px] text-center font-mono text-[13px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums focus:outline-none focus:border-[#007AFF] dark:focus:border-[#0A84FF] focus:ring-2 focus:ring-[#007AFF]/20"
                aria-label={`Poids série ${setItem.setNumber}`}
              />
              <button
                type="button"
                onClick={() =>
                  onUpdateSet(
                    slot.slotId,
                    idx,
                    'weight',
                    getNextBasicFitWeight(setItem.weight, 1, activeVariant)
                  )
                }
                className="min-h-[36px] min-w-[32px] rounded-[10px] bg-white dark:bg-[#1C1C1E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] border border-black/[0.07] dark:border-white/[0.09] text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center transition-colors"
                aria-label="Cran supérieur"
                title="Cran supérieur"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Reps Stepper */}
            <div className="col-span-3 flex items-center justify-center gap-1">
              <button
                type="button"
                onClick={() =>
                  onUpdateSet(slot.slotId, idx, 'reps', Math.max(1, setItem.reps - 1))
                }
                className="min-h-[36px] min-w-[26px] rounded-[10px] bg-white dark:bg-[#1C1C1E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] border border-black/[0.07] dark:border-white/[0.09] text-[#1D1D1F] dark:text-[#F5F5F7] hidden sm:flex items-center justify-center transition-colors"
                aria-label="Moins une répétition"
              >
                <Minus className="w-3 h-3" />
              </button>
              <input
                type="number"
                min="1"
                max="50"
                value={setItem.reps}
                onChange={(e) =>
                  onUpdateSet(slot.slotId, idx, 'reps', Math.max(1, Number(e.target.value)))
                }
                className="w-11 sm:w-12 min-h-[36px] bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] rounded-[10px] text-center font-mono text-[13px] font-bold text-[#007AFF] dark:text-[#0A84FF] tabular-nums focus:outline-none focus:border-[#007AFF] dark:focus:border-[#0A84FF] focus:ring-2 focus:ring-[#007AFF]/20"
                aria-label={`Répétitions série ${setItem.setNumber}`}
              />
              <button
                type="button"
                onClick={() => onUpdateSet(slot.slotId, idx, 'reps', setItem.reps + 1)}
                className="min-h-[36px] min-w-[26px] rounded-[10px] bg-white dark:bg-[#1C1C1E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] border border-black/[0.07] dark:border-white/[0.09] text-[#1D1D1F] dark:text-[#F5F5F7] hidden sm:flex items-center justify-center transition-colors"
                aria-label="Plus une répétition"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>

            {/* Complete Set Check Button */}
            <div className="col-span-2 flex justify-end">
              <button
                type="button"
                onClick={() => onToggleSetComplete(slot.slotId, idx, activeVariant)}
                className={`min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center transition-all active:scale-95 ${
                  setItem.completed
                    ? 'bg-[#34C759] dark:bg-[#30D158] text-white shadow-[0_2px_8px_rgba(52,199,89,0.3)]'
                    : 'bg-white dark:bg-[#1C1C1E] border border-black/[0.12] dark:border-white/[0.16] text-[#86868B] dark:text-[#98989D] hover:border-[#34C759] dark:hover:border-[#30D158] hover:text-[#34C759] dark:hover:text-[#30D158]'
                }`}
                aria-label={`Valider la série ${setItem.setNumber}`}
              >
                <Check className="w-4 h-4 stroke-[2.75]" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Remove Set Footer */}
      <div className="mt-3.5 pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onAddSet(
                slot.slotId,
                sets[sets.length - 1]?.weight ?? activeVariant.defaultWeight,
                sets[sets.length - 1]?.reps ?? activeVariant.defaultReps
              )
            }
            className="min-h-[34px] px-3 py-1 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[12px] font-semibold text-[#007AFF] dark:text-[#0A84FF] flex items-center gap-1 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Ajouter une série</span>
          </button>

          {sets.length > 1 && (
            <button
              type="button"
              onClick={() => onRemoveSet(slot.slotId)}
              className="min-h-[34px] px-3 py-1 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#FF3B30]/12 dark:hover:bg-[#FF453A]/18 text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D] hover:text-[#FF3B30] dark:hover:text-[#FF453A] flex items-center gap-1 transition-colors"
              title="Enlever la dernière série"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Retirer ({sets.length} → {sets.length - 1})</span>
            </button>
          )}
        </div>

        {completedSetsCount > 0 && (
          <span className="text-[12px] font-medium text-[#1D833A] dark:text-[#30D158]">
            Enregistré ✓
          </span>
        )}
      </div>
    </article>
  );
};
