export type LoadUnit = 'kg' | 'kg/côté' | 'kg/main' | 'lbs' | 'poids du corps';

export type MuscleZone =
  | 'pecs-mid'
  | 'pecs-upper'
  | 'delts-front'
  | 'delts-side'
  | 'delts-rear'
  | 'lats'
  | 'mid-back'
  | 'biceps'
  | 'triceps'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'abs'
  | 'abductors';

export interface BenchmarkReference {
  id: string;
  muscleGroup: 'Pectoraux' | 'Dos' | 'Épaules' | 'Jambes (Ischios)' | 'Jambes (Quads)' | 'Jambes (Global)' | 'Bras';
  exerciseName: string;
  oldBenchmark: string;
  oldNumericWeight: number;
  newTarget: string;
  newNumericWeight: number;
  unit: LoadUnit;
  targetFormat: string;
  setsCount: number;
  targetRepsMin: number;
  targetRepsMax: number;
  primaryMuscles: MuscleZone[];
  secondaryMuscles: MuscleZone[];
  safetyCue: string;
  equipmentType: 'Machine Matrix Basic-Fit' | 'Pure Strength à disques' | 'Smith Machine Basic-Fit' | 'Haltères Basic-Fit' | 'Tour Poulie Basic-Fit';
}

export interface ExerciseVariant {
  variantId: string;
  benchmarkId: string;
  name: string;
  isOptimalDefault?: boolean;
  badgeLabel: string;
  equipmentType: 'Machine Matrix Basic-Fit' | 'Pure Strength à disques' | 'Smith Machine Basic-Fit' | 'Haltères Basic-Fit' | 'Tour Poulie Basic-Fit' | 'Chaise Romaine Basic-Fit';
  oldBenchmarkText: string;
  targetLoadText: string;
  defaultWeight: number;
  unit: LoadUnit;
  setsCount: number;
  repsRangeText: string;
  defaultReps: number;
  primaryMuscles: MuscleZone[];
  secondaryMuscles: MuscleZone[];
  jointProtectionNote: string;
  setupTip: string;
  recommendedRestSeconds: number;
}

export interface WorkoutExerciseSlot {
  slotId: string;
  orderNumber: number;
  slotTitle: string;
  coachContextNote?: string;
  variants: ExerciseVariant[];
}

export interface WorkoutDayPlan {
  dayId: string;
  dayNumber: number;
  weekdayName: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  isRestDay: boolean;
  focusTags: string[];
  estimatedMinutes: number;
  jointFocusSummary: string;
  slots: WorkoutExerciseSlot[];
}

export interface ProgramOption {
  id: 'pplul' | 'ulul';
  code: string;
  name: string;
  daysPerWeek: number;
  tagline: string;
  coachVerdict: string;
  pros: string[];
  scheduleSummary: string;
  days: WorkoutDayPlan[];
}

export const ATHLETE_PROFILE = {
  height: '1,78 m',
  weight: '~67 kg',
  objective: 'Hypertrophie & Surcharge Progressive (+1 cran Basic-Fit)',
  repRange: '8 à 12 répétitions contrôlées',
  jointPriorities: [
    'Genou gauche : Toujours commencer par le Leg Curl Matrix en n°1 pour stabiliser le genou ; pieds hauts et larges sur la Presse Horizontale Matrix.',
    'Épaule : Chauffer en n°1 sur la Shoulder Press Basic-Fit (prises neutres ou plan scapulaire) avant les développés lourds.',
    'Équipement Basic-Fit : Crans Matrix (59 → 64/66 kg, 86 → 91/93 kg, +poids additionnel 2,3 kg) et poulie US en lbs (45 lbs = 9e cran).'
  ]
};

export const BENCHMARK_REFERENCES: BenchmarkReference[] = [
  {
    id: 'bench-chest-press-machine',
    muscleGroup: 'Pectoraux',
    exerciseName: 'Chest Press (Machine Matrix Basic-Fit)',
    oldBenchmark: '59 kg',
    oldNumericWeight: 59,
    newTarget: '64 kg',
    newNumericWeight: 64,
    unit: 'kg',
    targetFormat: '3 x 8-10 reps',
    setsCount: 3,
    targetRepsMin: 8,
    targetRepsMax: 10,
    primaryMuscles: ['pecs-mid'],
    secondaryMuscles: ['delts-front', 'triceps'],
    safetyCue: '',
    equipmentType: 'Machine Matrix Basic-Fit'
  },
  {
    id: 'bench-chest-press-plate',
    muscleGroup: 'Pectoraux',
    exerciseName: 'Chest Press Convergente (À disques Basic-Fit)',
    oldBenchmark: '25 kg / côté',
    oldNumericWeight: 25,
    newTarget: '27,5 kg / côté',
    newNumericWeight: 27.5,
    unit: 'kg/côté',
    targetFormat: '3 x 8-10 reps',
    setsCount: 3,
    targetRepsMin: 8,
    targetRepsMax: 10,
    primaryMuscles: ['pecs-mid'],
    secondaryMuscles: ['delts-front', 'triceps'],
    safetyCue: 'Machine Pure Strength / Magnum orange : 1 disque de 20 kg + 5 kg + 2,5 kg par côté.',
    equipmentType: 'Pure Strength à disques'
  },
  {
    id: 'bench-incline-smith',
    muscleGroup: 'Pectoraux',
    exerciseName: 'Développé Incliné (Smith Machine Basic-Fit)',
    oldBenchmark: '20 kg / côté',
    oldNumericWeight: 20,
    newTarget: '22,5 kg / côté',
    newNumericWeight: 22.5,
    unit: 'kg/côté',
    targetFormat: '3 x 8-10 reps',
    setsCount: 3,
    targetRepsMin: 8,
    targetRepsMax: 10,
    primaryMuscles: ['pecs-upper'],
    secondaryMuscles: ['delts-front', 'triceps'],
    safetyCue: 'Banc Basic-Fit au cran 30° (pas 45°), crochets de sécurité réglés sous le niveau de la poitrine.',
    equipmentType: 'Smith Machine Basic-Fit'
  },
  {
    id: 'bench-db-press',
    muscleGroup: 'Pectoraux',
    exerciseName: 'Développé Haltères (Zone Poids Libres)',
    oldBenchmark: '20 kg / main',
    oldNumericWeight: 20,
    newTarget: '22 kg / main',
    newNumericWeight: 22,
    unit: 'kg/main',
    targetFormat: '3 x 8-10 reps',
    setsCount: 3,
    targetRepsMin: 8,
    targetRepsMax: 10,
    primaryMuscles: ['pecs-mid', 'pecs-upper'],
    secondaryMuscles: ['delts-front', 'triceps'],
    safetyCue: 'Haltères octogonaux Basic-Fit de 22 kg : poignets à 30° pour libérer l’épaule.',
    equipmentType: 'Haltères Basic-Fit'
  },
  {
    id: 'bench-pec-deck',
    muscleGroup: 'Pectoraux',
    exerciseName: 'Pec Deck / Butterfly (Matrix Basic-Fit)',
    oldBenchmark: '86 kg',
    oldNumericWeight: 86,
    newTarget: '91 kg',
    newNumericWeight: 91,
    unit: 'kg',
    targetFormat: '3 x 10-12 reps',
    setsCount: 3,
    targetRepsMin: 10,
    targetRepsMax: 12,
    primaryMuscles: ['pecs-mid'],
    secondaryMuscles: ['delts-front'],
    safetyCue: '',
    equipmentType: 'Machine Matrix Basic-Fit'
  },
  {
    id: 'bench-lat-pulldown',
    muscleGroup: 'Dos',
    exerciseName: 'Tirage Vertical (Poulie Haute Matrix)',
    oldBenchmark: '52 kg',
    oldNumericWeight: 52,
    newTarget: '59 kg',
    newNumericWeight: 59,
    unit: 'kg',
    targetFormat: '3 x 8-10 reps',
    setsCount: 3,
    targetRepsMin: 8,
    targetRepsMax: 10,
    primaryMuscles: ['lats'],
    secondaryMuscles: ['biceps', 'mid-back'],
    safetyCue: '',
    equipmentType: 'Machine Matrix Basic-Fit'
  },
  {
    id: 'bench-seated-row',
    muscleGroup: 'Dos',
    exerciseName: 'Rowing Assis (Poulie Basse Matrix Basic-Fit)',
    oldBenchmark: '52 kg',
    oldNumericWeight: 52,
    newTarget: '59 kg',
    newNumericWeight: 59,
    unit: 'kg',
    targetFormat: '3 x 8-10 reps',
    setsCount: 3,
    targetRepsMin: 8,
    targetRepsMax: 10,
    primaryMuscles: ['mid-back', 'lats'],
    secondaryMuscles: ['biceps', 'delts-rear'],
    safetyCue: '',
    equipmentType: 'Machine Matrix Basic-Fit'
  },
  {
    id: 'bench-shoulder-press-plate',
    muscleGroup: 'Épaules',
    exerciseName: 'Shoulder Press Convergente (À disques Basic-Fit)',
    oldBenchmark: '20-22,5 kg / côté',
    oldNumericWeight: 21,
    newTarget: '22,5 - 25 kg / côté',
    newNumericWeight: 22.5,
    unit: 'kg/côté',
    targetFormat: '3 x 8-10 reps',
    setsCount: 3,
    targetRepsMin: 8,
    targetRepsMax: 10,
    primaryMuscles: ['delts-front', 'delts-side'],
    secondaryMuscles: ['triceps'],
    safetyCue: 'Machine Shoulder Press à disques Basic-Fit : utilise les poignées neutres ou avancées, coudes toujours sous les poignets.',
    equipmentType: 'Pure Strength à disques'
  },
  {
    id: 'bench-shoulder-press-convergent',
    muscleGroup: 'Épaules',
    exerciseName: 'Shoulder Press Guidée (Matrix Basic-Fit)',
    oldBenchmark: '32 kg',
    oldNumericWeight: 32,
    newTarget: '36 kg',
    newNumericWeight: 36,
    unit: 'kg',
    targetFormat: '3 x 8-10 reps',
    setsCount: 3,
    targetRepsMin: 8,
    targetRepsMax: 10,
    primaryMuscles: ['delts-front', 'delts-side'],
    secondaryMuscles: ['triceps'],
    safetyCue: 'Machine Matrix Shoulder Press à pile de poids : prise neutre (paumes face à face) idéale pour protéger ton épaule.',
    equipmentType: 'Machine Matrix Basic-Fit'
  },
  {
    id: 'bench-lateral-raise-machine',
    muscleGroup: 'Épaules',
    exerciseName: 'Élévations Latérales (Machine Matrix Basic-Fit)',
    oldBenchmark: '36 kg',
    oldNumericWeight: 36,
    newTarget: '41 kg',
    newNumericWeight: 41,
    unit: 'kg',
    targetFormat: '3-4 x 12-15 reps',
    setsCount: 3,
    targetRepsMin: 12,
    targetRepsMax: 15,
    primaryMuscles: ['delts-side'],
    secondaryMuscles: ['delts-front'],
    safetyCue: '',
    equipmentType: 'Machine Matrix Basic-Fit'
  },
  {
    id: 'bench-face-pull',
    muscleGroup: 'Épaules',
    exerciseName: 'Face Pull (Tour Poulie Basic-Fit en kg)',
    oldBenchmark: '17,5 kg',
    oldNumericWeight: 17.5,
    newTarget: '20 kg',
    newNumericWeight: 20,
    unit: 'kg',
    targetFormat: '3 x 12-15 reps',
    setsCount: 3,
    targetRepsMin: 12,
    targetRepsMax: 15,
    primaryMuscles: ['delts-rear', 'mid-back'],
    secondaryMuscles: ['biceps'],
    safetyCue: '',
    equipmentType: 'Tour Poulie Basic-Fit'
  },
  {
    id: 'bench-leg-curl',
    muscleGroup: 'Jambes (Ischios)',
    exerciseName: 'Seated / Lying Leg Curl (Matrix Basic-Fit)',
    oldBenchmark: '45 kg',
    oldNumericWeight: 45,
    newTarget: '50 kg',
    newNumericWeight: 50,
    unit: 'kg',
    targetFormat: '3 x 10-12 reps',
    setsCount: 3,
    targetRepsMin: 10,
    targetRepsMax: 12,
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: ['calves'],
    safetyCue: 'Priorité n°1 Genou Gauche : Boudin Matrix verrouillé sur le bas des cuisses, flexion complète contrôlée.',
    equipmentType: 'Machine Matrix Basic-Fit'
  },
  {
    id: 'bench-leg-extension',
    muscleGroup: 'Jambes (Quads)',
    exerciseName: 'Leg Extension (Matrix Basic-Fit)',
    oldBenchmark: '45 kg',
    oldNumericWeight: 45,
    newTarget: '50 kg',
    newNumericWeight: 50,
    unit: 'kg',
    targetFormat: '3 x 10-12 reps',
    setsCount: 3,
    targetRepsMin: 10,
    targetRepsMax: 12,
    primaryMuscles: ['quads'],
    secondaryMuscles: [],
    safetyCue: 'Aligne le point de pivot de la machine Matrix avec ton genou gauche. Contraction 1s en haut.',
    equipmentType: 'Machine Matrix Basic-Fit'
  },
  {
    id: 'bench-leg-press',
    muscleGroup: 'Jambes (Global)',
    exerciseName: 'Presse Horizontale Matrix (Pieds hauts)',
    oldBenchmark: '79 kg',
    oldNumericWeight: 79,
    newTarget: '86 kg',
    newNumericWeight: 86,
    unit: 'kg',
    targetFormat: '4 x 10-12 reps',
    setsCount: 4,
    targetRepsMin: 10,
    targetRepsMax: 12,
    primaryMuscles: ['quads', 'glutes', 'hamstrings'],
    secondaryMuscles: ['calves'],
    safetyCue: 'Presse Horizontale Matrix Basic-Fit : pieds HAUTS et LARGES sur le plateau noir pour protéger le genou gauche.',
    equipmentType: 'Machine Matrix Basic-Fit'
  },
  {
    id: 'bench-arms-cable',
    muscleGroup: 'Bras',
    exerciseName: 'Curl Biceps / Triceps Corde (Tour Basic-Fit en kg)',
    oldBenchmark: '20 kg',
    oldNumericWeight: 20,
    newTarget: '22,5 kg',
    newNumericWeight: 22.5,
    unit: 'kg',
    targetFormat: '3 x 10-12 reps',
    setsCount: 3,
    targetRepsMin: 10,
    targetRepsMax: 12,
    primaryMuscles: ['biceps', 'triceps'],
    secondaryMuscles: [],
    safetyCue: '',
    equipmentType: 'Tour Poulie Basic-Fit'
  }
];

export const VARIANTS_LIBRARY: Record<string, ExerciseVariant> = {
  shoulderPressPlate: {
    variantId: 'var-shoulder-press-plate',
    benchmarkId: 'bench-shoulder-press-plate',
    name: 'Shoulder Press à disques (Basic-Fit Pure Strength)',
    isOptimalDefault: true,
    badgeLabel: 'Option N°1 Basic-Fit',
    equipmentType: 'Pure Strength à disques',
    oldBenchmarkText: '20-22,5 kg/côté',
    targetLoadText: '22,5 - 25 kg/côté',
    defaultWeight: 22.5,
    unit: 'kg/côté',
    setsCount: 3,
    repsRangeText: '3 x 8-10 reps',
    defaultReps: 9,
    primaryMuscles: ['delts-front', 'delts-side'],
    secondaryMuscles: ['triceps'],
    jointProtectionNote: 'Bras convergents indépendants Basic-Fit : chauffe l’épaule en n°1 avec les coudes légèrement avancés sous les poignées.',
    setupTip: 'Siège jaune réglé au cran 4-5 (poignées hauteur menton), 1 disque 20 kg + 2,5 kg par côté.',
    recommendedRestSeconds: 120
  },
  shoulderPressConvergent: {
    variantId: 'var-shoulder-press-convergent',
    benchmarkId: 'bench-shoulder-press-convergent',
    name: 'Shoulder Press Guidée Matrix (Pile de poids)',
    badgeLabel: 'Alt Machine Matrix Basic-Fit',
    equipmentType: 'Machine Matrix Basic-Fit',
    oldBenchmarkText: '32 kg',
    targetLoadText: '36 kg',
    defaultWeight: 36,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 8-10 reps',
    defaultReps: 9,
    primaryMuscles: ['delts-front', 'delts-side'],
    secondaryMuscles: ['triceps'],
    jointProtectionNote: 'Prends les poignées intérieures NEUTRES (paumes face à face) sur la machine Matrix pour zéro stress sur l’épaule.',
    setupTip: 'Goupille à 36 kg sur la colonne Matrix, bas du dos plaqué contre le dossier.',
    recommendedRestSeconds: 120
  },
  shoulderPressDumbbell: {
    variantId: 'var-shoulder-press-db',
    benchmarkId: 'bench-db-press',
    name: 'Développé Épaules Haltères (Banc Basic-Fit 75°)',
    badgeLabel: 'Alt Haltères (Si machines prises)',
    equipmentType: 'Haltères Basic-Fit',
    oldBenchmarkText: '18 kg/main',
    targetLoadText: '20 kg/main',
    defaultWeight: 20,
    unit: 'kg/main',
    setsCount: 3,
    repsRangeText: '3 x 8-10 reps',
    defaultReps: 9,
    primaryMuscles: ['delts-front', 'delts-side'],
    secondaryMuscles: ['triceps'],
    jointProtectionNote: 'Coudes rentrés à 30° dans le plan de l’omoplate (jamais ouverts à 90° en arrière).',
    setupTip: 'Banc orange Basic-Fit relevé à 75° (1 cran avant la verticale stricte).',
    recommendedRestSeconds: 120
  },
  chestPressMachine: {
    variantId: 'var-chest-press-machine',
    benchmarkId: 'bench-chest-press-machine',
    name: 'Chest Press Guidée (Matrix Basic-Fit)',
    isOptimalDefault: true,
    badgeLabel: 'Option N°1 Basic-Fit',
    equipmentType: 'Machine Matrix Basic-Fit',
    oldBenchmarkText: '59 kg',
    targetLoadText: '64 kg',
    defaultWeight: 64,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 8-10 reps',
    defaultReps: 9,
    primaryMuscles: ['pecs-mid'],
    secondaryMuscles: ['delts-front', 'triceps'],
    jointProtectionNote: '',
    setupTip: '',
    recommendedRestSeconds: 120
  },
  chestPressPlate: {
    variantId: 'var-chest-press-plate',
    benchmarkId: 'bench-chest-press-plate',
    name: 'Chest Press Convergente à Disques (Basic-Fit)',
    badgeLabel: 'Alt Machine à Disques',
    equipmentType: 'Pure Strength à disques',
    oldBenchmarkText: '25 kg/côté',
    targetLoadText: '27,5 kg/côté',
    defaultWeight: 27.5,
    unit: 'kg/côté',
    setsCount: 3,
    repsRangeText: '3 x 8-10 reps',
    defaultReps: 9,
    primaryMuscles: ['pecs-mid'],
    secondaryMuscles: ['delts-front', 'triceps'],
    jointProtectionNote: 'Trajectoire convergente naturelle Pure Strength/Magnum, descente contrôlée sans rebond.',
    setupTip: 'Charge 20 kg + 5 kg + 2,5 kg sur chaque bras de la machine.',
    recommendedRestSeconds: 120
  },
  chestPressDumbbell: {
    variantId: 'var-chest-press-db',
    benchmarkId: 'bench-db-press',
    name: 'Développé Haltères sur Banc Plat/15° (Basic-Fit)',
    badgeLabel: 'Alt Haltères 22 kg',
    equipmentType: 'Haltères Basic-Fit',
    oldBenchmarkText: '20 kg/main',
    targetLoadText: '22 kg/main',
    defaultWeight: 22,
    unit: 'kg/main',
    setsCount: 3,
    repsRangeText: '3 x 8-10 reps',
    defaultReps: 9,
    primaryMuscles: ['pecs-mid', 'pecs-upper'],
    secondaryMuscles: ['delts-front', 'triceps'],
    jointProtectionNote: 'Prise semi-neutre à 30° pour protéger l’épaule, repose les haltères sur les cuisses.',
    setupTip: 'Haltères de 22 kg au rack Basic-Fit, pieds ancrés au sol.',
    recommendedRestSeconds: 120
  },
  inclineSmith: {
    variantId: 'var-incline-smith',
    benchmarkId: 'bench-incline-smith',
    name: 'Développé Incliné (Smith Machine Basic-Fit)',
    isOptimalDefault: true,
    badgeLabel: 'Option N°1 Basic-Fit',
    equipmentType: 'Smith Machine Basic-Fit',
    oldBenchmarkText: '20 kg/côté',
    targetLoadText: '22,5 kg/côté',
    defaultWeight: 22.5,
    unit: 'kg/côté',
    setsCount: 3,
    repsRangeText: '3 x 8-10 reps',
    defaultReps: 9,
    primaryMuscles: ['pecs-upper'],
    secondaryMuscles: ['delts-front', 'triceps'],
    jointProtectionNote: 'Mets les butées de sécurité de la Smith Machine Basic-Fit juste sous la hauteur de ta poitrine.',
    setupTip: 'Banc incliné à 30° (cran 2-3), 1 disque de 20 kg + 2,5 kg de chaque côté.',
    recommendedRestSeconds: 120
  },
  inclineDumbbell: {
    variantId: 'var-incline-db',
    benchmarkId: 'bench-db-press',
    name: 'Développé Incliné Haltères 30° (Basic-Fit)',
    badgeLabel: 'Alt Haltères (Si Smith prise)',
    equipmentType: 'Haltères Basic-Fit',
    oldBenchmarkText: '20 kg/main',
    targetLoadText: '22 kg/main',
    defaultWeight: 22,
    unit: 'kg/main',
    setsCount: 3,
    repsRangeText: '3 x 8-10 reps',
    defaultReps: 9,
    primaryMuscles: ['pecs-upper', 'pecs-mid'],
    secondaryMuscles: ['delts-front', 'triceps'],
    jointProtectionNote: 'Liberté scapulaire totale et trajectoire convergente douce pour l’épaule.',
    setupTip: 'Banc Basic-Fit à 30°, haltères de 22 kg.',
    recommendedRestSeconds: 120
  },
  pecDeck: {
    variantId: 'var-pec-deck',
    benchmarkId: 'bench-pec-deck',
    name: 'Pec Deck / Butterfly (Matrix Basic-Fit)',
    isOptimalDefault: true,
    badgeLabel: 'Option N°1 Basic-Fit',
    equipmentType: 'Machine Matrix Basic-Fit',
    oldBenchmarkText: '86 kg',
    targetLoadText: '91 kg',
    defaultWeight: 91,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 10-12 reps',
    defaultReps: 11,
    primaryMuscles: ['pecs-mid'],
    secondaryMuscles: ['delts-front'],
    jointProtectionNote: '',
    setupTip: '',
    recommendedRestSeconds: 90
  },
  cableFlySeated: {
    variantId: 'var-cable-fly',
    benchmarkId: 'bench-pec-deck',
    name: 'Écartés Poulie Vis-à-Vis (Tour Basic-Fit)',
    badgeLabel: 'Alt Poulies Vis-à-Vis',
    equipmentType: 'Tour Poulie Basic-Fit',
    oldBenchmarkText: '12,5 kg',
    targetLoadText: '15 kg',
    defaultWeight: 15,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 10-12 reps',
    defaultReps: 12,
    primaryMuscles: ['pecs-mid'],
    secondaryMuscles: ['delts-front'],
    jointProtectionNote: '',
    setupTip: '',
    recommendedRestSeconds: 90
  },
  lateralRaiseMachine: {
    variantId: 'var-lateral-machine',
    benchmarkId: 'bench-lateral-raise-machine',
    name: 'Élévations Latérales Machine (Matrix Basic-Fit)',
    isOptimalDefault: true,
    badgeLabel: 'Option N°1 Basic-Fit',
    equipmentType: 'Machine Matrix Basic-Fit',
    oldBenchmarkText: '36 kg',
    targetLoadText: '41 kg',
    defaultWeight: 41,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 12-15 reps',
    defaultReps: 13,
    primaryMuscles: ['delts-side'],
    secondaryMuscles: ['delts-front'],
    jointProtectionNote: '',
    setupTip: '',
    recommendedRestSeconds: 75
  },
  lateralRaiseCable: {
    variantId: 'var-lateral-cable',
    benchmarkId: 'bench-lateral-raise-machine',
    name: 'Élévations Latérales Poulie Basse (Basic-Fit)',
    badgeLabel: 'Alt Poulie Unilatérale',
    equipmentType: 'Tour Poulie Basic-Fit',
    oldBenchmarkText: '7,5 kg',
    targetLoadText: '10 kg',
    defaultWeight: 10,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 12-15 reps',
    defaultReps: 14,
    primaryMuscles: ['delts-side'],
    secondaryMuscles: [],
    jointProtectionNote: '',
    setupTip: '',
    recommendedRestSeconds: 75
  },
  lateralRaiseDumbbell: {
    variantId: 'var-lateral-db',
    benchmarkId: 'bench-lateral-raise-machine',
    name: 'Élévations Latérales Haltères (Basic-Fit)',
    badgeLabel: 'Alt Haltères 12 kg',
    equipmentType: 'Haltères Basic-Fit',
    oldBenchmarkText: '10 kg/main',
    targetLoadText: '12 kg/main',
    defaultWeight: 12,
    unit: 'kg/main',
    setsCount: 3,
    repsRangeText: '3 x 12-15 reps',
    defaultReps: 14,
    primaryMuscles: ['delts-side'],
    secondaryMuscles: [],
    jointProtectionNote: 'Monte les bras à 15-20° vers l’avant (plan de l’omoplate) jusqu’à l’horizontale.',
    setupTip: 'Haltères de 12 kg, buste légèrement incliné de 5°.',
    recommendedRestSeconds: 75
  },
  tricepsRopePushdown: {
    variantId: 'var-triceps-rope',
    benchmarkId: 'bench-arms-cable',
    name: 'Extensions Triceps Corde (Poulie Haute Basic-Fit)',
    isOptimalDefault: true,
    badgeLabel: 'Option N°1 Basic-Fit',
    equipmentType: 'Tour Poulie Basic-Fit',
    oldBenchmarkText: '20 kg',
    targetLoadText: '22,5 kg',
    defaultWeight: 22.5,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 10-12 reps',
    defaultReps: 11,
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
    jointProtectionNote: '',
    setupTip: '',
    recommendedRestSeconds: 75
  },
  tricepsVBarPushdown: {
    variantId: 'var-triceps-vbar',
    benchmarkId: 'bench-arms-cable',
    name: 'Extensions Triceps Barre V / EZ (Poulie Basic-Fit)',
    badgeLabel: 'Alt Barre V (Si corde prise)',
    equipmentType: 'Tour Poulie Basic-Fit',
    oldBenchmarkText: '22,5 kg',
    targetLoadText: '25 kg',
    defaultWeight: 25,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 10-12 reps',
    defaultReps: 11,
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
    jointProtectionNote: '',
    setupTip: '',
    recommendedRestSeconds: 75
  },
  latPulldownWide: {
    variantId: 'var-lat-pulldown-wide',
    benchmarkId: 'bench-lat-pulldown',
    name: 'Tirage Vertical Prise Large (Poulie Matrix Basic-Fit)',
    isOptimalDefault: true,
    badgeLabel: 'Option N°1 Basic-Fit',
    equipmentType: 'Machine Matrix Basic-Fit',
    oldBenchmarkText: '52 kg',
    targetLoadText: '59 kg',
    defaultWeight: 59,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 8-10 reps',
    defaultReps: 9,
    primaryMuscles: ['lats'],
    secondaryMuscles: ['biceps', 'mid-back'],
    jointProtectionNote: '',
    setupTip: '',
    recommendedRestSeconds: 120
  },
  latPulldownNeutral: {
    variantId: 'var-lat-pulldown-neutral',
    benchmarkId: 'bench-lat-pulldown',
    name: 'Tirage Vertical Prise Neutre / Serrée (Basic-Fit)',
    badgeLabel: 'Option Prise Neutre',
    equipmentType: 'Machine Matrix Basic-Fit',
    oldBenchmarkText: '52 kg',
    targetLoadText: '59 kg',
    defaultWeight: 59,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 8-10 reps',
    defaultReps: 9,
    primaryMuscles: ['lats', 'mid-back'],
    secondaryMuscles: ['biceps'],
    jointProtectionNote: '',
    setupTip: '',
    recommendedRestSeconds: 120
  },
  latPulldownPlateMachine: {
    variantId: 'var-lat-pulldown-plate',
    benchmarkId: 'bench-lat-pulldown',
    name: 'Tirage Vertical Machine à Disques (Pure Strength)',
    badgeLabel: 'Alt Machine à Disques',
    equipmentType: 'Pure Strength à disques',
    oldBenchmarkText: '30 kg/côté',
    targetLoadText: '32,5 kg/côté',
    defaultWeight: 32.5,
    unit: 'kg/côté',
    setsCount: 3,
    repsRangeText: '3 x 8-10 reps',
    defaultReps: 9,
    primaryMuscles: ['lats'],
    secondaryMuscles: ['biceps', 'mid-back'],
    jointProtectionNote: '',
    setupTip: '',
    recommendedRestSeconds: 120
  },
  seatedCableRow: {
    variantId: 'var-seated-row-cable',
    benchmarkId: 'bench-seated-row',
    name: 'Rowing Assis Poulie Basse (Matrix Basic-Fit)',
    isOptimalDefault: true,
    badgeLabel: 'Option N°1 Basic-Fit',
    equipmentType: 'Machine Matrix Basic-Fit',
    oldBenchmarkText: '52 kg',
    targetLoadText: '59 kg',
    defaultWeight: 59,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 8-10 reps',
    defaultReps: 9,
    primaryMuscles: ['mid-back', 'lats'],
    secondaryMuscles: ['biceps', 'delts-rear'],
    jointProtectionNote: '',
    setupTip: '',
    recommendedRestSeconds: 120
  },
  chestSupportedRowMachine: {
    variantId: 'var-chest-supported-row',
    benchmarkId: 'bench-seated-row',
    name: 'Rowing Assis Machine Matrix (Appui Thoracique)',
    badgeLabel: 'Alt Machine Matrix Guidée',
    equipmentType: 'Machine Matrix Basic-Fit',
    oldBenchmarkText: '54 kg',
    targetLoadText: '59 kg',
    defaultWeight: 59,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 8-10 reps',
    defaultReps: 9,
    primaryMuscles: ['mid-back', 'lats'],
    secondaryMuscles: ['biceps', 'delts-rear'],
    jointProtectionNote: '',
    setupTip: '',
    recommendedRestSeconds: 120
  },
  inclineBenchDbRow: {
    variantId: 'var-incline-db-row',
    benchmarkId: 'bench-seated-row',
    name: 'Rowing Haltères sur Banc Incliné (Basic-Fit)',
    isOptimalDefault: true,
    badgeLabel: 'Option N°1 (Isolation Dos)',
    equipmentType: 'Haltères Basic-Fit',
    oldBenchmarkText: '14-16 kg/main',
    targetLoadText: '16 - 18 kg/main',
    defaultWeight: 18,
    unit: 'kg/main',
    setsCount: 3,
    repsRangeText: '3 x 10-12 reps',
    defaultReps: 11,
    primaryMuscles: ['mid-back', 'lats'],
    secondaryMuscles: ['delts-rear', 'biceps'],
    jointProtectionNote: 'Torse appuyé sur le banc incliné Basic-Fit : aucun stress sur le genou gauche ni le bas du dos.',
    setupTip: 'Banc à 30-45°, haltères de 16 ou 18 kg tirés vers les hanches.',
    recommendedRestSeconds: 90
  },
  oneArmDbRow: {
    variantId: 'var-one-arm-db-row',
    benchmarkId: 'bench-seated-row',
    name: 'Rowing Haltère Unilatéral (Main sur Banc)',
    badgeLabel: 'Alt Unilatérale 22 kg',
    equipmentType: 'Haltères Basic-Fit',
    oldBenchmarkText: '20 kg',
    targetLoadText: '22 - 24 kg',
    defaultWeight: 22,
    unit: 'kg/main',
    setsCount: 3,
    repsRangeText: '3 x 10-12 reps',
    defaultReps: 11,
    primaryMuscles: ['lats', 'mid-back'],
    secondaryMuscles: ['biceps'],
    jointProtectionNote: 'Garde les deux pieds au sol (ne pose pas ton genou gauche sur le banc).',
    setupTip: 'Main d’appui sur le haut du dossier d’un banc incliné Basic-Fit.',
    recommendedRestSeconds: 90
  },
  facePullCable: {
    variantId: 'var-face-pull',
    benchmarkId: 'bench-face-pull',
    name: 'Face Pull Poulie Basic-Fit (en kg)',
    isOptimalDefault: true,
    badgeLabel: 'Option N°1 Basic-Fit',
    equipmentType: 'Tour Poulie Basic-Fit',
    oldBenchmarkText: '17,5 kg',
    targetLoadText: '20 kg',
    defaultWeight: 20,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 12-15 reps',
    defaultReps: 14,
    primaryMuscles: ['delts-rear', 'mid-back'],
    secondaryMuscles: ['biceps'],
    jointProtectionNote: '',
    setupTip: '',
    recommendedRestSeconds: 75
  },
  reversePecDeck: {
    variantId: 'var-reverse-pec-deck',
    benchmarkId: 'bench-face-pull',
    name: 'Pec Deck Inversé / Rear Delt (Matrix Basic-Fit)',
    badgeLabel: 'Alt Machine Matrix Arrière d’Épaule',
    equipmentType: 'Machine Matrix Basic-Fit',
    oldBenchmarkText: '36 kg',
    targetLoadText: '41 kg',
    defaultWeight: 41,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 12-15 reps',
    defaultReps: 14,
    primaryMuscles: ['delts-rear', 'mid-back'],
    secondaryMuscles: [],
    jointProtectionNote: '',
    setupTip: '',
    recommendedRestSeconds: 75
  },
  bicepsCableCurl: {
    variantId: 'var-biceps-cable',
    benchmarkId: 'bench-arms-cable',
    name: 'Curl Biceps Poulie Basse (Tour Basic-Fit)',
    isOptimalDefault: true,
    badgeLabel: 'Option N°1 Basic-Fit',
    equipmentType: 'Tour Poulie Basic-Fit',
    oldBenchmarkText: '20 kg',
    targetLoadText: '22,5 kg',
    defaultWeight: 22.5,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 10-12 reps',
    defaultReps: 11,
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
    jointProtectionNote: '',
    setupTip: '',
    recommendedRestSeconds: 75
  },
  hammerCurlDumbbell: {
    variantId: 'var-hammer-curl',
    benchmarkId: 'bench-arms-cable',
    name: 'Curl Marteau Haltères (Basic-Fit)',
    badgeLabel: 'Variante Marteau 14 kg',
    equipmentType: 'Haltères Basic-Fit',
    oldBenchmarkText: '12 kg/main',
    targetLoadText: '14 kg/main',
    defaultWeight: 14,
    unit: 'kg/main',
    setsCount: 3,
    repsRangeText: '3 x 10-12 reps',
    defaultReps: 11,
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
    jointProtectionNote: 'Prise neutre (pouces vers le haut) 100% naturelle pour le coude et l’épaule.',
    setupTip: 'Haltères de 12 à 14 kg, montée contrôlée sans élan.',
    recommendedRestSeconds: 75
  },
  seatedLegCurl: {
    variantId: 'var-seated-leg-curl',
    benchmarkId: 'bench-leg-curl',
    name: 'Seated Leg Curl Assis (Matrix Basic-Fit)',
    isOptimalDefault: true,
    badgeLabel: 'Option N°1 (Stabilisation Genou)',
    equipmentType: 'Machine Matrix Basic-Fit',
    oldBenchmarkText: '45 kg',
    targetLoadText: '50 kg',
    defaultWeight: 50,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 10-12 reps',
    defaultReps: 11,
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: ['calves'],
    jointProtectionNote: 'N°1 OBLIGATOIRE : Chauffe et stabilise le genou gauche en recrutant les ischios en position étirée.',
    setupTip: 'Boudin supérieur Matrix abaissé fermement au-dessus des genoux, goupille à 50 kg.',
    recommendedRestSeconds: 90
  },
  lyingLegCurl: {
    variantId: 'var-lying-leg-curl',
    benchmarkId: 'bench-leg-curl',
    name: 'Lying Leg Curl Allongé (Matrix Basic-Fit)',
    badgeLabel: 'Variante Allongée (Chaîne Post.)',
    equipmentType: 'Machine Matrix Basic-Fit',
    oldBenchmarkText: '45 kg',
    targetLoadText: '50 kg',
    defaultWeight: 50,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 10-12 reps',
    defaultReps: 11,
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: ['calves', 'glutes'],
    jointProtectionNote: 'Garde le bassin plaqué contre le coussin Matrix pour zéro hyper-extension lombaire ni stress rotulien.',
    setupTip: 'Rouleau réglé juste au-dessus des tendons d’Achille, 50 kg.',
    recommendedRestSeconds: 90
  },
  legExtension: {
    variantId: 'var-leg-extension',
    benchmarkId: 'bench-leg-extension',
    name: 'Leg Extension (Matrix Basic-Fit)',
    isOptimalDefault: true,
    badgeLabel: 'Option N°1 Basic-Fit',
    equipmentType: 'Machine Matrix Basic-Fit',
    oldBenchmarkText: '45 kg',
    targetLoadText: '50 kg',
    defaultWeight: 50,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 10-12 reps',
    defaultReps: 11,
    primaryMuscles: ['quads'],
    secondaryMuscles: [],
    jointProtectionNote: 'Genou gauche déjà chaud grâce au Leg Curl : marque 1s en haut et contrôle 2s la descente.',
    setupTip: 'Dossier Matrix réglé pour aligner le genou avec l’axe de rotation, 50 kg.',
    recommendedRestSeconds: 90
  },
  sissyOrSpanishSquatIso: {
    variantId: 'var-spanish-goblet',
    benchmarkId: 'bench-leg-extension',
    name: 'Presse Unilatérale / Goblet Contrôlé (Basic-Fit)',
    badgeLabel: 'Alt Si Leg Extension pris',
    equipmentType: 'Haltères Basic-Fit',
    oldBenchmarkText: '18 kg',
    targetLoadText: '20 kg',
    defaultWeight: 20,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 10-12 reps',
    defaultReps: 11,
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: [],
    jointProtectionNote: 'Amplitude contrôlée à 90° sans rebond en bas pour préserver le genou gauche.',
    setupTip: 'Haltère de 20 kg tenu contre le sternum.',
    recommendedRestSeconds: 90
  },
  horizontalLegPress: {
    variantId: 'var-leg-press-horizontal',
    benchmarkId: 'bench-leg-press',
    name: 'Presse Horizontale Matrix (Pieds hauts et larges)',
    isOptimalDefault: true,
    badgeLabel: 'Option N°1 (Safe Genou Gauche)',
    equipmentType: 'Machine Matrix Basic-Fit',
    oldBenchmarkText: '79 kg',
    targetLoadText: '86 kg',
    defaultWeight: 86,
    unit: 'kg',
    setsCount: 4,
    repsRangeText: '4 x 10-12 reps',
    defaultReps: 11,
    primaryMuscles: ['quads', 'glutes', 'hamstrings'],
    secondaryMuscles: ['calves'],
    jointProtectionNote: 'Pieds placés HAUTS et LARGES sur le plateau Matrix : réduit la pression rotulienne sur le genou gauche.',
    setupTip: 'Goupille à 86 kg, ne verrouille jamais les genoux à 100% en fin de poussée.',
    recommendedRestSeconds: 120
  },
  gobletSquatHeavy: {
    variantId: 'var-goblet-squat',
    benchmarkId: 'bench-leg-press',
    name: 'Goblet Squat Lourd (Haltère 20 kg Basic-Fit)',
    badgeLabel: 'Alt Haltère 20 kg',
    equipmentType: 'Haltères Basic-Fit',
    oldBenchmarkText: '18 kg',
    targetLoadText: '20 - 22 kg',
    defaultWeight: 20,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 10-12 reps',
    defaultReps: 11,
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['abs', 'hamstrings'],
    jointProtectionNote: 'Descente contrôlée en gardant les genoux dans l’axe des pointes de pieds.',
    setupTip: 'Haltère Basic-Fit de 20 kg collé contre le haut des pecs.',
    recommendedRestSeconds: 120
  },
  calvesOnLegPress: {
    variantId: 'var-calves-press',
    benchmarkId: 'bench-leg-press',
    name: 'Mollets à la Presse Horizontale Matrix',
    isOptimalDefault: true,
    badgeLabel: 'Option N°1 Basic-Fit',
    equipmentType: 'Machine Matrix Basic-Fit',
    oldBenchmarkText: '79 kg',
    targetLoadText: '86 kg',
    defaultWeight: 86,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 12-15 reps',
    defaultReps: 14,
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
    jointProtectionNote: 'Garde les genoux déverrouillés (micro-flexion de sécurité) pendant le travail des chevilles.',
    setupTip: 'Enchaîne directement sur la Presse Matrix à 86 kg.',
    recommendedRestSeconds: 60
  },
  standingOrSeatedCalfMachine: {
    variantId: 'var-calves-seated',
    benchmarkId: 'bench-leg-press',
    name: 'Mollets Assis Machine à Disques (Basic-Fit)',
    badgeLabel: 'Alt Machine Mollets Assis',
    equipmentType: 'Pure Strength à disques',
    oldBenchmarkText: '30 kg',
    targetLoadText: '35 kg',
    defaultWeight: 35,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 12-15 reps',
    defaultReps: 14,
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
    jointProtectionNote: 'Zéro compression sur l’articulation du genou gauche.',
    setupTip: '1 disque de 20 kg + 15 kg sur l’axe avant.',
    recommendedRestSeconds: 60
  },
  abductorMachine: {
    variantId: 'var-abductor-machine',
    benchmarkId: 'bench-leg-curl',
    name: 'Machine Abducteurs Matrix (Stabilité Bassin/Genou)',
    isOptimalDefault: true,
    badgeLabel: 'Option N°1 Basic-Fit',
    equipmentType: 'Machine Matrix Basic-Fit',
    oldBenchmarkText: '45 kg',
    targetLoadText: '50 kg',
    defaultWeight: 50,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 15 reps',
    defaultReps: 15,
    primaryMuscles: ['abductors', 'glutes'],
    secondaryMuscles: [],
    jointProtectionNote: 'Renforce le moyen fessier pour empêcher le genou gauche de rentrer vers l’intérieur.',
    setupTip: 'Machine Matrix Abductor : coussins tournés vers l’extérieur des genoux, 50 kg.',
    recommendedRestSeconds: 60
  },
  absCircuit: {
    variantId: 'var-abs-circuit',
    benchmarkId: 'bench-arms-cable',
    name: 'Abdos Chaise Romaine Basic-Fit + Planche',
    isOptimalDefault: true,
    badgeLabel: 'Option N°1 Basic-Fit',
    equipmentType: 'Chaise Romaine Basic-Fit',
    oldBenchmarkText: '3 tours',
    targetLoadText: '3 tours contrôlés',
    defaultWeight: 0,
    unit: 'poids du corps',
    setsCount: 3,
    repsRangeText: '3 x 12-15 reps + 45s',
    defaultReps: 15,
    primaryMuscles: ['abs'],
    secondaryMuscles: [],
    jointProtectionNote: 'Enroule le bassin vers le sternum sur la chaise romaine sans cambrer le bas du dos.',
    setupTip: 'Avant-bras en appui sur les coussins de la chaise romaine Basic-Fit.',
    recommendedRestSeconds: 60
  },
  cableCrunchAbs: {
    variantId: 'var-abs-cable',
    benchmarkId: 'bench-arms-cable',
    name: 'Crunch Poulie Haute à la Corde (Basic-Fit)',
    badgeLabel: 'Alt Poulie (Tapis sous genoux)',
    equipmentType: 'Tour Poulie Basic-Fit',
    oldBenchmarkText: '27 kg',
    targetLoadText: '32 kg',
    defaultWeight: 32,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 12-15 reps',
    defaultReps: 14,
    primaryMuscles: ['abs'],
    secondaryMuscles: [],
    jointProtectionNote: 'Mets un tapis de sol Basic-Fit plié en deux sous ton genou gauche.',
    setupTip: 'Corde à hauteur de la nuque, enroule le buste.',
    recommendedRestSeconds: 60
  },
  armsSuperset: {
    variantId: 'var-arms-superset-hammer',
    benchmarkId: 'bench-arms-cable',
    name: 'Superset Bras (Curl Marteau 14 kg + Triceps Poulie 22,5 kg)',
    isOptimalDefault: true,
    badgeLabel: 'Option N°1 (Gain de temps)',
    equipmentType: 'Tour Poulie Basic-Fit',
    oldBenchmarkText: '20 kg',
    targetLoadText: '22,5 kg',
    defaultWeight: 22.5,
    unit: 'kg',
    setsCount: 3,
    repsRangeText: '3 x 10-12 reps',
    defaultReps: 11,
    primaryMuscles: ['biceps', 'triceps'],
    secondaryMuscles: [],
    jointProtectionNote: '',
    setupTip: '',
    recommendedRestSeconds: 75
  }
};

const LEGS_A_SLOTS: WorkoutExerciseSlot[] = [
  {
    slotId: 'legs-a-slot-1',
    orderNumber: 1,
    slotTitle: '1. Pré-Fatigue Ischios & Stabilisation Genou',
    coachContextNote: 'Toujours commencer par le Leg Curl Matrix pour chauffer l’arrière du genou gauche.',
    variants: [VARIANTS_LIBRARY.seatedLegCurl, VARIANTS_LIBRARY.lyingLegCurl]
  },
  {
    slotId: 'legs-a-slot-2',
    orderNumber: 2,
    slotTitle: '2. Isolation Quadriceps Contrôlée',
    variants: [VARIANTS_LIBRARY.legExtension, VARIANTS_LIBRARY.sissyOrSpanishSquatIso]
  },
  {
    slotId: 'legs-a-slot-3',
    orderNumber: 3,
    slotTitle: '3. Polyarticulaire Global (Presse Matrix Pieds Hauts)',
    coachContextNote: 'Pieds hauts et larges sur le plateau — 4 séries de travail à 86 kg.',
    variants: [VARIANTS_LIBRARY.horizontalLegPress, VARIANTS_LIBRARY.gobletSquatHeavy]
  },
  {
    slotId: 'legs-a-slot-4',
    orderNumber: 4,
    slotTitle: '4. Mollets',
    variants: [VARIANTS_LIBRARY.calvesOnLegPress, VARIANTS_LIBRARY.standingOrSeatedCalfMachine]
  },
  {
    slotId: 'legs-a-slot-5',
    orderNumber: 5,
    slotTitle: '5. Sangle Abdominale & Gainage',
    variants: [VARIANTS_LIBRARY.absCircuit, VARIANTS_LIBRARY.cableCrunchAbs]
  }
];

const LOWER_B_SLOTS: WorkoutExerciseSlot[] = [
  {
    slotId: 'lower-b-slot-1',
    orderNumber: 1,
    slotTitle: '1. Chaîne Postérieure (Ischios en Priorité)',
    variants: [VARIANTS_LIBRARY.lyingLegCurl, VARIANTS_LIBRARY.seatedLegCurl]
  },
  {
    slotId: 'lower-b-slot-2',
    orderNumber: 2,
    slotTitle: '2. Presse à Cuisses Matrix ou Goblet Squat Lourd',
    coachContextNote: '3 x 10-12 reps à 86 kg (Presse) ou Haltère 20 kg.',
    variants: [
      { ...VARIANTS_LIBRARY.horizontalLegPress, setsCount: 3, repsRangeText: '3 x 10-12 reps' },
      VARIANTS_LIBRARY.gobletSquatHeavy
    ]
  },
  {
    slotId: 'lower-b-slot-3',
    orderNumber: 3,
    slotTitle: '3. Finition Quadriceps',
    variants: [{ ...VARIANTS_LIBRARY.legExtension, repsRangeText: '3 x 12 reps', defaultReps: 12 }]
  },
  {
    slotId: 'lower-b-slot-4',
    orderNumber: 4,
    slotTitle: '4. Stabilité Bassin & Genou Gauche',
    variants: [VARIANTS_LIBRARY.abductorMachine]
  },
  {
    slotId: 'lower-b-slot-5',
    orderNumber: 5,
    slotTitle: '5. Mollets + Circuit Abdos',
    variants: [VARIANTS_LIBRARY.calvesOnLegPress, VARIANTS_LIBRARY.absCircuit]
  }
];

export const PROGRAMS: Record<'pplul' | 'ulul', ProgramOption> = {
  pplul: {
    id: 'pplul',
    code: 'Option A — PPLUL (5 Jours)',
    name: 'Push / Pull / Legs / Upper / Lower (Équipement Basic-Fit)',
    daysPerWeek: 5,
    tagline: 'Spécialisation Haut du Corps & Séances Courtes sans Coup de Barre',
    coachVerdict:
      'Le roi pour spécialiser le haut du corps tout en protégeant ton genou. Tes séances de début de semaine (Push et Pull) sont plus courtes et moins taxantes nerveusement qu’un gros Upper complet, ce qui évite le coup de barre en fin de séance.',
    pros: [
      'Séances Push (Lundi) et Pull (Mardi) rapides et ultra-ciblées après les cours',
      'Fréquence x2 sur chaque groupe musculaire avec volume haut du corps supérieur',
      'Protection optimale du genou gauche sur Legs A et Lower B (Machines Matrix Basic-Fit)'
    ],
    scheduleSummary: 'Lun (Push) · Mar (Pull) · Mer (Legs A) · Jeu (Repos) · Ven (Upper) · Sam (Lower B) · Dim (Repos)',
    days: [
      {
        dayId: 'pplul-d1-push',
        dayNumber: 1,
        weekdayName: 'Lundi',
        shortLabel: 'J1 · PUSH',
        title: 'Jour 1 : PUSH (Pecs / Épaules / Triceps)',
        subtitle: 'Chauffe l’épaule en n°1 sur la Shoulder Press Basic-Fit puis surcharge sur Chest Press & Pec Deck',
        isRestDay: false,
        focusTags: ['Pectoraux', 'Épaules', 'Triceps'],
        estimatedMinutes: 50,
        jointFocusSummary: 'Épaule chauffée en n°1 sur Shoulder Press à disques ou Matrix convergente avant le Chest Press.',
        slots: [
          {
            slotId: 'push-slot-1',
            orderNumber: 1,
            slotTitle: '1. Développé Épaules (Échauffement & Force)',
            coachContextNote: 'Chauffe l’épaule en premier — 3 x 8-10 reps (22,5 kg/côté ou 36 kg Matrix).',
            variants: [
              VARIANTS_LIBRARY.shoulderPressPlate,
              VARIANTS_LIBRARY.shoulderPressConvergent,
              VARIANTS_LIBRARY.shoulderPressDumbbell
            ]
          },
          {
            slotId: 'push-slot-2',
            orderNumber: 2,
            slotTitle: '2. Poussée Horizontale Pectoraux',
            coachContextNote: 'Passage au cran supérieur Matrix : 64 kg en contrôle strict.',
            variants: [
              VARIANTS_LIBRARY.chestPressMachine,
              VARIANTS_LIBRARY.chestPressPlate,
              VARIANTS_LIBRARY.chestPressDumbbell
            ]
          },
          {
            slotId: 'push-slot-3',
            orderNumber: 3,
            slotTitle: '3. Isolation Pectoraux (Étirement Contrôlé)',
            variants: [VARIANTS_LIBRARY.pecDeck, VARIANTS_LIBRARY.cableFlySeated]
          },
          {
            slotId: 'push-slot-4',
            orderNumber: 4,
            slotTitle: '4. Largeur d’Épaules (Faisceau Latéral)',
            variants: [
              VARIANTS_LIBRARY.lateralRaiseMachine,
              VARIANTS_LIBRARY.lateralRaiseCable,
              VARIANTS_LIBRARY.lateralRaiseDumbbell
            ]
          },
          {
            slotId: 'push-slot-5',
            orderNumber: 5,
            slotTitle: '5. Isolation Triceps (Séries Classiques)',
            coachContextNote: 'Séries classiques à la corde sans circuit pour maximiser la charge (21-23 kg).',
            variants: [VARIANTS_LIBRARY.tricepsRopePushdown, VARIANTS_LIBRARY.tricepsVBarPushdown]
          }
        ]
      },
      {
        dayId: 'pplul-d2-pull',
        dayNumber: 2,
        weekdayName: 'Mardi',
        shortLabel: 'J2 · PULL',
        title: 'Jour 2 : PULL (Dos / Arrière d’épaule / Biceps)',
        subtitle: 'Largeur, épaisseur du dos et renforcement de la coiffe (Face Pull 9e cran)',
        isRestDay: false,
        focusTags: ['Dos', 'Arrière d’épaule', 'Biceps'],
        estimatedMinutes: 50,
        jointFocusSummary: 'Le Face Pull au 9e cran (45 lbs) sur la poulie Basic-Fit rééquilibre l’épaule.',
        slots: [
          {
            slotId: 'pull-slot-1',
            orderNumber: 1,
            slotTitle: '1. Tirage Vertical Prise Large',
            variants: [
              VARIANTS_LIBRARY.latPulldownWide,
              VARIANTS_LIBRARY.latPulldownNeutral,
              VARIANTS_LIBRARY.latPulldownPlateMachine
            ]
          },
          {
            slotId: 'pull-slot-2',
            orderNumber: 2,
            slotTitle: '2. Rowing Assis Poulie Basse',
            variants: [VARIANTS_LIBRARY.seatedCableRow, VARIANTS_LIBRARY.chestSupportedRowMachine]
          },
          {
            slotId: 'pull-slot-3',
            orderNumber: 3,
            slotTitle: '3. Rowing Haltères sur Banc Incliné',
            coachContextNote: 'Zéro triche lombaire : 3 x 10-12 reps à 16-18 kg/main.',
            variants: [
              VARIANTS_LIBRARY.inclineBenchDbRow,
              VARIANTS_LIBRARY.chestSupportedRowMachine,
              VARIANTS_LIBRARY.oneArmDbRow
            ]
          },
          {
            slotId: 'pull-slot-4',
            orderNumber: 4,
            slotTitle: '4. Face Pull Poulie Basic-Fit (Santé Épaule)',
            coachContextNote: 'Passage au 9e cran (45 lbs) — rotation externe marquée.',
            variants: [VARIANTS_LIBRARY.facePullCable, VARIANTS_LIBRARY.reversePecDeck]
          },
          {
            slotId: 'pull-slot-5',
            orderNumber: 5,
            slotTitle: '5. Curl Biceps Poulie Basse',
            variants: [VARIANTS_LIBRARY.bicepsCableCurl, VARIANTS_LIBRARY.hammerCurlDumbbell]
          }
        ]
      },
      {
        dayId: 'pplul-d3-legs-a',
        dayNumber: 3,
        weekdayName: 'Mercredi',
        shortLabel: 'J3 · LEGS A',
        title: 'Jour 3 : LEGS A (Focus Pré-fatigue & Protection Genou)',
        subtitle: 'Ischios en n°1 sur machine Matrix pour verrouiller et chauffer le genou gauche',
        isRestDay: false,
        focusTags: ['Ischios', 'Quads', 'Presse Pieds Hauts', 'Abdos'],
        estimatedMinutes: 55,
        jointFocusSummary: 'Ordre biomécanique Basic-Fit : Seated Leg Curl → Leg Extension → Presse Matrix pieds hauts (86 kg).',
        slots: LEGS_A_SLOTS
      },
      {
        dayId: 'pplul-d4-rest',
        dayNumber: 4,
        weekdayName: 'Jeudi',
        shortLabel: 'JEU · REPOS',
        title: 'Jeudi : Récupération Nerveuse & Cours',
        subtitle: 'Repos complet hors salle pour recharger le système nerveux avant le week-end',
        isRestDay: true,
        focusTags: ['Récupération', 'Mobilité douce', 'Sommeil'],
        estimatedMinutes: 0,
        jointFocusSummary: 'Marche légère quotidienne et hydratation ; laisse le genou gauche et l’épaule surcompenser.',
        slots: []
      },
      {
        dayId: 'pplul-d5-upper',
        dayNumber: 4,
        weekdayName: 'Vendredi',
        shortLabel: 'J4 · UPPER',
        title: 'Jour 4 : UPPER (Rappel Complet Haut du Corps)',
        subtitle: 'Accent Haut des Pecs (Smith Machine), Tirage Neutre et Superset Bras',
        isRestDay: false,
        focusTags: ['Haut des Pecs', 'Dos Neutre', 'Épaules', 'Superset Bras'],
        estimatedMinutes: 55,
        jointFocusSummary: 'Inclinaison modérée (30°) et prise neutre au tirage pour préserver l’épaule en fin de semaine.',
        slots: [
          {
            slotId: 'upper-slot-1',
            orderNumber: 1,
            slotTitle: '1. Développé Incliné (Smith Machine ou Haltères)',
            coachContextNote: '3 x 8-10 reps à 22,5 kg/côté (Smith) ou 22 kg/main (Haltères).',
            variants: [
              VARIANTS_LIBRARY.inclineSmith,
              VARIANTS_LIBRARY.inclineDumbbell,
              VARIANTS_LIBRARY.chestPressPlate
            ]
          },
          {
            slotId: 'upper-slot-2',
            orderNumber: 2,
            slotTitle: '2. Tirage Vertical Prise Neutre / Serrée',
            variants: [
              VARIANTS_LIBRARY.latPulldownNeutral,
              VARIANTS_LIBRARY.latPulldownWide,
              VARIANTS_LIBRARY.latPulldownPlateMachine
            ]
          },
          {
            slotId: 'upper-slot-3',
            orderNumber: 3,
            slotTitle: '3. Chest Press Convergente (À disques)',
            coachContextNote: 'Nouveau repère Basic-Fit : 27,5 kg/côté (3 x 8-10 reps).',
            variants: [
              VARIANTS_LIBRARY.chestPressPlate,
              VARIANTS_LIBRARY.chestPressMachine,
              VARIANTS_LIBRARY.pecDeck
            ]
          },
          {
            slotId: 'upper-slot-4',
            orderNumber: 4,
            slotTitle: '4. Élévations Latérales Poulie ou Machine Matrix',
            variants: [
              VARIANTS_LIBRARY.lateralRaiseMachine,
              VARIANTS_LIBRARY.lateralRaiseCable,
              VARIANTS_LIBRARY.lateralRaiseDumbbell
            ]
          },
          {
            slotId: 'upper-slot-5',
            orderNumber: 5,
            slotTitle: '5. Superset Bras (Curl Marteau + Triceps Poulie)',
            coachContextNote: 'Curl Marteau 12-14 kg enchaîné avec Triceps Poulie 21 kg.',
            variants: [
              VARIANTS_LIBRARY.armsSuperset,
              VARIANTS_LIBRARY.bicepsCableCurl,
              VARIANTS_LIBRARY.tricepsRopePushdown
            ]
          }
        ]
      },
      {
        dayId: 'pplul-d6-lower-b',
        dayNumber: 5,
        weekdayName: 'Samedi',
        shortLabel: 'J5 · LOWER B',
        title: 'Jour 5 : LOWER B (Focus Chaîne Postérieure & Volume)',
        subtitle: 'Renforcement ischios (Lying Leg Curl), abducteurs Matrix et volume jambes',
        isRestDay: false,
        focusTags: ['Chaîne Postérieure', 'Abducteurs', 'Quads', 'Abdos'],
        estimatedMinutes: 50,
        jointFocusSummary: 'La machine abducteurs Matrix en 3 x 15 stabilise le bassin et protège directement ton genou gauche.',
        slots: LOWER_B_SLOTS
      }
    ]
  },
  ulul: {
    id: 'ulul',
    code: 'Option B — Double Upper / Lower (4 Jours)',
    name: 'Double Upper / Lower (Efficacité & Récupération Basic-Fit)',
    daysPerWeek: 4,
    tagline: 'Le compromis le plus rentable avec la fatigue des études (3 vrais jours de repos)',
    coachVerdict:
      'C’est le compromis le plus rentable avec la fatigue des études. Il te donne 3 vrais jours de récupération nerveuse par semaine. Tu gardes une fréquence de 2 fois par muscle avec une intensité maximale à chaque séance sans finir rincé le vendredi.',
    pros: [
      '3 jours complets de repos (Mercredi, Samedi, Dimanche) pour absorber la charge des cours',
      'Fréquence optimale x2 par semaine sur tout le corps en seulement 4 déplacements à Basic-Fit',
      'Dominante Poussée le Lundi (Upper A) et Dominante Tirage/Largeur le Jeudi (Upper B)'
    ],
    scheduleSummary: 'Lun (Upper A) · Mar (Lower A) · Mer (Repos) · Jeu (Upper B) · Ven (Lower B) · Week-end (Repos)',
    days: [
      {
        dayId: 'ulul-d1-upper-a',
        dayNumber: 1,
        weekdayName: 'Lundi',
        shortLabel: 'LUN · UPPER A',
        title: 'Lundi — Upper A (Dominante Poussée)',
        subtitle: 'Shoulder Press + Chest Press Matrix en priorité + Rappel Dos & Superset Bras',
        isRestDay: false,
        focusTags: ['Dominante Poussée', 'Pecs', 'Épaules', 'Dos', 'Bras'],
        estimatedMinutes: 55,
        jointFocusSummary: 'Shoulder Press Basic-Fit en 1er pour chauffer l’épaule avant le Chest Press et le Pec Deck.',
        slots: [
          {
            slotId: 'ul-a-slot-1',
            orderNumber: 1,
            slotTitle: '1. Shoulder Press à disques (ou Matrix Guidée)',
            variants: [
              VARIANTS_LIBRARY.shoulderPressPlate,
              VARIANTS_LIBRARY.shoulderPressConvergent,
              VARIANTS_LIBRARY.shoulderPressDumbbell
            ]
          },
          {
            slotId: 'ul-a-slot-2',
            orderNumber: 2,
            slotTitle: '2. Chest Press Machine Matrix',
            variants: [
              VARIANTS_LIBRARY.chestPressMachine,
              VARIANTS_LIBRARY.chestPressPlate,
              VARIANTS_LIBRARY.chestPressDumbbell
            ]
          },
          {
            slotId: 'ul-a-slot-3',
            orderNumber: 3,
            slotTitle: '3. Tirage Vertical',
            variants: [
              VARIANTS_LIBRARY.latPulldownWide,
              VARIANTS_LIBRARY.latPulldownNeutral,
              VARIANTS_LIBRARY.latPulldownPlateMachine
            ]
          },
          {
            slotId: 'ul-a-slot-4',
            orderNumber: 4,
            slotTitle: '4. Pec Deck (Butterfly Matrix)',
            variants: [VARIANTS_LIBRARY.pecDeck, VARIANTS_LIBRARY.cableFlySeated]
          },
          {
            slotId: 'ul-a-slot-5',
            orderNumber: 5,
            slotTitle: '5. Superset Curl Biceps + Extension Triceps',
            variants: [
              VARIANTS_LIBRARY.armsSuperset,
              VARIANTS_LIBRARY.bicepsCableCurl,
              VARIANTS_LIBRARY.tricepsRopePushdown
            ]
          }
        ]
      },
      {
        dayId: 'ulul-d2-lower-a',
        dayNumber: 2,
        weekdayName: 'Mardi',
        shortLabel: 'MAR · LOWER A',
        title: 'Mardi — Lower A (Pré-fatigue & Protection Genou)',
        subtitle: 'Identique au Jour 3 (Legs A) : Leg Curl en n°1 puis Quads et Presse Matrix pieds hauts',
        isRestDay: false,
        focusTags: ['Ischios', 'Quads', 'Presse 86 kg', 'Abdos'],
        estimatedMinutes: 55,
        jointFocusSummary: 'Stabilisation du genou gauche par les ischios dès le début de séance.',
        slots: LEGS_A_SLOTS
      },
      {
        dayId: 'ulul-d3-rest',
        dayNumber: 3,
        weekdayName: 'Mercredi',
        shortLabel: 'MER · REPOS',
        title: 'Mercredi — Coupure Récupération Milieu de Semaine',
        subtitle: 'Journée dédiée aux études et à la régénération articulaire et nerveuse',
        isRestDay: true,
        focusTags: ['Repos Nerveux', 'Études'],
        estimatedMinutes: 0,
        jointFocusSummary: 'Récupération complète avant d’attaquer le bloc Jeudi/Vendredi.',
        slots: []
      },
      {
        dayId: 'ulul-d4-upper-b',
        dayNumber: 3,
        weekdayName: 'Jeudi',
        shortLabel: 'JEU · UPPER B',
        title: 'Jeudi — Upper B (Dominante Tirage & Largeur)',
        subtitle: 'Épaisseur du dos, Haut des pecs, 4 séries d’élévations latérales Matrix & Face Pull',
        isRestDay: false,
        focusTags: ['Dominante Tirage', 'Dos', 'Haut Pecs', 'Épaules 3D'],
        estimatedMinutes: 55,
        jointFocusSummary: '4 séries d’élévations latérales + Face Pull 45 lbs (9e cran) pour blinder et élargir les épaules.',
        slots: [
          {
            slotId: 'ul-b-slot-1',
            orderNumber: 1,
            slotTitle: '1. Rowing Assis Poulie Basse',
            variants: [
              VARIANTS_LIBRARY.seatedCableRow,
              VARIANTS_LIBRARY.chestSupportedRowMachine,
              VARIANTS_LIBRARY.inclineBenchDbRow
            ]
          },
          {
            slotId: 'ul-b-slot-2',
            orderNumber: 2,
            slotTitle: '2. Développé Incliné Smith Machine',
            variants: [
              VARIANTS_LIBRARY.inclineSmith,
              VARIANTS_LIBRARY.inclineDumbbell,
              VARIANTS_LIBRARY.chestPressPlate
            ]
          },
          {
            slotId: 'ul-b-slot-3',
            orderNumber: 3,
            slotTitle: '3. Tirage Vertical Prise Neutre',
            variants: [
              VARIANTS_LIBRARY.latPulldownNeutral,
              VARIANTS_LIBRARY.latPulldownWide,
              VARIANTS_LIBRARY.latPulldownPlateMachine
            ]
          },
          {
            slotId: 'ul-b-slot-4',
            orderNumber: 4,
            slotTitle: '4. Élévations Latérales Machine Matrix (4 Séries)',
            coachContextNote: 'Volume renforcé : 4 x 12-15 reps à 40 kg.',
            variants: [
              { ...VARIANTS_LIBRARY.lateralRaiseMachine, setsCount: 4, repsRangeText: '4 x 12-15 reps' },
              { ...VARIANTS_LIBRARY.lateralRaiseCable, setsCount: 4, repsRangeText: '4 x 12-15 reps' },
              { ...VARIANTS_LIBRARY.lateralRaiseDumbbell, setsCount: 4, repsRangeText: '4 x 12-15 reps' }
            ]
          },
          {
            slotId: 'ul-b-slot-5',
            orderNumber: 5,
            slotTitle: '5. Superset Face Pull (45 lbs) + Triceps Poulie (21 kg)',
            coachContextNote: 'Face Pull (3 x 15 à 45 lbs) + Triceps poulie (3 x 10 à 21 kg).',
            variants: [
              VARIANTS_LIBRARY.facePullCable,
              VARIANTS_LIBRARY.tricepsRopePushdown,
              VARIANTS_LIBRARY.reversePecDeck
            ]
          }
        ]
      },
      {
        dayId: 'ulul-d5-lower-b',
        dayNumber: 4,
        weekdayName: 'Vendredi',
        shortLabel: 'VEN · LOWER B',
        title: 'Vendredi — Lower B (Chaîne Postérieure & Volume)',
        subtitle: 'Identique au Jour 5 (Lower B) : Lying Leg Curl, Presse/Goblet, Leg Ext & Abducteurs Matrix',
        isRestDay: false,
        focusTags: ['Chaîne Postérieure', 'Abducteurs', 'Quads'],
        estimatedMinutes: 50,
        jointFocusSummary: 'Séance du vendredi suivie de 2 jours complets de repos le week-end.',
        slots: LOWER_B_SLOTS
      }
    ]
  }
};

export interface WeeklyHistoryEntry {
  weekLabel: string;
  weight: number;
  reps: number;
  isTargetAchieved: boolean;
}

export const INITIAL_WEEKLY_HISTORY: Record<string, WeeklyHistoryEntry[]> = {
  'bench-chest-press-machine': [
    { weekLabel: 'S-3', weight: 54, reps: 9, isTargetAchieved: false },
    { weekLabel: 'S-2', weight: 57, reps: 9, isTargetAchieved: false },
    { weekLabel: 'Ancien', weight: 59, reps: 10, isTargetAchieved: false },
    { weekLabel: 'Cible +1', weight: 64, reps: 8, isTargetAchieved: true }
  ],
  'bench-chest-press-plate': [
    { weekLabel: 'S-3', weight: 22.5, reps: 9, isTargetAchieved: false },
    { weekLabel: 'S-2', weight: 25, reps: 8, isTargetAchieved: false },
    { weekLabel: 'Ancien', weight: 25, reps: 10, isTargetAchieved: false },
    { weekLabel: 'Cible +1', weight: 27.5, reps: 8, isTargetAchieved: true }
  ],
  'bench-incline-smith': [
    { weekLabel: 'S-3', weight: 17.5, reps: 9, isTargetAchieved: false },
    { weekLabel: 'S-2', weight: 20, reps: 8, isTargetAchieved: false },
    { weekLabel: 'Ancien', weight: 20, reps: 10, isTargetAchieved: false },
    { weekLabel: 'Cible +1', weight: 22.5, reps: 8, isTargetAchieved: true }
  ],
  'bench-db-press': [
    { weekLabel: 'S-3', weight: 18, reps: 10, isTargetAchieved: false },
    { weekLabel: 'S-2', weight: 20, reps: 9, isTargetAchieved: false },
    { weekLabel: 'Ancien', weight: 20, reps: 10, isTargetAchieved: false },
    { weekLabel: 'Cible +1', weight: 22, reps: 8, isTargetAchieved: true }
  ],
  'bench-pec-deck': [
    { weekLabel: 'S-3', weight: 79, reps: 11, isTargetAchieved: false },
    { weekLabel: 'S-2', weight: 86, reps: 10, isTargetAchieved: false },
    { weekLabel: 'Ancien', weight: 86, reps: 12, isTargetAchieved: false },
    { weekLabel: 'Cible +1', weight: 91, reps: 10, isTargetAchieved: true }
  ],
  'bench-lat-pulldown': [
    { weekLabel: 'S-3', weight: 45, reps: 10, isTargetAchieved: false },
    { weekLabel: 'S-2', weight: 52, reps: 8, isTargetAchieved: false },
    { weekLabel: 'Ancien', weight: 52, reps: 10, isTargetAchieved: false },
    { weekLabel: 'Cible +1', weight: 59, reps: 8, isTargetAchieved: true }
  ],
  'bench-seated-row': [
    { weekLabel: 'S-3', weight: 45, reps: 10, isTargetAchieved: false },
    { weekLabel: 'S-2', weight: 52, reps: 8, isTargetAchieved: false },
    { weekLabel: 'Ancien', weight: 52, reps: 10, isTargetAchieved: false },
    { weekLabel: 'Cible +1', weight: 59, reps: 8, isTargetAchieved: true }
  ],
  'bench-shoulder-press-plate': [
    { weekLabel: 'S-3', weight: 20, reps: 8, isTargetAchieved: false },
    { weekLabel: 'S-2', weight: 20, reps: 10, isTargetAchieved: false },
    { weekLabel: 'Ancien', weight: 20, reps: 10, isTargetAchieved: false },
    { weekLabel: 'Cible +1', weight: 22.5, reps: 8, isTargetAchieved: true }
  ],
  'bench-shoulder-press-convergent': [
    { weekLabel: 'S-3', weight: 27, reps: 10, isTargetAchieved: false },
    { weekLabel: 'S-2', weight: 32, reps: 8, isTargetAchieved: false },
    { weekLabel: 'Ancien', weight: 32, reps: 10, isTargetAchieved: false },
    { weekLabel: 'Cible +1', weight: 36, reps: 8, isTargetAchieved: true }
  ],
  'bench-lateral-raise-machine': [
    { weekLabel: 'S-3', weight: 32, reps: 14, isTargetAchieved: false },
    { weekLabel: 'S-2', weight: 36, reps: 12, isTargetAchieved: false },
    { weekLabel: 'Ancien', weight: 36, reps: 15, isTargetAchieved: false },
    { weekLabel: 'Cible +1', weight: 41, reps: 12, isTargetAchieved: true }
  ],
  'bench-face-pull': [
    { weekLabel: 'S-3', weight: 15, reps: 13, isTargetAchieved: false },
    { weekLabel: 'S-2', weight: 17.5, reps: 14, isTargetAchieved: false },
    { weekLabel: 'Ancien', weight: 17.5, reps: 15, isTargetAchieved: false },
    { weekLabel: 'Cible +1', weight: 20, reps: 12, isTargetAchieved: true }
  ],
  'bench-leg-curl': [
    { weekLabel: 'S-3', weight: 41, reps: 11, isTargetAchieved: false },
    { weekLabel: 'S-2', weight: 45, reps: 10, isTargetAchieved: false },
    { weekLabel: 'Ancien', weight: 45, reps: 12, isTargetAchieved: false },
    { weekLabel: 'Cible +1', weight: 50, reps: 10, isTargetAchieved: true }
  ],
  'bench-leg-extension': [
    { weekLabel: 'S-3', weight: 41, reps: 11, isTargetAchieved: false },
    { weekLabel: 'S-2', weight: 45, reps: 10, isTargetAchieved: false },
    { weekLabel: 'Ancien', weight: 45, reps: 12, isTargetAchieved: false },
    { weekLabel: 'Cible +1', weight: 50, reps: 10, isTargetAchieved: true }
  ],
  'bench-leg-press': [
    { weekLabel: 'S-3', weight: 70, reps: 11, isTargetAchieved: false },
    { weekLabel: 'S-2', weight: 79, reps: 10, isTargetAchieved: false },
    { weekLabel: 'Ancien', weight: 79, reps: 12, isTargetAchieved: false },
    { weekLabel: 'Cible +1', weight: 86, reps: 10, isTargetAchieved: true }
  ],
  'bench-arms-cable': [
    { weekLabel: 'S-3', weight: 17.5, reps: 10, isTargetAchieved: false },
    { weekLabel: 'S-2', weight: 20, reps: 11, isTargetAchieved: false },
    { weekLabel: 'Ancien', weight: 20, reps: 12, isTargetAchieved: false },
    { weekLabel: 'Cible +1', weight: 22.5, reps: 10, isTargetAchieved: true }
  ]
};

export const MUSCLE_ZONE_LABELS: Record<MuscleZone, string> = {
  'pecs-mid': 'Pectoraux (Faisceau Moyen)',
  'pecs-upper': 'Haut des Pectoraux (Claviculaire)',
  'delts-front': 'Deltoïde Antérieur',
  'delts-side': 'Deltoïde Latéral (Largeur)',
  'delts-rear': 'Deltoïde Postérieur & Coiffe',
  lats: 'Grand Dorsal (Largeur Dos)',
  'mid-back': 'Trapèzes Moyens & Rhomboïdes',
  biceps: 'Biceps Brachial & Brachial',
  triceps: 'Triceps Brachial',
  quads: 'Quadriceps (Vaste Interne/Externe)',
  hamstrings: 'Ischio-Jambiers',
  glutes: 'Grands Fessiers',
  calves: 'Mollets (Jumeaux & Soléaire)',
  abs: 'Grand Droit & Transverse',
  abductors: 'Moyen Fessier & Abducteurs'
};

/**
 * Retourne la liste officielle des charges en kg disponibles sur les équipements Basic-Fit
 * (Colonnes Matrix en kg, Tour à poulies en kg, Rack d'haltères pairs en kg, Disques olympiques).
 */
export function getBasicFitWeightsKg(variant: ExerciseVariant): number[] {
  if (variant.unit === 'poids du corps') {
    return [0, 5, 10, 15, 20];
  }
  if (variant.unit === 'kg/main' || variant.equipmentType === 'Haltères Basic-Fit') {
    // Haltères Basic-Fit en kg (de 2 en 2 kg)
    return [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40];
  }
  if (
    variant.unit === 'kg/côté' ||
    variant.equipmentType === 'Pure Strength à disques' ||
    variant.equipmentType === 'Smith Machine Basic-Fit'
  ) {
    // Disques Basic-Fit (1.25, 2.5, 5, 10, 15, 20 kg par côté)
    return [5, 7.5, 10, 11.25, 12.5, 15, 16.25, 17.5, 20, 21.25, 22.5, 25, 26.25, 27.5, 30, 32.5, 35, 37.5, 40, 45, 50];
  }
  if (variant.equipmentType === 'Tour Poulie Basic-Fit') {
    // Poulie réglable Basic-Fit en kg (paliers de 2,5 kg)
    return [2.5, 5, 7.5, 10, 12.5, 15, 17.5, 20, 22.5, 25, 27.5, 30, 32.5, 35, 37.5, 40, 45, 50];
  }
  // Colonne guidée Matrix Basic-Fit en kg (plaques officielles converties en kg : 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 52, 54, 59, 64, 68, 73, 77, 79, 82, 86, 91, 95, 100, 107, 113, 122 kg)
  return [9, 14, 18, 23, 27, 32, 36, 39, 41, 45, 50, 52, 54, 59, 61, 64, 66, 68, 70, 73, 77, 79, 82, 86, 91, 95, 100, 104, 109, 113, 122];
}

export function getNextBasicFitWeight(
  current: number,
  direction: 1 | -1,
  variant: ExerciseVariant
): number {
  const steps = getBasicFitWeightsKg(variant);
  if (direction === 1) {
    const next = steps.find((w) => w > current + 0.01);
    return next !== undefined ? next : Number((current + 2.5).toFixed(2));
  } else {
    const prevSteps = steps.filter((w) => w < current - 0.01);
    return prevSteps.length > 0 ? prevSteps[prevSteps.length - 1] : Math.max(0, Number((current - 2.5).toFixed(2)));
  }
}

export function getNearbyBasicFitWeights(
  current: number,
  variant: ExerciseVariant
): number[] {
  const steps = getBasicFitWeightsKg(variant);
  let closestIdx = 0;
  let minDiff = Infinity;
  steps.forEach((w, idx) => {
    const diff = Math.abs(w - current);
    if (diff < minDiff) {
      minDiff = diff;
      closestIdx = idx;
    }
  });
  const start = Math.max(0, Math.min(steps.length - 5, closestIdx - 2));
  return steps.slice(start, start + 5);
}

