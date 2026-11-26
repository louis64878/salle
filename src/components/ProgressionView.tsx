import React, { useState } from 'react';
import {
  CheckCircle2,
  Calendar,
  TrendingUp,
  RotateCcw,
  ArrowUpRight,
  FileText,
  Activity,
  Trophy,
  Ruler,
  Plus,
  Sparkles,
  CalendarClock
} from 'lucide-react';
import {
  ProgramOption,
  BENCHMARK_REFERENCES,
  WeeklyHistoryEntry
} from '../data/workoutData';
import {
  WEEKDAYS_FR,
  WeekdayFr,
  computeAdaptedWeeklySchedule,
  calculateOpenGymMuscleRecovery,
  calculateEstimated1RM,
  BodyMeasurementEntry,
  DEFAULT_BODY_MEASUREMENTS
} from '../utils/openGymEngine';

export interface CompletedSessionRecord {
  dayId: string;
  programId: 'pplul' | 'ulul';
  completedAt: string;
  actualWeekday?: WeekdayFr;
  totalSets: number;
  totalVolumeKg: number;
}

interface ProgressionViewProps {
  activeProgram: ProgramOption;
  completedSessions: Record<string, CompletedSessionRecord>;
  customWeekdayOverrides?: Record<string, WeekdayFr>;
  monthlyValidatedDays?: Record<
    string,
    { dayNumber: number; label: string; completedAt: string }
  >;
  weeklyHistoryByBenchmark: Record<string, WeeklyHistoryEntry[]>;
  bodyMeasurements?: BodyMeasurementEntry[];
  onToggleDayCompletedManual: (
    dayId: string,
    dayTitle: string,
    chosenWeekday?: WeekdayFr
  ) => void;
  onToggleMonthlySquare?: (dayNumber: number) => void;
  onResetMonthlySquares?: () => void;
  onChangeSessionWeekday?: (dayId: string, newWeekday: WeekdayFr) => void;
  onResetCustomWeekdays?: () => void;
  onAddBodyMeasurement?: (entry: Omit<BodyMeasurementEntry, 'id'>) => void;
  onJumpToWorkoutDay: (dayId: string) => void;
  onResetCurrentWeekCheckboxes: () => void;
  onOpenWeeklyReport: () => void;
}

export const ProgressionView: React.FC<ProgressionViewProps> = ({
  activeProgram,
  completedSessions,
  customWeekdayOverrides = {},
  monthlyValidatedDays = {},
  weeklyHistoryByBenchmark,
  bodyMeasurements = DEFAULT_BODY_MEASUREMENTS,
  onToggleDayCompletedManual,
  onToggleMonthlySquare,
  onResetMonthlySquares,
  onChangeSessionWeekday,
  onResetCustomWeekdays,
  onAddBodyMeasurement,
  onJumpToWorkoutDay,
  onResetCurrentWeekCheckboxes,
  onOpenWeeklyReport
}) => {
  const [selectedMuscleFilter, setSelectedMuscleFilter] = useState<string>('Tous');
  const [selectedBenchmarkId, setSelectedBenchmarkId] = useState<string>(
    BENCHMARK_REFERENCES[0].id
  );
  const [showAddMeasurement, setShowAddMeasurement] = useState<boolean>(false);

  const latestMeas =
    bodyMeasurements[bodyMeasurements.length - 1] || DEFAULT_BODY_MEASUREMENTS[1];
  const firstMeas = bodyMeasurements[0] || DEFAULT_BODY_MEASUREMENTS[0];

  const [newWeightKg, setNewWeightKg] = useState<number>(latestMeas.weightKg);
  const [newArmCm, setNewArmCm] = useState<number>(latestMeas.armCm);
  const [newChestCm, setNewChestCm] = useState<number>(latestMeas.chestCm);
  const [newWaistCm, setNewWaistCm] = useState<number>(latestMeas.waistCm);
  const [newThighCm, setNewThighCm] = useState<number>(latestMeas.thighCm);

  const workoutDaysOnly = activeProgram.days.filter((d) => !d.isRestDay);
  const completedCountThisWeek = workoutDaysOnly.filter(
    (d) => Boolean(completedSessions[d.dayId])
  ).length;
  const completionPct = Math.round(
    (completedCountThisWeek / (workoutDaysOnly.length || 1)) * 100
  );

  // Build the 30-Square Monthly Grid (J1 to J30)
  const completedSessionsList = Object.values(completedSessions);
  const thirtySquares = Array.from({ length: 30 }, (_, idx) => {
    const dayNumber = idx + 1;
    const explicitRecord = monthlyValidatedDays[String(dayNumber)];
    // Also fallback-highlight squares 1..N for any currently validated sessions if monthlyValidatedDays is empty
    const autoFromCompleted =
      Object.keys(monthlyValidatedDays).length === 0 &&
      idx < completedSessionsList.length
        ? completedSessionsList[idx]
        : undefined;
    const isGreen = Boolean(explicitRecord || autoFromCompleted);
    const label =
      explicitRecord?.label ||
      (autoFromCompleted ? `Séance (${autoFromCompleted.actualWeekday || 'Validée'})` : `Jour ${dayNumber}`);
    return {
      dayNumber,
      isGreen,
      label
    };
  });

  const greenMonthlyCount = thirtySquares.filter((sq) => sq.isGreen).length;
  const greenMonthlyPct = Math.round((greenMonthlyCount / 30) * 100);

  // OpenGym Dynamic Schedule Adaptation
  const { adaptedDays, hasAnyShift, coachAdaptationSummary } =
    computeAdaptedWeeklySchedule(
      activeProgram,
      completedSessions,
      customWeekdayOverrides
    );

  // OpenGym Muscle Recovery Status
  const muscleRecoveryList = calculateOpenGymMuscleRecovery(
    activeProgram,
    completedSessions
  );

  const muscleCategories = [
    'Tous',
    'Pectoraux',
    'Dos',
    'Épaules',
    'Jambes (Ischios)',
    'Jambes (Quads)',
    'Jambes (Global)',
    'Bras'
  ];

  const filteredBenchmarks =
    selectedMuscleFilter === 'Tous'
      ? BENCHMARK_REFERENCES
      : BENCHMARK_REFERENCES.filter((b) => b.muscleGroup === selectedMuscleFilter);

  const activeBenchmark =
    BENCHMARK_REFERENCES.find((b) => b.id === selectedBenchmarkId) ||
    BENCHMARK_REFERENCES[0];
  const activeHistory = weeklyHistoryByBenchmark[activeBenchmark.id] || [];
  const latestHistEntry = activeHistory[activeHistory.length - 1];
  const activeOneRM = latestHistEntry
    ? calculateEstimated1RM(latestHistEntry.weight, latestHistEntry.reps)
    : calculateEstimated1RM(activeBenchmark.newNumericWeight, activeBenchmark.targetRepsMin);

  const chartWidth = 560;
  const chartHeight = 165;
  const padX = 44;
  const padY = 22;
  const weights = activeHistory.map((h) => h.weight);
  const minW = Math.floor(Math.min(...weights, activeBenchmark.oldNumericWeight) * 0.9);
  const maxW = Math.ceil(Math.max(...weights, activeBenchmark.newNumericWeight) * 1.05);

  const getPointCoords = (index: number, weight: number) => {
    const x =
      padX +
      (index / Math.max(1, activeHistory.length - 1)) * (chartWidth - padX * 2);
    const y =
      chartHeight -
      padY -
      ((weight - minW) / Math.max(1, maxW - minW)) * (chartHeight - padY * 2);
    return { x, y };
  };

  const polylinePoints = activeHistory
    .map((h, i) => {
      const { x, y } = getPointCoords(i, h.weight);
      return `${x},${y}`;
    })
    .join(' ');

  const handleSaveMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddBodyMeasurement) return;
    onAddBodyMeasurement({
      dateLabel: new Date().toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit'
      }),
      weightKg: Number(newWeightKg),
      armCm: Number(newArmCm),
      chestCm: Number(newChestCm),
      waistCm: Number(newWaistCm),
      thighCm: Number(newThighCm)
    });
    setShowAddMeasurement(false);
  };

  return (
    <div className="space-y-5">
      {/* SECTION 0: GRILLE DE 30 CARRÉS VERTS POUR 1 MOIS D'ASSIDUITÉ */}
      <section className="apple-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div>
            <div className="text-[12px] text-[#6E6E73] dark:text-[#98989D] flex items-center gap-1.5 flex-wrap font-medium">
              <CheckCircle2 className="w-4 h-4 text-[#34C759] dark:text-[#30D158]" />
              <span>Assiduité sur 30 jours</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-semibold text-[#1D833A] dark:text-[#30D158]">
                {greenMonthlyCount} / 30 validés ({greenMonthlyPct}%)
              </span>
            </div>
            <h2 className="text-[20px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] mt-1">
              Régularité Mensuelle
            </h2>
            <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] mt-0.5">
              Chaque séance validée allume automatiquement une case. Touchez n&apos;importe quel jour pour ajuster manuellement.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            {onResetMonthlySquares && greenMonthlyCount > 0 && (
              <button
                type="button"
                onClick={onResetMonthlySquares}
                className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[12px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Nouveau mois</span>
              </button>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 mb-3.5">
          <div className="w-full h-2 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#34C759] dark:bg-[#30D158] rounded-full transition-all duration-300"
              style={{ width: `${greenMonthlyPct}%` }}
            />
          </div>
        </div>

        {/* 30 Interactive Green Squares Grid */}
        <div className="grid grid-cols-6 sm:grid-cols-10 gap-2 mt-2">
          {thirtySquares.map((sq) => (
            <button
              key={sq.dayNumber}
              type="button"
              onClick={() => {
                if (onToggleMonthlySquare) {
                  onToggleMonthlySquare(sq.dayNumber);
                }
              }}
              title={
                sq.isGreen
                  ? `Jour ${sq.dayNumber}/30 validé (${sq.label}) — Cliquer pour décocher`
                  : `Jour ${sq.dayNumber}/30 — Cliquer pour valider`
              }
              aria-label={`Jour ${sq.dayNumber} sur 30`}
              className={`h-12 rounded-[12px] border font-mono transition-all flex flex-col items-center justify-center select-none ${
                sq.isGreen
                  ? 'bg-[#34C759] dark:bg-[#30D158] border-[#2DB84F] dark:border-[#30D158] text-white font-bold shadow-[0_2px_6px_rgba(52,199,89,0.28)]'
                  : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] border-transparent text-[#6E6E73] dark:text-[#98989D] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              <span className="text-[10px] leading-none">J{sq.dayNumber}</span>
              <span className="text-[12px] leading-none mt-1 font-bold">
                {sq.isGreen ? '✓' : '·'}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* SECTION 1: TABLEAU D'ASSIDUITÉ & ADAPTATION DYNAMIQUE DES JOURS */}
      <section className="apple-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div>
            <div className="text-[12px] text-[#6E6E73] dark:text-[#98989D] flex items-center gap-1.5 flex-wrap font-medium">
              <Calendar className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
              <span>Planning Adaptatif</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-semibold text-[#1D833A] dark:text-[#30D158]">
                {completedCountThisWeek}/{workoutDaysOnly.length} séances ({completionPct}%)
              </span>
            </div>
            <h2 className="text-[20px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] mt-1">
              Validation &amp; Jours Effectifs ({activeProgram.code})
            </h2>
            <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] mt-0.5">
              Modifiez le jour réel d&apos;une séance pour adapter automatiquement le reste de votre semaine.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 flex-wrap">
            {hasAnyShift && onResetCustomWeekdays && (
              <button
                onClick={onResetCustomWeekdays}
                className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#FF9500]/12 dark:bg-[#FF9F0A]/16 text-[#C25E00] dark:text-[#FF9F0A] hover:bg-[#FF9500]/20 font-semibold text-[12px] flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <CalendarClock className="w-3.5 h-3.5" />
                <span>Réinitialiser jours</span>
              </button>
            )}

            <button
              onClick={onOpenWeeklyReport}
              className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] hover:bg-[#0066D6] text-white font-semibold text-[12px] flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Bilan Hebdo</span>
            </button>

            <button
              onClick={onResetCurrentWeekCheckboxes}
              className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[12px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Nouvelle semaine</span>
            </button>
          </div>
        </div>

        {/* Dynamic Adaptation Status Banner */}
        <div
          className={`mt-4 px-4 py-3 rounded-[14px] flex items-center gap-2.5 text-[13px] ${
            hasAnyShift
              ? 'bg-[#FF9500]/10 dark:bg-[#FF9F0A]/15 text-[#8F4700] dark:text-[#FF9F0A]'
              : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#98989D]'
          }`}
        >
          <Sparkles className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF] shrink-0" />
          <span>{coachAdaptationSummary}</span>
        </div>

        {/* Interactive Weekly Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5 mt-4">
          {adaptedDays.map((slot) => {
            const { dayPlan: day, originalWeekday, effectiveWeekday, wasShifted, isCompleted } =
              slot;

            if (day.isRestDay) {
              return (
                <div
                  key={day.dayId}
                  className="rounded-[16px] p-3.5 bg-[#F2F2F7]/80 dark:bg-[#2C2C2E]/70 border border-black/[0.04] dark:border-white/[0.06] flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] text-[#6E6E73] dark:text-[#98989D] font-semibold uppercase tracking-[0.03em]">
                        {effectiveWeekday}
                      </span>
                      {wasShifted && (
                        <span className="text-[10px] text-[#C25E00] dark:text-[#FF9F0A]">
                          (prévu {originalWeekday.slice(0, 3)})
                        </span>
                      )}
                    </div>
                    <h3 className="text-[14px] font-bold text-[#6E6E73] dark:text-[#98989D] mt-1">
                      Repos
                    </h3>
                  </div>
                  <div className="mt-3 pt-2 border-t border-black/[0.06] dark:border-white/[0.08] text-[11px] text-[#86868B] dark:text-[#98989D]">
                    Récupération active
                  </div>
                </div>
              );
            }

            return (
              <div
                key={day.dayId}
                className={`rounded-[16px] p-3.5 border transition-all flex flex-col justify-between ${
                  isCompleted
                    ? 'bg-[#34C759]/8 dark:bg-[#30D158]/14 border-[#34C759]/45 dark:border-[#30D158]/45'
                    : wasShifted
                    ? 'bg-white dark:bg-[#2C2C2E] border-[#FF9500]/45 dark:border-[#FF9F0A]/50'
                    : 'bg-[#F2F2F7]/65 dark:bg-[#2C2C2E]/85 border-black/[0.05] dark:border-white/[0.07]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <div>
                      <span
                        className={`text-[11px] font-semibold uppercase tracking-[0.03em] ${
                          isCompleted
                            ? 'text-[#1D833A] dark:text-[#30D158]'
                            : wasShifted
                            ? 'text-[#C25E00] dark:text-[#FF9F0A]'
                            : 'text-[#6E6E73] dark:text-[#98989D]'
                        }`}
                      >
                        {effectiveWeekday}
                      </span>
                      {wasShifted && (
                        <span className="block text-[10px] text-[#86868B] dark:text-[#98989D]">
                          initial : {originalWeekday}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleDayCompletedManual(day.dayId, day.title, effectiveWeekday)
                      }
                      className={`min-h-[34px] min-w-[34px] rounded-full flex items-center justify-center transition-colors ${
                        isCompleted
                          ? 'bg-[#34C759] dark:bg-[#30D158] text-white'
                          : 'bg-white dark:bg-[#1C1C1E] border border-black/[0.1] dark:border-white/[0.14] text-[#86868B] dark:text-[#98989D] hover:border-[#34C759] dark:hover:border-[#30D158] hover:text-[#34C759] dark:hover:text-[#30D158]'
                      }`}
                      title={
                        isCompleted
                          ? 'Séance validée (cliquer pour décocher)'
                          : 'Valider cette séance'
                      }
                      aria-label={`Cocher la séance ${day.shortLabel}`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  </div>

                  <h3 className="text-[15px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] mt-1">
                    {day.shortLabel}
                  </h3>
                  <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D] mt-0.5 line-clamp-1">
                    {day.focusTags.join(' · ')}
                  </p>

                  {/* Day-of-week selector */}
                  <div className="mt-3 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                    <label className="block text-[10px] text-[#6E6E73] dark:text-[#98989D] mb-1 font-medium">
                      {isCompleted ? 'Fait le :' : 'Planifié le :'}
                    </label>
                    <select
                      value={effectiveWeekday}
                      onChange={(e) => {
                        const newDay = e.target.value as WeekdayFr;
                        if (onChangeSessionWeekday) {
                          onChangeSessionWeekday(day.dayId, newDay);
                        }
                      }}
                      className="w-full min-h-[32px] px-2 py-1 rounded-[10px] bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] text-[12px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#007AFF] dark:focus:border-[#0A84FF]"
                    >
                      {WEEKDAYS_FR.map((wk) => (
                        <option key={wk} value={wk} className="bg-white dark:bg-[#1C1C1E]">
                          {wk} {wk === originalWeekday ? '(Prévu)' : '(Adapté)'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-3 pt-2 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
                  {isCompleted ? (
                    <span className="text-[11px] text-[#1D833A] dark:text-[#30D158] font-semibold">
                      Validée ✓
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#86868B] dark:text-[#98989D]">À faire</span>
                  )}
                  <button
                    type="button"
                    onClick={() => onJumpToWorkoutDay(day.dayId)}
                    className="text-[12px] font-semibold text-[#007AFF] dark:text-[#0A84FF] hover:text-[#0066D6] inline-flex items-center gap-0.5"
                  >
                    <span>Ouvrir</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: OPENGYM MUSCLE RECOVERY & READINESS */}
      <section className="apple-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div>
            <div className="text-[12px] text-[#6E6E73] dark:text-[#98989D] flex items-center gap-1.5 font-medium">
              <Activity className="w-4 h-4 text-[#FF3B30] dark:text-[#FF453A]" />
              <span>Récupération Musculaire</span>
            </div>
            <h2 className="text-[20px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] mt-1">
              Fraîcheur &amp; Volume Hebdomadaire
            </h2>
          </div>
          <span className="text-[12px] text-[#6E6E73] dark:text-[#98989D]">
            Basé sur vos séances validées et leurs jours effectifs
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
          {muscleRecoveryList.map((m) => {
            const isReady = m.recoveryPct >= 85;
            const isRecovering = m.recoveryPct >= 50 && m.recoveryPct < 85;
            return (
              <div
                key={m.groupName}
                className="p-3.5 rounded-[16px] bg-[#F2F2F7]/80 dark:bg-[#2C2C2E] flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-[14px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {m.groupName}
                    </h3>
                    <span className="text-[11px] text-[#6E6E73] dark:text-[#98989D] block mt-0.5">
                      {m.lastTrainedLabel}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-[12px] font-bold tabular-nums ${
                      isReady
                        ? 'text-[#1D833A] dark:text-[#30D158]'
                        : isRecovering
                        ? 'text-[#C25E00] dark:text-[#FF9F0A]'
                        : 'text-[#FF3B30] dark:text-[#FF453A]'
                    }`}
                  >
                    {m.recoveryPct}% · {m.statusLabel}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="w-full h-2 bg-black/[0.08] dark:bg-white/[0.12] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isReady
                          ? 'bg-[#34C759] dark:bg-[#30D158]'
                          : isRecovering
                          ? 'bg-[#FF9500] dark:bg-[#FF9F0A]'
                          : 'bg-[#FF3B30] dark:bg-[#FF453A]'
                      }`}
                      style={{ width: `${m.recoveryPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#6E6E73] dark:text-[#98989D] font-mono">
                    <span>
                      {m.setsCompletedThisWeek}/{m.recommendedTargetSets} séries
                    </span>
                    {m.hoursRemaining > 0 ? (
                      <span className="text-[#C25E00] dark:text-[#FF9F0A]">
                        Repos ~{m.hoursRemaining}h
                      </span>
                    ) : (
                      <span className="text-[#1D833A] dark:text-[#30D158] font-semibold">
                        Prêt ✓
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: GRAPHIQUE DÉTAILLÉ DE PROGRESSION HEBDOMADAIRE & 1RM */}
      <section className="apple-card p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div>
            <div className="text-[12px] text-[#6E6E73] dark:text-[#98989D] flex items-center gap-1.5 font-medium">
              <TrendingUp className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
              <span>Surcharge Progressive &amp; 1RM</span>
            </div>
            <h2 className="text-[20px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] mt-1">
              Courbes par Exercice
            </h2>
          </div>

          {/* Muscle Filter Segmented Bar */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar apple-segmented">
            {muscleCategories.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setSelectedMuscleFilter(cat);
                  const firstMatch =
                    cat === 'Tous'
                      ? BENCHMARK_REFERENCES[0]
                      : BENCHMARK_REFERENCES.find((b) => b.muscleGroup === cat);
                  if (firstMatch) setSelectedBenchmarkId(firstMatch.id);
                }}
                className={`min-h-[32px] px-3 py-1 rounded-[9px] text-[12px] font-semibold transition-all whitespace-nowrap shrink-0 ${
                  selectedMuscleFilter === cat
                    ? 'apple-segmented-active'
                    : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
          {/* Left column: Exercise Selector List */}
          <div className="lg:col-span-5 space-y-1.5 max-h-[360px] overflow-y-auto pr-1">
            {filteredBenchmarks.map((bench) => {
              const hist = weeklyHistoryByBenchmark[bench.id] || [];
              const latest = hist[hist.length - 1];
              const isSelected = bench.id === activeBenchmark.id;
              const delta = latest
                ? Number((latest.weight - bench.oldNumericWeight).toFixed(1))
                : 0;

              return (
                <button
                  key={bench.id}
                  onClick={() => setSelectedBenchmarkId(bench.id)}
                  className={`w-full text-left p-3 rounded-[14px] border transition-all flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-[#007AFF]/8 dark:bg-[#0A84FF]/16 border-[#007AFF] dark:border-[#0A84FF] text-[#1D1D1F] dark:text-[#F5F5F7]'
                      : 'bg-[#F2F2F7]/70 dark:bg-[#2C2C2E]/85 border-transparent text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#E5E5EA]/70 dark:hover:bg-[#3A3A3C]'
                  }`}
                >
                  <div>
                    <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                      {bench.muscleGroup} · {bench.targetFormat}
                    </div>
                    <div className="text-[14px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] mt-0.5">
                      {bench.exerciseName}
                    </div>
                    <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D] font-mono mt-0.5">
                      {bench.oldBenchmark} →{' '}
                      <span className="text-[#007AFF] dark:text-[#0A84FF] font-semibold">
                        {bench.newTarget}
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono text-[13px] font-bold text-[#1D833A] dark:text-[#30D158] tabular-nums">
                      {latest ? `${latest.weight} ${bench.unit}` : bench.newTarget}
                    </div>
                    {delta > 0 && (
                      <div className="font-mono text-[11px] text-[#1D833A] dark:text-[#30D158] font-medium">
                        +{delta} {bench.unit}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right column: Detailed Interactive SVG Weekly Chart */}
          <div className="lg:col-span-7 bg-[#F2F2F7]/70 dark:bg-[#2C2C2E]/80 rounded-[18px] p-4 sm:p-5 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
                <div>
                  <span className="text-[12px] text-[#6E6E73] dark:text-[#98989D] font-medium">
                    {activeBenchmark.muscleGroup} · {activeBenchmark.equipmentType}
                  </span>
                  <h3 className="text-[18px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] mt-0.5">
                    {activeBenchmark.exerciseName}
                  </h3>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <span className="block text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                      Ancien
                    </span>
                    <span className="font-mono text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {activeBenchmark.oldBenchmark}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[11px] text-[#1D833A] dark:text-[#30D158] font-medium">
                      Cible +1
                    </span>
                    <span className="font-mono text-[14px] font-bold text-[#1D833A] dark:text-[#30D158]">
                      {activeBenchmark.newTarget}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[11px] text-[#007AFF] dark:text-[#0A84FF] font-medium flex items-center gap-0.5 justify-end">
                      <Trophy className="w-3 h-3" />
                      <span>1RM</span>
                    </span>
                    <span className="font-mono text-[14px] font-bold text-[#007AFF] dark:text-[#0A84FF]">
                      {activeOneRM.consensus1RM} {activeBenchmark.unit}
                    </span>
                  </div>
                </div>
              </div>

              {/* SVG Line & Point Chart (Apple Health Light/Dark Adaptive) */}
              <div className="my-4 bg-white dark:bg-[#1C1C1E] rounded-[14px] p-3 border border-black/[0.05] dark:border-white/[0.08]">
                <svg
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  className="w-full h-44 sm:h-48 overflow-visible"
                  role="img"
                  aria-label={`Courbe de progression hebdomadaire pour ${activeBenchmark.exerciseName}`}
                >
                  {[0, 0.5, 1].map((ratio, idx) => {
                    const y = padY + ratio * (chartHeight - padY * 2);
                    const val = (maxW - ratio * (maxW - minW)).toFixed(1);
                    return (
                      <g key={idx}>
                        <line
                          x1={padX}
                          y1={y}
                          x2={chartWidth - padX}
                          y2={y}
                          strokeDasharray="4 4"
                          strokeWidth="1"
                          className="stroke-black/[0.1] dark:stroke-white/[0.12]"
                        />
                        <text
                          x={padX - 8}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-[#86868B] dark:fill-[#98989D] font-mono text-[10px]"
                        >
                          {val}
                        </text>
                      </g>
                    );
                  })}

                  {(() => {
                    const targetCoords = getPointCoords(0, activeBenchmark.newNumericWeight);
                    return (
                      <g>
                        <line
                          x1={padX}
                          y1={targetCoords.y}
                          x2={chartWidth - padX}
                          y2={targetCoords.y}
                          strokeWidth="1.4"
                          strokeDasharray="4 4"
                          className="stroke-[#34C759] dark:stroke-[#30D158]"
                        />
                        <text
                          x={chartWidth - padX}
                          y={targetCoords.y - 6}
                          textAnchor="end"
                          className="fill-[#1D833A] dark:fill-[#30D158] font-mono text-[10px] font-semibold"
                        >
                          Objectif +1 ({activeBenchmark.newNumericWeight} {activeBenchmark.unit})
                        </text>
                      </g>
                    );
                  })()}

                  <polyline
                    fill="none"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polylinePoints}
                    className="stroke-[#007AFF] dark:stroke-[#0A84FF]"
                  />

                  {activeHistory.map((item, idx) => {
                    const { x, y } = getPointCoords(idx, item.weight);
                    const isLast = idx === activeHistory.length - 1;
                    return (
                      <g key={item.weekLabel}>
                        <circle
                          cx={x}
                          cy={y}
                          r={isLast ? 5.5 : 4.5}
                          strokeWidth="2.2"
                          className={
                            isLast
                              ? 'fill-[#007AFF] dark:fill-[#0A84FF] stroke-[#007AFF] dark:stroke-[#0A84FF]'
                              : 'fill-white dark:fill-[#1C1C1E] stroke-[#007AFF] dark:stroke-[#0A84FF]'
                          }
                        />
                        <text
                          x={x}
                          y={y - 10}
                          textAnchor="middle"
                          className="fill-[#1D1D1F] dark:fill-[#F5F5F7] font-mono text-[10px] font-semibold"
                        >
                          {item.weight} {activeBenchmark.unit} ({item.reps}r)
                        </text>
                        <text
                          x={x}
                          y={chartHeight - 4}
                          textAnchor="middle"
                          className="fill-[#6E6E73] dark:fill-[#98989D] font-mono text-[10px]"
                        >
                          {item.weekLabel}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            <div className="pt-2.5 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between text-[12px] text-[#6E6E73] dark:text-[#98989D]">
              <span>Groupe : {activeBenchmark.muscleGroup}</span>
              <span className="font-mono font-semibold text-[#007AFF] dark:text-[#0A84FF] shrink-0">
                Format : {activeBenchmark.targetFormat}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: BODY MEASUREMENTS TRACKER */}
      <section className="apple-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div>
            <div className="text-[12px] text-[#6E6E73] dark:text-[#98989D] flex items-center gap-1.5 font-medium">
              <Ruler className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
              <span>Mensurations</span>
            </div>
            <h2 className="text-[20px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] mt-1">
              Évolution Morphologique
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setShowAddMeasurement((prev) => !prev)}
            className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] hover:bg-[#0066D6] text-white font-semibold text-[13px] flex items-center gap-1.5 self-start sm:self-auto transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{showAddMeasurement ? 'Fermer' : 'Ajouter un relevé'}</span>
          </button>
        </div>

        {showAddMeasurement && (
          <form
            onSubmit={handleSaveMeasurement}
            className="mt-4 p-4 rounded-[16px] bg-[#F2F2F7] dark:bg-[#2C2C2E] grid grid-cols-2 sm:grid-cols-6 gap-2.5 items-end"
          >
            <div>
              <label className="block text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D] mb-1">
                Poids (kg)
              </label>
              <input
                type="number"
                step="0.1"
                value={newWeightKg}
                onChange={(e) => setNewWeightKg(Number(e.target.value))}
                className="w-full min-h-[38px] px-3 rounded-[10px] bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] font-mono text-[13px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#007AFF] dark:focus:border-[#0A84FF]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D] mb-1">
                Bras (cm)
              </label>
              <input
                type="number"
                step="0.1"
                value={newArmCm}
                onChange={(e) => setNewArmCm(Number(e.target.value))}
                className="w-full min-h-[38px] px-3 rounded-[10px] bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] font-mono text-[13px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#007AFF] dark:focus:border-[#0A84FF]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D] mb-1">
                Poitrine (cm)
              </label>
              <input
                type="number"
                step="0.1"
                value={newChestCm}
                onChange={(e) => setNewChestCm(Number(e.target.value))}
                className="w-full min-h-[38px] px-3 rounded-[10px] bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] font-mono text-[13px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#007AFF] dark:focus:border-[#0A84FF]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D] mb-1">
                Taille (cm)
              </label>
              <input
                type="number"
                step="0.1"
                value={newWaistCm}
                onChange={(e) => setNewWaistCm(Number(e.target.value))}
                className="w-full min-h-[38px] px-3 rounded-[10px] bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] font-mono text-[13px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#007AFF] dark:focus:border-[#0A84FF]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D] mb-1">
                Cuisses (cm)
              </label>
              <input
                type="number"
                step="0.1"
                value={newThighCm}
                onChange={(e) => setNewThighCm(Number(e.target.value))}
                className="w-full min-h-[38px] px-3 rounded-[10px] bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] font-mono text-[13px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#007AFF] dark:focus:border-[#0A84FF]"
              />
            </div>
            <button
              type="submit"
              className="min-h-[38px] px-4 rounded-full bg-[#34C759] dark:bg-[#30D158] hover:bg-[#2DB84F] text-white font-semibold text-[13px] transition-colors"
            >
              Enregistrer
            </button>
          </form>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mt-4">
          {[
            {
              label: 'Poids',
              val: latestMeas.weightKg,
              diff: Number((latestMeas.weightKg - firstMeas.weightKg).toFixed(1)),
              unit: 'kg'
            },
            {
              label: 'Bras',
              val: latestMeas.armCm,
              diff: Number((latestMeas.armCm - firstMeas.armCm).toFixed(1)),
              unit: 'cm'
            },
            {
              label: 'Poitrine',
              val: latestMeas.chestCm,
              diff: Number((latestMeas.chestCm - firstMeas.chestCm).toFixed(1)),
              unit: 'cm'
            },
            {
              label: 'Taille',
              val: latestMeas.waistCm,
              diff: Number((latestMeas.waistCm - firstMeas.waistCm).toFixed(1)),
              unit: 'cm'
            },
            {
              label: 'Cuisses',
              val: latestMeas.thighCm,
              diff: Number((latestMeas.thighCm - firstMeas.thighCm).toFixed(1)),
              unit: 'cm'
            }
          ].map((stat) => (
            <div
              key={stat.label}
              className="p-3.5 rounded-[16px] bg-[#F2F2F7]/80 dark:bg-[#2C2C2E] flex flex-col justify-between gap-1.5"
            >
              <span className="text-[12px] text-[#6E6E73] dark:text-[#98989D] font-medium">
                {stat.label}
              </span>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[18px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">
                  {stat.val}{' '}
                  <span className="text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                    {stat.unit}
                  </span>
                </span>
                <span
                  className={`font-mono text-[11px] font-semibold tabular-nums ${
                    stat.diff > 0
                      ? 'text-[#1D833A] dark:text-[#30D158]'
                      : stat.diff < 0
                      ? 'text-[#007AFF] dark:text-[#0A84FF]'
                      : 'text-[#86868B] dark:text-[#98989D]'
                  }`}
                >
                  {stat.diff > 0 ? `+${stat.diff}` : stat.diff}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
