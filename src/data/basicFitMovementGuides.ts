import { ExerciseVariant } from './workoutData';

export interface BasicFitMovementGuide {
  machineRef: string;
  basicFitZone: 'Zone Machines Guidées Matrix' | 'Zone Poids Libres & Pure Strength' | 'Tour Multipoulie (Cable Crossover)' | 'Zone Fonctionnelle / Abdos';
  tempoCode: string;
  breathingCue: string;
  seatAndPinSetup: string[];
  executionPhases: {
    phaseTitle: string;
    cue: string;
    durationTag: string;
  }[];
  commonMistakes: string[];
  jointProtectionProTip: string;
}

const MOVEMENT_GUIDES_BY_VARIANT_ID: Record<string, BasicFitMovementGuide> = {
  'var-shoulder-press-plate': {
    machineRef: 'Pure Strength / Magnum — Shoulder Press Convergente à Disques',
    basicFitZone: 'Zone Poids Libres & Pure Strength',
    tempoCode: 'Tempo 2-0-1-0 (2s descente · 1s poussée)',
    breathingCue: 'Inspire en contrôlant la descente vers les épaules, expire puissamment en poussant vers le haut.',
    seatAndPinSetup: [
      'Siège jaune au cran 4 ou 5 : les poignées en position basse doivent arriver pile au niveau du menton / haut des clavicules.',
      'Charge 1 disque de 20 kg + 1 disque de 2,5 kg de chaque côté (vérifie la symétrie).',
      'Saisis les poignées neutres (paumes face à face) ou semi-pronation avancées pour libérer l’espace sous-acromial.'
    ],
    executionPhases: [
      {
        phaseTitle: '1. Ancrage & Départ',
        cue: 'Plaque le bas du dos et les omoplates contre le dossier, pieds fermement ancrés au sol, coudes légèrement avancés (jamais tirés derrière le buste).',
        durationTag: 'Départ'
      },
      {
        phaseTitle: '2. Poussée Convergente',
        cue: 'Presse les bras vers le haut suivant l’arc convergent naturel de la machine sans claquer les coudes à 100% en haut.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '3. Contraction Haut',
        cue: 'Garde la tension dans les deltoïdes antérieurs et moyens en haut du mouvement pendant une demi-seconde.',
        durationTag: '0.5 sec'
      },
      {
        phaseTitle: '4. Descente Contrôlée',
        cue: 'Freine la charge sur 2 secondes jusqu’à ce que les poignées reviennent à hauteur du menton (sans poser les butées).',
        durationTag: '2 sec'
      }
    ],
    commonMistakes: [
      'Cambrer excessivement le bas du dos en décollant les fesses du siège.',
      'Descendre trop bas sous le menton (stress inutile sur la capsule antérieure de l’épaule).',
      'Verrouiller brutalement les coudes en haut.'
    ],
    jointProtectionProTip: 'En n°1 de ta séance Push/Upper, fais toujours 2 séries d’échauffement progressives (10 kg puis 15 kg/côté) avant de mettre tes 22,5 kg/côté.'
  },

  'var-shoulder-press-convergent': {
    machineRef: 'Matrix Ultra / Versa G7-S23 — Shoulder Press Guidée (Colonne kg)',
    basicFitZone: 'Zone Machines Guidées Matrix',
    tempoCode: 'Tempo 2-0-1-1 (Contrôle continu)',
    breathingCue: 'Inspire sur la retenue excentrique, expire pendant la montée.',
    seatAndPinSetup: [
      'Règle le siège jaune (cran 4-5) pour que les poignées démarrent à hauteur de la mâchoire.',
      'Insère la goupille jaune à 36 kg sur la colonne Matrix (utilise le poids additionnel +2,3 kg si besoin de palier intermédiaire).',
      'Privilégie les poignées intérieures NEUTRES (paumes face à face) pour protéger ta coiffe des rotateurs.'
    ],
    executionPhases: [
      {
        phaseTitle: '1. Mise sous tension',
        cue: 'Abaisse les épaules loin des oreilles, gaine les abdos et garde la tête posée contre l’appui-tête Matrix.',
        durationTag: 'Départ'
      },
      {
        phaseTitle: '2. Montée Guidée',
        cue: 'Pousse verticalement de manière fluide sans à-coup, en gardant les avant-bras perpendiculaires au sol.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '3. Maintien Haut',
        cue: 'Stoppe juste avant le verrouillage articulaire complet des coudes pour garder la charge sur l’épaule.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '4. Retour Freiné',
        cue: 'Redescends en 2 secondes sans laisser les plaques de la colonne Matrix s’entrechoquer.',
        durationTag: '2 sec'
      }
    ],
    commonMistakes: [
      'Hausser les trapèzes vers les oreilles en fin de poussée.',
      'Laisser reposer la pile de poids entre chaque répétition.',
      'Prendre la prise très large pronation si l’épaule est sensible.'
    ],
    jointProtectionProTip: 'La prise neutre sur la Matrix Shoulder Press place l’humérus dans le plan scapulaire idéal (zéro conflit sous-acromial).'
  },

  'var-chest-press-machine': {
    machineRef: 'Matrix Ultra G7-S13 — Chest Press Guidée Assise',
    basicFitZone: 'Zone Machines Guidées Matrix',
    tempoCode: 'Tempo 2-0-1-1 (2s excentrique · 1s contraction)',
    breathingCue: 'Inspire en ouvrant la cage thoracique à la descente, expire en pressant les poignées.',
    seatAndPinSetup: [
      'Siège jaune réglé au cran 5 ou 6 : les poignées doivent être alignées avec le milieu/bas des pectoraux (ligne des mamelons), jamais au niveau du cou.',
      'Goupille sur 64 kg (ou 59 kg + palier additionnel).',
      'Serre et abaisse tes omoplates contre le dossier noir avant même de pousser la première répétition.'
    ],
    executionPhases: [
      {
        phaseTitle: '1. Rétraction Scapulaire',
        cue: 'Bombe le torse, serre les omoplates en arrière et vers le bas, coudes fléchis à ~60° sous la ligne des épaules.',
        durationTag: 'Départ'
      },
      {
        phaseTitle: '2. Poussée Pectorale',
        cue: 'Pousse les poignées devant toi en imaginant vouloir rapprocher tes coudes l’un vers l’autre.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '3. Contraction Pic',
        cue: 'Contracte volontairement les pectoraux 1 seconde bras tendus (sans décoller les épaules du dossier).',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '4. Étirement Contrôlé',
        cue: 'Ramène les poignées en 2 secondes jusqu’à sentir un étirement franc des pectoraux, poignets alignés aux avant-bras.',
        durationTag: '2 sec'
      }
    ],
    commonMistakes: [
      'Régler le siège trop bas (les poignées arrivent aux épaules et surchargent le deltoïde antérieur).',
      'Enrouler les épaules vers l’avant en fin de poussée.',
      'Casser les poignets vers l’arrière.'
    ],
    jointProtectionProTip: 'Garde les coudes abaissés à 45-60° par rapport au buste (jamais à 90° à l’horizontale) pour protéger l’épaule tout en recrutant 100% des fibres pectorales.'
  },

  'var-chest-press-plate': {
    machineRef: 'Pure Strength / Magnum — Chest Press Convergente à Disques',
    basicFitZone: 'Zone Poids Libres & Pure Strength',
    tempoCode: 'Tempo 2-0-1-1',
    breathingCue: 'Inspire profondément pendant la descente, expire sur la poussée convergente.',
    seatAndPinSetup: [
      'Siège au cran intermédiaire pour aligner les poignées avec le milieu du sternum.',
      'Charge 27,5 kg par côté (1 disque 20 kg + 1 disque 5 kg + 1 disque 2,5 kg sur chaque bras).',
      'Pieds bien à plat au sol pour stabiliser le bassin sans cambrure excessive.'
    ],
    executionPhases: [
      {
        phaseTitle: '1. Gainage & Omoplates',
        cue: 'Fixe les omoplates contre le dossier, cage thoracique haute.',
        durationTag: 'Départ'
      },
      {
        phaseTitle: '2. Poussée Symétrique',
        cue: 'Pousse les deux bras indépendants à la même vitesse jusqu’en haut de la convergence.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '3. Squeeze Central',
        cue: 'Profite de la trajectoire convergente pour serrer fort l’intérieur des pectoraux en haut.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '4. Descente Sans Rebond',
        cue: 'Contrôle la descente sur 2 secondes complètes sans rebondir en bas.',
        durationTag: '2 sec'
      }
    ],
    commonMistakes: [
      'Pousser plus vite avec le bras dominant.',
      'Décoller la tête et les épaules du dossier.',
      'Relâcher la tension en bas du mouvement.'
    ],
    jointProtectionProTip: 'Les bras indépendants obligent chaque épaule à se stabiliser : arrête la descente dès que les coudes arrivent au niveau du buste.'
  },

  'var-incline-smith': {
    machineRef: 'Smith Machine Guidée Basic-Fit + Banc Inclinable à 30°',
    basicFitZone: 'Zone Poids Libres & Pure Strength',
    tempoCode: 'Tempo 2-1-1-0 (Pause 1cm au-dessus du haut des pecs)',
    breathingCue: 'Inspire en descendant la barre vers les clavicules, expire en poussant.',
    seatAndPinSetup: [
      'Place un banc mobile Basic-Fit sous la Smith Machine et incline le dossier à 30° (cran 2 ou 3, jamais 45° qui cible trop les épaules).',
      'Règle OBLIGATOIREMENT les deux butées de sécurité (stops rouges/jaunes) juste sous la hauteur de ta poitrine.',
      'Avance ou recule le banc pour que la barre guidée descende pile sur le haut des pectoraux (2-3 cm sous les clavicules).'
    ],
    executionPhases: [
      {
        phaseTitle: '1. Décrochage Sécurisé',
        cue: 'Tourne les poignets pour décrocher la barre, omoplates serrées et pieds ancrés au sol.',
        durationTag: 'Départ'
      },
      {
        phaseTitle: '2. Descente Clavicule',
        cue: 'Descends la barre en 2 secondes vers le haut du sternum en gardant les coudes rentrés à 45°.',
        durationTag: '2 sec'
      },
      {
        phaseTitle: '3. Point Bas Contrôlé',
        cue: 'Marque un micro-arrêt de 0,5s à 1 cm de la poitrine (sans faire rebondir la barre sur le thorax).',
        durationTag: '0.5 sec'
      },
      {
        phaseTitle: '4. Poussée Haut des Pecs',
        cue: 'Presse la barre vers le haut et verrouille les crochets uniquement après la dernière répétition.',
        durationTag: '1 sec'
      }
    ],
    commonMistakes: [
      'Mettre le banc à 45° ou 60° (transforme l’exercice en développé militaire).',
      'Ouvrir les coudes à 90° sous la barre.',
      'Oublier de régler les butées de sécurité de la Smith Machine.'
    ],
    jointProtectionProTip: 'L’angle de 30° sur la Smith Machine est le sweet-spot anatomique pour le faisceau claviculaire sans pincement d’épaule.'
  },

  'var-pec-deck': {
    machineRef: 'Matrix Ultra G7-S22 — Pec Fly / Rear Delt (Butterfly)',
    basicFitZone: 'Zone Machines Guidées Matrix',
    tempoCode: 'Tempo 2-0-1-2 (2s contraction isométrique au centre)',
    breathingCue: 'Inspire à l’ouverture des bras, expire en refermant devant le sternum.',
    seatAndPinSetup: [
      'Place les deux bras articulés du haut aux crans n°2 ou n°3 (mode Pec Fly devant toi, pas trop en arrière pour protéger l’épaule).',
      'Règle le siège jaune pour que tes mains/poignées soient à la hauteur du milieu des pectoraux.',
      'Goupille à 91 kg sur la colonne Matrix.'
    ],
    executionPhases: [
      {
        phaseTitle: '1. Ouverture Modérée',
        cue: 'Saisis les poignées un bras après l’autre, coudes légèrement fléchis et orientés vers l’extérieur.',
        durationTag: 'Départ'
      },
      {
        phaseTitle: '2. Adduction Pectorale',
        cue: 'Ramène les poignées en arc de cercle comme si tu entourais un tonneau, en pensant à rapprocher tes biceps.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '3. Squeeze Isométrique',
        cue: 'Maintiens les poignées proches l’une de l’autre pendant 1 à 2 secondes en contractant fort les pectoraux.',
        durationTag: '1.5 sec'
      },
      {
        phaseTitle: '4. Retour Limité',
        cue: 'Ouvre les bras en 2 secondes et stoppe dès que tes mains arrivent dans l’alignement du buste (n’étire pas derrière l’épaule).',
        durationTag: '2 sec'
      }
    ],
    commonMistakes: [
      'Régler les bras de départ trop loin en arrière (hyper-étirement dangereux pour le tendon du pectoral et l’épaule).',
      'Plier complètement les coudes et transformer le mouvement en press.',
      'Décoller le dos du dossier.'
    ],
    jointProtectionProTip: 'Garde toujours une légère flexion fixe des coudes (~15°) du début à la fin du mouvement.'
  },

  'var-lateral-machine': {
    machineRef: 'Matrix Ultra G7-S21 — Lateral Raise Machine (Élévations Latérales)',
    basicFitZone: 'Zone Machines Guidées Matrix',
    tempoCode: 'Tempo 2-0-1-1 (Montée par les coudes)',
    breathingCue: 'Expire en montant les coudes à l’horizontale, inspire en freinant la descente.',
    seatAndPinSetup: [
      'Règle le siège jaune pour que l’axe de rotation rouge/jaune de la machine soit exactement aligné avec l’articulation de tes épaules.',
      'Place tes coudes contre les boudins rembourrés et tiens les poignées sans les serrer fort.',
      'Goupille à 41 kg.'
    ],
    executionPhases: [
      {
        phaseTitle: '1. Posture & Trapèzes Bas',
        cue: 'Relâche complètement les trapèzes supérieurs (épaules basses) et colle le buste contre l’appui.',
        durationTag: 'Départ'
      },
      {
        phaseTitle: '2. Élévation par les Coudes',
        cue: 'Pousse contre les coussins uniquement avec la pointe des coudes (pas avec les mains) jusqu’à l’horizontale (90°).',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '3. Pause Horizontale',
        cue: 'Marque 1 seconde de maintien quand les bras sont parallèles au sol.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '4. Descente Sous Tension',
        cue: 'Redescends en 2 secondes et repars juste avant que les plaques ne touchent en bas.',
        durationTag: '2 sec'
      }
    ],
    commonMistakes: [
      'Monter les coudes plus haut que les épaules (recrute les trapèzes au lieu du deltoïde latéral).',
      'Donner un coup de rein pour lancer la charge.',
      'Siège trop bas (conflit d’épaule).'
    ],
    jointProtectionProTip: 'Pense à pousser les murs sur les côtés avec tes coudes plutôt que de lever vers le plafond.'
  },

  'var-triceps-rope': {
    machineRef: 'Tour Multipoulie Basic-Fit — Poulie Haute avec Corde Double',
    basicFitZone: 'Tour Multipoulie (Cable Crossover)',
    tempoCode: 'Tempo 2-0-1-1 (Coudes vissés aux côtes)',
    breathingCue: 'Expire en tendant les bras et en écartant la corde en bas, inspire à la remontée.',
    seatAndPinSetup: [
      'Fixe le chariot de la poulie tout en haut de la colonne Basic-Fit et attache la corde à double nœud.',
      'Goupille sur 22,5 kg.',
      'Recule d’un demi-pas et incline légèrement le buste de 10-15° vers l’avant.'
    ],
    executionPhases: [
      {
        phaseTitle: '1. Verrouillage des Coudes',
        cue: 'Colle tes coudes contre tes côtes : seules les articulations des coudes doivent bouger.',
        durationTag: 'Départ'
      },
      {
        phaseTitle: '2. Extension & Écartement',
        cue: 'Pousse la corde vers le bas et écarte les deux extrémités vers l’extérieur des cuisses en fin de course.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '3. Contraction Triceps',
        cue: 'Verrouille les bras tendus en bas pendant 1 seconde complète pour recruter la longue portion et le vaste externe.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '4. Remontée Contrôlée',
        cue: 'Laisse remonter les mains jusqu’à hauteur du sternum sans jamais laisser les coudes avancer.',
        durationTag: '2 sec'
      }
    ],
    commonMistakes: [
      'Bouger les épaules et les coudes d’avant en arrière (transforme le mouvement en pull-over).',
      'Se pencher complètement par-dessus la corde pour appuyer avec son poids du corps.',
      'Ne pas écarter la corde en bas.'
    ],
    jointProtectionProTip: 'Garder les poignets neutres dans l’axe des avant-bras protège l’épitrochlée du coude.'
  },

  'var-lat-pulldown-wide': {
    machineRef: 'Matrix Ultra G7-S33 — Lat Pulldown (Tirage Vertical Poulie Haute)',
    basicFitZone: 'Zone Machines Guidées Matrix',
    tempoCode: 'Tempo 2-0-1-1 (Tirage vers le haut des pecs)',
    breathingCue: 'Inspire en étirant les dorsaux en haut, expire en tirant la barre vers les clavicules.',
    seatAndPinSetup: [
      'Ajuste les boudins de maintien des cuisses pour que tes jambes soient fermement bloquées sans lever les talons.',
      'Goupille sur 59 kg.',
      'Saisis la barre longue juste au début de la courbure (environ 1,5x la largeur des épaules), pouces par-dessus la barre (prise suicide/crochet).'
    ],
    executionPhases: [
      {
        phaseTitle: '1. Décrochage & Dépression',
        cue: 'Assieds-toi, incline le buste de 10-15° en arrière, bombe le torse et abaisse les omoplates en premier.',
        durationTag: 'Départ'
      },
      {
        phaseTitle: '2. Tirage par les Coudes',
        cue: 'Tire la barre vers le haut de la poitrine (clavicules) en dirigeant tes coudes vers tes poches arrière.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '3. Contraction Dorsale',
        cue: 'Maintiens la barre au niveau du menton/clavicules pendant 1s en serrant les grands dorsaux.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '4. Étirement Complet',
        cue: 'Remonte la barre en 2 secondes jusqu’à l’extension des bras tout en gardant le buste gainé.',
        durationTag: '2 sec'
      }
    ],
    commonMistakes: [
      'Tirer la barre derrière la nuque (extrêmement dangereux pour l’épaule et les cervicales).',
      'Se balancer en arrière à 45° comme un rameur.',
      'Tirer avec les poignets et les biceps en enroulant les épaules en avant.'
    ],
    jointProtectionProTip: 'Imagine que tes mains sont de simples crochets et concentre-toi uniquement sur la trajectoire de tes coudes vers le bas.'
  },

  'var-seated-row-cable': {
    machineRef: 'Matrix G7-S34 — Seated Cable Row (Rowing Assis Poulie Basse)',
    basicFitZone: 'Zone Machines Guidées Matrix',
    tempoCode: 'Tempo 2-0-1-1 (1s pause au nombril)',
    breathingCue: 'Expire en tirant la poignée au nombril, inspire en contrôlant le retour.',
    seatAndPinSetup: [
      'Pose les pieds sur les cale-pieds noirs avec les genoux légèrement fléchis (ne verrouille jamais le genou gauche).',
      'Goupille à 59 kg avec la double poignée triangle V (prise neutre serrée) ou barre moyenne.',
      'Redresse le buste à la verticale (90° par rapport au banc) avant de commencer.'
    ],
    executionPhases: [
      {
        phaseTitle: '1. Posture Neutre',
        cue: 'Dos plat et vertical, abdos gainés, bras tendus devant toi avec un léger étirement des omoplates.',
        durationTag: 'Départ'
      },
      {
        phaseTitle: '2. Tirage Horizontal',
        cue: 'Initie le mouvement en resserrant les omoplates puis tire la poignée vers le bas du sternum / nombril.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '3. Serrage Rhomboïdes',
        cue: 'Colle les coudes le long des flancs et serre le milieu du dos pendant 1 seconde complète.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '4. Retour Sans Arrondir',
        cue: 'Laisse repartir les bras en 2 secondes sans jamais arrondir le bas du dos.',
        durationTag: '2 sec'
      }
    ],
    commonMistakes: [
      'Faire un mouvement d’essuie-glace avec le bas du dos d’avant en arrière.',
      'Hausser les épaules en tirant la poignée vers le cou.',
      'Tendre complètement les genoux sur les cale-pieds.'
    ],
    jointProtectionProTip: 'Garde toujours une flexion souple de ~20° dans ton genou gauche sur les cale-pieds pour zéro tension articulaire.'
  },

  'var-incline-db-row': {
    machineRef: 'Banc Inclinable Basic-Fit (30-45°) + Haltères Octogonaux',
    basicFitZone: 'Zone Poids Libres & Pure Strength',
    tempoCode: 'Tempo 2-0-1-1 (Zéro triche lombaire)',
    breathingCue: 'Expire en tirant les haltères vers les hanches, inspire à la descente.',
    seatAndPinSetup: [
      'Règle un banc Basic-Fit à 30° ou 45° d’inclinaison.',
      'Prends une paire d’haltères de 16 ou 18 kg et allonge-toi à plat ventre, le sternum au bord supérieur du dossier.',
      'Pose les pointes de pieds au sol pour te stabiliser sans forcer sur le genou gauche.'
    ],
    executionPhases: [
      {
        phaseTitle: '1. Suspension Libre',
        cue: 'Laisse pendre les haltères à la verticale, poitrine écrasée contre le banc.',
        durationTag: 'Départ'
      },
      {
        phaseTitle: '2. Tirage en J vers les Hanches',
        cue: 'Tire les haltères vers l’arrière en visant tes hanches (trajectoire en courbe) pour cibler le grand dorsal.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '3. Contraction Haute',
        cue: 'Serre les omoplates 1 seconde en haut sans décoller le sternum du dossier.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '4. Descente Verticale',
        cue: 'Redescends en 2 secondes jusqu’à l’étirement complet.',
        durationTag: '2 sec'
      }
    ],
    commonMistakes: [
      'Décoller le torse du banc en donnant un coup de rein.',
      'Tirer les haltères vers les épaules en pliant trop les coudes (cible les biceps au lieu du dos).',
      'Casser la nuque en regardant le miroir devant.'
    ],
    jointProtectionProTip: 'Cet exercice supprime 100% de la compression lombaire et ne met aucune charge sur ton genou gauche.'
  },

  'var-face-pull': {
    machineRef: 'Tour Multipoulie Basic-Fit — Poulie Haute/Visage avec Corde',
    basicFitZone: 'Tour Multipoulie (Cable Crossover)',
    tempoCode: 'Tempo 2-0-1-2 (Rotation externe 2s au front)',
    breathingCue: 'Expire en tirant vers le front et en tournant les pouces vers l’arrière.',
    seatAndPinSetup: [
      'Règle la poulie à hauteur du haut de ton sternum ou de ton visage.',
      'Goupille à 20 kg (9e cran / 45 lbs sur les colonnes mixtes).',
      'Saisis la corde en prise neutre (pouces dirigés vers toi / vers l’arrière).'
    ],
    executionPhases: [
      {
        phaseTitle: '1. Mise en Tension',
        cue: 'Recule d’un pas, bras tendus devant toi, genoux souples et abdos gainés.',
        durationTag: 'Départ'
      },
      {
        phaseTitle: '2. Tirage & Ouverture',
        cue: 'Tire le milieu de la corde vers tes yeux/front tout en écartant les mains de chaque côté de la tête.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '3. Double Biceps Rotation Externe',
        cue: 'Finis en position "double biceps" (poignets derrière la ligne des coudes) et maintiens 2 secondes.',
        durationTag: '2 sec'
      },
      {
        phaseTitle: '4. Retour Contrôlé',
        cue: 'Ramène les bras tendus en 2 secondes en gardant les épaules basses.',
        durationTag: '2 sec'
      }
    ],
    commonMistakes: [
      'Mettre trop lourd et se pencher en arrière.',
      'Tirer vers le menton avec les coudes vers le bas (devient un tirage trapèzes).',
      'Ne pas faire la rotation externe des poignets en fin de mouvement.'
    ],
    jointProtectionProTip: 'Indispensable pour blinder l’infra-épineux et le petit rond : c’est ton assurance-vie pour progresser aux développés sans douleur d’épaule.'
  },

  'var-seated-leg-curl': {
    machineRef: 'Matrix Ultra G7-S72 — Seated Leg Curl (Ischios Assis)',
    basicFitZone: 'Zone Machines Guidées Matrix',
    tempoCode: 'Tempo 2-0-1-1 (Priorité N°1 Genou Gauche)',
    breathingCue: 'Expire en fléchissant les jambes sous le siège, inspire en remontant lentement.',
    seatAndPinSetup: [
      'Avance ou recule le dossier jaune pour que l’arrière de tes genoux épouse le bord du siège (axe de rotation aligné au genou).',
      'Place le rouleau inférieur juste au-dessus des chevilles (sur le bas des mollets / tendon d’Achille).',
      'Abaisse fermement le boudin supérieur sur le bas de tes cuisses (juste au-dessus des rotules) pour verrouiller le bassin.'
    ],
    executionPhases: [
      {
        phaseTitle: '1. Étirement Initial & Pieds Flex',
        cue: 'Assieds-toi bien au fond, tire les pointes de pieds vers tes tibias (dorsiflexion) et tiens les poignées.',
        durationTag: 'Départ'
      },
      {
        phaseTitle: '2. Flexion Complète',
        cue: 'Plie les genoux en ramenant les talons le plus loin possible sous le siège Matrix.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '3. Contraction Ischios',
        cue: 'Maintiens la contraction maximale en bas pendant 1 seconde complète.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '4. Remontée Sans Hyper-Extension',
        cue: 'Contrôle la remontée sur 2 secondes et stoppe juste avant de claquer les genoux à 180° en haut.',
        durationTag: '2 sec'
      }
    ],
    commonMistakes: [
      'Ne pas serrer suffisamment le boudin des cuisses (les fesses décollent et le genou perd son alignement).',
      'Relâcher brusquement la charge en haut (risque d’hyper-extension sur le genou gauche).',
      'Commencer la séance jambes par la presse sans avoir chauffé les ischios ici.'
    ],
    jointProtectionProTip: 'Faire le Seated Leg Curl en 1er exercice gorge de sang l’arrière du genou gauche et active la co-contraction protectrice des ischios.'
  },

  'var-leg-extension': {
    machineRef: 'Matrix Ultra G7-S71 — Leg Extension (Quadriceps)',
    basicFitZone: 'Zone Machines Guidées Matrix',
    tempoCode: 'Tempo 2-0-1-1 (Pause 1s en haut)',
    breathingCue: 'Expire en montant les tibias, inspire sur la descente contrôlée.',
    seatAndPinSetup: [
      'Règle le dossier Matrix pour que le creux poplité (arrière du genou) touche le bord de l’assise et soit aligné avec le pivot rouge.',
      'Place le boudin bas sur le cou-de-pied / bas du tibia (jamais sur les orteils).',
      'Goupille à 50 kg.'
    ],
    executionPhases: [
      {
        phaseTitle: '1. Bassin Verrouillé',
        cue: 'Tire-toi vers le bas dans le siège à l’aide des poignées latérales.',
        durationTag: 'Départ'
      },
      {
        phaseTitle: '2. Extension Fluide',
        cue: 'Monte les jambes de manière fluide sans donner de coup de pied au démarrage.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '3. Contraction Vaste Interne',
        cue: 'Marque 1 seconde d’arrêt jambes tendues en haut pour engager fortement le vaste médial (goutte d’eau au-dessus du genou).',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '4. Descente 2 Secondes',
        cue: 'Redescends en 2 secondes contrôlées.',
        durationTag: '2 sec'
      }
    ],
    commonMistakes: [
      'Donner un coup de rein balistique au départ (pic de cisaillement rotulien).',
      'Décoller les fesses du siège.',
      'Reculer trop le dossier (décale l’axe de rotation du genou).'
    ],
    jointProtectionProTip: 'Le maintien isométrique d’une seconde en haut renforce le vaste interne qui stabilise directement la rotule de ton genou gauche.'
  },

  'var-leg-press-horizontal': {
    machineRef: 'Matrix Ultra G7-S70 — Presse à Cuisses Horizontale Assise',
    basicFitZone: 'Zone Machines Guidées Matrix',
    tempoCode: 'Tempo 2-1-1-0 (Pieds Hauts & Larges · Zéro Verrouillage)',
    breathingCue: 'Inspire en fléchissant les jambes, expire en poussant par les talons.',
    seatAndPinSetup: [
      'Positionne tes pieds HAUTS sur la moitié supérieure du plateau noir Matrix et écartés largeur d’épaules (pointes ouvertes à 15°).',
      'Règle le chariot de départ pour que tes genoux soient fléchis à maximum 90° (jamais plus serré pour protéger le genou gauche).',
      'Goupille à 86 kg.'
    ],
    executionPhases: [
      {
        phaseTitle: '1. Placement Pieds Hauts',
        cue: 'Pieds hauts et larges : tes tibias restent quasi parallèles au sol en position basse (réduit de 40% la pression rotulienne).',
        durationTag: 'Départ'
      },
      {
        phaseTitle: '2. Poussée par les Talons',
        cue: 'Pousse le plateau (ou le siège) en appuyant à 80% dans les talons tout en gardant les genoux dans l’axe des orteils.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '3. Sécurité Genoux (95%)',
        cue: 'STOPPE la poussée en gardant une micro-flexion des genoux (ne claque jamais les jambes tendues à 100%).',
        durationTag: '0.5 sec'
      },
      {
        phaseTitle: '4. Descente Contrôlée 90°',
        cue: 'Reviens en 2 secondes jusqu’à un angle de 90° au genou sans décoller le bas du dos du dossier.',
        durationTag: '2 sec'
      }
    ],
    commonMistakes: [
      'Placer les pieds tout en bas du plateau (fait avancer les genoux au-delà des orteils et surcharge le tendon rotulien gauche).',
      'Verrouiller les genoux à fond en fin de poussée.',
      'Laisser le genou gauche rentrer vers l’intérieur (valgus).'
    ],
    jointProtectionProTip: 'Pense activement à "écarter le sol" avec l’extérieur de tes pieds pour maintenir ton genou gauche parfaitement aligné.'
  }
};

export function getBasicFitMovementGuide(variant: ExerciseVariant): BasicFitMovementGuide {
  const exact = MOVEMENT_GUIDES_BY_VARIANT_ID[variant.variantId];
  if (exact) return exact;

  // Smart fallback tailored to the variant's equipment and muscles
  const isPlate = variant.equipmentType === 'Pure Strength à disques';
  const isDumbbell = variant.equipmentType === 'Haltères Basic-Fit';
  const isCable = variant.equipmentType === 'Tour Poulie Basic-Fit';
  const isLower = variant.primaryMuscles.some((m) =>
    ['quads', 'hamstrings', 'glutes', 'calves', 'abductors'].includes(m)
  );

  return {
    machineRef: `${variant.equipmentType} — ${variant.name}`,
    basicFitZone: isDumbbell || isPlate
      ? 'Zone Poids Libres & Pure Strength'
      : isCable
      ? 'Tour Multipoulie (Cable Crossover)'
      : 'Zone Machines Guidées Matrix',
    tempoCode: 'Tempo 2-0-1-1 (2s excentrique · 1s concentrique · 1s pic)',
    breathingCue: 'Inspire pendant la phase de retenue (2s), expire pendant l’effort.',
    seatAndPinSetup: [
      variant.setupTip || `Règle le poste ${variant.equipmentType} à ta morphologie (1,78 m) avant de charger.`,
      `Sélectionne ta charge cible Basic-Fit : ${variant.defaultWeight} ${variant.unit}.`,
      'Vérifie la stabilité de tes appuis (pieds ancrés, omoplates serrées ou bassin calé).'
    ],
    executionPhases: [
      {
        phaseTitle: '1. Gainage & Alignement',
        cue: 'Engage la sangle abdominale et place l’articulation dans son axe naturel avant de démarrer.',
        durationTag: 'Départ'
      },
      {
        phaseTitle: '2. Phase Concentrique',
        cue: 'Exécute la poussée ou le tirage de manière fluide en 1 seconde sans élan ni balancement.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '3. Contraction Maximale',
        cue: 'Maintiens 1 seconde de contraction volontaire au pic du mouvement.',
        durationTag: '1 sec'
      },
      {
        phaseTitle: '4. Phase Excentrique (2s)',
        cue: 'Freine la descente de la charge sur 2 secondes complètes pour maximiser l’hypertrophie.',
        durationTag: '2 sec'
      }
    ],
    commonMistakes: [
      'Utiliser l’élan du buste au lieu d’isoler le muscle ciblé.',
      'Relâcher la charge brusquement sur la phase négative.',
      'Réduire l’amplitude pour mettre trop lourd.'
    ],
    jointProtectionProTip:
      variant.jointProtectionNote ||
      (isLower
        ? 'Maintiens toujours l’alignement hanche-genou-cheville et évite le verrouillage brutal du genou gauche.'
        : 'Garde les épaules basses (loin des oreilles) et les poignets neutres dans l’axe des avant-bras.')
  };
}
