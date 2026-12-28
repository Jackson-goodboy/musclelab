import React, { useMemo, useState } from 'react';
import { CheckCircle2, Flame, RotateCcw, Volume2, XCircle } from 'lucide-react';
import { EXERCISES } from '../../data/exercises';
import { MUSCLES, MUSCLE_MAP } from '../../data/muscles';
import { speakAnatomyTerm } from '../../services/ttsService';
import type { FlashcardProgress, QuizMode, TtsConfig } from '../../types';
import { BodyMapSvg } from './BodyMapSvg';

interface FlashcardQuizProps {
  progress: FlashcardProgress;
  ttsConfig: TtsConfig;
  onUpdateProgress: (next: FlashcardProgress) => void;
}

interface QuizQuestion {
  targetMuscleId: string;
  promptTitle: string;
  promptSub?: string;
  options: Array<{ id: string; label: string; sub?: string }>;
  correctOptionId: string;
  showBodyMap: boolean;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateQuestion(mode: QuizMode, reviewOnly: boolean, wrongQueue: string[]): QuizQuestion {
  const pool =
    reviewOnly && wrongQueue.length > 0
      ? MUSCLES.filter((m) => wrongQueue.includes(m.id))
      : MUSCLES;

  if (mode === 'exercise_to_muscle') {
    const candidateExercises = reviewOnly && wrongQueue.length > 0
      ? EXERCISES.filter((ex) => ex.primaryMuscles.some((m) => wrongQueue.includes(m)))
      : EXERCISES;
    const validPool = candidateExercises.length > 0 ? candidateExercises : EXERCISES;
    const ex = validPool[Math.floor(Math.random() * validPool.length)];
    const targetMuscleId = ex.primaryMuscles[0];
    const targetMuscle = MUSCLE_MAP[targetMuscleId];

    const distractors = shuffle(
      MUSCLES.filter((m) => !ex.primaryMuscles.includes(m.id))
    ).slice(0, 3);

    const options = shuffle([targetMuscle, ...distractors]).map((m) => ({
      id: m.id,
      label: m.nameZh,
      sub: m.nameEn,
    }));

    return {
      targetMuscleId,
      promptTitle: ex.nameZh,
      promptSub: `${ex.nameEn} · 请选出该动作的主发力肌群`,
      options,
      correctOptionId: targetMuscleId,
      showBodyMap: false,
    };
  }

  const target = pool[Math.floor(Math.random() * pool.length)] ?? MUSCLES[0];
  const distractors = shuffle(
    MUSCLES.filter((m) => m.id !== target.id && (mode === 'visual_to_en' ? m.view === target.view : true))
  ).slice(0, 3);

  if (mode === 'visual_to_en') {
    const options = shuffle([target, ...distractors]).map((m) => ({
      id: m.id,
      label: m.nameEn,
      sub: m.latinName,
    }));
    return {
      targetMuscleId: target.id,
      promptTitle: '识别高亮肌群的英文名',
      promptSub: '观察左侧人体图中的高亮区域，选择正确英文解剖名称',
      options,
      correctOptionId: target.id,
      showBodyMap: true,
    };
  }

  // function_to_muscle
  const fnText = target.functions.join(' / ');
  const options = shuffle([target, ...distractors]).map((m) => ({
    id: m.id,
    label: m.nameZh,
    sub: m.nameEn,
  }));
  return {
    targetMuscleId: target.id,
    promptTitle: fnText,
    promptSub: '根据上述关节动作与核心功能，反推目标肌群',
    options,
    correctOptionId: target.id,
    showBodyMap: false,
  };
}

export const FlashcardQuiz: React.FC<FlashcardQuizProps> = ({
  progress,
  ttsConfig,
  onUpdateProgress,
}) => {
  const [mode, setMode] = useState<QuizMode>('visual_to_en');
  const [reviewOnly, setReviewOnly] = useState(false);
  const [questionSeed, setQuestionSeed] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  const question = useMemo(
    () => generateQuestion(mode, reviewOnly, progress.wrongQueue),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, reviewOnly, questionSeed]
  );

  const targetMuscle = MUSCLE_MAP[question.targetMuscleId];

  const handleSelectOption = (optionId: string) => {
    if (selectedOption !== null) return;
    setSelectedOption(optionId);

    const isCorrect = optionId === question.correctOptionId;
    const nextStreak = isCorrect ? progress.currentStreak + 1 : 0;
    const nextBest = Math.max(progress.bestStreak, nextStreak);
    const nextWrongQueue = isCorrect
      ? progress.wrongQueue.filter((id) => id !== question.targetMuscleId)
      : Array.from(new Set([...progress.wrongQueue, question.targetMuscleId]));

    onUpdateProgress({
      currentStreak: nextStreak,
      bestStreak: nextBest,
      totalAnswered: progress.totalAnswered + 1,
      totalCorrect: progress.totalCorrect + (isCorrect ? 1 : 0),
      wrongQueue: nextWrongQueue,
    });
  };

  const handleNext = () => {
    setSelectedOption(null);
    setQuestionSeed((s) => s + 1);
  };

  const handleModeChange = (nextMode: QuizMode) => {
    setMode(nextMode);
    setSelectedOption(null);
    setQuestionSeed((s) => s + 1);
  };

  const accuracy =
    progress.totalAnswered > 0
      ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100)
      : 0;

  return (
    <div className="space-y-4">
      {/* Mode selector + Stats bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#232A35] bg-[#11151B] p-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#090B0E] p-1">
          {(
            [
              ['visual_to_en', '看图选英文'],
              ['exercise_to_muscle', '看动作选主肌群'],
              ['function_to_muscle', '看功能反推'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => handleModeChange(id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === id
                  ? 'bg-[#C8F542] text-[#090B0E]'
                  : 'text-[#939EAE] hover:text-[#F3F5F8]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
          <div className="flex items-center gap-1.5 text-[#F3F5F8]">
            <Flame className="h-4 w-4 text-[#C8F542]" />
            <span>连对 {progress.currentStreak}</span>
            <span className="text-[#647084]">(最高 {progress.bestStreak})</span>
          </div>
          <div className="text-[#939EAE]">正确率 {accuracy}%</div>
          <label className="flex cursor-pointer items-center gap-2 text-[#F3F5F8]">
            <input
              type="checkbox"
              checked={reviewOnly}
              disabled={progress.wrongQueue.length === 0}
              onChange={(e) => {
                setReviewOnly(e.target.checked);
                setSelectedOption(null);
                setQuestionSeed((s) => s + 1);
              }}
              className="h-3.5 w-3.5 accent-[#C8F542]"
            />
            <span>
              仅复习错题 ({progress.wrongQueue.length})
            </span>
          </label>
        </div>
      </div>

      {/* Quiz Card */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {question.showBodyMap && targetMuscle && (
          <div className="lg:col-span-5">
            <BodyMapSvg
              view={targetMuscle.view}
              mode="quiz"
              highlightOnlyMuscleId={targetMuscle.id}
              compact
            />
          </div>
        )}

        <div
          className={`${
            question.showBodyMap ? 'lg:col-span-7' : 'lg:col-span-12'
          } flex flex-col justify-between rounded-xl border border-[#232A35] bg-[#11151B] p-5`}
        >
          <div>
            <h3 className="text-lg font-semibold text-[#F3F5F8]">{question.promptTitle}</h3>
            {question.promptSub && (
              <p className="mt-1 text-sm text-[#939EAE]">{question.promptSub}</p>
            )}

            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {question.options.map((opt) => {
                const isChosen = selectedOption === opt.id;
                const isRight = opt.id === question.correctOptionId;
                let borderStyle = 'border-[#232A35] bg-[#171C24] hover:border-[#3D4B61]';
                if (selectedOption !== null) {
                  if (isRight) {
                    borderStyle = 'border-[#22C55E] bg-[#133522]';
                  } else if (isChosen) {
                    borderStyle = 'border-[#EF4444] bg-[#3C1618]';
                  } else {
                    borderStyle = 'border-[#1E2530] bg-[#11151B] opacity-55';
                  }
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectOption(opt.id)}
                    className={`flex flex-col items-start rounded-lg border px-4 py-3 text-left transition-colors ${borderStyle}`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F3F5F8]">{opt.label}</span>
                      {selectedOption !== null && isRight && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4ADE80]" />
                      )}
                      {selectedOption !== null && isChosen && !isRight && (
                        <XCircle className="h-4 w-4 shrink-0 text-[#F87171]" />
                      )}
                    </div>
                    {opt.sub && <span className="mt-0.5 text-xs text-[#939EAE]">{opt.sub}</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {selectedOption !== null && targetMuscle && (
            <div className="mt-5 flex flex-col gap-3 border-t border-[#232A35] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm">
                <span className="font-semibold text-[#F3F5F8]">
                  {targetMuscle.nameZh} · {targetMuscle.nameEn}
                </span>
                <div className="mt-0.5 text-xs text-[#939EAE]">
                  {targetMuscle.latinName} · {targetMuscle.ipa}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void speakAnatomyTerm(targetMuscle.nameEn, ttsConfig, targetMuscle.id)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#333D4D] bg-[#171C24] px-3 py-2 text-xs font-semibold text-[#F3F5F8] hover:border-[#C8F542] hover:text-[#C8F542]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  听发音
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#C8F542] px-4 py-2 text-sm font-semibold text-[#090B0E] transition-opacity hover:opacity-90"
                >
                  下一题
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Wrong Queue Preview */}
      {progress.wrongQueue.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#232A35] bg-[#11151B] px-4 py-3">
          <div className="text-xs text-[#939EAE]">
            <span className="font-medium text-[#F3F5F8]">待复习错题队列：</span>
            {progress.wrongQueue.map((id) => MUSCLE_MAP[id]?.nameZh ?? id).join('、')}
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateProgress({
                ...progress,
                wrongQueue: [],
              })
            }
            className="inline-flex items-center gap-1 text-xs text-[#939EAE] hover:text-[#F3F5F8]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            清空错题
          </button>
        </div>
      )}
    </div>
  );
};
