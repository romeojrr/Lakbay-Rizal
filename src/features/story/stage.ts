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
 * Where a speech bubble's bottom edge goes (in % of the scene from the top): above the highest
 * head on the stage, so the bubble never covers anyone (owner, 2026-11-28); its tail reaches
 * down to the speaker.
 */
export function bubbleBottom(stage: Stage, state: StageState): number {
  let top = 100;
  for (const [id, actor] of Object.entries(stage.actors)) {
    const now = state[id];
    if (now) top = Math.min(top, headOf(actor, now).y);
  }
  return top - 5;
}
