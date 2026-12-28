import { EXERCISE_MAP } from '../data/exercises';
import { MUSCLES } from '../data/muscles';
import type { MuscleVolumeMetric, VolumeStatus, WorkoutSession } from '../types';

export function calculateEpley1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

export interface ExercisePR {
  exerciseId: string;
  best1RM: number;
  bestWeight: number;
  bestReps: number;
  date: string;
}

export function computeExercisePRs(workouts: WorkoutSession[]): Record<string, ExercisePR> {
  const map: Record<string, ExercisePR> = {};

  for (const session of workouts) {
    for (const exLog of session.exercises) {
      for (const set of exLog.sets) {
        if (!set.completed || set.weightKg <= 0 || set.reps <= 0) continue;
        const est = calculateEpley1RM(set.weightKg, set.reps);
        const prev = map[exLog.exerciseId];
        if (!prev || est > prev.best1RM) {
          map[exLog.exerciseId] = {
            exerciseId: exLog.exerciseId,
            best1RM: est,
            bestWeight: set.weightKg,
            bestReps: set.reps,
            date: session.date,
          };
        }
      }
    }
  }

  return map;
}

function daysBetweenTodayAnd(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1);
  target.setHours(0, 0, 0, 0);
  return Math.floor((today.getTime() - target.getTime()) / (86400 * 1000));
}

export function calculateWeeklyVolume(
  workouts: WorkoutSession[],
  windowDays = 7
): Record<string, MuscleVolumeMetric> {
  const directMap: Record<string, number> = {};
  const indirectMap: Record<string, number> = {};
  const lastTrainedMap: Record<string, number | null> = {};

  for (const m of MUSCLES) {
    directMap[m.id] = 0;
    indirectMap[m.id] = 0;
    lastTrainedMap[m.id] = null;
  }

  for (const session of workouts) {
    const daysAgo = daysBetweenTodayAnd(session.date);
    if (daysAgo < 0 || daysAgo >= windowDays) continue;

    for (const exLog of session.exercises) {
      const exercise = EXERCISE_MAP[exLog.exerciseId];
      if (!exercise) continue;
      const completedSets = exLog.sets.filter((s) => s.completed).length;
      if (completedSets === 0) continue;

      for (const mId of exercise.primaryMuscles) {
        if (directMap[mId] === undefined) continue;
        directMap[mId] += completedSets;
        if (lastTrainedMap[mId] === null || daysAgo < lastTrainedMap[mId]!) {
          lastTrainedMap[mId] = daysAgo;
        }
      }

      for (const mId of exercise.secondaryMuscles) {
        if (indirectMap[mId] === undefined) continue;
        indirectMap[mId] += completedSets * 0.5;
        if (lastTrainedMap[mId] === null || daysAgo < lastTrainedMap[mId]!) {
          lastTrainedMap[mId] = daysAgo;
        }
      }
    }
  }

  const result: Record<string, MuscleVolumeMetric> = {};

  for (const muscle of MUSCLES) {
    const directSets = Math.round(directMap[muscle.id] * 10) / 10;
    const indirectSets = Math.round(indirectMap[muscle.id] * 10) / 10;
    const effectiveSets = Math.round((directSets + indirectSets) * 10) / 10;
    const lastTrainedDaysAgo = lastTrainedMap[muscle.id];

    let status: VolumeStatus;
    if (effectiveSets <= 0) {
      status = 'untrained';
    } else if (effectiveSets > muscle.weeklyVolumeTarget.max) {
      status = 'overload';
    } else if (lastTrainedDaysAgo !== null && lastTrainedDaysAgo <= 1 && directSets >= 3) {
      status = 'recovering';
    } else if (effectiveSets < muscle.weeklyVolumeTarget.optimalMin) {
      status = 'low';
    } else {
      status = 'optimal';
    }

    result[muscle.id] = {
      muscleId: muscle.id,
      effectiveSets,
      directSets,
      indirectSets,
      lastTrainedDaysAgo,
      status,
    };
  }

  return result;
}

export function getVolumeStatusMeta(status: VolumeStatus): {
  label: string;
  shortLabel: string;
  color: string;
  bgClass: string;
  textClass: string;
} {
  switch (status) {
    case 'untrained':
      return {
        label: '未练 (0 组)',
        shortLabel: '未练',
        color: '#252D3B',
        bgClass: 'bg-[#1D2430]',
        textClass: 'text-[#939EAE]',
      };
    case 'low':
      return {
        label: '偏低 (低于最佳)',
        shortLabel: '偏低',
        color: '#2B6CB0',
        bgClass: 'bg-[#17304D]',
        textClass: 'text-[#63B3ED]',
      };
    case 'optimal':
      return {
        label: '最佳容量区间',
        shortLabel: '最佳',
        color: '#22C55E',
        bgClass: 'bg-[#133522]',
        textClass: 'text-[#4ADE80]',
      };
    case 'recovering':
      return {
        label: '恢复中 (近 24–48h 高强度)',
        shortLabel: '恢复中',
        color: '#F59E0B',
        bgClass: 'bg-[#3A290D]',
        textClass: 'text-[#FBBF24]',
      };
    case 'overload':
      return {
        label: '超负荷 (高于恢复上限)',
        shortLabel: '超负荷',
        color: '#EF4444',
        bgClass: 'bg-[#3C1618]',
        textClass: 'text-[#F87171]',
      };
  }
}

export function getNeglectedMuscles(
  metrics: Record<string, MuscleVolumeMetric>,
  limit = 6
): MuscleVolumeMetric[] {
  return MUSCLES.map((m) => ({
    metric: metrics[m.id],
    ratio: metrics[m.id].effectiveSets / Math.max(1, m.weeklyVolumeTarget.optimalMin),
    priority: m.weeklyVolumeTarget.optimalMin,
  }))
    .filter((item) => item.metric.status === 'untrained' || item.metric.status === 'low')
    .sort((a, b) => {
      if (a.ratio !== b.ratio) return a.ratio - b.ratio;
      return b.priority - a.priority;
    })
    .slice(0, limit)
    .map((item) => item.metric);
}

export function getTodayDateStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
