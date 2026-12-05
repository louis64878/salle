import React, { useMemo, useState } from 'react';
import { Scale, Target, TrendingUp, TrendingDown, Minus, Plus, Sparkles, Check } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  Cell
} from 'recharts';
import type { PersistedNutritionState } from './NutritionHealthView';
import {
  buildCoachReport,
  suggestBoostersForGap,
  upsertWeighIn,
  shiftDateKey,
  MAX_CALORIE_ADJUSTMENT,
  BOOSTER_GAP_MAX_KCAL,
  CoachStatus
} from '../utils/nutritionCoach';

interface NutritionCoachPanelProps {
  nutritionState: PersistedNutritionState;
  onUpdateNutritionState: (
    updater: (prev: PersistedNutritionState) => PersistedNutritionState
  ) => void;
  todayKey: string;
  targetWeightKg: number;
  targetCalories: number;
  targetProteinG: number;
  consumedCalories: number;
  consumedProteinG: number;
  calorieAdjustmentKcal: number;
}

const STATUS_STYLE: Record<CoachStatus, { tone: string; dot: string }> = {
  collecting: { tone: 'text-[#6E6E73] dark:text-[#98989D]', dot: 'bg-[#8E8E93]' },
  'eat-the-plan': { tone: 'text-[#C25E00] dark:text-[#FF9F0A]', dot: 'bg-[#FF9500]' },
  'too-slow': { tone: 'text-[#C25E00] dark:text-[#FF9F0A]', dot: 'bg-[#FF9500]' },
  'on-track': { tone: 'text-[#1D833A] dark:text-[#30D158]', dot: 'bg-[#34C759]' },
  'too-fast': { tone: 'text-[#D70015] dark:text-[#FF453A]', dot: 'bg-[#FF3B30]' }
};

const WEEKDAY_SHORT = ['Di', 'Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa'];

export const NutritionCoachPanel: React.FC<NutritionCoachPanelProps> = ({
  nutritionState,
  onUpdateNutritionState,
  todayKey,
  targetWeightKg,
  targetCalories,
  targetProteinG,
  consumedCalories,
  consumedProteinG,
  calorieAdjustmentKcal
}) => {
  const weighIns = nutritionState.weighIns || [];
  const todayWeighIn = weighIns.find((w) => w.date === todayKey);
  const lastKg = weighIns.length ? weighIns[weighIns.length - 1].kg : 67;
  const [weightInput, setWeightInput] = useState<string>(
    todayWeighIn ? String(todayWeighIn.kg) : ''
  );
  const [targetInput, setTargetInput] = useState<string>(String(targetWeightKg));

  const report = useMemo(
    () => buildCoachReport(weighIns, nutritionState.dailyHistory, todayKey, targetWeightKg),
    [weighIns, nutritionState.dailyHistory, todayKey, targetWeightKg]
  );

  const remainingKcal = Math.max(0, targetCalories - consumedCalories);
  const remainingProtein = Math.max(0, targetProteinG - consumedProteinG);
  const boosterPlan = suggestBoostersForGap(remainingKcal, remainingProtein);

  // 7 derniers jours (aujourd'hui inclus, en direct)
  const weekChartData = useMemo(() => {
    const rows = [];
    for (let i = 6; i >= 0; i -= 1) {
      const key = shiftDateKey(todayKey, -i);
      const [y, m, d] = key.split('-').map(Number);
      const label = WEEKDAY_SHORT[new Date(y, m - 1, d).getDay()];
      if (i === 0) {
        rows.push({ key, label: 'Auj.', kcal: consumedCalories, target: targetCalories, live: true });
      } else {
        const h = nutritionState.dailyHistory?.[key];
        rows.push({ key, label, kcal: h ? h.calories : 0, target: h ? h.targetCalories : 0, live: false });
      }
    }
    return rows;
  }, [nutritionState.dailyHistory, todayKey, consumedCalories, targetCalories]);

  const yTop =
    Math.ceil((Math.max(targetCalories, ...weekChartData.map((r) => r.kcal)) * 1.05) / 1000) * 1000;

  const handleSaveWeighIn = () => {
    const kg = Number(weightInput.replace(',', '.'));
    if (!Number.isFinite(kg) || kg < 30 || kg > 250) return;
    onUpdateNutritionState((prev) => ({
      ...prev,
      weighIns: upsertWeighIn(prev.weighIns, { date: todayKey, kg: Number(kg.toFixed(1)) })
    }));
  };

  const handleSaveTarget = () => {
    const kg = Number(targetInput.replace(',', '.'));
    if (!Number.isFinite(kg) || kg < 30 || kg > 250) return;
    onUpdateNutritionState((prev) => ({ ...prev, targetWeightKg: Number(kg.toFixed(1)) }));
  };

  const applyAdjustment = (delta: number) => {
    onUpdateNutritionState((prev) => {
      const current = prev.calorieAdjustmentKcal || 0;
      const next = Math.max(-MAX_CALORIE_ADJUSTMENT, Math.min(MAX_CALORIE_ADJUSTMENT, current + delta));
      return { ...prev, calorieAdjustmentKcal: next };
    });
  };

  const addBoosters = () => {
    onUpdateNutritionState((prev) => {
      const counts = { ...prev.boosterCounts };
      boosterPlan.forEach(({ booster, count }) => {
        counts[booster.boosterId] = Math.min(6, (counts[booster.boosterId] || 0) + count);
      });
      return { ...prev, boosterCounts: counts };
    });
  };

  const style = STATUS_STYLE[report.status];
  const TrendIcon =
    report.weeklyChangeKg === null ? Scale : report.weeklyChangeKg >= 0 ? TrendingUp : TrendingDown;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
      {/* RESTE À MANGER */}
      <div className="p-3 rounded-[14px] bg-[#F2F2F7] dark:bg-[#2C2C2E] space-y-2">
        <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
          <Target className="w-4 h-4 text-[#FF9500] dark:text-[#FF9F0A]" />
          <span>Reste à manger aujourd’hui</span>
        </div>
        {remainingKcal === 0 ? (
          <div className="text-[12px] font-semibold text-[#1D833A] dark:text-[#30D158] flex items-center gap-1">
            <Check className="w-3.5 h-3.5" /> Objectif calorique atteint
          </div>
        ) : (
          <div className="flex items-baseline gap-3 tabular-nums">
            <div>
              <span className="text-[22px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {remainingKcal}
              </span>
              <span className="text-[11px] text-[#6E6E73] dark:text-[#98989D] ml-1">kcal</span>
            </div>
            <div>
              <span className="text-[16px] font-semibold text-[#1D833A] dark:text-[#30D158]">
                {remainingProtein}
              </span>
              <span className="text-[11px] text-[#6E6E73] dark:text-[#98989D] ml-1">g prot.</span>
            </div>
          </div>
        )}
        {remainingKcal > BOOSTER_GAP_MAX_KCAL && consumedCalories > 0 && (
          <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
            Il manque encore un vrai repas : coche-le quand il est mangé plutôt que d’empiler des en-cas.
          </div>
        )}
        {boosterPlan.length > 0 && consumedCalories > 0 && (
          <div className="space-y-1.5">
            <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
              Si un repas a sauté, comble avec :{' '}
              <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {boosterPlan.map((b) => `${b.count}× ${b.booster.label.replace(/^\+\s*/, '')}`).join(' + ')}
              </span>
            </div>
            <button
              type="button"
              onClick={addBoosters}
              className="min-h-[30px] px-3 rounded-full bg-[#FF9500]/14 dark:bg-[#FF9F0A]/20 text-[#C25E00] dark:text-[#FF9F0A] text-[11px] font-semibold flex items-center gap-1"
            >
              <Plus className="w-3 h-3" /> Ajouter ces boosters
            </button>
          </div>
        )}
        <div className="text-[10px] text-[#86868B] dark:text-[#8E8E93]">
          Remise à zéro automatique à minuit · la journée est archivée dans l’historique.
        </div>
      </div>

      {/* PESÉE + COACH ADAPTATIF */}
      <div className="p-3 rounded-[14px] bg-[#F2F2F7] dark:bg-[#2C2C2E] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            <TrendIcon className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
            <span>Coach prise de masse</span>
          </div>
          {calorieAdjustmentKcal !== 0 && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] tabular-nums">
              {calorieAdjustmentKcal > 0 ? '+' : ''}
              {calorieAdjustmentKcal} kcal/j
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            placeholder={`Pesée du jour (${lastKg.toFixed(1)})`}
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            className="flex-1 min-w-0 min-h-[32px] px-3 rounded-full bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.1] text-[12px] text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums"
          />
          <button
            type="button"
            onClick={handleSaveWeighIn}
            className="min-h-[32px] px-3 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white text-[11px] font-semibold shrink-0"
          >
            {todayWeighIn ? 'Corriger' : 'Peser'}
          </button>
        </div>

        <div className="space-y-0.5">
          <div className={`text-[12px] font-semibold flex items-center gap-1.5 ${style.tone}`}>
            <span className={`w-2 h-2 rounded-full shrink-0 ${style.dot}`} />
            <span>{report.headline}</span>
          </div>
          <p className="text-[11px] leading-snug text-[#6E6E73] dark:text-[#98989D]">{report.detail}</p>
        </div>

        <div className="grid grid-cols-3 gap-1.5 text-center tabular-nums">
          <div className="rounded-[10px] bg-white dark:bg-[#1C1C1E] py-1">
            <div className="text-[10px] text-[#86868B]">Moy. 7j</div>
            <div className="text-[12px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              {report.avgThisWeekKg !== null ? `${report.avgThisWeekKg.toFixed(1)} kg` : '—'}
            </div>
          </div>
          <div className="rounded-[10px] bg-white dark:bg-[#1C1C1E] py-1">
            <div className="text-[10px] text-[#86868B]">Plan mangé</div>
            <div className="text-[12px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              {report.adherencePct !== null ? `${report.adherencePct} %` : '—'}
            </div>
          </div>
          <div className="rounded-[10px] bg-white dark:bg-[#1C1C1E] py-1">
            <div className="text-[10px] text-[#86868B]">Protéines</div>
            <div className="text-[12px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              {report.proteinAdherencePct !== null ? `${report.proteinAdherencePct} %` : '—'}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          {report.suggestedDeltaKcal !== 0 ? (
            <button
              type="button"
              onClick={() => applyAdjustment(report.suggestedDeltaKcal)}
              className="min-h-[30px] px-3 rounded-full bg-[#34C759] dark:bg-[#30D158] text-white text-[11px] font-semibold flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              Appliquer {report.suggestedDeltaKcal > 0 ? '+' : ''}
              {report.suggestedDeltaKcal} kcal/j
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => applyAdjustment(-50)}
              className="w-7 h-7 rounded-full bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.1] text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center"
              aria-label="Retirer 50 kcal"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="text-[10px] text-[#86868B] tabular-nums">±50</span>
            <button
              type="button"
              onClick={() => applyAdjustment(50)}
              className="w-7 h-7 rounded-full bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.1] text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center"
              aria-label="Ajouter 50 kcal"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-[#6E6E73] dark:text-[#98989D]">
          <span>Objectif</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.5"
            value={targetInput}
            onChange={(e) => setTargetInput(e.target.value)}
            onBlur={handleSaveTarget}
            className="w-16 min-h-[26px] px-2 rounded-full bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.1] text-[11px] text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums"
          />
          <span>kg{report.weeksToGoal ? ` · ~${report.weeksToGoal} sem.` : ''}</span>
        </div>
      </div>

      {/* HISTORIQUE 7 JOURS */}
      <div className="p-3 rounded-[14px] bg-[#F2F2F7] dark:bg-[#2C2C2E] space-y-1.5">
        <div className="flex items-center justify-between text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
          <span>7 derniers jours</span>
          <span className="text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D]">
            {report.trackedDays} j archivé(s)
          </span>
        </div>
        <div className="h-[132px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekChartData} margin={{ top: 6, right: 4, left: -6, bottom: 0 }}>
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#8E8E93' }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fontSize: 9, fill: '#8E8E93' }}
                axisLine={false}
                tickLine={false}
                width={30}
                domain={[0, yTop]}
                ticks={Array.from({ length: yTop / 1000 + 1 }, (_, i) => i * 1000)}
                tickFormatter={(v: number) => (v === 0 ? '0' : `${v / 1000}k`)}
              />
              <ReferenceLine y={targetCalories} stroke="#8E8E93" strokeDasharray="4 3" />
              <RechartsTooltip
                cursor={{ fill: 'rgba(142,142,147,0.12)' }}
                formatter={(value) => [`${value} kcal`, 'Mangé']}
                labelFormatter={(label) => String(label)}
              />
              <Bar dataKey="kcal" radius={[5, 5, 0, 0]} isAnimationActive={false}>
                {weekChartData.map((row) => {
                  const ratio = row.target > 0 ? row.kcal / row.target : 0;
                  const color = row.live
                    ? '#0A84FF'
                    : ratio >= 0.95
                      ? '#34C759'
                      : ratio >= 0.8
                        ? '#FF9500'
                        : '#FF3B30';
                  return <Cell key={row.key} fill={color} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="text-[10px] text-[#86868B] dark:text-[#8E8E93]">
          Vert ≥ 95 % de l’objectif · orange ≥ 80 % · rouge en dessous · pointillé = objectif du jour.
        </div>
      </div>
    </div>
  );
};
