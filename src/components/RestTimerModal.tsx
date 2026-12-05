import React from 'react';
import {
  Timer,
  X,
  Play,
  Pause,
  Plus,
  Minus,
  Volume2,
  PictureInPicture2,
  Sun,
  Smartphone,
  Sparkles,
  Bell
} from 'lucide-react';
import {
  playRestFinishedAlertSound,
  buildIOSShortcutUrl,
  IOS_SHORTCUT_NAME
} from '../utils/backgroundTimer';

interface RestTimerModalProps {
  isOpen: boolean;
  onClose: () => void;
  secondsLeft: number;
  totalSeconds: number;
  isRunning: boolean;
  contextLabel: string;
  isFinished: boolean;
  onTogglePlayPause: () => void;
  onAdjustSeconds: (deltaSec: number) => void;
  onSetPreset: (seconds: number) => void;
  onSkipRest: () => void;
  isPiPActive: boolean;
  onTogglePiP: () => void;
  wakeLockActive: boolean;
  onToggleWakeLock: () => void;
  isIOS: boolean;
  notifPermission: NotificationPermission | 'unsupported';
  onRequestNotifications: () => void;
  iosAutoShortcut: boolean;
  onToggleIOSAutoShortcut: () => void;
}

export const RestTimerModal: React.FC<RestTimerModalProps> = ({
  isOpen,
  onClose,
  secondsLeft,
  totalSeconds,
  isRunning,
  contextLabel,
  isFinished,
  onTogglePlayPause,
  onAdjustSeconds,
  onSetPreset,
  onSkipRest,
  isPiPActive,
  onTogglePiP,
  wakeLockActive,
  onToggleWakeLock,
  isIOS,
  notifPermission,
  onRequestNotifications,
  iosAutoShortcut,
  onToggleIOSAutoShortcut
}) => {
  if (!isOpen) return null;

  const m = Math.floor(secondsLeft / 60);
  const s = secondsLeft % 60;
  const timeFormatted = `${m}:${s < 10 ? '0' : ''}${s}`;

  const iosTimerDurationSec = Math.max(
    1,
    Math.round(secondsLeft > 0 ? secondsLeft : totalSeconds || 90)
  );
  const iosShortcutUrl = buildIOSShortcutUrl(iosTimerDurationSec);

  const progressFraction =
    totalSeconds > 0 ? Math.max(0, Math.min(1, (totalSeconds - secondsLeft) / totalSeconds)) : 0;
  const strokeDashoffset = 565.48 * (1 - progressFraction);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 dark:bg-black/70 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#1C1C1E] border-t sm:border border-black/[0.06] dark:border-white/[0.1] rounded-t-[28px] sm:rounded-[24px] max-w-md w-full p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.32)] space-y-5 relative overflow-hidden max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile iOS Sheet Grab Handle */}
        <div className="w-10 h-1 rounded-full bg-black/15 dark:bg-white/25 mx-auto -mt-1 mb-1 sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.09] pb-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[12px] bg-[#007AFF]/10 dark:bg-[#0A84FF]/15 flex items-center justify-center text-[#007AFF] dark:text-[#0A84FF] shrink-0">
              <Timer className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[16px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tracking-tight leading-snug">
                Minuteur de récupération
              </h2>
              <p className="text-[12px] text-[#6E6E73] dark:text-[#98989D] truncate">
                {contextLabel || 'Repos entre les séries'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] flex items-center justify-center transition-colors shrink-0"
            aria-label="Fermer le minuteur"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Circular Progress Gauge & Giant Digits */}
        <div className="flex flex-col items-center justify-center py-1 relative">
          <div className="relative w-52 h-52 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 200 200">
              {/* Background ring */}
              <circle
                cx="100"
                cy="100"
                r="90"
                strokeWidth="12"
                fill="transparent"
                className="stroke-[#F2F2F7] dark:stroke-[#2C2C2E]"
              />
              {/* Progress ring */}
              <circle
                cx="100"
                cy="100"
                r="90"
                stroke={isFinished ? '#30D158' : '#0A84FF'}
                strokeWidth="12"
                strokeDasharray="565.48"
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="transparent"
                className="transition-all duration-300 ease-linear"
              />
            </svg>

            {/* Centered digits */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              {isFinished ? (
                <div className="space-y-1">
                  <div className="text-[18px] font-bold text-[#1D833A] dark:text-[#30D158] tracking-tight leading-tight">
                    Repos terminé
                  </div>
                  <div className="text-[12px] text-[#6E6E73] dark:text-[#98989D] font-medium">
                    Prêt pour la série suivante
                  </div>
                </div>
              ) : (
                <div className="space-y-0.5">
                  <div className="text-[48px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tracking-tight tabular-nums leading-none">
                    {timeFormatted}
                  </div>
                  <div className="text-[12px] font-medium text-[#86868B] dark:text-[#98989D] tabular-nums">
                    sur {Math.floor(totalSeconds / 60)}:
                    {totalSeconds % 60 < 10 ? '0' : ''}
                    {totalSeconds % 60}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Quick delta buttons -15s / +15s / +30s / +60s */}
          <div className="flex items-center gap-2 mt-3">
            <button
              onClick={() => onAdjustSeconds(-15)}
              disabled={secondsLeft <= 5}
              className="min-h-[38px] px-3.5 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] text-[12px] font-semibold tabular-nums flex items-center gap-1 disabled:opacity-40 transition-colors"
            >
              <Minus className="w-3 h-3" />
              15s
            </button>
            <button
              onClick={() => onAdjustSeconds(15)}
              className="min-h-[38px] px-3.5 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] text-[12px] font-semibold tabular-nums flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3 h-3" />
              15s
            </button>
            <button
              onClick={() => onAdjustSeconds(30)}
              className="min-h-[38px] px-3.5 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] text-[12px] font-semibold tabular-nums flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3 h-3" />
              30s
            </button>
            <button
              onClick={() => onAdjustSeconds(60)}
              className="min-h-[38px] px-3.5 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] text-[12px] font-semibold tabular-nums flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3 h-3" />
              60s
            </button>
          </div>
        </div>

        {/* Presets Grid */}
        <div className="space-y-1.5">
          <div className="text-[12px] text-[#6E6E73] dark:text-[#98989D] font-medium">
            Temps recommandés
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[
              { sec: 60, label: '60s', desc: 'Bras/Épaules' },
              { sec: 90, label: '90s', desc: 'Standard' },
              { sec: 120, label: '120s', desc: 'Polyarticulé' },
              { sec: 180, label: '180s', desc: 'Force' }
            ].map((preset) => {
              const isSelected = totalSeconds === preset.sec && secondsLeft > 0;
              return (
                <button
                  key={preset.sec}
                  onClick={() => onSetPreset(preset.sec)}
                  className={`py-2 px-1.5 rounded-[14px] text-center transition-all ${
                    isSelected
                      ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white shadow-[0_2px_8px_rgba(0,122,255,0.28)]'
                      : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7]'
                  }`}
                >
                  <div className="text-[13px] font-semibold tabular-nums">{preset.label}</div>
                  <div
                    className={`text-[10px] truncate ${
                      isSelected ? 'text-white/85' : 'text-[#6E6E73] dark:text-[#98989D]'
                    }`}
                  >
                    {preset.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Options Hors-Appli & Push Arrière-Plan */}
        <div className="bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[18px] p-3 space-y-2.5">
          <div className="text-[12px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
            <span>Notifications Push &amp; Salle</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {/* Picture-in-Picture Button */}
            <button
              onClick={onTogglePiP}
              className={`p-2.5 rounded-[14px] border text-left flex items-center gap-2.5 transition-all ${
                isPiPActive
                  ? 'bg-[#34C759]/12 dark:bg-[#30D158]/16 border-[#34C759]/40 dark:border-[#30D158]/40 text-[#1D1D1F] dark:text-[#F5F5F7]'
                  : 'bg-white dark:bg-[#1C1C1E] border-black/[0.06] dark:border-white/[0.08] text-[#1D1D1F] dark:text-[#F5F5F7] hover:border-[#007AFF]/40 dark:hover:border-[#0A84FF]/40'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 ${
                  isPiPActive
                    ? 'bg-[#34C759] dark:bg-[#30D158] text-white'
                    : 'bg-[#007AFF]/10 dark:bg-[#0A84FF]/15 text-[#007AFF] dark:text-[#0A84FF]'
                }`}
              >
                <PictureInPicture2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-[12px] truncate">
                  {isPiPActive ? 'Bulle flottante active' : 'Minuteur flottant (PiP)'}
                </div>
                <div className="text-[10px] text-[#6E6E73] dark:text-[#98989D] truncate">
                  Affiché par-dessus vos apps
                </div>
              </div>
            </button>

            {/* Wake Lock Button */}
            <button
              onClick={onToggleWakeLock}
              className={`p-2.5 rounded-[14px] border text-left flex items-center gap-2.5 transition-all ${
                wakeLockActive
                  ? 'bg-[#FF9500]/12 dark:bg-[#FF9F0A]/16 border-[#FF9500]/40 dark:border-[#FF9F0A]/40 text-[#1D1D1F] dark:text-[#F5F5F7]'
                  : 'bg-white dark:bg-[#1C1C1E] border-black/[0.06] dark:border-white/[0.08] text-[#1D1D1F] dark:text-[#F5F5F7] hover:border-[#FF9500]/40 dark:hover:border-[#FF9F0A]/40'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 ${
                  wakeLockActive
                    ? 'bg-[#FF9500] dark:bg-[#FF9F0A] text-white'
                    : 'bg-[#FF9500]/12 dark:bg-[#FF9F0A]/15 text-[#C25E00] dark:text-[#FF9F0A]'
                }`}
              >
                <Sun className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-[12px] truncate">
                  {wakeLockActive ? 'Écran toujours allumé' : 'Garder l’écran allumé'}
                </div>
                <div className="text-[10px] text-[#6E6E73] dark:text-[#98989D] truncate">
                  Empêche le verrouillage
                </div>
              </div>
            </button>
          </div>

          {/* Push + Gong test row */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] dark:border-white/[0.08]">
            <span className="text-[11px] text-[#6E6E73] dark:text-[#98989D] flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
              {notifPermission === 'granted'
                ? 'Push serveur actif (même sur TikTok)'
                : 'Push arrière-plan non activé'}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={onRequestNotifications}
                className="px-3 py-1 rounded-full bg-white dark:bg-[#1C1C1E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#007AFF] dark:text-[#0A84FF] text-[11px] font-semibold border border-black/[0.06] dark:border-white/[0.08] transition-colors"
              >
                {notifPermission === 'granted' ? 'Tester Push' : 'Activer Push'}
              </button>
              <button
                onClick={() => playRestFinishedAlertSound()}
                className="px-2.5 py-1 rounded-full bg-white dark:bg-[#1C1C1E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#6E6E73] dark:text-[#98989D] text-[11px] font-semibold border border-black/[0.06] dark:border-white/[0.08] flex items-center gap-1 transition-colors"
                title="Tester le gong sonore"
              >
                <Volume2 className="w-3 h-3" />
                <span>Gong</span>
              </button>
            </div>
          </div>
        </div>

        {/* iPhone Shortcuts Helper Notice */}
        <div className="bg-[#FF9500]/[0.08] dark:bg-[#FF9F0A]/12 border border-[#FF9500]/25 dark:border-[#FF9F0A]/30 rounded-[14px] p-3 text-[12px] text-[#1D1D1F] dark:text-[#F5F5F7] flex items-start gap-2">
          <Smartphone className="w-4 h-4 text-[#C25E00] dark:text-[#FF9F0A] shrink-0 mt-0.5" />
          <div className="leading-snug space-y-0.5">
            <div>
              <strong className="font-semibold">Raccourci iOS natif « ReposSalle » :</strong>{' '}
              lance le vrai minuteur Horloge de l&apos;iPhone ({iosTimerDurationSec}s), fiable à 100 % même sur TikTok.
            </div>
            {isIOS && (
              <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                Dans l&apos;app Raccourcis, crée « {IOS_SHORTCUT_NAME} » (2 blocs) : « Recevoir l&apos;entrée » → « Démarrer le minuteur de [Entrée] secondes ». Les notifications web iOS peuvent être coupées par le système ; l&apos;Horloge, jamais.
              </div>
            )}
          </div>
        </div>

        {isIOS && (
          <button
            type="button"
            onClick={onToggleIOSAutoShortcut}
            className={`w-full p-2.5 rounded-[14px] border text-left flex items-center justify-between gap-3 transition-all ${
              iosAutoShortcut
                ? 'bg-[#FF9500]/12 dark:bg-[#FF9F0A]/16 border-[#FF9500]/40 dark:border-[#FF9F0A]/40'
                : 'bg-white dark:bg-[#1C1C1E] border-black/[0.06] dark:border-white/[0.08]'
            }`}
            aria-pressed={iosAutoShortcut}
          >
            <div className="min-w-0">
              <div className="font-semibold text-[12px] text-[#1D1D1F] dark:text-[#F5F5F7]">
                Minuteur iPhone automatique
              </div>
              <div className="text-[10px] text-[#6E6E73] dark:text-[#98989D] leading-snug">
                Chaque série validée lance l&apos;Horloge (temps de repos de l&apos;exercice). Le Push web est coupé pour éviter la double alerte.
              </div>
            </div>
            <span
              className={`w-11 h-6 rounded-full shrink-0 relative transition-colors ${
                iosAutoShortcut ? 'bg-[#34C759] dark:bg-[#30D158]' : 'bg-[#E5E5EA] dark:bg-[#3A3A3C]'
              }`}
            >
              <span
                className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
                  iosAutoShortcut ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </span>
          </button>
        )}

        {/* Bottom Primary Controls: Web Timer + Minuteur iOS natif */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center gap-2">
            <button
              onClick={onTogglePlayPause}
              className={`flex-1 min-h-[46px] rounded-full font-semibold text-[14px] flex items-center justify-center gap-2 transition-colors ${
                isRunning
                  ? 'bg-[#FF9500] dark:bg-[#FF9F0A] hover:bg-[#E08600] text-white'
                  : 'bg-[#007AFF] dark:bg-[#0A84FF] hover:bg-[#0066D6] text-white shadow-[0_4px_14px_rgba(0,122,255,0.28)]'
              }`}
            >
              {isRunning ? (
                <>
                  <Pause className="w-4 h-4" />
                  <span>Mettre en pause</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>{secondsLeft > 0 ? 'Reprendre le repos' : 'Lancer un repos'}</span>
                </>
              )}
            </button>

            <button
              onClick={onSkipRest}
              className="px-4 min-h-[46px] rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] font-semibold text-[13px] transition-colors shrink-0"
            >
              Passer
            </button>
          </div>

          <a
            href={iosShortcutUrl}
            className="w-full min-h-[44px] px-4 rounded-full bg-[#FF9500]/14 dark:bg-[#FF9F0A]/18 hover:bg-[#FF9500]/22 dark:hover:bg-[#FF9F0A]/26 border border-[#FF9500]/35 dark:border-[#FF9F0A]/40 text-[#C25E00] dark:text-[#FF9F0A] font-semibold text-[13px] flex items-center justify-center gap-2 transition-colors"
            title={`Ouvrir le raccourci iOS ReposSalle (${iosTimerDurationSec}s)`}
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>Lancer le minuteur iOS</span>
            <span className="font-mono text-[12px] opacity-85 tabular-nums">
              ({iosTimerDurationSec}s)
            </span>
          </a>
        </div>
      </div>
    </div>
  );
};
