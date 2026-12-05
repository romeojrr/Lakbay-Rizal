type Voice = 'keys' | 'pluck' | 'flute' | 'strings';
export type Ambience = 'rain' | 'shore' | 'river' | 'wind' | 'train' | 'fire' | 'street';
type Harmony = 'warm' | 'wistful' | 'open' | 'tense';
type Cue = readonly [Voice, Harmony, number, number, string, string, Ambience?];

// Each picture has two motifs, written in scale degrees. Dots leave space between phrases.
// The final field adds a quiet environmental sound where it belongs in the picture.
const CUES: Record<string, Cue> = {
  calamba_1864: ['pluck', 'warm', 60, 72, '0.2.4.2.', '3..2.1..'],
  binan_1869: ['keys', 'wistful', 57, 62, '2..1...0', '4....2..', 'rain'],
  intramuros_1872: ['keys', 'warm', 62, 78, '0.1.2..4', '2..4.5..'],
  ust_1879: ['strings', 'tense', 55, 66, '0...2.1.', '3...1...'],
  barcelona_1882: ['pluck', 'open', 62, 84, '0.2.3..2', '4.3..1..', 'street'],
  madrid_1882: ['keys', 'wistful', 60, 74, '2.4..3..', '1.3..2..'],
  paris_1885: ['keys', 'warm', 60, 70, '2..4..1.', '0...2..3'],
  heidelberg_1886: ['flute', 'open', 60, 64, '0..2..3.', '4...2.1.', 'river'],
  wilhelmsfeld_1886: ['pluck', 'warm', 57, 67, '0.2..3..', '2...1..0'],
  leipzig_1886: ['keys', 'wistful', 59, 68, '0..1.2..', '3...2..0'],
  berlin_1887: ['pluck', 'tense', 58, 81, '0..2.3..', '1..2..4.'],
  leitmeritz_1887: ['keys', 'warm', 62, 76, '2.3..4..', '5..4.2..'],
  calamba_1887: ['strings', 'wistful', 57, 65, '0...2..4', '3...2.1.'],
  tokyo_1888: ['pluck', 'open', 59, 69, '3...2..0', '1..2..4.'],
  usa_1888: ['pluck', 'warm', 55, 89, '0.2..4.3', '1.3..2..', 'train'],
  london_1888: ['keys', 'open', 60, 60, '4....2..', '1...3...'],
  paris_1889: ['keys', 'warm', 63, 82, '0.2.4..5', '3..5..4.'],
  brussels_1890: ['strings', 'wistful', 58, 60, '2....1..', '0..2...3'],
  biarritz_1891: ['flute', 'open', 57, 67, '2...4..3', '1..2....', 'shore'],
  ghent_1891: ['keys', 'tense', 57, 73, '0.1...2.', '2..4.3..'],
  hongkong_1891: ['pluck', 'open', 61, 77, '0..2.4..', '3..1.2..', 'street'],
  tondo_1892: ['strings', 'tense', 56, 64, '0....1..', '3....2..'],
  dapitan_1893: ['pluck', 'warm', 57, 66, '0..2.4..', '3...2..0', 'shore'],
  fortsantiago_1896: ['strings', 'wistful', 55, 57, '0....2..', '1......0', 'fire'],
  makiling_1887: ['flute', 'open', 59, 61, '0..3...4', '2.....1.', 'wind'],
  malacanang_1887: ['keys', 'tense', 59, 66, '2...1..0', '0..2....', 'river'],
  story_ateneo_class_1872: ['keys', 'warm', 61, 75, '2..3.4..', '3..1.2..'],
  story_berlinroom_1886: ['strings', 'tense', 55, 59, '1...0...', '2.....1.'],
  story_binan_1869: ['flute', 'wistful', 59, 58, '0....2..', '4..3....'],
  // José and Paciano reach the aunt's house at nightfall (2026-12-05): the same night, a lower flute.
  story_binan_arrival_1869: ['flute', 'wistful', 57, 56, '0...2...', '3..1....'],
  story_blumentritt_1887: ['pluck', 'warm', 60, 75, '0.2..4..', '3.2..1..'],
  story_calamba_1891: ['strings', 'tense', 54, 60, '0...1...', '2...0...'],
  story_chalcot_1888: ['keys', 'open', 61, 64, '2...1.0.', '1...3..2'],
  story_chapel_1896: ['strings', 'wistful', 54, 55, '0...2...', '1.......'],
  story_chateaudif_1882: ['flute', 'open', 62, 66, '3...2..1', '0....2..', 'shore'],
  story_dapitan_map: ['keys', 'warm', 61, 71, '0..2..3.', '4..2..1.'],
  story_dapitan_steamer_1892: ['flute', 'wistful', 57, 65, '0..2.1..', '3....2..', 'shore'],
  story_deck_1888: ['flute', 'open', 55, 68, '0...2..4', '3..2...1', 'shore'],
  story_dresden_1886: ['keys', 'warm', 59, 72, '2..4...5', '3..2....', 'river'],
  story_eliada_1891: ['keys', 'wistful', 62, 64, '4..3...2', '0....1..', 'shore'],
  story_eyeclinic_1886: ['keys', 'open', 63, 68, '1...2..3', '2..0....'],
  story_ghent_1891: ['strings', 'tense', 56, 62, '2....1..', '0....3..'],
  story_laguna_1870: ['pluck', 'open', 58, 66, '0..1..3.', '4...2...', 'river'],
  story_luna_fencing_1889: ['pluck', 'tense', 60, 80, '0.1..3.2', '2..3.1..'],
  story_lunastudio_1885: ['keys', 'warm', 59, 74, '0..2.4..', '5...3..2'],
  story_madrid_banquet_1884: ['pluck', 'warm', 62, 87, '2.4.5..4', '3.2..4..'],
  story_manilabay_1882: ['flute', 'wistful', 58, 62, '0...2.3.', '2....1..', 'shore'],
  story_montjuic_1896: ['strings', 'tense', 55, 56, '1.....0.', '2....0..', 'wind'],
  story_niagara_1888: ['flute', 'open', 57, 72, '0..2..4.', '3...1..2', 'river'],
  story_pasig_1868: ['pluck', 'warm', 58, 70, '0.2...1.', '2.4..3..', 'river'],
  story_railway_1892: ['pluck', 'tense', 57, 86, '0.2.1..0', '3.2..1..', 'train'],
  story_rome_1887: ['keys', 'warm', 61, 68, '2..4..3.', '1....2..'],
  story_sandakan_1892: ['flute', 'open', 60, 72, '0.1..3..', '4..2....', 'shore'],
  story_sfbay_1888: ['pluck', 'open', 59, 75, '0..3.4..', '2.1...2.', 'shore'],
  story_suez_1882: ['flute', 'wistful', 55, 70, '0..2...4', '3...2..1', 'wind'],
  story_vicarage_1886: ['keys', 'warm', 57, 64, '0..1...2', '4...3..2'],
};

const SCALES: Record<Harmony, number[]> = {
  warm: [0, 2, 4, 5, 7, 9, 11],
  wistful: [0, 2, 3, 5, 7, 8, 10],
  open: [0, 2, 4, 7, 9],
  tense: [0, 2, 3, 5, 7, 9, 10],
};

const CHORDS = {
  warm: [0, 3, 5, 4],
  wistful: [0, 5, 2, 4],
  open: [0, 2, 1, 3],
  tense: [0, 1, 5, 4],
};

const WAVES: Record<Voice, OscillatorType> = {
  keys: 'sine',
  pluck: 'triangle',
  flute: 'sine',
  strings: 'triangle',
};

export function scoreFor(name: string) {
  const cue = CUES[name];
  if (!cue) return undefined;
  const [voice, harmony, root, bpm, first, second] = cue;
  const scale = SCALES[harmony];
  const lead: (number | null)[] = [];
  const bass: (number | null)[] = [];
  const middle: (number | null)[] = [];
  // Develop the two motifs over sixteen bars, leaving entire bars and the turnaround open.
  for (const [bar, phrase] of [
    first,
    second,
    '..2.....',
    first,
    second,
    '........',
    first,
    second,
    '..1...2.',
    first,
    second,
    '........',
    second,
    first,
    '2...0...',
    '........',
  ].entries()) {
    const chord = CHORDS[harmony][bar === 15 ? 0 : bar % 4] ?? 0;
    for (const [step, mark] of [...phrase].entries()) {
      lead.push(mark === '.' ? null : chord + Number(mark) - (bar >= 12 ? 1 : 0));
      bass.push(step === 0 ? chord - scale.length : null);
      middle.push(step === (bar % 2 ? 4 : 2) && bar !== 15 ? chord + 2 - scale.length : null);
    }
  }
  return {
    bpm,
    root,
    scale,
    lead,
    bass,
    middle,
    voice,
    stepBeats: 0.5,
    leadWave: WAVES[voice],
    pluck: voice === 'pluck' || voice === 'keys',
  };
}

export const ambienceFor = (name: string) => CUES[name]?.[6];
