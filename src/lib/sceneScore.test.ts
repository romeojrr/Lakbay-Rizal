import { describe, expect, it } from 'vitest';
import stops from '../../public/content/stops.json';
import { ambienceFor, scoreFor } from './sceneScore';

describe('scene scores', () => {
  it('gives each illustration a distinct long score, except the quiet ending', () => {
    const silent = new Set(['bagumbayan_1896', 'story_walk_1896', 'story_paco_1896']);
    const tracks = new Set<string>();
    const images = stops.flatMap(({ scene }) => [
      scene.image,
      ...Object.values(scene.places ?? {}).map((place) => place.image),
    ]);
    for (const image of new Set(images)) {
      const name = image.slice(image.lastIndexOf('/') + 1, -4);
      const score = scoreFor(name);
      if (silent.has(name)) {
        expect(score, name).toBeUndefined();
        expect(ambienceFor(name), name).toBeUndefined();
        continue;
      }
      expect(score, name).toBeDefined();
      if (!score) continue;
      expect(score.lead).toHaveLength(128);
      expect(score.bass).toHaveLength(128);
      expect(score.middle).toHaveLength(128);
      expect((score.lead.length * score.stepBeats * 60) / score.bpm).toBeGreaterThan(40);
      const track = JSON.stringify(score);
      expect(tracks.has(track), name).toBe(false);
      tracks.add(track);
    }
    expect(tracks.size).toBeGreaterThan(0);
  });

  it('places rain at the Biñan classroom and surf at Dapitan', () => {
    expect(ambienceFor('binan_1869')).toBe('rain');
    expect(ambienceFor('story_binan_1869')).toBeUndefined();
    expect(ambienceFor('dapitan_1893')).toBe('shore');
  });
});
