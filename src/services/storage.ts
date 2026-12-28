import type {
  FlashcardProgress,
  MacroProfile,
  MealPlan,
  MuscleLabBackup,
  SyncConfig,
  TtsConfig,
  WorkoutSession,
} from '../types';
import {
  createSeedWorkouts,
  DEFAULT_FLASHCARD_PROGRESS,
  DEFAULT_MACRO_PROFILE,
  DEFAULT_SYNC_CONFIG,
  DEFAULT_TTS_CONFIG,
  SEED_MEAL_PLANS,
} from '../data/seedData';

const LS_PREFIX = 'musclelab_v1_';
const IDB_NAME = 'MuscleLabDB';
const IDB_STORE = 'kv';

export interface PersistedState {
  workouts: WorkoutSession[];
  mealPlans: MealPlan[];
  macroProfile: MacroProfile;
  flashcardProgress: FlashcardProgress;
  ttsConfig: TtsConfig;
  updatedAt: number;
}

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function readLs<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(LS_PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLs(key: string, value: unknown): void {
  try {
    localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
  } catch {
    // Ignore quota errors; IndexedDB mirror still runs
  }
  void idbSet(key, value);
}

export function loadSyncConfig(): SyncConfig {
  return readLs<SyncConfig>('syncConfig', DEFAULT_SYNC_CONFIG);
}

export function saveSyncConfig(config: SyncConfig): void {
  writeLs('syncConfig', config);
}

export function loadInitialState(): PersistedState {
  const initialized = localStorage.getItem(LS_PREFIX + 'initialized');
  if (!initialized) {
    const seed: PersistedState = {
      workouts: createSeedWorkouts(),
      mealPlans: SEED_MEAL_PLANS,
      macroProfile: DEFAULT_MACRO_PROFILE,
      flashcardProgress: DEFAULT_FLASHCARD_PROGRESS,
      ttsConfig: DEFAULT_TTS_CONFIG,
      updatedAt: 0, // Seed data starts at 0 so cloud data always wins on a fresh device
    };
    saveFullState(seed);
    localStorage.setItem(LS_PREFIX + 'initialized', '1');
    return seed;
  }

  return {
    workouts: readLs<WorkoutSession[]>('workouts', []),
    mealPlans: readLs<MealPlan[]>('mealPlans', SEED_MEAL_PLANS),
    macroProfile: readLs<MacroProfile>('macroProfile', DEFAULT_MACRO_PROFILE),
    flashcardProgress: readLs<FlashcardProgress>('flashcardProgress', DEFAULT_FLASHCARD_PROGRESS),
    ttsConfig: readLs<TtsConfig>('ttsConfig', DEFAULT_TTS_CONFIG),
    updatedAt: readLs<number>('updatedAt', 0),
  };
}

export function saveKey<K extends keyof PersistedState>(key: K, value: PersistedState[K]): void {
  writeLs(key, value);
}

export function saveFullState(state: PersistedState): void {
  writeLs('workouts', state.workouts);
  writeLs('mealPlans', state.mealPlans);
  writeLs('macroProfile', state.macroProfile);
  writeLs('flashcardProgress', state.flashcardProgress);
  writeLs('ttsConfig', state.ttsConfig);
  writeLs('updatedAt', state.updatedAt);
}

export function resetToSeedState(): PersistedState {
  const seed: PersistedState = {
    workouts: createSeedWorkouts(),
    mealPlans: SEED_MEAL_PLANS,
    macroProfile: DEFAULT_MACRO_PROFILE,
    flashcardProgress: DEFAULT_FLASHCARD_PROGRESS,
    ttsConfig: readLs<TtsConfig>('ttsConfig', DEFAULT_TTS_CONFIG),
    updatedAt: Date.now(),
  };
  saveFullState(seed);
  localStorage.setItem(LS_PREFIX + 'initialized', '1');
  return seed;
}

export function clearAllUserData(): PersistedState {
  const empty: PersistedState = {
    workouts: [],
    mealPlans: [],
    macroProfile: DEFAULT_MACRO_PROFILE,
    flashcardProgress: DEFAULT_FLASHCARD_PROGRESS,
    ttsConfig: readLs<TtsConfig>('ttsConfig', DEFAULT_TTS_CONFIG),
    updatedAt: Date.now(),
  };
  saveFullState(empty);
  localStorage.setItem(LS_PREFIX + 'initialized', '1');
  return empty;
}

export function createBackupPayload(state: PersistedState): MuscleLabBackup {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    updatedAt: state.updatedAt || Date.now(),
    workouts: state.workouts,
    mealPlans: state.mealPlans,
    macroProfile: state.macroProfile,
    flashcardProgress: state.flashcardProgress,
    ttsConfig: {
      ...state.ttsConfig,
      azureKey: '', // Do not leak API keys in plain backup exports or cloud sync
    },
  };
}

export function parseBackupPayload(jsonStr: string): PersistedState {
  const parsed = JSON.parse(jsonStr) as Partial<MuscleLabBackup>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('JSON 格式无效');
  }
  if (!Array.isArray(parsed.workouts) || !Array.isArray(parsed.mealPlans)) {
    throw new Error('缺少必需的 workouts 或 mealPlans 字段');
  }
  const existingTts = readLs<TtsConfig>('ttsConfig', DEFAULT_TTS_CONFIG);
  return {
    workouts: parsed.workouts,
    mealPlans: parsed.mealPlans,
    macroProfile: parsed.macroProfile ?? DEFAULT_MACRO_PROFILE,
    flashcardProgress: parsed.flashcardProgress ?? DEFAULT_FLASHCARD_PROGRESS,
    ttsConfig: parsed.ttsConfig
      ? {
          ...parsed.ttsConfig,
          azureKey: parsed.ttsConfig.azureKey || existingTts.azureKey,
        }
      : existingTts,
    updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
  };
}

export function downloadJsonFile(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
