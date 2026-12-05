// Saved-progress versions and checks (SRS §8.4, §8.5, FR-70).
// To change the saved shape: bump CURRENT_VERSION, add a migration from the old version,
// and update `sanitizeProgress`. Old saves are upgraded step by step on load.
import { isLang, type Lang } from '../i18n/language';
import type { Content, Stop } from '../content/schemas';
import type { Gamification } from '../content/schemas.v3';
import { earnedMaterials, getNextStop, sortByOrder } from '../content/selectors';
import { metAchievements } from '../game/rules';
import type { Progress, StampGrade } from './progress';

export const CURRENT_VERSION = 6;

type Migration = (state: unknown) => unknown;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string');
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;
const unique = <T>(list: T[]) => [...new Set(list)];

/**
 * v1 (v2.2) → v2 (v2.3, §8.4). Everything the player has is kept. The new parts are left
 * out, so `sanitizeProgress` gives them their defaults: no XP or streak yet, the tour not
 * seen, stamps earned before v2.3 without a gold/silver grade, the browser's language
 * (§3.10), sound on and music off.
 */
export function migrateV1toV2(state: unknown): unknown {
  return isObject(state) ? { ...state, version: 2 } : state;
}

/**
 * v2 → v3: the game now has its own music, on by default. Version 2 saves all say
 * `music: false` only because there was no music to switch on, so it is switched on.
 */
export function migrateV2toV3(state: unknown): unknown {
  if (!isObject(state)) return state;
  const settings = isObject(state.settings) ? state.settings : {};
  return { ...state, version: 3, settings: { ...settings, music: true } };
}

/**
 * v3 → v4 (owner, 2026-11-27): Reduce motion is Off by default. A version-3 save that says
 * 'system' is following the old default, so it moves to 'off'; a player who chose 'on' keeps it.
 */
export function migrateV5toV6(state: unknown): unknown {
  if (!isObject(state)) return state;
  const settings = isObject(state.settings) ? state.settings : {};
  const reduceMotion = settings.reduceMotion === 'on' ? 'on' : 'off';
  return { ...state, version: 6, settings: { ...settings, reduceMotion } };
}

/** MIGRATIONS[n] upgrades a version-n save to version n + 1. */
export const MIGRATIONS: Record<number, Migration> = {
  1: migrateV1toV2,
  2: migrateV2toV3,
  3: (state) => (isObject(state) ? { ...state, version: 4, story: null } : state),
  4: (state) => (isObject(state) ? { ...state, version: 5, legacyRewards: true } : state),
  5: migrateV5toV6,
};

/** Old saves only recorded a shared history. Recover the prefix completed in journey order. */
export function recoverStory(progress: Progress, stops: readonly Stop[]): Progress['story'] {
  if (progress.story !== null || stops.length === 0) return progress.story;

  const completed: string[] = [];
  const visited: string[] = [];
  const completionOrder = new Map(progress.completed.map((id, index) => [id, index]));
  let lastIndex = -1;

  for (const stop of sortByOrder(stops)) {
    if (stop.status === 'outline') continue;
    const index = completionOrder.get(stop.id);
    if (index === undefined || index <= lastIndex) {
      if (progress.visited.includes(stop.id)) visited.push(stop.id);
      break;
    }
    completed.push(stop.id);
    visited.push(stop.id);
    lastIndex = index;
  }

  return { completed, visited };
}

/** Old saves combined rewards. Rebuild the inventory and achievement eligibility from Story. */
export function reconcileRewards(
  progress: Progress,
  content: Content,
  gamification: Gamification,
  visibleStops: readonly Stop[],
): Progress {
  if (!progress.legacyRewards) return progress;
  const stops = visibleStops.length ? visibleStops : content.stops;
  const story = recoverStory(progress, stops);
  if (story === null) return progress;

  const completed = new Set(story.completed);
  const visited = new Set(story.visited);
  const current = getNextStop(stops, story)?.id;
  const storyActivity = (id: string) => completed.has(id) || visited.has(id) || id === current;
  const stamps = progress.stamps.filter((id) => completed.has(id));
  const storyItems = new Set(
    content.stops.filter((stop) => completed.has(stop.id)).map((stop) => stop.rewards.item),
  );
  const dapitan = content.stops.find((stop) => stop.builder)?.id;
  const freeBuilder = dapitan !== undefined && !visited.has(dapitan);
  const final = sortByOrder(content.stops.filter((stop) => stop.status !== 'outline')).at(-1)?.id;
  const mixedXp =
    content.stops.some(
      (stop) =>
        stop.quiz.length > 0 && progress.completed.includes(stop.id) && !completed.has(stop.id),
    ) ||
    Object.keys(progress.chaptersRead).some((id) => id !== final && !storyActivity(id)) ||
    progress.readMoreOpened.some((id) => !storyActivity(id)) ||
    (freeBuilder && Object.values(progress.builder).some(Boolean));
  const quizStats = {
    typeCorrect: {} as Record<string, number>,
    skillCorrect: {} as Record<string, number>,
  };
  let chapterXp = 0;
  for (const stop of content.stops) {
    if (stop.id !== final && visited.has(stop.id)) {
      chapterXp +=
        Math.min(progress.chaptersRead[stop.id] ?? 0, stop.chapters.length) *
        gamification.xp.chapterRead;
    }
    if (!completed.has(stop.id) || (stop.builder && !progress.stampGrade[stop.id])) continue;
    for (const question of stop.quiz) {
      quizStats.typeCorrect[question.type] = (quizStats.typeCorrect[question.type] ?? 0) + 1;
      quizStats.skillCorrect[question.skill] = (quizStats.skillCorrect[question.skill] ?? 0) + 1;
    }
  }

  const clean: Progress = {
    ...progress,
    story,
    legacyRewards: undefined,
    stamps,
    items: progress.items.filter((id) => storyItems.has(id)),
    materials: earnedMaterials(content.stops, completed),
    ...(freeBuilder
      ? { freeBuilder: progress.builder, builder: { school: false, clinic: false, water: false } }
      : {}),
    newStamp: stamps.find((id) => id === progress.newStamp),
    stampGrade: Object.fromEntries(
      Object.entries(progress.stampGrade).filter(([id]) => completed.has(id)),
    ),
    chaptersRead: Object.fromEntries(
      Object.entries(progress.chaptersRead).filter(([id]) => storyActivity(id)),
    ),
    readMoreOpened: progress.readMoreOpened.filter(storyActivity),
    perfectStops: progress.perfectStops.filter((id) => completed.has(id)),
    readIn: Object.fromEntries(Object.entries(progress.readIn).filter(([id]) => visited.has(id))),
    save: {
      ...progress.save,
      storyExported: false,
    },
    ...(mixedXp
      ? { xp: Math.min(progress.xp, chapterXp), streak: 0, bestStreak: 0, quizStats }
      : {}),
  };
  clean.achievements = metAchievements(gamification, {
    progress: { ...clean, completed: story.completed },
    content,
  });
  return clean;
}

/** Upgrades a saved state to CURRENT_VERSION, or returns null if that is not possible. */
export function migrateProgress(state: unknown, fromVersion: number): unknown {
  if (!Number.isInteger(fromVersion) || fromVersion < 1 || fromVersion > CURRENT_VERSION) {
    return null;
  }
  let current = state;
  for (let version = fromVersion; version < CURRENT_VERSION; version++) {
    const migration = MIGRATIONS[version];
    if (!migration) return null;
    current = migration(current);
  }
  return current;
}

/** A record of whole numbers (quiz stats, chapters read), or null if any value is wrong. */
function countRecord(value: unknown): Record<string, number> | null {
  if (!isObject(value)) return null;
  return Object.values(value).every(isCount) ? (value as Record<string, number>) : null;
}

/**
 * Checks a loaded save and returns a clean copy, or null when it is damaged.
 * Missing optional parts get their defaults; wrong types mean the save is damaged.
 */
export function sanitizeProgress(raw: unknown, defaults: Progress): Progress | null {
  if (!isObject(raw) || raw.version !== CURRENT_VERSION) return null;
  if (raw.mode !== 'story' && raw.mode !== 'free') return null;
  for (const key of ['visited', 'completed', 'stamps', 'items'] as const) {
    if (!isStringArray(raw[key])) return null;
  }
  const story = raw.story;
  if (raw.legacyRewards !== undefined && raw.legacyRewards !== true) return null;
  if (
    story !== null &&
    (!isObject(story) || !isStringArray(story.visited) || !isStringArray(story.completed))
  ) {
    return null;
  }

  const materials = raw.materials ?? defaults.materials;
  if (
    !isObject(materials) ||
    !isCount(materials.bamboo) ||
    !isCount(materials.stone) ||
    !isCount(materials.tools)
  ) {
    return null;
  }
  const builder = raw.builder ?? defaults.builder;
  const freeBuilder = raw.freeBuilder ?? defaults.freeBuilder;
  if (
    !isObject(builder) ||
    typeof builder.school !== 'boolean' ||
    typeof builder.clinic !== 'boolean' ||
    typeof builder.water !== 'boolean'
  ) {
    return null;
  }
  if (
    !isObject(freeBuilder) ||
    typeof freeBuilder.school !== 'boolean' ||
    typeof freeBuilder.clinic !== 'boolean' ||
    typeof freeBuilder.water !== 'boolean'
  ) {
    return null;
  }
  const settings = { ...defaults.settings, ...(isObject(raw.settings) ? raw.settings : {}) };
  // "Same as my device" was removed (owner, 2026-11-27): any 'system' left reads as Off.
  if ((settings.reduceMotion as string) === 'system') settings.reduceMotion = 'off';
  if (
    (settings.textSize !== 'normal' && settings.textSize !== 'large') ||
    !['on', 'off'].includes(settings.reduceMotion) ||
    typeof settings.showVerifyNotes !== 'boolean' ||
    typeof settings.panelCollapsed !== 'boolean' ||
    !isLang(settings.lang) ||
    typeof settings.sound !== 'boolean' ||
    typeof settings.music !== 'boolean' ||
    typeof settings.volume !== 'number' ||
    !(settings.volume >= 0 && settings.volume <= 1) ||
    typeof settings.autoplay !== 'boolean'
  ) {
    return null;
  }
  if (raw.newStamp !== undefined && typeof raw.newStamp !== 'string') return null;
  if (raw.seenIntro !== undefined && typeof raw.seenIntro !== 'boolean') return null;

  // --- v2.3 parts ---
  const xp = raw.xp ?? defaults.xp;
  const streak = raw.streak ?? defaults.streak;
  const bestStreak = raw.bestStreak ?? defaults.bestStreak;
  if (!isCount(xp) || !isCount(streak) || !isCount(bestStreak)) return null;

  const stampGrade = raw.stampGrade ?? defaults.stampGrade;
  if (!isObject(stampGrade)) return null;
  if (!Object.values(stampGrade).every((g) => g === 'gold' || g === 'silver')) return null;

  const quizStats = raw.quizStats ?? defaults.quizStats;
  if (!isObject(quizStats)) return null;
  const typeCorrect = countRecord(quizStats.typeCorrect ?? {});
  const skillCorrect = countRecord(quizStats.skillCorrect ?? {});
  const chaptersRead = countRecord(raw.chaptersRead ?? defaults.chaptersRead);
  if (!typeCorrect || !skillCorrect || !chaptersRead) return null;

  const lists = {
    readMoreOpened: raw.readMoreOpened ?? defaults.readMoreOpened,
    achievements: raw.achievements ?? defaults.achievements,
    perfectStops: raw.perfectStops ?? defaults.perfectStops,
    seenTips: raw.seenTips ?? defaults.seenTips,
  };
  if (!Object.values(lists).every(isStringArray)) return null;

  const tourDone = raw.tourDone ?? defaults.tourDone;
  if (typeof tourDone !== 'boolean') return null;

  const readIn = raw.readIn ?? defaults.readIn;
  if (!isObject(readIn)) return null;
  if (!Object.values(readIn).every((langs) => Array.isArray(langs) && langs.every(isLang))) {
    return null;
  }

  const save = { ...defaults.save, ...(isObject(raw.save) ? raw.save : {}) };
  if (
    typeof save.remindersOn !== 'boolean' ||
    (save.lastExportAt !== undefined && typeof save.lastExportAt !== 'string') ||
    (save.storyExported !== undefined && typeof save.storyExported !== 'boolean') ||
    (save.persisted !== undefined && typeof save.persisted !== 'boolean')
  ) {
    return null;
  }
  if (raw.certificateName !== undefined && typeof raw.certificateName !== 'string') return null;

  return {
    version: CURRENT_VERSION,
    legacyRewards: raw.legacyRewards,
    mode: raw.mode,
    visited: unique(raw.visited as string[]),
    completed: unique(raw.completed as string[]),
    story:
      story === null
        ? null
        : {
            visited: unique(story.visited as string[]),
            completed: unique(story.completed as string[]),
          },
    stamps: unique(raw.stamps as string[]),
    items: unique(raw.items as string[]),
    materials: { bamboo: materials.bamboo, stone: materials.stone, tools: materials.tools },
    builder: { school: builder.school, clinic: builder.clinic, water: builder.water },
    freeBuilder: {
      school: freeBuilder.school,
      clinic: freeBuilder.clinic,
      water: freeBuilder.water,
    },
    seenIntro: raw.seenIntro ?? false,
    ...(raw.newStamp !== undefined ? { newStamp: raw.newStamp } : {}),
    xp,
    streak,
    bestStreak,
    stampGrade: stampGrade as Record<string, StampGrade>,
    quizStats: { typeCorrect, skillCorrect },
    chaptersRead,
    readMoreOpened: unique(lists.readMoreOpened as string[]),
    achievements: unique(lists.achievements as string[]),
    perfectStops: unique(lists.perfectStops as string[]),
    seenTips: unique(lists.seenTips as string[]),
    tourDone,
    readIn: Object.fromEntries(
      Object.entries(readIn as Record<string, Lang[]>).map(([id, langs]) => [id, unique(langs)]),
    ),
    save,
    ...(raw.certificateName !== undefined ? { certificateName: raw.certificateName } : {}),
    settings,
  };
}
