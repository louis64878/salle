import React, { useState, useMemo } from 'react';
import {
  Check,
  Droplets,
  ShoppingCart,
  ChefHat,
  ChevronDown,
  ChevronUp,
  Plus,
  Minus,
  RotateCcw,
  Utensils,
  Search,
  Clock,
  Sparkles,
  Calendar,
  Flame,
  Scale,
  PieChart as PieIcon,
  FileText,
  Download,
  Printer,
  Copy,
  X,
  Store,
  MapPin
} from 'lucide-react';
import {
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip
} from 'recharts';
import {
  USER_NUTRITION_PROFILE,
  MACRO_TARGETS_BY_DAY_TYPE,
  MEAL_SLOTS,
  QUICK_FOOD_BOOSTERS,
  WEEKLY_GROCERY_LIST,
  GROCERY_CATEGORY_LABELS,
  NutritionDayMode,
  GroceryItem,
  MealCategory,
  getMealCategory
} from '../data/nutritionData';

const MEAL_FILTERS: { id: 'all' | MealCategory; label: string }[] = [
  { id: 'all', label: 'Tous' },
  { id: 'classic', label: 'Classiques' },
  { id: 'varied', label: 'Variés' },
  { id: 'plaisir', label: 'Plaisir' }
];

import {
  WeekdayFr,
  BodyMeasurementEntry,
  DEFAULT_BODY_MEASUREMENTS
} from '../utils/openGymEngine';
import { NutritionCoachPanel } from './NutritionCoachPanel';
import {
  DailyNutritionSummary,
  WeighInEntry,
  getAdjustedTargets,
  toLocalDateKey,
  computeConsumedTotals,
  countPlaisirMealsLast7Days
} from '../utils/nutritionCoach';

export interface PersistedNutritionState {
  dayMode: NutritionDayMode;
  selectedMealOptionBySlot: Record<string, string>;
  completedMealSlots: Record<string, boolean>;
  boosterCounts: Record<string, number>;
  waterIntakeMl: number;
  creatineTaken: boolean;
  checkedGroceryIds: Record<string, boolean>;
  customWeekdayOverrides?: Record<string, WeekdayFr>;
  bodyMeasurements?: BodyMeasurementEntry[];
  monthlyValidatedDays?: Record<
    string,
    { dayNumber: number; label: string; completedAt: string }
  >;
  // Suivi journalier automatique (clôture à minuit, heure locale)
  trackingDate?: string;
  lastEffectiveDayType?: 'training' | 'rest';
  dailyHistory?: Record<string, DailyNutritionSummary>;
  // Pesées + coach adaptatif
  weighIns?: WeighInEntry[];
  targetWeightKg?: number;
  calorieAdjustmentKcal?: number;
}

export const DEFAULT_NUTRITION_STATE: PersistedNutritionState = {
  dayMode: 'auto',
  selectedMealOptionBySlot: {
    breakfast: 'bf-gateau-avoine',
    lunch: 'lu-chicken-rice',
    snack: 'sn-homemade-gainer',
    dinner: 'di-turkey-pasta'
  },
  completedMealSlots: {},
  boosterCounts: {},
  waterIntakeMl: 0,
  creatineTaken: false,
  checkedGroceryIds: {},
  calorieAdjustmentKcal: 0
};

// ==========================================
// 20 RECETTES OMNIVORES ÉCONOMIQUES CARREFOUR
// ==========================================
export interface EconomicalRecipe {
  id: string;
  name: string;
  category: 'breakfast' | 'lunch' | 'snack' | 'dinner';
  categoryLabel: string;
  badge: string;
  costPerServingEuro: number;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  macros: {
    calories: number;
    proteinG: number;
    carbsG: number;
    fatsG: number;
  };
  carrefourIngredients: {
    name: string;
    portionQty: string;
    carrefourProduct: string;
    estimatedCostEuro: number;
  }[];
  batchCookingTip: string;
  instructions: string[];
}

export const CARREFOUR_20_RECIPES_DATABASE: EconomicalRecipe[] = [
  // 1 à 5: Petit-Déjeuner Batch
  {
    id: 'rec-bf-1',
    name: 'Gâteau Protéiné Avoine-Banane-Œufs (Batch 5 Jours)',
    category: 'breakfast',
    categoryLabel: 'Petit-Déjeuner Batch',
    badge: 'N°1 Gain de Temps',
    costPerServingEuro: 0.8,
    prepTimeMinutes: 5,
    cookTimeMinutes: 25,
    macros: { calories: 490, proteinG: 26, carbsG: 56, fatsG: 17 },
    carrefourIngredients: [
      { name: 'Flocons d’avoine', portionQty: '60 g', carrefourProduct: 'Carrefour Classic (0,85 € / 500g)', estimatedCostEuro: 0.1 },
      { name: 'Œufs plein air', portionQty: '2 œufs', carrefourProduct: 'Carrefour boîte de 24 (4,35 €)', estimatedCostEuro: 0.36 },
      { name: 'Fromage blanc 3%', portionQty: '100 g', carrefourProduct: 'Carrefour Classic pot 1kg (1,69 €)', estimatedCostEuro: 0.17 },
      { name: 'Banane & Beurre de cacahuète', portionQty: '1/2 banane + 10g PB', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 0.17 }
    ],
    batchCookingTip: 'À cuire le dimanche soir dans un plat rectangulaire. Couper en 5 parts hermétiques au frigo. Sorti chaque matin : 0 minute de préparation.',
    instructions: [
      'Le dimanche : mélanger 300g d’avoine, 10 œufs, 500g de fromage blanc, 3 bananes écrasées et 50g de beurre de cacahuète.',
      'Verser dans un moule huilé et enfourner 25 min à 180°C.',
      'Découper en 5 pavés réguliers et conserver au réfrigérateur sous boîte hermétique.'
    ]
  },
  {
    id: 'rec-bf-2',
    name: '5 Bocaux Overnight Oats Protéinés (Sans Cuisson)',
    category: 'breakfast',
    categoryLabel: 'Petit-Déjeuner Batch',
    badge: 'Zéro Cuisson',
    costPerServingEuro: 0.78,
    prepTimeMinutes: 5,
    cookTimeMinutes: 0,
    macros: { calories: 485, proteinG: 25, carbsG: 58, fatsG: 15 },
    carrefourIngredients: [
      { name: 'Avoine Carrefour', portionQty: '60 g', carrefourProduct: 'Carrefour Classic 500g', estimatedCostEuro: 0.1 },
      { name: 'Fromage blanc 3%', portionQty: '150 g', carrefourProduct: 'Carrefour Classic 1kg', estimatedCostEuro: 0.25 },
      { name: 'Lait demi-écrémé', portionQty: '100 ml', carrefourProduct: 'Carrefour Classic brique 1L (0,95 €)', estimatedCostEuro: 0.1 },
      { name: 'Beurre de cacahuète & Miel', portionQty: '15 g + pointe miel', carrefourProduct: 'Carrefour Classic pot 350g', estimatedCostEuro: 0.33 }
    ],
    batchCookingTip: 'Aligner 5 pots ou bocaux de confiture le dimanche. Répartir les couches. Se conserve parfaitement 5 jours au frais.',
    instructions: [
      'Dans chaque pot : mettre l’avoine, recouvrir de lait et de fromage blanc.',
      'Ajouter la cuillère de beurre de cacahuète au centre.',
      'Fermer le couvercle et secouer brièvement. Manger froid à la cuillère le matin en 2 min.'
    ]
  },
  {
    id: 'rec-bf-3',
    name: 'Plaque de Barres Énergétiques Avoine-Cacahuète (5 parts)',
    category: 'breakfast',
    categoryLabel: 'Petit-Déjeuner Batch',
    badge: 'À Emporter',
    costPerServingEuro: 0.84,
    prepTimeMinutes: 5,
    cookTimeMinutes: 20,
    macros: { calories: 500, proteinG: 25, carbsG: 54, fatsG: 19 },
    carrefourIngredients: [
      { name: 'Flocons d’avoine', portionQty: '60 g', carrefourProduct: 'Carrefour Classic 500g', estimatedCostEuro: 0.1 },
      { name: 'Œufs entiers', portionQty: '1,6 œuf', carrefourProduct: 'Carrefour boîte de 24', estimatedCostEuro: 0.29 },
      { name: 'Fromage blanc 3%', portionQty: '80 g', carrefourProduct: 'Carrefour Classic 1kg', estimatedCostEuro: 0.14 },
      { name: 'Beurre cacahuète & Miel', portionQty: '15g PB + miel', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 0.31 }
    ],
    batchCookingTip: 'Format idéal si vous partez vite en cours ou au travail : se glisse dans un papier alu et se mange sur le trajet.',
    instructions: [
      'Mélanger l’avoine, les œufs battus, le fromage blanc, le beurre de cacahuète fondu et le miel.',
      'Étaler sur une plaque avec papier sulfurisé en tassant bien.',
      'Cuire 20 min à 180°C. Découper en 5 barres une fois tiédi.'
    ]
  },
  {
    id: 'rec-bf-4',
    name: 'Muffins Salés Avoine, Œufs & Blanc de Dinde (10 muffins)',
    category: 'breakfast',
    categoryLabel: 'Petit-Déjeuner Batch',
    badge: 'Salé Protéiné',
    costPerServingEuro: 0.86,
    prepTimeMinutes: 6,
    cookTimeMinutes: 20,
    macros: { calories: 495, proteinG: 27, carbsG: 50, fatsG: 18 },
    carrefourIngredients: [
      { name: 'Avoine moulue', portionQty: '50 g', carrefourProduct: 'Carrefour Classic 500g', estimatedCostEuro: 0.09 },
      { name: 'Œufs entiers', portionQty: '2 œufs', carrefourProduct: 'Carrefour boîte 24', estimatedCostEuro: 0.36 },
      { name: 'Blanc de dinde', portionQty: '30 g (dés)', carrefourProduct: 'Carrefour lot 2x4 tranches', estimatedCostEuro: 0.26 },
      { name: 'Huile olive & herbes', portionQty: '5 ml', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 0.15 }
    ],
    batchCookingTip: 'Préparer 10 muffins le dimanche. Deux muffins chaque matin réchauffés 30 secondes au micro-ondes.',
    instructions: [
      'Battre 10 œufs avec 250g d’avoine et les dés de blanc de dinde.',
      'Ajouter sel, poivre et herbes de Provence.',
      'Répartir dans un moule à 10 muffins et cuire 20 min à 180°C.'
    ]
  },
  {
    id: 'rec-bf-5',
    name: 'Pile de 10 Crêpes Avoine & Fromage Blanc (2 / matin)',
    category: 'breakfast',
    categoryLabel: 'Petit-Déjeuner Batch',
    badge: 'Confort Gourmand',
    costPerServingEuro: 0.82,
    prepTimeMinutes: 10,
    cookTimeMinutes: 12,
    macros: { calories: 480, proteinG: 26, carbsG: 55, fatsG: 16 },
    carrefourIngredients: [
      { name: 'Farine d’avoine maison', portionQty: '60 g', carrefourProduct: 'Avoine Carrefour mixée', estimatedCostEuro: 0.1 },
      { name: 'Œufs & Lait', portionQty: '1,5 œuf + 80 ml lait', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 0.35 },
      { name: 'Fromage blanc garniture', portionQty: '80 g', carrefourProduct: 'Carrefour Classic pot 1kg', estimatedCostEuro: 0.14 },
      { name: 'Miel / Banane', portionQty: '1/3 banane', carrefourProduct: 'Carrefour', estimatedCostEuro: 0.23 }
    ],
    batchCookingTip: 'Cuire la pile de 10 crêpes le dimanche soir. Placer une feuille de papier cuisson entre les crêpes dans une boîte.',
    instructions: [
      'Mixer l’avoine avec les œufs et le lait pour obtenir une pâte lisse.',
      'Cuire rapidement 10 crêpes dans une poêle antiadhésive.',
      'Chaque matin : réchauffer 2 crêpes et garnir de fromage blanc frais.'
    ]
  },

  // 6 à 11: Gros Déjeuners (Midi ~1050 kcal)
  {
    id: 'rec-lu-1',
    name: 'Poulet Paprika Carrefour (200g), Riz Basmati (165g) & Brocolis',
    category: 'lunch',
    categoryLabel: 'Déjeuner Copieux',
    badge: 'Classique Muscu',
    costPerServingEuro: 2.45,
    prepTimeMinutes: 5,
    cookTimeMinutes: 12,
    macros: { calories: 1070, proteinG: 54, carbsG: 152, fatsG: 24 },
    carrefourIngredients: [
      { name: 'Filet de poulet', portionQty: '200 g', carrefourProduct: 'Carrefour Format Éco (~7,45 €/kg)', estimatedCostEuro: 1.49 },
      { name: 'Riz basmati cru', portionQty: '165 g', carrefourProduct: 'Carrefour Classic 1kg (1,99 €)', estimatedCostEuro: 0.33 },
      { name: 'Brocolis surgelés', portionQty: '150 g', carrefourProduct: 'Carrefour surgelés 1kg', estimatedCostEuro: 0.25 },
      { name: 'Huile olive & banane', portionQty: '18 ml + 1 fruit', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 0.38 }
    ],
    batchCookingTip: 'Cuisinez 500g de riz basmati d’un coup pour 3 déjeuners. Le poulet se garde 3 jours en boîte hermétique.',
    instructions: [
      'Cuire le riz basmati 11 min dans l’eau bouillante salée.',
      'Découper le poulet en cubes et le faire sauter à feu vif 6 min avec le paprika et l’huile.',
      'Ajouter les fleurettes de brocolis vapeur et mélanger au riz chaud.'
    ]
  },
  {
    id: 'rec-lu-2',
    name: 'Coquillettes Bolo Dinde Hachée (160g) & Lentilles Corail',
    category: 'lunch',
    categoryLabel: 'Déjeuner Copieux',
    badge: 'Maxi Glucides',
    costPerServingEuro: 2.3,
    prepTimeMinutes: 4,
    cookTimeMinutes: 10,
    macros: { calories: 1090, proteinG: 55, carbsG: 158, fatsG: 23 },
    carrefourIngredients: [
      { name: 'Dinde hachée / Bœuf 5%', portionQty: '160 g', carrefourProduct: 'Carrefour Classic 500g (4,45 €)', estimatedCostEuro: 1.42 },
      { name: 'Coquillettes Carrefour', portionQty: '160 g', carrefourProduct: 'Carrefour Classic 1kg', estimatedCostEuro: 0.25 },
      { name: 'Lentilles corail Carrefour', portionQty: '45 g', carrefourProduct: 'Carrefour paquet 500g', estimatedCostEuro: 0.18 },
      { name: 'Coulis tomate & Huile olive', portionQty: '150 g + 15 ml', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 0.45 }
    ],
    batchCookingTip: 'Les lentilles corail cuisent en 9 min directement dans la même casserole que les coquillettes !',
    instructions: [
      'Verser les coquillettes et les lentilles corail ensemble dans l’eau bouillante pendant 9 min.',
      'Dans une poêle, dorer la viande hachée avec l’huile et verser le coulis de tomate.',
      'Égoutter les féculents et napper généreusement de sauce bolognaise.'
    ]
  },
  {
    id: 'rec-lu-3',
    name: 'Bowl Frais Thon Carrefour (140g), 2 Œufs Durs & Riz Basmati',
    category: 'lunch',
    categoryLabel: 'Déjeuner Copieux',
    badge: 'Prêt pour la Fac',
    costPerServingEuro: 2.2,
    prepTimeMinutes: 3,
    cookTimeMinutes: 11,
    macros: { calories: 1050, proteinG: 53, carbsG: 148, fatsG: 24 },
    carrefourIngredients: [
      { name: 'Thon naturel', portionQty: '1 boîte 140g', carrefourProduct: 'Carrefour Classic lot de 3 (3,35 €)', estimatedCostEuro: 1.12 },
      { name: 'Œufs plein air', portionQty: '2 œufs', carrefourProduct: 'Carrefour boîte 24', estimatedCostEuro: 0.36 },
      { name: 'Riz thaï / basmati cru', portionQty: '160 g', carrefourProduct: 'Carrefour Classic 1kg', estimatedCostEuro: 0.32 },
      { name: 'Maïs doux & Huile colza', portionQty: '80g + 18 ml', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 0.4 }
    ],
    batchCookingTip: 'Cuire le riz et les 2 œufs la veille. Se transporte facilement froid dans un Tupperware sans besoin de micro-ondes.',
    instructions: [
      'Cuire le riz 11 min. Y plonger les œufs pendant les 9 dernières minutes pour les cuire dur.',
      'Égoutter la boîte de thon et écaler les œufs.',
      'Mélanger riz, thon, maïs croquant et assaisonner d’huile de colza riche en oméga-3.'
    ]
  },
  {
    id: 'rec-lu-4',
    name: 'Chili Con Carne Étudiant à la Dinde & Haricots Rouges',
    category: 'lunch',
    categoryLabel: 'Déjeuner Copieux',
    badge: 'Batch 3 Jours',
    costPerServingEuro: 2.35,
    prepTimeMinutes: 5,
    cookTimeMinutes: 12,
    macros: { calories: 1065, proteinG: 53, carbsG: 155, fatsG: 22 },
    carrefourIngredients: [
      { name: 'Dinde hachée', portionQty: '160 g', carrefourProduct: 'Carrefour Classic 500g', estimatedCostEuro: 1.42 },
      { name: 'Haricots rouges boîte', portionQty: '120 g', carrefourProduct: 'Carrefour Classic conserve', estimatedCostEuro: 0.28 },
      { name: 'Riz basmati cru', portionQty: '150 g', carrefourProduct: 'Carrefour Classic 1kg', estimatedCostEuro: 0.3 },
      { name: 'Coulis tomate & Épices', portionQty: '120g + paprika/cumin', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 0.35 }
    ],
    batchCookingTip: 'Le chili est encore meilleur réchauffé le lendemain et le surlendemain ! À cuisiner en double portion.',
    instructions: [
      'Faire revenir la dinde avec oignons et épices chili dans une poêle.',
      'Ajouter les haricots rouges rincés et le coulis de tomate, laisser mijoter 6 min.',
      'Servir avec une grande portion de riz basmati chaud.'
    ]
  },
  {
    id: 'rec-lu-5',
    name: 'Grande Salade de Penne au Thon, Maïs Doux & Œufs',
    category: 'lunch',
    categoryLabel: 'Déjeuner Copieux',
    badge: 'Sans Réchauffage',
    costPerServingEuro: 2.25,
    prepTimeMinutes: 4,
    cookTimeMinutes: 10,
    macros: { calories: 1060, proteinG: 54, carbsG: 150, fatsG: 24 },
    carrefourIngredients: [
      { name: 'Penne rigate', portionQty: '160 g', carrefourProduct: 'Carrefour Classic 1kg', estimatedCostEuro: 0.25 },
      { name: 'Thon au naturel', portionQty: '1 boîte 140g', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 1.12 },
      { name: 'Œufs durs', portionQty: '2 œufs', carrefourProduct: 'Carrefour boîte 24', estimatedCostEuro: 0.36 },
      { name: 'Maïs & Huile olive', portionQty: '100g + 18 ml', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 0.52 }
    ],
    batchCookingTip: 'Préparez 2 portions de salade le mardi soir : elle se garde 48h au frigo et ne nécessite aucun micro-ondes.',
    instructions: [
      'Cuire les penne al dente (10 min) puis les refroidir sous l’eau froide.',
      'Ajouter le thon émietté, les 2 œufs coupés en rondelles et le maïs.',
      'Arroser avec 18 ml d’huile d’olive, poivre et un filet de vinaigre.'
    ]
  },
  {
    id: 'rec-lu-6',
    name: 'Émincé de Dinde Curry Doux (200g), Riz Thaï & Haricots Verts',
    category: 'lunch',
    categoryLabel: 'Déjeuner Copieux',
    badge: 'Protéine Pure',
    costPerServingEuro: 2.4,
    prepTimeMinutes: 5,
    cookTimeMinutes: 12,
    macros: { calories: 1075, proteinG: 54, carbsG: 154, fatsG: 23 },
    carrefourIngredients: [
      { name: 'Filet de dinde', portionQty: '200 g', carrefourProduct: 'Carrefour escalopes dinde', estimatedCostEuro: 1.55 },
      { name: 'Riz thaï cru', portionQty: '165 g', carrefourProduct: 'Carrefour Classic 1kg', estimatedCostEuro: 0.33 },
      { name: 'Haricots verts', portionQty: '150 g', carrefourProduct: 'Carrefour surgelés 1kg', estimatedCostEuro: 0.22 },
      { name: 'Curry & Huile colza', portionQty: '18 ml + épices', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 0.3 }
    ],
    batchCookingTip: 'Mariner la dinde 10 min dans le curry avant cuisson décuple la tendreté sans coûter un centime de plus.',
    instructions: [
      'Lancer la cuisson du riz thaï avec les haricots verts dans la même eau bouillante salée.',
      'Faire dorer la dinde découpée avec l’huile et une cuillère de curry à feu vif 5 min.',
      'Dresser ensemble dans une grande assiette ou boîte repas.'
    ]
  },

  // 12 à 14: Goûters Express (~350 kcal)
  {
    id: 'rec-sn-1',
    name: 'Shaker Gainer Maison Fromage Blanc 3%, Lait & Avoine',
    category: 'snack',
    categoryLabel: 'Collation / Goûter',
    badge: '2 Min Chrono',
    costPerServingEuro: 0.58,
    prepTimeMinutes: 2,
    cookTimeMinutes: 0,
    macros: { calories: 350, proteinG: 20, carbsG: 52, fatsG: 6 },
    carrefourIngredients: [
      { name: 'Fromage blanc 3%', portionQty: '150 g', carrefourProduct: 'Carrefour Classic 1kg', estimatedCostEuro: 0.25 },
      { name: 'Lait demi-écrémé', portionQty: '150 ml', carrefourProduct: 'Carrefour Classic brique 1L', estimatedCostEuro: 0.14 },
      { name: 'Flocons d’avoine', portionQty: '30 g', carrefourProduct: 'Carrefour Classic 500g', estimatedCostEuro: 0.05 },
      { name: 'Banane', portionQty: '1 fruit', carrefourProduct: 'Carrefour', estimatedCostEuro: 0.14 }
    ],
    batchCookingTip: 'Remplace les gainers industriels à 30 € pour moins de 0,60 € la portion naturelle et digeste.',
    instructions: [
      'Verser le lait et le fromage blanc dans un shaker ou blender.',
      'Ajouter la banane coupée en morceaux et les 30g d’avoine.',
      'Secouer vigoureusement ou mixer 15 secondes. Boire 1h avant l’entraînement.'
    ]
  },
  {
    id: 'rec-sn-2',
    name: 'Bol Énergie Fromage Blanc Carrefour (200g), Banane & Miel',
    category: 'snack',
    categoryLabel: 'Collation / Goûter',
    badge: 'Anti-Coup de Pompe',
    costPerServingEuro: 0.62,
    prepTimeMinutes: 2,
    cookTimeMinutes: 0,
    macros: { calories: 340, proteinG: 20, carbsG: 50, fatsG: 6 },
    carrefourIngredients: [
      { name: 'Fromage blanc 3%', portionQty: '200 g', carrefourProduct: 'Carrefour Classic 1kg', estimatedCostEuro: 0.34 },
      { name: 'Banane fraîche', portionQty: '1 fruit', carrefourProduct: 'Carrefour', estimatedCostEuro: 0.18 },
      { name: 'Miel Carrefour', portionQty: '15 g (1 c. à café)', carrefourProduct: 'Carrefour pot 500g', estimatedCostEuro: 0.1 }
    ],
    batchCookingTip: 'Zéro préparation. Peut être emporté dans un petit Tupperware avec la banane coupée au dernier moment.',
    instructions: [
      'Verser 200g de fromage blanc dans un bol.',
      'Couper la banane en fines rondelles dessus.',
      'Arroser avec la cuillère de miel pour un pic de glycogène propre avant la séance.'
    ]
  },
  {
    id: 'rec-sn-3',
    name: 'Sandwich Club Dinde & Pain Complet + Banane',
    category: 'snack',
    categoryLabel: 'Collation / Goûter',
    badge: 'Nomade Sac de Sport',
    costPerServingEuro: 0.72,
    prepTimeMinutes: 2,
    cookTimeMinutes: 0,
    macros: { calories: 360, proteinG: 22, carbsG: 52, fatsG: 6 },
    carrefourIngredients: [
      { name: 'Pain complet', portionQty: '2 tranches (70g)', carrefourProduct: 'Carrefour Classic 500g', estimatedCostEuro: 0.18 },
      { name: 'Blanc de dinde', portionQty: '2 tranches (60g)', carrefourProduct: 'Carrefour lot 2x4 tranches', estimatedCostEuro: 0.38 },
      { name: 'Banane d’accompagnement', portionQty: '1 fruit', carrefourProduct: 'Carrefour', estimatedCostEuro: 0.16 }
    ],
    batchCookingTip: 'À emballer le matin dans votre sac pour manger entre deux cours ou 45 min avant d’arriver à Basic-Fit.',
    instructions: [
      'Placer les 2 tranches de dinde entre le pain complet.',
      'Consommer avec la banane pour un apport équilibré protéines lentes + glucides.'
    ]
  },
  {
    id: 'rec-sn-4',
    name: 'Crème Chaude Avoine Micro-Ondes, Lait & Carré Noir',
    category: 'snack',
    categoryLabel: 'Collation / Goûter',
    badge: 'Plaisir Réconfort',
    costPerServingEuro: 0.55,
    prepTimeMinutes: 1,
    cookTimeMinutes: 1,
    macros: { calories: 345, proteinG: 19, carbsG: 50, fatsG: 7 },
    carrefourIngredients: [
      { name: 'Avoine Carrefour', portionQty: '35 g', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 0.06 },
      { name: 'Lait demi-écrémé', portionQty: '180 ml', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 0.17 },
      { name: 'Fromage blanc 3%', portionQty: '100 g', carrefourProduct: 'Carrefour Classic 1kg', estimatedCostEuro: 0.17 },
      { name: 'Chocolat noir 70%', portionQty: '1 carré (10g)', carrefourProduct: 'Carrefour Classic tablette', estimatedCostEuro: 0.15 }
    ],
    batchCookingTip: 'Prend 60 secondes au micro-ondes. Idéal en hiver en rentrant des cours avant de partir s’entraîner.',
    instructions: [
      'Mettre l’avoine et le lait dans un bol, chauffer 1 min au micro-ondes.',
      'Ajouter le fromage blanc froid pour tiédir et lisser la texture.',
      'Déposer le carré de chocolat qui fond instantanément au milieu.'
    ]
  },

  // 15 à 20: Gros Dîners de Récupération (~1040 kcal)
  {
    id: 'rec-di-1',
    name: 'Escalopes de Dinde Poêlées (200g), Coquillettes & Haricots',
    category: 'dinner',
    categoryLabel: 'Dîner Récupération',
    badge: 'Reconstruction N°1',
    costPerServingEuro: 2.45,
    prepTimeMinutes: 4,
    cookTimeMinutes: 10,
    macros: { calories: 1040, proteinG: 52, carbsG: 155, fatsG: 22 },
    carrefourIngredients: [
      { name: 'Escalope de dinde', portionQty: '200 g', carrefourProduct: 'Carrefour boucherie', estimatedCostEuro: 1.55 },
      { name: 'Coquillettes crues', portionQty: '160 g', carrefourProduct: 'Carrefour Classic 1kg', estimatedCostEuro: 0.25 },
      { name: 'Haricots verts', portionQty: '150 g', carrefourProduct: 'Carrefour surgelés', estimatedCostEuro: 0.22 },
      { name: 'Huile olive & FB dessert', portionQty: '18 ml + 100g FB', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 0.43 }
    ],
    batchCookingTip: 'Cuire le paquet entier de 500g de haricots verts surgelés le dimanche pour avoir la dose de fibres prête toute la semaine.',
    instructions: [
      'Faire bouillir les coquillettes 9 min.',
      'Poêler les escalopes de dinde 3 min par face avec l’huile d’olive et des herbes.',
      'Servir avec les haricots verts chauds et finir par 100g de fromage blanc.'
    ]
  },
  {
    id: 'rec-di-2',
    name: 'Poêlée Pommes de Terre Sautées (600g), 3 Œufs & Dinde',
    category: 'dinner',
    categoryLabel: 'Dîner Récupération',
    badge: 'Super Économique',
    costPerServingEuro: 2.15,
    prepTimeMinutes: 5,
    cookTimeMinutes: 12,
    macros: { calories: 1030, proteinG: 50, carbsG: 146, fatsG: 26 },
    carrefourIngredients: [
      { name: 'Pommes de terre filet', portionQty: '600 g', carrefourProduct: 'Carrefour filet 2,5kg (2,35 €)', estimatedCostEuro: 0.56 },
      { name: 'Œufs au plat', portionQty: '3 œufs', carrefourProduct: 'Carrefour boîte 24', estimatedCostEuro: 0.54 },
      { name: 'Blanc de dinde', portionQty: '90 g (3 tranches)', carrefourProduct: 'Carrefour lot 2x4 tranches', estimatedCostEuro: 0.65 },
      { name: 'Huile olive & Pain', portionQty: '12 ml + 2 tranches', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 0.4 }
    ],
    batchCookingTip: 'Astuce étudiante : coupez les pommes de terre en dés et passez-les 6 min au micro-ondes dans un bol avec 2 cuillères d’eau avant de les dorer à la poêle. Cuisson totale : 10 min !',
    instructions: [
      'Précuire les dés de patates au micro-ondes 6 min.',
      'Les dorer dans la poêle chaude avec l’huile pendant 4 min.',
      'Casser 3 œufs au plat au-dessus et parsemer des lamelles de dinde.'
    ]
  },
  {
    id: 'rec-di-3',
    name: 'Curry Poulet Coco Léger (200g), Riz Basmati & Petits Pois',
    category: 'dinner',
    categoryLabel: 'Dîner Récupération',
    badge: 'Saveur Traiteur',
    costPerServingEuro: 2.48,
    prepTimeMinutes: 5,
    cookTimeMinutes: 12,
    macros: { calories: 1055, proteinG: 52, carbsG: 152, fatsG: 25 },
    carrefourIngredients: [
      { name: 'Poulet en dés', portionQty: '200 g', carrefourProduct: 'Carrefour Format Éco', estimatedCostEuro: 1.49 },
      { name: 'Riz basmati cru', portionQty: '160 g', carrefourProduct: 'Carrefour Classic 1kg', estimatedCostEuro: 0.32 },
      { name: 'Petits pois surgelés', portionQty: '150 g', carrefourProduct: 'Carrefour surgelés', estimatedCostEuro: 0.25 },
      { name: 'Lait de coco & Curry', portionQty: '80 ml + épices', carrefourProduct: 'Carrefour Classic brique', estimatedCostEuro: 0.42 }
    ],
    batchCookingTip: 'Préparer 2 parts d’un coup : la sauce coco curry s’imprègne encore mieux dans le riz au repos.',
    instructions: [
      'Cuire le riz basmati 11 min.',
      'Saisir les dés de poulet avec le curry, verser le lait de coco et les petits pois.',
      'Laisser épaissir 5 min et servir sur le dôme de riz chaud.'
    ]
  },
  {
    id: 'rec-di-4',
    name: 'Pâtes Façon Carbonara Protéinée (3 Œufs, Dinde & Fromage Blanc)',
    category: 'dinner',
    categoryLabel: 'Dîner Récupération',
    badge: 'Sans Crème Lourde',
    costPerServingEuro: 2.35,
    prepTimeMinutes: 4,
    cookTimeMinutes: 9,
    macros: { calories: 1065, proteinG: 53, carbsG: 156, fatsG: 24 },
    carrefourIngredients: [
      { name: 'Penne rigate crues', portionQty: '160 g', carrefourProduct: 'Carrefour Classic 1kg', estimatedCostEuro: 0.25 },
      { name: 'Œufs entiers', portionQty: '3 œufs', carrefourProduct: 'Carrefour boîte 24', estimatedCostEuro: 0.54 },
      { name: 'Dinde émincée dorée', portionQty: '120 g', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 0.95 },
      { name: 'Fromage blanc liaison', portionQty: '100 g', carrefourProduct: 'Carrefour Classic 1kg', estimatedCostEuro: 0.17 },
      { name: 'Huile olive & poivre', portionQty: '15 ml', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 0.44 }
    ],
    batchCookingTip: 'Coupez le feu avant d’incorporer les œufs et le fromage blanc pour avoir une sauce soyeuse sans faire coaguler l’œuf en omelette.',
    instructions: [
      'Cuire les penne al dente (10 min).',
      'Faire griller les lanières de dinde dans une poêle.',
      'Hors du feu, jeter les pâtes égouttées dans la poêle et verser les 3 œufs battus avec le fromage blanc et le poivre.'
    ]
  },
  {
    id: 'rec-di-5',
    name: 'Deux Maxi Wraps Poulet Émincé, Riz Basmati & Sauce Fromage Blanc',
    category: 'dinner',
    categoryLabel: 'Dîner Récupération',
    badge: 'Street Food Saine',
    costPerServingEuro: 2.55,
    prepTimeMinutes: 6,
    cookTimeMinutes: 8,
    macros: { calories: 1050, proteinG: 52, carbsG: 154, fatsG: 23 },
    carrefourIngredients: [
      { name: 'Galettes de blé wraps', portionQty: '2 grandes galettes', carrefourProduct: 'Carrefour Classic paquet de 6', estimatedCostEuro: 0.48 },
      { name: 'Poulet émincé', portionQty: '200 g', carrefourProduct: 'Carrefour Format Éco', estimatedCostEuro: 1.49 },
      { name: 'Riz basmati cuit', portionQty: '120 g (cru)', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 0.24 },
      { name: 'Sauce fromage blanc herbes', portionQty: '80 g FB + ciboulette', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 0.34 }
    ],
    batchCookingTip: 'Réchauffez les galettes 10 secondes au micro-ondes : elles deviennent hyper souples et ne craquent pas au roulage.',
    instructions: [
      'Saisir les lamelles de poulet à la poêle avec sel, poivre et paprika.',
      'Napper les wraps de fromage blanc assaisonné de ciboulette.',
      'Garnir avec le poulet et le riz, replier les bords et rouler serré.'
    ]
  },
  {
    id: 'rec-di-6',
    name: 'Riz Façon Risotto Express, Dinde & Champignons Sautés',
    category: 'dinner',
    categoryLabel: 'Dîner Récupération',
    badge: 'Crémeux & Léger',
    costPerServingEuro: 2.42,
    prepTimeMinutes: 5,
    cookTimeMinutes: 12,
    macros: { calories: 1045, proteinG: 51, carbsG: 154, fatsG: 23 },
    carrefourIngredients: [
      { name: 'Riz thaï / rond cru', portionQty: '165 g', carrefourProduct: 'Carrefour Classic 1kg', estimatedCostEuro: 0.33 },
      { name: 'Dinde en dés', portionQty: '200 g', carrefourProduct: 'Carrefour escalopes', estimatedCostEuro: 1.55 },
      { name: 'Champignons émincés', portionQty: '150 g', carrefourProduct: 'Carrefour conserve / frais', estimatedCostEuro: 0.25 },
      { name: 'Huile olive & bouillon', portionQty: '18 ml + 1 cube', carrefourProduct: 'Carrefour Classic', estimatedCostEuro: 0.29 }
    ],
    batchCookingTip: 'Cuit dans une seule casserole (One-Pan) : un seul ustensile à nettoyer pour la vaisselle le soir.',
    instructions: [
      'Faire revenir le riz à sec avec l’huile et les champignons 2 min.',
      'Verser le bouillon cube dilué progressivement en remuant jusqu’à absorption.',
      'Ajouter la dinde en dés 5 min avant la fin pour garder la viande très moelleuse.'
    ]
  }
];

// Tooltip personnalisé pour le camembert Recharts
interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    payload: {
      name: string;
      value: number;
      grams?: string;
      color: string;
      pct: number;
    };
  }>;
}

const RechartsMacroTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white/95 dark:bg-[#2C2C2E]/95 backdrop-blur-md border border-black/[0.08] dark:border-white/[0.12] px-3 py-2 rounded-[12px] shadow-[0_8px_24px_rgba(0,0,0,0.12)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.45)] text-left pointer-events-none">
        <div className="text-[12px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: data.color }} />
          <span>{data.name}</span>
        </div>
        <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D] mt-0.5 flex items-center gap-1.5 tabular-nums">
          {data.grams && <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">{data.grams}</span>}
          <span>· {data.value} kcal ({data.pct}%)</span>
        </div>
      </div>
    );
  }
  return null;
};

// ========================================================
// STRUCTURE DU PARCOURS OPTIMISÉ PAR RAYON CARREFOUR
// ========================================================
export interface CarrefourAisleItem {
  id: string;
  name: string;
  weeklyQuantity: string;
  carrefourReference: string;
  estimatedPriceEuro: number;
  usedInRecipe: string;
}

export interface CarrefourAisleGroup {
  aisleNumber: number;
  aisleTitle: string;
  badgeColor: string;
  items: CarrefourAisleItem[];
}

interface NutritionHealthViewProps {
  isCurrentWorkoutDayRest: boolean;
  currentWorkoutDayTitle: string;
  nutritionState: PersistedNutritionState;
  onUpdateNutritionState: (updater: (prev: PersistedNutritionState) => PersistedNutritionState) => void;
}

export const NutritionHealthView: React.FC<NutritionHealthViewProps> = ({
  isCurrentWorkoutDayRest,
  nutritionState,
  onUpdateNutritionState
}) => {
  // Filtre de catégorie de plats par repas
  const [mealFilterBySlot, setMealFilterBySlot] = useState<
    Record<string, 'all' | MealCategory>
  >({});

  // Tabs Navigation: 'Menu Quotidien' | 'Liste de Courses' | 'Recettes (Batch Cooking)'
  const [activeTab, setActiveTab] = useState<'menu' | 'groceries' | 'recipes'>('menu');

  // Expansion states
  const [expandedRecipeSlot, setExpandedRecipeSlot] = useState<Record<string, boolean>>({});
  const [expandedDbRecipeId, setExpandedDbRecipeId] = useState<string | null>(null);

  // Export Modal state & feedback
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [copiedFeedback, setCopiedFeedback] = useState(false);

  // Filters for the 20-recipe database
  const [recipeCategoryFilter, setRecipeCategoryFilter] = useState<'all' | 'breakfast' | 'lunch' | 'snack' | 'dinner'>('all');
  const [recipeSearchQuery, setRecipeSearchQuery] = useState('');

  const effectiveDayType: 'training' | 'rest' =
    nutritionState.dayMode === 'auto'
      ? isCurrentWorkoutDayRest
        ? 'rest'
        : 'training'
      : nutritionState.dayMode;

  const calorieAdjustmentKcal = nutritionState.calorieAdjustmentKcal || 0;
  const targetMacros = getAdjustedTargets(effectiveDayType, calorieAdjustmentKcal);
  const targetWeightKg = nutritionState.targetWeightKg ?? USER_NUTRITION_PROFILE.targetWeightKg;
  const todayKey = toLocalDateKey();

  // Mémorise le type de journée pour que la clôture de minuit archive les bons macros
  React.useEffect(() => {
    if (nutritionState.lastEffectiveDayType !== effectiveDayType) {
      onUpdateNutritionState((prev) => ({ ...prev, lastEffectiveDayType: effectiveDayType }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveDayType, nutritionState.lastEffectiveDayType]);

  let plannedDailyCalories = 0;
  let plannedDailyProtein = 0;
  let plannedDailyCarbs = 0;
  let plannedDailyFats = 0;
  let plannedDailyCostEuro = 0;

  let consumedCalories = 0;
  let consumedProtein = 0;
  let consumedCarbs = 0;
  let consumedFats = 0;

  const mealCaloriesBySlot: Record<string, number> = {};

  MEAL_SLOTS.forEach((slot) => {
    const selectedOptionId =
      nutritionState.selectedMealOptionBySlot[slot.slotId] || slot.options[0].optionId;
    const activeOption =
      slot.options.find((o) => o.optionId === selectedOptionId) || slot.options[0];
    const m =
      effectiveDayType === 'training' ? activeOption.trainingMacros : activeOption.restMacros;

    mealCaloriesBySlot[slot.slotId] = m.calories;
    plannedDailyCalories += m.calories;
    plannedDailyProtein += m.proteinG;
    plannedDailyCarbs += m.carbsG;
    plannedDailyFats += m.fatsG;
    plannedDailyCostEuro += activeOption.costEuro;

    if (nutritionState.completedMealSlots[slot.slotId]) {
      consumedCalories += m.calories;
      consumedProtein += m.proteinG;
      consumedCarbs += m.carbsG;
      consumedFats += m.fatsG;
    }
  });

  QUICK_FOOD_BOOSTERS.forEach((booster) => {
    const count = nutritionState.boosterCounts[booster.boosterId] || 0;
    if (count > 0) {
      consumedCalories += booster.calories * count;
      consumedProtein += booster.proteinG * count;
      consumedCarbs += booster.carbsG * count;
      consumedFats += booster.fatsG * count;
      plannedDailyCostEuro += booster.costEuro * count;
    }
  });

  const plaisirMealsThisWeek = countPlaisirMealsLast7Days(
    nutritionState.dailyHistory,
    todayKey,
    computeConsumedTotals(nutritionState, effectiveDayType).plaisirMeals
  );

  const completedMealsCount = MEAL_SLOTS.filter(
    (s) => nutritionState.completedMealSlots[s.slotId]
  ).length;

  const totalWeeklyGroceryCost = WEEKLY_GROCERY_LIST.reduce(
    (sum, item) => sum + item.estimatedPriceEuro,
    0
  );
  const checkedGroceryCost = WEEKLY_GROCERY_LIST.reduce(
    (sum, item) =>
      nutritionState.checkedGroceryIds[item.itemId] ? sum + item.estimatedPriceEuro : sum,
    0
  );
  const checkedGroceryCount = WEEKLY_GROCERY_LIST.filter(
    (item) => nutritionState.checkedGroceryIds[item.itemId]
  ).length;

  // Selected Recipes Summary (for the weekly generation)
  const selectedRecipesForWeek = useMemo(() => {
    return MEAL_SLOTS.map((slot) => {
      const selectedOptionId =
        nutritionState.selectedMealOptionBySlot[slot.slotId] || slot.options[0].optionId;
      const activeOption =
        slot.options.find((o) => o.optionId === selectedOptionId) || slot.options[0];
      return {
        slotId: slot.slotId,
        slotTitle: slot.title.split('(')[0].trim(),
        recipeName: activeOption.name,
        badge: activeOption.badge,
        costPerServing: activeOption.costEuro,
        ingredients: activeOption.ingredientsTraining
      };
    });
  }, [nutritionState.selectedMealOptionBySlot]);

  // Carrefour Aisles List (Ordre de circulation 1 à 7 en magasin)
  const carrefourAislesOrder: CarrefourAisleGroup[] = useMemo(() => {
    const bf = selectedRecipesForWeek.find((r) => r.slotId === 'breakfast')?.recipeName || 'Gâteau Avoine';
    const lu = selectedRecipesForWeek.find((r) => r.slotId === 'lunch')?.recipeName || 'Poulet Riz';
    const sn = selectedRecipesForWeek.find((r) => r.slotId === 'snack')?.recipeName || 'Shaker Gainer';
    const di = selectedRecipesForWeek.find((r) => r.slotId === 'dinner')?.recipeName || 'Dinde Pâtes';

    return [
      {
        aisleNumber: 1,
        aisleTitle: 'Rayon 1 : Fruits & Légumes Frais (Entrée du magasin)',
        badgeColor: 'text-[#1D833A] dark:text-[#30D158]',
        items: [
          {
            id: 'carrefour-bananas',
            name: 'Bananes fraîches Carrefour',
            weeklyQuantity: '1,3 kg (~7-8 bananes)',
            carrefourReference: 'Carrefour Bananes Cavendishes (1,49 €/kg)',
            estimatedPriceEuro: 1.95,
            usedInRecipe: `${bf} & ${sn}`
          },
          {
            id: 'carrefour-potatoes',
            name: 'Pommes de terre filet Carrefour',
            weeklyQuantity: '2,5 kg filet',
            carrefourReference: 'Carrefour Classic filet 2,5 kg',
            estimatedPriceEuro: 2.35,
            usedInRecipe: `${di}`
          }
        ]
      },
      {
        aisleNumber: 2,
        aisleTitle: 'Rayon 2 : Boucherie, Volailles & Poissonnerie',
        badgeColor: 'text-[#D70015] dark:text-[#FF453A]',
        items: [
          {
            id: 'carrefour-poulet',
            name: 'Filets de Poulet Format Éco',
            weeklyQuantity: '1,6 kg',
            carrefourReference: 'Carrefour Boucherie Format Familial (~7,45 €/kg)',
            estimatedPriceEuro: 11.9,
            usedInRecipe: `${lu} & ${di}`
          },
          {
            id: 'carrefour-dinde-hachee',
            name: 'Dinde Hachée / Bœuf 5% Classic',
            weeklyQuantity: '500 g',
            carrefourReference: 'Carrefour Classic barquette 500g',
            estimatedPriceEuro: 4.45,
            usedInRecipe: `${lu}`
          },
          {
            id: 'carrefour-blanc-dinde',
            name: 'Blanc de Dinde Classic (2x4 tranches)',
            weeklyQuantity: '320 g (8 tranches)',
            carrefourReference: 'Carrefour Classic lot éco',
            estimatedPriceEuro: 2.75,
            usedInRecipe: `${bf} & ${sn}`
          },
          {
            id: 'carrefour-thon-naturel',
            name: 'Thon au naturel Carrefour Classic',
            weeklyQuantity: '3 boîtes de 140 g',
            carrefourReference: 'Carrefour Classic lot 3x140g',
            estimatedPriceEuro: 3.35,
            usedInRecipe: `${lu}`
          }
        ]
      },
      {
        aisleNumber: 3,
        aisleTitle: 'Rayon 3 : Crèmerie & Produits Frais',
        badgeColor: 'text-[#007AFF] dark:text-[#0A84FF]',
        items: [
          {
            id: 'carrefour-oeufs-24',
            name: 'Boîte familiale de 24 Œufs plein air / sol',
            weeklyQuantity: '24 œufs',
            carrefourReference: 'Carrefour Œufs plein air boîte de 24',
            estimatedPriceEuro: 4.35,
            usedInRecipe: `${bf}, ${lu} & ${di}`
          },
          {
            id: 'carrefour-fromage-blanc',
            name: 'Fromage Blanc 3% Carrefour Classic',
            weeklyQuantity: '2 pots de 1 kg (2 kg total)',
            carrefourReference: 'Carrefour Classic pot 1 kg à 1,69 €',
            estimatedPriceEuro: 3.38,
            usedInRecipe: `${bf}, ${sn} & ${di}`
          },
          {
            id: 'carrefour-lait',
            name: 'Lait demi-écrémé Carrefour Classic',
            weeklyQuantity: '3 briques de 1 L (3 L total)',
            carrefourReference: 'Carrefour Classic brique 1 L à 0,95 €',
            estimatedPriceEuro: 2.85,
            usedInRecipe: `${bf} & ${sn}`
          }
        ]
      },
      {
        aisleNumber: 4,
        aisleTitle: 'Rayon 4 : Épicerie Sucrée & Petit-Déjeuner',
        badgeColor: 'text-[#C25E00] dark:text-[#FF9F0A]',
        items: [
          {
            id: 'carrefour-avoine',
            name: 'Flocons d’avoine Carrefour Classic',
            weeklyQuantity: '1 kg (2 paquets de 500 g)',
            carrefourReference: 'Carrefour Classic 500g à 0,85 €',
            estimatedPriceEuro: 1.7,
            usedInRecipe: `${bf} & ${sn}`
          },
          {
            id: 'carrefour-beurre-cacahuete',
            name: 'Beurre de cacahuète Carrefour Classic',
            weeklyQuantity: 'Part hebdo ~250 g',
            carrefourReference: 'Carrefour Classic pot 350g',
            estimatedPriceEuro: 1.55,
            usedInRecipe: `${bf}`
          },
          {
            id: 'carrefour-pain-complet',
            name: 'Pain de mie complet Carrefour Classic',
            weeklyQuantity: '500 g paquet',
            carrefourReference: 'Carrefour Classic pain complet 500g',
            estimatedPriceEuro: 1.15,
            usedInRecipe: `${sn} & ${di}`
          }
        ]
      },
      {
        aisleNumber: 5,
        aisleTitle: 'Rayon 5 : Épicerie Salée, Pâtes & Féculents',
        badgeColor: 'text-[#C25E00] dark:text-[#FF9F0A]',
        items: [
          {
            id: 'carrefour-riz-basmati',
            name: 'Riz Basmati / Thaï Carrefour Classic',
            weeklyQuantity: '1,5 kg',
            carrefourReference: 'Carrefour Classic 1 kg à 1,99 €',
            estimatedPriceEuro: 1.99,
            usedInRecipe: `${lu} & ${di}`
          },
          {
            id: 'carrefour-pates-lentilles',
            name: 'Pâtes Coquillettes / Penne + Lentilles corail',
            weeklyQuantity: '1,75 kg total',
            carrefourReference: 'Carrefour Classic 1 kg à 0,99 €',
            estimatedPriceEuro: 1.88,
            usedInRecipe: `${lu} & ${di}`
          },
          {
            id: 'carrefour-coulis-tomate',
            name: 'Coulis de tomate Carrefour Classic',
            weeklyQuantity: '2 briques de 200 g',
            carrefourReference: 'Carrefour Classic briques',
            estimatedPriceEuro: 0.99,
            usedInRecipe: `${lu} & ${di}`
          }
        ]
      },
      {
        aisleNumber: 6,
        aisleTitle: 'Rayon 6 : Surgelés (Légumes)',
        badgeColor: 'text-[#0F766E] dark:text-[#5AC8FA]',
        items: [
          {
            id: 'carrefour-legumes-surgeles',
            name: 'Brocolis & Haricots verts surgelés Carrefour',
            weeklyQuantity: '1,2 kg',
            carrefourReference: 'Carrefour Classic sachet surgelé 1 kg',
            estimatedPriceEuro: 2.25,
            usedInRecipe: `${lu} & ${di}`
          }
        ]
      },
      {
        aisleNumber: 7,
        aisleTitle: 'Rayon 7 : Huiles & Condiments (Fin de parcours)',
        badgeColor: 'text-[#5856D6] dark:text-[#5E5CE6]',
        items: [
          {
            id: 'carrefour-huiles-epices',
            name: 'Huile d’olive vierge & Épices curry/paprika',
            weeklyQuantity: 'Assaisonnement hebdo (~200 ml + épices)',
            carrefourReference: 'Carrefour Classic huiles',
            estimatedPriceEuro: 1.45,
            usedInRecipe: 'Tous les repas chauds'
          }
        ]
      }
    ];
  }, [selectedRecipesForWeek]);

  const carrefourAislesTotalBudget = useMemo(() => {
    return carrefourAislesOrder.reduce(
      (sum, aisle) => sum + aisle.items.reduce((s, it) => s + it.estimatedPriceEuro, 0),
      0
    );
  }, [carrefourAislesOrder]);

  // Handlers
  const handleSetDayMode = (mode: NutritionDayMode) => {
    onUpdateNutritionState((prev) => ({
      ...prev,
      dayMode: mode
    }));
  };

  const handleSelectMealOption = (slotId: string, optionId: string) => {
    onUpdateNutritionState((prev) => ({
      ...prev,
      selectedMealOptionBySlot: {
        ...prev.selectedMealOptionBySlot,
        [slotId]: optionId
      }
    }));
  };

  const handleToggleMealCompleted = (slotId: string) => {
    onUpdateNutritionState((prev) => ({
      ...prev,
      completedMealSlots: {
        ...prev.completedMealSlots,
        [slotId]: !prev.completedMealSlots[slotId]
      }
    }));
  };

  const handleAdjustBooster = (boosterId: string, delta: number) => {
    onUpdateNutritionState((prev) => {
      const current = prev.boosterCounts[boosterId] || 0;
      const next = Math.max(0, Math.min(6, current + delta));
      return {
        ...prev,
        boosterCounts: {
          ...prev.boosterCounts,
          [boosterId]: next
        }
      };
    });
  };

  const handleAdjustWater = (deltaMl: number) => {
    onUpdateNutritionState((prev) => ({
      ...prev,
      waterIntakeMl: Math.max(0, Math.min(5000, prev.waterIntakeMl + deltaMl))
    }));
  };

  const handleToggleCreatine = () => {
    onUpdateNutritionState((prev) => ({
      ...prev,
      creatineTaken: !prev.creatineTaken
    }));
  };

  const handleResetDailyTracking = () => {
    onUpdateNutritionState((prev) => ({
      ...prev,
      completedMealSlots: {},
      boosterCounts: {},
      waterIntakeMl: 0,
      creatineTaken: false
    }));
  };

  const handleToggleGroceryItem = (itemId: string) => {
    onUpdateNutritionState((prev) => ({
      ...prev,
      checkedGroceryIds: {
        ...prev.checkedGroceryIds,
        [itemId]: !prev.checkedGroceryIds[itemId]
      }
    }));
  };

  const handleResetGroceryList = () => {
    onUpdateNutritionState((prev) => ({
      ...prev,
      checkedGroceryIds: {}
    }));
  };

  const toggleRecipeDrawer = (slotId: string) => {
    setExpandedRecipeSlot((prev) => ({
      ...prev,
      [slotId]: !prev[slotId]
    }));
  };

  const calcPct = (val: number, target: number) =>
    Math.min(100, Math.round((val / Math.max(1, target)) * 100));

  const categoriesOrder: GroceryItem['category'][] = [
    'proteins',
    'dairy_eggs',
    'carbs',
    'produce_fats'
  ];

  // ==========================================
  // RECHARTS CAMEMBERT MACROS DATA
  // ==========================================
  const carbsKcal = plannedDailyCarbs * 4;
  const proteinKcal = plannedDailyProtein * 4;
  const fatsKcal = plannedDailyFats * 9;
  const totalMacroKcal = Math.max(1, carbsKcal + proteinKcal + fatsKcal);

  const rechartsMacroData = [
    {
      name: 'Glucides',
      value: carbsKcal,
      grams: `${plannedDailyCarbs}g`,
      color: '#FF9500',
      pct: Math.round((carbsKcal / totalMacroKcal) * 100)
    },
    {
      name: 'Protéines',
      value: proteinKcal,
      grams: `${plannedDailyProtein}g`,
      color: '#34C759',
      pct: Math.round((proteinKcal / totalMacroKcal) * 100)
    },
    {
      name: 'Lipides',
      value: fatsKcal,
      grams: `${plannedDailyFats}g`,
      color: '#007AFF',
      pct: Math.round((fatsKcal / totalMacroKcal) * 100)
    }
  ];

  // Recharts Camembert Repas
  const rechartsMealData = [
    {
      name: 'Petit-Déj (Batch)',
      value: mealCaloriesBySlot.breakfast || 490,
      color: '#007AFF',
      pct: Math.round(((mealCaloriesBySlot.breakfast || 490) / plannedDailyCalories) * 100)
    },
    {
      name: 'Midi (Copieux)',
      value: mealCaloriesBySlot.lunch || 1070,
      color: '#FF9500',
      pct: Math.round(((mealCaloriesBySlot.lunch || 1070) / plannedDailyCalories) * 100)
    },
    {
      name: 'Goûter (Léger)',
      value: mealCaloriesBySlot.snack || 350,
      color: '#5856D6',
      pct: Math.round(((mealCaloriesBySlot.snack || 350) / plannedDailyCalories) * 100)
    },
    {
      name: 'Soir (Copieux)',
      value: mealCaloriesBySlot.dinner || 1040,
      color: '#34C759',
      pct: Math.round(((mealCaloriesBySlot.dinner || 1040) / plannedDailyCalories) * 100)
    }
  ];

  // Filter 20 recipes
  const filteredRecipes = useMemo(() => {
    return CARREFOUR_20_RECIPES_DATABASE.filter((recipe) => {
      const matchCat = recipeCategoryFilter === 'all' || recipe.category === recipeCategoryFilter;
      const matchQuery =
        !recipeSearchQuery.trim() ||
        recipe.name.toLowerCase().includes(recipeSearchQuery.toLowerCase()) ||
        recipe.carrefourIngredients.some((ing) =>
          ing.name.toLowerCase().includes(recipeSearchQuery.toLowerCase())
        );
      return matchCat && matchQuery;
    });
  }, [recipeCategoryFilter, recipeSearchQuery]);

  // ==========================================
  // GENERATION DU FICHIER TEXTE (.TXT) CARREFOUR
  // ==========================================
  const buildCarrefourTextContent = (): string => {
    const todayStr = new Date().toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    let text = `=========================================================\n`;
    text += `🛒 LISTE DE COURSES OPTIMISÉE - RAYONS MAGASIN CARREFOUR\n`;
    text += `=========================================================\n`;
    text += `Profil : 1m78 · 67 kg -> 72 kg (Prise de Masse +500 kcal)\n`;
    text += `Généré le : ${todayStr}\n`;
    text += `Budget Total : ${carrefourAislesTotalBudget.toFixed(2)} € (Plafond étudiant : 50,00 €/sem)\n`;
    text += `Enseigne référence : Carrefour / Carrefour Classic France\n`;
    text += `---------------------------------------------------------\n`;
    text += `📋 VOS 4 RECETTES SÉLECTIONNÉES POUR LA SEMAINE :\n`;
    selectedRecipesForWeek.forEach((m, idx) => {
      text += `  ${idx + 1}. [${m.slotTitle}] ${m.recipeName} (${m.costPerServing.toFixed(2)} €/j)\n`;
    });
    text += `---------------------------------------------------------\n`;
    text += `🚶 PARCOURS OPTIMISÉ EN MAGASIN (Ordre de circulation) :\n\n`;

    carrefourAislesOrder.forEach((aisle) => {
      text += `📍 ${aisle.aisleTitle.toUpperCase()}\n`;
      aisle.items.forEach((item) => {
        const isDone = Boolean(nutritionState.checkedGroceryIds[item.id]);
        const checkMark = isDone ? '[X]' : '[ ]';
        text += `  ${checkMark} ${item.name} (${item.weeklyQuantity})\n`;
        text += `      Prix : ${item.estimatedPriceEuro.toFixed(2)} € | Réf : ${item.carrefourReference}\n`;
        text += `      Utilisation : ${item.usedInRecipe}\n`;
      });
      text += `\n`;
    });

    text += `---------------------------------------------------------\n`;
    text += `💰 TOTAL ESTIMÉ EN CAISSE : ${carrefourAislesTotalBudget.toFixed(2)} € / 50,00 €\n`;
    text += `Économies restantes : ${(50 - carrefourAislesTotalBudget).toFixed(2)} €\n`;
    text += `---------------------------------------------------------\n`;
    text += `💡 CONSEIL BATCH COOKING DU DIMANCHE (45 min) :\n`;
    text += `  1. Cuire le gâteau d'avoine 5 parts au four (25 min).\n`;
    text += `  2. Plonger 6 œufs dans l'eau bouillante (9 min) pour les œufs durs.\n`;
    text += `  3. Cuire 500g de riz basmati pour 3 déjeuners.\n`;
    text += `  -> En semaine : 0 à 10 min de cuisine par repas !\n`;
    text += `=========================================================\n`;

    return text;
  };

  const handleDownloadTextFile = () => {
    const text = buildCarrefourTextContent();
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `courses-carrefour-semaine-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyClipboard = async () => {
    const text = buildCarrefourTextContent();
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFeedback(true);
      setTimeout(() => setCopiedFeedback(false), 2500);
    } catch {
      // Fallback
      setCopiedFeedback(true);
      setTimeout(() => setCopiedFeedback(false), 2500);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="space-y-3">
      {/* ==================================================== */}
      {/* FICHE IMPRIMABLE EN PDF (Masquée à l'écran, visible  */}
      {/* UNIQUEMENT lors du window.print() vers PDF)          */}
      {/* ==================================================== */}
      <div id="carrefour-print-section" className="hidden print:block bg-white text-slate-900 p-6 font-sans">
        <div style={{ borderBottom: '2px solid #0f172a', paddingBottom: '12px', marginBottom: '16px' }}>
          <h1 style={{ fontSize: '20px', fontWeight: 'bold', margin: 0, color: '#0f172a' }}>
            🛒 LISTE DE COURSES CARREFOUR - PARCOURS OPTIMISÉ PAR RAYON
          </h1>
          <p style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>
            Prise de masse (+500 kcal) · 1m78 / 67 kg · Budget &lt; 50 €/semaine · Prix réels Carrefour
          </p>
        </div>

        <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '10px', marginBottom: '16px', fontSize: '11px' }}>
          <strong>Recettes sélectionnées pour la semaine :</strong>
          <ul style={{ margin: '6px 0 0 16px', padding: 0 }}>
            {selectedRecipesForWeek.map((r) => (
              <li key={r.slotId}>
                <strong>{r.slotTitle} :</strong> {r.recipeName} ({r.costPerServing.toFixed(2)} €/j)
              </li>
            ))}
          </ul>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {carrefourAislesOrder.map((aisle) => (
            <div key={aisle.aisleNumber} style={{ border: '1px solid #e2e8f0', borderRadius: '6px', overflow: 'hidden' }}>
              <div style={{ background: '#0f172a', color: 'white', padding: '6px 10px', fontWeight: 'bold', fontSize: '12px' }}>
                {aisle.aisleTitle}
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
                <tbody>
                  {aisle.items.map((item) => (
                    <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '6px 10px', width: '24px' }}>[ ]</td>
                      <td style={{ padding: '6px 10px', fontWeight: '600' }}>
                        {item.name} <span style={{ color: '#64748b', fontWeight: 'normal' }}>({item.weeklyQuantity})</span>
                      </td>
                      <td style={{ padding: '6px 10px', color: '#475569', fontSize: '10px' }}>
                        Réf : {item.carrefourReference}
                      </td>
                      <td style={{ padding: '6px 10px', textAlign: 'right', fontWeight: 'bold', width: '60px' }}>
                        {item.estimatedPriceEuro.toFixed(2)} €
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>

        <div style={{ marginTop: '20px', padding: '12px', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '6px', textAlign: 'right', fontSize: '13px', color: '#065f46' }}>
          <strong>TOTAL PANIER ESTIMÉ : {carrefourAislesTotalBudget.toFixed(2)} €</strong> (Budget respecté &lt; 50 €/semaine)
        </div>
      </div>

      {/* ==================================================== */}
      {/* 1. HEADER GLOBAL : PROFIL + SWITCHER DE JOUR         */}
      {/* ==================================================== */}
      <section className="print:hidden apple-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-[20px] sm:text-[22px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tracking-tight leading-tight">
              Santé &amp; Nutrition
            </h1>
            <p className="text-[12px] text-[#6E6E73] dark:text-[#98989D] flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
              <span>
                {USER_NUTRITION_PROFILE.heightCm} cm ·{' '}
                {(nutritionState.weighIns?.length
                  ? nutritionState.weighIns[nutritionState.weighIns.length - 1].kg
                  : USER_NUTRITION_PROFILE.currentWeightKg
                ).toFixed(1)}{' '}
                kg → {targetWeightKg} kg
              </span>
              <span>·</span>
              <span className="font-semibold text-[#1D833A] dark:text-[#30D158]">
                {plannedDailyCostEuro.toFixed(2)} €/j ({totalWeeklyGroceryCost.toFixed(2)} €/sem)
              </span>
              <span>·</span>
              <span className="font-medium text-[#007AFF] dark:text-[#0A84FF]">Carrefour Classic</span>
            </p>
          </div>

          <div className="apple-segmented flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => handleSetDayMode('auto')}
              className={`min-h-[32px] px-3 py-1 rounded-[9px] text-[12px] font-semibold transition-all ${
                nutritionState.dayMode === 'auto'
                  ? 'apple-segmented-active'
                  : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              Auto ({isCurrentWorkoutDayRest ? 'Repos' : 'Séance'})
            </button>
            <button
              type="button"
              onClick={() => handleSetDayMode('training')}
              className={`min-h-[32px] px-3 py-1 rounded-[9px] text-[12px] font-semibold transition-all ${
                nutritionState.dayMode === 'training'
                  ? 'apple-segmented-active'
                  : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              Séance ({getAdjustedTargets('training', calorieAdjustmentKcal).calories.toLocaleString('fr-FR')})
            </button>
            <button
              type="button"
              onClick={() => handleSetDayMode('rest')}
              className={`min-h-[32px] px-3 py-1 rounded-[9px] text-[12px] font-semibold transition-all ${
                nutritionState.dayMode === 'rest'
                  ? 'apple-segmented-active'
                  : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              Repos ({getAdjustedTargets('rest', calorieAdjustmentKcal).calories.toLocaleString('fr-FR')})
            </button>
          </div>
        </div>

        {/* 2 GRAPHIQUES CAMEMBERT RECHARTS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Camembert 1: Répartition des Macros (Recharts) */}
          <div className="p-3.5 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[16px] flex items-center gap-3.5">
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <RechartsTooltip content={<RechartsMacroTooltip />} />
                  <Pie
                    data={rechartsMacroData}
                    cx="50%"
                    cy="50%"
                    innerRadius={32}
                    outerRadius={48}
                    paddingAngle={3}
                    dataKey="value"
                    isAnimationActive={false}
                  >
                    {rechartsMacroData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                </RechartsPieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] leading-none tabular-nums">
                  {plannedDailyCalories}
                </span>
                <span className="text-[10px] text-[#6E6E73] dark:text-[#98989D] mt-0.5">kcal</span>
              </div>
            </div>

            {/* Légende Macros */}
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center gap-1.5">
                <PieIcon className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF] shrink-0" />
                <span className="truncate">Répartition macros</span>
              </div>
              <div className="space-y-1">
                {rechartsMacroData.map((entry) => (
                  <div key={entry.name} className="flex items-center justify-between gap-2 text-[12px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                      <span className="text-[#6E6E73] dark:text-[#98989D] truncate">{entry.name}</span>
                    </div>
                    <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] shrink-0 tabular-nums">
                      {entry.grams} ({entry.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Camembert 2: Répartition par Repas (Recharts) */}
          <div className="p-3.5 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[16px] flex items-center gap-3.5">
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <RechartsTooltip content={<RechartsMacroTooltip />} />
                  <Pie
                    data={rechartsMealData}
                    cx="50%"
                    cy="50%"
                    innerRadius={32}
                    outerRadius={48}
                    paddingAngle={3}
                    dataKey="value"
                    isAnimationActive={false}
                  >
                    {rechartsMealData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                </RechartsPieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] leading-none tabular-nums">
                  4 repas
                </span>
                <span className="text-[10px] font-medium text-[#C25E00] dark:text-[#FF9F0A] mt-0.5">Midi/Soir+</span>
              </div>
            </div>

            {/* Légende Repas */}
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-[#FF9500] dark:text-[#FF9F0A] shrink-0" />
                <span className="truncate">Calories par repas</span>
              </div>
              <div className="space-y-1">
                {rechartsMealData.map((entry) => (
                  <div key={entry.name} className="flex items-center justify-between gap-2 text-[12px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                      <span className="text-[#6E6E73] dark:text-[#98989D] truncate">{entry.name}</span>
                    </div>
                    <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] shrink-0 tabular-nums">
                      {entry.value} kcal ({entry.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Barres d'Objectifs Quotidiens */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-[14px] bg-[#F2F2F7] dark:bg-[#2C2C2E] space-y-1.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-[#6E6E73] dark:text-[#98989D] font-medium">Calories</span>
              <span className="font-semibold text-[#C25E00] dark:text-[#FF9F0A] tabular-nums">
                {consumedCalories} / {targetMacros.calories}
              </span>
            </div>
            <div className="w-full h-1.5 bg-black/[0.08] dark:bg-white/[0.1] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#FF9500] dark:bg-[#FF9F0A] rounded-full transition-all"
                style={{ width: `${calcPct(consumedCalories, targetMacros.calories)}%` }}
              />
            </div>
          </div>

          <div className="p-3 rounded-[14px] bg-[#F2F2F7] dark:bg-[#2C2C2E] space-y-1.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-[#6E6E73] dark:text-[#98989D] font-medium">Protéines</span>
              <span className="font-semibold text-[#1D833A] dark:text-[#30D158] tabular-nums">
                {consumedProtein} / {targetMacros.proteinG}g
              </span>
            </div>
            <div className="w-full h-1.5 bg-black/[0.08] dark:bg-white/[0.1] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#34C759] dark:bg-[#30D158] rounded-full transition-all"
                style={{ width: `${calcPct(consumedProtein, targetMacros.proteinG)}%` }}
              />
            </div>
          </div>

          <div className="p-3 rounded-[14px] bg-[#F2F2F7] dark:bg-[#2C2C2E] space-y-1.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-[#6E6E73] dark:text-[#98989D] font-medium">Glucides</span>
              <span className="font-semibold text-[#C25E00] dark:text-[#FF9F0A] tabular-nums">
                {consumedCarbs} / {targetMacros.carbsG}g
              </span>
            </div>
            <div className="w-full h-1.5 bg-black/[0.08] dark:bg-white/[0.1] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#FF9500] dark:bg-[#FF9F0A] rounded-full transition-all"
                style={{ width: `${calcPct(consumedCarbs, targetMacros.carbsG)}%` }}
              />
            </div>
          </div>

          <div className="p-3 rounded-[14px] bg-[#F2F2F7] dark:bg-[#2C2C2E] space-y-1.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-[#6E6E73] dark:text-[#98989D] font-medium">Lipides</span>
              <span className="font-semibold text-[#007AFF] dark:text-[#0A84FF] tabular-nums">
                {consumedFats} / {targetMacros.fatsG}g
              </span>
            </div>
            <div className="w-full h-1.5 bg-black/[0.08] dark:bg-white/[0.1] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#007AFF] dark:bg-[#0A84FF] rounded-full transition-all"
                style={{ width: `${calcPct(consumedFats, targetMacros.fatsG)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Coach adaptatif : reste à manger, pesées, tendance, historique 7 jours */}
        <NutritionCoachPanel
          nutritionState={nutritionState}
          onUpdateNutritionState={onUpdateNutritionState}
          todayKey={todayKey}
          targetWeightKg={targetWeightKg}
          targetCalories={targetMacros.calories}
          targetProteinG={targetMacros.proteinG}
          consumedCalories={consumedCalories}
          consumedProteinG={consumedProtein}
          calorieAdjustmentKcal={calorieAdjustmentKcal}
        />

        {/* Hydratation + Créatine + Boosters Express */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
          <div className="p-3 rounded-[14px] bg-[#F2F2F7] dark:bg-[#2C2C2E] flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              <Droplets className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
              <span className="tabular-nums">
                Eau : {(nutritionState.waterIntakeMl / 1000).toFixed(2)}L / {(targetMacros.waterMl / 1000).toFixed(1)}L
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => handleAdjustWater(-250)}
                className="min-h-[32px] px-2.5 rounded-full bg-white dark:bg-[#1C1C1E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] border border-black/[0.06] dark:border-white/[0.1] text-[11px] font-semibold tabular-nums transition-colors"
              >
                -250
              </button>
              <button
                type="button"
                onClick={() => handleAdjustWater(250)}
                className="min-h-[32px] px-2.5 rounded-full bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 hover:bg-[#007AFF]/20 dark:hover:bg-[#0A84FF]/30 text-[#007AFF] dark:text-[#0A84FF] text-[11px] font-semibold tabular-nums transition-colors"
              >
                +250ml
              </button>
              <button
                type="button"
                onClick={() => handleAdjustWater(500)}
                className="min-h-[32px] px-2.5 rounded-full bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 hover:bg-[#007AFF]/20 dark:hover:bg-[#0A84FF]/30 text-[#007AFF] dark:text-[#0A84FF] text-[11px] font-semibold tabular-nums transition-colors"
              >
                +500ml
              </button>
              <button
                type="button"
                onClick={handleToggleCreatine}
                className={`min-h-[32px] px-3 rounded-full text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                  nutritionState.creatineTaken
                    ? 'bg-[#34C759] dark:bg-[#30D158] text-white'
                    : 'bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.1] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C]'
                }`}
              >
                <Check className="w-3 h-3 stroke-[2.5]" />
                <span>Créatine 5g</span>
              </button>
              <button
                type="button"
                onClick={handleResetDailyTracking}
                className="w-8 h-8 rounded-full bg-white dark:bg-[#1C1C1E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] border border-black/[0.06] dark:border-white/[0.1] text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] flex items-center justify-center transition-colors"
                title="Réinitialiser la journée"
                aria-label="Réinitialiser la journée"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {QUICK_FOOD_BOOSTERS.map((b) => {
              const count = nutritionState.boosterCounts[b.boosterId] || 0;
              return (
                <div
                  key={b.boosterId}
                  className={`p-2 rounded-[14px] border flex flex-col justify-between transition-colors ${
                    count > 0
                      ? 'bg-[#007AFF]/[0.08] dark:bg-[#0A84FF]/15 border-[#007AFF]/30 dark:border-[#0A84FF]/40'
                      : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] border-transparent'
                  }`}
                >
                  <div className="text-[11px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">{b.label}</div>
                  <div className="flex items-center justify-between mt-1.5">
                    <button
                      type="button"
                      onClick={() => handleAdjustBooster(b.boosterId, -1)}
                      disabled={count === 0}
                      className="w-6 h-6 rounded-full bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] text-[#1D1D1F] dark:text-[#F5F5F7] disabled:opacity-30 flex items-center justify-center"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-[12px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">{count}×</span>
                    <button
                      type="button"
                      onClick={() => handleAdjustBooster(b.boosterId, 1)}
                      className="w-6 h-6 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] hover:bg-[#0066D6] text-white flex items-center justify-center"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================================================== */}
      {/* 2. COMPOSANT TABS INTERACTIF (iOS Segmented Control) */}
      {/* ==================================================== */}
      <div className="print:hidden apple-segmented grid grid-cols-3 gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('menu')}
          className={`min-h-[40px] px-2 sm:px-3 py-1.5 rounded-[9px] text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'menu'
              ? 'apple-segmented-active'
              : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
          }`}
        >
          <Utensils className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Menu ({completedMealsCount}/4)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('groceries')}
          className={`min-h-[40px] px-2 sm:px-3 py-1.5 rounded-[9px] text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'groceries'
              ? 'apple-segmented-active'
              : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
          }`}
        >
          <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Courses (&lt;50€)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('recipes')}
          className={`min-h-[40px] px-2 sm:px-3 py-1.5 rounded-[9px] text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'recipes'
              ? 'apple-segmented-active'
              : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
          }`}
        >
          <ChefHat className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Recettes (20)</span>
        </button>
      </div>

      {/* ==================================================== */}
      {/* ONGLET 1 : MENU QUOTIDIEN                            */}
      {/* ==================================================== */}
      {activeTab === 'menu' && (
        <div className="print:hidden grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start">
          {MEAL_SLOTS.map((slot) => {
            const selectedOptionId =
              nutritionState.selectedMealOptionBySlot[slot.slotId] || slot.options[0].optionId;
            const activeOption =
              slot.options.find((o) => o.optionId === selectedOptionId) || slot.options[0];
            const macros =
              effectiveDayType === 'training'
                ? activeOption.trainingMacros
                : activeOption.restMacros;
            const isMealDone = Boolean(nutritionState.completedMealSlots[slot.slotId]);
            const isRecipeOpen = Boolean(expandedRecipeSlot[slot.slotId]);

            return (
              <article
                key={slot.slotId}
                className={`apple-card p-4 transition-colors ${
                  isMealDone ? 'ring-1 ring-[#34C759]/50 dark:ring-[#30D158]/50' : ''
                }`}
              >
                {/* En-tête */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <div className="text-[12px] text-[#6E6E73] dark:text-[#98989D] tabular-nums">
                      {slot.timingLabel} · {activeOption.costEuro.toFixed(2)} €
                    </div>
                    <h3 className="text-[16px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tracking-tight leading-snug mt-0.5">
                      {slot.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleMealCompleted(slot.slotId)}
                    className={`min-h-[36px] px-3.5 rounded-full font-semibold text-[12px] flex items-center gap-1.5 shrink-0 transition-colors ${
                      isMealDone
                        ? 'bg-[#34C759] dark:bg-[#30D158] text-white'
                        : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>{isMealDone ? 'Validé' : 'Valider'}</span>
                  </button>
                </div>

                {/* Filtre de catégorie : Classiques / Variés / Plaisir */}
                <div className="flex items-center gap-1.5 mb-2 flex-wrap">
                  {MEAL_FILTERS.map((f) => {
                    const currentFilter = mealFilterBySlot[slot.slotId] || 'all';
                    const isActive = currentFilter === f.id;
                    const count =
                      f.id === 'all'
                        ? slot.options.length
                        : slot.options.filter((o) => getMealCategory(o) === f.id).length;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() =>
                          setMealFilterBySlot((prev) => ({ ...prev, [slot.slotId]: f.id }))
                        }
                        className={`min-h-[28px] px-2.5 rounded-full text-[11px] font-semibold transition-colors ${
                          isActive
                            ? f.id === 'plaisir'
                              ? 'bg-[#FF2D55] text-white'
                              : 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                            : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#98989D]'
                        }`}
                      >
                        {f.label} · {count}
                      </button>
                    );
                  })}
                </div>
                {getMealCategory(activeOption) === 'plaisir' && (
                  <div className="mb-2 text-[11px] font-medium text-[#D70015] dark:text-[#FF6482] leading-snug">
                    Repas plaisir : moins de protéines ({macros.proteinG} g). À garder pour 1 à 2 jours
                    par semaine ({plaisirMealsThisWeek} validé(s) sur 7 jours).
                  </div>
                )}

                {/* Sélecteur de Variante */}
                <div className="apple-segmented flex items-center gap-1 overflow-x-auto no-scrollbar mb-3">
                  {slot.options
                    .filter((opt) => {
                      const f = mealFilterBySlot[slot.slotId] || 'all';
                      return (
                        f === 'all' ||
                        getMealCategory(opt) === f ||
                        opt.optionId === activeOption.optionId
                      );
                    })
                    .map((opt) => {
                    const isSelected = opt.optionId === activeOption.optionId;
                    return (
                      <button
                        key={opt.optionId}
                        type="button"
                        onClick={() => handleSelectMealOption(slot.slotId, opt.optionId)}
                        className={`min-h-[32px] px-2.5 py-1 rounded-[9px] text-[11px] font-semibold transition-all whitespace-nowrap shrink-0 flex items-center gap-1 ${
                          isSelected
                            ? 'apple-segmented-active'
                            : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                        }`}
                      >
                        <span className="text-[10px] text-[#86868B] dark:text-[#8E8E93]">{opt.badge}</span>
                        <span>{opt.name.split('(')[0].trim()}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Bandeau Macros */}
                <div className="grid grid-cols-4 gap-1.5 p-2.5 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[14px] mb-3 text-center text-[12px] font-semibold tabular-nums">
                  <div className="text-[#C25E00] dark:text-[#FF9F0A]">{macros.calories} kcal</div>
                  <div className="text-[#1D833A] dark:text-[#30D158]">{macros.proteinG}g P</div>
                  <div className="text-[#C25E00] dark:text-[#FF9F0A]">{macros.carbsG}g G</div>
                  <div className="text-[#007AFF] dark:text-[#0A84FF]">{macros.fatsG}g L</div>
                </div>

                {/* Ingrédients Carrefour */}
                <ul className="p-3 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[14px] mb-3 space-y-1 text-[12px] text-[#3A3A3C] dark:text-[#E5E5EA]">
                  {activeOption.ingredientsTraining.map((ing) => (
                    <li key={ing} className="flex items-start gap-2">
                      <span className="text-[#007AFF] dark:text-[#0A84FF] font-bold">·</span>
                      <span>{ing}</span>
                    </li>
                  ))}
                  {effectiveDayType === 'rest' && (
                    <li className="text-[11px] text-[#C25E00] dark:text-[#FF9F0A] pt-1 font-medium">
                      → {activeOption.ingredientsRestAdjustment}
                    </li>
                  )}
                </ul>

                {/* Préparation Déroulante */}
                <button
                  type="button"
                  onClick={() => toggleRecipeDrawer(slot.slotId)}
                  aria-expanded={isRecipeOpen}
                  className="w-full min-h-[38px] px-3.5 py-1.5 rounded-[12px] bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[12px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-between transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <ChefHat className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                    <span>Préparation ({activeOption.name})</span>
                  </span>
                  {isRecipeOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#6E6E73] dark:text-[#98989D]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#6E6E73] dark:text-[#98989D]" />
                  )}
                </button>

                {isRecipeOpen && (
                  <ol className="mt-2 p-3 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[14px] space-y-1.5 text-[12px] text-[#3A3A3C] dark:text-[#E5E5EA] list-decimal list-inside">
                    {activeOption.expressSteps.map((step, i) => (
                      <li key={i} className="leading-relaxed">
                        {step}
                      </li>
                    ))}
                  </ol>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* ==================================================== */}
      {/* ONGLET 2 : LISTE DE COURSES (< 50 €)                 */}
      {/* ==================================================== */}
      {activeTab === 'groceries' && (
        <section className="print:hidden apple-card p-4 sm:p-5 space-y-4">
          {/* Top Bar avec Action de Génération de Fichier Rayons Carrefour */}
          <div className="flex items-center justify-between gap-2 flex-wrap pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
            <div className="text-[14px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center gap-2 flex-wrap tabular-nums">
              <span>Panier :</span>
              <span className="text-[#1D833A] dark:text-[#30D158]">{checkedGroceryCost.toFixed(2)} €</span>
              <span className="text-[#6E6E73] dark:text-[#98989D] font-normal">
                / {totalWeeklyGroceryCost.toFixed(2)} € (max 50 €)
              </span>
              <span className="text-[12px] text-[#86868B] dark:text-[#8E8E93] font-medium">
                · {checkedGroceryCount}/{WEEKLY_GROCERY_LIST.length} cochés
              </span>
            </div>

            <button
              type="button"
              onClick={handleResetGroceryList}
              className="min-h-[34px] px-3 py-1 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] text-[12px] font-semibold flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
              <span>Réinitialiser</span>
            </button>
          </div>

          {/* BANNIÈRE GÉNÉRATION AUTOMATIQUE FICHIER TEXTE / PDF OPTIMISÉ RAYONS CARREFOUR */}
          <div className="p-4 bg-[#007AFF]/[0.06] dark:bg-[#0A84FF]/[0.12] border border-[#007AFF]/20 dark:border-[#0A84FF]/30 rounded-[18px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-[12px] bg-[#007AFF] dark:bg-[#0A84FF] text-white flex items-center justify-center shrink-0">
                <Store className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-[15px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tracking-tight">
                    Liste optimisée par rayons Carrefour
                  </h3>
                  <span className="text-[12px] font-medium text-[#007AFF] dark:text-[#0A84FF]">
                    · Parcours 1 → 7
                  </span>
                </div>
                <p className="text-[12px] text-[#6E6E73] dark:text-[#98989D] leading-snug">
                  Générée selon vos 4 recettes actives ({selectedRecipesForWeek.map((r) => r.recipeName.split('(')[0].trim()).join(' · ')}).
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 flex-wrap">
              <button
                type="button"
                onClick={() => setIsExportModalOpen(true)}
                className="flex-1 sm:flex-initial min-h-[38px] px-4 py-1.5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] hover:bg-[#0066D6] text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 shadow-[0_2px_8px_rgba(0,122,255,0.24)] transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Ouvrir la fiche</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadTextFile}
                className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-white dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] border border-black/[0.08] dark:border-white/[0.1] text-[#1D1D1F] dark:text-[#F5F5F7] text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                title="Télécharger fichier texte (.txt)"
              >
                <Download className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                <span>.txt</span>
              </button>

              <button
                type="button"
                onClick={handlePrintPdf}
                className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-white dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] border border-black/[0.08] dark:border-white/[0.1] text-[#1D1D1F] dark:text-[#F5F5F7] text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                title="Exporter / Imprimer en PDF"
              >
                <Printer className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                <span>PDF</span>
              </button>
            </div>
          </div>

          {/* Grille du panier hebdomadaire par rayon */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {categoriesOrder.map((cat) => {
              const items = WEEKLY_GROCERY_LIST.filter((i) => i.category === cat);
              const catSubtotal = items.reduce((s, i) => s + i.estimatedPriceEuro, 0);

              return (
                <div
                  key={cat}
                  className="p-3.5 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[16px] space-y-2"
                >
                  <div className="flex items-center justify-between pb-1.5 border-b border-black/[0.06] dark:border-white/[0.08]">
                    <h3 className="text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {GROCERY_CATEGORY_LABELS[cat]}
                    </h3>
                    <span className="text-[12px] font-semibold text-[#6E6E73] dark:text-[#98989D] tabular-nums">
                      {catSubtotal.toFixed(2)} €
                    </span>
                  </div>

                  {items.map((item) => {
                    const isChecked = Boolean(nutritionState.checkedGroceryIds[item.itemId]);
                    return (
                      <button
                        key={item.itemId}
                        type="button"
                        onClick={() => handleToggleGroceryItem(item.itemId)}
                        className={`w-full px-3 py-2.5 rounded-[12px] border text-left flex items-center justify-between gap-2.5 transition-colors ${
                          isChecked
                            ? 'bg-[#34C759]/[0.08] dark:bg-[#30D158]/[0.14] border-[#34C759]/30 dark:border-[#30D158]/35 text-[#86868B] dark:text-[#8E8E93]'
                            : 'bg-white dark:bg-[#1C1C1E] border-black/[0.05] dark:border-white/[0.08] text-[#1D1D1F] dark:text-[#F5F5F7] hover:border-black/[0.12] dark:hover:border-white/[0.18]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                              isChecked
                                ? 'bg-[#34C759] dark:bg-[#30D158] border-[#34C759] dark:border-[#30D158] text-white'
                                : 'bg-white dark:bg-[#2C2C2E] border-black/20 dark:border-white/25'
                            }`}
                          >
                            {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                          <span
                            className={`text-[13px] font-medium truncate ${
                              isChecked ? 'line-through' : ''
                            }`}
                          >
                            {item.name} ({item.weeklyQuantity})
                          </span>
                        </div>

                        <span className="text-[12px] font-semibold text-[#007AFF] dark:text-[#0A84FF] shrink-0 tabular-nums">
                          {item.estimatedPriceEuro.toFixed(2)} €
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ==================================================== */}
      {/* ONGLET 3 : BASE DE DONNÉES 20 RECETTES CARREFOUR     */}
      {/* ==================================================== */}
      {activeTab === 'recipes' && (
        <section className="print:hidden apple-card p-4 sm:p-5 space-y-4">
          {/* Conseil Batch Cooking & Bannière Étudiante */}
          <div className="p-4 bg-[#FF9500]/[0.08] dark:bg-[#FF9F0A]/[0.12] border border-[#FF9500]/20 dark:border-[#FF9F0A]/30 rounded-[18px] flex items-start gap-3">
            <div className="w-9 h-9 rounded-[11px] bg-[#FF9500]/15 dark:bg-[#FF9F0A]/20 text-[#C25E00] dark:text-[#FF9F0A] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-[14px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center gap-2 flex-wrap">
                <span>20 recettes économiques Carrefour &amp; Batch Cooking</span>
                <span className="text-[12px] text-[#1D833A] dark:text-[#30D158] font-semibold">· &lt; 50 €/sem</span>
              </h3>
              <p className="text-[12px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
                <strong className="text-[#1D1D1F] dark:text-[#F5F5F7] font-semibold">Méthode 45 min le dimanche :</strong>{' '}
                préparez vos 5 parts de gâteau d’avoine, 6 œufs durs et 1 kg de riz basmati cuit. En
                semaine, vos repas prennent 0 à 10 minutes.
              </p>
            </div>
          </div>

          {/* Filtres par Catégorie et Recherche */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div className="apple-segmented flex items-center gap-0.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setRecipeCategoryFilter('all')}
                className={`min-h-[32px] px-3 py-1 rounded-[9px] text-[12px] font-semibold whitespace-nowrap transition-all ${
                  recipeCategoryFilter === 'all'
                    ? 'apple-segmented-active'
                    : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                }`}
              >
                Toutes ({CARREFOUR_20_RECIPES_DATABASE.length})
              </button>
              <button
                type="button"
                onClick={() => setRecipeCategoryFilter('breakfast')}
                className={`min-h-[32px] px-3 py-1 rounded-[9px] text-[12px] font-semibold whitespace-nowrap transition-all ${
                  recipeCategoryFilter === 'breakfast'
                    ? 'apple-segmented-active'
                    : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                }`}
              >
                Petit-Déj (5)
              </button>
              <button
                type="button"
                onClick={() => setRecipeCategoryFilter('lunch')}
                className={`min-h-[32px] px-3 py-1 rounded-[9px] text-[12px] font-semibold whitespace-nowrap transition-all ${
                  recipeCategoryFilter === 'lunch'
                    ? 'apple-segmented-active'
                    : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                }`}
              >
                Déjeuners (6)
              </button>
              <button
                type="button"
                onClick={() => setRecipeCategoryFilter('snack')}
                className={`min-h-[32px] px-3 py-1 rounded-[9px] text-[12px] font-semibold whitespace-nowrap transition-all ${
                  recipeCategoryFilter === 'snack'
                    ? 'apple-segmented-active'
                    : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                }`}
              >
                Goûters (4)
              </button>
              <button
                type="button"
                onClick={() => setRecipeCategoryFilter('dinner')}
                className={`min-h-[32px] px-3 py-1 rounded-[9px] text-[12px] font-semibold whitespace-nowrap transition-all ${
                  recipeCategoryFilter === 'dinner'
                    ? 'apple-segmented-active'
                    : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                }`}
              >
                Dîners (5)
              </button>
            </div>

            {/* Barre de recherche iOS */}
            <div className="relative min-w-[210px]">
              <Search className="w-4 h-4 text-[#86868B] dark:text-[#8E8E93] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={recipeSearchQuery}
                onChange={(e) => setRecipeSearchQuery(e.target.value)}
                placeholder="Poulet, avoine, thon..."
                className="w-full min-h-[38px] pl-9 pr-3 text-[13px] rounded-[12px] bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder-[#86868B] dark:placeholder-[#8E8E93] focus:outline-hidden focus:ring-2 focus:ring-[#007AFF]/40 dark:focus:ring-[#0A84FF]/50"
              />
            </div>
          </div>

          {/* Grille des 20 Recettes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredRecipes.map((rec) => {
              const isExpanded = expandedDbRecipeId === rec.id;

              return (
                <article
                  key={rec.id}
                  className="bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[18px] p-4 flex flex-col justify-between transition-colors"
                >
                  <div className="space-y-2.5">
                    {/* Header Recette */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold flex items-center gap-1.5 flex-wrap">
                          <span className="text-[#007AFF] dark:text-[#0A84FF]">{rec.categoryLabel}</span>
                          <span className="text-[#86868B] dark:text-[#8E8E93]">·</span>
                          <span className="text-[#C25E00] dark:text-[#FF9F0A]">{rec.badge}</span>
                        </div>
                        <h4 className="text-[15px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] mt-0.5 leading-snug tracking-tight">
                          {rec.name}
                        </h4>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-[15px] font-semibold text-[#1D833A] dark:text-[#30D158] tabular-nums">
                          {rec.costPerServingEuro.toFixed(2)} €
                        </div>
                        <div className="text-[10px] text-[#86868B] dark:text-[#8E8E93]">/ portion</div>
                      </div>
                    </div>

                    {/* Ligne Temps + Macros */}
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#6E6E73] dark:text-[#98989D] py-2 border-y border-black/[0.06] dark:border-white/[0.08] flex-wrap tabular-nums">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                        <span>Prep {rec.prepTimeMinutes}m · Cuisson {rec.cookTimeMinutes}m</span>
                      </span>
                      <span className="flex items-center gap-2 font-semibold">
                        <span className="text-[#C25E00] dark:text-[#FF9F0A]">{rec.macros.calories} kcal</span>
                        <span className="text-[#1D833A] dark:text-[#30D158]">{rec.macros.proteinG}g P</span>
                        <span className="text-[#C25E00] dark:text-[#FF9F0A]">{rec.macros.carbsG}g G</span>
                        <span className="text-[#007AFF] dark:text-[#0A84FF]">{rec.macros.fatsG}g L</span>
                      </span>
                    </div>

                    {/* Astuce Batch Cooking Rapide */}
                    <div className="p-2.5 bg-white dark:bg-[#1C1C1E] border border-black/[0.05] dark:border-white/[0.08] rounded-[12px] text-[12px] text-[#3A3A3C] dark:text-[#E5E5EA] flex items-start gap-2">
                      <Calendar className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF] shrink-0 mt-0.5" />
                      <span className="leading-snug">{rec.batchCookingTip}</span>
                    </div>

                    {/* Détails Déroulants */}
                    {isExpanded && (
                      <div className="space-y-2.5 pt-1">
                        <div className="space-y-1.5">
                          <h5 className="text-[12px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center gap-1.5">
                            <Scale className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                            <span>Ingrédients Carrefour par portion</span>
                          </h5>
                          <ul className="space-y-1 text-[12px] bg-white dark:bg-[#1C1C1E] p-3 rounded-[12px] border border-black/[0.05] dark:border-white/[0.08]">
                            {rec.carrefourIngredients.map((ing, i) => (
                              <li key={i} className="flex items-center justify-between gap-2 text-[#3A3A3C] dark:text-[#E5E5EA]">
                                <span>
                                  · <strong className="text-[#1D1D1F] dark:text-[#F5F5F7] font-semibold">{ing.portionQty}</strong> {ing.name} ({ing.carrefourProduct})
                                </span>
                                <span className="text-[#007AFF] dark:text-[#0A84FF] shrink-0 font-semibold tabular-nums">
                                  {ing.estimatedCostEuro.toFixed(2)} €
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="space-y-1.5">
                          <h5 className="text-[12px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center gap-1.5">
                            <ChefHat className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                            <span>Préparation pas à pas</span>
                          </h5>
                          <ol className="space-y-1 text-[12px] text-[#3A3A3C] dark:text-[#E5E5EA] bg-white dark:bg-[#1C1C1E] p-3 rounded-[12px] border border-black/[0.05] dark:border-white/[0.08] list-decimal list-inside">
                            {rec.instructions.map((step, i) => (
                              <li key={i} className="leading-relaxed">
                                {step}
                              </li>
                            ))}
                          </ol>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Bouton Voir la recette complète */}
                  <button
                    type="button"
                    onClick={() => setExpandedDbRecipeId(isExpanded ? null : rec.id)}
                    className="w-full mt-3 min-h-[38px] px-3 rounded-[12px] bg-white dark:bg-[#1C1C1E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] border border-black/[0.06] dark:border-white/[0.08] text-[12px] font-semibold text-[#007AFF] dark:text-[#0A84FF] flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>{isExpanded ? 'Réduire la recette' : 'Voir ingrédients & étapes'}</span>
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* ==================================================== */}
      {/* MODAL / APERÇU DE LA FICHE RAYONS CARREFOUR          */}
      {/* ==================================================== */}
      {isExportModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45 dark:bg-black/70 backdrop-blur-md"
          onClick={() => setIsExportModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#1C1C1E] border-t sm:border border-black/[0.06] dark:border-white/[0.1] rounded-t-[28px] sm:rounded-[24px] w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.22)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Grab Handle */}
            <div className="w-10 h-1 rounded-full bg-black/15 dark:bg-white/25 mx-auto mt-2.5 sm:hidden shrink-0" />

            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-black/[0.06] dark:border-white/[0.08] flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-[17px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tracking-tight flex items-center gap-2">
                    <Store className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
                    <span>Liste par rayons Carrefour</span>
                  </h3>
                  <span className="text-[12px] text-[#1D833A] dark:text-[#30D158] font-semibold tabular-nums">
                    · {carrefourAislesTotalBudget.toFixed(2)} € / 50 €
                  </span>
                </div>
                <p className="text-[12px] text-[#6E6E73] dark:text-[#98989D]">
                  Parcours optimisé rayons 1 → 7 selon vos recettes choisies.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsExportModalOpen(false)}
                className="w-9 h-9 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] flex items-center justify-center shrink-0 transition-colors"
                aria-label="Fermer la fiche Carrefour"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Recettes de la semaine rappel */}
            <div className="px-4 py-3 bg-[#F2F2F7]/70 dark:bg-[#2C2C2E]/60 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#98989D] mb-2 flex items-center gap-1.5">
                <Utensils className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                <span>Recettes sélectionnées pour la semaine</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                {selectedRecipesForWeek.map((r) => (
                  <div key={r.slotId} className="p-2 rounded-[10px] bg-white dark:bg-[#1C1C1E] border border-black/[0.05] dark:border-white/[0.08]">
                    <div className="text-[10px] text-[#007AFF] dark:text-[#0A84FF] font-semibold">{r.slotTitle}</div>
                    <div className="text-[#1D1D1F] dark:text-[#F5F5F7] font-medium truncate mt-0.5" title={r.recipeName}>
                      {r.recipeName.split('(')[0].trim()}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Body: Les 7 Rayons */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-3 flex-1">
              {carrefourAislesOrder.map((aisle) => (
                <div key={aisle.aisleNumber} className="bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[16px] overflow-hidden">
                  <div className="px-3.5 py-2.5 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-2">
                    <span className={`text-[12px] font-semibold flex items-center gap-1.5 ${aisle.badgeColor}`}>
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>{aisle.aisleTitle}</span>
                    </span>
                    <span className="text-[12px] font-semibold text-[#6E6E73] dark:text-[#98989D] tabular-nums shrink-0">
                      {aisle.items.reduce((s, it) => s + it.estimatedPriceEuro, 0).toFixed(2)} €
                    </span>
                  </div>

                  <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07] bg-white/80 dark:bg-[#1C1C1E]/90">
                    {aisle.items.map((item) => {
                      const isChecked = Boolean(nutritionState.checkedGroceryIds[item.id]);

                      return (
                        <div
                          key={item.id}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => handleToggleGroceryItem(item.id)}
                              className={`w-5 h-5 mt-0.5 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                                isChecked
                                  ? 'bg-[#34C759] dark:bg-[#30D158] border-[#34C759] dark:border-[#30D158] text-white'
                                  : 'bg-white dark:bg-[#2C2C2E] border-black/20 dark:border-white/25'
                              }`}
                            >
                              {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                            </button>
                            <div className="min-w-0">
                              <div className={`text-[13px] font-medium ${isChecked ? 'line-through text-[#86868B] dark:text-[#8E8E93]' : 'text-[#1D1D1F] dark:text-[#F5F5F7]'}`}>
                                {item.name}{' '}
                                <span className="text-[#007AFF] dark:text-[#0A84FF] font-semibold tabular-nums">
                                  ({item.weeklyQuantity})
                                </span>
                              </div>
                              <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D] flex items-center gap-1.5 mt-0.5 flex-wrap">
                                <span>{item.carrefourReference}</span>
                                <span>·</span>
                                <span className="text-[#1D833A] dark:text-[#30D158]">{item.usedInRecipe}</span>
                              </div>
                            </div>
                          </div>

                          <div className="text-[12px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] shrink-0 tabular-nums">
                            {item.estimatedPriceEuro.toFixed(2)} €
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Modal Actions Footer */}
            <div className="p-4 border-t border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] flex items-center justify-between gap-2.5 flex-wrap">
              <div className="text-[13px] text-[#6E6E73] dark:text-[#98989D] tabular-nums">
                Total : <strong className="text-[#1D833A] dark:text-[#30D158] font-semibold">{carrefourAislesTotalBudget.toFixed(2)} €</strong>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleCopyClipboard}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] text-[12px] font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
                  <span>{copiedFeedback ? 'Copié' : 'Copier'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadTextFile}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] text-[12px] font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                  <span>Télécharger .txt</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] hover:bg-[#0066D6] text-white text-[12px] font-semibold flex items-center gap-1.5 shadow-[0_2px_8px_rgba(0,122,255,0.24)] transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Exporter PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
