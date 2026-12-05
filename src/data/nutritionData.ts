import { EXTRA_MEAL_OPTIONS } from './nutritionExtraMeals';

export type NutritionDayMode = 'auto' | 'training' | 'rest';

export interface MacroTargets {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  waterMl: number;
  label: string;
}

export type MealCategory = 'classic' | 'varied' | 'plaisir';

export interface MealOption {
  optionId: string;
  // classic (par défaut) · varied (autres saveurs, mêmes protéines) · plaisir (moins protéiné, 1–2 j/sem)
  category?: MealCategory;
  badge: string;
  name: string;
  prepTimeMinutes: number;
  costEuro: number;
  trainingMacros: {
    calories: number;
    proteinG: number;
    carbsG: number;
    fatsG: number;
  };
  restMacros: {
    calories: number;
    proteinG: number;
    carbsG: number;
    fatsG: number;
  };
  ingredientsTraining: string[];
  ingredientsRestAdjustment: string;
  expressSteps: string[];
}

export interface MealSlotDefinition {
  slotId: 'breakfast' | 'lunch' | 'snack' | 'dinner';
  title: string;
  timingLabel: string;
  options: MealOption[];
}

export interface QuickFoodBooster {
  boosterId: string;
  label: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  costEuro: number;
}

export interface GroceryItem {
  itemId: string;
  category: 'proteins' | 'carbs' | 'dairy_eggs' | 'produce_fats';
  name: string;
  weeklyQuantity: string;
  estimatedPriceEuro: number;
}

export const USER_NUTRITION_PROFILE = {
  heightCm: 178,
  currentWeightKg: 67,
  targetWeightKg: 72,
  weeklyBudgetMaxEuro: 50,
  plannedWeeklyCostEuro: 46.7,
  storeReference: 'Prix Carrefour / Carrefour Classic France',
  creatineDailyGrams: 5
};

export const MACRO_TARGETS_BY_DAY_TYPE: Record<'training' | 'rest', MacroTargets> = {
  training: {
    calories: 2950,
    proteinG: 150,
    carbsG: 415,
    fatsG: 76,
    waterMl: 3000,
    label: 'Jour Séance (2 950 kcal)'
  },
  rest: {
    calories: 2650,
    proteinG: 150,
    carbsG: 330,
    fatsG: 80,
    waterMl: 2500,
    label: 'Jour Repos (2 650 kcal)'
  }
};

// Plats classiques (~5 à 6 options par repas) adaptés aux prix Carrefour.
// Les variantes « Variés » et « Plaisir » sont ajoutées en bas du fichier.
const BASE_MEAL_SLOTS: MealSlotDefinition[] = [
  {
    slotId: 'breakfast',
    title: '1. Petit-Déj Batch (Fait 1x pour la semaine)',
    timingLabel: '0 min le matin · Préparé le dimanche · Tarifs Carrefour',
    options: [
      {
        optionId: 'bf-gateau-avoine',
        badge: '★ N°1 Gâteau 5j',
        name: 'Gâteau Protéiné Avoine-Banane-Œufs (1 part / 5)',
        prepTimeMinutes: 0,
        costEuro: 0.8,
        trainingMacros: {
          calories: 490,
          proteinG: 26,
          carbsG: 56,
          fatsG: 17
        },
        restMacros: {
          calories: 430,
          proteinG: 25,
          carbsG: 42,
          fatsG: 17
        },
        ingredientsTraining: [
          'Pour 5 jours (cuit le dimanche) :',
          '300 g flocons d’avoine Carrefour Classic (60 g / j)',
          '10 œufs Carrefour plein air/sol (2 œufs / j)',
          '500 g fromage blanc 3% Carrefour (100 g / j)',
          '3 bananes Carrefour + 50 g beurre cacahuète Carrefour'
        ],
        ingredientsRestAdjustment: 'Jour repos : couper une part légèrement plus fine (-15 g).',
        expressSteps: [
          'Dimanche (5 min) : mélanger les ingrédients au saladier.',
          'Cuire 25 min à 180°C dans un plat.',
          'Couper en 5 parts au frigo : 1 part sortie chaque matin (0 min).'
        ]
      },
      {
        optionId: 'bf-overnight-oats',
        badge: 'Alt 1 · 5 Bocaux',
        name: '5 Bocaux Overnight Oats Protéinés (Sans cuisson)',
        prepTimeMinutes: 0,
        costEuro: 0.78,
        trainingMacros: {
          calories: 485,
          proteinG: 25,
          carbsG: 58,
          fatsG: 15
        },
        restMacros: {
          calories: 425,
          proteinG: 24,
          carbsG: 44,
          fatsG: 15
        },
        ingredientsTraining: [
          'Par bocal (5 pots faits le dimanche) :',
          '60 g avoine Carrefour Classic',
          '150 g fromage blanc 3% Carrefour + 100 ml lait Carrefour',
          '15 g beurre cacahuète Carrefour + pointe de miel'
        ],
        ingredientsRestAdjustment: 'Jour repos : 45 g d’avoine dans le bocal.',
        expressSteps: [
          'Dimanche (5 min) : aligner 5 pots et répartir les ingrédients.',
          'Fermer au frigo pour toute la semaine.',
          'Manger froid à la cuillère chaque matin en 3 minutes.'
        ]
      },
      {
        optionId: 'bf-barres-avoine',
        badge: 'Alt 2 · Barres 5j',
        name: 'Plaque de Barres Avoine-Cacahuète (1 plaque = 5j)',
        prepTimeMinutes: 0,
        costEuro: 0.84,
        trainingMacros: {
          calories: 500,
          proteinG: 25,
          carbsG: 54,
          fatsG: 19
        },
        restMacros: {
          calories: 435,
          proteinG: 24,
          carbsG: 40,
          fatsG: 19
        },
        ingredientsTraining: [
          'Pour 5 jours (1 plaque au four) :',
          '300 g avoine Carrefour + 8 œufs Carrefour',
          '400 g fromage blanc Carrefour + 60 g beurre cacahuète',
          '40 g miel Carrefour Classic'
        ],
        ingredientsRestAdjustment: 'Jour repos : 4/5e d’une barre.',
        expressSteps: [
          'Étaler sur une plaque le dimanche et cuire 20 min à 180°C.',
          'Découper en 5 barres conservées en boîte hermétique.'
        ]
      },
      {
        optionId: 'bf-muffins-oeufs',
        badge: 'Alt 3 · Muffins Salés',
        name: '10 Muffins Avoine, Œufs & Dinde (2 muffins / matin)',
        prepTimeMinutes: 0,
        costEuro: 0.86,
        trainingMacros: {
          calories: 495,
          proteinG: 27,
          carbsG: 50,
          fatsG: 18
        },
        restMacros: {
          calories: 430,
          proteinG: 26,
          carbsG: 36,
          fatsG: 18
        },
        ingredientsTraining: [
          'Pour 5 matins (10 muffins faits le dimanche) :',
          '250 g avoine Carrefour + 10 œufs battus Carrefour',
          '4 tranches blanc de dinde Carrefour (150 g en dés)',
          '1 cuillère huile olive Carrefour + herbes de Provence'
        ],
        ingredientsRestAdjustment: 'Jour repos : 2 muffins sans accompagnement sucré.',
        expressSteps: [
          'Mélanger et verser dans un moule à 10 muffins le dimanche.',
          'Cuire 20 min à 180°C. Réchauffer 30 sec au micro-ondes le matin.'
        ]
      },
      {
        optionId: 'bf-crepes-avoine',
        badge: 'Alt 4 · Crêpes 5j',
        name: 'Pile de 10 Crêpes Avoine & Fromage Blanc (2 / matin)',
        prepTimeMinutes: 0,
        costEuro: 0.82,
        trainingMacros: {
          calories: 480,
          proteinG: 26,
          carbsG: 55,
          fatsG: 16
        },
        restMacros: {
          calories: 420,
          proteinG: 25,
          carbsG: 41,
          fatsG: 16
        },
        ingredientsTraining: [
          'Pour 5 jours (pile de 10 crêpes faites le dimanche) :',
          '300 g avoine Carrefour mixée en farine',
          '8 œufs Carrefour + 400 ml lait demi-écrémé Carrefour',
          '400 g fromage blanc Carrefour en garniture fraîche'
        ],
        ingredientsRestAdjustment: 'Jour repos : 2 crêpes fines sans miel.',
        expressSteps: [
          'Cuire la pile de 10 crêpes le dimanche soir (12 min).',
          'Empiler au frigo. Sortir 2 crêpes garnies de fromage blanc chaque matin.'
        ]
      }
    ]
  },
  {
    slotId: 'lunch',
    title: '2. Gros Déjeuner (Midi)',
    timingLabel: '12h30 · Maxi Recharge (+1 050 kcal) · Tarifs Carrefour',
    options: [
      {
        optionId: 'lu-chicken-rice',
        badge: '★ N°1 Poulet Riz',
        name: 'Poulet Paprika (200g), Riz Basmati (165g) & Brocolis',
        prepTimeMinutes: 15,
        costEuro: 2.45,
        trainingMacros: {
          calories: 1070,
          proteinG: 54,
          carbsG: 152,
          fatsG: 24
        },
        restMacros: {
          calories: 950,
          proteinG: 53,
          carbsG: 122,
          fatsG: 24
        },
        ingredientsTraining: [
          '200 g filet de poulet Carrefour (format familial)',
          '165 g riz basmati Carrefour Classic (cru)',
          '150 g brocolis surgelés Carrefour',
          '18 ml huile olive Carrefour + 1 banane Carrefour'
        ],
        ingredientsRestAdjustment: 'Jour repos : 130 g riz basmati Carrefour cru.',
        expressSteps: [
          'Cuire le riz 11 min avec les brocolis.',
          'Poêler les 200 g de poulet en dés avec paprika + huile sur le riz.'
        ]
      },
      {
        optionId: 'lu-pasta-turkey-lentils',
        badge: 'Alt 1 · Pâtes Bolo',
        name: 'Pâtes (160g), Dinde/Bœuf 5% (160g) & Lentilles Corail',
        prepTimeMinutes: 14,
        costEuro: 2.3,
        trainingMacros: {
          calories: 1090,
          proteinG: 55,
          carbsG: 158,
          fatsG: 23
        },
        restMacros: {
          calories: 965,
          proteinG: 54,
          carbsG: 126,
          fatsG: 23
        },
        ingredientsTraining: [
          '160 g coquillettes Carrefour Classic (crues)',
          '160 g dinde hachée Carrefour Classic (ou steak 5%)',
          '45 g lentilles corail Carrefour',
          '150 g coulis de tomate Carrefour + 15 ml huile olive'
        ],
        ingredientsRestAdjustment: 'Jour repos : 125 g de pâtes crues.',
        expressSteps: [
          'Bouillir pâtes + lentilles corail ensemble 9 min.',
          'Cuire la viande 4 min avec coulis tomate et huile.'
        ]
      },
      {
        optionId: 'lu-tuna-rice-bowl',
        badge: 'Alt 2 · Froid Fac',
        name: 'Bowl Thon Carrefour (140g) + 2 Œufs Durs, Riz & Maïs',
        prepTimeMinutes: 10,
        costEuro: 2.2,
        trainingMacros: {
          calories: 1050,
          proteinG: 53,
          carbsG: 148,
          fatsG: 24
        },
        restMacros: {
          calories: 935,
          proteinG: 52,
          carbsG: 118,
          fatsG: 24
        },
        ingredientsTraining: [
          '1 boîte thon naturel Carrefour Classic (140 g)',
          '2 œufs durs Carrefour',
          '160 g riz thaï Carrefour (cru)',
          '80 g maïs doux Carrefour + 18 ml huile colza/olive'
        ],
        ingredientsRestAdjustment: 'Jour repos : 125 g de riz thaï cru.',
        expressSteps: [
          'Cuire le riz et les 2 œufs dans la même casserole 11 min.',
          'Égoutter, mélanger avec thon, maïs et filet d’huile.'
        ]
      },
      {
        optionId: 'lu-chili-turkey-rice',
        badge: 'Alt 3 · Chili Express',
        name: 'Chili Con Carne Dinde (160g), Haricots Rouges & Riz (150g)',
        prepTimeMinutes: 14,
        costEuro: 2.35,
        trainingMacros: {
          calories: 1065,
          proteinG: 53,
          carbsG: 155,
          fatsG: 22
        },
        restMacros: {
          calories: 945,
          proteinG: 52,
          carbsG: 124,
          fatsG: 22
        },
        ingredientsTraining: [
          '160 g dinde hachée Carrefour',
          '120 g haricots rouges Carrefour en boîte rincés',
          '150 g riz basmati Carrefour (cru)',
          '120 g coulis tomate Carrefour + 15 ml huile d’olive'
        ],
        ingredientsRestAdjustment: 'Jour repos : 120 g de riz basmati cru.',
        expressSteps: [
          'Cuire le riz 11 min.',
          'Dorer la dinde avec haricots rouges et coulis 5 min. Servir chaud.'
        ]
      },
      {
        optionId: 'lu-salmon-tuna-pasta',
        badge: 'Alt 4 · Salade Pâtes',
        name: 'Grande Salade Pâtes (160g), Thon (140g), 2 Œufs & Maïs',
        prepTimeMinutes: 11,
        costEuro: 2.25,
        trainingMacros: {
          calories: 1060,
          proteinG: 54,
          carbsG: 150,
          fatsG: 24
        },
        restMacros: {
          calories: 940,
          proteinG: 53,
          carbsG: 120,
          fatsG: 24
        },
        ingredientsTraining: [
          '160 g penne Carrefour Classic (crues)',
          '1 boîte thon naturel Carrefour (140 g)',
          '2 œufs durs Carrefour',
          '100 g maïs/tomates Carrefour + 18 ml huile olive'
        ],
        ingredientsRestAdjustment: 'Jour repos : 125 g de penne crues.',
        expressSteps: [
          'Cuire pâtes et œufs 10 min.',
          'Rincer à l’eau froide, assembler dans un Tupperware avec l’huile.'
        ]
      },
      {
        optionId: 'lu-curry-dinde-riz',
        badge: 'Alt 5 · Dinde Curry',
        name: 'Émincé Dinde Curry (200g), Riz Thaï (165g) & Haricots',
        prepTimeMinutes: 15,
        costEuro: 2.4,
        trainingMacros: {
          calories: 1075,
          proteinG: 54,
          carbsG: 154,
          fatsG: 23
        },
        restMacros: {
          calories: 955,
          proteinG: 53,
          carbsG: 124,
          fatsG: 23
        },
        ingredientsTraining: [
          '200 g filet de dinde Carrefour Classic',
          '165 g riz thaï Carrefour (cru)',
          '150 g haricots verts Carrefour',
          '18 ml huile colza/olive Carrefour + curry'
        ],
        ingredientsRestAdjustment: 'Jour repos : 130 g de riz thaï cru.',
        expressSteps: [
          'Cuire le riz et les haricots 11 min.',
          'Faire dorer la dinde avec le curry 5 min à la poêle.'
        ]
      }
    ]
  },
  {
    slotId: 'snack',
    title: '3. Goûter Léger (Pré-Séance)',
    timingLabel: '16h30 · Digestion rapide (~350 kcal) · Tarifs Carrefour',
    options: [
      {
        optionId: 'sn-homemade-gainer',
        badge: '★ N°1 Shaker',
        name: 'Mini Shaker (Fromage Blanc 150g, Lait, Banane, 30g Avoine)',
        prepTimeMinutes: 2,
        costEuro: 0.58,
        trainingMacros: {
          calories: 350,
          proteinG: 20,
          carbsG: 52,
          fatsG: 6
        },
        restMacros: {
          calories: 295,
          proteinG: 19,
          carbsG: 38,
          fatsG: 6
        },
        ingredientsTraining: [
          '150 g fromage blanc 3% Carrefour Classic',
          '150 ml lait demi-écrémé Carrefour Classic',
          '1 banane Carrefour',
          '30 g flocons d’avoine Carrefour Classic'
        ],
        ingredientsRestAdjustment: 'Jour repos : 15 g d’avoine Carrefour.',
        expressSteps: [
          'Mixer 15 sec ou secouer au shaker. Boire 1h avant la salle.'
        ]
      },
      {
        optionId: 'sn-fromage-blanc-bowl',
        badge: 'Alt 1 · Bol FB',
        name: 'Bol Fromage Blanc Carrefour (200g), Banane & Miel',
        prepTimeMinutes: 2,
        costEuro: 0.62,
        trainingMacros: {
          calories: 340,
          proteinG: 20,
          carbsG: 50,
          fatsG: 6
        },
        restMacros: {
          calories: 290,
          proteinG: 20,
          carbsG: 37,
          fatsG: 6
        },
        ingredientsTraining: [
          '200 g fromage blanc 3% Carrefour Classic',
          '1 banane Carrefour en rondelles',
          '15 g miel Carrefour Classic'
        ],
        ingredientsRestAdjustment: 'Jour repos : sans miel.',
        expressSteps: [
          'Verser dans un bol, ajouter la banane et le miel. Manger frais.'
        ]
      },
      {
        optionId: 'sn-turkey-sandwich',
        badge: 'Alt 2 · Sandwich',
        name: 'Petit Sandwich Dinde (2 Tranches Pain Complet, 2 Dinde) & Banane',
        prepTimeMinutes: 2,
        costEuro: 0.72,
        trainingMacros: {
          calories: 360,
          proteinG: 22,
          carbsG: 52,
          fatsG: 6
        },
        restMacros: {
          calories: 305,
          proteinG: 21,
          carbsG: 38,
          fatsG: 6
        },
        ingredientsTraining: [
          '2 tranches pain complet Carrefour Classic',
          '2 tranches blanc de dinde Carrefour (60 g)',
          '1 petite banane Carrefour'
        ],
        ingredientsRestAdjustment: 'Jour repos : sans la banane.',
        expressSteps: [
          'Assembler en 1 min chrono. Glisser dans le sac de cours.'
        ]
      },
      {
        optionId: 'sn-creme-avoine-choc',
        badge: 'Alt 3 · Crème Chaude',
        name: 'Crème Chaude Avoine Carrefour (35g), Lait & Chocolat Noir',
        prepTimeMinutes: 2,
        costEuro: 0.55,
        trainingMacros: {
          calories: 345,
          proteinG: 19,
          carbsG: 50,
          fatsG: 7
        },
        restMacros: {
          calories: 290,
          proteinG: 18,
          carbsG: 36,
          fatsG: 7
        },
        ingredientsTraining: [
          '35 g avoine Carrefour cuits 1 min au micro-ondes dans 180 ml lait Carrefour',
          '100 g fromage blanc Carrefour mélangé dedans',
          '1 carré chocolat noir (10 g)'
        ],
        ingredientsRestAdjustment: 'Jour repos : 25 g d’avoine.',
        expressSteps: [
          'Chauffer avoine + lait 1 min. Ajouter fromage blanc et carré de chocolat.'
        ]
      },
      {
        optionId: 'sn-oeufs-durs-pain',
        badge: 'Alt 4 · Œufs Durs',
        name: '2 Œufs Durs Carrefour + 1 Tranche Pain Complet & Banane',
        prepTimeMinutes: 1,
        costEuro: 0.68,
        trainingMacros: {
          calories: 355,
          proteinG: 21,
          carbsG: 44,
          fatsG: 11
        },
        restMacros: {
          calories: 300,
          proteinG: 20,
          carbsG: 30,
          fatsG: 11
        },
        ingredientsTraining: [
          '2 œufs durs Carrefour (cuits d’avance le dimanche)',
          '1 tranche pain complet Carrefour Classic',
          '1 banane Carrefour'
        ],
        ingredientsRestAdjustment: 'Jour repos : œufs + pain sans la banane.',
        expressSteps: [
          'Écaler les 2 œufs prêts au frigo et consommer avec la tranche de pain.'
        ]
      }
    ]
  },
  {
    slotId: 'dinner',
    title: '4. Gros Dîner (Soir)',
    timingLabel: '20h30 · Reconstruction Post-Séance (+1 040 kcal) · Tarifs Carrefour',
    options: [
      {
        optionId: 'di-turkey-pasta',
        badge: '★ N°1 Dinde Pâtes',
        name: 'Dinde Poêlée (200g), Pâtes (160g cru), Légumes & 100g FB',
        prepTimeMinutes: 15,
        costEuro: 2.45,
        trainingMacros: {
          calories: 1040,
          proteinG: 52,
          carbsG: 155,
          fatsG: 22
        },
        restMacros: {
          calories: 935,
          proteinG: 51,
          carbsG: 126,
          fatsG: 23
        },
        ingredientsTraining: [
          '200 g escalope dinde Carrefour',
          '160 g pâtes coquillettes Carrefour (crues)',
          '150 g haricots verts Carrefour',
          '18 ml huile colza/olive Carrefour + 100 g fromage blanc Carrefour'
        ],
        ingredientsRestAdjustment: 'Jour repos : 125 g de pâtes crues.',
        expressSteps: [
          'Cuire les pâtes 9 min.',
          'Poêler la dinde et les légumes 6 min. Assaisonner avec l’huile.'
        ]
      },
      {
        optionId: 'di-potatoes-eggs-tuna',
        badge: 'Alt 1 · Patates Œufs',
        name: 'Pommes de Terre (600g), 3 Œufs, Dinde (90g) & Pain',
        prepTimeMinutes: 14,
        costEuro: 2.15,
        trainingMacros: {
          calories: 1030,
          proteinG: 50,
          carbsG: 146,
          fatsG: 26
        },
        restMacros: {
          calories: 925,
          proteinG: 49,
          carbsG: 118,
          fatsG: 27
        },
        ingredientsTraining: [
          '600 g pommes de terre filet Carrefour en dés',
          '3 œufs entiers Carrefour au plat',
          '3 tranches blanc de dinde Carrefour (90 g)',
          '2 tranches pain complet Carrefour + 12 ml huile olive'
        ],
        ingredientsRestAdjustment: 'Jour repos : 450 g de pommes de terre.',
        expressSteps: [
          'Précuire les dés de patates 7 min au micro-ondes dans un bol couvert.',
          'Dorer 4 min à la poêle avec les 3 œufs et la dinde.'
        ]
      },
      {
        optionId: 'di-chicken-curry-rice',
        badge: 'Alt 2 · Curry Coco',
        name: 'Curry Poulet (200g) Coco, Riz (160g cru) & Petits Pois',
        prepTimeMinutes: 15,
        costEuro: 2.48,
        trainingMacros: {
          calories: 1055,
          proteinG: 52,
          carbsG: 152,
          fatsG: 25
        },
        restMacros: {
          calories: 945,
          proteinG: 51,
          carbsG: 122,
          fatsG: 26
        },
        ingredientsTraining: [
          '200 g poulet Carrefour familial en dés',
          '160 g riz basmati Carrefour (cru)',
          '150 g petits pois surgelés Carrefour',
          '80 ml lait de coco léger Carrefour + curry + 10 ml huile'
        ],
        ingredientsRestAdjustment: 'Jour repos : 125 g de riz basmati cru.',
        expressSteps: [
          'Dorer le poulet 5 min avec le curry, verser coco et petits pois.',
          'Servir sur le riz basmati chaud.'
        ]
      },
      {
        optionId: 'di-gratin-pasta-eggs',
        badge: 'Alt 3 · Carbo Prot',
        name: 'Pâtes Façon Carbo Protéinée (160g), 3 Œufs & Dinde (120g)',
        prepTimeMinutes: 13,
        costEuro: 2.35,
        trainingMacros: {
          calories: 1065,
          proteinG: 53,
          carbsG: 156,
          fatsG: 24
        },
        restMacros: {
          calories: 950,
          proteinG: 52,
          carbsG: 126,
          fatsG: 24
        },
        ingredientsTraining: [
          '160 g penne Carrefour Classic (crues)',
          '3 œufs entiers Carrefour battus en omelette crémeuse',
          '120 g dinde Carrefour émincée',
          '100 g fromage blanc Carrefour + poivre du moulin'
        ],
        ingredientsRestAdjustment: 'Jour repos : 125 g de penne crues.',
        expressSteps: [
          'Cuire les penne 10 min.',
          'Dorer la dinde, couper le feu et verser le mélange œufs/fromage blanc pour créer la sauce crémeuse.'
        ]
      },
      {
        optionId: 'di-wrap-poulet-maxi',
        badge: 'Alt 4 · Wraps Poulet',
        name: '2 Maxi Wraps Poulet (200g), Riz Basmati (120g) & Maïs',
        prepTimeMinutes: 12,
        costEuro: 2.55,
        trainingMacros: {
          calories: 1050,
          proteinG: 52,
          carbsG: 154,
          fatsG: 23
        },
        restMacros: {
          calories: 940,
          proteinG: 51,
          carbsG: 124,
          fatsG: 23
        },
        ingredientsTraining: [
          '2 grandes galettes wraps blé Carrefour',
          '200 g poulet Carrefour grillé en lanières',
          '120 g riz basmati Carrefour (cru, servi à côté/dedans)',
          '80 g maïs doux Carrefour + 80 g fromage blanc ciboulette'
        ],
        ingredientsRestAdjustment: 'Jour repos : 90 g de riz basmati cru.',
        expressSteps: [
          'Griller le poulet 5 min à la poêle.',
          'Garnir les 2 wraps avec poulet, maïs et sauce fromage blanc.'
        ]
      },
      {
        optionId: 'di-risotto-dinde-champis',
        badge: 'Alt 5 · Risotto Dinde',
        name: 'Riz Façon Risotto (165g), Dinde (200g), Champignons & Huile',
        prepTimeMinutes: 15,
        costEuro: 2.42,
        trainingMacros: {
          calories: 1045,
          proteinG: 51,
          carbsG: 154,
          fatsG: 23
        },
        restMacros: {
          calories: 935,
          proteinG: 50,
          carbsG: 124,
          fatsG: 23
        },
        ingredientsTraining: [
          '165 g riz thaï Carrefour (cru)',
          '200 g escalope dinde Carrefour en dés',
          '150 g champignons émincés Carrefour',
          '18 ml huile olive Carrefour + bouillon cube'
        ],
        ingredientsRestAdjustment: 'Jour repos : 130 g de riz thaï cru.',
        expressSteps: [
          'Faire revenir le riz avec l’huile et les champignons 2 min.',
          'Mouiller avec le bouillon et cuire 12 min en ajoutant la dinde.'
        ]
      }
    ]
  }
];

export const MEAL_SLOTS: MealSlotDefinition[] = BASE_MEAL_SLOTS.map((slot) => ({
  ...slot,
  options: [
    ...slot.options.map((o) => ({ ...o, category: o.category ?? ('classic' as const) })),
    ...EXTRA_MEAL_OPTIONS[slot.slotId]
  ]
}));

export const getMealCategory = (option: MealOption): MealCategory => option.category ?? 'classic';

export const QUICK_FOOD_BOOSTERS: QuickFoodBooster[] = [
  {
    boosterId: 'boost-whey-milk',
    label: '+ Shaker FB/Lait Carrefour',
    calories: 215,
    proteinG: 20,
    carbsG: 18,
    fatsG: 6,
    costEuro: 0.52
  },
  {
    boosterId: 'boost-banana-pb',
    label: '+ Banane/Cacahuète Carrefour',
    calories: 200,
    proteinG: 5,
    carbsG: 26,
    fatsG: 8,
    costEuro: 0.32
  },
  {
    boosterId: 'boost-2-eggs',
    label: '+ 2 Œufs Carrefour',
    calories: 155,
    proteinG: 13,
    carbsG: 1,
    fatsG: 11,
    costEuro: 0.38
  },
  {
    boosterId: 'boost-oats-50',
    label: '+ 50g Riz/Avoine Carrefour',
    calories: 185,
    proteinG: 5,
    carbsG: 36,
    fatsG: 2,
    costEuro: 0.1
  }
];

export const GROCERY_CATEGORY_LABELS: Record<GroceryItem['category'], string> = {
  proteins: 'Boucherie & Poissonnerie Carrefour',
  dairy_eggs: 'Produits Laitiers & Œufs Carrefour',
  carbs: 'Épicerie, Féculents & Avoine Carrefour',
  produce_fats: 'Fruits, Légumes & Huiles Carrefour'
};

// Panier hebdomadaire basé sur les tarifs réels Carrefour France (< 50,00 €)
// Total = 46.70 € / semaine
export const WEEKLY_GROCERY_LIST: GroceryItem[] = [
  {
    itemId: 'groc-chicken-turkey',
    category: 'proteins',
    name: 'Filets de Poulet Carrefour Format Éco (~7,45 €/kg)',
    weeklyQuantity: '1,6 kg',
    estimatedPriceEuro: 11.9
  },
  {
    itemId: 'groc-minced-meat',
    category: 'proteins',
    name: 'Dinde hachée / Bœuf 5% Carrefour Classic (500 g)',
    weeklyQuantity: '500 g',
    estimatedPriceEuro: 4.45
  },
  {
    itemId: 'groc-tuna-cans',
    category: 'proteins',
    name: 'Thon au naturel Carrefour Classic (Lot de 3 x 140 g)',
    weeklyQuantity: '3 x 140 g',
    estimatedPriceEuro: 3.35
  },
  {
    itemId: 'groc-turkey-slices',
    category: 'proteins',
    name: 'Blanc de dinde Carrefour Classic (Lot 2 x 4 tranches)',
    weeklyQuantity: '320 g',
    estimatedPriceEuro: 2.75
  },
  {
    itemId: 'groc-eggs-24',
    category: 'dairy_eggs',
    name: 'Œufs Carrefour plein air / sol (Boîte de 24)',
    weeklyQuantity: '24 œufs',
    estimatedPriceEuro: 4.35
  },
  {
    itemId: 'groc-fromage-blanc',
    category: 'dairy_eggs',
    name: 'Fromage Blanc 3% Carrefour Classic (2 pots de 1 kg à 1,69 €)',
    weeklyQuantity: '2 kg',
    estimatedPriceEuro: 3.38
  },
  {
    itemId: 'groc-milk',
    category: 'dairy_eggs',
    name: 'Lait demi-écrémé Carrefour Classic (3 bouteilles de 1 L à 0,95 €)',
    weeklyQuantity: '3 L',
    estimatedPriceEuro: 2.85
  },
  {
    itemId: 'groc-oats',
    category: 'carbs',
    name: 'Flocons d’avoine Carrefour Classic (2 paquets 500 g à 0,85 €)',
    weeklyQuantity: '1 kg',
    estimatedPriceEuro: 1.7
  },
  {
    itemId: 'groc-rice',
    category: 'carbs',
    name: 'Riz Basmati / Thaï Carrefour Classic (1 kg)',
    weeklyQuantity: '1,5 kg',
    estimatedPriceEuro: 1.99
  },
  {
    itemId: 'groc-pasta-lentils',
    category: 'carbs',
    name: 'Pâtes Carrefour (1,5 kg) + Lentilles Corail Carrefour (250 g)',
    weeklyQuantity: '1,75 kg',
    estimatedPriceEuro: 1.88
  },
  {
    itemId: 'groc-bread-potatoes',
    category: 'carbs',
    name: 'Pain complet Carrefour (500 g) + Pommes de terre filet Carrefour (2,5 kg)',
    weeklyQuantity: '2,5 kg total',
    estimatedPriceEuro: 2.35
  },
  {
    itemId: 'groc-bananas',
    category: 'produce_fats',
    name: 'Bananes Carrefour (~1,3 kg à 1,49 €/kg)',
    weeklyQuantity: '1,3 kg (7-8 bananes)',
    estimatedPriceEuro: 1.95
  },
  {
    itemId: 'groc-frozen-veg',
    category: 'produce_fats',
    name: 'Légumes surgelés Carrefour (1 kg) + Coulis de tomate Carrefour',
    weeklyQuantity: '1,4 kg',
    estimatedPriceEuro: 2.25
  },
  {
    itemId: 'groc-peanut-butter-oil',
    category: 'produce_fats',
    name: 'Beurre de cacahuète Carrefour Classic (part hebdo) + Huile olive',
    weeklyQuantity: '250 g + assaisonnement',
    estimatedPriceEuro: 1.55
  }
];
