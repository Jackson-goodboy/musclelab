import React, { useMemo, useState } from 'react';
import { AlertTriangle, Activity } from 'lucide-react';
import { MUSCLES, MUSCLE_MAP } from '../../data/muscles';
import type { VolumeStatus, WorkoutSession } from '../../types';
import {
  calculateWeeklyVolume,
  getNeglectedMuscles,
  getVolumeStatusMeta,
} from '../../utils/volume';
import { BodyMapSvg } from '../anatomy/BodyMapSvg';

interface VolumeDashboardProps {
  workouts: WorkoutSession[];
}

const LEGEND_STATUSES: VolumeStatus[] = [
  'untrained',
  'low',
  'optimal',
  'recovering',
  'overload',
];

export const VolumeDashboard: React.FC<VolumeDashboardProps> = ({ workouts }) => {
  const [selectedMuscleId, setSelectedMuscleId] = useState<string>('pectoralis_sternal');
  const [statusFilter, setStatusFilter] = useState<'ALL' | VolumeStatus>('ALL');

  const metrics = useMemo(() => calculateWeeklyVolume(workouts, 7), [workouts]);
  const neglected = useMemo(() => getNeglectedMuscles(metrics, 6), [metrics]);

  const summary = useMemo(() => {
    let totalEffective = 0;
    let optimalCount = 0;
    let recoveringCount = 0;
    let overloadCount = 0;
    let untrainedCount = 0;

    for (const m of MUSCLES) {
      const metric = metrics[m.id];
      totalEffective += metric.effectiveSets;
      if (metric.status === 'optimal') optimalCount++;
      if (metric.status === 'recovering') recoveringCount++;
      if (metric.status === 'overload') overloadCount++;
      if (metric.status === 'untrained') untrainedCount++;
    }

    return {
      totalEffective: Math.round(totalEffective * 10) / 10,
      optimalCount,
      recoveringCount,
      overloadCount,
      untrainedCount,
    };
  }, [metrics]);

  const selectedMuscle = MUSCLE_MAP[selectedMuscleId] ?? MUSCLES[0];
  const selectedMetric = metrics[selectedMuscle.id];
  const selectedStatusMeta = getVolumeStatusMeta(selectedMetric.status);

  const tableRows = useMemo(() => {
    return MUSCLES.map((m) => ({ muscle: m, metric: metrics[m.id] }))
      .filter((row) => statusFilter === 'ALL' || row.metric.status === statusFilter)
      .sort((a, b) => b.metric.effectiveSets - a.metric.effectiveSets);
  }, [metrics, statusFilter]);

  return (
    <div className="space-y-5">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#232A35] bg-[#11151B] p-4">
          <div className="text-xs text-[#939EAE]">近 7 天总有效组</div>
          <div className="mt-1 tabular-nums text-2xl font-bold text-[#F3F5F8]">
            {summary.totalEffective}
          </div>
          <div className="mt-0.5 text-xs text-[#647084]">主肌群 1.0x · 协同 0.5x</div>
        </div>
        <div className="rounded-xl border border-[#232A35] bg-[#11151B] p-4">
          <div className="text-xs text-[#939EAE]">最佳区间肌群</div>
          <div className="mt-1 tabular-nums text-2xl font-bold text-[#4ADE80]">
            {summary.optimalCount}
          </div>
          <div className="mt-0.5 text-xs text-[#647084]">处于增肌高效容量带</div>
        </div>
        <div className="rounded-xl border border-[#232A35] bg-[#11151B] p-4">
          <div className="text-xs text-[#939EAE]">恢复中 / 超负荷</div>
          <div className="mt-1 tabular-nums text-2xl font-bold text-[#FBBF24]">
            {summary.recoveringCount} / <span className="text-[#F87171]">{summary.overloadCount}</span>
          </div>
          <div className="mt-0.5 text-xs text-[#647084]">关注中枢与局部恢复</div>
        </div>
        <div className="rounded-xl border border-[#232A35] bg-[#11151B] p-4">
          <div className="text-xs text-[#939EAE]">本周未触及肌群</div>
          <div className="mt-1 tabular-nums text-2xl font-bold text-[#939EAE]">
            {summary.untrainedCount}
          </div>
          <div className="mt-0.5 text-xs text-[#647084]">共 32 个监测子束</div>
        </div>
      </div>

      {/* Heatmap Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-[#232A35] bg-[#11151B] px-4 py-3 text-xs">
        <span className="font-semibold text-[#F3F5F8]">容量热力图色阶：</span>
        {LEGEND_STATUSES.map((st) => {
          const meta = getVolumeStatusMeta(st);
          return (
            <span key={st} className="inline-flex items-center gap-1.5 text-[#CBD5E1]">
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: meta.color }}
              />
              {meta.label}
            </span>
          );
        })}
      </div>

      {/* Dual Front & Back Heatmaps + Inspector */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
          <BodyMapSvg
            view="front"
            mode="heatmap"
            volumeMetrics={metrics}
            selectedMuscleId={selectedMuscle.id}
            onSelectMuscle={setSelectedMuscleId}
            compact
          />
          <BodyMapSvg
            view="back"
            mode="heatmap"
            volumeMetrics={metrics}
            selectedMuscleId={selectedMuscle.id}
            onSelectMuscle={setSelectedMuscleId}
            compact
          />
        </div>

        {/* Right Column: Selected Muscle Breakdown + Neglected Alert */}
        <div className="space-y-4 lg:col-span-4">
          {/* Selected Muscle Volume Card */}
          <div className="rounded-xl border border-[#232A35] bg-[#11151B] p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#F3F5F8]">{selectedMuscle.nameZh}</h3>
                <div className="text-xs text-[#939EAE]">{selectedMuscle.nameEn}</div>
              </div>
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-semibold ${selectedStatusMeta.bgClass} ${selectedStatusMeta.textClass}`}
              >
                {selectedStatusMeta.shortLabel}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center tabular-nums">
              <div className="rounded-lg bg-[#090B0E] p-2.5">
                <div className="text-[11px] text-[#939EAE]">有效总组</div>
                <div className="mt-0.5 text-lg font-bold text-[#F3F5F8]">
                  {selectedMetric.effectiveSets}
                </div>
              </div>
              <div className="rounded-lg bg-[#090B0E] p-2.5">
                <div className="text-[11px] text-[#939EAE]">直接 1.0x</div>
                <div className="mt-0.5 text-lg font-bold text-[#C8F542]">
                  {selectedMetric.directSets}
                </div>
              </div>
              <div className="rounded-lg bg-[#090B0E] p-2.5">
                <div className="text-[11px] text-[#939EAE]">协同 0.5x</div>
                <div className="mt-0.5 text-lg font-bold text-[#939EAE]">
                  {selectedMetric.indirectSets}
                </div>
              </div>
            </div>

            <div className="mt-3 space-y-1 text-xs text-[#939EAE] tabular-nums">
              <div className="flex justify-between">
                <span>建议周最佳区间</span>
                <span className="text-[#F3F5F8]">
                  {selectedMuscle.weeklyVolumeTarget.optimalMin}–
                  {selectedMuscle.weeklyVolumeTarget.optimalMax} 组
                </span>
              </div>
              <div className="flex justify-between">
                <span>恢复上限 (MRV)</span>
                <span className="text-[#F3F5F8]">{selectedMuscle.weeklyVolumeTarget.max} 组</span>
              </div>
              <div className="flex justify-between">
                <span>最近训练</span>
                <span className="text-[#F3F5F8]">
                  {selectedMetric.lastTrainedDaysAgo === null
                    ? '近 7 天未练'
                    : selectedMetric.lastTrainedDaysAgo === 0
                    ? '今天'
                    : `${selectedMetric.lastTrainedDaysAgo} 天前`}
                </span>
              </div>
            </div>
          </div>

          {/* Neglected Muscles Alert */}
          <div className="rounded-xl border border-[#3A290D] bg-[#16120B] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#FBBF24]">
              <AlertTriangle className="h-4 w-4" />
              本周易忽视 / 弱势肌群
            </div>
            <p className="mt-1 text-xs text-[#939EAE]">
              按当前有效组数与最佳容量下限的缺口排序，建议下次训练优先补齐：
            </p>
            <div className="mt-3 space-y-1.5">
              {neglected.map((m) => {
                const info = MUSCLE_MAP[m.muscleId];
                if (!info) return null;
                return (
                  <button
                    key={m.muscleId}
                    type="button"
                    onClick={() => setSelectedMuscleId(m.muscleId)}
                    className="flex w-full items-center justify-between rounded-lg border border-[#2B2416] bg-[#0D0B08] px-3 py-2 text-left text-xs transition-colors hover:border-[#F59E0B]"
                  >
                    <div>
                      <span className="font-medium text-[#F3F5F8]">{info.nameZh}</span>
                      <span className="ml-1.5 text-[#647084]">{info.compoundExercises[0] || info.isolationExercises[0]}</span>
                    </div>
                    <span className="tabular-nums font-semibold text-[#FBBF24]">
                      {m.effectiveSets} / {info.weeklyVolumeTarget.optimalMin} 组
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Table */}
      <div className="rounded-xl border border-[#232A35] bg-[#11151B] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F3F5F8]">
            <Activity className="h-4 w-4 text-[#C8F542]" />
            全肌群 7 日容量明细
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | VolumeStatus)}
            aria-label="按状态筛选"
            className="rounded-lg border border-[#232A35] bg-[#090B0E] px-3 py-1.5 text-xs text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
          >
            <option value="ALL">全部状态 (32)</option>
            {LEGEND_STATUSES.map((st) => (
              <option key={st} value={st}>
                {getVolumeStatusMeta(st).label}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#232A35] text-[#939EAE]">
              <tr>
                <th className="py-2 pr-3 font-medium">肌群</th>
                <th className="px-3 py-2 font-medium">有效组数</th>
                <th className="px-3 py-2 font-medium">直接 / 协同</th>
                <th className="px-3 py-2 font-medium">目标区间</th>
                <th className="pl-3 py-2 font-medium">状态</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A202A] tabular-nums">
              {tableRows.map(({ muscle, metric }) => {
                const meta = getVolumeStatusMeta(metric.status);
                return (
                  <tr
                    key={muscle.id}
                    onClick={() => setSelectedMuscleId(muscle.id)}
                    className="cursor-pointer transition-colors hover:bg-[#171C24]"
                  >
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-[#F3F5F8]">{muscle.nameZh}</div>
                      <div className="text-[11px] text-[#647084]">{muscle.nameEn}</div>
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-[#F3F5F8]">
                      {metric.effectiveSets}
                    </td>
                    <td className="px-3 py-2.5 text-[#939EAE]">
                      {metric.directSets} / {metric.indirectSets}
                    </td>
                    <td className="px-3 py-2.5 text-[#939EAE]">
                      {muscle.weeklyVolumeTarget.optimalMin}–{muscle.weeklyVolumeTarget.optimalMax}
                    </td>
                    <td className="pl-3 py-2.5">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium ${meta.bgClass} ${meta.textClass}`}
                      >
                        {meta.shortLabel}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
