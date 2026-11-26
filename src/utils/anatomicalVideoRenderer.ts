import { MuscleZone } from '../data/workoutData';

export type VideoMotionProfile =
  | 'shoulder_press'
  | 'chest_press'
  | 'incline_press'
  | 'pec_deck'
  | 'lateral_raise'
  | 'triceps_pushdown'
  | 'lat_pulldown'
  | 'seated_row'
  | 'face_pull'
  | 'biceps_curl'
  | 'leg_curl'
  | 'leg_extension'
  | 'leg_press'
  | 'calf_raise'
  | 'hip_abductor'
  | 'abs_circuit';

export const resolveVideoMotionProfile = (
  name: string,
  equipmentType: string
): VideoMotionProfile => {
  const n = name.toLowerCase();
  if (n.includes('abducteur')) return 'hip_abductor';
  if (n.includes('mollet') || n.includes('calf')) return 'calf_raise';
  if (n.includes('abdo') || n.includes('planche') || n.includes('crunch') || n.includes('relevé'))
    return 'abs_circuit';
  if (n.includes('leg curl') || n.includes('ischio')) return 'leg_curl';
  if (n.includes('leg extension')) return 'leg_extension';
  if (n.includes('presse') || n.includes('squat') || n.includes('hack')) return 'leg_press';
  if (n.includes('face pull') || n.includes('rear delt') || n.includes('oiseau'))
    return 'face_pull';
  if (n.includes('élévation') || n.includes('latérale') || n.includes('delts'))
    return 'lateral_raise';
  if (n.includes('pec deck') || n.includes('butterfly') || n.includes('écarté'))
    return 'pec_deck';
  if (n.includes('incliné')) return 'incline_press';
  if (n.includes('shoulder') || n.includes('militaire')) return 'shoulder_press';
  if (n.includes('chest press') || n.includes('développé couché') || n.includes('convergent'))
    return 'chest_press';
  if (n.includes('tirage vertical') || n.includes('lat pulldown') || n.includes('traction'))
    return 'lat_pulldown';
  if (n.includes('rowing') || n.includes('row')) return 'seated_row';
  if (n.includes('triceps') || n.includes('extension')) return 'triceps_pushdown';
  if (n.includes('curl') || n.includes('biceps') || n.includes('marteau')) return 'biceps_curl';

  if (equipmentType === 'leg_press') return 'leg_press';
  if (equipmentType === 'cable') return 'triceps_pushdown';
  return 'chest_press';
};

// ============================================================================
// VITRUVIAN 8-HEAD ANATOMICAL BONE PROPORTIONS (INVARIANT LENGTHS)
// ============================================================================
const BONE = {
  HUMERUS: 31, // Shoulder acromion to elbow olecranon
  FOREARM: 27, // Elbow to wrist styloid
  FEMUR: 40, // Hip trochanter to knee condyle
  TIBIA: 38, // Knee condyle to ankle malleolus
  FOOT: 16 // Ankle to toe tip
};

/**
 * Exact 2-Bone Inverse Kinematics Solver in Canvas 2D (+X Right, +Y Down).
 * - For an athlete facing RIGHT (+X):
 *   - Knee joint bends FORWARD/UP -> pass `bendSign = -1` (CCW)
 *   - Elbow joint bends BACK/DOWN -> pass `bendSign = +1` (CW)
 */
function solveTwoBoneIK(
  originX: number,
  originY: number,
  targetX: number,
  targetY: number,
  len1: number,
  len2: number,
  bendSign: 1 | -1
): { jointX: number; jointY: number; endX: number; endY: number } {
  const dx = targetX - originX;
  const dy = targetY - originY;
  const rawDist = Math.hypot(dx, dy);
  const maxReach = (len1 + len2) * 0.95;
  const minReach = Math.max(Math.abs(len1 - len2) * 1.25, 14);
  const d = Math.max(minReach, Math.min(maxReach, rawDist || 1));

  const baseAngle = Math.atan2(dy, dx);
  const cosAlpha = Math.max(
    -1,
    Math.min(1, (len1 * len1 + d * d - len2 * len2) / (2 * len1 * d))
  );
  const alpha = Math.acos(cosAlpha);
  const theta1 = baseAngle + bendSign * alpha;

  const jointX = originX + Math.cos(theta1) * len1;
  const jointY = originY + Math.sin(theta1) * len1;

  const remAngle = Math.atan2(targetY - jointY, targetX - jointX);
  const endX = jointX + Math.cos(remAngle) * len2;
  const endY = jointY + Math.sin(remAngle) * len2;

  return { jointX, jointY, endX, endY };
}

interface DualAntagonistMuscleOptions {
  /** ANTERIOR side (+uy, -ux): Quads on thigh, Shin on lower leg, Biceps on upper arm, Brachioradialis on forearm */
  topRole: 'primary' | 'secondary' | 'neutral';
  /** POSTERIOR side (-uy, +ux): Hamstrings on thigh, Calf on lower leg, Triceps on upper arm, Extensors on forearm */
  bottomRole: 'primary' | 'secondary' | 'neutral';
  topContraction: number;
  bottomContraction: number;
  topBaseBulge: number;
  bottomBaseBulge: number;
  topPeakPos?: number;
  bottomPeakPos?: number;
  depthShade?: number;
  scale?: number;
}

/**
 * Draws an anatomically oriented limb segment where:
 * - Normal `(nx = +uy, ny = -ux)` ALWAYS points to the ANTERIOR (Front/Top) side of the limb!
 * - Opposite `(-nx, -ny)` ALWAYS points to the POSTERIOR (Back/Bottom) side of the limb!
 * This guarantees Quads are always on top of the thigh, Calves are always on the back of the lower leg,
 * Biceps are always on the front of the arm, and Triceps are always on the back of the arm.
 */
function drawAnatomicalLimbSegment(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  opts: DualAntagonistMuscleOptions
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;

  const scale = opts.scale ?? 1;
  const depth = opts.depthShade ?? 1;

  const ux = dx / len;
  const uy = dy / len;
  // Counter-clockwise normal in Canvas 2D (+Y down) -> points ANTERIOR (Up for horizontal thigh, Forward/Right for vertical arm/shin)
  const nx = uy;
  const ny = -ux;

  const cTop = Math.max(0, Math.min(1, opts.topContraction));
  const cBot = Math.max(0, Math.min(1, opts.bottomContraction));

  const topSwell =
    opts.topRole === 'primary'
      ? 1 + cTop * 0.15 - cBot * 0.03
      : opts.topRole === 'secondary'
      ? 1 + cTop * 0.08 - cBot * 0.02
      : 1 - cBot * 0.02;

  const botSwell =
    opts.bottomRole === 'primary'
      ? 1 + cBot * 0.15 - cTop * 0.03
      : opts.bottomRole === 'secondary'
      ? 1 + cBot * 0.08 - cTop * 0.02
      : 1 - cTop * 0.02;

  const topB = opts.topBaseBulge * topSwell * scale;
  const botB = opts.bottomBaseBulge * botSwell * scale;

  const baseTopPeak = opts.topPeakPos ?? 0.5;
  const baseBotPeak = opts.bottomPeakPos ?? 0.5;
  const topPeak = Math.max(0.35, baseTopPeak - cTop * 0.04);
  const botPeak = Math.max(0.35, baseBotPeak - cBot * 0.04);

  const startRadius = Math.max(2.8, (opts.topBaseBulge + opts.bottomBaseBulge) * 0.22 * scale);
  const endRadius = Math.max(2.4, (opts.topBaseBulge + opts.bottomBaseBulge) * 0.18 * scale);

  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;

  ctx.save();
  if (depth < 0.95) {
    ctx.globalAlpha = 0.75;
  }

  const drawHalfBelly = (
    sign: 1 | -1,
    bulge: number,
    peak: number,
    role: 'primary' | 'secondary' | 'neutral',
    contraction: number
  ) => {
    const c = contraction;
    const tendonStart = len * (0.07 + c * 0.02);
    const tendonEnd = len * (0.93 - c * 0.02);

    const pStartX = x1 + ux * tendonStart + nx * sign * (startRadius * 0.84);
    const pStartY = y1 + uy * tendonStart + ny * sign * (startRadius * 0.84);
    const pEndX = x1 + ux * tendonEnd + nx * sign * (endRadius * 0.84);
    const pEndY = y1 + uy * tendonEnd + ny * sign * (endRadius * 0.84);

    const cp1X = x1 + dx * Math.max(0.18, peak - 0.16) + nx * sign * (bulge * 1.02);
    const cp1Y = y1 + dy * Math.max(0.18, peak - 0.16) + ny * sign * (bulge * 1.02);
    const cp2X = x1 + dx * Math.min(0.84, peak + 0.18) + nx * sign * (bulge * 0.96);
    const cp2Y = y1 + dy * Math.min(0.84, peak + 0.18) + ny * sign * (bulge * 0.96);

    ctx.save();
    if (depth >= 0.95 && role === 'primary') {
      ctx.shadowColor = `rgba(255, 95, 0, ${0.26 + c * 0.32})`;
      ctx.shadowBlur = 6 + c * 5;
    }

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + nx * sign * startRadius, y1 + ny * sign * startRadius);
    ctx.lineTo(pStartX, pStartY);
    ctx.bezierCurveTo(cp1X, cp1Y, cp2X, cp2Y, pEndX, pEndY);
    ctx.lineTo(x2 + nx * sign * endRadius, y2 + ny * sign * endRadius);
    ctx.lineTo(x2, y2);
    ctx.closePath();

    const grad = ctx.createLinearGradient(
      midX,
      midY,
      midX + nx * sign * bulge,
      midY + ny * sign * bulge
    );

    if (role === 'primary') {
      grad.addColorStop(0, depth < 0.95 ? '#7C2D12' : '#991B1B');
      grad.addColorStop(0.55, depth < 0.95 ? '#C2410C' : c > 0.55 ? '#FF7A1A' : '#EA580C');
      grad.addColorStop(0.88, depth < 0.95 ? '#EA580C' : '#FDBA74');
      grad.addColorStop(1, '#9A3412');
    } else if (role === 'secondary') {
      grad.addColorStop(0, '#451A03');
      grad.addColorStop(0.6, depth < 0.95 ? '#B45309' : '#F59E0B');
      grad.addColorStop(1, '#FDE68A');
    } else {
      grad.addColorStop(0, '#1E293B');
      grad.addColorStop(0.6, depth < 0.95 ? '#334155' : '#64748B');
      grad.addColorStop(1, depth < 0.95 ? '#475569' : '#94A3B8');
    }

    ctx.fillStyle = grad;
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.lineWidth = role === 'primary' ? 1.2 : 0.85;
    ctx.strokeStyle =
      role === 'primary'
        ? '#FED7AA'
        : role === 'secondary'
        ? '#FDE68A'
        : '#94A3B8';
    ctx.stroke();

    if (depth >= 0.9) {
      ctx.strokeStyle =
        role === 'primary'
          ? `rgba(255, 247, 237, ${0.28 + c * 0.35})`
          : role === 'secondary'
          ? `rgba(254, 243, 199, ${0.2 + c * 0.2})`
          : 'rgba(226, 232, 240, 0.16)';
      ctx.lineWidth = 0.65;

      [0.36, 0.65].forEach((fRatio) => {
        ctx.beginPath();
        const peakX = x1 + dx * peak + nx * sign * (bulge * fRatio);
        const peakY = y1 + dy * peak + ny * sign * (bulge * fRatio);
        ctx.moveTo(
          pStartX - nx * sign * (startRadius * 0.3),
          pStartY - ny * sign * (startRadius * 0.3)
        );
        ctx.quadraticCurveTo(
          peakX,
          peakY,
          pEndX - nx * sign * (endRadius * 0.3),
          pEndY - ny * sign * (endRadius * 0.3)
        );
        ctx.stroke();
      });
    }
    ctx.restore();
  };

  // -1 = Posterior side (Triceps / Hamstrings / Calf), +1 = Anterior side (Biceps / Quads / Shin)
  drawHalfBelly(-1, botB, botPeak, opts.bottomRole, cBot);
  drawHalfBelly(1, topB, topPeak, opts.topRole, cTop);

  // Ivory Tendon / Joint Caps
  ctx.fillStyle = depth < 0.95 ? 'rgba(148, 163, 184, 0.45)' : 'rgba(241, 245, 249, 0.68)';
  ctx.beginPath();
  ctx.arc(x1, y1, startRadius * 0.62, 0, Math.PI * 2);
  ctx.arc(x2, y2, endRadius * 0.62, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draws an athletic shoe/foot where `shinAngleRad` is the angle of the Tibia (Knee -> Ankle).
 * When standing on a flat floor (`shinAngleRad = +PI/2`), the foot is horizontal (`angle = 0`) with toes pointing RIGHT (+X).
 */
function drawAnatomicalFoot(
  ctx: CanvasRenderingContext2D,
  ankleX: number,
  ankleY: number,
  footAngleRad: number,
  scale = 1,
  depthShade = 1
) {
  ctx.save();
  ctx.translate(ankleX, ankleY);
  ctx.rotate(footAngleRad);
  if (depthShade < 0.95) ctx.globalAlpha = 0.72;

  const len = BONE.FOOT * scale;
  ctx.beginPath();
  ctx.moveTo(-4 * scale, -2 * scale);
  ctx.lineTo(len * 0.85, 2 * scale);
  ctx.quadraticCurveTo(len * 1.05, 5 * scale, len * 0.9, 6.8 * scale);
  ctx.lineTo(-5 * scale, 6.8 * scale);
  ctx.quadraticCurveTo(-7 * scale, 3 * scale, -4 * scale, -2 * scale);
  ctx.closePath();

  ctx.fillStyle = depthShade < 0.95 ? '#1E293B' : '#334155';
  ctx.fill();
  ctx.lineWidth = 1.05;
  ctx.strokeStyle = '#94A3B8';
  ctx.stroke();
  ctx.restore();
}

function drawDeltoidCap(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  humerusAngleRad: number,
  role: 'primary' | 'secondary' | 'neutral',
  contraction: number,
  depthShade = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((humerusAngleRad - Math.PI / 2) * 0.45);
  if (depthShade < 0.95) ctx.globalAlpha = 0.76;

  const c = Math.max(0, Math.min(1, contraction));
  const r = radius * (role === 'primary' ? 1 + c * 0.12 : 1);

  if (depthShade >= 0.95 && role === 'primary') {
    ctx.shadowColor = `rgba(255, 107, 0, ${0.32 + c * 0.32})`;
    ctx.shadowBlur = 8;
  }

  ctx.beginPath();
  ctx.moveTo(0, -r * 0.72);
  ctx.bezierCurveTo(r * 1.06, -r * 0.6, r * 1.0, r * 0.65, 0, r * 1.15);
  ctx.bezierCurveTo(-r * 1.0, r * 0.65, -r * 1.06, -r * 0.6, 0, -r * 0.72);
  ctx.closePath();

  const grad = ctx.createRadialGradient(r * 0.15, -r * 0.1, 1, 0, 0, r * 1.2);
  if (role === 'primary') {
    grad.addColorStop(0, '#FED7AA');
    grad.addColorStop(0.45, '#FF6B00');
    grad.addColorStop(1, '#9A3412');
  } else if (role === 'secondary') {
    grad.addColorStop(0, '#FDE68A');
    grad.addColorStop(0.5, '#F59E0B');
    grad.addColorStop(1, '#78350F');
  } else {
    grad.addColorStop(0, '#94A3B8');
    grad.addColorStop(0.6, '#475569');
    grad.addColorStop(1, '#1E293B');
  }

  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = role === 'primary' ? '#FFEDD5' : '#94A3B8';
  ctx.stroke();

  ctx.strokeStyle =
    role === 'primary' ? 'rgba(255,255,255,0.45)' : 'rgba(226,232,240,0.24)';
  ctx.lineWidth = 0.75;
  [-0.35, 0, 0.35].forEach((offset) => {
    ctx.beginPath();
    ctx.moveTo(offset * r * 0.45, -r * 0.5);
    ctx.quadraticCurveTo(r * offset * 1.3, r * 0.15, 0, r * 0.98);
    ctx.stroke();
  });

  ctx.restore();
}

function drawAnatomicalHeadAndNeck(
  ctx: CanvasRenderingContext2D,
  headX: number,
  headY: number,
  neckBaseX: number,
  neckBaseY: number,
  facing: 'right' | 'left' | 'front' = 'right'
) {
  ctx.save();
  drawAnatomicalLimbSegment(ctx, neckBaseX, neckBaseY, headX, headY + 5, {
    topRole: 'neutral',
    bottomRole: 'neutral',
    topContraction: 0.1,
    bottomContraction: 0.1,
    topBaseBulge: 5,
    bottomBaseBulge: 5.5
  });

  const dir = facing === 'left' ? -1 : 1;
  ctx.beginPath();
  if (facing === 'front') {
    ctx.ellipse(headX, headY, 9, 11.5, 0, 0, Math.PI * 2);
  } else {
    ctx.moveTo(headX - 8 * dir, headY - 9);
    ctx.bezierCurveTo(
      headX + 5 * dir,
      headY - 12,
      headX + 10 * dir,
      headY - 4,
      headX + 9 * dir,
      headY + 5
    );
    ctx.lineTo(headX + 3.8 * dir, headY + 9.5);
    ctx.bezierCurveTo(
      headX - 5 * dir,
      headY + 9,
      headX - 10 * dir,
      headY + 2,
      headX - 8 * dir,
      headY - 9
    );
  }
  ctx.closePath();

  const grad = ctx.createRadialGradient(headX + 2.5 * dir, headY - 3, 2, headX, headY, 12);
  grad.addColorStop(0, '#CBD5E1');
  grad.addColorStop(0.55, '#64748B');
  grad.addColorStop(1, '#1E293B');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = '#CBD5E1';
  ctx.stroke();
  ctx.restore();
}

function drawSculptedThreeQuarterTorso(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  shoulderX: number,
  shoulderY: number,
  elbowX: number,
  elbowY: number,
  roles: {
    pecs: 'primary' | 'secondary' | 'neutral';
    lats: 'primary' | 'secondary' | 'neutral';
    abs: 'primary' | 'secondary' | 'neutral';
    glutes: 'primary' | 'secondary' | 'neutral';
  },
  contraction: number,
  facing: 'right' | 'left' = 'right'
) {
  const dir = facing === 'right' ? 1 : -1;
  const c = Math.max(0, Math.min(1, contraction));
  const dx = shoulderX - hipX;
  const dy = shoulderY - hipY;

  const armDx = elbowX - shoulderX;
  const armDy = elbowY - shoulderY;
  const armLen = Math.max(1, Math.hypot(armDx, armDy));
  const humTrackX = shoulderX + (armDx / armLen) * 3.5;
  const humTrackY = shoulderY + (armDy / armLen) * 3.5;

  // Note: for Hip -> Shoulder (`dy < 0`, pointing UP), `+nx` (`+uy`) points LEFT (Back) and `-nx` points RIGHT (Chest)
  drawAnatomicalLimbSegment(ctx, hipX, hipY, shoulderX, shoulderY, {
    topRole: 'neutral', // Back/Lumbar side
    bottomRole: 'neutral', // Anterior Ribcage/Belly side
    topContraction: c * 0.4,
    bottomContraction: c * 0.4,
    topBaseBulge: facing === 'right' ? 12 : 14.5,
    bottomBaseBulge: facing === 'right' ? 14.5 : 12,
    topPeakPos: 0.62,
    bottomPeakPos: 0.65
  });

  // Serratus Anterior ribs
  ctx.save();
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.28)';
  ctx.lineWidth = 0.9;
  for (let s = 0; s < 3; s++) {
    const r = 0.44 + s * 0.11;
    const sx = hipX + dx * r + dir * 3;
    const sy = hipY + dy * r;
    ctx.beginPath();
    ctx.moveTo(sx - dir * 3, sy + 1.5);
    ctx.lineTo(sx + dir * 6, sy - 1.5);
    ctx.stroke();
  }
  ctx.restore();

  // Latissimus Dorsi (Back V-Wing)
  const latRole = roles.lats;
  const latSwell = latRole === 'primary' ? 1 + c * 0.14 : 1;
  ctx.save();
  if (latRole === 'primary') {
    ctx.shadowColor = `rgba(255, 107, 0, ${0.32 + c * 0.32})`;
    ctx.shadowBlur = 8;
  }
  const spineLowX = hipX - dir * 6.5 + dx * 0.25;
  const spineLowY = hipY + dy * 0.25;
  const spineHighX = shoulderX - dir * 9.5;
  const spineHighY = shoulderY + 5;

  ctx.beginPath();
  ctx.moveTo(spineLowX, spineLowY);
  ctx.bezierCurveTo(
    hipX - dir * (15 * latSwell) + dx * 0.54,
    hipY + dy * 0.54,
    shoulderX - dir * (16 * latSwell),
    shoulderY + 13,
    spineHighX,
    spineHighY
  );
  ctx.lineTo(humTrackX - dir * 2, humTrackY + 4);
  ctx.quadraticCurveTo(shoulderX, shoulderY + 15, spineLowX, spineLowY);
  ctx.closePath();

  const latGrad = ctx.createLinearGradient(spineLowX, spineLowY, humTrackX, humTrackY);
  if (latRole === 'primary') {
    latGrad.addColorStop(0, '#9A3412');
    latGrad.addColorStop(0.5, '#FF6B00');
    latGrad.addColorStop(1, '#FED7AA');
  } else if (latRole === 'secondary') {
    latGrad.addColorStop(0, '#78350F');
    latGrad.addColorStop(0.6, '#F59E0B');
    latGrad.addColorStop(1, '#FDE68A');
  } else {
    latGrad.addColorStop(0, '#1E293B');
    latGrad.addColorStop(0.6, '#475569');
    latGrad.addColorStop(1, '#64748B');
  }
  ctx.fillStyle = latGrad;
  ctx.fill();
  ctx.lineWidth = 1.05;
  ctx.strokeStyle = latRole === 'primary' ? '#FED7AA' : '#94A3B8';
  ctx.stroke();
  ctx.restore();

  // Pectoralis Major (Chest Fan Plate)
  const pecRole = roles.pecs;
  const pecSwell = pecRole === 'primary' ? 1 + c * 0.14 : 1;
  ctx.save();
  if (pecRole === 'primary') {
    ctx.shadowColor = `rgba(255, 90, 0, ${0.35 + c * 0.35})`;
    ctx.shadowBlur = 8;
  }
  const sternumTopX = shoulderX + dir * (13 * pecSwell);
  const sternumTopY = shoulderY + 2;
  const sternumBotX = hipX + dx * 0.6 + dir * (14 * pecSwell);
  const sternumBotY = hipY + dy * 0.6;

  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY + 2);
  ctx.quadraticCurveTo(shoulderX + dir * 7.5, shoulderY, sternumTopX, sternumTopY);
  ctx.quadraticCurveTo(
    sternumTopX + dir * (2.5 * pecSwell),
    (sternumTopY + sternumBotY) * 0.5,
    sternumBotX,
    sternumBotY
  );
  ctx.quadraticCurveTo(
    shoulderX + dir * 5.5,
    sternumBotY + 1,
    humTrackX + dir * 1.5,
    humTrackY + 3
  );
  ctx.closePath();

  const pecGrad = ctx.createLinearGradient(humTrackX, humTrackY, sternumTopX, sternumBotY);
  if (pecRole === 'primary') {
    pecGrad.addColorStop(0, '#FED7AA');
    pecGrad.addColorStop(0.45, '#FF6B00');
    pecGrad.addColorStop(1, '#991B1B');
  } else if (pecRole === 'secondary') {
    pecGrad.addColorStop(0, '#FDE68A');
    pecGrad.addColorStop(0.55, '#F59E0B');
    pecGrad.addColorStop(1, '#78350F');
  } else {
    pecGrad.addColorStop(0, '#94A3B8');
    pecGrad.addColorStop(0.5, '#64748B');
    pecGrad.addColorStop(1, '#334155');
  }
  ctx.fillStyle = pecGrad;
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = pecRole === 'primary' ? '#FFEDD5' : '#CBD5E1';
  ctx.stroke();

  ctx.strokeStyle =
    pecRole === 'primary' ? 'rgba(255,255,255,0.45)' : 'rgba(226,232,240,0.22)';
  ctx.lineWidth = 0.75;
  [0.25, 0.55, 0.82].forEach((r) => {
    ctx.beginPath();
    ctx.moveTo(humTrackX + dir * 1.5, humTrackY + 3);
    ctx.lineTo(
      sternumTopX * (1 - r) + sternumBotX * r,
      sternumTopY * (1 - r) + sternumBotY * r
    );
    ctx.stroke();
  });
  ctx.restore();

  // Rectus Abdominis (Abs)
  const absRole = roles.abs;
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const ratio = 0.22 + i * 0.125;
    const ax = hipX + dx * ratio + dir * 9;
    const ay = hipY + dy * ratio;
    ctx.beginPath();
    ctx.roundRect(ax - 3, ay - 2.6, 6, 5, 1.8);
    ctx.fillStyle =
      absRole === 'primary'
        ? '#FF6B00'
        : absRole === 'secondary'
        ? '#F59E0B'
        : '#475569';
    ctx.fill();
    ctx.lineWidth = 0.75;
    ctx.strokeStyle = absRole === 'primary' ? '#FED7AA' : '#94A3B8';
    ctx.stroke();
  }
  ctx.restore();

  // Gluteus Maximus & Medius
  const gluteRole = roles.glutes;
  const gluteSwell = gluteRole === 'primary' ? 1 + c * 0.13 : 1;
  ctx.save();
  if (gluteRole === 'primary') {
    ctx.shadowColor = `rgba(255, 107, 0, ${0.32 + c * 0.32})`;
    ctx.shadowBlur = 8;
  }
  ctx.beginPath();
  ctx.ellipse(
    hipX - dir * 5,
    hipY + 2,
    11 * gluteSwell,
    9.5 * gluteSwell,
    0.2 * dir,
    0,
    Math.PI * 2
  );
  const gluteGrad = ctx.createRadialGradient(
    hipX - dir * 6.5,
    hipY,
    2,
    hipX - dir * 5,
    hipY + 2,
    11.5 * gluteSwell
  );
  if (gluteRole === 'primary') {
    gluteGrad.addColorStop(0, '#FED7AA');
    gluteGrad.addColorStop(0.5, '#FF6B00');
    gluteGrad.addColorStop(1, '#9A3412');
  } else if (gluteRole === 'secondary') {
    gluteGrad.addColorStop(0, '#FDE68A');
    gluteGrad.addColorStop(0.6, '#F59E0B');
    gluteGrad.addColorStop(1, '#78350F');
  } else {
    gluteGrad.addColorStop(0, '#94A3B8');
    gluteGrad.addColorStop(0.6, '#475569');
    gluteGrad.addColorStop(1, '#1E293B');
  }
  ctx.fillStyle = gluteGrad;
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = gluteRole === 'primary' ? '#FED7AA' : '#94A3B8';
  ctx.stroke();
  ctx.restore();
}

function drawSculptedFrontOrBackTorso(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  bottomY: number,
  view: 'front' | 'back',
  activeZones: {
    pecs?: 'primary' | 'secondary' | 'neutral';
    lats?: 'primary' | 'secondary' | 'neutral';
    traps?: 'primary' | 'secondary' | 'neutral';
    abs?: 'primary' | 'secondary' | 'neutral';
    glutes?: 'primary' | 'secondary' | 'neutral';
  },
  contraction: number
) {
  const c = Math.max(0, Math.min(1, contraction));
  const h = bottomY - topY;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - 23, topY);
  ctx.lineTo(cx + 23, topY);
  ctx.bezierCurveTo(cx + 25, topY + h * 0.45, cx + 16, topY + h * 0.75, cx + 14, bottomY);
  ctx.lineTo(cx - 14, bottomY);
  ctx.bezierCurveTo(cx - 16, topY + h * 0.75, cx - 25, topY + h * 0.45, cx - 23, topY);
  ctx.closePath();

  const torsoGrad = ctx.createLinearGradient(cx - 23, topY, cx + 23, bottomY);
  torsoGrad.addColorStop(0, '#334155');
  torsoGrad.addColorStop(0.5, '#475569');
  torsoGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = torsoGrad;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#94A3B8';
  ctx.stroke();

  const latRole = activeZones.lats || 'neutral';
  const latWing = latRole === 'primary' ? 4.5 + c * 2.5 : 3;
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.moveTo(cx + side * 21.5, topY + 6);
    ctx.quadraticCurveTo(
      cx + side * (24.5 + latWing),
      topY + h * 0.38,
      cx + side * 15,
      topY + h * 0.78
    );
    ctx.closePath();
    ctx.fillStyle =
      latRole === 'primary'
        ? '#FF6B00'
        : latRole === 'secondary'
        ? '#F59E0B'
        : '#334155';
    ctx.fill();
    ctx.strokeStyle = latRole === 'primary' ? '#FED7AA' : '#64748B';
    ctx.stroke();
  });

  if (view === 'front') {
    const pecRole = activeZones.pecs || 'neutral';
    const pecSwell = pecRole === 'primary' ? 1 + c * 0.1 : 1;
    [-1, 1].forEach((side) => {
      ctx.save();
      if (pecRole === 'primary') {
        ctx.shadowColor = `rgba(255, 90, 0, ${0.32 + c * 0.32})`;
        ctx.shadowBlur = 7;
      }
      const outerX = cx + side * 21;
      ctx.beginPath();
      ctx.moveTo(cx + side * 1.5, topY + 4);
      ctx.lineTo(outerX, topY + 4);
      ctx.quadraticCurveTo(
        outerX + side * 1.5,
        topY + 21 * pecSwell,
        cx + side * 15,
        topY + 23.5 * pecSwell
      );
      ctx.lineTo(cx + side * 1.5, topY + 22 * pecSwell);
      ctx.closePath();

      const pecGrad = ctx.createRadialGradient(
        cx + side * 10,
        topY + 14,
        2,
        cx + side * 12,
        topY + 15,
        17
      );
      if (pecRole === 'primary') {
        pecGrad.addColorStop(0, '#FED7AA');
        pecGrad.addColorStop(0.5, '#FF6B00');
        pecGrad.addColorStop(1, '#991B1B');
      } else {
        pecGrad.addColorStop(0, '#94A3B8');
        pecGrad.addColorStop(1, '#475569');
      }
      ctx.fillStyle = pecGrad;
      ctx.fill();
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = pecRole === 'primary' ? '#FED7AA' : '#CBD5E1';
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 0.7;
      [10, 15, 20].forEach((py) => {
        ctx.beginPath();
        ctx.moveTo(cx + side * 2.5, topY + py);
        ctx.lineTo(outerX - side * 2, topY + 8);
        ctx.stroke();
      });
      ctx.restore();
    });

    const absRole = activeZones.abs || 'neutral';
    for (let row = 0; row < 3; row++) {
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.roundRect(
          cx + (side === -1 ? -10 : 2),
          topY + 28 + row * 8,
          8,
          6,
          1.8
        );
        ctx.fillStyle =
          absRole === 'primary'
            ? '#FF6B00'
            : absRole === 'secondary'
            ? '#F59E0B'
            : '#475569';
        ctx.fill();
        ctx.strokeStyle = absRole === 'primary' ? '#FED7AA' : '#94A3B8';
        ctx.lineWidth = 0.75;
        ctx.stroke();
      });
    }
  } else {
    const trapRole = activeZones.traps || activeZones.lats || 'neutral';
    const pinch = c * 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, topY - 2);
    ctx.lineTo(cx - (18 - pinch), topY + 10 + c * 1.5);
    ctx.lineTo(cx - (10 - pinch * 0.5), topY + 36);
    ctx.lineTo(cx, topY + 45);
    ctx.lineTo(cx + (10 - pinch * 0.5), topY + 36);
    ctx.lineTo(cx + (18 - pinch), topY + 10 + c * 1.5);
    ctx.closePath();
    ctx.fillStyle =
      trapRole === 'primary'
        ? '#FF6B00'
        : trapRole === 'secondary'
        ? '#F59E0B'
        : '#64748B';
    ctx.fill();
    ctx.strokeStyle = trapRole === 'primary' ? '#FED7AA' : '#CBD5E1';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  ctx.restore();
}

function drawThreeQuarterBench(
  ctx: CanvasRenderingContext2D,
  backTopX: number,
  backTopY: number,
  hingeX: number,
  hingeY: number,
  seatEndX: number,
  seatEndY: number
) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
  ctx.beginPath();
  ctx.ellipse((hingeX + seatEndX) * 0.5, 183, 44, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hingeX - 4, hingeY + 4);
  ctx.lineTo(hingeX - 14, 182);
  ctx.moveTo(seatEndX - 8, seatEndY + 4);
  ctx.lineTo(seatEndX - 2, 182);
  ctx.stroke();

  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 9;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(backTopX - 4, backTopY - 2.5);
  ctx.lineTo(hingeX - 4, hingeY - 2.5);
  ctx.lineTo(seatEndX - 4, seatEndY - 2.5);
  ctx.stroke();

  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(backTopX, backTopY);
  ctx.lineTo(hingeX, hingeY);
  ctx.lineTo(seatEndX, seatEndY);
  ctx.stroke();
  ctx.restore();
}

/**
 * Main Frame Renderer with 100% Anatomically Validated Joint Kinematics
 */
export function renderAnatomicalMuscleVideoFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  profile: VideoMotionProfile,
  elapsedSeconds: number,
  _primaryMuscles: MuscleZone[],
  _secondaryMuscles: MuscleZone[],
  primaryMuscleNames: string
) {
  const cycleDuration = 4.2;
  const phaseProgress = (elapsedSeconds % cycleDuration) / cycleDuration;
  const repNumber = (Math.floor(elapsedSeconds / cycleDuration) % 12) + 1;

  let t = 0;
  let phaseLabel = 'PHASE CONCENTRIQUE (EFFORT)';
  let phaseColor = '#FF6B00';

  if (phaseProgress < 0.36) {
    const norm = phaseProgress / 0.36;
    t = 0.5 - 0.5 * Math.cos(norm * Math.PI);
    phaseLabel = '1. CONCENTRIQUE CONTRÔLÉE (1.5S)';
    phaseColor = '#FF6B00';
  } else if (phaseProgress < 0.52) {
    t = 1;
    phaseLabel = '2. CONTRACTION ISOMÉTRIQUE (1S)';
    phaseColor = '#10B981';
  } else {
    const norm = (phaseProgress - 0.52) / 0.48;
    t = 0.5 + 0.5 * Math.cos(norm * Math.PI);
    phaseLabel = '3. EXCENTRIQUE FREINÉE (2S)';
    phaseColor = '#38BDF8';
  }

  // Studio background & 3D perspective floor
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#05080F');
  bgGrad.addColorStop(0.75, '#0B111E');
  bgGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  const horizonY = 148;
  const floorBottomY = 190;
  const vanishX = 155;

  ctx.save();
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.35)';
  ctx.lineWidth = 1;
  [152, 160, 170, 182].forEach((fy) => {
    ctx.beginPath();
    ctx.moveTo(8, fy);
    ctx.lineTo(304, fy);
    ctx.stroke();
  });
  for (let gx = -60; gx <= 360; gx += 42) {
    ctx.beginPath();
    ctx.moveTo(vanishX + (gx - vanishX) * 0.38, horizonY);
    ctx.lineTo(gx, floorBottomY);
    ctx.stroke();
  }
  ctx.restore();

  // Right-side 3D Basic-Fit Matrix Weight Stack Tower
  const stackX = 312;
  const stackY = 36;
  ctx.save();
  ctx.fillStyle = '#090D16';
  ctx.beginPath();
  ctx.moveTo(stackX, stackY + 4);
  ctx.lineTo(stackX - 7, stackY);
  ctx.lineTo(stackX - 7, stackY + 142);
  ctx.lineTo(stackX, stackY + 146);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(stackX, stackY, 96, 146, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FF6B00';
  ctx.font = 'bold 9px monospace';
  ctx.fillText('MATRIX BASIC-FIT', stackX + 8, stackY + 14);

  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(stackX + 24, stackY + 20);
  ctx.lineTo(stackX + 24, stackY + 120);
  ctx.moveTo(stackX + 72, stackY + 20);
  ctx.lineTo(stackX + 72, stackY + 120);
  ctx.stroke();

  const plateLift = t * 18;
  for (let p = 0; p < 6; p++) {
    const isLoadedPlate = p <= 3;
    const py = stackY + 44 + p * 12 - (isLoadedPlate ? plateLift : 0);
    ctx.fillStyle = isLoadedPlate ? (p === 3 ? '#FF6B00' : '#64748B') : '#1E293B';
    ctx.beginPath();
    ctx.roundRect(stackX + 12, py, 72, 8.5, 2);
    ctx.fill();
  }
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(stackX + 80, stackY + 44 + 3 * 12 - plateLift + 4, 3, 0, Math.PI * 2);
  ctx.fill();

  const recruitmentPct = Math.round(50 + t * 48);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 9px monospace';
  ctx.fillText(`EMG PIC: ${recruitmentPct}%`, stackX + 12, stackY + 137);
  ctx.restore();

  const farDX = -8;
  const farDY = -5;
  const farScale = 0.9;

  // =========================================================================
  // 1. CHEST PRESS, INCLINE PRESS & SHOULDER PRESS
  // =========================================================================
  if (
    profile === 'shoulder_press' ||
    profile === 'chest_press' ||
    profile === 'incline_press'
  ) {
    const isShoulder = profile === 'shoulder_press';
    const isIncline = profile === 'incline_press';

    const hipX = 122;
    const hipY = 136;
    const shoulderX = isShoulder ? 118 : isIncline ? 106 : 116;
    const shoulderY = isShoulder ? 82 : isIncline ? 86 : 82;

    // Seated legs with knee at (160, 134) and foot flat on floor at (166, 174)
    const kneeX = 160;
    const kneeY = 134;
    const ankleX = 166;
    const ankleY = 174;

    // Validated pressing hand trajectory (elbow always stays below/behind hand via bendSign = +1)
    const handX = isShoulder
      ? 128 - t * 2
      : isIncline
      ? 122 + t * 28
      : 128 + t * 34;
    const handY = isShoulder
      ? 72 - t * 34
      : isIncline
      ? 78 - t * 22
      : 90 - t * 4;

    const armIK = solveTwoBoneIK(
      shoulderX,
      shoulderY,
      handX,
      handY,
      BONE.HUMERUS,
      BONE.FOREARM,
      1
    );

    // Far-side Leg & Arm
    drawAnatomicalLimbSegment(ctx, hipX + farDX, hipY + farDY, kneeX + farDX, kneeY + farDY, {
      topRole: 'neutral',
      bottomRole: 'neutral',
      topContraction: 0.15,
      bottomContraction: 0.15,
      topBaseBulge: 9.5,
      bottomBaseBulge: 8,
      depthShade: 0.72,
      scale: farScale
    });
    drawAnatomicalLimbSegment(ctx, kneeX + farDX, kneeY + farDY, ankleX + farDX, ankleY + farDY, {
      topRole: 'neutral',
      bottomRole: 'neutral',
      topContraction: 0.15,
      bottomContraction: 0.15,
      topBaseBulge: 4.5,
      bottomBaseBulge: 7.5,
      depthShade: 0.72,
      scale: farScale
    });
    drawAnatomicalFoot(ctx, ankleX + farDX, ankleY + farDY, 0, farScale, 0.72);

    drawAnatomicalLimbSegment(
      ctx,
      shoulderX + farDX,
      shoulderY + farDY,
      armIK.jointX + farDX,
      armIK.jointY + farDY,
      {
        topRole: 'neutral',
        bottomRole: 'secondary',
        topContraction: (1 - t) * 0.2,
        bottomContraction: t,
        topBaseBulge: 7.5,
        bottomBaseBulge: 9,
        depthShade: 0.72,
        scale: farScale
      }
    );
    drawAnatomicalLimbSegment(
      ctx,
      armIK.jointX + farDX,
      armIK.jointY + farDY,
      armIK.endX + farDX,
      armIK.endY + farDY,
      {
        topRole: 'neutral',
        bottomRole: 'neutral',
        topContraction: t * 0.3,
        bottomContraction: t * 0.3,
        topBaseBulge: 5.8,
        bottomBaseBulge: 5,
        depthShade: 0.72,
        scale: farScale
      }
    );

    drawThreeQuarterBench(
      ctx,
      isShoulder ? 108 : isIncline ? 92 : 104,
      isShoulder ? 68 : isIncline ? 74 : 70,
      116,
      142,
      158,
      142
    );

    // Near-side Leg (top = Quads, bottom = Hamstrings/Calf)
    drawAnatomicalLimbSegment(ctx, hipX, hipY, kneeX, kneeY, {
      topRole: 'neutral',
      bottomRole: 'neutral',
      topContraction: 0.2,
      bottomContraction: 0.2,
      topBaseBulge: 10.2,
      bottomBaseBulge: 8.5
    });
    drawAnatomicalLimbSegment(ctx, kneeX, kneeY, ankleX, ankleY, {
      topRole: 'neutral',
      bottomRole: 'neutral',
      topContraction: 0.2,
      bottomContraction: 0.2,
      topBaseBulge: 4.8,
      bottomBaseBulge: 8,
      bottomPeakPos: 0.35
    });
    drawAnatomicalFoot(ctx, ankleX, ankleY, 0);

    // 3/4 Torso
    drawSculptedThreeQuarterTorso(
      ctx,
      hipX,
      hipY,
      shoulderX,
      shoulderY,
      armIK.jointX,
      armIK.jointY,
      {
        pecs: isShoulder ? 'secondary' : 'primary',
        lats: 'neutral',
        abs: 'neutral',
        glutes: 'neutral'
      },
      t,
      'right'
    );

    drawAnatomicalHeadAndNeck(
      ctx,
      shoulderX - 2,
      shoulderY - 20,
      shoulderX,
      shoulderY - 4,
      'right'
    );

    // Machine Lever Arm
    ctx.strokeStyle = '#FF6B00';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(isShoulder ? 88 : 148, 34);
    ctx.lineTo(armIK.endX, armIK.endY);
    ctx.stroke();

    // Near-side Arm (top = Biceps, bottom = Triceps horseshoe)
    const humerusAngle = Math.atan2(armIK.jointY - shoulderY, armIK.jointX - shoulderX);
    drawAnatomicalLimbSegment(ctx, shoulderX, shoulderY, armIK.jointX, armIK.jointY, {
      topRole: 'neutral',
      bottomRole: 'secondary',
      topContraction: (1 - t) * 0.2,
      bottomContraction: t,
      topBaseBulge: 7.8,
      bottomBaseBulge: 9.5,
      topPeakPos: 0.5,
      bottomPeakPos: 0.45
    });

    drawAnatomicalLimbSegment(ctx, armIK.jointX, armIK.jointY, armIK.endX, armIK.endY, {
      topRole: 'neutral',
      bottomRole: 'neutral',
      topContraction: t * 0.35,
      bottomContraction: t * 0.35,
      topBaseBulge: 6,
      bottomBaseBulge: 5,
      topPeakPos: 0.32
    });

    drawDeltoidCap(
      ctx,
      shoulderX + 1,
      shoulderY + 1,
      11.8,
      humerusAngle,
      isShoulder ? 'primary' : 'secondary',
      t
    );

    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.arc(armIK.endX, armIK.endY, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // =========================================================================
  // 2. PEC DECK, LATERAL RAISE & LAT PULLDOWN (FRONT/BACK BILATERAL VIEWS)
  // =========================================================================
  else if (
    profile === 'pec_deck' ||
    profile === 'lateral_raise' ||
    profile === 'lat_pulldown'
  ) {
    const isLatRaise = profile === 'lateral_raise';
    const isPulldown = profile === 'lat_pulldown';
    const cx = 148;
    const topY = 86;
    const bottomY = 142;

    ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
    ctx.beginPath();
    ctx.ellipse(cx, 183, 42, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Seated legs in front/back perspective
    [-1, 1].forEach((side) => {
      const hipX = cx + side * 12;
      const kneeX = cx + side * 20;
      const kneeY = 152;
      const ankleX = cx + side * 18;
      const ankleY = 178;
      drawAnatomicalLimbSegment(ctx, hipX, bottomY, kneeX, kneeY, {
        topRole: 'neutral',
        bottomRole: 'neutral',
        topContraction: 0.2,
        bottomContraction: 0.2,
        topBaseBulge: 8.5,
        bottomBaseBulge: 8.5
      });
      drawAnatomicalLimbSegment(ctx, kneeX, kneeY, ankleX, ankleY, {
        topRole: 'neutral',
        bottomRole: 'neutral',
        topContraction: 0.2,
        bottomContraction: 0.2,
        topBaseBulge: 5.8,
        bottomBaseBulge: 5.8
      });
    });

    drawSculptedFrontOrBackTorso(
      ctx,
      cx,
      topY,
      bottomY,
      isPulldown ? 'back' : 'front',
      {
        pecs: profile === 'pec_deck' ? 'primary' : 'neutral',
        lats: isPulldown ? 'primary' : 'neutral',
        traps: isPulldown ? 'secondary' : 'neutral'
      },
      t
    );

    drawAnatomicalHeadAndNeck(ctx, cx, topY - 19, cx, topY - 2, 'front');

    if (isPulldown) {
      // Explicit 3D-foreshortened Lat Pulldown trajectory:
      // Hands grip overhead bar (y: 38 -> 68), Elbows ALWAYS stay below hands (y: 64 -> 96) and drive into the ribs!
      const barY = 38 + t * 30;
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, 20);
      ctx.lineTo(cx, barY);
      ctx.stroke();

      ctx.strokeStyle = '#FF6B00';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 54, barY + 4);
      ctx.lineTo(cx - 38, barY);
      ctx.lineTo(cx + 38, barY);
      ctx.lineTo(cx + 54, barY + 4);
      ctx.stroke();

      [-1, 1].forEach((side) => {
        const shX = cx + side * 22;
        const shY = topY + 5 + t * 2;
        const hdX = cx + side * 42;
        const hdY = barY + 2;
        // Elbows are ALWAYS below the hands and pull down/inward toward the lats!
        const elX = cx + side * (40 - t * 7);
        const elY = hdY + 26;
        const humAngle = Math.atan2(elY - shY, elX - shX);

        drawAnatomicalLimbSegment(ctx, shX, shY, elX, elY, {
          topRole: 'secondary',
          bottomRole: 'secondary',
          topContraction: t,
          bottomContraction: t,
          topBaseBulge: 8.2,
          bottomBaseBulge: 7.8
        });
        drawAnatomicalLimbSegment(ctx, elX, elY, hdX, hdY, {
          topRole: 'secondary',
          bottomRole: 'neutral',
          topContraction: t,
          bottomContraction: 0.2,
          topBaseBulge: 5.8,
          bottomBaseBulge: 5
        });
        drawDeltoidCap(ctx, shX, shY, 10.8, humAngle, 'secondary', t);
      });
    } else if (isLatRaise) {
      // Strict Lateral Raise from 18° to 75° (stopping at horizontal shoulder level)
      const abductionAngle = 0.32 + t * 0.96;
      [-1, 1].forEach((side) => {
        const shX = cx + side * 22;
        const shY = topY + 6;
        const elX = shX + side * Math.sin(abductionAngle) * 26;
        const elY = shY + Math.cos(abductionAngle) * 26;
        const hdX = elX + side * Math.sin(abductionAngle + 0.1) * 22;
        const hdY = elY + Math.cos(abductionAngle + 0.1) * 22;
        const humAngle = Math.atan2(elY - shY, elX - shX);

        drawAnatomicalLimbSegment(ctx, shX, shY, elX, elY, {
          topRole: 'secondary',
          bottomRole: 'neutral',
          topContraction: t,
          bottomContraction: 0.2,
          topBaseBulge: 7.8,
          bottomBaseBulge: 7
        });
        drawAnatomicalLimbSegment(ctx, elX, elY, hdX, hdY, {
          topRole: 'neutral',
          bottomRole: 'neutral',
          topContraction: t * 0.4,
          bottomContraction: 0.2,
          topBaseBulge: 5.4,
          bottomBaseBulge: 4.6
        });
        drawDeltoidCap(ctx, shX, shY, 12, humAngle, 'primary', t);
      });
    } else {
      // Pec Deck Butterfly: Elbows at chest height, forearms upright against vertical pads, sweeping inward
      const elbowSpread = 34 - t * 20;
      const handSpread = 32 - t * 22;
      [-1, 1].forEach((side) => {
        const shX = cx + side * 22;
        const shY = topY + 7;
        const elX = cx + side * elbowSpread;
        const elY = topY + 14;
        const hdX = cx + side * handSpread;
        const hdY = topY - 4; // Forearms upright on the Pec Deck pads!
        const humAngle = Math.atan2(elY - shY, elX - shX);

        drawAnatomicalLimbSegment(ctx, shX, shY, elX, elY, {
          topRole: 'secondary',
          bottomRole: 'neutral',
          topContraction: t,
          bottomContraction: 0.2,
          topBaseBulge: 8,
          bottomBaseBulge: 7
        });
        drawAnatomicalLimbSegment(ctx, elX, elY, hdX, hdY, {
          topRole: 'neutral',
          bottomRole: 'neutral',
          topContraction: t * 0.4,
          bottomContraction: 0.2,
          topBaseBulge: 5.8,
          bottomBaseBulge: 4.8
        });
        drawDeltoidCap(ctx, shX, shY, 11.2, humAngle, 'secondary', t);
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(hdX, hdY, 4.2, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }
  // =========================================================================
  // 3. SEATED ROW & FACE PULL (TRUE ELBOW DRIVE BEHIND TORSO)
  // =========================================================================
  else if (profile === 'seated_row' || profile === 'face_pull') {
    const isFacePull = profile === 'face_pull';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(234, 36);
    ctx.lineTo(234, 182);
    ctx.stroke();

    const hipX = 114;
    const hipY = 144;
    const shoulderX = 113 - t * 2;
    const shoulderY = 86;

    // Seated row legs braced on footplate at (198, 162) with knees slightly bent at (156, 138)
    const kneeX = 156;
    const kneeY = 138;
    const ankleX = 196;
    const ankleY = 162;

    const cableY = isFacePull ? 74 : 108;
    // Hand pulls from (154) to ribs/chin (120), while Elbow drives from (132) to BEHIND back (96)!
    const handX = 154 - t * 32;
    const handY = isFacePull ? 74 : 106;
    const elbowX = 132 - t * 35;
    const elbowY = isFacePull ? 82 : 108;

    drawAnatomicalLimbSegment(ctx, hipX + farDX, hipY + farDY, kneeX + farDX, kneeY + farDY, {
      topRole: 'neutral',
      bottomRole: 'neutral',
      topContraction: 0.2,
      bottomContraction: 0.2,
      topBaseBulge: 9.5,
      bottomBaseBulge: 8,
      depthShade: 0.72,
      scale: farScale
    });
    drawAnatomicalLimbSegment(ctx, kneeX + farDX, kneeY + farDY, ankleX + farDX, ankleY + farDY, {
      topRole: 'neutral',
      bottomRole: 'neutral',
      topContraction: 0.2,
      bottomContraction: 0.2,
      topBaseBulge: 4.8,
      bottomBaseBulge: 7.5,
      depthShade: 0.72,
      scale: farScale
    });

    drawThreeQuarterBench(ctx, 100, 146, 108, 148, 148, 148);

    drawAnatomicalLimbSegment(ctx, hipX, hipY, kneeX, kneeY, {
      topRole: 'neutral',
      bottomRole: 'neutral',
      topContraction: 0.2,
      bottomContraction: 0.2,
      topBaseBulge: 10.2,
      bottomBaseBulge: 8.5
    });
    drawAnatomicalLimbSegment(ctx, kneeX, kneeY, ankleX, ankleY, {
      topRole: 'neutral',
      bottomRole: 'neutral',
      topContraction: 0.2,
      bottomContraction: 0.2,
      topBaseBulge: 5,
      bottomBaseBulge: 7.8
    });
    drawAnatomicalFoot(ctx, ankleX, ankleY, -0.5);

    drawSculptedThreeQuarterTorso(
      ctx,
      hipX,
      hipY,
      shoulderX,
      shoulderY,
      elbowX,
      elbowY,
      {
        pecs: 'neutral',
        lats: 'primary',
        abs: 'secondary',
        glutes: 'neutral'
      },
      t,
      'right'
    );

    drawAnatomicalHeadAndNeck(
      ctx,
      shoulderX,
      shoulderY - 20,
      shoulderX,
      shoulderY - 4,
      'right'
    );

    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(234, cableY);
    ctx.lineTo(handX, handY);
    ctx.stroke();

    const humAngle = Math.atan2(elbowY - shoulderY, elbowX - shoulderX);
    drawAnatomicalLimbSegment(ctx, shoulderX, shoulderY, elbowX, elbowY, {
      topRole: 'secondary',
      bottomRole: 'neutral',
      topContraction: t,
      bottomContraction: (1 - t) * 0.15,
      topBaseBulge: 8.8,
      bottomBaseBulge: 7.5,
      topPeakPos: 0.5
    });
    drawAnatomicalLimbSegment(ctx, elbowX, elbowY, handX, handY, {
      topRole: 'secondary',
      bottomRole: 'neutral',
      topContraction: t,
      bottomContraction: 0.2,
      topBaseBulge: 6.2,
      bottomBaseBulge: 5,
      topPeakPos: 0.3
    });

    drawDeltoidCap(
      ctx,
      shoulderX,
      shoulderY + 1,
      11.8,
      humAngle,
      isFacePull ? 'primary' : 'secondary',
      t
    );
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.arc(handX, handY, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // =========================================================================
  // 4. STANDING BICEPS CURL & TRICEPS PUSHDOWN (UPRIGHT PROPORTIONS, FIXED ELBOW)
  // =========================================================================
  else if (profile === 'triceps_pushdown' || profile === 'biceps_curl') {
    const isTriceps = profile === 'triceps_pushdown';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(206, 34);
    ctx.lineTo(206, 182);
    ctx.stroke();

    // True upright standing proportions (Hip at y=104, Knee at y=140, Ankle at y=176, Shoulder at y=54)
    const hipX = 120;
    const hipY = 104;
    const kneeX = 124;
    const kneeY = 140;
    const ankleX = 120;
    const ankleY = 176;
    const shoulderX = 122;
    const shoulderY = 54;

    ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
    ctx.beginPath();
    ctx.ellipse(122, 182, 32, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Elbow pinned at the side of the torso
    const elbowX = shoulderX + 3;
    const elbowY = shoulderY + 30;
    // Forearm hinges cleanly in front of the body (+X):
    // Triceps pushdown: from -18° (-0.32 rad) down to +64° (+1.12 rad)
    // Biceps curl: from +62° (+1.08 rad) up to -22° (-0.38 rad)
    const forearmAngle = isTriceps ? -0.32 + t * 1.44 : 1.08 - t * 1.46;
    const handX = elbowX + Math.cos(forearmAngle) * BONE.FOREARM;
    const handY = elbowY + Math.sin(forearmAngle) * BONE.FOREARM;

    // Far-side Standing Leg
    drawAnatomicalLimbSegment(ctx, hipX + farDX, hipY + farDY, kneeX + farDX, kneeY + farDY, {
      topRole: 'neutral',
      bottomRole: 'neutral',
      topContraction: 0.2,
      bottomContraction: 0.2,
      topBaseBulge: 9.8,
      bottomBaseBulge: 8.2,
      depthShade: 0.72,
      scale: farScale
    });
    drawAnatomicalLimbSegment(ctx, kneeX + farDX, kneeY + farDY, ankleX + farDX, ankleY + farDY, {
      topRole: 'neutral',
      bottomRole: 'neutral',
      topContraction: 0.2,
      bottomContraction: 0.2,
      topBaseBulge: 4.8,
      bottomBaseBulge: 7.5,
      depthShade: 0.72,
      scale: farScale
    });
    drawAnatomicalFoot(ctx, ankleX + farDX, ankleY + farDY, 0, farScale, 0.72);

    // Near-side Standing Leg (Quads in front +nx, Hamstrings/Calf in back -nx)
    drawAnatomicalLimbSegment(ctx, hipX, hipY, kneeX, kneeY, {
      topRole: 'neutral',
      bottomRole: 'neutral',
      topContraction: 0.2,
      bottomContraction: 0.2,
      topBaseBulge: 10.5,
      bottomBaseBulge: 8.8
    });
    drawAnatomicalLimbSegment(ctx, kneeX, kneeY, ankleX, ankleY, {
      topRole: 'neutral',
      bottomRole: 'neutral',
      topContraction: 0.2,
      bottomContraction: 0.2,
      topBaseBulge: 5,
      bottomBaseBulge: 8,
      bottomPeakPos: 0.35
    });
    drawAnatomicalFoot(ctx, ankleX, ankleY, 0);

    drawSculptedThreeQuarterTorso(
      ctx,
      hipX,
      hipY,
      shoulderX,
      shoulderY,
      elbowX,
      elbowY,
      {
        pecs: 'neutral',
        lats: 'neutral',
        abs: 'secondary',
        glutes: 'neutral'
      },
      t,
      'right'
    );

    drawAnatomicalHeadAndNeck(
      ctx,
      shoulderX + 2,
      shoulderY - 19,
      shoulderX,
      shoulderY - 4,
      'right'
    );

    // Cable attachment
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(206, isTriceps ? 36 : 176);
    ctx.lineTo(handX, handY);
    ctx.stroke();

    // Near-side Upper Arm: Biceps is on ANTERIOR (+nx = topRole), Triceps is on POSTERIOR (-nx = bottomRole)!
    const humAngle = Math.atan2(elbowY - shoulderY, elbowX - shoulderX);
    drawAnatomicalLimbSegment(ctx, shoulderX + 1, shoulderY + 2, elbowX, elbowY, {
      topRole: isTriceps ? 'neutral' : 'primary',
      bottomRole: isTriceps ? 'primary' : 'neutral',
      topContraction: isTriceps ? (1 - t) * 0.2 : t,
      bottomContraction: isTriceps ? t : (1 - t) * 0.2,
      topBaseBulge: isTriceps ? 7.8 : 10.2,
      bottomBaseBulge: isTriceps ? 10.4 : 7.8,
      topPeakPos: 0.52,
      bottomPeakPos: 0.46
    });

    drawAnatomicalLimbSegment(ctx, elbowX, elbowY, handX, handY, {
      topRole: 'secondary',
      bottomRole: 'neutral',
      topContraction: t,
      bottomContraction: 0.2,
      topBaseBulge: 6.4,
      bottomBaseBulge: 4.8,
      topPeakPos: 0.3
    });

    drawDeltoidCap(ctx, shoulderX + 1, shoulderY + 1, 11.2, humAngle, 'neutral', t);
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.arc(handX, handY, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // =========================================================================
  // 5. SEATED LEG CURL & LEG EXTENSION (QUADS ON TOP, HAMSTRINGS/CALF ON BOTTOM)
  // =========================================================================
  else if (profile === 'leg_curl' || profile === 'leg_extension') {
    const isCurl = profile === 'leg_curl';

    const hipX = 118;
    const hipY = 134;
    const shoulderX = 104;
    const shoulderY = 82;
    const kneeX = hipX + BONE.FEMUR;
    const kneeY = 134;

    // Leg Curl: starts nearly extended (+0.20 rad) and curls down/under (+1.22 rad)
    // Leg Extension: starts hanging down (+1.28 rad) and extends up to nearly horizontal (+0.16 rad)
    const legAngle = isCurl ? 0.2 + t * 1.02 : 1.28 - t * 1.12;
    const ankleX = kneeX + Math.cos(legAngle) * BONE.TIBIA;
    const ankleY = kneeY + Math.sin(legAngle) * BONE.TIBIA;

    drawAnatomicalLimbSegment(ctx, hipX + farDX, hipY + farDY, kneeX + farDX, kneeY + farDY, {
      topRole: isCurl ? 'neutral' : 'primary',
      bottomRole: isCurl ? 'primary' : 'neutral',
      topContraction: isCurl ? 0.2 : t,
      bottomContraction: isCurl ? t : 0.2,
      topBaseBulge: isCurl ? 9.5 : 12.2,
      bottomBaseBulge: isCurl ? 11.8 : 8.5,
      depthShade: 0.72,
      scale: farScale
    });
    drawAnatomicalLimbSegment(ctx, kneeX + farDX, kneeY + farDY, ankleX + farDX, ankleY + farDY, {
      topRole: 'neutral',
      bottomRole: isCurl ? 'secondary' : 'neutral',
      topContraction: 0.2,
      bottomContraction: t,
      topBaseBulge: 4.8,
      bottomBaseBulge: 8.2,
      depthShade: 0.72,
      scale: farScale
    });

    drawThreeQuarterBench(ctx, 96, 78, 114, 142, 160, 142);

    drawSculptedThreeQuarterTorso(
      ctx,
      hipX,
      hipY,
      shoulderX,
      shoulderY,
      shoulderX + 16,
      shoulderY + 26,
      {
        pecs: 'neutral',
        lats: 'neutral',
        abs: 'secondary',
        glutes: isCurl ? 'secondary' : 'neutral'
      },
      t,
      'right'
    );

    drawAnatomicalHeadAndNeck(
      ctx,
      shoulderX,
      shoulderY - 19,
      shoulderX,
      shoulderY - 4,
      'right'
    );

    // Near-side Thigh: topRole = Quads (ON TOP of thigh!), bottomRole = Hamstrings (UNDERNEATH thigh!)
    drawAnatomicalLimbSegment(ctx, hipX, hipY, kneeX, kneeY, {
      topRole: isCurl ? 'neutral' : 'primary',
      bottomRole: isCurl ? 'primary' : 'neutral',
      topContraction: isCurl ? 0.2 : t,
      bottomContraction: isCurl ? t : 0.2,
      topBaseBulge: isCurl ? 10 : 12.8,
      bottomBaseBulge: isCurl ? 12.2 : 9,
      topPeakPos: 0.54,
      bottomPeakPos: 0.5
    });

    // Near-side Lower Leg: topRole = Shin (front), bottomRole = Calf (back!)
    drawAnatomicalLimbSegment(ctx, kneeX, kneeY, ankleX, ankleY, {
      topRole: 'neutral',
      bottomRole: isCurl ? 'secondary' : 'neutral',
      topContraction: 0.2,
      bottomContraction: t,
      topBaseBulge: 4.8,
      bottomBaseBulge: 8.8,
      bottomPeakPos: 0.34
    });
    drawAnatomicalFoot(ctx, ankleX, ankleY, legAngle - Math.PI / 2);

    if (isCurl) {
      ctx.fillStyle = '#FF6B00';
      ctx.beginPath();
      ctx.roundRect(144, 116, 15, 6.5, 3);
      ctx.fill();
    }
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.arc(ankleX, ankleY, 4.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // =========================================================================
  // 6. LEG PRESS & CALF RAISE (TRUE KNEE EXTENSION VS ANKLE PLANTARFLEXION)
  // =========================================================================
  else if (profile === 'leg_press' || profile === 'calf_raise') {
    const isCalf = profile === 'calf_raise';

    const hipX = 112;
    const hipY = 144;
    const shoulderX = 92;
    const shoulderY = 92;

    // On Calf Raise, the legs stay extended and only the ankle plantarflexes; on Leg Press, the sled travels 22px
    const footX = isCalf ? 182 : 162 + t * 22;
    const footY = 130;

    const legIK = solveTwoBoneIK(
      hipX,
      hipY,
      footX,
      footY,
      BONE.FEMUR,
      BONE.TIBIA,
      -1
    );

    drawAnatomicalLimbSegment(
      ctx,
      hipX + farDX,
      hipY + farDY,
      legIK.jointX + farDX,
      legIK.jointY + farDY,
      {
        topRole: isCalf ? 'neutral' : 'primary',
        bottomRole: isCalf ? 'neutral' : 'secondary',
        topContraction: t,
        bottomContraction: t,
        topBaseBulge: 11.2,
        bottomBaseBulge: 9,
        depthShade: 0.72,
        scale: farScale
      }
    );
    drawAnatomicalLimbSegment(
      ctx,
      legIK.jointX + farDX,
      legIK.jointY + farDY,
      legIK.endX + farDX,
      legIK.endY + farDY,
      {
        topRole: 'neutral',
        bottomRole: isCalf ? 'primary' : 'secondary',
        topContraction: 0.2,
        bottomContraction: t,
        topBaseBulge: 4.8,
        bottomBaseBulge: isCalf ? 10 : 8.2,
        depthShade: 0.72,
        scale: farScale
      }
    );

    drawThreeQuarterBench(ctx, 84, 96, 106, 152, 138, 152);

    drawSculptedThreeQuarterTorso(
      ctx,
      hipX,
      hipY,
      shoulderX,
      shoulderY,
      shoulderX + 18,
      shoulderY + 24,
      {
        pecs: 'neutral',
        lats: 'neutral',
        abs: 'secondary',
        glutes: isCalf ? 'neutral' : 'primary'
      },
      t,
      'right'
    );

    drawAnatomicalHeadAndNeck(
      ctx,
      shoulderX - 2,
      shoulderY - 19,
      shoulderX,
      shoulderY - 4,
      'right'
    );

    drawAnatomicalLimbSegment(ctx, hipX, hipY, legIK.jointX, legIK.jointY, {
      topRole: isCalf ? 'neutral' : 'primary',
      bottomRole: isCalf ? 'neutral' : 'secondary',
      topContraction: t,
      bottomContraction: t * 0.6,
      topBaseBulge: 12,
      bottomBaseBulge: 9.5,
      topPeakPos: 0.55
    });

    drawAnatomicalLimbSegment(ctx, legIK.jointX, legIK.jointY, legIK.endX, legIK.endY, {
      topRole: 'neutral',
      bottomRole: isCalf ? 'primary' : 'secondary',
      topContraction: 0.2,
      bottomContraction: t,
      topBaseBulge: 5,
      bottomBaseBulge: isCalf ? 10.8 : 8.5,
      bottomPeakPos: 0.34
    });

    const footAngle = -Math.PI / 2 + (isCalf ? t * 0.32 : 0);
    drawAnatomicalFoot(ctx, legIK.endX, legIK.endY, footAngle);

    const sledPlateX = legIK.endX + 8 + (isCalf ? t * 5 : 0);
    ctx.strokeStyle = '#FF6B00';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(sledPlateX, 98);
    ctx.lineTo(sledPlateX, 162);
    ctx.stroke();
  }
  // =========================================================================
  // 7. ABS CIRCUIT (ROMAN CHAIR KNEE RAISE IN 3/4 SIDE VIEW)
  // =========================================================================
  else if (profile === 'abs_circuit') {
    // Vertical Roman Chair Frame
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(104, 38);
    ctx.lineTo(104, 182);
    ctx.moveTo(104, 88);
    ctx.lineTo(138, 88);
    ctx.stroke();

    const hipX = 120;
    const hipY = 108;
    const shoulderX = 118;
    const shoulderY = 58;

    // Knees lift smoothly forward and up toward the chest while calves hang below knees
    const hipFlexAngle = 1.15 - t * 0.95; // from +66° down-forward to +11° high knee tuck
    const kneeX = hipX + Math.cos(hipFlexAngle) * (BONE.FEMUR * 0.9);
    const kneeY = hipY + Math.sin(hipFlexAngle) * (BONE.FEMUR * 0.9);
    const ankleX = kneeX - 4;
    const ankleY = kneeY + BONE.TIBIA * 0.88;

    drawAnatomicalLimbSegment(ctx, hipX + farDX, hipY + farDY, kneeX + farDX, kneeY + farDY, {
      topRole: 'secondary',
      bottomRole: 'neutral',
      topContraction: t,
      bottomContraction: 0.2,
      topBaseBulge: 9.5,
      bottomBaseBulge: 8,
      depthShade: 0.72,
      scale: farScale
    });
    drawAnatomicalLimbSegment(ctx, kneeX + farDX, kneeY + farDY, ankleX + farDX, ankleY + farDY, {
      topRole: 'neutral',
      bottomRole: 'neutral',
      topContraction: 0.2,
      bottomContraction: 0.2,
      topBaseBulge: 4.5,
      bottomBaseBulge: 7.5,
      depthShade: 0.72,
      scale: farScale
    });

    drawSculptedThreeQuarterTorso(
      ctx,
      hipX,
      hipY,
      shoulderX,
      shoulderY,
      124,
      86,
      {
        pecs: 'neutral',
        lats: 'neutral',
        abs: 'primary',
        glutes: 'neutral'
      },
      t,
      'right'
    );

    drawAnatomicalHeadAndNeck(
      ctx,
      shoulderX + 2,
      shoulderY - 19,
      shoulderX,
      shoulderY - 4,
      'right'
    );

    drawAnatomicalLimbSegment(ctx, hipX, hipY, kneeX, kneeY, {
      topRole: 'secondary',
      bottomRole: 'neutral',
      topContraction: t,
      bottomContraction: 0.2,
      topBaseBulge: 10.5,
      bottomBaseBulge: 8.5
    });
    drawAnatomicalLimbSegment(ctx, kneeX, kneeY, ankleX, ankleY, {
      topRole: 'neutral',
      bottomRole: 'neutral',
      topContraction: 0.2,
      bottomContraction: 0.2,
      topBaseBulge: 4.8,
      bottomBaseBulge: 7.8
    });
    drawAnatomicalFoot(ctx, ankleX, ankleY, 0.2);
  }
  // =========================================================================
  // 8. HIP ABDUCTOR MACHINE (SEATED FRONT VIEW)
  // =========================================================================
  else {
    const cx = 148;
    const topY = 84;
    const bottomY = 140;

    drawSculptedFrontOrBackTorso(
      ctx,
      cx,
      topY,
      bottomY,
      'front',
      {
        abs: 'secondary',
        glutes: 'primary'
      },
      t
    );
    drawAnatomicalHeadAndNeck(ctx, cx, topY - 19, cx, topY - 2, 'front');

    const kneeSpread = 15 + t * 14;
    [-1, 1].forEach((side) => {
      const hipX = cx + side * 12;
      const kneeX = cx + side * kneeSpread;
      const kneeY = 152;
      const ankleX = cx + side * (13 + t * 8);
      const ankleY = 178;

      drawAnatomicalLimbSegment(ctx, hipX, bottomY, kneeX, kneeY, {
        topRole: 'primary',
        bottomRole: 'secondary',
        topContraction: t,
        bottomContraction: t,
        topBaseBulge: 9.5,
        bottomBaseBulge: 8.5
      });
      drawAnatomicalLimbSegment(ctx, kneeX, kneeY, ankleX, ankleY, {
        topRole: 'neutral',
        bottomRole: 'neutral',
        topContraction: 0.2,
        bottomContraction: 0.2,
        topBaseBulge: 5.5,
        bottomBaseBulge: 5.5
      });
    });
  }

  // Top HUD Overlay (properly sized inside 420x210 viewport)
  const hudWidth = Math.min(280, width - 20);
  ctx.fillStyle = 'rgba(11, 15, 23, 0.86)';
  ctx.fillRect(10, 8, hudWidth, 24);
  ctx.fillStyle = phaseColor;
  ctx.beginPath();
  ctx.arc(21, 20, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 10px monospace';
  ctx.fillText(`${phaseLabel} · REP #${repNumber}`, 31, 23);

  // Active Muscle Indication Bar (clean legible sizing, never clipped)
  const barWidth = Math.min(280, width - 20);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(10, height - 42, barWidth, 20);
  ctx.fillStyle = '#FF9F0A';
  ctx.font = 'bold 10px -apple-system, BlinkMacSystemFont, sans-serif';
  const maxMuscleChars = 34;
  const muscleSummary =
    primaryMuscleNames.length > maxMuscleChars
      ? `${primaryMuscleNames.slice(0, maxMuscleChars - 1)}…`
      : primaryMuscleNames;
  ctx.fillText(`MUSCLES : ${muscleSummary}`, 16, height - 29);

  // Bottom progress bar
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(10, height - 16, barWidth, 6);
  ctx.fillStyle = phaseColor;
  ctx.fillRect(10, height - 16, barWidth * t, 6);
}
