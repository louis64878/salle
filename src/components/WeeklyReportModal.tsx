import React, { useState } from 'react';
import {
  X,
  FileText,
  Download,
  Copy,
  Check,
  Printer,
  HardDriveDownload,
  Upload
} from 'lucide-react';
import {
  ProgramOption,
  BENCHMARK_REFERENCES,
  WeeklyHistoryEntry,
  ATHLETE_PROFILE
} from '../data/workoutData';
import { LoggedSet } from './ExerciseCard';
import { CompletedSessionRecord } from './ProgressionView';

interface WeeklyReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  deviceId: string;
  activeProgram: ProgramOption;
  selectedVariantBySlot: Record<string, string>;
  loggedSetsByDayAndSlot: Record<string, LoggedSet[]>;
  completedSessions: Record<string, CompletedSessionRecord>;
  weeklyHistoryByBenchmark: Record<string, WeeklyHistoryEntry[]>;
  onExportJSONBackup: () => void;
  onImportJSONBackup: (file: File) => void;
}

export const WeeklyReportModal: React.FC<WeeklyReportModalProps> = ({
  isOpen,
  onClose,
  deviceId,
  activeProgram,
  selectedVariantBySlot,
  loggedSetsByDayAndSlot,
  completedSessions,
  weeklyHistoryByBenchmark,
  onExportJSONBackup,
  onImportJSONBackup
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const workoutDays = activeProgram.days.filter((d) => !d.isRestDay);
  const completedDaysCount = workoutDays.filter((d) => Boolean(completedSessions[d.dayId])).length;

  let weekTotalSets = 0;
  let weekTotalReps = 0;
  let weekTotalVolumeKg = 0;

  const dayBreakdowns = workoutDays.map((day) => {
    const isDone = Boolean(completedSessions[day.dayId]);
    const slotSummaries = day.slots.map((slot) => {
      const key = `${day.dayId}__${slot.slotId}`;
      const vId = selectedVariantBySlot[key] || slot.variants[0].variantId;
      const variant = slot.variants.find((v) => v.variantId === vId) || slot.variants[0];
      const sets =
        loggedSetsByDayAndSlot[key] ||
        Array.from({ length: variant.setsCount }, (_, i) => ({
          setNumber: i + 1,
          weight: variant.defaultWeight,
          reps: variant.defaultReps,
          completed: false
        }));

      const completedSets = sets.filter((s) => s.completed);
      completedSets.forEach((s) => {
        weekTotalSets += 1;
        weekTotalReps += s.reps;
        weekTotalVolumeKg += Math.round(s.weight * s.reps);
      });

      return {
        slotTitle: slot.slotTitle,
        variantName: variant.name,
        unit: variant.unit,
        targetLoadText: variant.targetLoadText,
        setsCount: sets.length,
        completedSetsCount: completedSets.length,
        setsDetail: sets
          .map(
            (s) =>
              `S${s.setNumber}: ${s.weight}${variant.unit}×${s.reps}${s.completed ? '✓' : ''}`
          )
          .join(' | ')
      };
    });

    return {
      day,
      isDone,
      completedRecord: completedSessions[day.dayId],
      slotSummaries
    };
  });

  const buildMarkdownDocument = () => {
    const dateStr = new Date().toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });

    const lines: string[] = [
      `====================================================================`,
      `BILAN HEBDOMADAIRE IRONPULSE — SURCHARGE PROGRESSIVE (+1 CRAN)`,
      `Date du bilan : ${dateStr} | Appareil : ${deviceId}`,
      `Profil : ${ATHLETE_PROFILE.height} | ${ATHLETE_PROFILE.weight} — ${ATHLETE_PROFILE.objective}`,
      `Programme actif : ${activeProgram.code} (${activeProgram.name})`,
      `====================================================================`,
      ``,
      `1. RÉSUMÉ DE LA SEMAINE`,
      `- Séances validées : ${completedDaysCount} / ${workoutDays.length}`,
      `- Séries complétées : ${weekTotalSets} séries (${weekTotalReps} répétitions totales)`,
      `- Volume / Tonnage cumulé : ${weekTotalVolumeKg} kg`,
      ``,
      `2. DÉTAIL SÉANCE PAR SÉANCE (AVEC VARIANTES & SÉRIES EFFECTUÉES)`
    ];

    dayBreakdowns.forEach(({ day, isDone, slotSummaries }) => {
      lines.push(
        `--------------------------------------------------------------------`,
        `${isDone ? '[VALIDÉE ✓]' : '[EN COURS]'} ${day.weekdayName.toUpperCase()} — ${day.title}`
      );
      slotSummaries.forEach((s) => {
        lines.push(
          `  • ${s.slotTitle} : ${s.variantName} (Cible: ${s.targetLoadText} | ${s.setsCount} séries configurées)`,
          `    Séries : ${s.setsDetail}`
        );
      });
    });

    lines.push(
      ``,
      `====================================================================`,
      `3. BILAN DES 15 RÉFÉRENCES (+1 CRAN : ANCIEN vs CIBLE vs SEMAINE)`,
      `====================================================================`
    );

    BENCHMARK_REFERENCES.forEach((b) => {
      const hist = weeklyHistoryByBenchmark[b.id] || [];
      const latest = hist[hist.length - 1];
      const perfStr = latest ? `${latest.weight} ${b.unit} × ${latest.reps} reps` : b.newTarget;
      lines.push(
        `- [${b.muscleGroup}] ${b.exerciseName} : Ancien (${b.oldBenchmark}) -> Cible (${b.newTarget}) -> Réalisé : ${perfStr}`
      );
    });

    return lines.join('\n');
  };

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdownDocument());
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
    }
  };

  const handleDownloadDocument = () => {
    const content = buildMarkdownDocument();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Bilan-Semaine-IronPulse-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 dark:bg-black/70 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] bg-white dark:bg-[#1C1C1E] border-t sm:border border-black/[0.06] dark:border-white/[0.1] rounded-t-[28px] sm:rounded-[24px] p-4 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.32)] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile iOS Sheet Grab Handle */}
        <div className="w-10 h-1 rounded-full bg-black/15 dark:bg-white/25 mx-auto -mt-1 mb-2 sm:hidden shrink-0" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-black/[0.06] dark:border-white/[0.09] shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#007AFF] dark:text-[#0A84FF]">
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Bilan fin de semaine · Appareil {deviceId}</span>
            </div>
            <h2 className="text-[19px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tracking-tight mt-0.5 leading-snug">
              Statistiques &amp; séances ({activeProgram.code})
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] flex items-center justify-center shrink-0 transition-colors"
            aria-label="Fermer le document"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Toolbar: Download Doc, Copy, Print, Offline Device Backup */}
        <div className="flex flex-wrap items-center gap-2 py-3 border-b border-black/[0.06] dark:border-white/[0.09] shrink-0">
          <button
            onClick={handleDownloadDocument}
            className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] hover:bg-[#0066D6] text-white font-semibold text-[12px] flex items-center gap-1.5 transition-colors shadow-[0_2px_8px_rgba(0,122,255,0.22)]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Télécharger (.txt)</span>
          </button>

          <button
            onClick={handleCopyReport}
            className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] font-semibold text-[12px] flex items-center gap-1.5 transition-colors"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#1D833A] dark:text-[#30D158]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
            )}
            <span>{copied ? 'Copié' : 'Copier le bilan'}</span>
          </button>

          <button
            onClick={() => window.print()}
            className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] font-semibold text-[12px] flex items-center gap-1.5 transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
            <span>Imprimer / PDF</span>
          </button>

          <button
            onClick={onExportJSONBackup}
            className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] font-semibold text-[12px] flex items-center gap-1.5 transition-colors"
          >
            <HardDriveDownload className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
            <span>Sauvegarde (.json)</span>
          </button>

          <label className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] font-semibold text-[12px] flex items-center gap-1.5 cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5 text-[#1D833A] dark:text-[#30D158]" />
            <span>Restaurer (.json)</span>
            <input
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportJSONBackup(file);
              }}
            />
          </label>
        </div>

        {/* Scrollable Document Preview */}
        <div className="overflow-y-auto space-y-4 py-4 pr-1 text-[12px]">
          {/* Top Summary Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[16px] p-3">
              <span className="text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D] block">
                Séances validées
              </span>
              <span className="text-[18px] font-semibold text-[#1D833A] dark:text-[#30D158] tabular-nums mt-0.5 block">
                {completedDaysCount} / {workoutDays.length}
              </span>
            </div>
            <div className="bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[16px] p-3">
              <span className="text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D] block">
                Séries complétées
              </span>
              <span className="text-[18px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums mt-0.5 block">
                {weekTotalSets} séries
              </span>
            </div>
            <div className="bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[16px] p-3">
              <span className="text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D] block">
                Répétitions totales
              </span>
              <span className="text-[18px] font-semibold text-[#007AFF] dark:text-[#0A84FF] tabular-nums mt-0.5 block">
                {weekTotalReps} reps
              </span>
            </div>
            <div className="bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[16px] p-3">
              <span className="text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D] block">
                Tonnage hebdomadaire
              </span>
              <span className="text-[18px] font-semibold text-[#C25E00] dark:text-[#FF9F0A] tabular-nums mt-0.5 block">
                {weekTotalVolumeKg.toLocaleString('fr-FR')} kg
              </span>
            </div>
          </div>

          {/* Session-by-Session Breakdown */}
          <div className="space-y-2.5">
            <h3 className="text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              Détail des séances &amp; séries
            </h3>
            {dayBreakdowns.map(({ day, isDone, slotSummaries }) => (
              <div
                key={day.dayId}
                className={`p-3.5 rounded-[16px] border ${
                  isDone
                    ? 'bg-[#34C759]/[0.07] dark:bg-[#30D158]/12 border-[#34C759]/30 dark:border-[#30D158]/35'
                    : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] border-black/[0.05] dark:border-white/[0.07]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-black/[0.06] dark:border-white/[0.08]">
                  <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] text-[13px]">
                    {day.weekdayName} — {day.title}
                  </span>
                  <span
                    className={`text-[11px] font-semibold ${
                      isDone
                        ? 'text-[#1D833A] dark:text-[#30D158]'
                        : 'text-[#86868B] dark:text-[#98989D]'
                    }`}
                  >
                    {isDone ? 'Séance validée' : 'Non clôturée'}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {slotSummaries.map((s, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[12px] text-[#3A3A3C] dark:text-[#D1D1D6]"
                    >
                      <div>
                        <span className="text-[#6E6E73] dark:text-[#98989D]">{s.slotTitle} : </span>
                        <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                          {s.variantName}
                        </span>
                        <span className="text-[11px] text-[#86868B] dark:text-[#98989D] ml-1 tabular-nums">
                          ({s.setsCount} séries)
                        </span>
                      </div>
                      <div className="font-mono text-[11px] font-semibold text-[#1D833A] dark:text-[#30D158] tabular-nums">
                        {s.setsDetail}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* 15 Benchmarks Table Summary */}
          <div className="bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[18px] p-3.5">
            <h3 className="text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] mb-2.5">
              Récapitulatif surcharge progressive · 15 références
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {BENCHMARK_REFERENCES.map((b) => {
                const hist = weeklyHistoryByBenchmark[b.id] || [];
                const latest = hist[hist.length - 1];
                return (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-[12px] bg-white dark:bg-[#1C1C1E] border border-black/[0.05] dark:border-white/[0.07] text-[12px]"
                  >
                    <span className="text-[#1D1D1F] dark:text-[#F5F5F7] font-medium truncate">
                      {b.exerciseName}
                    </span>
                    <span className="font-mono text-[11px] text-[#6E6E73] dark:text-[#98989D] shrink-0 tabular-nums">
                      {b.oldBenchmark} →{' '}
                      <strong className="text-[#1D833A] dark:text-[#30D158] font-semibold">
                        {latest ? `${latest.weight}${b.unit}×${latest.reps}` : b.newTarget}
                      </strong>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

