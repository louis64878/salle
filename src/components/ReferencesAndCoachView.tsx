import React, { useState } from 'react';
import { Check, SlidersHorizontal, ArrowRight, History, ChevronDown, ChevronUp, Trophy } from 'lucide-react';
import {
  ATHLETE_PROFILE,
  BENCHMARK_REFERENCES,
  PROGRAMS,
  WeeklyHistoryEntry
} from '../data/workoutData';

interface ReferencesAndCoachViewProps {
  activeProgramId: 'pplul' | 'ulul';
  weeklyHistoryByBenchmark: Record<string, WeeklyHistoryEntry[]>;
  onSelectProgram: (programId: 'pplul' | 'ulul') => void;
}

export const ReferencesAndCoachView: React.FC<ReferencesAndCoachViewProps> = ({
  activeProgramId,
  weeklyHistoryByBenchmark,
  onSelectProgram
}) => {
  const [groupFilter, setGroupFilter] = useState<string>('Tous');
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  const groups = [
    'Tous',
    'Pectoraux',
    'Dos',
    'Épaules',
    'Jambes (Ischios)',
    'Jambes (Quads)',
    'Jambes (Global)',
    'Bras'
  ];

  const filteredRows =
    groupFilter === 'Tous'
      ? BENCHMARK_REFERENCES
      : BENCHMARK_REFERENCES.filter((r) => r.muscleGroup === groupFilter);

  return (
    <div className="space-y-5">
      {/* SECTION 1: PROFIL ATHLÈTE */}
      <section className="apple-card p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <span className="text-[12px] font-semibold text-[#007AFF] dark:text-[#0A84FF]">
              Stratégie de surcharge progressive (+1 cran)
            </span>
            <h1 className="text-[22px] sm:text-[26px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] mt-0.5">
              Profil Athlète · {ATHLETE_PROFILE.height} · {ATHLETE_PROFILE.weight}
            </h1>
            <p className="text-[14px] text-[#6E6E73] dark:text-[#98989D] mt-1">
              Objectif : {ATHLETE_PROFILE.objective} ({ATHLETE_PROFILE.repRange})
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 2: TABLEAU COMPLET DES 15 CHARGES CIBLES */}
      <section className="apple-card p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div>
            <div className="text-[12px] text-[#6E6E73] dark:text-[#98989D] flex items-center gap-1.5 font-medium">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
              <span>15 Exercices Étalons</span>
            </div>
            <h2 className="text-[20px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] mt-0.5">
              Charges Cibles (+1 Cran)
            </h2>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar apple-segmented">
            {groups.map((g) => (
              <button
                key={g}
                onClick={() => setGroupFilter(g)}
                className={`min-h-[32px] px-3 py-1 rounded-[9px] text-[12px] font-semibold transition-all whitespace-nowrap shrink-0 ${
                  groupFilter === g
                    ? 'apple-segmented-active'
                    : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto mt-3">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-black/[0.08] dark:border-white/[0.1] text-[11px] font-semibold uppercase tracking-[0.04em] text-[#86868B] dark:text-[#98989D]">
                <th className="py-2.5 px-3">Groupe</th>
                <th className="py-2.5 px-3">Exercice</th>
                <th className="py-2.5 px-3 text-right">Ancien</th>
                <th className="py-2.5 px-3 text-right">Cible +1</th>
                <th className="py-2.5 px-3 text-right">Actuel</th>
                <th className="py-2.5 px-3 text-right">Format</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.07] text-[13px]">
              {filteredRows.map((row) => {
                const hist = weeklyHistoryByBenchmark[row.id] || [];
                const latest = hist[hist.length - 1];
                const lastThree = hist.slice(-3);
                const maxLastThree =
                  lastThree.length > 0
                    ? Math.max(...lastThree.map((entry) => entry.weight))
                    : row.newNumericWeight;
                const isExpanded = expandedRowId === row.id;

                return (
                  <tr
                    key={row.id}
                    className="hover:bg-[#F2F2F7]/70 dark:hover:bg-[#2C2C2E]/70 transition-colors align-top"
                  >
                    <td className="py-3 px-3 text-[#6E6E73] dark:text-[#98989D] whitespace-nowrap font-medium">
                      {row.muscleGroup}
                    </td>
                    <td className="py-3 px-3 font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      <button
                        type="button"
                        onClick={() => setExpandedRowId((prev) => (prev === row.id ? null : row.id))}
                        aria-expanded={isExpanded}
                        className="inline-flex items-center gap-1.5 text-left hover:text-[#007AFF] dark:hover:text-[#0A84FF] transition-colors cursor-pointer"
                        title={`Max 3 dernières séances : ${maxLastThree} ${row.unit}`}
                      >
                        <span>{row.exerciseName}</span>
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[10px] font-mono text-[#6E6E73] dark:text-[#98989D] shrink-0">
                          <History className="w-3 h-3 text-[#007AFF] dark:text-[#0A84FF]" />
                          <span>3s</span>
                          {isExpanded ? (
                            <ChevronUp className="w-2.5 h-2.5" />
                          ) : (
                            <ChevronDown className="w-2.5 h-2.5" />
                          )}
                        </span>
                      </button>

                      {isExpanded && lastThree.length > 0 && (
                        <div className="mt-2 p-2.5 rounded-[12px] bg-[#F2F2F7] dark:bg-[#2C2C2E] border border-black/[0.06] dark:border-white/[0.08] space-y-1.5 font-normal">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold text-[#6E6E73] dark:text-[#98989D]">
                              3 dernières séances
                            </span>
                            <span className="font-mono font-bold text-[#1D833A] dark:text-[#30D158] tabular-nums flex items-center gap-1">
                              <Trophy className="w-3 h-3" />
                              <span>Max : {maxLastThree} {row.unit}</span>
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {lastThree.map((entry, idx) => {
                              const isPeak = entry.weight === maxLastThree;
                              return (
                                <div
                                  key={`${entry.weekLabel}-${idx}`}
                                  className={`p-1.5 rounded-[8px] text-[11px] font-mono tabular-nums ${
                                    isPeak
                                      ? 'bg-white dark:bg-[#1C1C1E] border border-[#34C759]/45 dark:border-[#30D158]/50'
                                      : 'bg-white/70 dark:bg-[#1C1C1E]/75'
                                  }`}
                                >
                                  <div className="text-[10px] font-sans text-[#6E6E73] dark:text-[#98989D] truncate">
                                    {entry.weekLabel}
                                  </div>
                                  <div className="font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                                    {entry.weight} {row.unit}
                                  </div>
                                  <div className="text-[10px] text-[#6E6E73] dark:text-[#98989D]">
                                    × {entry.reps} reps
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-[#6E6E73] dark:text-[#98989D] whitespace-nowrap tabular-nums">
                      {row.oldBenchmark}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold text-[#007AFF] dark:text-[#0A84FF] whitespace-nowrap tabular-nums">
                      {row.newTarget}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-[#1D833A] dark:text-[#30D158] whitespace-nowrap tabular-nums">
                      {latest ? `${latest.weight} ${row.unit} × ${latest.reps}` : row.newTarget}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-[#6E6E73] dark:text-[#98989D] whitespace-nowrap tabular-nums">
                      {row.targetFormat}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 3: COMPARATIF COACH ULUL (4 JOURS) VS PPLUL (5 JOURS) */}
      <section className="apple-card p-5 sm:p-6">
        <div className="pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
          <span className="text-[12px] font-semibold text-[#007AFF] dark:text-[#0A84FF]">
            Comparatif des formats
          </span>
          <h2 className="text-[20px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] mt-0.5">
            PPLUL (5 Jours) vs Double Upper / Lower (4 Jours)
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
          {(['pplul', 'ulul'] as const).map((progKey) => {
            const prog = PROGRAMS[progKey];
            const isSelected = activeProgramId === progKey;
            return (
              <div
                key={prog.id}
                className={`rounded-[18px] p-5 border flex flex-col justify-between transition-all ${
                  isSelected
                    ? 'bg-[#007AFF]/[0.04] dark:bg-[#0A84FF]/12 border-[#007AFF] dark:border-[#0A84FF]'
                    : 'bg-[#F2F2F7]/70 dark:bg-[#2C2C2E]/85 border-black/[0.05] dark:border-white/[0.08]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[12px] text-[#007AFF] dark:text-[#0A84FF] font-bold">
                      {prog.code}
                    </span>
                    {isSelected && (
                      <span className="text-[12px] text-[#1D833A] dark:text-[#30D158] font-semibold">
                        Actif ✓
                      </span>
                    )}
                  </div>
                  <h3 className="text-[18px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] mt-1">
                    {prog.name}
                  </h3>
                  <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] mt-1.5 leading-relaxed">
                    {prog.coachVerdict}
                  </p>

                  <div className="mt-3.5 pt-3.5 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2">
                    {prog.pros.map((pro, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2 text-[13px] text-[#1D1D1F] dark:text-[#F5F5F7]"
                      >
                        <Check className="w-4 h-4 text-[#34C759] dark:text-[#30D158] shrink-0 mt-0.5" />
                        <span>{pro}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3.5 p-3 rounded-[12px] bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] text-[12px] font-mono text-[#6E6E73] dark:text-[#98989D]">
                    {prog.scheduleSummary}
                  </div>
                </div>

                <button
                  onClick={() => onSelectProgram(prog.id)}
                  className={`mt-4 w-full min-h-[44px] rounded-full font-semibold text-[14px] flex items-center justify-center gap-1.5 transition-all ${
                    isSelected
                      ? 'bg-[#007AFF] dark:bg-[#0A84FF] hover:bg-[#0066D6] text-white shadow-[0_2px_10px_rgba(0,122,255,0.28)]'
                      : 'bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7]'
                  }`}
                >
                  <span>
                    {isSelected
                      ? `Continuer avec ${prog.code}`
                      : `Activer ${prog.code}`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
