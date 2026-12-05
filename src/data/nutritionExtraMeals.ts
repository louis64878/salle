// Plats supplémentaires : variantes « Variés » (même apport protéiné, autres saveurs)
// et repas « Plaisir » (moins de protéines, plus de gourmandise) à placer 1 à 2 jours
// par semaine. Calories proches des plats classiques pour ne pas casser la prise de masse.

import type { MealOption, MealSlotDefinition } from './nutritionData';

type ExtraOption = MealOption & { category: 'varied' | 'plaisir' };

const m = (calories: number, proteinG: number, carbsG: number, fatsG: number) => ({
  calories,
  proteinG,
  carbsG,
  fatsG
});

export const EXTRA_MEAL_OPTIONS: Record<MealSlotDefinition['slotId'], ExtraOption[]> = {
  // ==========================================================
  // PETIT-DÉJEUNER (~490 kcal)
  // ==========================================================
  breakfast: [
    {
      optionId: 'bf-pain-perdu',
      category: 'varied',
      badge: 'Varié · Pain perdu',
      name: 'Pain Perdu Complet, Œufs & Fromage Blanc Cannelle',
      prepTimeMinutes: 8,
      costEuro: 0.75,
      trainingMacros: m(480, 26, 58, 15),
      restMacros: m(420, 25, 44, 15),
      ingredientsTraining: [
        '3 tranches pain de mie complet Carrefour Classic',
        '2 œufs Carrefour + 50 ml lait demi-écrémé',
        '120 g fromage blanc 3% + cannelle',
        '1 c. à café de miel'
      ],
      ingredientsRestAdjustment: 'Jour repos : 2 tranches de pain au lieu de 3.',
      expressSteps: [
        'Battre œufs + lait + cannelle, tremper les tranches 10 s chacune.',
        'Dorer 2 min par face à la poêle antiadhésive.',
        'Servir avec le fromage blanc et le miel.'
      ]
    },
    {
      optionId: 'bf-tartines-oeufs',
      category: 'varied',
      badge: 'Varié · Salé',
      name: 'Tartines Complètes, 3 Œufs Brouillés & Banane',
      prepTimeMinutes: 6,
      costEuro: 0.85,
      trainingMacros: m(490, 27, 55, 17),
      restMacros: m(430, 26, 41, 17),
      ingredientsTraining: [
        '3 œufs Carrefour plein air',
        '2 tranches pain complet Carrefour (70 g)',
        '1 banane',
        'Sel, poivre, ciboulette'
      ],
      ingredientsRestAdjustment: 'Jour repos : banane remplacée par une pomme.',
      expressSteps: [
        'Brouiller les œufs 2 min à feu doux en remuant.',
        'Griller le pain, garnir avec les œufs. Banane à côté.'
      ]
    },
    {
      optionId: 'bf-porridge-pomme',
      category: 'varied',
      badge: 'Varié · Porridge',
      name: 'Porridge Chaud Pomme-Cannelle & Fromage Blanc',
      prepTimeMinutes: 4,
      costEuro: 0.7,
      trainingMacros: m(465, 25, 62, 12),
      restMacros: m(400, 24, 47, 12),
      ingredientsTraining: [
        '60 g flocons d’avoine Carrefour Classic',
        '250 ml lait demi-écrémé',
        '1 pomme râpée + cannelle',
        '100 g fromage blanc 3% + 10 g beurre de cacahuète'
      ],
      ingredientsRestAdjustment: 'Jour repos : 45 g d’avoine.',
      expressSteps: [
        'Avoine + lait 2 min au micro-ondes, remuer, 1 min de plus.',
        'Ajouter la pomme râpée, la cannelle puis le fromage blanc froid.'
      ]
    },
    {
      optionId: 'bf-plaisir-brioche',
      category: 'plaisir',
      badge: 'Plaisir · Brioche',
      name: 'Brioche Tranchée, Pâte à Tartiner & Grand Verre de Lait',
      prepTimeMinutes: 2,
      costEuro: 0.9,
      trainingMacros: m(500, 16, 66, 20),
      restMacros: m(430, 15, 52, 18),
      ingredientsTraining: [
        '3 tranches de brioche Carrefour (75 g)',
        '20 g pâte à tartiner noisette',
        '300 ml lait demi-écrémé'
      ],
      ingredientsRestAdjustment: 'Jour repos : 2 tranches de brioche.',
      expressSteps: ['Tartiner, verser le lait. Repas plaisir : 1 à 2 fois par semaine.']
    },
    {
      optionId: 'bf-plaisir-pancakes',
      category: 'plaisir',
      badge: 'Plaisir · Pancakes',
      name: 'Pancakes Moelleux, Sirop d’Érable & Banane',
      prepTimeMinutes: 12,
      costEuro: 0.85,
      trainingMacros: m(490, 14, 78, 14),
      restMacros: m(410, 13, 62, 12),
      ingredientsTraining: [
        '70 g farine + 1 œuf + 120 ml lait (4 pancakes)',
        '1 c. à soupe de sirop d’érable',
        '1 banane',
        '5 g beurre pour la poêle'
      ],
      ingredientsRestAdjustment: 'Jour repos : 3 pancakes.',
      expressSteps: [
        'Fouetter farine, œuf, lait et une pincée de levure.',
        'Cuire 4 petites louches 1 min par face.',
        'Servir avec la banane et le sirop.'
      ]
    }
  ],

  // ==========================================================
  // DÉJEUNER (~1 050 kcal)
  // ==========================================================
  lunch: [
    {
      optionId: 'lu-saumon-riz',
      category: 'varied',
      badge: 'Varié · Saumon',
      name: 'Pavé de Saumon Surgelé (125g), Riz & Haricots Verts',
      prepTimeMinutes: 15,
      costEuro: 3.2,
      trainingMacros: m(1060, 50, 150, 28),
      restMacros: m(940, 49, 122, 28),
      ingredientsTraining: [
        '1 pavé de saumon surgelé Carrefour (125 g)',
        '1 boîte de thon 80 g en complément (ou 2 œufs)',
        '165 g riz basmati cru',
        '150 g haricots verts surgelés + citron'
      ],
      ingredientsRestAdjustment: 'Jour repos : 130 g de riz cru.',
      expressSteps: [
        'Saumon 12 min au four à 200 °C (ou 6 min à la poêle, couvercle).',
        'Riz et haricots verts dans la même eau, 11 min.',
        'Citron + poivre. Oméga-3 : 1 fois par semaine minimum.'
      ]
    },
    {
      optionId: 'lu-steak-patates',
      category: 'varied',
      badge: 'Varié · Steak',
      name: '2 Steaks Hachés 5%, Pommes de Terre Rôties & Salade',
      prepTimeMinutes: 20,
      costEuro: 2.6,
      trainingMacros: m(1050, 52, 150, 26),
      restMacros: m(930, 51, 122, 26),
      ingredientsTraining: [
        '2 steaks hachés 5% Carrefour (2 × 100 g)',
        '650 g pommes de terre en quartiers',
        '15 ml huile d’olive + herbes de Provence',
        'Salade verte + 1 yaourt nature'
      ],
      ingredientsRestAdjustment: 'Jour repos : 500 g de pommes de terre.',
      expressSteps: [
        'Précuire les quartiers 6 min au micro-ondes, puis 12 min au four à 220 °C avec l’huile.',
        'Poêler les steaks 2–3 min par face.'
      ]
    },
    {
      optionId: 'lu-couscous-poulet',
      category: 'varied',
      badge: 'Varié · Couscous',
      name: 'Couscous Express Poulet (200g), Semoule & Pois Chiches',
      prepTimeMinutes: 12,
      costEuro: 2.4,
      trainingMacros: m(1040, 54, 155, 22),
      restMacros: m(920, 53, 126, 22),
      ingredientsTraining: [
        '200 g filet de poulet en dés',
        '140 g semoule moyenne Carrefour Classic',
        '100 g pois chiches en boîte (égouttés)',
        '150 g légumes couscous surgelés + ras el hanout + 15 ml huile'
      ],
      ingredientsRestAdjustment: 'Jour repos : 110 g de semoule.',
      expressSteps: [
        'Semoule + même volume d’eau bouillante, couvrir 5 min.',
        'Poêler poulet + épices, ajouter légumes et pois chiches 5 min.'
      ]
    },
    {
      optionId: 'lu-wok-nouilles',
      category: 'varied',
      badge: 'Varié · Wok',
      name: 'Wok Nouilles, Poulet (200g) & Légumes Sauce Soja',
      prepTimeMinutes: 12,
      costEuro: 2.5,
      trainingMacros: m(1050, 52, 155, 24),
      restMacros: m(920, 51, 125, 24),
      ingredientsTraining: [
        '160 g nouilles chinoises aux œufs (crues)',
        '200 g poulet en lanières',
        '200 g mélange légumes wok surgelé',
        'Sauce soja salée + 15 ml huile + 1 c. à café de miel'
      ],
      ingredientsRestAdjustment: 'Jour repos : 125 g de nouilles.',
      expressSteps: [
        'Nouilles 4 min dans l’eau bouillante.',
        'Saisir poulet puis légumes à feu vif, ajouter nouilles, soja et miel.'
      ]
    },
    {
      optionId: 'lu-plaisir-burger',
      category: 'plaisir',
      badge: 'Plaisir · Burger',
      name: 'Burger Maison Cheddar & Potatoes au Four',
      prepTimeMinutes: 25,
      costEuro: 2.9,
      trainingMacros: m(1020, 38, 130, 38),
      restMacros: m(890, 37, 105, 35),
      ingredientsTraining: [
        '1 pain burger brioché + 1 steak haché 15% (125 g)',
        '1 tranche de cheddar + salade, tomate, sauce burger',
        '300 g potatoes surgelées Carrefour'
      ],
      ingredientsRestAdjustment: 'Jour repos : 220 g de potatoes.',
      expressSteps: [
        'Potatoes 20 min au four à 220 °C.',
        'Steak 3 min par face, cheddar dessus à la fin.',
        'Monter le burger. Repas plaisir : 1 à 2 fois par semaine.'
      ]
    },
    {
      optionId: 'lu-plaisir-pesto',
      category: 'plaisir',
      badge: 'Plaisir · Pesto',
      name: 'Pâtes au Pesto, Mozzarella & Tomates Cerises',
      prepTimeMinutes: 12,
      costEuro: 2.1,
      trainingMacros: m(1040, 32, 150, 34),
      restMacros: m(890, 30, 120, 32),
      ingredientsTraining: [
        '170 g penne ou fusilli (crues)',
        '40 g pesto vert Carrefour',
        '1/2 boule de mozzarella (60 g)',
        '10 tomates cerises + parmesan râpé'
      ],
      ingredientsRestAdjustment: 'Jour repos : 135 g de pâtes.',
      expressSteps: [
        'Cuire les pâtes 10 min.',
        'Mélanger hors du feu avec le pesto, la mozzarella en dés et les tomates.'
      ]
    },
    {
      optionId: 'lu-plaisir-quesadillas',
      category: 'plaisir',
      badge: 'Plaisir · Quesadillas',
      name: 'Quesadillas Poulet-Cheddar & Sauce Salsa',
      prepTimeMinutes: 12,
      costEuro: 2.6,
      trainingMacros: m(1010, 40, 125, 38),
      restMacros: m(870, 38, 100, 35),
      ingredientsTraining: [
        '3 galettes de blé Carrefour',
        '100 g poulet émincé + 60 g cheddar râpé',
        '80 g maïs + 80 g haricots rouges',
        'Salsa tomate'
      ],
      ingredientsRestAdjustment: 'Jour repos : 2 galettes et demie.',
      expressSteps: [
        'Garnir une moitié de chaque galette, replier.',
        'Dorer 2 min par face à la poêle sèche. Couper en triangles.'
      ]
    }
  ],

  // ==========================================================
  // GOÛTER (~350 kcal)
  // ==========================================================
  snack: [
    {
      optionId: 'sn-skyr-granola',
      category: 'varied',
      badge: 'Varié · Granola',
      name: 'Fromage Blanc, Granola & Fruits Rouges Surgelés',
      prepTimeMinutes: 2,
      costEuro: 0.85,
      trainingMacros: m(345, 20, 48, 8),
      restMacros: m(290, 19, 38, 7),
      ingredientsTraining: [
        '200 g fromage blanc 3% (ou skyr)',
        '35 g granola Carrefour',
        '80 g fruits rouges surgelés'
      ],
      ingredientsRestAdjustment: 'Jour repos : 20 g de granola.',
      expressSteps: ['Tout dans un bol. Les fruits surgelés décongèlent en 10 min.']
    },
    {
      optionId: 'sn-tartines-pb',
      category: 'varied',
      badge: 'Varié · Tartines PB',
      name: '2 Tartines Complètes Beurre de Cacahuète & Verre de Lait',
      prepTimeMinutes: 2,
      costEuro: 0.55,
      trainingMacros: m(360, 17, 45, 13),
      restMacros: m(305, 15, 35, 12),
      ingredientsTraining: [
        '2 tranches pain complet (70 g)',
        '15 g beurre de cacahuète',
        '250 ml lait demi-écrémé'
      ],
      ingredientsRestAdjustment: 'Jour repos : 1 tranche et demie.',
      expressSteps: ['Tartiner, boire le lait. Se transporte facilement.']
    },
    {
      optionId: 'sn-riz-au-lait',
      category: 'varied',
      badge: 'Varié · Riz au lait',
      name: 'Riz au Lait Maison Cannelle (batch 4 pots)',
      prepTimeMinutes: 0,
      costEuro: 0.45,
      trainingMacros: m(350, 14, 58, 7),
      restMacros: m(290, 12, 46, 6),
      ingredientsTraining: [
        'Pour 4 pots : 160 g riz rond + 1 L lait demi-écrémé',
        '40 g sucre + cannelle / vanille',
        '1 pot par goûter'
      ],
      ingredientsRestAdjustment: 'Jour repos : 3/4 de pot.',
      expressSteps: [
        'Dimanche : riz + lait + sucre à feu doux 30 min en remuant.',
        'Répartir en 4 pots au frigo (4 jours).'
      ]
    },
    {
      optionId: 'sn-plaisir-cookies',
      category: 'plaisir',
      badge: 'Plaisir · Cookies',
      name: '2 Cookies Pépites de Chocolat & Verre de Lait',
      prepTimeMinutes: 0,
      costEuro: 0.6,
      trainingMacros: m(360, 10, 48, 15),
      restMacros: m(300, 9, 38, 12),
      ingredientsTraining: ['2 cookies Carrefour (≈ 45 g)', '200 ml lait demi-écrémé'],
      ingredientsRestAdjustment: 'Jour repos : 1 cookie et demi.',
      expressSteps: ['Repas plaisir : 1 à 2 fois par semaine.']
    },
    {
      optionId: 'sn-plaisir-crepes',
      category: 'plaisir',
      badge: 'Plaisir · Crêpes',
      name: '2 Crêpes Pâte à Tartiner',
      prepTimeMinutes: 3,
      costEuro: 0.5,
      trainingMacros: m(360, 9, 50, 14),
      restMacros: m(290, 8, 40, 11),
      ingredientsTraining: [
        '2 crêpes toutes prêtes Carrefour (ou maison)',
        '20 g pâte à tartiner noisette'
      ],
      ingredientsRestAdjustment: 'Jour repos : 1 crêpe et demie.',
      expressSteps: ['Réchauffer 15 s au micro-ondes, tartiner, rouler.']
    }
  ],

  // ==========================================================
  // DÎNER (~1 040 kcal)
  // ==========================================================
  dinner: [
    {
      optionId: 'di-hachis-parmentier',
      category: 'varied',
      badge: 'Varié · Hachis',
      name: 'Hachis Parmentier Bœuf 5% (batch 3 parts)',
      prepTimeMinutes: 0,
      costEuro: 2.5,
      trainingMacros: m(1040, 50, 140, 30),
      restMacros: m(920, 49, 112, 30),
      ingredientsTraining: [
        'Pour 3 parts : 500 g bœuf haché 5% + 1 oignon',
        '1,8 kg pommes de terre + 200 ml lait',
        '60 g emmental râpé + 15 g beurre',
        '1 part = 1/3 du plat'
      ],
      ingredientsRestAdjustment: 'Jour repos : retirer 2–3 cuillères de purée.',
      expressSteps: [
        'Purée : pommes de terre 20 min à l’eau, écraser avec lait et beurre.',
        'Viande + oignon 6 min à la poêle.',
        'Monter viande puis purée, emmental, 15 min à 200 °C. Se garde 3 jours.'
      ]
    },
    {
      optionId: 'di-omelette-patates',
      category: 'varied',
      badge: 'Varié · Omelette',
      name: 'Omelette 4 Œufs, Pommes de Terre & Emmental',
      prepTimeMinutes: 14,
      costEuro: 2.0,
      trainingMacros: m(1050, 46, 140, 34),
      restMacros: m(930, 45, 112, 33),
      ingredientsTraining: [
        '4 œufs Carrefour',
        '600 g pommes de terre en dés',
        '25 g emmental râpé + 10 ml huile',
        '2 tranches de blanc de dinde'
      ],
      ingredientsRestAdjustment: 'Jour repos : 480 g de pommes de terre.',
      expressSteps: [
        'Pommes de terre 6 min au micro-ondes puis dorées 4 min à la poêle.',
        'Verser les œufs battus avec dinde et emmental, couvrir 4 min.'
      ]
    },
    {
      optionId: 'di-colin-semoule',
      category: 'varied',
      badge: 'Varié · Poisson blanc',
      name: 'Colin Surgelé (250g), Semoule & Ratatouille',
      prepTimeMinutes: 15,
      costEuro: 2.7,
      trainingMacros: m(1040, 55, 160, 20),
      restMacros: m(920, 54, 130, 20),
      ingredientsTraining: [
        '250 g filets de colin surgelés Carrefour',
        '160 g semoule moyenne',
        '250 g ratatouille en boîte',
        '15 ml huile d’olive + citron'
      ],
      ingredientsRestAdjustment: 'Jour repos : 125 g de semoule.',
      expressSteps: [
        'Colin 15 min au four à 200 °C avec huile et citron.',
        'Semoule 5 min à couvert, ratatouille réchauffée 2 min.'
      ]
    },
    {
      optionId: 'di-dahl-lentilles',
      category: 'varied',
      badge: 'Varié · Dahl',
      name: 'Dahl Lentilles Corail Coco, Riz & 2 Œufs Durs',
      prepTimeMinutes: 18,
      costEuro: 1.6,
      trainingMacros: m(1050, 48, 165, 22),
      restMacros: m(920, 46, 135, 21),
      ingredientsTraining: [
        '100 g lentilles corail',
        '120 g riz basmati cru',
        '2 œufs durs + 100 g fromage blanc en dessert',
        '60 ml lait de coco + curry + coulis tomate'
      ],
      ingredientsRestAdjustment: 'Jour repos : 90 g de riz.',
      expressSteps: [
        'Lentilles + coulis + épices + eau, 15 min à feu doux, finir au lait de coco.',
        'Riz 11 min, œufs 9 min dans la même eau. Le moins cher de la liste.'
      ]
    },
    {
      optionId: 'di-plaisir-pizza',
      category: 'plaisir',
      badge: 'Plaisir · Pizza',
      name: 'Pizza Maison Jambon-Mozzarella (pâte prête)',
      prepTimeMinutes: 20,
      costEuro: 2.8,
      trainingMacros: m(1020, 38, 135, 36),
      restMacros: m(880, 35, 110, 33),
      ingredientsTraining: [
        '1/2 pâte à pizza Carrefour + 1/4 en plus (≈ 300 g)',
        '60 g coulis de tomate + origan',
        '3 tranches de jambon + 80 g mozzarella',
        'Champignons en boîte'
      ],
      ingredientsRestAdjustment: 'Jour repos : la moitié de la pâte seulement.',
      expressSteps: [
        'Étaler, garnir, 12–15 min à 230 °C.',
        'Repas plaisir : 1 à 2 fois par semaine.'
      ]
    },
    {
      optionId: 'di-plaisir-croque',
      category: 'plaisir',
      badge: 'Plaisir · Croque',
      name: '3 Croque-Monsieur & Salade Verte',
      prepTimeMinutes: 12,
      costEuro: 2.3,
      trainingMacros: m(1030, 40, 130, 38),
      restMacros: m(890, 37, 105, 35),
      ingredientsTraining: [
        '6 tranches de pain de mie',
        '3 tranches de jambon + 75 g emmental',
        '15 g beurre',
        'Salade + vinaigrette légère'
      ],
      ingredientsRestAdjustment: 'Jour repos : 2 croques et demi.',
      expressSteps: ['Monter les croques, 10 min au four à 220 °C (ou poêle 3 min par face).']
    },
    {
      optionId: 'di-plaisir-tartiflette',
      category: 'plaisir',
      badge: 'Plaisir · Tartiflette',
      name: 'Tartiflette Allégée (Lardons Allumettes & Reblochon)',
      prepTimeMinutes: 25,
      costEuro: 2.6,
      trainingMacros: m(1000, 34, 120, 42),
      restMacros: m(870, 32, 98, 38),
      ingredientsTraining: [
        '550 g pommes de terre',
        '60 g lardons allumettes + 1 oignon',
        '1/8 de reblochon (≈ 55 g)',
        '2 c. à soupe de crème légère'
      ],
      ingredientsRestAdjustment: 'Jour repos : 450 g de pommes de terre.',
      expressSteps: [
        'Pommes de terre en rondelles 8 min au micro-ondes.',
        'Dorer lardons + oignon, mélanger avec crème et pommes de terre.',
        'Reblochon dessus, 15 min à 220 °C.'
      ]
    }
  ]
};
