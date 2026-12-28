import type {
  FlashcardProgress,
  MacroProfile,
  MealPlan,
  SyncConfig,
  TtsConfig,
  WorkoutSession,
} from '../types';

function daysAgoDateStr(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function makeSets(
  prefix: string,
  specs: Array<[number, number, number]>
) {
  return specs.map(([weightKg, reps, rir], idx) => ({
    id: `${prefix}_s${idx + 1}`,
    weightKg,
    reps,
    rir,
    completed: true,
  }));
}

export function createSeedWorkouts(): WorkoutSession[] {
  const now = Date.now();
  const dayMs = 86400 * 1000;

  return [
    // ==================== THIS WEEK (Days 0-6) ====================
    {
      id: 'seed_w1',
      date: daysAgoDateStr(0),
      title: 'Push A · 上胸与肩三头',
      notes: '今日卧推状态极佳，上斜推胸锁定稳',
      createdAt: now - 3600 * 1000 * 4,
      exercises: [
        {
          id: 'seed_w1_e1',
          exerciseId: 'barbell_bench_press',
          sets: makeSets('w1e1', [
            [85, 8, 2],
            [90, 6, 1],
            [90, 6, 1],
            [85, 8, 1],
          ]),
        },
        {
          id: 'seed_w1_e2',
          exerciseId: 'incline_db_press',
          sets: makeSets('w1e2', [
            [32, 10, 2],
            [34, 9, 1],
            [34, 8, 1],
            [32, 10, 1],
          ]),
        },
        {
          id: 'seed_w1_e3',
          exerciseId: 'pec_deck_fly',
          sets: makeSets('w1e3', [
            [65, 12, 1],
            [65, 12, 1],
            [65, 11, 0],
          ]),
        },
        {
          id: 'seed_w1_e4',
          exerciseId: 'cable_lateral_raise',
          sets: makeSets('w1e4', [
            [12.5, 15, 1],
            [12.5, 14, 1],
            [12.5, 13, 0],
            [10, 16, 1],
          ]),
        },
        {
          id: 'seed_w1_e5',
          exerciseId: 'overhead_cable_tricep_ext',
          sets: makeSets('w1e5', [
            [30, 12, 1],
            [32.5, 11, 1],
            [32.5, 10, 0],
          ]),
        },
        {
          id: 'seed_w1_e6',
          exerciseId: 'cable_tricep_pushdown',
          sets: makeSets('w1e6', [
            [35, 12, 1],
            [35, 12, 1],
            [35, 10, 0],
          ]),
        },
      ],
    },
    {
      id: 'seed_w2',
      date: daysAgoDateStr(2),
      title: 'Pull A · 背部宽度与二头',
      notes: '引体向上控制离心，背阔肌泵感明显',
      createdAt: now - dayMs * 2,
      exercises: [
        {
          id: 'seed_w2_e1',
          exerciseId: 'weighted_pull_up',
          sets: makeSets('w2e1', [
            [15, 8, 2],
            [15, 8, 1],
            [15, 7, 1],
            [10, 9, 1],
          ]),
        },
        {
          id: 'seed_w2_e2',
          exerciseId: 'chest_supported_tbar_row',
          sets: makeSets('w2e2', [
            [55, 10, 2],
            [60, 10, 1],
            [60, 9, 1],
            [60, 8, 0],
          ]),
        },
        {
          id: 'seed_w2_e3',
          exerciseId: 'seated_cable_row',
          sets: makeSets('w2e3', [
            [70, 12, 1],
            [75, 10, 1],
            [75, 10, 1],
          ]),
        },
        {
          id: 'seed_w2_e4',
          exerciseId: 'cable_face_pull',
          sets: makeSets('w2e4', [
            [25, 15, 2],
            [27.5, 15, 1],
            [27.5, 14, 1],
            [27.5, 14, 1],
          ]),
        },
        {
          id: 'seed_w2_e5',
          exerciseId: 'incline_db_curl',
          sets: makeSets('w2e5', [
            [14, 12, 1],
            [14, 11, 1],
            [14, 10, 0],
          ]),
        },
        {
          id: 'seed_w2_e6',
          exerciseId: 'db_hammer_curl',
          sets: makeSets('w2e6', [
            [16, 12, 1],
            [16, 11, 1],
            [16, 10, 1],
          ]),
        },
      ],
    },
    {
      id: 'seed_w3',
      date: daysAgoDateStr(3),
      title: 'Legs A · 股四主导与核心',
      notes: '深蹲底端稳定，腿屈伸加顶峰停顿',
      createdAt: now - dayMs * 3,
      exercises: [
        {
          id: 'seed_w3_e1',
          exerciseId: 'high_bar_back_squat',
          sets: makeSets('w3e1', [
            [110, 8, 2],
            [120, 6, 1],
            [120, 6, 1],
            [115, 7, 1],
          ]),
        },
        {
          id: 'seed_w3_e2',
          exerciseId: 'hack_squat',
          sets: makeSets('w3e2', [
            [100, 10, 2],
            [110, 10, 1],
            [110, 9, 1],
          ]),
        },
        {
          id: 'seed_w3_e3',
          exerciseId: 'romanian_deadlift',
          sets: makeSets('w3e3', [
            [100, 10, 2],
            [110, 8, 1],
            [110, 8, 1],
            [110, 8, 1],
          ]),
        },
        {
          id: 'seed_w3_e4',
          exerciseId: 'leg_extension',
          sets: makeSets('w3e4', [
            [65, 14, 1],
            [70, 12, 1],
            [70, 12, 0],
          ]),
        },
        {
          id: 'seed_w3_e5',
          exerciseId: 'seated_leg_curl',
          sets: makeSets('w3e5', [
            [55, 12, 1],
            [60, 11, 1],
            [60, 10, 1],
          ]),
        },
        {
          id: 'seed_w3_e6',
          exerciseId: 'cable_crunch',
          sets: makeSets('w3e6', [
            [40, 15, 2],
            [45, 14, 1],
            [45, 13, 1],
          ]),
        },
      ],
    },
    {
      id: 'seed_w4',
      date: daysAgoDateStr(5),
      title: 'Upper B · 推拉超量与侧束强化',
      notes: '本周期刻意拉高了胸部和侧束组数测试恢复上限',
      createdAt: now - dayMs * 5,
      exercises: [
        {
          id: 'seed_w4_e1',
          exerciseId: 'incline_barbell_press',
          sets: makeSets('w4e1', [
            [75, 8, 2],
            [80, 7, 1],
            [80, 6, 1],
            [75, 8, 1],
          ]),
        },
        {
          id: 'seed_w4_e2',
          exerciseId: 'machine_chest_press',
          sets: makeSets('w4e2', [
            [80, 10, 1],
            [85, 10, 1],
            [85, 9, 0],
            [80, 10, 1],
          ]),
        },
        {
          id: 'seed_w4_e3',
          exerciseId: 'weighted_chest_dip',
          sets: makeSets('w4e3', [
            [15, 10, 1],
            [15, 9, 1],
            [15, 8, 0],
          ]),
        },
        {
          id: 'seed_w4_e4',
          exerciseId: 'lat_pulldown',
          sets: makeSets('w4e4', [
            [70, 10, 2],
            [75, 10, 1],
            [75, 9, 1],
            [70, 10, 1],
          ]),
        },
        {
          id: 'seed_w4_e5',
          exerciseId: 'db_lateral_raise',
          sets: makeSets('w4e5', [
            [12, 15, 1],
            [12, 15, 1],
            [12, 14, 0],
            [12, 13, 0],
          ]),
        },
        {
          id: 'seed_w4_e6',
          exerciseId: 'barbell_curl',
          sets: makeSets('w4e6', [
            [35, 10, 1],
            [37.5, 9, 1],
            [37.5, 8, 0],
          ]),
        },
      ],
    },

    // ==================== PREVIOUS WEEK (Days 7-13) ====================
    {
      id: 'seed_w5',
      date: daysAgoDateStr(8),
      title: 'Push · 上周平板推力测试',
      createdAt: now - dayMs * 8,
      exercises: [
        {
          id: 'seed_w5_e1',
          exerciseId: 'barbell_bench_press',
          sets: makeSets('w5e1', [
            [82.5, 8, 2],
            [87.5, 6, 1],
            [87.5, 6, 1],
          ]),
        },
        {
          id: 'seed_w5_e2',
          exerciseId: 'overhead_barbell_press',
          sets: makeSets('w5e2', [
            [52.5, 8, 2],
            [55, 7, 1],
            [55, 6, 1],
          ]),
        },
        {
          id: 'seed_w5_e3',
          exerciseId: 'cable_tricep_pushdown',
          sets: makeSets('w5e3', [
            [32.5, 12, 1],
            [32.5, 12, 1],
            [32.5, 11, 1],
          ]),
        },
      ],
    },
    {
      id: 'seed_w6',
      date: daysAgoDateStr(10),
      title: 'Pull · 上周传统硬拉与划船',
      createdAt: now - dayMs * 10,
      exercises: [
        {
          id: 'seed_w6_e1',
          exerciseId: 'conventional_deadlift',
          sets: makeSets('w6e1', [
            [140, 5, 2],
            [150, 5, 1],
            [150, 5, 1],
          ]),
        },
        {
          id: 'seed_w6_e2',
          exerciseId: 'barbell_row',
          sets: makeSets('w6e2', [
            [75, 10, 2],
            [80, 8, 1],
            [80, 8, 1],
          ]),
        },
        {
          id: 'seed_w6_e3',
          exerciseId: 'weighted_pull_up',
          sets: makeSets('w6e3', [
            [12.5, 8, 1],
            [12.5, 8, 1],
            [12.5, 7, 1],
          ]),
        },
      ],
    },
    {
      id: 'seed_w7',
      date: daysAgoDateStr(12),
      title: 'Legs · 上周下肢基础容量',
      createdAt: now - dayMs * 12,
      exercises: [
        {
          id: 'seed_w7_e1',
          exerciseId: 'high_bar_back_squat',
          sets: makeSets('w7e1', [
            [105, 8, 2],
            [115, 6, 1],
            [115, 6, 1],
          ]),
        },
        {
          id: 'seed_w7_e2',
          exerciseId: 'barbell_hip_thrust',
          sets: makeSets('w7e2', [
            [120, 10, 2],
            [130, 10, 1],
            [130, 9, 1],
          ]),
        },
        {
          id: 'seed_w7_e3',
          exerciseId: 'standing_calf_raise',
          sets: makeSets('w7e3', [
            [80, 14, 1],
            [80, 13, 1],
            [80, 12, 1],
          ]),
        },
      ],
    },
  ];
}

export const SEED_MEAL_PLANS: MealPlan[] = [
  {
    id: 'meal_cut_high_protein',
    name: '减脂高蛋白 · 鸡胸西兰花备餐盒',
    goalTag: 'cut',
    servings: 3,
    notes: '单盒约 45g 蛋白质、低脂高纤，适合工作日 3 顿冷链备餐',
    items: [
      { id: 'm1_i1', foodId: 'chicken_breast', grams: 600, state: 'raw' },
      { id: 'm1_i2', foodId: 'white_rice', grams: 240, state: 'raw' },
      { id: 'm1_i3', foodId: 'broccoli', grams: 450, state: 'raw' },
      { id: 'm1_i4', foodId: 'olive_oil', grams: 15, state: 'raw' },
    ],
  },
  {
    id: 'meal_bulk_beef_pasta',
    name: '增肌高碳 · 瘦牛肉番茄意面',
    goalTag: 'bulk',
    servings: 2,
    notes: '练后高碳快充与优质红肉肌酸来源，每份约 780 kcal',
    items: [
      { id: 'm2_i1', foodId: 'lean_beef_topside', grams: 400, state: 'raw' },
      { id: 'm2_i2', foodId: 'durum_pasta', grams: 240, state: 'raw' },
      { id: 'm2_i3', foodId: 'cherry_tomato', grams: 250, state: 'raw' },
      { id: 'm2_i4', foodId: 'spinach', grams: 150, state: 'raw' },
      { id: 'm2_i5', foodId: 'olive_oil', grams: 18, state: 'raw' },
    ],
  },
  {
    id: 'meal_post_workout_bowl',
    name: '练后快充 · 乳清燕麦蓝莓酸奶碗',
    goalTag: 'maintain',
    servings: 1,
    notes: '无需开火 3 分钟搞定，高支链氨基酸 + 复合碳水',
    items: [
      { id: 'm3_i1', foodId: 'whey_isolate', grams: 35, state: 'raw' },
      { id: 'm3_i2', foodId: 'rolled_oats', grams: 70, state: 'raw' },
      { id: 'm3_i3', foodId: 'greek_yogurt_0', grams: 180, state: 'cooked' },
      { id: 'm3_i4', foodId: 'banana', grams: 110, state: 'raw' },
      { id: 'm3_i5', foodId: 'blueberries', grams: 60, state: 'raw' },
      { id: 'm3_i6', foodId: 'almonds', grams: 15, state: 'raw' },
    ],
  },
];

export const DEFAULT_MACRO_PROFILE: MacroProfile = {
  gender: 'male',
  age: 28,
  heightCm: 178,
  weightKg: 76,
  activityFactor: 1.55,
  goal: 'maintain',
  proteinPerKg: 2.0,
  fatRatio: 0.25,
};

export const DEFAULT_FLASHCARD_PROGRESS: FlashcardProgress = {
  currentStreak: 0,
  bestStreak: 0,
  totalAnswered: 0,
  totalCorrect: 0,
  wrongQueue: [],
};

export const DEFAULT_TTS_CONFIG: TtsConfig = {
  provider: 'builtin',
  azureKey: '',
  azureRegion: 'eastus',
  azureVoice: 'en-US-AndrewMultilingualNeural',
  edgeEndpoint: '',
  allowBrowserFallback: false,
};

export const DEFAULT_SYNC_CONFIG: SyncConfig = {
  enabled: false,
  githubToken: '',
  gistId: '',
  autoSync: true,
  lastSyncedAt: null,
};
