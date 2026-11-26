import {
  ExerciseVariant,
  ProgramOption,
  WeeklyHistoryEntry,
  WorkoutDayPlan,
  getNextBasicFitWeight
} from '../data/workoutData';
import { LoggedSet } from '../components/ExerciseCard';

export const WEEKDAYS_FR = [
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
  'Dimanche'
] as const;

export type WeekdayFr = (typeof WEEKDAYS_FR)[number];

/**
 * ============================================================================
 * 1. OPENGYM 1RM ESTIMATOR (`onerm.js` port)
 * Formulas: Epley, Brzycki, Lombardi + Consensus & Rep-Max Table
 * ============================================================================
 */
export interface OneRMResult {
  epley: number;
  brzycki: number;
  lombardi: number;
  consensus1RM: number;
  bestSetWeight: number;
  bestSetReps: number;
  repMaxTable: {
    reps: number;
    percentage: number;
    estimatedWeight: number;
  }[];
}

export function calculateEstimated1RM(weight: number, reps: number): OneRMResult {
  if (weight <= 0 || reps <= 0) {
    return {
      epley: 0,
      brzycki: 0,
      lombardi: 0,
      consensus1RM: 0,
      bestSetWeight: 0,
      bestSetReps: 0,
      repMaxTable: []
    };
  }

  const clampedReps = Math.min(30, Math.max(1, reps));

  if (clampedReps === 1) {
    const table = [
      { reps: 1, percentage: 100, estimatedWeight: weight },
      { reps: 3, percentage: 93, estimatedWeight: Number((weight * 0.93).toFixed(1)) },
      { reps: 5, percentage: 87, estimatedWeight: Number((weight * 0.87).toFixed(1)) },
      { reps: 8, percentage: 80, estimatedWeight: Number((weight * 0.8).toFixed(1)) },
      { reps: 10, percentage: 75, estimatedWeight: Number((weight * 0.75).toFixed(1)) },
      { reps: 12, percentage: 70, estimatedWeight: Number((weight * 0.7).toFixed(1)) }
    ];
    return {
      epley: weight,
      brzycki: weight,
      lombardi: weight,
      consensus1RM: weight,
      bestSetWeight: weight,
      bestSetReps: 1,
      repMaxTable: table
    };
  }

  // Epley: w * (1 + r / 30)
  const epley = weight * (1 + clampedReps / 30);
  // Brzycki: w * (36 / (37 - r))
  const brzycki = weight * (36 / Math.max(1, 37 - clampedReps));
  // Lombardi: w * r^0.10
  const lombardi = weight * Math.pow(clampedReps, 0.1);

  const consensus = Number(((epley + brzycki + lombardi) / 3).toFixed(1));

  const repPercentages = [
    { reps: 1, percentage: 100 },
    { reps: 3, percentage: 93 },
    { reps: 5, percentage: 87 },
    { reps: 8, percentage: 80 },
    { reps: 10, percentage: 75 },
    { reps: 12, percentage: 70 }
  ];

  const repMaxTable = repPercentages.map((row) => ({
    reps: row.reps,
    percentage: row.percentage,
    estimatedWeight: Number(((consensus * row.percentage) / 100).toFixed(1))
  }));

  return {
    epley: Number(epley.toFixed(1)),
    brzycki: Number(brzycki.toFixed(1)),
    lombardi: Number(lombardi.toFixed(1)),
    consensus1RM: consensus,
    bestSetWeight: weight,
    bestSetReps: reps,
    repMaxTable
  };
}

export function getBestOneRMFromSets(sets: LoggedSet[]): OneRMResult {
  const activeSets = sets.filter((s) => s.completed && s.weight > 0 && s.reps > 0);
  const pool = activeSets.length > 0 ? activeSets : sets.filter((s) => s.weight > 0 && s.reps > 0);
  if (pool.length === 0) {
    return calculateEstimated1RM(0, 0);
  }

  let bestResult = calculateEstimated1RM(pool[0].weight, pool[0].reps);
  for (let i = 1; i < pool.length; i++) {
    const candidate = calculateEstimated1RM(pool[i].weight, pool[i].reps);
    if (candidate.consensus1RM > bestResult.consensus1RM) {
      bestResult = candidate;
    }
  }
  return bestResult;
}

/**
 * ============================================================================
 * 2. OPENGYM PROGRESSION ENGINE (`progression.js` port)
 * Double Progression, Linear/AMRAP & Next-Session Load Recommendation
 * ============================================================================
 */
export interface OpenGymProgressionVerdict {
  status: 'level_up' | 'rep_gain' | 'consolidate';
  badgeText: string;
  recommendationText: string;
  nextSessionWeight: number;
  nextSessionTargetReps: number;
  isWeightPR: boolean;
  is1RMPR: boolean;
  estimated1RM: number;
  historicalBest1RM: number;
}

export function parseRepBounds(repsRangeText: string): { minReps: number; maxReps: number } {
  // Examples: "3 x 8-10 reps", "3 x 12-15 reps", "3 x 15 reps"
  const rangeMatch = repsRangeText.match(/(\d+)\s*-\s*(\d+)/);
  if (rangeMatch) {
    return {
      minReps: parseInt(rangeMatch[1], 10),
      maxReps: parseInt(rangeMatch[2], 10)
    };
  }
  const singleMatch = repsRangeText.match(/x\s*(\d+)/i);
  if (singleMatch) {
    const val = parseInt(singleMatch[1], 10);
    return { minReps: Math.max(1, val - 2), maxReps: val };
  }
  return { minReps: 8, maxReps: 12 };
}

export function evaluateOpenGymProgression(
  variant: ExerciseVariant,
  sets: LoggedSet[],
  weeklyHistory: WeeklyHistoryEntry[]
): OpenGymProgressionVerdict {
  const { minReps, maxReps } = parseRepBounds(variant.repsRangeText);
  const completedSets = sets.filter((s) => s.completed);
  const workingSets = completedSets.length > 0 ? completedSets : sets;

  const current1RMObj = getBestOneRMFromSets(workingSets);
  const currentMaxWeight = workingSets.reduce((m, s) => Math.max(m, s.weight), 0);

  // Historical bests (excluding current week slot if needed)
  const pastEntries = weeklyHistory.slice(0, Math.max(1, weeklyHistory.length - 1));
  const historicalMaxWeight = pastEntries.reduce(
    (m, h) => Math.max(m, h.weight),
    variant.defaultWeight * 0.9
  );
  const historicalBest1RM = pastEntries.reduce((m, h) => {
    const e = calculateEstimated1RM(h.weight, h.reps).consensus1RM;
    return Math.max(m, e);
  }, 0);

  const isWeightPR = completedSets.length > 0 && currentMaxWeight > historicalMaxWeight;
  const is1RMPR =
    completedSets.length > 0 &&
    current1RMObj.consensus1RM > historicalBest1RM &&
    historicalBest1RM > 0;

  const allHitMaxReps =
    workingSets.length > 0 && workingSets.every((s) => s.reps >= maxReps);
  const allHitMinReps =
    workingSets.length > 0 && workingSets.every((s) => s.reps >= minReps);

  if (allHitMaxReps) {
    const nextWeight = getNextBasicFitWeight(currentMaxWeight, 1, variant);
    return {
      status: 'level_up',
      badgeText: '🔥 +1 CRAN DÉBLOQUÉ (Double Progression)',
      recommendationText: `Toutes tes séries ont validé ${maxReps} reps ! Prochaine séance : passe à ${nextWeight} ${variant.unit} (objectif ${minReps} reps).`,
      nextSessionWeight: nextWeight,
      nextSessionTargetReps: minReps,
      isWeightPR,
      is1RMPR,
      estimated1RM: current1RMObj.consensus1RM,
      historicalBest1RM
    };
  }

  if (allHitMinReps) {
    const avgReps = Math.round(
      workingSets.reduce((acc, s) => acc + s.reps, 0) / workingSets.length
    );
    const nextTargetReps = Math.min(maxReps, avgReps + 1);
    return {
      status: 'rep_gain',
      badgeText: `📈 PROGRESSION REPS (${avgReps}/${maxReps} reps)`,
      recommendationText: `Charge maîtrisée à ${currentMaxWeight} ${variant.unit}. Prochaine séance : garde ${currentMaxWeight} ${variant.unit} et vise ${nextTargetReps} reps sur chaque série.`,
      nextSessionWeight: currentMaxWeight,
      nextSessionTargetReps: nextTargetReps,
      isWeightPR,
      is1RMPR,
      estimated1RM: current1RMObj.consensus1RM,
      historicalBest1RM
    };
  }

  return {
    status: 'consolidate',
    badgeText: '🛡️ CONSOLIDATION TECHNIQUE',
    recommendationText: `Consolide ${currentMaxWeight} ${variant.unit} avec un tempo contrôlé (2s descente) jusqu'à valider ${minReps} reps partout.`,
    nextSessionWeight: currentMaxWeight,
    nextSessionTargetReps: minReps,
    isWeightPR,
    is1RMPR,
    estimated1RM: current1RMObj.consensus1RM,
    historicalBest1RM
  };
}

/**
 * ============================================================================
 * 3. OPENGYM DYNAMIC SCHEDULE ADAPTER (Décalage & Adaptation des Jours)
 * When the user validates a workout on a different day than planned,
 * automatically shifts and adapts the remaining workouts of the week!
 * ============================================================================
 */
export interface AdaptedDaySlot {
  dayPlan: WorkoutDayPlan;
  originalWeekday: WeekdayFr;
  effectiveWeekday: WeekdayFr;
  wasShifted: boolean;
  isCompleted: boolean;
  completedOnWeekday?: WeekdayFr;
  completedDateLabel?: string;
  adaptationNote?: string;
}

export function getTodayWeekdayFr(): WeekdayFr {
  const jsDay = new Date().getDay(); // 0 = Sunday, 1 = Monday ...
  const map: Record<number, WeekdayFr> = {
    1: 'Lundi',
    2: 'Mardi',
    3: 'Mercredi',
    4: 'Jeudi',
    5: 'Vendredi',
    6: 'Samedi',
    0: 'Dimanche'
  };
  return map[jsDay] || 'Lundi';
}

export function computeAdaptedWeeklySchedule(
  program: ProgramOption,
  completedSessions: Record<
    string,
    {
      dayId: string;
      completedAt: string;
      actualWeekday?: WeekdayFr;
      actualDateISO?: string;
      totalSets: number;
      totalVolumeKg: number;
    }
  >,
  customWeekdayOverrides: Record<string, WeekdayFr> = {}
): {
  adaptedDays: AdaptedDaySlot[];
  hasAnyShift: boolean;
  coachAdaptationSummary: string;
} {
  const usedWeekdayIndices = new Set<number>();
  const adaptedDays: AdaptedDaySlot[] = [];

  // Step 1: Lock in all completed sessions on their actual performed weekday (or override)
  const completedDayMap = new Map<string, WeekdayFr>();
  for (const day of program.days) {
    const rec = completedSessions[day.dayId];
    if (rec) {
      const actual =
        customWeekdayOverrides[day.dayId] ||
        rec.actualWeekday ||
        (day.weekdayName as WeekdayFr);
      const validDay = WEEKDAYS_FR.includes(actual) ? actual : (day.weekdayName as WeekdayFr);
      completedDayMap.set(day.dayId, validDay);
      usedWeekdayIndices.add(WEEKDAYS_FR.indexOf(validDay));
    } else if (customWeekdayOverrides[day.dayId]) {
      const forced = customWeekdayOverrides[day.dayId];
      if (WEEKDAYS_FR.includes(forced)) {
        completedDayMap.set(day.dayId, forced);
      }
    }
  }

  // Find the highest weekday index among completed workouts to cascade remaining workouts after it
  let lastCompletedWeekdayIdx = -1;
  let shiftedCount = 0;

  for (const day of program.days) {
    if (completedSessions[day.dayId]) {
      const wk = completedDayMap.get(day.dayId)!;
      const idx = WEEKDAYS_FR.indexOf(wk);
      if (idx > lastCompletedWeekdayIdx) {
        lastCompletedWeekdayIdx = idx;
      }
    }
  }

  let cursorIdx = 0;

  for (const day of program.days) {
    const originalWeekday = (WEEKDAYS_FR.includes(day.weekdayName as WeekdayFr)
      ? day.weekdayName
      : 'Lundi') as WeekdayFr;
    const origIdx = WEEKDAYS_FR.indexOf(originalWeekday);
    const rec = completedSessions[day.dayId];

    if (rec) {
      const actualWeekday = completedDayMap.get(day.dayId) || originalWeekday;
      const wasShifted = actualWeekday !== originalWeekday;
      if (wasShifted) shiftedCount++;
      cursorIdx = Math.max(cursorIdx, WEEKDAYS_FR.indexOf(actualWeekday) + 1);

      adaptedDays.push({
        dayPlan: day,
        originalWeekday,
        effectiveWeekday: actualWeekday,
        wasShifted,
        isCompleted: true,
        completedOnWeekday: actualWeekday,
        completedDateLabel: rec.completedAt,
        adaptationNote: wasShifted
          ? `Fait ${actualWeekday} (prévu ${originalWeekday})`
          : `Validé ${actualWeekday}`
      });
      continue;
    }

    // Check if user manually pinned a weekday override for an upcoming session
    const manualOverride = customWeekdayOverrides[day.dayId];
    if (manualOverride && WEEKDAYS_FR.includes(manualOverride)) {
      const manualIdx = WEEKDAYS_FR.indexOf(manualOverride);
      usedWeekdayIndices.add(manualIdx);
      const wasShifted = manualOverride !== originalWeekday;
      if (wasShifted) shiftedCount++;
      cursorIdx = Math.max(cursorIdx, manualIdx + 1);

      adaptedDays.push({
        dayPlan: day,
        originalWeekday,
        effectiveWeekday: manualOverride,
        wasShifted,
        isCompleted: false,
        adaptationNote: wasShifted
          ? `Décalé à ${manualOverride} (au lieu de ${originalWeekday})`
          : undefined
      });
      continue;
    }

    // Automatic cascade if earlier session was delayed onto or past this session's original day
    let candidateIdx = Math.max(origIdx, cursorIdx);
    while (usedWeekdayIndices.has(candidateIdx) && candidateIdx < 6) {
      candidateIdx++;
    }
    if (candidateIdx > 6) {
      // Find any free day left in the week
      const freeIdx = WEEKDAYS_FR.findIndex((_, i) => !usedWeekdayIndices.has(i));
      candidateIdx = freeIdx !== -1 ? freeIdx : 6;
    }

    usedWeekdayIndices.add(candidateIdx);
    cursorIdx = candidateIdx + 1;

    const effectiveWeekday = WEEKDAYS_FR[candidateIdx];
    const wasShifted = effectiveWeekday !== originalWeekday;
    if (wasShifted) shiftedCount++;

    adaptedDays.push({
      dayPlan: day,
      originalWeekday,
      effectiveWeekday,
      wasShifted,
      isCompleted: false,
      adaptationNote: wasShifted
        ? `Adapté auto → ${effectiveWeekday} (initialement ${originalWeekday})`
        : undefined
    });
  }

  let coachAdaptationSummary =
    'Planning standard aligné : toutes tes séances suivent les jours prévus.';
  if (shiftedCount > 0) {
    const nextPending = adaptedDays.find(
      (d) => !d.isCompleted && !d.dayPlan.isRestDay
    );
    coachAdaptationSummary = nextPending
      ? `Planning adapté automatiquement (${shiftedCount} jour${
          shiftedCount > 1 ? 's' : ''
        } réajusté${shiftedCount > 1 ? 's' : ''}) : ta prochaine séance "${
          nextPending.dayPlan.shortLabel
        }" est calée sur ${nextPending.effectiveWeekday} pour optimiser ta récupération articulaire.`
      : `Semaine adaptée avec succès (${shiftedCount} décalage${
          shiftedCount > 1 ? 's' : ''
        } pris en compte).`;
  }

  return {
    adaptedDays,
    hasAnyShift: shiftedCount > 0,
    coachAdaptationSummary
  };
}

/**
 * ============================================================================
 * 4. OPENGYM MUSCLE RECOVERY & FATIGUE ENGINE (`recovery.js` port)
 * Computes recovery readiness per muscle group based on completed sessions
 * ============================================================================
 */
export interface MuscleRecoveryStatus {
  groupName: string;
  recoveryPct: number;
  statusLabel: 'Prêt (100%)' | 'Récupération active' | 'Fatigue musculaire';
  hoursRemaining: number;
  lastTrainedLabel: string;
  setsCompletedThisWeek: number;
  recommendedTargetSets: number;
}

export function calculateOpenGymMuscleRecovery(
  program: ProgramOption,
  completedSessions: Record<
    string,
    {
      dayId: string;
      completedAt: string;
      actualWeekday?: WeekdayFr;
      totalSets: number;
      totalVolumeKg: number;
    }
  >
): MuscleRecoveryStatus[] {
  const groups: {
    name: string;
    matchTags: string[];
    targetWeeklySets: number;
  }[] = [
    { name: 'Pectoraux', matchTags: ['Pectoraux', 'Pecs', 'Haut des Pecs', 'Haut Pecs', 'Dominante Poussée'], targetWeeklySets: 12 },
    { name: 'Dos & Trapèzes', matchTags: ['Dos', 'Dos Neutre', 'Dominante Tirage'], targetWeeklySets: 12 },
    { name: 'Épaules 3D', matchTags: ['Épaules', 'Arrière d’épaule', 'Épaules 3D'], targetWeeklySets: 12 },
    { name: 'Ischios & Fessiers (Genou)', matchTags: ['Ischios', 'Chaîne Postérieure', 'Abducteurs'], targetWeeklySets: 10 },
    { name: 'Quadriceps', matchTags: ['Quads', 'Presse Pieds Hauts', 'Presse 86 kg'], targetWeeklySets: 10 },
    { name: 'Biceps & Triceps', matchTags: ['Triceps', 'Biceps', 'Superset Bras', 'Bras'], targetWeeklySets: 10 }
  ];

  const todayIdx = WEEKDAYS_FR.indexOf(getTodayWeekdayFr());

  return groups.map((g) => {
    let setsDone = 0;
    let lastTrainedWeekday: WeekdayFr | null = null;
    let minDaysAgo = 99;

    for (const day of program.days) {
      if (day.isRestDay) continue;
      const hitsGroup = day.focusTags.some((t) =>
        g.matchTags.some((m) => t.toLowerCase().includes(m.toLowerCase()))
      );
      if (!hitsGroup) continue;

      const rec = completedSessions[day.dayId];
      if (rec) {
        setsDone += Math.max(3, Math.round(rec.totalSets * 0.45));
        const wk = (rec.actualWeekday || day.weekdayName) as WeekdayFr;
        const wkIdx = WEEKDAYS_FR.indexOf(wk);
        if (wkIdx !== -1) {
          const diffDays =
            todayIdx >= wkIdx ? todayIdx - wkIdx : 7 - (wkIdx - todayIdx);
          if (diffDays < minDaysAgo) {
            minDaysAgo = diffDays;
            lastTrainedWeekday = wk;
          }
        }
      }
    }

    if (!lastTrainedWeekday || minDaysAgo >= 3) {
      return {
        groupName: g.name,
        recoveryPct: 100,
        statusLabel: 'Prêt (100%)',
        hoursRemaining: 0,
        lastTrainedLabel: lastTrainedWeekday ? `Dernière : ${lastTrainedWeekday}` : 'Frais (Non sollicité)',
        setsCompletedThisWeek: Math.min(g.targetWeeklySets, setsDone),
        recommendedTargetSets: g.targetWeeklySets
      };
    }

    if (minDaysAgo === 0) {
      return {
        groupName: g.name,
        recoveryPct: 35,
        statusLabel: 'Fatigue musculaire',
        hoursRemaining: 48,
        lastTrainedLabel: `Entraîné aujourd'hui (${lastTrainedWeekday})`,
        setsCompletedThisWeek: Math.min(g.targetWeeklySets, setsDone),
        recommendedTargetSets: g.targetWeeklySets
      };
    }

    if (minDaysAgo === 1) {
      return {
        groupName: g.name,
        recoveryPct: 68,
        statusLabel: 'Récupération active',
        hoursRemaining: 24,
        lastTrainedLabel: `Entraîné hier (${lastTrainedWeekday})`,
        setsCompletedThisWeek: Math.min(g.targetWeeklySets, setsDone),
        recommendedTargetSets: g.targetWeeklySets
      };
    }

    return {
      groupName: g.name,
      recoveryPct: 92,
      statusLabel: 'Prêt (100%)',
      hoursRemaining: 6,
      lastTrainedLabel: `Entraîné ${lastTrainedWeekday}`,
      setsCompletedThisWeek: Math.min(g.targetWeeklySets, setsDone),
      recommendedTargetSets: g.targetWeeklySets
    };
  });
}

/**
 * ============================================================================
 * 5. OPENGYM BODY MEASUREMENTS (`measurements.js` port)
 * ============================================================================
 */
export interface BodyMeasurementEntry {
  id: string;
  dateLabel: string;
  weightKg: number;
  armCm: number;
  chestCm: number;
  waistCm: number;
  thighCm: number;
}

export const DEFAULT_BODY_MEASUREMENTS: BodyMeasurementEntry[] = [
  {
    id: 'init-1',
    dateLabel: 'Début Prog',
    weightKg: 66.5,
    armCm: 35.0,
    chestCm: 96.0,
    waistCm: 76.0,
    thighCm: 54.5
  },
  {
    id: 'init-2',
    dateLabel: 'Actuel',
    weightKg: 67.2,
    armCm: 35.6,
    chestCm: 97.5,
    waistCm: 76.0,
    thighCm: 55.2
  }
];
