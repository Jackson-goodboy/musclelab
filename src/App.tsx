import React, { useState } from 'react';
import { Activity, BookOpen, Settings2, Utensils } from 'lucide-react';
import { AnatomyLab } from './components/anatomy/AnatomyLab';
import { NutritionLab } from './components/nutrition/NutritionLab';
import { SettingsModal } from './components/settings/SettingsModal';
import { WorkoutTracker } from './components/workout/WorkoutTracker';
import {
  clearAllUserData,
  createBackupPayload,
  downloadJsonFile,
  loadInitialState,
  parseBackupPayload,
  resetToSeedState,
  saveFullState,
  saveKey,
} from './services/storage';
import type {
  FlashcardProgress,
  MacroProfile,
  MealPlan,
  TtsConfig,
  WorkoutSession,
} from './types';

type MainTab = 'workout' | 'anatomy' | 'nutrition';

export const App: React.FC = () => {
  const initial = useState(() => loadInitialState())[0];

  const [activeTab, setActiveTab] = useState<MainTab>('workout');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [workouts, setWorkouts] = useState<WorkoutSession[]>(initial.workouts);
  const [mealPlans, setMealPlans] = useState<MealPlan[]>(initial.mealPlans);
  const [macroProfile, setMacroProfile] = useState<MacroProfile>(initial.macroProfile);
  const [flashcardProgress, setFlashcardProgress] = useState<FlashcardProgress>(
    initial.flashcardProgress
  );
  const [ttsConfig, setTtsConfig] = useState<TtsConfig>(initial.ttsConfig);

  const updateWorkouts = (next: WorkoutSession[]) => {
    setWorkouts(next);
    saveKey('workouts', next);
  };

  const updateMealPlans = (next: MealPlan[]) => {
    setMealPlans(next);
    saveKey('mealPlans', next);
  };

  const updateMacroProfile = (next: MacroProfile) => {
    setMacroProfile(next);
    saveKey('macroProfile', next);
  };

  const updateFlashcardProgress = (next: FlashcardProgress) => {
    setFlashcardProgress(next);
    saveKey('flashcardProgress', next);
  };

  const updateTtsConfig = (next: TtsConfig) => {
    setTtsConfig(next);
    saveKey('ttsConfig', next);
  };

  const handleExportBackup = () => {
    const payload = createBackupPayload({
      workouts,
      mealPlans,
      macroProfile,
      flashcardProgress,
      ttsConfig,
    });
    const dateTag = new Date().toISOString().slice(0, 10);
    downloadJsonFile(`musclelab_backup_${dateTag}.json`, payload);
  };

  const handleImportBackup = (jsonText: string) => {
    const restored = parseBackupPayload(jsonText);
    saveFullState(restored);
    setWorkouts(restored.workouts);
    setMealPlans(restored.mealPlans);
    setMacroProfile(restored.macroProfile);
    setFlashcardProgress(restored.flashcardProgress);
    setTtsConfig(restored.ttsConfig);
  };

  const handleResetSeed = () => {
    const seed = resetToSeedState();
    setWorkouts(seed.workouts);
    setMealPlans(seed.mealPlans);
    setMacroProfile(seed.macroProfile);
    setFlashcardProgress(seed.flashcardProgress);
  };

  const handleClearAll = () => {
    const empty = clearAllUserData();
    setWorkouts(empty.workouts);
    setMealPlans(empty.mealPlans);
    setMacroProfile(empty.macroProfile);
    setFlashcardProgress(empty.flashcardProgress);
  };

  const navItems: Array<{ id: MainTab; label: string; icon: React.ReactNode }> = [
    { id: 'workout', label: '容量与训练', icon: <Activity className="h-4 w-4" /> },
    { id: 'anatomy', label: '肌群图谱', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'nutrition', label: '饮食与备餐', icon: <Utensils className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-dvh bg-[#090B0E] text-[#F3F5F8]">
      {/* Compact Single-Line Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#1E2530] bg-[#090B0E]/92 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#C8F542] text-sm font-black text-[#090B0E]">
              M
            </div>
            <span className="text-base font-extrabold tracking-tight text-[#F3F5F8]">
              MuscleLab
            </span>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="主导航">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-[#171C24] text-[#C8F542]'
                      : 'text-[#939EAE] hover:text-[#F3F5F8]'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#232A35] bg-[#11151B] px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] transition-colors hover:border-[#C8F542] hover:text-[#C8F542]"
          >
            <Settings2 className="h-4 w-4" />
            <span>设置 / 备份</span>
          </button>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="mx-auto max-w-7xl px-4 pt-5 pb-24 sm:px-6 md:pb-10">
        {activeTab === 'workout' && (
          <WorkoutTracker workouts={workouts} onChangeWorkouts={updateWorkouts} />
        )}
        {activeTab === 'anatomy' && (
          <AnatomyLab
            ttsConfig={ttsConfig}
            flashcardProgress={flashcardProgress}
            onUpdateFlashcardProgress={updateFlashcardProgress}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}
        {activeTab === 'nutrition' && (
          <NutritionLab
            macroProfile={macroProfile}
            mealPlans={mealPlans}
            onChangeMacroProfile={updateMacroProfile}
            onChangeMealPlans={updateMealPlans}
          />
        )}
      </main>

      {/* One-Handed Mobile Bottom Navigation */}
      <nav
        className="fixed right-0 bottom-0 left-0 z-30 border-t border-[#1E2530] bg-[#0D1016]/95 backdrop-blur-md md:hidden"
        aria-label="移动端底部导航"
      >
        <div className="grid grid-cols-3">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-semibold transition-colors ${
                  active ? 'text-[#C8F542]' : 'text-[#939EAE]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <SettingsModal
        open={settingsOpen}
        ttsConfig={ttsConfig}
        onClose={() => setSettingsOpen(false)}
        onChangeTtsConfig={updateTtsConfig}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onResetSeed={handleResetSeed}
        onClearAll={handleClearAll}
      />
    </div>
  );
};

export default App;
