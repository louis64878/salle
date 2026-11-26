import React, { useState, useEffect } from 'react';
import { Play, Pause, Film } from 'lucide-react';
import { MuscleZone, MUSCLE_ZONE_LABELS } from '../data/workoutData';

interface AnatomyDiagramProps {
  primaryMuscles: MuscleZone[];
  secondaryMuscles: MuscleZone[];
  equipmentType: string;
  exerciseName?: string;
  compact?: boolean;
}

type MovementPattern =
  | 'shoulder-press-machine'
  | 'incline-smith'
  | 'chest-press-machine'
  | 'pec-deck-matrix'
  | 'lateral-raise-matrix'
  | 'lat-pulldown-matrix'
  | 'seated-row-matrix'
  | 'incline-db-row'
  | 'face-pull-cable'
  | 'biceps-curl-cable'
  | 'triceps-pushdown-cable'
  | 'seated-leg-curl-matrix'
  | 'lying-leg-curl-matrix'
  | 'leg-extension-matrix'
  | 'leg-press-matrix'
  | 'calves-press'
  | 'abductor-matrix'
  | 'abs-roman-chair';

function detectMovementPattern(
  name: string = '',
  primary: MuscleZone[]
): MovementPattern {
  const lower = name.toLowerCase();
  if (lower.includes('incliné') && lower.includes('rowing')) return 'incline-db-row';
  if (lower.includes('incliné')) return 'incline-smith';
  if (lower.includes('pec deck') || lower.includes('butterfly') || lower.includes('écarté')) {
    if (lower.includes('inversé') || lower.includes('rear')) return 'face-pull-cable';
    return 'pec-deck-matrix';
  }
  if (lower.includes('chest press') || lower.includes('développé haltères sur banc')) return 'chest-press-machine';
  if (lower.includes('shoulder') || lower.includes('militaire') || lower.includes('développé épaules')) return 'shoulder-press-machine';
  if (lower.includes('latérale')) return 'lateral-raise-matrix';
  if (lower.includes('face pull')) return 'face-pull-cable';
  if (lower.includes('tirage vertical')) return 'lat-pulldown-matrix';
  if (lower.includes('rowing')) return 'seated-row-matrix';
  if (lower.includes('triceps') && !lower.includes('superset')) return 'triceps-pushdown-cable';
  if (lower.includes('curl') && !lower.includes('leg')) return 'biceps-curl-cable';
  if (lower.includes('lying leg curl') || lower.includes('allongé')) return 'lying-leg-curl-matrix';
  if (lower.includes('leg curl')) return 'seated-leg-curl-matrix';
  if (lower.includes('leg extension')) return 'leg-extension-matrix';
  if (lower.includes('mollet')) return 'calves-press';
  if (lower.includes('abducteur')) return 'abductor-matrix';
  if (lower.includes('abdo') || lower.includes('crunch') || lower.includes('chaise romaine')) return 'abs-roman-chair';
  if (lower.includes('presse') || lower.includes('goblet') || lower.includes('squat')) return 'leg-press-matrix';

  if (primary.includes('hamstrings')) return 'seated-leg-curl-matrix';
  if (primary.includes('quads')) return 'leg-extension-matrix';
  if (primary.includes('lats')) return 'lat-pulldown-matrix';
  if (primary.includes('pecs-upper')) return 'incline-smith';
  if (primary.includes('pecs-mid')) return 'chest-press-machine';
  if (primary.includes('delts-side')) return 'lateral-raise-matrix';
  if (primary.includes('triceps')) return 'triceps-pushdown-cable';
  if (primary.includes('biceps')) return 'biceps-curl-cable';
  return 'chest-press-machine';
}

export const AnatomyDiagram: React.FC<AnatomyDiagramProps> = ({
  primaryMuscles,
  secondaryMuscles,
  equipmentType,
  exerciseName = '',
  compact = false
}) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 0.5>(1);
  const [viewMode, setViewMode] = useState<'split' | 'video'>('split');
  const [phase, setPhase] = useState(0);
  const [repCount, setRepCount] = useState(1);
  const [phaseLabel, setPhaseLabel] = useState<'CONCENTRIQUE (1s)' | 'ISOMÉTRIE (1s)' | 'EXCENTRIQUE (2s)'>('CONCENTRIQUE (1s)');

  useEffect(() => {
    if (!isPlaying) return;
    const startTime = performance.now();
    let frameId: number;

    const animate = (now: number) => {
      const elapsed = ((now - startTime) / 1000) * speedMultiplier;
      const cycleDuration = 4.2;
      const currentRep = (Math.floor(elapsed / cycleDuration) % 10) + 1;
      setRepCount(currentRep);

      const cycle = (elapsed % cycleDuration) / cycleDuration;
      let t = 0;
      if (cycle < 0.36) {
        t = cycle / 0.36;
        setPhaseLabel('CONCENTRIQUE (1s)');
      } else if (cycle < 0.52) {
        t = 1;
        setPhaseLabel('ISOMÉTRIE (1s)');
      } else {
        t = 1 - (cycle - 0.52) / 0.48;
        setPhaseLabel('EXCENTRIQUE (2s)');
      }
      const eased = 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, t)));
      setPhase(eased);
      frameId = requestAnimationFrame(animate);
    };

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [isPlaying, speedMultiplier]);

  const pattern = detectMovementPattern(exerciseName, primaryMuscles);

  const getMuscleFill = (zone: MuscleZone) => {
    if (primaryMuscles.includes(zone)) return '#FF6B00'; // Basic-Fit Primary Orange
    if (secondaryMuscles.includes(zone)) return '#F59E0B'; // Amber Synergist
    return '#1E293B'; // Dark anatomical base
  };

  const getMuscleOpacity = (zone: MuscleZone) => {
    if (primaryMuscles.includes(zone)) return 0.78 + phase * 0.22;
    if (secondaryMuscles.includes(zone)) return 0.52 + phase * 0.25;
    return 0.65;
  };

  const getMuscleStroke = (zone: MuscleZone) => {
    if (primaryMuscles.includes(zone)) return '#FB923C';
    if (secondaryMuscles.includes(zone)) return '#FBBF24';
    return '#334155';
  };

  const renderWeightStackTower = (x: number, y: number, height: number, liftRatio: number) => {
    const activeLift = liftRatio * 26;
    return (
      <g>
        <rect x={x} y={y} width="18" height={height} rx="2.5" fill="#0F172A" stroke="#334155" strokeWidth="1.3" />
        <line x1={x + 5} y1={y + 4} x2={x + 5} y2={y + height - 4} stroke="#475569" strokeWidth="1" />
        <line x1={x + 13} y1={y + 4} x2={x + 13} y2={y + height - 4} stroke="#475569" strokeWidth="1" />
        <circle cx={x + 9} cy={y + 6} r="3.5" fill="#FF6B00" stroke="#0F172A" strokeWidth="1" />
        {[0, 1, 2, 3].map((i) => (
          <rect
            key={i}
            x={x + 2}
            y={y + height - 8 - i * 5}
            width="14"
            height="4"
            rx="0.8"
            fill="#334155"
          />
        ))}
        {[0, 1, 2].map((i) => (
          <rect
            key={i}
            x={x + 2}
            y={y + height - 30 - activeLift - i * 5}
            width="14"
            height="4.2"
            rx="0.8"
            fill={i === 0 ? '#FF6B00' : '#94A3B8'}
          />
        ))}
        <circle cx={x + 16} cy={y + height - 28 - activeLift} r="2" fill="#FACC15" stroke="#0F172A" strokeWidth="0.6" />
      </g>
    );
  };

  const renderLimbSegment = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    thickness: number,
    isHighlighted: boolean,
    color: string = '#64748B',
    asymmetry: number = 1.2
  ) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1) return null;

    const ux = dx / len;
    const uy = dy / len;
    const nx = uy;
    const ny = -ux;

    // Subtle physiological thickening (+15% max) and 3% proximal shift
    const swell = isHighlighted ? 1 + phase * 0.15 : 1;
    const antagonistStretch = isHighlighted ? 1 - phase * 0.04 : 1;
    const topB = thickness * 0.82 * asymmetry * swell;
    const botB = thickness * 0.66 * antagonistStretch;
    const rStart = Math.max(2, thickness * 0.32);
    const rEnd = Math.max(1.7, thickness * 0.27);

    const peak1 = isHighlighted ? 0.3 - phase * 0.03 : 0.32;
    const peak2 = isHighlighted ? 0.65 - phase * 0.035 : 0.68;

    const p1x = x1 + nx * rStart;
    const p1y = y1 + ny * rStart;
    const cpTop1x = x1 + dx * peak1 + nx * topB * 1.02;
    const cpTop1y = y1 + dy * peak1 + ny * topB * 1.02;
    const cpTop2x = x1 + dx * peak2 + nx * topB * 0.94;
    const cpTop2y = y1 + dy * peak2 + ny * topB * 0.94;
    const p2x = x2 + nx * rEnd;
    const p2y = y2 + ny * rEnd;

    const p3x = x2 - nx * rEnd;
    const p3y = y2 - ny * rEnd;
    const cpBot1x = x1 + dx * 0.66 - nx * botB * 0.92;
    const cpBot1y = y1 + dy * 0.66 - ny * botB * 0.92;
    const cpBot2x = x1 + dx * 0.34 - nx * botB;
    const cpBot2y = y1 + dy * 0.34 - ny * botB;
    const p4x = x1 - nx * rStart;
    const p4y = y1 - ny * rStart;

    const pathD = `M ${p1x} ${p1y} C ${cpTop1x} ${cpTop1y}, ${cpTop2x} ${cpTop2y}, ${p2x} ${p2y} L ${p3x} ${p3y} C ${cpBot1x} ${cpBot1y}, ${cpBot2x} ${cpBot2y}, ${p4x} ${p4y} Z`;
    const peakMidX = x1 + dx * ((peak1 + peak2) * 0.5);
    const peakMidY = y1 + dy * ((peak1 + peak2) * 0.5);
    const fiber1D = `M ${x1 + ux * 2.5} ${y1 + uy * 2.5} Q ${peakMidX + nx * (topB * 0.5)} ${peakMidY + ny * (topB * 0.5)} ${x2 - ux * 2.5} ${y2 - uy * 2.5}`;
    const fiber2D = `M ${x1 + ux * 2.5} ${y1 + uy * 2.5} Q ${(x1 + x2) / 2 - nx * (botB * 0.35)} ${(y1 + y2) / 2 - ny * (botB * 0.35)} ${x2 - ux * 2.5} ${y2 - uy * 2.5}`;

    return (
      <g>
        <path
          d={pathD}
          fill={isHighlighted ? '#FF6B00' : color}
          fillOpacity={isHighlighted ? 0.88 + phase * 0.12 : 0.82}
          stroke={isHighlighted ? '#FED7AA' : '#94A3B8'}
          strokeWidth={isHighlighted ? '1.1' : '0.85'}
        />
        <path
          d={fiber1D}
          fill="none"
          stroke={isHighlighted ? 'rgba(255,255,255,0.55)' : 'rgba(226,232,240,0.25)'}
          strokeWidth="0.65"
        />
        <path
          d={fiber2D}
          fill="none"
          stroke={isHighlighted ? 'rgba(255,255,255,0.38)' : 'rgba(226,232,240,0.18)'}
          strokeWidth="0.6"
        />
        <circle cx={x1} cy={y1} r={rStart * 0.7} fill="#E2E8F0" fillOpacity="0.68" />
        <circle cx={x2} cy={y2} r={rEnd * 0.7} fill="#E2E8F0" fillOpacity="0.68" />
      </g>
    );
  };

  const renderBasicFitMachineAnimation = () => {
    const p = phase;
    const bfOrange = '#FF6B00';
    const bfLight = '#64748B';
    const activeGlow = `rgba(255, 107, 0, ${0.32 + p * 0.35})`;

    switch (pattern) {
      case 'shoulder-press-machine': {
        const shoulderX = 40;
        const shoulderY = 82;
        const handX = 54 + p * 5;
        const handY = 72 - p * 26;
        const elbowX = 48 + p * 4;
        const elbowY = 98 - p * 26;
        const hornX = 32 + p * 3;
        const hornY = 64 - p * 14;
        const elbowAngle = Math.round(78 + p * 74);

        return (
          <g>
            <line x1="8" y1="162" x2="112" y2="162" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
            <line x1="16" y1="22" x2="16" y2="162" stroke="#475569" strokeWidth="4.5" strokeLinecap="round" />
            {renderWeightStackTower(92, 26, 134, p)}

            <path
              d="M54 72 Q57 58 59 46"
              fill="none"
              stroke="#FF6B00"
              strokeWidth="1.2"
              strokeDasharray="2.5 2"
            />

            <line x1="25" y1="54" x2="35" y2="128" stroke="#334155" strokeWidth="5.5" strokeLinecap="round" />
            <line x1="33" y1="128" x2="62" y2="126" stroke="#334155" strokeWidth="5.5" strokeLinecap="round" />
            <line x1="44" y1="128" x2="40" y2="162" stroke="#64748B" strokeWidth="3.5" />

            {/* Sculpted Muscular Torso & Legs */}
            {renderLimbSegment(41, 122, 66, 122, 7.5, false, '#475569', 1.15)}
            {renderLimbSegment(66, 122, 72, 158, 5.5, false, '#475569', 1.1)}
            {renderLimbSegment(41, 122, 37, 68, 9.5, false, '#475569', 1.2)}
            <circle cx="38" cy="56" r="8" fill="#334155" stroke="#CBD5E1" strokeWidth="1.5" />

            {/* Machine Arm */}
            <line x1="16" y1="54" x2={handX} y2={handY} stroke={bfOrange} strokeWidth="3" strokeLinecap="round" />
            <circle cx={hornX} cy={hornY} r="7" fill="#0F172A" stroke="#FF6B00" strokeWidth="2" />

            {/* Sculpted Upper Arm, Forearm & 3D Deltoid Cap */}
            {renderLimbSegment(shoulderX, shoulderY, elbowX, elbowY, 6, true, bfLight, 1.25)}
            {renderLimbSegment(elbowX, elbowY, handX, handY, 4.6, false, bfLight, 1.15)}
            <ellipse
              cx={shoulderX}
              cy={shoulderY}
              rx={6.8 + p * 1.1}
              ry={5.4 + p * 0.9}
              fill={bfOrange}
              stroke="#FED7AA"
              strokeWidth="1.2"
            />
            <circle cx={handX} cy={handY} r="3.8" fill="#10B981" stroke="#0F172A" strokeWidth="1.2" />

            <text x="8" y="16" className="fill-slate-400 font-mono text-[8px] font-semibold">
              Coude {elbowAngle}° · Rep #{repCount}
            </text>
          </g>
        );
      }

      case 'chest-press-machine': {
        const shoulderX = 38;
        const shoulderY = 82;
        const handX = 52 + p * 22;
        const handY = 84 - p * 2;
        const elbowX = 32 + p * 18;
        const elbowY = 96 - p * 6;

        return (
          <g>
            <line x1="8" y1="162" x2="112" y2="162" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
            {renderWeightStackTower(92, 26, 134, p)}
            <line x1="28" y1="26" x2="92" y2="26" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="56" y1="26" x2={handX} y2={handY} stroke={bfOrange} strokeWidth="3" strokeLinecap="round" />

            <line x1="28" y1="52" x2="30" y2="128" stroke="#334155" strokeWidth="5.5" strokeLinecap="round" />
            <line x1="28" y1="128" x2="58" y2="128" stroke="#334155" strokeWidth="5.5" strokeLinecap="round" />

            {/* Sculpted Muscular Legs & Torso with Glowing Pectoral */}
            {renderLimbSegment(38, 124, 64, 124, 7.5, false, '#475569', 1.15)}
            {renderLimbSegment(64, 124, 70, 158, 5.5, false, '#475569', 1.1)}
            {renderLimbSegment(38, 124, 38, 68, 9.5, false, '#475569', 1.2)}
            <circle cx="38" cy="56" r="8" fill="#334155" stroke="#CBD5E1" strokeWidth="1.5" />

            {/* Sculpted Pectoral Major Fan */}
            <path
              d={`M 38 72 Q ${48 + p * 2} 78 ${46 + p * 1.5} 93 L 38 92 Z`}
              fill={bfOrange}
              stroke="#FED7AA"
              strokeWidth="1.2"
            />

            {renderLimbSegment(shoulderX, shoulderY, elbowX, elbowY, 5.8, true, bfLight, 1.22)}
            {renderLimbSegment(elbowX, elbowY, handX, handY, 4.6, false, bfLight, 1.15)}
            <circle cx={handX} cy={handY} r="3.8" fill="#10B981" />

            <text x="8" y="16" className="fill-slate-400 font-mono text-[8px] font-semibold">
              Poussée Pecs · Rep #{repCount}
            </text>
          </g>
        );
      }

      case 'incline-smith': {
        const shoulderX = 44;
        const shoulderY = 88;
        const handX = 52 + p * 12;
        const handY = 78 - p * 22;
        const elbowX = 42 + p * 10;
        const elbowY = 102 - p * 16;

        return (
          <g>
            <line x1="8" y1="162" x2="112" y2="162" stroke="#334155" strokeWidth="3" />
            <line x1="78" y1="20" x2="46" y2="162" stroke="#475569" strokeWidth="3.5" />
            <line x1="22" y1="74" x2="64" y2="132" stroke="#334155" strokeWidth="5.5" strokeLinecap="round" />

            {renderLimbSegment(62, 126, 82, 120, 7, false, '#475569')}
            {renderLimbSegment(82, 120, 88, 158, 5.5, false, '#475569')}
            {renderLimbSegment(62, 126, 40, 76, 9.5, false, '#475569')}
            <circle cx="34" cy="64" r="8" fill="#334155" stroke="#CBD5E1" strokeWidth="1.5" />

            {/* Upper Clavicular Pectoral Belly */}
            <ellipse cx="48" cy="84" rx={6.8 + p * 1.2} ry={5 + p * 0.9} fill={bfOrange} stroke="#FED7AA" strokeWidth="1.2" />

            {renderLimbSegment(shoulderX, shoulderY, elbowX, elbowY, 5.8, true, bfLight, 1.22)}
            {renderLimbSegment(elbowX, elbowY, handX, handY, 4.6, false, bfLight, 1.15)}
            <circle cx={handX} cy={handY} r="7.5" fill="#0F172A" stroke={bfOrange} strokeWidth="2.2" />

            <text x="8" y="16" className="fill-slate-400 font-mono text-[8px] font-semibold">
              Haut Pecs 30° · Rep #{repCount}
            </text>
          </g>
        );
      }

      case 'pec-deck-matrix': {
        const armSpread = 28 - p * 18;
        const elbowSpread = 32 - p * 15;
        return (
          <g>
            <line x1="16" y1="22" x2="96" y2="22" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
            <line x1="34" y1="22" x2={56 - armSpread} y2="86" stroke={bfOrange} strokeWidth="2.5" />
            <line x1="78" y1="22" x2={56 + armSpread} y2="86" stroke={bfOrange} strokeWidth="2.5" />

            <circle cx="56" cy="48" r="8" fill="#334155" stroke="#CBD5E1" strokeWidth="1.5" />
            <path d="M 38 60 L 74 60 L 68 116 L 44 116 Z" fill="#334155" stroke="#64748B" strokeWidth="1.5" />

            {/* Sculpted Left & Right Pectoral Plates */}
            <path d="M 40 64 L 55 66 L 55 86 C 46 88 41 82 40 74 Z" fill={bfOrange} stroke="#FED7AA" strokeWidth="1.2" />
            <path d="M 72 64 L 57 66 L 57 86 C 66 88 71 82 72 74 Z" fill={bfOrange} stroke="#FED7AA" strokeWidth="1.2" />

            {renderLimbSegment(40, 72, 56 - elbowSpread, 90, 5.5, true, bfLight)}
            {renderLimbSegment(56 - elbowSpread, 90, 56 - armSpread, 84, 4.5, false, bfLight)}
            {renderLimbSegment(72, 72, 56 + elbowSpread, 90, 5.5, true, bfLight)}
            {renderLimbSegment(56 + elbowSpread, 90, 56 + armSpread, 84, 4.5, false, bfLight)}

            <text x="8" y="16" className="fill-slate-400 font-mono text-[8px] font-semibold">
              Pec Deck · Rep #{repCount}
            </text>
          </g>
        );
      }

      case 'lateral-raise-matrix': {
        const angleRad = (18 + p * 54) * (Math.PI / 180);
        const upperArmLen = 25;
        const leftElbowX = 42 - Math.sin(angleRad) * upperArmLen;
        const leftElbowY = 76 + Math.cos(angleRad) * upperArmLen;
        const rightElbowX = 72 + Math.sin(angleRad) * upperArmLen;
        const rightElbowY = 76 + Math.cos(angleRad) * upperArmLen;

        return (
          <g>
            <circle cx="57" cy="48" r="8" fill="#334155" stroke="#CBD5E1" strokeWidth="1.5" />
            <path d="M 40 60 L 74 60 L 68 118 L 46 118 Z" fill="#334155" stroke="#64748B" strokeWidth="1.5" />

            {renderLimbSegment(42, 74, leftElbowX, leftElbowY, 5.6, true, bfLight)}
            {renderLimbSegment(72, 74, rightElbowX, rightElbowY, 5.6, true, bfLight)}

            {/* Sculpted Lateral Deltoid Caps */}
            <circle cx="40" cy="70" r={6.4 + p * 1.2} fill={bfOrange} stroke="#FED7AA" strokeWidth="1.3" />
            <circle cx="74" cy="70" r={6.4 + p * 1.2} fill={bfOrange} stroke="#FED7AA" strokeWidth="1.3" />

            <text x="8" y="16" className="fill-slate-400 font-mono text-[8px] font-semibold">
              Deltoïdes · Rep #{repCount}
            </text>
          </g>
        );
      }

      case 'lat-pulldown-matrix': {
        const barY = 34 + p * 26;
        const elbowY = 58 + p * 24;
        const elbowX = 28 + p * 5;
        return (
          <g>
            {renderWeightStackTower(94, 22, 136, p)}
            <line x1="56" y1="16" x2="56" y2={barY} stroke="#94A3B8" strokeWidth="1.8" />
            <path
              d={`M18 ${barY + 4} L30 ${barY} L82 ${barY} L94 ${barY + 4}`}
              fill="none"
              stroke={bfOrange}
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            <circle cx="56" cy="60" r="8" fill="#334155" stroke="#CBD5E1" strokeWidth="1.5" />
            {/* V-Taper Latissimus Dorsi Back Muscles */}
            <polygon points="36,72 76,72 65,126 47,126" fill={bfOrange} stroke="#FED7AA" strokeWidth="1.4" />

            {renderLimbSegment(39, 76, elbowX, elbowY, 5.6, true, bfLight)}
            {renderLimbSegment(elbowX, elbowY, 24, barY + 2, 4.5, false, bfLight)}
            {renderLimbSegment(73, 76, 112 - elbowX, elbowY, 5.6, true, bfLight)}
            {renderLimbSegment(112 - elbowX, elbowY, 88, barY + 2, 4.5, false, bfLight)}
          </g>
        );
      }

      case 'seated-row-matrix':
      case 'incline-db-row':
      case 'face-pull-cable': {
        const isFacePull = pattern === 'face-pull-cable';
        const targetY = isFacePull ? 62 : 94;
        const handX = 76 - p * 20;
        const elbowX = 58 - p * 18;

        return (
          <g>
            {renderWeightStackTower(92, 24, 134, p)}
            <line x1="92" y1={targetY} x2={handX} y2={targetY} stroke="#94A3B8" strokeWidth="1.8" strokeDasharray="2 2" />

            {renderLimbSegment(42, 128, 76, 128, 7.2, false, '#475569')}
            {renderLimbSegment(76, 128, 84, 154, 5.5, false, '#475569')}
            {renderLimbSegment(42, 128, 42, 66, 9.5, true, '#475569')}
            <circle cx="42" cy="54" r="8" fill="#334155" stroke="#CBD5E1" strokeWidth="1.5" />

            {renderLimbSegment(42, 76, elbowX, targetY + 4, 5.8, true, bfLight)}
            {renderLimbSegment(elbowX, targetY + 4, handX, targetY, 4.6, false, bfLight)}
            <circle cx={handX} cy={targetY} r="4.2" fill="#10B981" />

            <text x="8" y="16" className="fill-slate-400 font-mono text-[8px] font-semibold">
              {isFacePull ? `Face Pull · Rep #${repCount}` : `Rowing Dos · Rep #${repCount}`}
            </text>
          </g>
        );
      }

      case 'biceps-curl-cable':
      case 'triceps-pushdown-cable': {
        const isCurl = pattern === 'biceps-curl-cable';
        const startAngle = isCurl ? 58 : -10;
        const endAngle = isCurl ? -12 : 58;
        const deg = startAngle + p * (endAngle - startAngle);
        const rad = (deg * Math.PI) / 180;
        const handX = 50 + Math.cos(rad) * 26;
        const handY = 98 + Math.sin(rad) * 26;

        return (
          <g>
            {renderWeightStackTower(92, 22, 136, p)}
            <line
              x1={handX}
              y1={handY}
              x2="92"
              y2={isCurl ? 150 : 28}
              stroke="#94A3B8"
              strokeWidth="1.8"
              strokeDasharray="2 2"
            />

            <circle cx="42" cy="48" r="8" fill="#334155" stroke="#CBD5E1" strokeWidth="1.5" />
            {renderLimbSegment(42, 118, 42, 60, 9.5, false, '#475569')}
            {renderLimbSegment(42, 118, 42, 156, 7.5, false, '#475569')}
            {renderLimbSegment(44, 68, 50, 98, 7.2, true, bfLight, 1.3)}
            {renderLimbSegment(50, 98, handX, handY, 5, false, bfLight, 1.2)}

            <circle cx={handX} cy={handY} r="4.2" fill="#10B981" />

            <text x="8" y="16" className="fill-slate-400 font-mono text-[8px] font-semibold">
              {isCurl ? `Biceps · Rep #${repCount}` : `Triceps · Rep #${repCount}`}
            </text>
          </g>
        );
      }

      case 'seated-leg-curl-matrix':
      case 'leg-extension-matrix': {
        const isLegCurl = pattern === 'seated-leg-curl-matrix';
        const angleDeg = isLegCurl ? 18 + p * 56 : 78 - p * 56;
        const rad = (angleDeg * Math.PI) / 180;
        const footX = 68 + Math.cos(rad) * 34;
        const footY = 112 + Math.sin(rad) * 34;

        return (
          <g>
            {renderWeightStackTower(10, 30, 128, p)}
            <polyline points="30,64 36,116 68,116" fill="none" stroke="#334155" strokeWidth="5.5" strokeLinecap="round" />

            <circle cx="40" cy="50" r="8" fill="#334155" stroke="#CBD5E1" strokeWidth="1.5" />
            {renderLimbSegment(42, 112, 40, 62, 9, false, '#475569')}
            {/* Sculpted Thigh (Quads + Hamstrings) */}
            {renderLimbSegment(42, 112, 68, 112, 9, true, bfLight, 1.28)}
            {/* Sculpted Calf */}
            {renderLimbSegment(68, 112, footX, footY, 5.8, false, bfLight, 1.22)}
            <circle cx={footX} cy={footY} r="5" fill="#10B981" stroke="#0F172A" strokeWidth="1.2" />

            <text x="32" y="16" className="fill-slate-400 font-mono text-[8px] font-semibold">
              {isLegCurl ? `Ischios · Rep #${repCount}` : `Quadriceps · Rep #${repCount}`}
            </text>
          </g>
        );
      }

      case 'lying-leg-curl-matrix': {
        const angleDeg = 6 - p * 98;
        const rad = (angleDeg * Math.PI) / 180;
        const ankleX = 82 + Math.cos(rad) * 30;
        const ankleY = 112 + Math.sin(rad) * 30;

        return (
          <g>
            <polyline points="18,118 52,108 84,116" fill="none" stroke="#334155" strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="24" cy="100" r="7.5" fill="#334155" stroke="#CBD5E1" strokeWidth="1.5" />
            {renderLimbSegment(32, 104, 54, 104, 8.5, false, '#475569')}
            {renderLimbSegment(54, 104, 82, 112, 8.8, true, bfLight, 1.28)}
            {renderLimbSegment(82, 112, ankleX, ankleY, 5.8, false, bfLight, 1.22)}
            <circle cx={ankleX} cy={ankleY} r="5" fill="#10B981" />

            <text x="8" y="16" className="fill-slate-400 font-mono text-[8px] font-semibold">
              Ischios · Rep #{repCount}
            </text>
          </g>
        );
      }

      case 'leg-press-matrix':
      case 'calves-press': {
        const sledShift = p * 12;
        const hipX = 42 - sledShift * 0.6;
        const kneeX = 64 - sledShift * 0.2;
        const kneeY = 84 + p * 9;
        const footX = 90;
        const footY = 72;

        return (
          <g>
            <line x1="12" y1="144" x2="108" y2="144" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
            <line x1="90" y1="52" x2="96" y2="126" stroke={bfOrange} strokeWidth="5.5" strokeLinecap="round" />

            <circle cx={hipX - 6} cy="60" r="8" fill="#334155" stroke="#CBD5E1" strokeWidth="1.5" />
            {renderLimbSegment(hipX, 118, hipX - 5, 72, 9, false, '#475569')}
            {renderLimbSegment(hipX, 118, kneeX, kneeY, 9, true, bfLight, 1.28)}
            {renderLimbSegment(kneeX, kneeY, footX, footY, 6.2, pattern === 'calves-press', bfLight, 1.22)}

            <text x="8" y="16" className="fill-slate-400 font-mono text-[8px] font-semibold">
              Presse · Rep #{repCount}
            </text>
          </g>
        );
      }

      case 'abductor-matrix': {
        const kneeSpread = 12 + p * 13;
        return (
          <g>
            <circle cx="60" cy="46" r="8" fill="#334155" stroke="#CBD5E1" strokeWidth="1.5" />
            <rect x="46" y="58" width="28" height="46" rx="6" fill="#334155" stroke="#64748B" strokeWidth="1.5" />
            <circle cx="42" cy="104" r={6 + p * 1.2} fill={activeGlow} stroke={bfOrange} strokeWidth="2" />
            <circle cx="78" cy="104" r={6 + p * 1.2} fill={activeGlow} stroke={bfOrange} strokeWidth="2" />
            {renderLimbSegment(48, 104, 60 - kneeSpread, 132, 7.2, true, bfLight)}
            {renderLimbSegment(72, 104, 60 + kneeSpread, 132, 7.2, true, bfLight)}
          </g>
        );
      }

      case 'abs-roman-chair': {
        const kneeY = 126 - p * 18;
        const kneeX = 64 + p * 7;
        return (
          <g>
            <line x1="36" y1="34" x2="36" y2="156" stroke="#475569" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="48" cy="48" r="8" fill="#334155" stroke="#CBD5E1" strokeWidth="1.5" />
            {renderLimbSegment(48, 106, 48, 60, 9.5, true, '#475569')}
            {renderLimbSegment(48, 106, kneeX, kneeY, 7.8, true, bfLight)}
            {renderLimbSegment(kneeX, kneeY, kneeX - 6, kneeY + 26, 5.8, false, bfLight)}
          </g>
        );
      }
    }
  };

  return (
    <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[16px] p-3 flex flex-col justify-between shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
      {/* Compact Video/GIF Player Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5 text-[11px] text-[#6E6E73] dark:text-[#98989D]">
          <span className="inline-flex items-center gap-1 font-semibold text-[#007AFF] dark:text-[#0A84FF]">
            <Film className="w-3.5 h-3.5" />
            <span>Anatomie</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-[11px] text-[#1D833A] dark:text-[#30D158] font-semibold">
            {phaseLabel}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setViewMode((v) => (v === 'split' ? 'video' : 'split'))}
            className="min-h-[26px] px-2.5 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[11px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors"
            title="Basculer entre grand lecteur et vue complète avec anatomie"
          >
            {viewMode === 'split' ? 'Zoom' : 'Vue complète'}
          </button>
          <button
            type="button"
            onClick={() => setSpeedMultiplier((s) => (s === 1 ? 0.5 : 1))}
            className="min-h-[26px] px-2 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[11px] font-mono font-medium text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors"
            title="Vitesse d'animation (Normal 1x / Ralenti 0.5x)"
          >
            {speedMultiplier === 1 ? '1x' : '0.5x'}
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            className="min-h-[26px] px-2.5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] hover:bg-[#0066D6] text-[11px] font-semibold text-white flex items-center gap-1 transition-colors"
            title={isPlaying ? 'Mettre en pause l’animation' : 'Relancer l’animation'}
          >
            {isPlaying ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
        </div>
      </div>

      {/* Visual Grid: Dark Apple Fitness+ Studio Tiles for crisp anatomical contrast */}
      {viewMode === 'video' ? (
        <div className="flex flex-col items-center bg-[#1C1C1E] dark:bg-[#111113] border border-transparent dark:border-white/[0.06] rounded-[12px] py-3 px-3">
          <svg
            viewBox="0 0 120 175"
            className="h-44 w-auto"
            aria-label={`Animation vidéo courte pour ${exerciseName}`}
          >
            {renderBasicFitMachineAnimation()}
          </svg>
          <div className="w-full max-w-xs px-2 mt-1.5">
            <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#FF9500]"
                style={{ width: `${Math.round(phase * 100)}%` }}
              />
            </div>
          </div>
          <span className="text-[11px] font-mono text-white/75 mt-1.5">
            {exerciseName} · {equipmentType}
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2 items-center">
          {/* COLUMN 1: ANIMATED MACHINE EXECUTION */}
          <div className="flex flex-col items-center bg-[#1C1C1E] dark:bg-[#111113] border border-transparent dark:border-white/[0.06] rounded-[12px] py-2 px-1.5">
            <svg
              viewBox="0 0 120 175"
              className={compact ? 'h-26 w-auto' : 'h-32 w-auto'}
              aria-label="Animation machine Basic-Fit"
            >
              {renderBasicFitMachineAnimation()}
            </svg>
            <div className="w-full px-1.5 mt-1">
              <div className="w-full h-1 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#FF9500]"
                  style={{ width: `${Math.round(phase * 100)}%` }}
                />
              </div>
            </div>
            <span className="text-[9px] font-mono text-white/70 mt-1 truncate max-w-full">
              {equipmentType}
            </span>
          </div>

          {/* COLUMN 2: ANTERIOR VIEW (FACE) */}
          <div className="flex flex-col items-center bg-[#1C1C1E] dark:bg-[#111113] border border-transparent dark:border-white/[0.06] rounded-[12px] py-2 px-1.5">
            <svg
              viewBox="0 0 120 220"
              className={compact ? 'h-26 w-auto' : 'h-32 w-auto'}
              aria-label="Schéma anatomique vue de face"
            >
              <circle cx="60" cy="20" r="11" fill="#2C2C2E" stroke="#636366" strokeWidth="1.2" />
              <rect x="55" y="31" width="10" height="7" rx="2" fill="#2C2C2E" />

              <path
                d="M36 40 C28 42 25 52 28 60 L38 58 L41 42 Z"
                fill={getMuscleFill(primaryMuscles.includes('delts-side') ? 'delts-side' : 'delts-front')}
                fillOpacity={getMuscleOpacity(primaryMuscles.includes('delts-side') ? 'delts-side' : 'delts-front')}
                stroke={getMuscleStroke(primaryMuscles.includes('delts-side') ? 'delts-side' : 'delts-front')}
                strokeWidth="1.2"
              />
              <path
                d="M84 40 C92 42 95 52 92 60 L82 58 L79 42 Z"
                fill={getMuscleFill(primaryMuscles.includes('delts-side') ? 'delts-side' : 'delts-front')}
                fillOpacity={getMuscleOpacity(primaryMuscles.includes('delts-side') ? 'delts-side' : 'delts-front')}
                stroke={getMuscleStroke(primaryMuscles.includes('delts-side') ? 'delts-side' : 'delts-front')}
                strokeWidth="1.2"
              />

              <path
                d="M41 40 L59 42 L59 50 L39 49 Z"
                fill={getMuscleFill(primaryMuscles.includes('pecs-upper') ? 'pecs-upper' : 'pecs-mid')}
                fillOpacity={getMuscleOpacity(primaryMuscles.includes('pecs-upper') ? 'pecs-upper' : 'pecs-mid')}
                stroke={getMuscleStroke(primaryMuscles.includes('pecs-upper') ? 'pecs-upper' : 'pecs-mid')}
                strokeWidth="1.2"
              />
              <path
                d="M79 40 L61 42 L61 50 L81 49 Z"
                fill={getMuscleFill(primaryMuscles.includes('pecs-upper') ? 'pecs-upper' : 'pecs-mid')}
                fillOpacity={getMuscleOpacity(primaryMuscles.includes('pecs-upper') ? 'pecs-upper' : 'pecs-mid')}
                stroke={getMuscleStroke(primaryMuscles.includes('pecs-upper') ? 'pecs-upper' : 'pecs-mid')}
                strokeWidth="1.2"
              />

              <path
                d="M39 50 L59 51 L59 66 C50 68 41 65 39 58 Z"
                fill={getMuscleFill('pecs-mid')}
                fillOpacity={getMuscleOpacity('pecs-mid')}
                stroke={getMuscleStroke('pecs-mid')}
                strokeWidth="1.2"
              />
              <path
                d="M81 50 L61 51 L61 66 C70 68 79 65 81 58 Z"
                fill={getMuscleFill('pecs-mid')}
                fillOpacity={getMuscleOpacity('pecs-mid')}
                stroke={getMuscleStroke('pecs-mid')}
                strokeWidth="1.2"
              />

              <rect
                x="25"
                y="61"
                width="10"
                height="24"
                rx="5"
                fill={getMuscleFill('biceps')}
                fillOpacity={getMuscleOpacity('biceps')}
                stroke={getMuscleStroke('biceps')}
                strokeWidth="1.2"
              />
              <rect
                x="85"
                y="61"
                width="10"
                height="24"
                rx="5"
                fill={getMuscleFill('biceps')}
                fillOpacity={getMuscleOpacity('biceps')}
                stroke={getMuscleStroke('biceps')}
                strokeWidth="1.2"
              />

              <rect x="22" y="87" width="9" height="24" rx="4" fill="#2C2C2E" stroke="#48484A" strokeWidth="1" />
              <rect x="89" y="87" width="9" height="24" rx="4" fill="#2C2C2E" stroke="#48484A" strokeWidth="1" />

              <rect
                x="46"
                y="68"
                width="28"
                height="38"
                rx="4"
                fill={getMuscleFill('abs')}
                fillOpacity={getMuscleOpacity('abs')}
                stroke={getMuscleStroke('abs')}
                strokeWidth="1.2"
              />
              <line x1="60" y1="69" x2="60" y2="105" stroke="#1C1C1E" strokeWidth="1.2" />
              <line x1="47" y1="80" x2="73" y2="80" stroke="#1C1C1E" strokeWidth="1" />
              <line x1="47" y1="92" x2="73" y2="92" stroke="#1C1C1E" strokeWidth="1" />

              <path
                d="M42 106 L46 106 L44 128 L38 124 Z"
                fill={getMuscleFill('abductors')}
                fillOpacity={getMuscleOpacity('abductors')}
                stroke={getMuscleStroke('abductors')}
                strokeWidth="1.1"
              />
              <path
                d="M78 106 L74 106 L76 128 L82 124 Z"
                fill={getMuscleFill('abductors')}
                fillOpacity={getMuscleOpacity('abductors')}
                stroke={getMuscleStroke('abductors')}
                strokeWidth="1.1"
              />

              <path
                d="M43 110 L58 110 L56 156 L42 156 C39 140 40 124 43 110 Z"
                fill={getMuscleFill('quads')}
                fillOpacity={getMuscleOpacity('quads')}
                stroke={getMuscleStroke('quads')}
                strokeWidth="1.3"
              />
              <path
                d="M77 110 L62 110 L64 156 L78 156 C81 140 80 124 77 110 Z"
                fill={getMuscleFill('quads')}
                fillOpacity={getMuscleOpacity('quads')}
                stroke={getMuscleStroke('quads')}
                strokeWidth="1.3"
              />

              <circle cx="70" cy="162" r="4.5" fill="#2C2C2E" stroke="#636366" strokeWidth="1" />
              <circle cx="50" cy="162" r="4.5" fill="#2C2C2E" stroke="#636366" strokeWidth="1" />

              <path
                d="M44 169 L55 169 L53 206 L45 206 Z"
                fill={getMuscleFill('calves')}
                fillOpacity={getMuscleOpacity('calves')}
                stroke={getMuscleStroke('calves')}
                strokeWidth="1.1"
              />
              <path
                d="M65 169 L76 169 L75 206 L67 206 Z"
                fill={getMuscleFill('calves')}
                fillOpacity={getMuscleOpacity('calves')}
                stroke={getMuscleStroke('calves')}
                strokeWidth="1.1"
              />
            </svg>
            <span className="text-[9px] font-mono text-white/70 mt-1">FACE</span>
          </div>

          {/* COLUMN 3: POSTERIOR VIEW (DOS) */}
          <div className="flex flex-col items-center bg-[#1C1C1E] dark:bg-[#111113] border border-transparent dark:border-white/[0.06] rounded-[12px] py-2 px-1.5">
            <svg
              viewBox="0 0 120 220"
              className={compact ? 'h-26 w-auto' : 'h-32 w-auto'}
              aria-label="Schéma anatomique vue de dos"
            >
              <circle cx="60" cy="20" r="11" fill="#2C2C2E" stroke="#636366" strokeWidth="1.2" />
              <rect x="55" y="31" width="10" height="7" rx="2" fill="#2C2C2E" />

              <path
                d="M36 40 C28 42 25 52 28 59 L39 56 L41 42 Z"
                fill={getMuscleFill('delts-rear')}
                fillOpacity={getMuscleOpacity('delts-rear')}
                stroke={getMuscleStroke('delts-rear')}
                strokeWidth="1.2"
              />
              <path
                d="M84 40 C92 42 95 52 92 59 L81 56 L79 42 Z"
                fill={getMuscleFill('delts-rear')}
                fillOpacity={getMuscleOpacity('delts-rear')}
                stroke={getMuscleStroke('delts-rear')}
                strokeWidth="1.2"
              />

              <polygon
                points="60,38 43,44 48,74 60,82 72,74 77,44"
                fill={getMuscleFill('mid-back')}
                fillOpacity={getMuscleOpacity('mid-back')}
                stroke={getMuscleStroke('mid-back')}
                strokeWidth="1.2"
              />

              <path
                d="M42 52 L48 74 L55 96 L44 92 C38 78 37 64 42 52 Z"
                fill={getMuscleFill('lats')}
                fillOpacity={getMuscleOpacity('lats')}
                stroke={getMuscleStroke('lats')}
                strokeWidth="1.2"
              />
              <path
                d="M78 52 L72 74 L65 96 L76 92 C82 78 83 64 78 52 Z"
                fill={getMuscleFill('lats')}
                fillOpacity={getMuscleOpacity('lats')}
                stroke={getMuscleStroke('lats')}
                strokeWidth="1.2"
              />

              <rect
                x="25"
                y="60"
                width="10"
                height="25"
                rx="5"
                fill={getMuscleFill('triceps')}
                fillOpacity={getMuscleOpacity('triceps')}
                stroke={getMuscleStroke('triceps')}
                strokeWidth="1.2"
              />
              <rect
                x="85"
                y="60"
                width="10"
                height="25"
                rx="5"
                fill={getMuscleFill('triceps')}
                fillOpacity={getMuscleOpacity('triceps')}
                stroke={getMuscleStroke('triceps')}
                strokeWidth="1.2"
              />

              <rect x="22" y="87" width="9" height="24" rx="4" fill="#2C2C2E" stroke="#48484A" strokeWidth="1" />
              <rect x="89" y="87" width="9" height="24" rx="4" fill="#2C2C2E" stroke="#48484A" strokeWidth="1" />

              <path
                d="M43 98 L59 98 L59 122 L41 120 C39 112 40 104 43 98 Z"
                fill={getMuscleFill('glutes')}
                fillOpacity={getMuscleOpacity('glutes')}
                stroke={getMuscleStroke('glutes')}
                strokeWidth="1.2"
              />
              <path
                d="M77 98 L61 98 L61 122 L79 120 C81 112 80 104 77 98 Z"
                fill={getMuscleFill('glutes')}
                fillOpacity={getMuscleOpacity('glutes')}
                stroke={getMuscleStroke('glutes')}
                strokeWidth="1.2"
              />

              <path
                d="M43 124 L57 124 L55 160 L44 160 Z"
                fill={getMuscleFill('hamstrings')}
                fillOpacity={getMuscleOpacity('hamstrings')}
                stroke={getMuscleStroke('hamstrings')}
                strokeWidth="1.3"
              />
              <path
                d="M77 124 L63 124 L65 160 L76 160 Z"
                fill={getMuscleFill('hamstrings')}
                fillOpacity={getMuscleOpacity('hamstrings')}
                stroke={getMuscleStroke('hamstrings')}
                strokeWidth="1.3"
              />

              <path
                d="M44 166 L55 166 L53 206 L45 206 Z"
                fill={getMuscleFill('calves')}
                fillOpacity={getMuscleOpacity('calves')}
                stroke={getMuscleStroke('calves')}
                strokeWidth="1.1"
              />
              <path
                d="M65 166 L76 166 L75 206 L67 206 Z"
                fill={getMuscleFill('calves')}
                fillOpacity={getMuscleOpacity('calves')}
                stroke={getMuscleStroke('calves')}
                strokeWidth="1.1"
              />
            </svg>
            <span className="text-[9px] font-mono text-white/70 mt-1">DOS</span>
          </div>
        </div>
      )}

      {/* Muscle Names Footer */}
      <div className="mt-2.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.08] text-[12px] text-[#6E6E73] dark:text-[#98989D] leading-snug flex flex-wrap items-center gap-x-3 gap-y-1">
        <div>
          <span className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">Cibles : </span>
          <span className="text-[#C25E00] dark:text-[#FF9F0A] font-semibold">
            {primaryMuscles.map((m) => MUSCLE_ZONE_LABELS[m]).join(', ')}
          </span>
        </div>
        {secondaryMuscles.length > 0 && (
          <div>
            <span>Synergistes : </span>
            <span className="text-[#1D1D1F] dark:text-[#F5F5F7] font-medium">
              {secondaryMuscles.map((m) => MUSCLE_ZONE_LABELS[m]).join(', ')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
