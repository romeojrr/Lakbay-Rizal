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

  it("a walk takes about a child's pace, never too fast or too slow", () => {
    expect(walkMs(1)).toBe(400);
    expect(walkMs(16)).toBe(1760);
    expect(walkMs(-50)).toBe(2200);
  });
});
