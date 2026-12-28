import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Box,
  Brain,
  Layers,
  Search,
  Settings2,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { JOINTS, JOINT_MAP } from '../../data/joints';
import { MUSCLES, MUSCLE_MAP } from '../../data/muscles';
import { speakAnatomyTerm } from '../../services/ttsService';
import type { BodyView, FlashcardProgress, MuscleRegion, TtsConfig } from '../../types';
import { BodyMap3D } from './BodyMap3D';
import { BodyMapSvg } from './BodyMapSvg';
import { FlashcardQuiz } from './FlashcardQuiz';

interface AnatomyLabProps {
  ttsConfig: TtsConfig;
  flashcardProgress: FlashcardProgress;
  onUpdateFlashcardProgress: (next: FlashcardProgress) => void;
  onOpenSettings: () => void;
}

const REGIONS: Array<'ALL' | MuscleRegion> = [
  'ALL',
  'Chest',
  'Back',
  'Shoulders',
  'Arms',
  'Core',
  'Glutes',
  'Legs',
];

const REGION_ZH: Record<'ALL' | MuscleRegion, string> = {
  ALL: '全部',
  Chest: '胸',
  Back: '背',
  Shoulders: '肩',
  Arms: '手臂',
  Core: '核心',
  Glutes: '臀',
  Legs: '腿',
};

export const AnatomyLab: React.FC<AnatomyLabProps> = ({
  ttsConfig,
  flashcardProgress,
  onUpdateFlashcardProgress,
  onOpenSettings,
}) => {
  const [subTab, setSubTab] = useState<'atlas' | 'quiz'>('atlas');
  const [renderMode, setRenderMode] = useState<'3d' | '2d'>('3d');
  const [view, setView] = useState<BodyView>('front');
  const [selectedKind, setSelectedKind] = useState<'muscle' | 'joint'>('muscle');
  const [selectedMuscleId, setSelectedMuscleId] = useState<string>('pectoralis_clavicular');
  const [selectedJointId, setSelectedJointId] = useState<string>('glenohumeral');
  const [regionFilter, setRegionFilter] = useState<'ALL' | MuscleRegion>('ALL');
  const [search, setSearch] = useState('');
  const [ttsNotice, setTtsNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [speaking, setSpeaking] = useState(false);

  const selectedMuscle = MUSCLE_MAP[selectedMuscleId] ?? MUSCLES[0];
  const selectedJoint = JOINT_MAP[selectedJointId] ?? JOINTS[0];

  const filteredMuscles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MUSCLES.filter((m) => {
      if (regionFilter !== 'ALL' && m.region !== regionFilter) return false;
      if (!q) return true;
      return (
        m.nameZh.toLowerCase().includes(q) ||
        m.nameEn.toLowerCase().includes(q) ||
        m.latinName.toLowerCase().includes(q)
      );
    });
  }, [regionFilter, search]);

  const filteredJoints = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return JOINTS;
    return JOINTS.filter(
      (j) =>
        j.nameZh.toLowerCase().includes(q) ||
        j.nameEn.toLowerCase().includes(q) ||
        j.movements.some((mv) => mv.toLowerCase().includes(q))
    );
  }, [search]);

  const handleSelectMuscle = (id: string) => {
    const m = MUSCLE_MAP[id];
    if (!m) return;
    setSelectedKind('muscle');
    setSelectedMuscleId(id);
    setView(m.view);
    setTtsNotice(null);
  };

  const handleSelectJoint = (id: string) => {
    if (!JOINT_MAP[id]) return;
    setSelectedKind('joint');
    setSelectedJointId(id);
    setTtsNotice(null);
  };

  const handleSpeak = async (text: string, muscleId: string) => {
    setSpeaking(true);
    const res = await speakAnatomyTerm(text, ttsConfig, muscleId);
    setSpeaking(false);
    setTtsNotice({ ok: res.ok, text: res.message });
  };

  return (
    <div className="space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#F3F5F8]">
            3D 双语肌群与关节解剖
          </h1>
          <p className="text-sm text-[#939EAE]">
            32 个肌群子束 + 12 个核心运动关节 · 支持 360° 3D 交互旋转、关节功能联动与真人发音
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-[#232A35] bg-[#11151B] p-1">
          <button
            type="button"
            onClick={() => setSubTab('atlas')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
              subTab === 'atlas'
                ? 'bg-[#C8F542] text-[#090B0E]'
                : 'text-[#939EAE] hover:text-[#F3F5F8]'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            解剖图谱
          </button>
          <button
            type="button"
            onClick={() => setSubTab('quiz')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
              subTab === 'quiz'
                ? 'bg-[#C8F542] text-[#090B0E]'
                : 'text-[#939EAE] hover:text-[#F3F5F8]'
            }`}
          >
            <Brain className="h-4 w-4" />
            闪卡测验
            {flashcardProgress.wrongQueue.length > 0 && (
              <span className="tabular-nums rounded bg-[#090B0E]/20 px-1.5 py-0.5 text-xs">
                {flashcardProgress.wrongQueue.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {subTab === 'quiz' ? (
        <FlashcardQuiz
          progress={flashcardProgress}
          ttsConfig={ttsConfig}
          onUpdateProgress={onUpdateFlashcardProgress}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: 3D / 2D Interactive Body Viewer */}
          <div className="space-y-3 lg:col-span-5">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#232A35] bg-[#11151B] p-2">
              <div className="grid w-full grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setRenderMode('3d')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors sm:text-sm ${
                    renderMode === '3d'
                      ? 'bg-[#1D2430] text-[#C8F542]'
                      : 'text-[#939EAE] hover:text-[#F3F5F8]'
                  }`}
                >
                  <Box className="h-4 w-4" />
                  3D 立体交互
                </button>
                <button
                  type="button"
                  onClick={() => setRenderMode('2d')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors sm:text-sm ${
                    renderMode === '2d'
                      ? 'bg-[#1D2430] text-[#C8F542]'
                      : 'text-[#939EAE] hover:text-[#F3F5F8]'
                  }`}
                >
                  <Layers className="h-4 w-4" />
                  2D 平面图谱
                </button>
              </div>
            </div>

            {renderMode === '3d' ? (
              <BodyMap3D
                selectedKind={selectedKind}
                selectedMuscleId={selectedMuscle.id}
                selectedJointId={selectedJoint.id}
                onSelectMuscle={handleSelectMuscle}
                onSelectJoint={handleSelectJoint}
              />
            ) : (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#232A35] bg-[#11151B] p-1.5">
                  <button
                    type="button"
                    onClick={() => setView('front')}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                      view === 'front'
                        ? 'bg-[#C8F542] text-[#090B0E]'
                        : 'text-[#939EAE] hover:text-[#F3F5F8]'
                    }`}
                  >
                    正面图谱 (15)
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('back')}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                      view === 'back'
                        ? 'bg-[#C8F542] text-[#090B0E]'
                        : 'text-[#939EAE] hover:text-[#F3F5F8]'
                    }`}
                  >
                    背面图谱 (17)
                  </button>
                </div>

                <BodyMapSvg
                  view={view}
                  selectedMuscleId={selectedKind === 'muscle' ? selectedMuscle.id : null}
                  onSelectMuscle={handleSelectMuscle}
                  mode="anatomy"
                />
              </div>
            )}
          </div>

          {/* Right: Active Detail Inspector (Muscle or Joint) + Directory */}
          <div className="space-y-4 lg:col-span-7">
            {selectedKind === 'muscle' ? (
              /* Active Muscle Detail Card */
              <div className="rounded-xl border border-[#232A35] bg-[#11151B] p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#232A35] pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-[#F3F5F8]">{selectedMuscle.nameZh}</h2>
                    <div className="mt-1 text-base font-medium text-[#C8F542]">
                      {selectedMuscle.nameEn}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#939EAE]">
                      <span className="italic">{selectedMuscle.latinName}</span>
                      <span>{selectedMuscle.ipa}</span>
                      <span>
                        部位：{REGION_ZH[selectedMuscle.region]} ·{' '}
                        {selectedMuscle.view === 'front' ? '正面' : '背面'}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSpeak(selectedMuscle.nameEn, selectedMuscle.id)}
                    disabled={speaking}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#333D4D] bg-[#171C24] px-3 py-2 text-xs font-medium text-[#F3F5F8] transition-colors hover:border-[#C8F542] hover:text-[#C8F542] disabled:opacity-50"
                  >
                    <Volume2 className="h-4 w-4" />
                    {speaking ? '朗读中...' : '真人发音'}
                  </button>
                </div>

                {ttsNotice && (
                  <div
                    className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                      ttsNotice.ok
                        ? 'border-[#1E3A2A] bg-[#102318] text-[#4ADE80]'
                        : 'border-[#3A2F18] bg-[#211B0F] text-[#FBBF24]'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {ttsNotice.text}
                    </span>
                    {!ttsNotice.ok && (
                      <button
                        type="button"
                        onClick={onOpenSettings}
                        className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"
                      >
                        <Settings2 className="h-3 w-3" />
                        配置 TTS
                      </button>
                    )}
                  </div>
                )}

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <h3 className="text-xs font-semibold text-[#939EAE]">核心功能（关节动作）</h3>
                    <ul className="mt-2 space-y-1.5 text-sm text-[#F3F5F8]">
                      {selectedMuscle.functions.map((fn, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C8F542]" />
                          <span>{fn}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-[#939EAE]">常见易错点</h3>
                    <ul className="mt-2 space-y-1.5 text-sm text-[#F3F5F8]">
                      {selectedMuscle.commonMistakes.map((mistake, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F59E0B]" />
                          <span>{mistake}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[#232A35] pt-4 sm:grid-cols-2">
                  <div>
                    <h3 className="text-xs font-semibold text-[#939EAE]">推荐复合动作</h3>
                    <div className="mt-1.5 text-sm text-[#F3F5F8]">
                      {selectedMuscle.compoundExercises.join(' / ')}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-[#939EAE]">推荐孤立动作</h3>
                    <div className="mt-1.5 text-sm text-[#F3F5F8]">
                      {selectedMuscle.isolationExercises.join(' / ')}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#232A35] pt-3 text-xs text-[#939EAE] tabular-nums">
                  <span>
                    周有效容量建议：最佳 {selectedMuscle.weeklyVolumeTarget.optimalMin}–
                    {selectedMuscle.weeklyVolumeTarget.optimalMax} 组
                  </span>
                  <span>恢复上限：{selectedMuscle.weeklyVolumeTarget.max} 组/周</span>
                </div>
              </div>
            ) : (
              /* Active Joint Biomechanics Detail Card */
              <div className="rounded-xl border border-[#232A35] bg-[#11151B] p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#232A35] pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-[#F3F5F8]">{selectedJoint.nameZh}</h2>
                    <div className="mt-1 text-base font-medium text-[#38BDF8]">
                      {selectedJoint.nameEn}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#939EAE]">
                      <span className="italic">{selectedJoint.latinName}</span>
                      <span>类型：{selectedJoint.jointType}</span>
                      <span className="tabular-nums">{selectedJoint.degreesOfFreedom} 自由度</span>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      selectedJoint.role === 'mobility'
                        ? 'border-[#0E4A6B] bg-[#0C2536] text-[#38BDF8]'
                        : 'border-[#523B10] bg-[#2B1F09] text-[#FBBF24]'
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {selectedJoint.role === 'mobility'
                      ? '活动度主导 (Mobility)'
                      : '稳定性主导 (Stability)'}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
                  {selectedJoint.trainingSignificance}
                </p>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <h3 className="text-xs font-semibold text-[#939EAE]">关节运动平面与功能</h3>
                    <ul className="mt-2 space-y-1.5 text-sm text-[#F3F5F8]">
                      {selectedJoint.movements.map((mv, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#38BDF8]" />
                          <span>{mv}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-[#939EAE]">常见伤病与代偿风险</h3>
                    <ul className="mt-2 space-y-1.5 text-sm text-[#F3F5F8]">
                      {selectedJoint.injuryRisks.map((risk, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F59E0B]" />
                          <span>{risk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[#232A35] pt-4 sm:grid-cols-2">
                  <div>
                    <h3 className="text-xs font-semibold text-[#939EAE]">
                      驱动肌群（3D 模型已青色联动高亮，点击查看）
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selectedJoint.primaryMuscles.map((mId) => {
                        const m = MUSCLE_MAP[mId];
                        if (!m) return null;
                        return (
                          <button
                            key={mId}
                            type="button"
                            onClick={() => handleSelectMuscle(mId)}
                            className="rounded-md border border-[#2A3547] bg-[#171C24] px-2.5 py-1 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#C8F542] hover:text-[#C8F542]"
                          >
                            {m.nameZh}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-[#939EAE]">推荐热身与预康复 (Prehab)</h3>
                    <div className="mt-2 text-sm text-[#F3F5F8]">
                      {selectedJoint.prehabDrills.join(' / ')}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Searchable Directory: Switch between 32 Muscles & 12 Joints */}
            <div className="rounded-xl border border-[#232A35] bg-[#11151B] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 rounded-lg bg-[#090B0E] p-1">
                  <button
                    type="button"
                    onClick={() => setSelectedKind('muscle')}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      selectedKind === 'muscle'
                        ? 'bg-[#C8F542] text-[#090B0E]'
                        : 'text-[#939EAE] hover:text-[#F3F5F8]'
                    }`}
                  >
                    肌群列表 ({MUSCLES.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedKind('joint')}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      selectedKind === 'joint'
                        ? 'bg-[#38BDF8] text-[#090B0E]'
                        : 'text-[#939EAE] hover:text-[#F3F5F8]'
                    }`}
                  >
                    关节与功能 ({JOINTS.length})
                  </button>
                </div>

                {selectedKind === 'muscle' && (
                  <select
                    value={regionFilter}
                    onChange={(e) => setRegionFilter(e.target.value as 'ALL' | MuscleRegion)}
                    aria-label="按部位筛选"
                    className="rounded-lg border border-[#232A35] bg-[#090B0E] px-2.5 py-1.5 text-xs text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
                  >
                    {REGIONS.map((r) => (
                      <option key={r} value={r}>
                        部位：{REGION_ZH[r]}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#647084]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    selectedKind === 'muscle'
                      ? '搜索 32 个肌群（中文 / 英文 / 拉丁名）...'
                      : '搜索 12 个关节或运动功能（如背屈 / 外旋 / 稳定）...'
                  }
                  className="w-full rounded-lg border border-[#232A35] bg-[#090B0E] py-2 pr-3 pl-9 text-sm text-[#F3F5F8] placeholder-[#647084] focus:border-[#C8F542] focus:outline-none"
                />
              </div>

              {selectedKind === 'muscle' ? (
                <div className="mt-3 grid max-h-[240px] grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                  {filteredMuscles.map((m) => {
                    const active = m.id === selectedMuscle.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleSelectMuscle(m.id)}
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                          active
                            ? 'border-[#C8F542] bg-[#192014] text-[#F3F5F8]'
                            : 'border-[#1E2530] bg-[#0D1016] text-[#CBD5E1] hover:border-[#333D4D]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium">{m.nameZh}</div>
                          <div className="truncate text-xs text-[#939EAE]">{m.nameEn}</div>
                        </div>
                        <span className="ml-2 shrink-0 text-[11px] text-[#647084]">
                          {m.view === 'front' ? '正' : '背'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-3 grid max-h-[240px] grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                  {filteredJoints.map((j) => {
                    const active = j.id === selectedJoint.id;
                    return (
                      <button
                        key={j.id}
                        type="button"
                        onClick={() => handleSelectJoint(j.id)}
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                          active
                            ? 'border-[#38BDF8] bg-[#0C2536] text-[#F3F5F8]'
                            : 'border-[#1E2530] bg-[#0D1016] text-[#CBD5E1] hover:border-[#333D4D]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium">{j.nameZh}</div>
                          <div className="truncate text-xs text-[#939EAE]">{j.movements[0]}</div>
                        </div>
                        <span
                          className={`ml-2 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            j.role === 'mobility'
                              ? 'bg-[#0C2536] text-[#38BDF8]'
                              : 'bg-[#2B1F09] text-[#FBBF24]'
                          }`}
                        >
                          {j.role === 'mobility' ? '活动' : '稳定'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
