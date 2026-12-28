import React, { useMemo, useState } from 'react';
import { Calculator, Database, Search, Utensils } from 'lucide-react';
import { FOODS } from '../../data/foods';
import type { FoodCategory, MacroProfile, MealPlan } from '../../types';
import { calculateTdeeAndMacros } from '../../utils/nutrition';
import { MacroCalculator } from './MacroCalculator';
import { MealPrepBuilder } from './MealPrepBuilder';

interface NutritionLabProps {
  macroProfile: MacroProfile;
  mealPlans: MealPlan[];
  onChangeMacroProfile: (next: MacroProfile) => void;
  onChangeMealPlans: (next: MealPlan[]) => void;
}

const CAT_ZH: Record<'ALL' | FoodCategory, string> = {
  ALL: '全部',
  protein: '蛋白',
  carb: '碳水',
  fat: '脂肪',
  dairy: '乳制品',
  veggie: '蔬菜',
};

export const NutritionLab: React.FC<NutritionLabProps> = ({
  macroProfile,
  mealPlans,
  onChangeMacroProfile,
  onChangeMealPlans,
}) => {
  const [subTab, setSubTab] = useState<'prep' | 'tdee' | 'foods'>('prep');
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState<'ALL' | FoodCategory>('ALL');

  const macroTargets = useMemo(() => calculateTdeeAndMacros(macroProfile), [macroProfile]);

  const filteredFoods = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FOODS.filter((f) => {
      if (cat !== 'ALL' && f.category !== cat) return false;
      if (!q) return true;
      return f.nameZh.toLowerCase().includes(q) || f.nameEn.toLowerCase().includes(q);
    });
  }, [search, cat]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#F3F5F8]">
            饮食宏量与备餐缩放
          </h1>
          <p className="text-sm text-[#939EAE]">
            TDEE 目标配比 · 44 种食材生熟转换系数 · 一键按份数或目标蛋白质等比例重算
          </p>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto rounded-lg border border-[#232A35] bg-[#11151B] p-1">
          <button
            type="button"
            onClick={() => setSubTab('prep')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
              subTab === 'prep'
                ? 'bg-[#C8F542] text-[#090B0E]'
                : 'text-[#939EAE] hover:text-[#F3F5F8]'
            }`}
          >
            <Utensils className="h-4 w-4" />
            备餐缩放
          </button>
          <button
            type="button"
            onClick={() => setSubTab('tdee')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
              subTab === 'tdee'
                ? 'bg-[#C8F542] text-[#090B0E]'
                : 'text-[#939EAE] hover:text-[#F3F5F8]'
            }`}
          >
            <Calculator className="h-4 w-4" />
            TDEE 计算器
          </button>
          <button
            type="button"
            onClick={() => setSubTab('foods')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
              subTab === 'foods'
                ? 'bg-[#C8F542] text-[#090B0E]'
                : 'text-[#939EAE] hover:text-[#F3F5F8]'
            }`}
          >
            <Database className="h-4 w-4" />
            食材库 ({FOODS.length})
          </button>
        </div>
      </div>

      {subTab === 'tdee' && (
        <MacroCalculator profile={macroProfile} onChangeProfile={onChangeMacroProfile} />
      )}

      {subTab === 'prep' && (
        <MealPrepBuilder
          mealPlans={mealPlans}
          dailyProteinTarget={macroTargets.proteinGrams}
          onChangeMealPlans={onChangeMealPlans}
        />
      )}

      {subTab === 'foods' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#232A35] bg-[#11151B] p-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#647084]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜索食材中/英文名..."
                className="w-full rounded-lg border border-[#232A35] bg-[#090B0E] py-2 pr-3 pl-9 text-sm text-[#F3F5F8] placeholder-[#647084] focus:border-[#C8F542] focus:outline-none"
              />
            </div>
            <select
              value={cat}
              onChange={(e) => setCat(e.target.value as 'ALL' | FoodCategory)}
              aria-label="按食材分类筛选"
              className="rounded-lg border border-[#232A35] bg-[#090B0E] px-3 py-2 text-sm text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
            >
              {(Object.keys(CAT_ZH) as Array<'ALL' | FoodCategory>).map((c) => (
                <option key={c} value={c}>
                  分类：{CAT_ZH[c]}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#232A35] bg-[#11151B]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#232A35] text-[#939EAE]">
                <tr>
                  <th className="px-4 py-3 font-medium">食材（每 100g 基准）</th>
                  <th className="px-3 py-3 font-medium">基准状态</th>
                  <th className="px-3 py-3 font-medium">热量 (kcal)</th>
                  <th className="px-3 py-3 font-medium">蛋白 (g)</th>
                  <th className="px-3 py-3 font-medium">碳水 (g)</th>
                  <th className="px-3 py-3 font-medium">脂肪 (g)</th>
                  <th className="px-4 py-3 font-medium">生→熟系数</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A202A] tabular-nums">
                {filteredFoods.map((f) => (
                  <tr key={f.id} className="hover:bg-[#171C24]">
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-[#F3F5F8]">{f.nameZh}</div>
                      <div className="text-[11px] text-[#647084]">{f.nameEn}</div>
                    </td>
                    <td className="px-3 py-2.5 text-[#939EAE]">
                      {f.defaultState === 'raw' ? '生重' : '即食/熟重'}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-[#F3F5F8]">{f.kcal}</td>
                    <td className="px-3 py-2.5 text-[#4ADE80]">{f.protein}</td>
                    <td className="px-3 py-2.5 text-[#60A5FA]">{f.carbs}</td>
                    <td className="px-3 py-2.5 text-[#FBBF24]">{f.fat}</td>
                    <td className="px-4 py-2.5 text-[#939EAE]">
                      {f.rawToCookedRatio === 1 ? '1.0x' : `${f.rawToCookedRatio}x`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
