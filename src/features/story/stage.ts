// v2.5 living scenes (owner, 2026-11-28; trial: Calamba 1861). A stop with `scene.stage` shows
// its people as separate figures over a background plate. Each chapter start and each line can
// move them (stage directions taken from the narration and dialogue): walk to x, face left or
// right, or turn away. Positions carry over from step to step, so going Back undoes moves too.
import type { Actor, Move, Stage } from '../../content/schemas';
import type { Chapter } from '../../content/schemas.v3';
import type { Step } from './steps';

export interface ActorState {
  x: number;
  face: 'left' | 'right';
  /** Seen from behind (turned away). */
  back: boolean;
  /** A gesture held during this step only. */
  pose?: string;
}

export type StageState = Record<string, ActorState>;

const apply = (state: StageState, moves: Record<string, Move> | undefined) => {
  if (!moves) return;
  for (const [id, move] of Object.entries(moves)) {
    const actor = state[id];
    if (!actor) continue;
    state[id] = {
      x: move.x ?? actor.x,
      face: move.face ?? actor.face,
      back: move.back ?? actor.back,
      ...(move.pose ? { pose: move.pose } : {}),
    };
  }
};

/** Where everyone stands at step `index` (the moves of every step up to it, in order). */
export function stageAt(
  stage: Stage,
  chapters: readonly Chapter[],
  steps: readonly Step[],
  index: number,
): StageState {
  const state: StageState = {};
  for (const [id, actor] of Object.entries(stage.actors)) {
    state[id] = { x: actor.x, face: actor.face ?? actor.faces, back: false };
  }
  for (const step of steps.slice(0, index + 1)) {
    // A gesture lasts one step: it is dropped as the next step begins.
    for (const actor of Object.values(state)) delete actor.pose;
    const chapter = chapters[step.chapter];
    if (step.kind === 'title') apply(state, chapter?.stage);
    else if (step.kind === 'line') apply(state, chapter?.lines[step.line]?.stage);
  }
  return state;
}

/** Scene width and height in pixels (SRS §7). */
export const SCENE_W = 384;
export const SCENE_H = 216;

/** How long a walk of `dx` % of the scene takes: about a child's pace, 0.4–2.2 s. */
export function walkMs(dx: number): number {
  return Math.round(Math.min(2200, Math.max(400, Math.abs(dx) * 110)));
}

/** The point just above an actor's head, in % of the scene (where a speech bubble points). */
export function headOf(actor: Actor, state: ActorState): { x: number; y: number } {
  return { x: state.x, y: actor.y - (actor.size[1] / SCENE_H) * 100 };
}

/**
 * Where a speech bubble goes (owner, 2026-11-28): just above the speaker's head, opening toward
 * the side away from the nearest other person, so it does not cover them. If that side has no
 * room (the speaker is near the edge), it opens the other way and sits above the other heads.
 * `bottom` is the bubble's lower edge in % of the scene from the top.
 */
export function bubblePlace(
  stage: Stage,
  state: StageState,
  speaker: string,
): { opensLeft: boolean; bottom: number } {
  const me = stage.actors[speaker];
  const now = state[speaker];
  if (!me || !now) return { opensLeft: false, bottom: 50 };
  const head = headOf(me, now);
  let nearest: { x: number; y: number } | null = null;
  for (const [id, actor] of Object.entries(stage.actors)) {
    const other = state[id];
    if (id === speaker || !other) continue;
    const h = headOf(actor, other);
    if (!nearest || Math.abs(h.x - head.x) < Math.abs(nearest.x - head.x)) nearest = h;
  }
  const away = nearest ? nearest.x > head.x : head.x > 55; // open left, away from them
  const fits = away ? head.x >= 22 : head.x <= 78;
  const opensLeft = fits ? away : !away;
  const towardOther = nearest !== null && (opensLeft ? nearest.x < head.x : nearest.x > head.x);
  const bottom = towardOther && nearest ? Math.min(head.y, nearest.y) - 1.5 : head.y - 1.5;
  return { opensLeft, bottom };
}
