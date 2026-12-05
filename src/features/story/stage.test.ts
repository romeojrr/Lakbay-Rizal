import { describe, expect, it } from 'vitest';
import { realContent } from '../../test/content';
import { bubblePlace, headOf, stageAt, walkMs } from './stage';
import { buildSteps } from './steps';

const calamba = realContent().stops.find((s) => s.id === 'calamba-1861');
if (!calamba || !calamba.scene.stage) throw new Error('calamba-1861 has no stage');
const stage = calamba.scene.stage;
const steps = buildSteps(calamba.chapters);
// A line found by its first words (chapters now mix narration and dialogue, 2026-12-05).
const said = (start: string) =>
  steps.findIndex(
    (s) =>
      s.kind === 'line' &&
      calamba.chapters[s.chapter]?.lines[s.line]?.text.startsWith(start) === true,
  );

describe('living scenes (v2.5 trial: Calamba 1861)', () => {
  it('chapter 1: at "come and look" José comes to her side and she points toward Makiling', () => {
    const before = stageAt(stage, calamba.chapters, steps, said('José, come and look') - 1);
    const after = stageAt(stage, calamba.chapters, steps, said('José, come and look'));
    expect(before['jose-child']?.x).toBe(40);
    expect(after['jose-child']).toMatchObject({ x: 53, face: 'right' });
    expect(after.teodora?.pose).toBe('point');
    // A gesture lasts one step only.
    const later = stageAt(stage, calamba.chapters, steps, said('José, come and look') + 1);
    expect(later.teodora?.pose).toBeUndefined();
  });

  it('the bubble sits just above the speaker and opens away from the other person', () => {
    // Chapter 4: José (x 69.8) speaks with his mother on his left: it opens to the right.
    const state = stageAt(stage, calamba.chapters, steps, said('Biñan, where Father'));
    const place = bubblePlace(stage, state, 'jose-child');
    const jose = stage.actors['jose-child'];
    const now = state['jose-child'];
    if (!jose || !now) throw new Error('no José');
    expect(place.opensLeft).toBe(false);
    expect(place.bottom).toBeCloseTo(headOf(jose, now).y - 1.5);
    // Chapter 1: she (x 61.2) speaks with José on her left (x 53): it opens to the right.
    const first = stageAt(stage, calamba.chapters, steps, said('José, come and look'));
    expect(bubblePlace(stage, first, 'teodora').opensLeft).toBe(false);
  });

  it('he looks out across the lake (chapter 2), seen from behind', () => {
    const state = stageAt(stage, calamba.chapters, steps, said('Do the people across'));
    expect(state['jose-child']).toMatchObject({ x: 82, back: true });
  });

  it('positions carry over, and going Back undoes a move', () => {
    const closer = stageAt(stage, calamba.chapters, steps, said('A story? Inside'));
    const next = stageAt(stage, calamba.chapters, steps, said('See that you do not'));
    expect(closer['jose-child']?.x).toBe(66.5);
    expect(next['jose-child']?.x).toBe(66.5); // still there on the next line
    const back = stageAt(stage, calamba.chapters, steps, said('A story? Inside') - 1);
    expect(back['jose-child']?.x).toBeCloseTo(69.8);
  });

  it('every speaker who is on the scene stands on the stage, with a head for the bubble', () => {
    for (const chapter of calamba.chapters) {
      for (const line of chapter.lines) {
        if (!line.onScene) continue;
        const actor = stage.actors[line.speaker];
        expect(actor, line.speaker).toBeDefined();
        if (!actor) continue;
        const head = headOf(actor, { x: actor.x, face: actor.faces, back: false, hidden: false });
        expect(head.y).toBeGreaterThan(0);
        expect(head.y).toBeLessThan(actor.y);
      }
    }
  });

  it('the speaker turns to the person they talk to, and that person turns back', () => {
    // Chapter 3: she (x 61.2) reads to José (x 69.8, on her right).
    const reading = stageAt(stage, calamba.chapters, steps, said('I am going to read'));
    expect(reading.teodora?.face).toBe('right');
    expect(reading['jose-child']?.face).toBe('left');
    // A line's own direction wins: at "come and look" both look toward Makiling.
    const look = stageAt(stage, calamba.chapters, steps, said('José, come and look'));
    expect(look.teodora?.face).toBe('right');
    // "But the light is so beautiful": he turns away, as the line says.
    const away = stageAt(stage, calamba.chapters, steps, said('But the light'));
    expect(away['jose-child']?.back).toBe(true);
  });

  it('a bubble beside a taller person does not rise when it does not cover them', () => {
    // Chapter 3: José (x 66.5) speaks beside his mother (x 61.2): it opens right, over nobody.
    const state = stageAt(stage, calamba.chapters, steps, said('A story? Inside'));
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
          // Phase 2: whoever speaks in the scene is in it (not before they arrive).
          const step = stopSteps[i];
          const line =
            step?.kind === 'line' ? stop.chapters[step.chapter]?.lines[step.line] : undefined;
          if (line?.onScene && !line.place && line.speaker === id) {
            expect(state[id]?.hidden, `${id} speaks while not in the scene`).toBe(false);
          }
          const x = state[id]?.x ?? -1;
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThanOrEqual(100);
        }
      });
    });
  }
});

describe('Phase 2: people arrive when the story brings them', () => {
  const berlin = realContent().stops.find((s) => s.id === 'berlin-1887');
  if (!berlin?.scene.stage) throw new Error('berlin-1887 has no stage');
  const berlinStage = berlin.scene.stage;
  const berlinSteps = buildSteps(berlin.chapters);
  const firstOf = (chapter: number) => berlinSteps.findIndex((s) => s.chapter === chapter);

  it('Viola is not in the print works until he reaches Berlin (chapter 3)', () => {
    expect(stageAt(berlinStage, berlin.chapters, berlinSteps, firstOf(1)).viola?.hidden).toBe(true);
    expect(stageAt(berlinStage, berlin.chapters, berlinSteps, firstOf(2)).viola?.hidden).toBe(
      false,
    );
  });

  it('nobody turns to someone who is not there', () => {
    // Chapter 1: Rizal speaks; Viola (not there yet) does not turn to him.
    const line = berlinSteps.findIndex((s) => s.kind === 'line' && s.chapter === 0);
    const state = stageAt(berlinStage, berlin.chapters, berlinSteps, line);
    expect(state.viola?.face).toBe(
      berlinStage.actors.viola?.face ?? berlinStage.actors.viola?.faces,
    );
  });
});

describe('Story as conversation (Biñan trial)', () => {
  const binan = realContent().stops.find((s) => s.id === 'binan-1869');
  if (!binan?.scene.stage) throw new Error('binan-1869 has no stage');
  const binanStage = binan.scene.stage;
  const binanSteps = buildSteps(binan.chapters);
  const at = (chapter: number, line: number) =>
    binanSteps.findIndex((s) => s.kind === 'line' && s.chapter === chapter && s.line === line);

  it('narration and dialogue take turns: a line comes right after its paragraph', () => {
    const first = binanSteps.findIndex((s) => s.chapter === 1 && s.kind === 'line');
    const before = binanSteps[first - 1];
    expect(before).toMatchObject({ kind: 'narration', chapter: 1, paragraph: 0 });
  });

  it('Paciano walks in with him in chapter 2 and is gone in chapter 3', () => {
    expect(stageAt(binanStage, binan.chapters, binanSteps, at(1, 0)).paciano?.hidden).toBe(false);
    expect(stageAt(binanStage, binan.chapters, binanSteps, at(2, 0)).paciano?.hidden).toBe(true);
  });

  it('a line said to someone turns them to each other, even past a nearer person', () => {
    // The teacher (x 18) asks José (x 38); Guevarra (x 30) stands between them.
    const state = stageAt(binanStage, binan.chapters, binanSteps, at(1, 1));
    expect(state.justiniano?.face).toBe('right');
    expect(state['jose-boy']?.face).toBe('left');
  });
});
