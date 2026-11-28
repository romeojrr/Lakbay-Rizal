import { describe, expect, it } from 'vitest';
import { realContent } from '../../test/content';
import { bubbleBottom, headOf, stageAt, walkMs } from './stage';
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

  it('the speech bubble sits above every head on the stage', () => {
    const state = stageAt(stage, calamba.chapters, steps, lineStep(3, 1));
    const heads = Object.entries(stage.actors).map(([id, actor]) => {
      const now = state[id];
      return now ? headOf(actor, now).y : 100;
    });
    expect(bubbleBottom(stage, state)).toBeLessThan(Math.min(...heads));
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
