// The player's progress (SRS §8.4), saved in localStorage under `lakbay-rizal:v1` (FR-70).
// A save that cannot be read is kept under `lakbay-rizal:v1:corrupt`, the game starts
// fresh, and the app shows a notice (§8.5).
import { create } from 'zustand';
import { persist, type PersistStorage, type StorageValue } from 'zustand/middleware';
import type { Stop } from '../content/schemas';
import type { JourneyMode } from '../content/selectors';
import { browserLanguage, type Lang } from '../i18n/language';
import { CURRENT_VERSION, migrateProgress, sanitizeProgress } from './migrations';
import { useSaveStatus } from './saveStatus';

export const STORAGE_KEY = 'lakbay-rizal:v1';
export const CORRUPT_KEY = `${STORAGE_KEY}:corrupt`;

export type StampGrade = 'gold' | 'silver';

/** One question's result in a finished quiz (see features/quiz/quizModel.ts). */
export interface QuizResult {
  id: string;
  type: string;
  skill: string;
  /** Tries until it was right (1 = first try). */
  attempts: number;
  hintOpened: boolean;
}

/**
 * Store version 4 (v2.3 §8.4; music on and Reduce motion off by default). Older saves are
 * upgraded in migrations.ts.
 */
export interface Progress {
  version: 4;
  mode: JourneyMode;
  visited: string[];
  completed: string[];
  stamps: string[];
  items: string[];
  materials: { bamboo: number; stone: number; tools: number };
  builder: { school: boolean; clinic: boolean; water: boolean };
  seenIntro: boolean;
  newStamp?: string;
  // --- v2.3 ---
  xp: number;
  streak: number;
  bestStreak: number;
  /** Stop id → stamp grade. Stamps earned before v2.3 have none. */
  stampGrade: Record<string, StampGrade>;
  quizStats: { typeCorrect: Record<string, number>; skillCorrect: Record<string, number> };
  /** Stop id → number of chapters read. */
  chaptersRead: Record<string, number>;
  readMoreOpened: string[];
  achievements: string[];
  /** Stops whose quiz was answered all right on the first try (`sobresaliente`). */
  perfectStops: string[];
  seenTips: string[];
  tourDone: boolean;
  /** Stop id → the languages it was read in (the `bilingual` achievement, §3.10). */
  readIn: Record<string, Lang[]>;
  save: { lastExportAt?: string; remindersOn: boolean; persisted?: boolean };
  certificateName?: string;
  settings: {
    textSize: 'normal' | 'large';
    reduceMotion: 'on' | 'off';
    showVerifyNotes: boolean;
    /** v2.3 §5.5: the map's side panel is folded to a rail. */
    panelCollapsed: boolean;
    lang: Lang;
    sound: boolean;
    music: boolean;
    /** 0 to 1. */
    volume: number;
    autoplay: boolean;
  };
}

export const DEFAULT_VOLUME = 0.7;

export function defaultSettings(): Progress['settings'] {
  return {
    textSize: 'normal',
    // Owner, 2026-11-27: animations on by default; Settings › Reduce motion can turn them off
    // (On) or follow the device (System).
    reduceMotion: 'off',
    showVerifyNotes: false,
    panelCollapsed: false,
    lang: browserLanguage(),
    sound: true,
    music: true,
    volume: DEFAULT_VOLUME,
    autoplay: false,
  };
}

export function initialProgress(): Progress {
  return {
    version: 4,
    mode: 'guided',
    visited: [],
    completed: [],
    stamps: [],
    items: [],
    materials: { bamboo: 0, stone: 0, tools: 0 },
    builder: { school: false, clinic: false, water: false },
    seenIntro: false,
    newStamp: undefined,
    xp: 0,
    streak: 0,
    bestStreak: 0,
    stampGrade: {},
    quizStats: { typeCorrect: {}, skillCorrect: {} },
    chaptersRead: {},
    readMoreOpened: [],
    achievements: [],
    perfectStops: [],
    seenTips: [],
    tourDone: false,
    readIn: {},
    save: { remindersOn: true },
    certificateName: undefined,
    settings: defaultSettings(),
  };
}

/** The saved fields, in order (everything in the store except the actions). */
export const PROGRESS_KEYS = Object.keys(initialProgress()) as (keyof Progress)[];

interface ProgressActions {
  setMode: (mode: JourneyMode) => void;
  /** GD-3: a stop is visited once its dialogue is finished. Safe to call twice. */
  visit: (stopId: string) => void;
  /**
   * GD-3 / GD-4: completes a stop and gives its stamp, item and materials once.
   * `quiet` (the final stop, GD-6) adds the stamp without the "New!" tag.
   * Returns true the first time, false if the stop was already completed.
   */
  complete: (stop: Stop, options?: { quiet?: boolean }) => boolean;
  /**
   * §3.8: a finished quiz completes the stop (rewards once, GD-4) and grades its stamp; a gold
   * grade replaces silver, never the other way. `results` feed XP and achievements (U5).
   * Returns true the first time the stop is completed.
   */
  finishQuiz: (stop: Stop, results: readonly QuizResult[], grade: StampGrade) => boolean;
  /** FR-51: the "New!" tag goes once the passport has been opened. */
  markPassportSeen: () => void;
  /** Dapitan builder: marks a project built. The page checks the materials first. */
  build: (project: 'school' | 'clinic' | 'water') => void;
  /** "Restart builder": clears the projects only; stamps and materials stay (SRS §3.5). */
  resetBuilder: () => void;
  /** FR-71 settings: text size, reduce motion, verify notes. */
  setSettings: (settings: Partial<Progress['settings']>) => void;
  /** FR-4: the intro is shown once, until progress is reset. */
  setSeenIntro: () => void;
  /** §3.10: notes that a stop was read in a language (for the `bilingual` achievement). */
  markRead: (stopId: string, lang: Lang) => void;
  /** §3.6/§3.8: the player has read `count` chapters of a stop (keeps the highest). */
  markChaptersRead: (stopId: string, count: number) => void;
  /** Starts again from nothing (Settings → Reset progress). */
  reset: () => void;
}

export type ProgressStore = Progress & ProgressActions;

// --- Storage ---------------------------------------------------------------

let loadProblem = false;

/** True once if the saved progress was damaged and had to be reset. */
export function consumeLoadProblem(): boolean {
  const had = loadProblem;
  loadProblem = false;
  return had;
}

function keepCorruptCopy(text: string) {
  loadProblem = true;
  try {
    localStorage.setItem(CORRUPT_KEY, text);
  } catch {
    // Storage full or blocked: nothing more we can do.
  }
}

const storage: PersistStorage<Progress> = {
  getItem(name) {
    let text: string | null;
    try {
      text = localStorage.getItem(name);
    } catch {
      return null; // private mode or blocked storage: play without saving
    }
    if (text === null) return null;
    try {
      const saved = JSON.parse(text) as Partial<StorageValue<unknown>>;
      const migrated = migrateProgress(saved.state, saved.version ?? 0);
      const state = sanitizeProgress(migrated, initialProgress());
      if (!state) throw new Error('unreadable progress');
      return { state, version: CURRENT_VERSION };
    } catch {
      keepCorruptCopy(text);
      return null;
    }
  },
  setItem(name, value) {
    try {
      localStorage.setItem(name, JSON.stringify(value));
      useSaveStatus.getState().report(true);
    } catch {
      // Quota or blocked storage: progress lives for this visit only (§3.9: "Not saved").
      useSaveStatus.getState().report(false);
    }
  },
  removeItem(name) {
    try {
      localStorage.removeItem(name);
    } catch {
      // ignore
    }
  },
};

// --- Store -----------------------------------------------------------------

const add = (list: string[], id: string) => (list.includes(id) ? list : [...list, id]);

export const useProgress = create<ProgressStore>()(
  persist(
    (set, get) => ({
      ...initialProgress(),
      setMode: (mode) => set({ mode }),
      visit: (stopId) =>
        set((s) => (s.visited.includes(stopId) ? s : { visited: [...s.visited, stopId] })),
      complete: (stop, options = {}) => {
        const state = get();
        if (state.completed.includes(stop.id)) return false;
        const { item, materials = {} } = stop.rewards;
        set({
          visited: add(state.visited, stop.id),
          completed: [...state.completed, stop.id],
          stamps: add(state.stamps, stop.id),
          items: item ? add(state.items, item) : state.items,
          materials: {
            bamboo: state.materials.bamboo + (materials.bamboo ?? 0),
            stone: state.materials.stone + (materials.stone ?? 0),
            tools: state.materials.tools + (materials.tools ?? 0),
          },
          newStamp: options.quiet ? state.newStamp : stop.id,
        });
        return true;
      },
      finishQuiz: (stop, _results, grade) => {
        const fresh = get().complete(stop);
        set((s) =>
          s.stampGrade[stop.id] === 'gold'
            ? s
            : { stampGrade: { ...s.stampGrade, [stop.id]: grade } },
        );
        return fresh;
      },
      markPassportSeen: () => set((s) => (s.newStamp === undefined ? s : { newStamp: undefined })),
      build: (project) => set((s) => ({ builder: { ...s.builder, [project]: true } })),
      resetBuilder: () => set({ builder: initialProgress().builder }),
      setSettings: (settings) => set((s) => ({ settings: { ...s.settings, ...settings } })),
      setSeenIntro: () => set({ seenIntro: true }),
      markRead: (stopId, lang) =>
        set((s) => {
          const langs = s.readIn[stopId] ?? [];
          return langs.includes(lang) ? s : { readIn: { ...s.readIn, [stopId]: [...langs, lang] } };
        }),
      // Settings (language, text size…) are the player's choices, not progress: they stay.
      markChaptersRead: (stopId, count) =>
        set((s) =>
          (s.chaptersRead[stopId] ?? 0) >= count
            ? s
            : { chaptersRead: { ...s.chaptersRead, [stopId]: count } },
        ),
      reset: () => set((s) => ({ ...initialProgress(), settings: s.settings })),
    }),
    {
      name: STORAGE_KEY,
      version: CURRENT_VERSION,
      storage,
      partialize: (s): Progress =>
        Object.fromEntries(PROGRESS_KEYS.map((key) => [key, s[key]])) as unknown as Progress,
    },
  ),
);
