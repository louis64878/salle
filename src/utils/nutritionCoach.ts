// Moteur nutrition : clôture quotidienne, historique, pesées et ajustement calorique adaptatif.
// Fonctions pures (aucun accès au DOM) pour rester testables et réutilisables côté App.

import {
  MEAL_SLOTS,
  QUICK_FOOD_BOOSTERS,
  MACRO_TARGETS_BY_DAY_TYPE,
  MacroTargets,
  QuickFoodBooster
} from '../data/nutritionData';
import type { PersistedNutritionState } from '../components/NutritionHealthView';

export type DayType = 'training' | 'rest';

export interface DailyNutritionSummary {
  date: string; // YYYY-MM-DD (heure locale)
  dayType: DayType;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  targetCalories: number;
  targetProteinG: number;
  waterMl: number;
  creatineTaken: boolean;
  mealsDone: number;
  plaisirMeals?: number;
}

export interface WeighInEntry {
  date: string; // YYYY-MM-DD
  kg: number;
}

const HISTORY_MAX_DAYS = 60;
const WEIGH_INS_MAX = 180;
export const MAX_CALORIE_ADJUSTMENT = 600;
export const CALORIE_STEP = 150;

// ------------------------------------------------------------------
// Dates locales (pas de toISOString : décalage UTC le soir en France)
// ------------------------------------------------------------------
export const toLocalDateKey = (d: Date = new Date()): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const dateKeyToUtcDays = (key: string): number => {
  const [y, m, d] = key.split('-').map(Number);
  return Math.floor(Date.UTC(y, (m || 1) - 1, d || 1) / 86_400_000);
};

export const daysBetween = (fromKey: string, toKey: string): number =>
  dateKeyToUtcDays(toKey) - dateKeyToUtcDays(fromKey);

export const shiftDateKey = (key: string, deltaDays: number): string => {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  date.setDate(date.getDate() + deltaDays);
  return toLocalDateKey(date);
};

// ------------------------------------------------------------------
// Objectifs du jour (base + ajustement adaptatif porté sur les glucides)
// ------------------------------------------------------------------
export const getAdjustedTargets = (
  dayType: DayType,
  calorieAdjustmentKcal = 0
): MacroTargets => {
  const base = MACRO_TARGETS_BY_DAY_TYPE[dayType];
  const adj = Math.max(-MAX_CALORIE_ADJUSTMENT, Math.min(MAX_CALORIE_ADJUSTMENT, calorieAdjustmentKcal));
  const calories = base.calories + adj;
  return {
    ...base,
    calories,
    carbsG: Math.max(0, base.carbsG + Math.round(adj / 4)),
    label: `${dayType === 'training' ? 'Jour Séance' : 'Jour Repos'} (${calories.toLocaleString('fr-FR')} kcal)`
  };
};

// ------------------------------------------------------------------
// Totaux consommés à partir des repas cochés + boosters
// ------------------------------------------------------------------
export const computeConsumedTotals = (state: PersistedNutritionState, dayType: DayType) => {
  let calories = 0;
  let proteinG = 0;
  let carbsG = 0;
  let fatsG = 0;
  let mealsDone = 0;
  let plaisirMeals = 0;

  MEAL_SLOTS.forEach((slot) => {
    if (!state.completedMealSlots?.[slot.slotId]) return;
    const selectedId = state.selectedMealOptionBySlot?.[slot.slotId] || slot.options[0].optionId;
    const option = slot.options.find((o) => o.optionId === selectedId) || slot.options[0];
    const m = dayType === 'training' ? option.trainingMacros : option.restMacros;
    calories += m.calories;
    proteinG += m.proteinG;
    carbsG += m.carbsG;
    fatsG += m.fatsG;
    mealsDone += 1;
    if (option.category === 'plaisir') plaisirMeals += 1;
  });

  QUICK_FOOD_BOOSTERS.forEach((b) => {
    const count = state.boosterCounts?.[b.boosterId] || 0;
    calories += b.calories * count;
    proteinG += b.proteinG * count;
    carbsG += b.carbsG * count;
    fatsG += b.fatsG * count;
  });

  return { calories, proteinG, carbsG, fatsG, mealsDone, plaisirMeals };
};

const hasAnyTracking = (state: PersistedNutritionState): boolean =>
  Object.values(state.completedMealSlots || {}).some(Boolean) ||
  Object.values(state.boosterCounts || {}).some((c) => c > 0) ||
  (state.waterIntakeMl || 0) > 0 ||
  Boolean(state.creatineTaken);

/**
 * Clôture automatique de la journée : si la date de suivi n'est plus aujourd'hui,
 * archive le bilan de la journée précédente dans l'historique puis remet à zéro
 * repas cochés, boosters, eau et créatine. Retourne null si rien à faire.
 */
export const rolloverNutritionDay = (
  state: PersistedNutritionState,
  todayKey: string
): PersistedNutritionState | null => {
  const trackedDate = state.trackingDate;

  // Premier lancement après la mise à jour : on adopte aujourd'hui sans rien effacer.
  if (!trackedDate) {
    return { ...state, trackingDate: todayKey };
  }
  if (trackedDate === todayKey) return null;

  const history = { ...(state.dailyHistory || {}) };

  if (hasAnyTracking(state)) {
    const dayType: DayType = state.lastEffectiveDayType || 'training';
    const totals = computeConsumedTotals(state, dayType);
    const targets = getAdjustedTargets(dayType, state.calorieAdjustmentKcal || 0);
    history[trackedDate] = {
      date: trackedDate,
      dayType,
      calories: totals.calories,
      proteinG: totals.proteinG,
      carbsG: totals.carbsG,
      fatsG: totals.fatsG,
      targetCalories: targets.calories,
      targetProteinG: targets.proteinG,
      waterMl: state.waterIntakeMl || 0,
      creatineTaken: Boolean(state.creatineTaken),
      mealsDone: totals.mealsDone,
      plaisirMeals: totals.plaisirMeals
    };
  }

  // On ne garde que les HISTORY_MAX_DAYS derniers jours
  Object.keys(history).forEach((k) => {
    if (daysBetween(k, todayKey) > HISTORY_MAX_DAYS) delete history[k];
  });

  return {
    ...state,
    trackingDate: todayKey,
    dailyHistory: history,
    completedMealSlots: {},
    boosterCounts: {},
    waterIntakeMl: 0,
    creatineTaken: false
  };
};

export const upsertWeighIn = (list: WeighInEntry[] | undefined, entry: WeighInEntry): WeighInEntry[] => {
  const next = (list || []).filter((w) => w.date !== entry.date);
  next.push(entry);
  next.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return next.slice(-WEIGH_INS_MAX);
};

// ------------------------------------------------------------------
// Coach adaptatif : tendance de poids + adhérence → recommandation
// ------------------------------------------------------------------
export type CoachStatus =
  | 'collecting' // pas assez de pesées
  | 'eat-the-plan' // le plan n'est pas mangé : augmenter les kcal ne servirait à rien
  | 'too-slow' // prise trop lente → +150 kcal
  | 'on-track'
  | 'too-fast'; // prise trop rapide → -150 kcal

export interface CoachReport {
  status: CoachStatus;
  latestKg: number | null;
  avgThisWeekKg: number | null;
  avgPrevWeekKg: number | null;
  weeklyChangeKg: number | null;
  weeklyChangePct: number | null;
  targetRangeKg: [number, number] | null; // gain hebdo visé
  adherencePct: number | null; // kcal mangées / objectif (7 derniers jours suivis)
  proteinAdherencePct: number | null;
  trackedDays: number;
  suggestedDeltaKcal: number; // à appliquer à calorieAdjustmentKcal
  weeksToGoal: number | null;
  headline: string;
  detail: string;
}

// Prise de masse sèche : +0,25 % à +0,5 % du poids de corps par semaine
const LEAN_BULK_MIN_PCT = 0.25;
const LEAN_BULK_MAX_PCT = 0.5;

const average = (values: number[]): number | null =>
  values.length ? values.reduce((s, v) => s + v, 0) / values.length : null;

export const buildCoachReport = (
  weighIns: WeighInEntry[] | undefined,
  history: Record<string, DailyNutritionSummary> | undefined,
  todayKey: string,
  targetWeightKg: number
): CoachReport => {
  const list = [...(weighIns || [])].sort((a, b) => (a.date < b.date ? -1 : 1));
  const latest = list.length ? list[list.length - 1] : null;

  // Moyennes glissantes : 7 derniers jours vs les 7 jours d'avant
  const inWindow = (from: number, to: number) =>
    list
      .filter((w) => {
        const age = daysBetween(w.date, todayKey);
        return age >= from && age <= to;
      })
      .map((w) => w.kg);
  const thisWeek = inWindow(0, 6);
  const prevWeek = inWindow(7, 13);
  const avgThis = average(thisWeek);
  const avgPrev = average(prevWeek);

  // Adhérence sur les 7 derniers jours archivés
  const recentDays = Object.values(history || {})
    .filter((d) => {
      const age = daysBetween(d.date, todayKey);
      return age >= 1 && age <= 7;
    });
  const adherencePct = recentDays.length
    ? Math.round(
        (recentDays.reduce((s, d) => s + d.calories, 0) /
          Math.max(1, recentDays.reduce((s, d) => s + d.targetCalories, 0))) *
          100
      )
    : null;
  const proteinAdherencePct = recentDays.length
    ? Math.round(
        (recentDays.reduce((s, d) => s + d.proteinG, 0) /
          Math.max(1, recentDays.reduce((s, d) => s + d.targetProteinG, 0))) *
          100
      )
    : null;

  const base = {
    latestKg: latest ? latest.kg : null,
    avgThisWeekKg: avgThis !== null ? Number(avgThis.toFixed(2)) : null,
    avgPrevWeekKg: avgPrev !== null ? Number(avgPrev.toFixed(2)) : null,
    adherencePct,
    proteinAdherencePct,
    trackedDays: recentDays.length
  };

  const refKg = avgThis ?? latest?.kg ?? null;
  const targetRangeKg: [number, number] | null = refKg
    ? [
        Number(((refKg * LEAN_BULK_MIN_PCT) / 100).toFixed(2)),
        Number(((refKg * LEAN_BULK_MAX_PCT) / 100).toFixed(2))
      ]
    : null;

  if (avgThis === null || avgPrev === null || thisWeek.length < 2 || prevWeek.length < 2) {
    const missingThis = Math.max(0, 2 - thisWeek.length);
    const missingPrev = Math.max(0, 2 - prevWeek.length);
    return {
      ...base,
      status: 'collecting',
      weeklyChangeKg: null,
      weeklyChangePct: null,
      targetRangeKg,
      suggestedDeltaKcal: 0,
      weeksToGoal: null,
      headline: 'Collecte des pesées en cours',
      detail:
        missingPrev > 0
          ? `Pèse-toi le matin à jeun, au moins 3 fois par semaine. Il faut 2 semaines de pesées pour mesurer une tendance fiable (encore ${missingThis + missingPrev} pesée(s) minimum).`
          : `Encore ${missingThis} pesée(s) cette semaine pour comparer avec la semaine dernière.`
    };
  }

  const weeklyChangeKg = Number((avgThis - avgPrev).toFixed(2));
  const weeklyChangePct = Number(((weeklyChangeKg / avgPrev) * 100).toFixed(2));
  const remainingKg = targetWeightKg - avgThis;
  const weeksToGoal =
    weeklyChangeKg > 0.02 && remainingKg > 0 ? Math.ceil(remainingKg / weeklyChangeKg) : null;

  const withChange = { ...base, weeklyChangeKg, weeklyChangePct, targetRangeKg, weeksToGoal };

  if (remainingKg <= 0) {
    return {
      ...withChange,
      status: 'on-track',
      suggestedDeltaKcal: 0,
      headline: 'Objectif de poids atteint',
      detail: `Moyenne de ${avgThis.toFixed(1)} kg ≥ objectif ${targetWeightKg} kg. Passe en maintien ou relève l'objectif.`
    };
  }

  // Le plan n'est pas mangé : on corrige l'assiette avant de toucher aux calories.
  if (adherencePct !== null && adherencePct < 90 && weeklyChangePct < LEAN_BULK_MIN_PCT) {
    return {
      ...withChange,
      status: 'eat-the-plan',
      suggestedDeltaKcal: 0,
      headline: `Plan mangé à ${adherencePct} % seulement`,
      detail:
        'La prise est lente parce que le plan n’est pas terminé, pas parce qu’il manque des calories. Finis les 4 repas avant d’augmenter l’objectif (les boosters liquides aident).'
    };
  }

  if (weeklyChangePct < LEAN_BULK_MIN_PCT) {
    return {
      ...withChange,
      status: 'too-slow',
      suggestedDeltaKcal: CALORIE_STEP,
      headline: `Prise trop lente (${weeklyChangeKg >= 0 ? '+' : ''}${weeklyChangeKg.toFixed(2)} kg/sem)`,
      detail: `Cible : +${targetRangeKg?.[0].toFixed(2)} à +${targetRangeKg?.[1].toFixed(2)} kg/sem. Ajoute ${CALORIE_STEP} kcal/jour (en glucides) et réévalue dans 2 semaines.`
    };
  }

  // Petite marge (+0,15 %) pour ne pas sur-réagir au bruit de la balance
  if (weeklyChangePct > LEAN_BULK_MAX_PCT + 0.15) {
    return {
      ...withChange,
      status: 'too-fast',
      suggestedDeltaKcal: -CALORIE_STEP,
      headline: `Prise trop rapide (+${weeklyChangeKg.toFixed(2)} kg/sem)`,
      detail: `Au-delà de +${targetRangeKg?.[1].toFixed(2)} kg/sem, l’excédent part surtout en gras. Retire ${CALORIE_STEP} kcal/jour.`
    };
  }

  return {
    ...withChange,
    status: 'on-track',
    suggestedDeltaKcal: 0,
    headline: `Dans la cible (+${weeklyChangeKg.toFixed(2)} kg/sem)`,
    detail: weeksToGoal
      ? `À ce rythme : ${targetWeightKg} kg dans ~${weeksToGoal} semaines. Ne change rien.`
      : 'Ne change rien, continue le plan.'
  };
};

// ------------------------------------------------------------------
// « Reste à manger » : combinaison de boosters qui comble l'écart du jour
// ------------------------------------------------------------------
export interface BoosterSuggestion {
  booster: QuickFoodBooster;
  count: number;
}

export const BOOSTER_GAP_MAX_KCAL = 700;

export const suggestBoostersForGap = (
  remainingKcal: number,
  remainingProteinG: number
): BoosterSuggestion[] => {
  // Au-delà de ~700 kcal, c'est un vrai repas qui manque, pas un en-cas.
  if (remainingKcal < 120 || remainingKcal > BOOSTER_GAP_MAX_KCAL) return [];
  const result: Record<string, BoosterSuggestion> = {};
  let kcal = remainingKcal;
  let prot = remainingProteinG;
  let guard = 0;

  while (kcal >= 120 && guard < 3) {
    guard += 1;
    // Priorité aux protéines tant qu'il en manque, sinon le booster le plus dense en kcal.
    // Jamais plus de 2 fois le même booster.
    const pool = [...QUICK_FOOD_BOOSTERS].filter(
      (b) => b.calories <= kcal + 80 && (result[b.boosterId]?.count || 0) < 2
    );
    if (!pool.length) break;
    pool.sort((a, b) =>
      prot > 10 ? b.proteinG / b.calories - a.proteinG / a.calories : b.calories - a.calories
    );
    const pick = pool[0];
    const existing = result[pick.boosterId];
    result[pick.boosterId] = { booster: pick, count: (existing?.count || 0) + 1 };
    kcal -= pick.calories;
    prot -= pick.proteinG;
  }

  return Object.values(result);
};

/** Repas plaisir validés sur les 7 derniers jours (aujourd'hui inclus). */
export const countPlaisirMealsLast7Days = (
  history: Record<string, DailyNutritionSummary> | undefined,
  todayKey: string,
  todayPlaisirMeals: number
): number =>
  Object.values(history || {}).reduce((sum, d) => {
    const age = daysBetween(d.date, todayKey);
    return age >= 1 && age <= 6 ? sum + (d.plaisirMeals || 0) : sum;
  }, todayPlaisirMeals);
