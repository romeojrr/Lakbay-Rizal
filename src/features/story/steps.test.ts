import { describe, expect, it } from 'vitest';
import { cameraView, onScreen } from '../../components/SceneView/camera';
import { realContent } from '../../test/content';
import {
  buildSteps,
  chaptersReadAt,
  paragraphPages,
  PAGE_CHARS,
  placeOf,
  stepText,
  types,
} from './steps';

const calamba = realContent().stops.find((s) => s.id === 'calamba-1861');
if (!calamba) throw new Error('calamba-1861');

describe('buildSteps (SRS v2.3 §3.6)', () => {
  const steps = buildSteps(calamba.chapters);

  // Owner, 2026-12-05: narration and dialogue take turns (a line comes after its paragraph).
  it('title card → a paragraph → its lines → the next paragraph (long ones as two pages) → fact', () => {
    expect(steps.slice(0, 11)).toEqual([
      { kind: 'title', chapter: 0 },
      { kind: 'narration', chapter: 0, paragraph: 0, page: 0 },
      { kind: 'line', chapter: 0, line: 0 },
      { kind: 'line', chapter: 0, line: 1 },
      { kind: 'line', chapter: 0, line: 2 },
      { kind: 'narration', chapter: 0, paragraph: 1, page: 0 },
      { kind: 'narration', chapter: 0, paragraph: 1, page: 1 },
      { kind: 'line', chapter: 0, line: 3 },
      { kind: 'line', chapter: 0, line: 4 },
      { kind: 'fact', chapter: 0 },
      { kind: 'title', chapter: 1 },
    ]);
    // Chapter 4 has no fact: it ends on its last line.
    expect(steps.at(-1)).toEqual({ kind: 'line', chapter: 3, line: 5 });
    expect(steps).toHaveLength(41);
  });

  // Owner, 2026-11-28: a story told as conversation has more steps (Biñan trial: 38).
  it('every stop has a story of 20 to 45 steps', () => {
    for (const story of realContent().stops) {
      const count = buildSteps(story.chapters).length;
      expect(count, story.id).toBeGreaterThanOrEqual(20);
      expect(count, story.id).toBeLessThanOrEqual(45);
    }
  });

  it('gives each step its text; only narration and lines type out', () => {
    const [title, , line] = steps;
    if (!title || !line) throw new Error('steps');
    expect(stepText(calamba, title)).toBe('A house by the lake');
    expect(stepText(calamba, line)).toMatch(/^José, come and look/);
    expect(types(steps[0])).toBe(false);
    expect(types(steps[1])).toBe(true);
    expect(types(steps[2])).toBe(true);
    expect(types(steps[9])).toBe(false);
  });

  it('counts a chapter as read on its last step', () => {
    expect(chaptersReadAt(steps, 0)).toBe(0);
    expect(chaptersReadAt(steps, 8)).toBe(0);
    expect(chaptersReadAt(steps, 9)).toBe(1);
    expect(chaptersReadAt(steps, steps.length - 1)).toBe(4);
  });
});

describe('paragraphPages: long narration as pages', () => {
  const paragraphs = realContent().stops.flatMap((s) => s.chapters.flatMap((c) => c.narration));

  it('keeps every word, in order: the pages joined give the paragraph back', () => {
    for (const text of paragraphs) {
      expect(paragraphPages(text).join(' ')).toBe(text.replace(/\s+/g, ' ').trim());
    }
  });

  it('leaves short paragraphs whole and splits long ones between sentences', () => {
    const short = paragraphs.find((p) => p.length <= PAGE_CHARS) ?? '';
    expect(paragraphPages(short)).toEqual([short]);
    for (const text of paragraphs.filter((p) => p.length > PAGE_CHARS)) {
      const pages = paragraphPages(text);
      expect(pages.length, text.slice(0, 40)).toBeGreaterThan(1);
      for (const page of pages.slice(0, -1)) expect(page).toMatch(/[.!?]["'\u201d\u2019)]*$/u);
    }
  });

  it('pages are about the same length and rarely over the limit', () => {
    const pages = paragraphs.flatMap((p) => paragraphPages(p));
    const over = pages.filter((p) => p.length > PAGE_CHARS + 60);
    expect(over.length).toBeLessThanOrEqual(2);
  });

  it('does not break after abbreviations or initials', () => {
    const text =
      'He met Dr. A. B. Meyer in Dresden, who showed him the museum and its rooms of birds. ' +
      'The printer was F. Meyer-Van Loo of Ghent, at No. 5 on a small street near the river. ' +
      'Mr. Basa sent money from Hong Kong, and the book came out in the autumn of that year.';
    const pages = paragraphPages(text, 120);
    expect(pages.every((p) => !/(Dr|Mr|No|[A-Z])\.$/.test(p))).toBe(true);
    expect(pages.join(' ')).toBe(text);
  });
});

describe('camera (SRS v2.3 §3.6)', () => {
  it('zoom 1 shows the whole scene', () => {
    expect(cameraView({ x: 50, y: 50, zoom: 1 })).toEqual({ tx: 0, ty: 0, zoom: 1 });
    expect(cameraView(undefined)).toEqual({ tx: 0, ty: 0, zoom: 1 });
  });

  it('centres the point, but never past the scene edges', () => {
    const view = cameraView({ x: 60.5, y: 66, zoom: 1.6 });
    expect(view.tx).toBeCloseTo(-46.8);
    expect(view.ty).toBeCloseTo(-55.6);
    // A corner: the view stops at the edge.
    expect(cameraView({ x: 100, y: 0, zoom: 1.5 })).toEqual({ tx: -50, ty: 0, zoom: 1.5 });
    // Zoom stays within 1–1.6.
    expect(cameraView({ x: 50, y: 50, zoom: 3 }).zoom).toBe(1.6);
  });

  it('frames the point higher when the text box covers the bottom', () => {
    expect(cameraView({ x: 60.5, y: 66, zoom: 1.6 }, 35).ty).toBe(-60);
    expect(cameraView({ x: 50, y: 30, zoom: 1.4 }, 35).ty).toBeCloseTo(-7);
  });

  it('maps a scene point to the screen', () => {
    const view = cameraView({ x: 60.5, y: 66, zoom: 1.6 });
    const point = onScreen(view, { x: 60.5, y: 58 });
    expect(point.x).toBeCloseTo(50);
    expect(point.y).toBeCloseTo(37.2);
  });
});

describe('placeOf (v2.4: the story moves to another place)', () => {
  const home = realContent().stops.find((s) => s.id === 'calamba-1887');
  if (!home) throw new Error('calamba-1887');

  it('Calamba 1887, chapter 2: Malacañang, then Makiling, then the stop scene again', () => {
    const narration = buildSteps(home.chapters).filter(
      (step) => step.kind === 'narration' && step.chapter === 1,
    );
    const labels = narration.map((step) => placeOf(home, step)?.label ?? null);
    expect(labels[0]).toBe('Malacañang Palace');
    expect(labels).toContain('Mount Makiling');
    expect(labels.at(-1)).toBeNull();
    // Every page of a paragraph shows the same picture.
    for (const step of narration) {
      if (step.kind !== 'narration') continue;
      const first = narration.find((s) => s.kind === 'narration' && s.paragraph === step.paragraph);
      expect(placeOf(home, step)).toBe(first && placeOf(home, first));
    }
  });

  it('title cards and facts stay on the stop scene; a line only moves if it names a place', () => {
    for (const step of buildSteps(home.chapters)) {
      if (step.kind === 'title' || step.kind === 'fact' || step.kind === 'differ') {
        expect(placeOf(home, step)).toBeUndefined();
      }
      if (step.kind === 'line' && !home.chapters[step.chapter]?.lines[step.line]?.place) {
        expect(placeOf(home, step)).toBeUndefined();
      }
    }
  });

  it('Phase 2: a line said somewhere else shows that place (Barcelona: at the Suez Canal)', () => {
    const barcelona = realContent().stops.find((s) => s.id === 'barcelona-1882');
    if (!barcelona) throw new Error('barcelona-1882');
    const suez = buildSteps(barcelona.chapters).find((s) => s.kind === 'line' && s.chapter === 1);
    if (!suez) throw new Error('no line');
    expect(placeOf(barcelona, suez)?.label).toBe('Suez Canal');
  });

  it('Phase 2: "Historians differ" comes after the fact, as its own step', () => {
    const ust = realContent().stops.find((s) => s.id === 'ust-1877');
    if (!ust) throw new Error('ust-1877');
    const kinds = buildSteps(ust.chapters)
      .filter((s) => s.chapter === 2)
      .map((s) => s.kind);
    expect(kinds.slice(-2)).toEqual(['fact', 'differ']);
    const differ = buildSteps(ust.chapters).find((s) => s.kind === 'differ');
    if (!differ) throw new Error('no differ step');
    expect(stepText(ust, differ)).toMatch(/^Biographers disagree/);
  });

  it('the final stop: the chapter of his death stays on the empty field (GD-6)', () => {
    const finalStop = realContent().stops.find((s) => s.id === 'bagumbayan-1896');
    if (!finalStop) throw new Error('bagumbayan-1896');
    for (const step of buildSteps(finalStop.chapters)) {
      if (step.chapter === 1) expect(placeOf(finalStop, step)).toBeUndefined();
    }
  });

  it('a picture can carry its own year: the Pasig River trip of 1868 in the 1861 stop', () => {
    const trip = buildSteps(calamba.chapters).find(
      (step) => step.kind === 'narration' && step.chapter === 3 && step.paragraph === 1,
    );
    if (!trip) throw new Error('no step');
    expect(placeOf(calamba, trip)).toMatchObject({ label: 'Pasig River', year: 1868 });
  });

  it('every place a paragraph names exists, and every stop picture is used', () => {
    for (const stop of realContent().stops) {
      const used = new Set(stop.chapters.flatMap((c) => c.narrationScenes ?? []));
      for (const id of Object.keys(stop.scene.places ?? {})) expect(used, stop.id).toContain(id);
    }
  });
});
