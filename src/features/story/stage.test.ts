import { describe, expect, it } from 'vitest';
import { realContent } from '../../test/content';
import { bubblePlace, headOf, stageAt, walkMs } from './stage';
import { buildSteps } from './steps';

const calamba = realContent().stops.find((s) => s.id === 'calamba-1861');
if (!calamba || !calamba.scene.stage) throw new Error('calamba-1861 has no stage');
const stage = calamba.scene.stage;
const steps = buildSteps(calamba.chapters);
const lineStep = (chapter: number, line: number) =>
  steps.findIndex((s) => s.kind === 'line' && s.chapter === chapter && s.line === line);

describe('living scenes (v2.5 trial: Calamba 1861)', () => {
  it('chapter 1: at "come and look" José comes to her side and she points toward Makiling', () => {
    const before = stageAt(stage, calamba.chapters, steps, lineStep(0, 0) - 1);
    const after = stageAt(stage, calamba.chapters, steps, lineStep(0, 0));
    expect(before['jose-child']?.x).toBe(40);
    expect(after['jose-child']).toMatchObject({ x: 53, face: 'right' });
    expect(after.teodora?.pose).toBe('point');
    // A gesture lasts one step only.
    const later = stageAt(stage, calamba.chapters, steps, lineStep(0, 0) + 1);
    expect(later.teodora?.pose).toBeUndefined();
  });

  it('the bubble sits just above the speaker and opens away from the other person', () => {
    // Chapter 4: José (x 76) speaks with his mother on his left: it opens to the right.
    const state = stageAt(stage, calamba.chapters, steps, lineStep(3, 1));
    const place = bubblePlace(stage, state, 'jose-child');
    const jose = stage.actors['jose-child'];
    const now = state['jose-child'];
    if (!jose || !now) throw new Error('no José');
    expect(place.opensLeft).toBe(false);
    expect(place.bottom).toBeCloseTo(headOf(jose, now).y - 1.5);
    // Chapter 1: she (x 61.2) speaks with José on her left (x 53): it opens to the right.
    const first = stageAt(stage, calamba.chapters, steps, lineStep(0, 0));
    expect(bubblePlace(stage, first, 'teodora').opensLeft).toBe(false);
  });

  it('he turns away at "not where anyone can see" (chapter 4), seen from behind', () => {
    const state = stageAt(stage, calamba.chapters, steps, lineStep(3, 1));
    expect(state['jose-child']).toMatchObject({ x: 76, back: true });
  });

  it('positions carry over, and going Back undoes a move', () => {
    const closer = stageAt(stage, calamba.chapters, steps, lineStep(2, 1));
    const next = stageAt(stage, calamba.chapters, steps, lineStep(2, 2));
    expect(closer['jose-child']?.x).toBe(66.5);
    expect(next['jose-child']?.x).toBe(66.5); // still there on the next line
    const back = stageAt(stage, calamba.chapters, steps, lineStep(2, 1) - 1);
    expect(back['jose-child']?.x).toBeCloseTo(69.8);
  });

  it('every speaker who is on the scene stands on the stage, with a head for the bubble', () => {
    for (const chapter of calamba.chapters) {
      for (const line of chapter.lines) {
        if (!line.onScene) continue;
        const actor = stage.actors[line.speaker];
        expect(actor, line.speaker).toBeDefined();
        if (!actor) continue;
        const head = headOf(actor, { x: actor.x, face: actor.faces, back: false });
        expect(head.y).toBeGreaterThan(0);
        expect(head.y).toBeLessThan(actor.y);
      }
    }
  });

  it('the speaker turns to the person they talk to, and that person turns back', () => {
    // Chapter 3: she (x 61.2) reads to José (x 69.8, on her right).
    const reading = stageAt(stage, calamba.chapters, steps, lineStep(2, 0));
    expect(reading.teodora?.face).toBe('right');
    expect(reading['jose-child']?.face).toBe('left');
    // A line's own direction wins: at "come and look" both look toward Makiling.
    const look = stageAt(stage, calamba.chapters, steps, lineStep(0, 0));
    expect(look.teodora?.face).toBe('right');
    // Someone turned away stays turned away.
    const away = stageAt(stage, calamba.chapters, steps, lineStep(3, 1));
    expect(away['jose-child']?.back).toBe(true);
  });

  it('a bubble beside a taller person does not rise when it does not cover them', () => {
    // Chapter 3: José (x 66.5) speaks beside his mother (x 61.2): it opens right, over nobody.
    const state = stageAt(stage, calamba.chapters, steps, lineStep(2, 1));
    const jose = stage.actors['jose-child'];
    const now = state['jose-child'];
    if (!jose || !now) throw new Error('no José');
    expect(bubblePlace(stage, state, 'jose-child')).toEqual({
      opensLeft: false,
      bottom: headOf(jose, now).y - 1.5,
    });
  });

  it("a walk takes about a child's pace, never too fast or too slow", () => {
    expect(walkMs(1)).toBe(400);
    expect(walkMs(16)).toBe(1760);
    expect(walkMs(-50)).toBe(2200);
  });
});

describe('living scenes in every stop', () => {
  const staged = realContent().stops.filter((s) => s.scene.stage);

  it('every stop but the last has a stage', () => {
    expect(staged.length).toBe(realContent().stops.length - 1);
  });

  for (const stop of staged) {
    const stopStage = stop.scene.stage;
    if (!stopStage) continue;
    const stopSteps = buildSteps(stop.chapters);

    it(`${stop.id}: every speaker on the scene stands on the stage, and extras never turn`, () => {
      for (const chapter of stop.chapters) {
        for (const line of chapter.lines) {
          if (line.onScene) expect(stopStage.actors[line.speaker], line.speaker).toBeDefined();
        }
      }
      stopSteps.forEach((_, i) => {
        const state = stageAt(stopStage, stop.chapters, stopSteps, i);
        for (const [id, actor] of Object.entries(stopStage.actors)) {
          if (id.startsWith('extra-')) expect(state[id]?.face).toBe(actor.face ?? actor.faces);
          const x = state[id]?.x ?? -1;
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThanOrEqual(100);
        }
      });
    });
  }
});
