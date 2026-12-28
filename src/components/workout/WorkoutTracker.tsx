import React, { useMemo, useState } from 'react';
import {
  Check,
  Dumbbell,
  Flame,
  ListChecks,
  Plus,
  Search,
  Trash2,
  Trophy,
} from 'lucide-react';
import { EXERCISES, EXERCISE_MAP } from '../../data/exercises';
import { MUSCLE_MAP } from '../../data/muscles';
import type { EquipmentType, WorkoutSession, WorkoutSet } from '../../types';
import {
  calculateEpley1RM,
  computeExercisePRs,
  getTodayDateStr,
} from '../../utils/volume';
import { RestTimer } from './RestTimer';
import { VolumeDashboard } from './VolumeDashboard';

interface WorkoutTrackerProps {
  workouts: WorkoutSession[];
  onChangeWorkouts: (next: WorkoutSession[]) => void;
}

const EQUIPMENT_ZH: Record<'ALL' | EquipmentType, string> = {
  ALL: '全部器械',
  barbell: '杠铃',
  dumbbell: '哑铃',
  cable: '绳索',
  machine: '固定器械',
  bodyweight: '自重',
};

export const WorkoutTracker: React.FC<WorkoutTrackerProps> = ({
  workouts,
  onChangeWorkouts,
}) => {
  const [subTab, setSubTab] = useState<'heatmap' | 'log' | 'library'>('heatmap');
  const [activeSessionId, setActiveSessionId] = useState<string>(workouts[0]?.id ?? '');
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [equipmentFilter, setEquipmentFilter] = useState<'ALL' | EquipmentType>('ALL');
  const [showPicker, setShowPicker] = useState(false);

  const sortedWorkouts = useMemo(
    () => [...workouts].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt),
    [workouts]
  );

  const activeSession =
    sortedWorkouts.find((w) => w.id === activeSessionId) ?? sortedWorkouts[0] ?? null;

  const prs = useMemo(() => computeExercisePRs(workouts), [workouts]);

  const filteredExercises = useMemo(() => {
    const q = exerciseSearch.trim().toLowerCase();
    return EXERCISES.filter((ex) => {
      if (equipmentFilter !== 'ALL' && ex.equipment !== equipmentFilter) return false;
      if (!q) return true;
      return (
        ex.nameZh.toLowerCase().includes(q) ||
        ex.nameEn.toLowerCase().includes(q) ||
        ex.primaryMuscles.some((m) => MUSCLE_MAP[m]?.nameZh.includes(q))
      );
    });
  }, [exerciseSearch, equipmentFilter]);

  const createNewSession = (presetTitle?: string) => {
    const today = getTodayDateStr();
    const newSession: WorkoutSession = {
      id: `w_${Date.now()}`,
      date: today,
      title: presetTitle || `今日训练 · ${today}`,
      createdAt: Date.now(),
      exercises: [],
    };
    onChangeWorkouts([newSession, ...workouts]);
    setActiveSessionId(newSession.id);
    setSubTab('log');
    setShowPicker(true);
  };

  const updateActiveSession = (updater: (s: WorkoutSession) => WorkoutSession) => {
    if (!activeSession) return;
    onChangeWorkouts(workouts.map((w) => (w.id === activeSession.id ? updater(w) : w)));
  };

  const deleteActiveSession = () => {
    if (!activeSession) return;
    const remaining = workouts.filter((w) => w.id !== activeSession.id);
    onChangeWorkouts(remaining);
    setActiveSessionId(remaining[0]?.id ?? '');
  };

  const addExerciseToSession = (exerciseId: string) => {
    if (!activeSession) {
      const today = getTodayDateStr();
      const created: WorkoutSession = {
        id: `w_${Date.now()}`,
        date: today,
        title: `今日训练 · ${today}`,
        createdAt: Date.now(),
        exercises: [
          {
            id: `el_${Date.now()}`,
            exerciseId,
            sets: [
              { id: `s_${Date.now()}_1`, weightKg: 60, reps: 10, rir: 2, completed: false },
            ],
          },
        ],
      };
      onChangeWorkouts([created, ...workouts]);
      setActiveSessionId(created.id);
      setSubTab('log');
      setShowPicker(false);
      return;
    }

    updateActiveSession((s) => ({
      ...s,
      exercises: [
        ...s.exercises,
        {
          id: `el_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          exerciseId,
          sets: [
            { id: `s_${Date.now()}_1`, weightKg: 60, reps: 10, rir: 2, completed: false },
          ],
        },
      ],
    }));
    setShowPicker(false);
  };

  const addSet = (exLogId: string) => {
    updateActiveSession((s) => ({
      ...s,
      exercises: s.exercises.map((el) => {
        if (el.id !== exLogId) return el;
        const last = el.sets[el.sets.length - 1];
        const nextSet: WorkoutSet = {
          id: `s_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          weightKg: last ? last.weightKg : 60,
          reps: last ? last.reps : 10,
          rir: last ? last.rir : 2,
          completed: false,
        };
        return { ...el, sets: [...el.sets, nextSet] };
      }),
    }));
  };

  const updateSet = (exLogId: string, setId: string, patch: Partial<WorkoutSet>) => {
    updateActiveSession((s) => ({
      ...s,
      exercises: s.exercises.map((el) =>
        el.id !== exLogId
          ? el
          : {
              ...el,
              sets: el.sets.map((st) => (st.id === setId ? { ...st, ...patch } : st)),
            }
      ),
    }));
  };

  const removeSet = (exLogId: string, setId: string) => {
    updateActiveSession((s) => ({
      ...s,
      exercises: s.exercises.map((el) =>
        el.id !== exLogId ? el : { ...el, sets: el.sets.filter((st) => st.id !== setId) }
      ),
    }));
  };

  const removeExerciseLog = (exLogId: string) => {
    updateActiveSession((s) => ({
      ...s,
      exercises: s.exercises.filter((el) => el.id !== exLogId),
    }));
  };

  return (
    <div className="space-y-4">
      {/* Header + Sub-nav */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#F3F5F8]">
            训练容量与动作追踪
          </h1>
          <p className="text-sm text-[#939EAE]">
            52 个预置动作 · 自动计算 Epley 1RM 与 PR · 实时回映 7 日肌群容量热力图
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 overflow-x-auto rounded-lg border border-[#232A35] bg-[#11151B] p-1">
            <button
              type="button"
              onClick={() => setSubTab('heatmap')}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
                subTab === 'heatmap'
                  ? 'bg-[#C8F542] text-[#090B0E]'
                  : 'text-[#939EAE] hover:text-[#F3F5F8]'
              }`}
            >
              <Flame className="h-4 w-4" />
              容量热力图
            </button>
            <button
              type="button"
              onClick={() => setSubTab('log')}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
                subTab === 'log'
                  ? 'bg-[#C8F542] text-[#090B0E]'
                  : 'text-[#939EAE] hover:text-[#F3F5F8]'
              }`}
            >
              <ListChecks className="h-4 w-4" />
              训练记录
            </button>
            <button
              type="button"
              onClick={() => setSubTab('library')}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
                subTab === 'library'
                  ? 'bg-[#C8F542] text-[#090B0E]'
                  : 'text-[#939EAE] hover:text-[#F3F5F8]'
              }`}
            >
              <Dumbbell className="h-4 w-4" />
              动作库 ({EXERCISES.length})
            </button>
          </div>
        </div>
      </div>

      {subTab === 'heatmap' && <VolumeDashboard workouts={workouts} />}

      {subTab === 'log' && (
        <div className="space-y-4">
          <RestTimer />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Session List Sidebar */}
            <div className="space-y-3 lg:col-span-4">
              <div className="rounded-xl border border-[#232A35] bg-[#11151B] p-4">
                <button
                  type="button"
                  onClick={() => createNewSession()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#C8F542] px-4 py-2.5 text-sm font-semibold text-[#090B0E] transition-opacity hover:opacity-90"
                >
                  <Plus className="h-4 w-4" />
                  新建今日训练
                </button>

                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {(['Push 推日', 'Pull 拉日', 'Legs 腿日'] as const).map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => createNewSession(tpl)}
                      className="rounded-md border border-[#232A35] bg-[#090B0E] py-1.5 text-xs text-[#939EAE] hover:border-[#3D4B61] hover:text-[#F3F5F8]"
                    >
                      + {tpl}
                    </button>
                  ))}
                </div>

                <div className="mt-4 max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
                  {sortedWorkouts.length === 0 ? (
                    <div className="py-6 text-center text-xs text-[#647084]">
                      暂无训练记录，点击上方新建
                    </div>
                  ) : (
                    sortedWorkouts.map((session) => {
                      const active = activeSession?.id === session.id;
                      const totalSets = session.exercises.reduce(
                        (acc, e) => acc + e.sets.filter((s) => s.completed).length,
                        0
                      );
                      return (
                        <button
                          key={session.id}
                          type="button"
                          onClick={() => setActiveSessionId(session.id)}
                          className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left transition-colors ${
                            active
                              ? 'border-[#C8F542] bg-[#192014]'
                              : 'border-[#1E2530] bg-[#0D1016] hover:border-[#333D4D]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-[#F3F5F8]">
                              {session.title}
                            </div>
                            <div className="tabular-nums text-xs text-[#939EAE]">
                              {session.date} · {session.exercises.length} 动作
                            </div>
                          </div>
                          <span className="tabular-nums ml-2 shrink-0 text-xs font-medium text-[#C8F542]">
                            {totalSets} 组
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Active Session Editor */}
            <div className="space-y-4 lg:col-span-8">
              {!activeSession ? (
                <div className="rounded-xl border border-[#232A35] bg-[#11151B] p-8 text-center text-sm text-[#939EAE]">
                  请选择左侧训练记录，或点击「新建今日训练」开始记录。
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Session Header */}
                  <div className="rounded-xl border border-[#232A35] bg-[#11151B] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-1 flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={activeSession.title}
                          onChange={(e) =>
                            updateActiveSession((s) => ({ ...s, title: e.target.value }))
                          }
                          aria-label="训练标题"
                          className="min-w-[180px] flex-1 rounded-lg border border-[#232A35] bg-[#090B0E] px-3 py-1.5 text-base font-bold text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
                        />
                        <input
                          type="date"
                          value={activeSession.date}
                          onChange={(e) =>
                            updateActiveSession((s) => ({ ...s, date: e.target.value }))
                          }
                          aria-label="训练日期"
                          className="tabular-nums rounded-lg border border-[#232A35] bg-[#090B0E] px-3 py-1.5 text-sm text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowPicker((p) => !p)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8F542] px-3 py-1.5 text-xs font-semibold text-[#090B0E] hover:opacity-90"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          添加动作
                        </button>
                        <button
                          type="button"
                          onClick={deleteActiveSession}
                          aria-label="删除此次训练"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#232A35] bg-[#090B0E] text-[#939EAE] hover:border-[#EF4444] hover:text-[#F87171]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Inline Exercise Picker */}
                    {showPicker && (
                      <div className="mt-4 rounded-lg border border-[#333D4D] bg-[#090B0E] p-3">
                        <div className="flex flex-wrap gap-2">
                          <div className="relative flex-1 min-w-[160px]">
                            <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[#647084]" />
                            <input
                              type="text"
                              value={exerciseSearch}
                              onChange={(e) => setExerciseSearch(e.target.value)}
                              placeholder="搜索动作名或肌群..."
                              className="w-full rounded-md border border-[#232A35] bg-[#11151B] py-1.5 pr-3 pl-8 text-xs text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
                            />
                          </div>
                          <select
                            value={equipmentFilter}
                            onChange={(e) =>
                              setEquipmentFilter(e.target.value as 'ALL' | EquipmentType)
                            }
                            aria-label="器械筛选"
                            className="rounded-md border border-[#232A35] bg-[#11151B] px-2.5 py-1.5 text-xs text-[#F3F5F8]"
                          >
                            {(Object.keys(EQUIPMENT_ZH) as Array<'ALL' | EquipmentType>).map(
                              (eq) => (
                                <option key={eq} value={eq}>
                                  {EQUIPMENT_ZH[eq]}
                                </option>
                              )
                            )}
                          </select>
                        </div>

                        <div className="mt-2.5 grid max-h-[200px] grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                          {filteredExercises.map((ex) => (
                            <button
                              key={ex.id}
                              type="button"
                              onClick={() => addExerciseToSession(ex.id)}
                              className="flex items-center justify-between rounded-md border border-[#1E2530] bg-[#11151B] px-2.5 py-2 text-left text-xs hover:border-[#C8F542]"
                            >
                              <div className="min-w-0">
                                <div className="truncate font-medium text-[#F3F5F8]">
                                  {ex.nameZh}
                                </div>
                                <div className="truncate text-[11px] text-[#647084]">
                                  {ex.primaryMuscles
                                    .map((id) => MUSCLE_MAP[id]?.nameZh)
                                    .join(' / ')}
                                </div>
                              </div>
                              <Plus className="ml-2 h-3.5 w-3.5 shrink-0 text-[#C8F542]" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Exercise Cards */}
                  {activeSession.exercises.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#232A35] bg-[#11151B]/50 p-8 text-center text-sm text-[#939EAE]">
                      本次训练还没有动作，点击上方「添加动作」开始记录组数。
                    </div>
                  ) : (
                    activeSession.exercises.map((exLog) => {
                      const ex = EXERCISE_MAP[exLog.exerciseId];
                      if (!ex) return null;
                      const pr = prs[ex.id];

                      return (
                        <div
                          key={exLog.id}
                          className="rounded-xl border border-[#232A35] bg-[#11151B] p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#1E2530] pb-3">
                            <div>
                              <h3 className="text-base font-bold text-[#F3F5F8]">{ex.nameZh}</h3>
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#939EAE]">
                                <span>{ex.nameEn}</span>
                                <span>· {EQUIPMENT_ZH[ex.equipment]}</span>
                                <span>
                                  · 主发力：
                                  {ex.primaryMuscles
                                    .map((id) => MUSCLE_MAP[id]?.nameZh)
                                    .join('、')}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              {pr && (
                                <div className="tabular-nums inline-flex items-center gap-1 text-xs font-medium text-[#C8F542]">
                                  <Trophy className="h-3.5 w-3.5" />
                                  PR {pr.best1RM} kg (1RM)
                                </div>
                              )}
                              <button
                                type="button"
                                onClick={() => removeExerciseLog(exLog.id)}
                                aria-label="移除动作"
                                className="text-[#647084] hover:text-[#F87171]"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          {/* Sets Grid */}
                          <div className="mt-3 space-y-2">
                            <div className="grid grid-cols-12 gap-2 px-1 text-[11px] font-medium text-[#647084]">
                              <span className="col-span-1">组</span>
                              <span className="col-span-3">重量 (kg)</span>
                              <span className="col-span-2">次数</span>
                              <span className="col-span-2">RIR</span>
                              <span className="col-span-2">估 1RM</span>
                              <span className="col-span-2 text-right">完成</span>
                            </div>

                            {exLog.sets.map((st, idx) => {
                              const est1RM = calculateEpley1RM(st.weightKg, st.reps);
                              const isRecord = pr && st.completed && est1RM >= pr.best1RM && est1RM > 0;
                              return (
                                <div
                                  key={st.id}
                                  className={`grid grid-cols-12 items-center gap-2 rounded-lg border px-2 py-1.5 tabular-nums ${
                                    st.completed
                                      ? 'border-[#1E3A2A] bg-[#0E1913]'
                                      : 'border-[#1E2530] bg-[#090B0E]'
                                  }`}
                                >
                                  <span className="col-span-1 text-xs font-semibold text-[#939EAE]">
                                    {idx + 1}
                                  </span>
                                  <div className="col-span-3">
                                    <input
                                      type="number"
                                      step="2.5"
                                      min="0"
                                      value={st.weightKg}
                                      onChange={(e) =>
                                        updateSet(exLog.id, st.id, {
                                          weightKg: Math.max(0, Number(e.target.value)),
                                        })
                                      }
                                      aria-label="重量"
                                      className="w-full rounded border border-[#232A35] bg-[#11151B] px-2 py-1 text-sm text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
                                    />
                                  </div>
                                  <div className="col-span-2">
                                    <input
                                      type="number"
                                      min="1"
                                      value={st.reps}
                                      onChange={(e) =>
                                        updateSet(exLog.id, st.id, {
                                          reps: Math.max(1, Number(e.target.value)),
                                        })
                                      }
                                      aria-label="次数"
                                      className="w-full rounded border border-[#232A35] bg-[#11151B] px-2 py-1 text-sm text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
                                    />
                                  </div>
                                  <div className="col-span-2">
                                    <input
                                      type="number"
                                      min="0"
                                      max="5"
                                      value={st.rir}
                                      onChange={(e) =>
                                        updateSet(exLog.id, st.id, {
                                          rir: Math.max(0, Math.min(5, Number(e.target.value))),
                                        })
                                      }
                                      aria-label="RIR"
                                      className="w-full rounded border border-[#232A35] bg-[#11151B] px-2 py-1 text-sm text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
                                    />
                                  </div>
                                  <div className="col-span-2 text-xs">
                                    <span
                                      className={
                                        isRecord
                                          ? 'font-bold text-[#C8F542]'
                                          : 'text-[#939EAE]'
                                      }
                                    >
                                      {est1RM}
                                    </span>
                                  </div>
                                  <div className="col-span-2 flex items-center justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateSet(exLog.id, st.id, { completed: !st.completed })
                                      }
                                      aria-label="标记完成"
                                      className={`flex h-7 w-7 items-center justify-center rounded-md border transition-colors ${
                                        st.completed
                                          ? 'border-[#22C55E] bg-[#22C55E] text-[#090B0E]'
                                          : 'border-[#333D4D] bg-[#171C24] text-[#939EAE] hover:border-[#C8F542]'
                                      }`}
                                    >
                                      <Check className="h-4 w-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeSet(exLog.id, st.id)}
                                      aria-label="删除该组"
                                      className="text-[#647084] hover:text-[#F87171]"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <div className="mt-3 flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => addSet(exLog.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#232A35] bg-[#090B0E] px-3 py-1.5 text-xs font-medium text-[#F3F5F8] hover:border-[#C8F542] hover:text-[#C8F542]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              加一组（沿用上组重量）
                            </button>
                            <span className="text-[11px] text-[#647084]">{ex.cues[0]}</span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === 'library' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#232A35] bg-[#11151B] p-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#647084]" />
              <input
                type="text"
                value={exerciseSearch}
                onChange={(e) => setExerciseSearch(e.target.value)}
                placeholder="搜索 52 个训练动作（中/英文或目标肌群）..."
                className="w-full rounded-lg border border-[#232A35] bg-[#090B0E] py-2 pr-3 pl-9 text-sm text-[#F3F5F8] placeholder-[#647084] focus:border-[#C8F542] focus:outline-none"
              />
            </div>
            <select
              value={equipmentFilter}
              onChange={(e) => setEquipmentFilter(e.target.value as 'ALL' | EquipmentType)}
              aria-label="按器械筛选"
              className="rounded-lg border border-[#232A35] bg-[#090B0E] px-3 py-2 text-sm text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
            >
              {(Object.keys(EQUIPMENT_ZH) as Array<'ALL' | EquipmentType>).map((eq) => (
                <option key={eq} value={eq}>
                  {EQUIPMENT_ZH[eq]}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredExercises.map((ex) => {
              const pr = prs[ex.id];
              return (
                <div
                  key={ex.id}
                  className="flex flex-col justify-between rounded-xl border border-[#232A35] bg-[#11151B] p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-[#F3F5F8]">{ex.nameZh}</h3>
                        <div className="text-xs text-[#939EAE]">
                          {ex.nameEn} · {EQUIPMENT_ZH[ex.equipment]} ·{' '}
                          {ex.type === 'compound' ? '复合动作' : '孤立动作'}
                        </div>
                      </div>
                      {pr && (
                        <span className="tabular-nums shrink-0 text-xs font-semibold text-[#C8F542]">
                          PR {pr.best1RM} kg
                        </span>
                      )}
                    </div>

                    <div className="mt-3 space-y-1 text-xs">
                      <div>
                        <span className="text-[#939EAE]">主发力 (1.0x)：</span>
                        <span className="text-[#F3F5F8]">
                          {ex.primaryMuscles.map((id) => MUSCLE_MAP[id]?.nameZh).join('、')}
                        </span>
                      </div>
                      {ex.secondaryMuscles.length > 0 && (
                        <div>
                          <span className="text-[#939EAE]">协同肌 (0.5x)：</span>
                          <span className="text-[#CBD5E1]">
                            {ex.secondaryMuscles.map((id) => MUSCLE_MAP[id]?.nameZh).join('、')}
                          </span>
                        </div>
                      )}
                    </div>

                    <ul className="mt-2.5 space-y-1 text-xs text-[#939EAE]">
                      {ex.cues.map((cue, idx) => (
                        <li key={idx}>• {cue}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-3 flex justify-end border-t border-[#1E2530] pt-2.5">
                    <button
                      type="button"
                      onClick={() => addExerciseToSession(ex.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#C8F542] hover:underline"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      加入当前训练
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
