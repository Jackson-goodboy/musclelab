export type BodyView = 'front' | 'back';

export type MuscleRegion =
  | 'Chest'
  | 'Shoulders'
  | 'Back'
  | 'Arms'
  | 'Core'
  | 'Glutes'
  | 'Legs';

export interface WeeklyVolumeTarget {
  min: number;
  optimalMin: number;
  optimalMax: number;
  max: number;
}

export interface Muscle {
  id: string;
  nameZh: string;
  nameEn: string;
  latinName: string;
  ipa: string;
  region: MuscleRegion;
  view: BodyView;
  functions: string[];
  commonMistakes: string[];
  compoundExercises: string[];
  isolationExercises: string[];
  weeklyVolumeTarget: WeeklyVolumeTarget;
}

export type JointRole = 'mobility' | 'stability';

export interface Joint {
  id: string;
  nameZh: string;
  nameEn: string;
  latinName: string;
  jointType: string;
  role: JointRole;
  degreesOfFreedom: number;
  movements: string[];
  primaryMuscles: string[];
  trainingSignificance: string;
  injuryRisks: string[];
  prehabDrills: string[];
}

export type EquipmentType = 'barbell' | 'dumbbell' | 'cable' | 'machine' | 'bodyweight';
export type ExerciseType = 'compound' | 'isolation';

export interface Exercise {
  id: string;
  nameZh: string;
  nameEn: string;
  equipment: EquipmentType;
  type: ExerciseType;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  cues: string[];
}

export interface WorkoutSet {
  id: string;
  weightKg: number;
  reps: number;
  rir: number;
  completed: boolean;
}

export interface WorkoutExerciseLog {
  id: string;
  exerciseId: string;
  sets: WorkoutSet[];
}

export interface WorkoutSession {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  notes?: string;
  createdAt: number;
  exercises: WorkoutExerciseLog[];
}

export type VolumeStatus = 'untrained' | 'low' | 'optimal' | 'overload' | 'recovering';

export interface MuscleVolumeMetric {
  muscleId: string;
  effectiveSets: number;
  directSets: number;
  indirectSets: number;
  lastTrainedDaysAgo: number | null;
  status: VolumeStatus;
}

export type FoodCategory = 'protein' | 'carb' | 'fat' | 'veggie' | 'dairy';
export type FoodState = 'raw' | 'cooked';

export interface FoodItem {
  id: string;
  nameZh: string;
  nameEn: string;
  category: FoodCategory;
  /** Nutrition per 100g in defaultState */
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  defaultState: FoodState;
  /** Cooked weight divided by raw weight. E.g. raw rice 100g -> cooked 250g => 2.5; raw chicken 100g -> cooked 75g => 0.75 */
  rawToCookedRatio: number;
}

export interface MealIngredient {
  id: string;
  foodId: string;
  grams: number;
  state: FoodState;
}

export interface MealPlan {
  id: string;
  name: string;
  goalTag: 'bulk' | 'maintain' | 'cut';
  servings: number;
  notes?: string;
  items: MealIngredient[];
}

export interface MacroProfile {
  gender: 'male' | 'female';
  age: number;
  heightCm: number;
  weightKg: number;
  activityFactor: number;
  goal: 'bulk' | 'maintain' | 'cut';
  proteinPerKg: number;
  fatRatio: number; // fraction of total calories, e.g. 0.25
}

export type QuizMode = 'visual_to_en' | 'exercise_to_muscle' | 'function_to_muscle';

export interface FlashcardProgress {
  currentStreak: number;
  bestStreak: number;
  totalAnswered: number;
  totalCorrect: number;
  wrongQueue: string[]; // muscle IDs
}

export type TtsProvider = 'builtin' | 'none' | 'azure' | 'edge' | 'browser';

export interface TtsConfig {
  provider: TtsProvider;
  azureKey: string;
  azureRegion: string;
  azureVoice: string;
  edgeEndpoint: string;
  allowBrowserFallback: boolean;
}

export interface SyncConfig {
  enabled: boolean;
  githubToken: string;
  gistId: string;
  autoSync: boolean;
  lastSyncedAt: string | null;
}

export interface MuscleLabBackup {
  version: number;
  exportedAt: string;
  updatedAt?: number;
  workouts: WorkoutSession[];
  mealPlans: MealPlan[];
  macroProfile: MacroProfile;
  flashcardProgress: FlashcardProgress;
  ttsConfig: TtsConfig;
}
