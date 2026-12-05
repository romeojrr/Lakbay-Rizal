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
  /** Phase 2: not in the scene (yet, or any more). */
  hidden: boolean;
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
      hidden: move.hidden ?? actor.hidden,
      ...(move.pose ? { pose: move.pose } : {}),
    };
  }
};

/** Passers-by, pupils and other figures with no lines are `extra-…`: nobody turns to them. */
const isNamed = (id: string) => !id.startsWith('extra-');

/** A direction that decides which way someone looks. */
const setsLook = (move: Move | undefined) =>
  move !== undefined &&
  (move.face !== undefined || move.back !== undefined || move.pose !== undefined);

/**
 * Owner, 2026-11-28: whoever speaks turns to the nearest other named person, and that person
 * turns back to them. A line's own direction (face, turn away, gesture) wins, and someone turned
 * away stays turned away. A speaker alone in the scene keeps facing the way they were drawn.
 */
function turnToListener(state: StageState, line: Chapter['lines'][number]) {
  const me = state[line.speaker];
  if (!line.onScene || line.place !== undefined || line.kind !== undefined) return;
  if (!me || me.back || me.hidden || setsLook(line.stage?.[line.speaker])) return;
  // The person the line is said to (`to`), or else the nearest named person.
  let listener: string | undefined = line.to && !state[line.to]?.hidden ? line.to : undefined;
  if (!line.to) {
    for (const [id, other] of Object.entries(state)) {
      if (id === line.speaker || !isNamed(id) || other.hidden) continue;
      const best = listener ? state[listener] : undefined;
      if (!best || Math.abs(other.x - me.x) < Math.abs(best.x - me.x)) listener = id;
    }
  }
  const other = listener ? state[listener] : undefined;
  if (!listener || !other || other.x === me.x) return;
  me.face = other.x > me.x ? 'right' : 'left';
  if (!other.back && !setsLook(line.stage?.[listener])) {
    other.face = other.x > me.x ? 'left' : 'right';
  }
}

/** Where everyone stands at step `index` (the moves of every step up to it, in order). */
export function stageAt(
  stage: Stage,
  chapters: readonly Chapter[],
  steps: readonly Step[],
  index: number,
): StageState {
  const state: StageState = {};
  for (const [id, actor] of Object.entries(stage.actors)) {
    state[id] = {
      x: actor.x,
      face: actor.face ?? actor.faces,
      back: false,
      hidden: actor.hidden ?? false,
    };
  }
  for (const step of steps.slice(0, index + 1)) {
    // A gesture lasts one step: it is dropped as the next step begins.
    for (const actor of Object.values(state)) delete actor.pose;
    const chapter = chapters[step.chapter];
    if (step.kind === 'title') apply(state, chapter?.stage);
    else if (step.kind === 'line') {
      const line = chapter?.lines[step.line];
      if (!line) continue;
      apply(state, line.stage);
      turnToListener(state, line);
    }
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

/** A place anchor sits 7 px (3.2 %) above the head; the bubble's lower edge, 1.5 % above it. */
const ANCHOR_ABOVE_HEAD = (7 / 216) * 100;

/**
 * A speech bubble in a story picture (owner, 2026-12-05): over the speaker's head, opening away
 * from the nearest other person if there is room, and above anyone taller on that side.
 */
export function placeBubble(
  anchors: Record<string, { x: number; y: number }>,
  speaker: string,
): { at: { x: number; y: number }; opensLeft: boolean; bottom: number } | undefined {
  const me = anchors[speaker];
  if (!me) return undefined;
  const head = { x: me.x, y: me.y + ANCHOR_ABOVE_HEAD };
  const others = Object.entries(anchors)
    .filter(([id]) => id !== speaker)
    .map(([, a]) => ({ x: a.x, y: a.y + ANCHOR_ABOVE_HEAD }));
  const nearest = others.reduce<(typeof others)[number] | undefined>(
    (best, o) => (!best || Math.abs(o.x - head.x) < Math.abs(best.x - head.x) ? o : best),
    undefined,
  );
  const away = nearest ? nearest.x > head.x : head.x > 55;
  const fits = (left: boolean) => (left ? head.x >= 22 : head.x <= 78);
  const opensLeft = fits(away) ? away : !away;
  const from = opensLeft ? head.x + BUBBLE_NIB - BUBBLE_SPAN : head.x - BUBBLE_NIB;
  const taller = others.filter((o) => o.x > from && o.x < from + BUBBLE_SPAN && o.y < head.y - GAP);
  const bottom = Math.min(head.y, ...taller.map((o) => o.y)) - GAP;
  return { at: head, opensLeft, bottom };
}

/** About how wide a bubble is, and how far its tail sits from its edge, in % of the scene. */
const BUBBLE_SPAN = 24;
const BUBBLE_NIB = 1.7;
const GAP = 1.5;

/**
 * Where a speech bubble goes (owner, 2026-11-28): just above the speaker's head, on the side
 * where it covers nobody (preferring the side away from the nearest person). If both sides
 * would cover someone, it takes the side with fewer and rises above their heads. A side with no
 * room (the speaker is near the edge) is used only if neither side has room.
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
  const others: { x: number; y: number; half: number }[] = [];
  for (const [id, actor] of Object.entries(stage.actors)) {
    const other = state[id];
    if (id === speaker || !other || other.hidden) continue;
    // A head (with hair or hat) is about 60 % of the figure's frame width.
    others.push({ ...headOf(actor, other), half: (actor.size[0] / SCENE_W) * 50 * 0.6 });
  }
  const nearest = others.reduce<(typeof others)[number] | undefined>(
    (best, o) => (!best || Math.abs(o.x - head.x) < Math.abs(best.x - head.x) ? o : best),
    undefined,
  );
  const preferLeft = nearest ? nearest.x > head.x : head.x > 55;
  const fits = (left: boolean) => (left ? head.x >= 22 : head.x <= 78);
  // The heads a bubble on that side would cover: inside its span and taller than its bottom.
  const covered = (left: boolean) => {
    const from = left ? head.x + BUBBLE_NIB - BUBBLE_SPAN : head.x - BUBBLE_NIB;
    const to = from + BUBBLE_SPAN;
    return others.filter((o) => o.x + o.half > from && o.x - o.half < to && o.y < head.y - GAP);
  };
  let sides = [preferLeft, !preferLeft].filter(fits);
  if (sides.length === 0) sides = [preferLeft, !preferLeft];
  let opensLeft = sides[0] ?? preferLeft;
  let under = covered(opensLeft);
  for (const side of sides.slice(1)) {
    const c = covered(side);
    if (c.length < under.length) {
      opensLeft = side;
      under = c;
    }
  }
  const bottom = Math.min(head.y, ...under.map((o) => o.y)) - GAP;
  return { opensLeft, bottom };
}
