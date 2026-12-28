import { FOOD_MAP } from '../data/foods';
import type { FoodItem, FoodState, MacroProfile, MealIngredient, MealPlan } from '../types';

export interface MacroTargets {
  bmr: number;
  tdee: number;
  targetKcal: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  deltaPercent: number;
}

export function calculateTdeeAndMacros(profile: MacroProfile): MacroTargets {
  const base = 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age;
  const bmr = Math.round(profile.gender === 'male' ? base + 5 : base - 161);
  const tdee = Math.round(bmr * profile.activityFactor);

  const deltaPercent = profile.goal === 'bulk' ? 12 : profile.goal === 'cut' ? -18 : 0;
  const targetKcal = Math.max(1200, Math.round(tdee * (1 + deltaPercent / 100)));

  const proteinGrams = Math.round(profile.weightKg * profile.proteinPerKg);
  const fatGrams = Math.round((targetKcal * profile.fatRatio) / 9);
  const remainingKcal = Math.max(0, targetKcal - proteinGrams * 4 - fatGrams * 9);
  const carbsGrams = Math.round(remainingKcal / 4);

  return {
    bmr,
    tdee,
    targetKcal,
    proteinGrams,
    carbsGrams,
    fatGrams,
    deltaPercent,
  };
}

export function convertWeight(
  grams: number,
  fromState: FoodState,
  toState: FoodState,
  rawToCookedRatio: number
): number {
  if (fromState === toState || rawToCookedRatio <= 0) return grams;
  if (fromState === 'raw' && toState === 'cooked') {
    return grams * rawToCookedRatio;
  }
  return grams / rawToCookedRatio;
}

export interface NutritionSummary {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export function computeIngredientNutrition(
  ingredient: MealIngredient,
  food: FoodItem
): NutritionSummary {
  const normalizedGrams = convertWeight(
    ingredient.grams,
    ingredient.state,
    food.defaultState,
    food.rawToCookedRatio
  );
  const factor = normalizedGrams / 100;
  return {
    kcal: Math.round(food.kcal * factor * 10) / 10,
    protein: Math.round(food.protein * factor * 10) / 10,
    carbs: Math.round(food.carbs * factor * 10) / 10,
    fat: Math.round(food.fat * factor * 10) / 10,
  };
}

export function computeMealTotals(plan: MealPlan): {
  total: NutritionSummary;
  perServing: NutritionSummary;
} {
  let kcal = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;

  for (const item of plan.items) {
    const food = FOOD_MAP[item.foodId];
    if (!food) continue;
    const n = computeIngredientNutrition(item, food);
    kcal += n.kcal;
    protein += n.protein;
    carbs += n.carbs;
    fat += n.fat;
  }

  const servings = Math.max(1, plan.servings);
  return {
    total: {
      kcal: Math.round(kcal),
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
    },
    perServing: {
      kcal: Math.round(kcal / servings),
      protein: Math.round((protein / servings) * 10) / 10,
      carbs: Math.round((carbs / servings) * 10) / 10,
      fat: Math.round((fat / servings) * 10) / 10,
    },
  };
}

export function scaleMealByServings(plan: MealPlan, targetServings: number): MealPlan {
  const safeTarget = Math.max(1, Math.round(targetServings));
  const ratio = safeTarget / Math.max(1, plan.servings);
  return {
    ...plan,
    servings: safeTarget,
    items: plan.items.map((item) => ({
      ...item,
      grams: Math.max(1, Math.round(item.grams * ratio)),
    })),
  };
}

export function scaleMealByTargetProtein(plan: MealPlan, targetTotalProteinGrams: number): MealPlan {
  const { total } = computeMealTotals(plan);
  if (total.protein <= 0 || targetTotalProteinGrams <= 0) return plan;
  const ratio = targetTotalProteinGrams / total.protein;
  return {
    ...plan,
    items: plan.items.map((item) => ({
      ...item,
      grams: Math.max(1, Math.round(item.grams * ratio)),
    })),
  };
}

export function buildStandardRecipeExport(plan: MealPlan) {
  const { total, perServing } = computeMealTotals(plan);
  return {
    schema: 'musclelab.recipe.v1',
    exportedAt: new Date().toISOString(),
    id: plan.id,
    name: plan.name,
    goalTag: plan.goalTag,
    servings: plan.servings,
    notes: plan.notes ?? '',
    nutritionTotal: total,
    nutritionPerServing: perServing,
    ingredients: plan.items.map((item) => {
      const food = FOOD_MAP[item.foodId];
      if (!food) {
        return {
          foodId: item.foodId,
          nameZh: item.foodId,
          nameEn: item.foodId,
          grams: item.grams,
          state: item.state,
          equivalentRawGrams: item.grams,
          equivalentCookedGrams: item.grams,
          nutrition: { kcal: 0, protein: 0, carbs: 0, fat: 0 },
        };
      }
      const rawGrams = Math.round(
        convertWeight(item.grams, item.state, 'raw', food.rawToCookedRatio)
      );
      const cookedGrams = Math.round(
        convertWeight(item.grams, item.state, 'cooked', food.rawToCookedRatio)
      );
      return {
        foodId: food.id,
        nameZh: food.nameZh,
        nameEn: food.nameEn,
        category: food.category,
        grams: item.grams,
        state: item.state,
        rawToCookedRatio: food.rawToCookedRatio,
        equivalentRawGrams: rawGrams,
        equivalentCookedGrams: cookedGrams,
        nutrition: computeIngredientNutrition(item, food),
      };
    }),
  };
}
