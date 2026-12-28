import React, { useMemo, useState } from 'react';
import { AlertCircle, BookOpen, Brain, Search, Settings2, Volume2 } from 'lucide-react';
import { MUSCLES, MUSCLE_MAP } from '../../data/muscles';
import { speakAnatomyTerm } from '../../services/ttsService';
import type { BodyView, FlashcardProgress, MuscleRegion, TtsConfig } from '../../types';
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
  const [view, setView] = useState<BodyView>('front');
  const [selectedId, setSelectedId] = useState<string>('pectoralis_clavicular');
  const [regionFilter, setRegionFilter] = useState<'ALL' | MuscleRegion>('ALL');
  const [search, setSearch] = useState('');
  const [ttsNotice, setTtsNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [speaking, setSpeaking] = useState(false);

  const selectedMuscle = MUSCLE_MAP[selectedId] ?? MUSCLES[0];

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

  const handleSelectMuscle = (id: string) => {
    const m = MUSCLE_MAP[id];
    if (!m) return;
    setSelectedId(id);
    setView(m.view);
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
            双语肌群解剖图谱
          </h1>
          <p className="text-sm text-[#939EAE]">
            覆盖 32 个关键肌群与细分子束，支持前/背面交互缩放、拉丁解剖名、美式音标与闪卡测验
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-[#232A35] bg-[#11151B] p-1">
          <button
            type="button"
            onClick={() => setSubTab('atlas')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              subTab === 'atlas'
                ? 'bg-[#C8F542] text-[#090B0E]'
                : 'text-[#939EAE] hover:text-[#F3F5F8]'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            图谱浏览
          </button>
          <button
            type="button"
            onClick={() => setSubTab('quiz')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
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
          {/* Left: Interactive Body Map */}
          <div className="space-y-3 lg:col-span-5">
            <div className="flex items-center justify-between rounded-xl border border-[#232A35] bg-[#11151B] p-2">
              <div className="grid w-full grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setView('front')}
                  className={`rounded-lg py-2 text-sm font-semibold transition-colors ${
                    view === 'front'
                      ? 'bg-[#1D2430] text-[#C8F542]'
                      : 'text-[#939EAE] hover:text-[#F3F5F8]'
                  }`}
                >
                  正面图谱 (15)
                </button>
                <button
                  type="button"
                  onClick={() => setView('back')}
                  className={`rounded-lg py-2 text-sm font-semibold transition-colors ${
                    view === 'back'
                      ? 'bg-[#1D2430] text-[#C8F542]'
                      : 'text-[#939EAE] hover:text-[#F3F5F8]'
                  }`}
                >
                  背面图谱 (17)
                </button>
              </div>
            </div>

            <BodyMapSvg
              view={view}
              selectedMuscleId={selectedMuscle.id}
              onSelectMuscle={handleSelectMuscle}
              mode="anatomy"
            />
          </div>

          {/* Right: Muscle Detail + Quick Selector */}
          <div className="space-y-4 lg:col-span-7">
            {/* Active Muscle Detail Card */}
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

            {/* Searchable Muscle Directory */}
            <div className="rounded-xl border border-[#232A35] bg-[#11151B] p-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#647084]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="搜索中文名 / 英文名 / 拉丁名..."
                    className="w-full rounded-lg border border-[#232A35] bg-[#090B0E] py-2 pr-3 pl-9 text-sm text-[#F3F5F8] placeholder-[#647084] focus:border-[#C8F542] focus:outline-none"
                  />
                </div>
                <select
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value as 'ALL' | MuscleRegion)}
                  aria-label="按部位筛选"
                  className="rounded-lg border border-[#232A35] bg-[#090B0E] px-3 py-2 text-sm text-[#F3F5F8] focus:border-[#C8F542] focus:outline-none"
                >
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      部位：{REGION_ZH[r]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-3 grid max-h-[220px] grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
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
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
