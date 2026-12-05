"""v2.5 living scenes: split each stop's scene into a background plate and its people.

For every scene script it runs build() twice with a few functions watched:
  1. as usual, noting each person pasted in (which chars.* call made them, where, mirrored or
     not) and every shadow() call;
  2. with the people left out, and the feet shadows under them skipped: the plate.
Then it checks that the plate with the people pasted back is the original picture, pixel for
pixel, except inside the skipped shadows, and that every figure can be drawn again exactly
from its recorded chars.* call. Only then does it write:
  out/stage/<scene>_plate.png
  out/stage/actors/<stop>_<actor>.png (+ _walk1, _walk2 for figures whose legs show)
  out/stage/manifest.json (positions, sizes, facing, the speaker each figure is)

Run: python export_stage.py            (all stops)  or  python export_stage.py binan-1869
"""
import importlib
import json
import sys

import numpy as np
from PIL import Image

import chars
from common import W, H

# stop id → (scene script, shipped scene name)
SCENES = {
    'binan-1869': ('scene_binan', 'binan_1869'),
    'ateneo-1872': ('scene_manila', 'intramuros_1872'),
    'ust-1877': ('scene_ust', 'ust_1879'),
    'barcelona-1882': ('scene_barcelona', 'barcelona_1882'),
    'madrid-1882': ('scene_madrid', 'madrid_1882'),
    'paris-1885': ('scene_paris1885', 'paris_1885'),
    'heidelberg-1886': ('scene_heidelberg', 'heidelberg_1886'),
    'wilhelmsfeld-1886': ('scene_wilhelmsfeld', 'wilhelmsfeld_1886'),
    'leipzig-1886': ('scene_leipzig', 'leipzig_1886'),
    'berlin-1887': ('scene_berlin', 'berlin_1887'),
    'leitmeritz-1887': ('scene_leitmeritz', 'leitmeritz_1887'),
    'calamba-1887': ('scene_calamba1887', 'calamba_1887'),
    'japan-1888': ('scene_tokyo', 'tokyo_1888'),
    'usa-1888': ('scene_usa', 'usa_1888'),
    'london-1888': ('scene_london', 'london_1888'),
    'paris-1889': ('scene_paris1889', 'paris_1889'),
    'brussels-1890': ('scene_brussels', 'brussels_1890'),
    'biarritz-1891': ('scene_biarritz', 'biarritz_1891'),
    'ghent-1891': ('scene_ghent', 'ghent_1891'),
    'hongkong-1891': ('scene_hongkong', 'hongkong_1891'),
    'manila-1892': ('scene_tondo', 'tondo_1892'),
    'dapitan-1892': ('scene_dapitan', 'dapitan_1893'),
    'fortsantiago-1896': ('scene_fortsantiago', 'fortsantiago_1896'),
}

FUNCS = ('man', 'woman', 'child')
_orig = {name: getattr(chars, name) for name in FUNCS}
_orig_transpose = Image.Image.transpose
_orig_composite = Image.Image.alpha_composite

# id(image) → {'fn', 'kwargs', 'flipped'}
made = {}
placed = []
mode = {'plate': False}


def _watch(name):
    def wrapped(*args, **kwargs):
        if args:
            raise RuntimeError(f'chars.{name} called with positional args: record them by name')
        im = _orig[name](**kwargs)
        made[id(im)] = {'fn': name, 'kwargs': kwargs, 'flipped': False, 'image': im}
        return im
    return wrapped


def _transpose(self, method):
    out = _orig_transpose(self, method)
    src = made.get(id(self))
    if src is not None and method == Image.FLIP_LEFT_RIGHT:
        made[id(out)] = {**src, 'flipped': not src['flipped'], 'image': out}
    return out


def _composite(self, im, dest=(0, 0), source=(0, 0)):
    info = made.get(id(im))
    if info is not None and self.size == (W, H):
        placed.append({**info, 'x': int(dest[0]), 'top': int(dest[1]), 'w': im.width, 'h': im.height})
        if mode['plate']:
            return None
    return _orig_composite(self, im, dest, source)


def run(module_name, plate, skip):
    """Run a scene's build(); `skip(args)` says which shadow() calls to leave out."""
    for name in FUNCS:
        setattr(chars, name, _watch(name))
    Image.Image.transpose = _transpose
    Image.Image.alpha_composite = _composite
    made.clear()
    placed.clear()
    mode['plate'] = plate
    sys.modules.pop(module_name, None)
    mod = importlib.import_module(module_name)
    shadows = []
    orig_shadow = mod.shadow

    def shadow(c, x0, y0, x1, y1, d=-1):
        shadows.append((x0, y0, x1, y1))
        if skip((x0, y0, x1, y1)):
            return None
        return orig_shadow(c, x0, y0, x1, y1, d)

    mod.shadow = shadow
    try:
        result = mod.build()
    finally:
        for name in FUNCS:
            setattr(chars, name, _orig[name])
        Image.Image.transpose = _orig_transpose
        Image.Image.alpha_composite = _orig_composite
    image = result[0] if isinstance(result, tuple) else result
    return image.convert('RGB'), list(placed), shadows


def feet_box(p):
    """Where a figure's feet stand: its width, a few rows around the bottom of its frame."""
    bottom = p['top'] + p['h'] - 3
    return (p['x'], bottom - 8, p['x'] + p['w'], bottom + 8)


def overlaps(a, b):
    return a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]


def ellipse_mask(box):
    x0, y0, x1, y1 = box
    yy, xx = np.mgrid[0:H, 0:W]
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    rx, ry = max(1, (x1 - x0) / 2 + 1), max(1, (y1 - y0) / 2 + 1)
    return ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1.0


def export(stop, stops_json):
    module_name, scene_name = SCENES[stop]
    original, people, shadows = run(module_name, plate=False, skip=lambda box: False)
    shipped = np.array(Image.open(f'../assets/scenes/{scene_name}.png').convert('RGB'))
    if not (np.array(original) == shipped).all():
        raise SystemExit(f'{stop}: the script no longer draws the shipped picture')
    feet = [feet_box(p) for p in people]
    is_feet_shadow = lambda box: any(overlaps(box, f) for f in feet)
    skipped = [s for s in shadows if is_feet_shadow(s)]
    plate, again, _ = run(module_name, plate=True, skip=is_feet_shadow)
    if len(again) != len(people):
        raise SystemExit(f'{stop}: the people differ between the two runs')

    # Check 1: plate + people = the original, except where the feet shadows were.
    check = plate.convert('RGBA')
    for p in people:
        _orig_composite(check, p['image'], (p['x'], p['top']))
    diff = (np.array(check.convert('RGB')) != np.array(original)).any(axis=2)
    allowed = np.zeros((H, W), bool)
    for s in skipped:
        allowed |= ellipse_mask(s)
    stray = int((diff & ~allowed).sum())
    if stray:
        raise SystemExit(f'{stop}: {stray} pixels differ outside the feet shadows')

    # Check 2: each figure draws again exactly from its recorded call.
    stop_data = next(s for s in stops_json if s['id'] == stop)
    anchors = stop_data['scene'].get('speakerAnchors') or {}
    actors, files = {}, {}
    # Which figure is which speaker: each speaker's anchor (set in the content) goes to the
    # nearest figure, by the anchor kit2.place() would give it (x centre, top of the head).
    spots = []
    for i, p in enumerate(people):
        spots.append(((p['x'] + p['w'] / 2) / W * 100, (p['top'] - 7) / H * 100))
    name_of = {}
    for sid, a in sorted(anchors.items(), key=lambda kv: kv[1]['x']):
        best = min((i for i in range(len(people)) if i not in name_of),
                   key=lambda i: abs(spots[i][0] - a['x']) + abs(spots[i][1] - a['y']) / 4, default=None)
        if best is not None and abs(spots[best][0] - a['x']) <= 4 and abs(spots[best][1] - a['y']) <= 4:
            name_of[best] = sid
    used = set(name_of.values())
    for i, p in enumerate(people):
        redraw = _orig[p['fn']](**p['kwargs'])
        drawn = _orig_transpose(p['image'], Image.FLIP_LEFT_RIGHT) if p['flipped'] else p['image']
        if not (np.array(redraw) == np.array(drawn)).all():
            raise SystemExit(f'{stop}: figure {i} does not draw again the same')
        speaker = name_of.get(i, f'extra-{i + 1}')
        frames = {'stand': redraw}
        if p['fn'] in ('man', 'child') and not p['kwargs'].get('cassock'):
            frames['walk1'] = _orig[p['fn']](**{**p['kwargs'], 'stride': 1})
            frames['walk2'] = _orig[p['fn']](**{**p['kwargs'], 'stride': 2})
        base = f'/assets/scenes/actors/{stop}_{speaker}'
        actor = {
            'sprite': base + '.png',
            'size': [p['w'], p['h']],
            'x': round((p['x'] + p['w'] / 2) / W * 100, 2),
            'y': round((p['top'] + p['h']) / H * 100, 2),
            # chars.* figures look a little to the left as drawn: the scenes mirror a figure when
            # it must look right (e.g. Rizal toward the Dominican at Santo Tomas)
            'faces': 'left',
        }
        if 'walk1' in frames:
            actor['walk'] = [base + '_walk1.png', base + '_walk2.png']
        if p['flipped']:
            actor['face'] = 'right'
        actors[speaker] = actor
        files[speaker] = frames
    # People added on the stage later (stage_cast.py, e.g. Paciano in Biñan) are not in the picture.
    added = set((stop_data['scene'].get('stage') or {}).get('actors', {})) - set(f'extra-{i + 1}' for i in range(len(people)))
    missing = [sid for sid in anchors if sid not in used and sid not in added]
    if missing:
        raise SystemExit(f'{stop}: no figure found for speaker(s) {missing}')

    import os
    os.makedirs('out/stage/actors', exist_ok=True)
    plate.save(f'out/stage/{scene_name}_plate.png')
    for speaker, frames in files.items():
        for kind, im in frames.items():
            suffix = '' if kind == 'stand' else f'_{kind}'
            im.save(f'out/stage/actors/{stop}_{speaker}{suffix}.png')
    return {
        'plate': f'/assets/scenes/{scene_name}_plate.png',
        'actors': actors,
        'skippedShadows': len(skipped),
    }


if __name__ == '__main__':
    stops_json = json.load(open('../public/content/stops.json', encoding='utf-8'))
    wanted = sys.argv[1:] or list(SCENES)
    manifest = {}
    for stop in wanted:
        manifest[stop] = export(stop, stops_json)
        print(f"ok {stop}: {len(manifest[stop]['actors'])} figures "
              f"({', '.join(manifest[stop]['actors'])}), {manifest[stop]['skippedShadows']} feet shadows")
    json.dump(manifest, open('out/stage/manifest.json', 'w', encoding='utf-8'), indent=1)
