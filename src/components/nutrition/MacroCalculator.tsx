import React from 'react';
import type { MacroProfile } from '../../types';
import { calculateTdeeAndMacros } from '../../utils/nutrition';

interface MacroCalculatorProps {
  profile: MacroProfile;
  onChangeProfile: (next: MacroProfile) => void;
}

const ACTIVITY_OPTIONS = [
  { value: 1.2, label: '久坐办公 · 几乎不运动 (1.2)' },
  { value: 1.375, label: '轻度活跃 · 每周 1–3 次训练 (1.375)' },
  { value: 1.55, label: '中度活跃 · 每周 3–5 次力量训练 (1.55)' },
  { value: 1.725, label: '高度活跃 · 每周 6–7 次高强度训练 (1.725)' },
  { value: 1.9, label: '极高强度 · 每日双练 / 体力劳动 (1.9)' },
];

export const MacroCalculator: React.FC<MacroCalculatorProps> = ({
  profile,
  onChangeProfile,
}) => {
  const result = calculateTdeeAndMacros(profile);
  const pKcal = result.proteinGrams * 4;
  const cKcal = result.carbsGrams * 4;
  const fKcal = result.fatGrams * 9;
  const totalMacroKcal = Math.max(1, pKcal + cKcal + fKcal);

  const pPct = Math.round((pKcal / totalMacroKcal) * 100);
  const cPct = Math.round((cKcal / totalMacroKcal) * 100);
  const fPct = Math.max(0, 100 - pPct - cPct);

  const patch = (partial: Partial<MacroProfile>) =>
    onChangeProfile({ ...profile, ...partial });

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left: Inputs */}
      <div className="space-y-4 rounded-xl border border-[#232A35] bg-[#11151B] p-5 lg:col-span-7">
        <h2 className="text-base font-bold text-[#F3F5F8]">基础代谢与训练目标参数</h2>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="block text-xs text-[#939EAE]">性别</label>
            <div className="mt-1 grid grid-cols-2 gap-1 rounded-lg border border-[#232A35] bg-[#090B0E] p-1">
              <button
                type="button"
                onClick={() => patch({ gender: 'male' })}
                className={`rounded py-1 text-xs font-semibold ${
                  profile.gender === 'male'
                    ? 'bg-[#C8F542] text-[#090B0E]'
                    : 'text-[#939EAE]'
                }`}
              >
                男
              </button>
              <button
                type="button"
                onClick={() => patch({ gender: 'female' })}
                className={`rounded py-1 text-xs font-semibold ${
                  profile.gender === 'female'
                    ? 'bg-[#C8F542] text-[#090B0E]'
                    : 'text-[#939EAE]'
                }`}
              >
                女
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#939EAE]">年龄</label>
            <input
              type="number"
              min={14}
              max={85}
              value={profile.age}
              onChange={(e) => patch({ age: Math.max(14, Number(e.target.value)) })}
              className="tabular-nums mt-1 w-full rounded-lg border border-[#232A35] bg-[#090B0E] px-3 py-1.5 text-sm text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs text-[#939EAE]">身高 (cm)</label>
            <input
              type="number"
              min={130}
              max={220}
              value={profile.heightCm}
              onChange={(e) => patch({ heightCm: Math.max(130, Number(e.target.value)) })}
              className="tabular-nums mt-1 w-full rounded-lg border border-[#232A35] bg-[#090B0E] px-3 py-1.5 text-sm text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs text-[#939EAE]">体重 (kg)</label>
            <input
              type="number"
              step="0.5"
              min={35}
              max={180}
              value={profile.weightKg}
              onChange={(e) => patch({ weightKg: Math.max(35, Number(e.target.value)) })}
              className="tabular-nums mt-1 w-full rounded-lg border border-[#232A35] bg-[#090B0E] px-3 py-1.5 text-sm text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#939EAE]">日常活动系数 (Activity Factor)</label>
          <select
            value={profile.activityFactor}
            onChange={(e) => patch({ activityFactor: Number(e.target.value) })}
            className="mt-1 w-full rounded-lg border border-[#232A35] bg-[#090B0E] px-3 py-2 text-sm text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
          >
            {ACTIVITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-[#939EAE]">阶段目标（增肌 / 维持 / 减脂）</label>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {(
              [
                ['bulk', '增肌 Bulk', '+12% 盈余'],
                ['maintain', '维持 Maintain', '0% 平衡'],
                ['cut', '减脂 Cut', '-18% 缺口'],
              ] as const
            ).map(([goalId, title, desc]) => (
              <button
                key={goalId}
                type="button"
                onClick={() => patch({ goal: goalId })}
                className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  profile.goal === goalId
                    ? 'border-[#C8F542] bg-[#192014]'
                    : 'border-[#232A35] bg-[#090B0E] hover:border-[#3D4B61]'
                }`}
              >
                <div className="text-sm font-semibold text-[#F3F5F8]">{title}</div>
                <div className="tabular-nums text-xs text-[#939EAE]">{desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="flex justify-between text-xs">
              <span className="text-[#939EAE]">蛋白质系数</span>
              <span className="tabular-nums font-semibold text-[#C8F542]">
                {profile.proteinPerKg.toFixed(1)} g/kg 体重
              </span>
            </div>
            <input
              type="range"
              min={1.4}
              max={2.6}
              step={0.1}
              value={profile.proteinPerKg}
              onChange={(e) => patch({ proteinPerKg: Number(e.target.value) })}
              className="mt-2 w-full accent-[#C8F542]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <span className="text-[#939EAE]">脂肪供能占比</span>
              <span className="tabular-nums font-semibold text-[#F59E0B]">
                {Math.round(profile.fatRatio * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.18}
              max={0.35}
              step={0.01}
              value={profile.fatRatio}
              onChange={(e) => patch({ fatRatio: Number(e.target.value) })}
              className="mt-2 w-full accent-[#F59E0B]"
            />
          </div>
        </div>
      </div>

      {/* Right: Calculated Daily Targets */}
      <div className="flex flex-col justify-between rounded-xl border border-[#232A35] bg-[#11151B] p-5 lg:col-span-5">
        <div>
          <div className="flex items-baseline justify-between border-b border-[#232A35] pb-4">
            <div>
              <div className="text-xs text-[#939EAE]">每日目标热量</div>
              <div className="tabular-nums mt-1 text-3xl font-bold text-[#C8F542]">
                {result.targetKcal}{' '}
                <span className="text-sm font-medium text-[#939EAE]">kcal</span>
              </div>
            </div>
            <div className="text-right tabular-nums text-xs text-[#939EAE]">
              <div>BMR {result.bmr} kcal</div>
              <div>TDEE {result.tdee} kcal</div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2.5 tabular-nums">
            <div className="rounded-lg border border-[#1E2530] bg-[#090B0E] p-3">
              <div className="text-xs text-[#939EAE]">蛋白质 (P)</div>
              <div className="mt-1 text-xl font-bold text-[#4ADE80]">{result.proteinGrams}g</div>
              <div className="text-[11px] text-[#647084]">{pPct}% · {pKcal} kcal</div>
            </div>
            <div className="rounded-lg border border-[#1E2530] bg-[#090B0E] p-3">
              <div className="text-xs text-[#939EAE]">碳水 (C)</div>
              <div className="mt-1 text-xl font-bold text-[#60A5FA]">{result.carbsGrams}g</div>
              <div className="text-[11px] text-[#647084]">{cPct}% · {cKcal} kcal</div>
            </div>
            <div className="rounded-lg border border-[#1E2530] bg-[#090B0E] p-3">
              <div className="text-xs text-[#939EAE]">脂肪 (F)</div>
              <div className="mt-1 text-xl font-bold text-[#FBBF24]">{result.fatGrams}g</div>
              <div className="text-[11px] text-[#647084]">{fPct}% · {fKcal} kcal</div>
            </div>
          </div>

          {/* Macro bar */}
          <div className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-[#1C222C]">
            <div style={{ width: `${pPct}%` }} className="bg-[#4ADE80]" />
            <div style={{ width: `${cPct}%` }} className="bg-[#60A5FA]" />
            <div style={{ width: `${fPct}%` }} className="bg-[#FBBF24]" />
          </div>
        </div>

        <p className="mt-4 border-t border-[#232A35] pt-3 text-xs text-[#939EAE]">
          基于 Mifflin-St Jeor 方程计算；建议连续记录 2 周晨起空腹体重，按每周增重 0.25%（增肌）或减重 0.5%–0.7%（减脂）微调碳水摄入。
        </p>
      </div>
    </div>
  );
};
