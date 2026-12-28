import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, BookOpen, Cloud, CloudOff, RefreshCw, Settings2, Utensils } from 'lucide-react';
import { AnatomyLab } from './components/anatomy/AnatomyLab';
import { NutritionLab } from './components/nutrition/NutritionLab';
import { SettingsModal } from './components/settings/SettingsModal';
import { WorkoutTracker } from './components/workout/WorkoutTracker';
import {
  pullStateFromGist,
  pushStateToGist,
  smartSyncWithGist,
} from './services/gistSync';
import {
  clearAllUserData,
  createBackupPayload,
  downloadJsonFile,
  loadInitialState,
  loadSyncConfig,
  parseBackupPayload,
  resetToSeedState,
  saveFullState,
  saveKey,
  saveSyncConfig,
  type PersistedState,
} from './services/storage';
import type {
  FlashcardProgress,
  MacroProfile,
  MealPlan,
  SyncConfig,
  TtsConfig,
  WorkoutSession,
} from './types';

type MainTab = 'workout' | 'anatomy' | 'nutrition';
type SyncBadgeState = 'idle' | 'syncing' | 'synced' | 'pending' | 'error';

export const App: React.FC = () => {
  const initial = useState(() => loadInitialState())[0];
  const initialSync = useState(() => loadSyncConfig())[0];

  const [activeTab, setActiveTab] = useState<MainTab>('workout');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [workouts, setWorkouts] = useState<WorkoutSession[]>(initial.workouts);
  const [mealPlans, setMealPlans] = useState<MealPlan[]>(initial.mealPlans);
  const [macroProfile, setMacroProfile] = useState<MacroProfile>(initial.macroProfile);
  const [flashcardProgress, setFlashcardProgress] = useState<FlashcardProgress>(
    initial.flashcardProgress
  );
  const [ttsConfig, setTtsConfig] = useState<TtsConfig>(initial.ttsConfig);
  const [updatedAt, setUpdatedAt] = useState<number>(initial.updatedAt);

  const [syncConfig, setSyncConfig] = useState<SyncConfig>(initialSync);
  const [syncState, setSyncState] = useState<SyncBadgeState>(
    initialSync.enabled && initialSync.lastSyncedAt ? 'synced' : 'idle'
  );

  // Refs to avoid stale closures during debounced auto-sync
  const stateRef = useRef<PersistedState>({
    workouts,
    mealPlans,
    macroProfile,
    flashcardProgress,
    ttsConfig,
    updatedAt,
  });
  stateRef.current = {
    workouts,
    mealPlans,
    macroProfile,
    flashcardProgress,
    ttsConfig,
    updatedAt,
  };

  const syncConfigRef = useRef<SyncConfig>(syncConfig);
  syncConfigRef.current = syncConfig;

  const pushTimerRef = useRef<number | null>(null);
  const dirtyForPushRef = useRef(false);

  const applyPersistedState = useCallback((next: PersistedState) => {
    saveFullState(next);
    setWorkouts(next.workouts);
    setMealPlans(next.mealPlans);
    setMacroProfile(next.macroProfile);
    setFlashcardProgress(next.flashcardProgress);
    setTtsConfig(next.ttsConfig);
    setUpdatedAt(next.updatedAt);
  }, []);

  const updateSyncConfig = useCallback((next: SyncConfig) => {
    setSyncConfig(next);
    saveSyncConfig(next);
  }, []);

  const executePush = useCallback(async (): Promise<string> => {
    const cfg = syncConfigRef.current;
    setSyncState('syncing');
    try {
      const res = await pushStateToGist(cfg, stateRef.current);
      dirtyForPushRef.current = false;
      updateSyncConfig({
        ...cfg,
        enabled: true,
        gistId: res.gistId,
        lastSyncedAt: res.syncedAt,
      });
      setSyncState('synced');
      return `已推送本机数据至私有 Gist (${res.gistId.slice(0, 8)}...)`;
    } catch (err) {
      setSyncState('error');
      throw err;
    }
  }, [updateSyncConfig]);

  const executePull = useCallback(async (): Promise<string> => {
    const cfg = syncConfigRef.current;
    setSyncState('syncing');
    try {
      const res = await pullStateFromGist(cfg);
      if (!res) {
        setSyncState('idle');
        throw new Error('云端尚未创建 MuscleLab 同步文件，请先点击「推送云端」初始化。');
      }
      dirtyForPushRef.current = false;
      applyPersistedState(res.state);
      updateSyncConfig({
        ...cfg,
        enabled: true,
        gistId: res.gistId,
        lastSyncedAt: res.syncedAt,
      });
      setSyncState('synced');
      return `已从私有 Gist 拉取最新数据 (${res.gistId.slice(0, 8)}...)`;
    } catch (err) {
      setSyncState('error');
      throw err;
    }
  }, [applyPersistedState, updateSyncConfig]);

  const executeSmartSync = useCallback(async (): Promise<string> => {
    const cfg = syncConfigRef.current;
    setSyncState('syncing');
    try {
      const res = await smartSyncWithGist(cfg, stateRef.current);
      dirtyForPushRef.current = false;
      if (res.action === 'pulled' && res.state) {
        applyPersistedState(res.state);
      }
      updateSyncConfig({
        ...cfg,
        enabled: true,
        gistId: res.gistId,
        lastSyncedAt: res.syncedAt,
      });
      setSyncState('synced');
      if (res.action === 'pulled') return '云端数据较新，已自动拉取并更新本机。';
      if (res.action === 'pushed') return '本机数据较新，已自动推送到云端私有 Gist。';
      return '本机与云端数据已完全一致。';
    } catch (err) {
      setSyncState('error');
      throw err;
    }
  }, [applyPersistedState, updateSyncConfig]);

  const scheduleAutoPush = useCallback(() => {
    const cfg = syncConfigRef.current;
    if (!cfg.enabled || !cfg.autoSync || !cfg.githubToken.trim()) return;
    dirtyForPushRef.current = true;
    setSyncState('pending');
    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    pushTimerRef.current = window.setTimeout(() => {
      if (!navigator.onLine) return;
      void executePush().catch(() => {
        // Error state already reflected in header badge
      });
    }, 2500);
  }, [executePush]);

  // Auto-sync on startup & when browser comes back online
  useEffect(() => {
    const cfg = syncConfigRef.current;
    if (cfg.enabled && cfg.autoSync && cfg.githubToken.trim() && navigator.onLine) {
      void executeSmartSync().catch(() => {
        // Silent failure on startup; badge shows error
      });
    }

    const handleOnline = () => {
      const latestCfg = syncConfigRef.current;
      if (!latestCfg.enabled || !latestCfg.autoSync || !latestCfg.githubToken.trim()) return;
      if (dirtyForPushRef.current) {
        void executePush().catch(() => {});
      } else {
        void executeSmartSync().catch(() => {});
      }
    };

    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
      if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    };
  }, [executePush, executeSmartSync]);

  const touchUpdatedAt = () => {
    const now = Date.now();
    setUpdatedAt(now);
    saveKey('updatedAt', now);
    scheduleAutoPush();
  };

  const updateWorkouts = (next: WorkoutSession[]) => {
    setWorkouts(next);
    saveKey('workouts', next);
    touchUpdatedAt();
  };

  const updateMealPlans = (next: MealPlan[]) => {
    setMealPlans(next);
    saveKey('mealPlans', next);
    touchUpdatedAt();
  };

  const updateMacroProfile = (next: MacroProfile) => {
    setMacroProfile(next);
    saveKey('macroProfile', next);
    touchUpdatedAt();
  };

  const updateFlashcardProgress = (next: FlashcardProgress) => {
    setFlashcardProgress(next);
    saveKey('flashcardProgress', next);
    touchUpdatedAt();
  };

  const updateTtsConfig = (next: TtsConfig) => {
    setTtsConfig(next);
    saveKey('ttsConfig', next);
  };

  const handleExportBackup = () => {
    const payload = createBackupPayload(stateRef.current);
    const dateTag = new Date().toISOString().slice(0, 10);
    downloadJsonFile(`musclelab_backup_${dateTag}.json`, payload);
  };

  const handleImportBackup = (jsonText: string) => {
    const restored = parseBackupPayload(jsonText);
    applyPersistedState({ ...restored, updatedAt: Date.now() });
    scheduleAutoPush();
  };

  const handleResetSeed = () => {
    const seed = resetToSeedState();
    applyPersistedState(seed);
    scheduleAutoPush();
  };

  const handleClearAll = () => {
    const empty = clearAllUserData();
    applyPersistedState(empty);
    scheduleAutoPush();
  };

  const navItems: Array<{ id: MainTab; label: string; icon: React.ReactNode }> = [
    { id: 'workout', label: '容量与训练', icon: <Activity className="h-4 w-4" /> },
    { id: 'anatomy', label: '肌群图谱', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'nutrition', label: '饮食与备餐', icon: <Utensils className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-dvh bg-[#090B0E] text-[#F3F5F8]">
      {/* Compact Single-Line Top Bar with iOS safe-area top inset */}
      <header className="pt-safe sticky top-0 z-30 border-b border-[#1E2530] bg-[#090B0E]/95 backdrop-blur-md">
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

          <div className="flex items-center gap-2">
            {syncConfig.enabled && syncConfig.githubToken.trim() && (
              <button
                type="button"
                onClick={() => void executeSmartSync().catch(() => {})}
                disabled={syncState === 'syncing'}
                title="点击立即执行云端智能同步"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  syncState === 'error'
                    ? 'border-[#3C1618] bg-[#241012] text-[#F87171]'
                    : syncState === 'synced'
                    ? 'border-[#1E3A2A] bg-[#102318] text-[#4ADE80]'
                    : 'border-[#232A35] bg-[#11151B] text-[#CBD5E1] hover:border-[#C8F542]'
                }`}
              >
                {syncState === 'syncing' ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : syncState === 'error' ? (
                  <CloudOff className="h-3.5 w-3.5" />
                ) : (
                  <Cloud className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">
                  {syncState === 'syncing'
                    ? '同步中'
                    : syncState === 'synced'
                    ? '已同步'
                    : syncState === 'pending'
                    ? '待同步'
                    : syncState === 'error'
                    ? '同步失败'
                    : '云同步'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#232A35] bg-[#11151B] px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] transition-colors hover:border-[#C8F542] hover:text-[#C8F542]"
            >
              <Settings2 className="h-4 w-4" />
              <span>设置 / 同步</span>
            </button>
          </div>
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

      {/* One-Handed Mobile Bottom Navigation with iOS safe-area bottom inset */}
      <nav
        className="pb-safe fixed right-0 bottom-0 left-0 z-30 border-t border-[#1E2530] bg-[#0D1016]/95 backdrop-blur-md md:hidden"
        aria-label="移动端底部导航"
      >
        <div className="grid grid-cols-4">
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
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="relative flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-semibold text-[#939EAE] transition-colors hover:text-[#F3F5F8]"
          >
            <span className="relative">
              <Settings2 className="h-4 w-4" />
              {syncConfig.enabled && syncConfig.githubToken.trim() && (
                <span
                  className={`absolute -top-0.5 -right-1 h-2 w-2 rounded-full ${
                    syncState === 'error'
                      ? 'bg-[#EF4444]'
                      : syncState === 'synced'
                      ? 'bg-[#4ADE80]'
                      : 'bg-[#FBBF24]'
                  }`}
                />
              )}
            </span>
            <span>设置/同步</span>
          </button>
        </div>
      </nav>

      <SettingsModal
        open={settingsOpen}
        ttsConfig={ttsConfig}
        syncConfig={syncConfig}
        syncBusy={syncState === 'syncing'}
        onClose={() => setSettingsOpen(false)}
        onChangeTtsConfig={updateTtsConfig}
        onChangeSyncConfig={updateSyncConfig}
        onSyncSmart={executeSmartSync}
        onSyncPull={executePull}
        onSyncPush={executePush}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onResetSeed={handleResetSeed}
        onClearAll={handleClearAll}
      />
    </div>
  );
};

export default App;
