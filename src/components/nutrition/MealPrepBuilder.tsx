import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Download, Plus, Scale, Search, Trash2 } from 'lucide-react';
import { FOODS, FOOD_MAP } from '../../data/foods';
import { downloadJsonFile } from '../../services/storage';
import type { FoodCategory, FoodState, MealPlan } from '../../types';
import {
  buildStandardRecipeExport,
  computeIngredientNutrition,
  computeMealTotals,
  convertWeight,
  scaleMealByServings,
  scaleMealByTargetProtein,
} from '../../utils/nutrition';

interface MealPrepBuilderProps {
  mealPlans: MealPlan[];
  dailyProteinTarget: number;
  onChangeMealPlans: (next: MealPlan[]) => void;
}

const CATEGORY_ZH: Record<'ALL' | FoodCategory, string> = {
  ALL: '全部食材',
  protein: '蛋白质',
  carb: '碳水主食',
  fat: '优质脂肪',
  dairy: '乳制品',
  veggie: '蔬菜纤维',
};

export const MealPrepBuilder: React.FC<MealPrepBuilderProps> = ({
  mealPlans,
  dailyProteinTarget,
  onChangeMealPlans,
}) => {
  const [activeId, setActiveId] = useState<string>(mealPlans[0]?.id ?? '');
  const [showFoodPicker, setShowFoodPicker] = useState(false);
  const [foodSearch, setFoodSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'ALL' | FoodCategory>('ALL');
  const [targetProteinInput, setTargetProteinInput] = useState<string>(
    String(Math.round(dailyProteinTarget))
  );
  const [targetServingsInput, setTargetServingsInput] = useState<string>('4');

  const activePlan = mealPlans.find((m) => m.id === activeId) ?? mealPlans[0] ?? null;

  const totals = useMemo(
    () => (activePlan ? computeMealTotals(activePlan) : null),
    [activePlan]
  );

  const filteredFoods = useMemo(() => {
    const q = foodSearch.trim().toLowerCase();
    return FOODS.filter((f) => {
      if (catFilter !== 'ALL' && f.category !== catFilter) return false;
      if (!q) return true;
      return f.nameZh.toLowerCase().includes(q) || f.nameEn.toLowerCase().includes(q);
    });
  }, [foodSearch, catFilter]);

  const updateActivePlan = (updater: (p: MealPlan) => MealPlan) => {
    if (!activePlan) return;
    onChangeMealPlans(mealPlans.map((p) => (p.id === activePlan.id ? updater(p) : p)));
  };

  const createPlan = () => {
    const next: MealPlan = {
      id: `meal_${Date.now()}`,
      name: `自定义备餐方案 #${mealPlans.length + 1}`,
      goalTag: 'maintain',
      servings: 2,
      items: [
        { id: `i_${Date.now()}_1`, foodId: 'chicken_breast', grams: 300, state: 'raw' },
        { id: `i_${Date.now()}_2`, foodId: 'white_rice', grams: 160, state: 'raw' },
      ],
    };
    onChangeMealPlans([next, ...mealPlans]);
    setActiveId(next.id);
  };

  const deleteActivePlan = () => {
    if (!activePlan) return;
    const remaining = mealPlans.filter((p) => p.id !== activePlan.id);
    onChangeMealPlans(remaining);
    setActiveId(remaining[0]?.id ?? '');
  };

  const addIngredient = (foodId: string) => {
    const food = FOOD_MAP[foodId];
    if (!food || !activePlan) return;
    updateActivePlan((p) => ({
      ...p,
      items: [
        ...p.items,
        {
          id: `ing_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          foodId,
          grams: food.category === 'fat' ? 15 : 150,
          state: food.defaultState,
        },
      ],
    }));
    setShowFoodPicker(false);
  };

  const toggleIngredientState = (itemId: string) => {
    updateActivePlan((p) => ({
      ...p,
      items: p.items.map((item) => {
        if (item.id !== itemId) return item;
        const food = FOOD_MAP[item.foodId];
        if (!food) return item;
        const nextState: FoodState = item.state === 'raw' ? 'cooked' : 'raw';
        const converted = Math.max(
          1,
          Math.round(convertWeight(item.grams, item.state, nextState, food.rawToCookedRatio))
        );
        return { ...item, state: nextState, grams: converted };
      }),
    }));
  };

  const handleScaleByServings = () => {
    if (!activePlan) return;
    const n = Number(targetServingsInput);
    if (!Number.isFinite(n) || n < 1) return;
    updateActivePlan((p) => scaleMealByServings(p, n));
  };

  const handleScaleByProtein = () => {
    if (!activePlan) return;
    const g = Number(targetProteinInput);
    if (!Number.isFinite(g) || g <= 0) return;
    updateActivePlan((p) => scaleMealByTargetProtein(p, g));
  };

  const handleExportRecipe = () => {
    if (!activePlan) return;
    const payload = buildStandardRecipeExport(activePlan);
    const safeName = activePlan.name.replace(/[^\w\u4e00-\u9fa5-]+/g, '_');
    downloadJsonFile(`musclelab_recipe_${safeName}.json`, payload);
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left: Meal Plan List */}
      <div className="space-y-3 lg:col-span-4">
        <div className="rounded-xl border border-[#232A35] bg-[#11151B] p-4">
          <button
            type="button"
            onClick={createPlan}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#C8F542] px-4 py-2.5 text-sm font-semibold text-[#090B0E] hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            新建备餐方案
          </button>

          <div className="mt-3 space-y-2">
            {mealPlans.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#647084]">
                暂无备餐方案，点击上方新建
              </div>
            ) : (
              mealPlans.map((plan) => {
                const active = activePlan?.id === plan.id;
                const t = computeMealTotals(plan);
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => {
                      setActiveId(plan.id);
                      setTargetServingsInput(String(plan.servings));
                    }}
                    className={`w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#C8F542] bg-[#192014]'
                        : 'border-[#1E2530] bg-[#0D1016] hover:border-[#333D4D]'
                    }`}
                  >
                    <div className="truncate text-sm font-semibold text-[#F3F5F8]">{plan.name}</div>
                    <div className="tabular-nums mt-1 flex items-center justify-between text-xs text-[#939EAE]">
                      <span>{plan.servings} 份 · 单份 {t.perServing.kcal} kcal</span>
                      <span className="text-[#4ADE80]">P {t.perServing.protein}g</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Right: Active Meal Prep Editor */}
      <div className="space-y-4 lg:col-span-8">
        {!activePlan || !totals ? (
          <div className="rounded-xl border border-[#232A35] bg-[#11151B] p-8 text-center text-sm text-[#939EAE]">
            请选择或新建一个备餐方案。
          </div>
        ) : (
          <>
            {/* Plan Header + Export */}
            <div className="rounded-xl border border-[#232A35] bg-[#11151B] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  value={activePlan.name}
                  onChange={(e) => updateActivePlan((p) => ({ ...p, name: e.target.value }))}
                  aria-label="备餐方案名称"
                  className="min-w-[200px] flex-1 rounded-lg border border-[#232A35] bg-[#090B0E] px-3 py-1.5 text-base font-bold text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportRecipe}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#333D4D] bg-[#171C24] px-3 py-1.5 text-xs font-semibold text-[#F3F5F8] hover:border-[#C8F542] hover:text-[#C8F542]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    导出 JSON 配方
                  </button>
                  <button
                    type="button"
                    onClick={deleteActivePlan}
                    aria-label="删除方案"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#232A35] bg-[#090B0E] text-[#939EAE] hover:border-[#EF4444] hover:text-[#F87171]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Totals Summary */}
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 tabular-nums">
                <div className="rounded-lg bg-[#090B0E] p-3">
                  <div className="text-[11px] text-[#939EAE]">
                    总热量 ({activePlan.servings} 份)
                  </div>
                  <div className="mt-0.5 text-lg font-bold text-[#F3F5F8]">
                    {totals.total.kcal} kcal
                  </div>
                  <div className="text-[11px] text-[#647084]">
                    单份 {totals.perServing.kcal} kcal
                  </div>
                </div>
                <div className="rounded-lg bg-[#090B0E] p-3">
                  <div className="text-[11px] text-[#939EAE]">蛋白质 (P)</div>
                  <div className="mt-0.5 text-lg font-bold text-[#4ADE80]">
                    {totals.total.protein}g
                  </div>
                  <div className="text-[11px] text-[#647084]">
                    单份 {totals.perServing.protein}g
                  </div>
                </div>
                <div className="rounded-lg bg-[#090B0E] p-3">
                  <div className="text-[11px] text-[#939EAE]">碳水 (C)</div>
                  <div className="mt-0.5 text-lg font-bold text-[#60A5FA]">
                    {totals.total.carbs}g
                  </div>
                  <div className="text-[11px] text-[#647084]">
                    单份 {totals.perServing.carbs}g
                  </div>
                </div>
                <div className="rounded-lg bg-[#090B0E] p-3">
                  <div className="text-[11px] text-[#939EAE]">脂肪 (F)</div>
                  <div className="mt-0.5 text-lg font-bold text-[#FBBF24]">
                    {totals.total.fat}g
                  </div>
                  <div className="text-[11px] text-[#647084]">
                    单份 {totals.perServing.fat}g
                  </div>
                </div>
              </div>

              {/* Proportional Scaling Controls */}
              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#232A35] pt-4 sm:grid-cols-2">
                <div className="flex items-center gap-2 rounded-lg border border-[#1E2530] bg-[#090B0E] p-2.5">
                  <Scale className="h-4 w-4 shrink-0 text-[#C8F542]" />
                  <div className="flex flex-1 items-center gap-2">
                    <span className="shrink-0 text-xs text-[#939EAE]">按份数缩放</span>
                    <input
                      type="number"
                      min={1}
                      max={14}
                      value={targetServingsInput}
                      onChange={(e) => setTargetServingsInput(e.target.value)}
                      aria-label="目标份数"
                      className="tabular-nums w-16 rounded border border-[#232A35] bg-[#11151B] px-2 py-1 text-xs text-[#F3F5F8]"
                    />
                    <button
                      type="button"
                      onClick={handleScaleByServings}
                      className="ml-auto rounded bg-[#1E2530] px-2.5 py-1 text-xs font-semibold text-[#C8F542] hover:bg-[#2A3342]"
                    >
                      重算克重
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-lg border border-[#1E2530] bg-[#090B0E] p-2.5">
                  <Scale className="h-4 w-4 shrink-0 text-[#4ADE80]" />
                  <div className="flex flex-1 items-center gap-2">
                    <span className="shrink-0 text-xs text-[#939EAE]">目标总蛋白(g)</span>
                    <input
                      type="number"
                      min={10}
                      max={1000}
                      value={targetProteinInput}
                      onChange={(e) => setTargetProteinInput(e.target.value)}
                      aria-label="目标总蛋白质克数"
                      className="tabular-nums w-16 rounded border border-[#232A35] bg-[#11151B] px-2 py-1 text-xs text-[#F3F5F8]"
                    />
                    <button
                      type="button"
                      onClick={handleScaleByProtein}
                      className="ml-auto rounded bg-[#1E2530] px-2.5 py-1 text-xs font-semibold text-[#4ADE80] hover:bg-[#2A3342]"
                    >
                      等比缩放
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Ingredients List */}
            <div className="rounded-xl border border-[#232A35] bg-[#11151B] p-4">
              <div className="flex items-center justify-between pb-3">
                <h3 className="text-sm font-bold text-[#F3F5F8]">
                  食材清单（点击「生/熟」自动换算克重）
                </h3>
                <button
                  type="button"
                  onClick={() => setShowFoodPicker((s) => !s)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#C8F542] px-3 py-1.5 text-xs font-semibold text-[#090B0E] hover:opacity-90"
                >
                  <Plus className="h-3.5 w-3.5" />
                  添加食材
                </button>
              </div>

              {showFoodPicker && (
                <div className="mb-4 rounded-lg border border-[#333D4D] bg-[#090B0E] p-3">
                  <div className="flex flex-wrap gap-2">
                    <div className="relative flex-1 min-w-[160px]">
                      <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-[#647084]" />
                      <input
                        type="text"
                        value={foodSearch}
                        onChange={(e) => setFoodSearch(e.target.value)}
                        placeholder="搜索 44 种食材..."
                        className="w-full rounded-md border border-[#232A35] bg-[#11151B] py-1.5 pr-3 pl-8 text-xs text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
                      />
                    </div>
                    <select
                      value={catFilter}
                      onChange={(e) => setCatFilter(e.target.value as 'ALL' | FoodCategory)}
                      aria-label="按分类筛选食材"
                      className="rounded-md border border-[#232A35] bg-[#11151B] px-2.5 py-1.5 text-xs text-[#F3F5F8]"
                    >
                      {(Object.keys(CATEGORY_ZH) as Array<'ALL' | FoodCategory>).map((c) => (
                        <option key={c} value={c}>
                          {CATEGORY_ZH[c]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mt-2.5 grid max-h-[190px] grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                    {filteredFoods.map((food) => (
                      <button
                        key={food.id}
                        type="button"
                        onClick={() => addIngredient(food.id)}
                        className="flex items-center justify-between rounded-md border border-[#1E2530] bg-[#11151B] px-2.5 py-2 text-left text-xs hover:border-[#C8F542]"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium text-[#F3F5F8]">{food.nameZh}</div>
                          <div className="tabular-nums text-[11px] text-[#647084]">
                            {food.kcal} kcal · P{food.protein} C{food.carbs} F{food.fat}
                          </div>
                        </div>
                        <Plus className="ml-2 h-3.5 w-3.5 shrink-0 text-[#C8F542]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {activePlan.items.map((item) => {
                  const food = FOOD_MAP[item.foodId];
                  if (!food) return null;
                  const n = computeIngredientNutrition(item, food);
                  const otherState: FoodState = item.state === 'raw' ? 'cooked' : 'raw';
                  const otherGrams = Math.round(
                    convertWeight(item.grams, item.state, otherState, food.rawToCookedRatio)
                  );

                  return (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1E2530] bg-[#090B0E] px-3 py-2.5"
                    >
                      <div className="min-w-[150px] flex-1">
                        <div className="text-sm font-medium text-[#F3F5F8]">{food.nameZh}</div>
                        <div className="tabular-nums text-[11px] text-[#939EAE]">
                          {n.kcal} kcal · P {n.protein}g / C {n.carbs}g / F {n.fat}g
                          {food.rawToCookedRatio !== 1 && (
                            <span className="ml-2 text-[#647084]">
                              (≈{otherState === 'cooked' ? '熟重' : '生重'} {otherGrams}g)
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 tabular-nums">
                        <input
                          type="number"
                          min={1}
                          value={item.grams}
                          onChange={(e) =>
                            updateActivePlan((p) => ({
                              ...p,
                              items: p.items.map((it) =>
                                it.id === item.id
                                  ? { ...it, grams: Math.max(1, Number(e.target.value)) }
                                  : it
                              ),
                            }))
                          }
                          aria-label="克重"
                          className="w-20 rounded border border-[#232A35] bg-[#11151B] px-2 py-1 text-right text-sm text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
                        />
                        <span className="text-xs text-[#647084]">g</span>

                        <button
                          type="button"
                          onClick={() => toggleIngredientState(item.id)}
                          disabled={food.rawToCookedRatio === 1}
                          title="切换生/熟重并自动按系数换算"
                          className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-xs font-medium transition-colors ${
                            food.rawToCookedRatio === 1
                              ? 'border-[#1E2530] text-[#647084]'
                              : 'border-[#333D4D] bg-[#171C24] text-[#F3F5F8] hover:border-[#C8F542]'
                          }`}
                        >
                          <ArrowLeftRight className="h-3 w-3" />
                          {item.state === 'raw' ? '生重' : '熟重'}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            updateActivePlan((p) => ({
                              ...p,
                              items: p.items.filter((it) => it.id !== item.id),
                            }))
                          }
                          aria-label="删除食材"
                          className="text-[#647084] hover:text-[#F87171]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
