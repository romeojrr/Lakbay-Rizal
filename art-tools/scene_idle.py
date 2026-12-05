"""Export transparent idle animation overlays for the shipped scenes with a cast."""

import importlib
import json
import sys
from pathlib import Path
from unittest.mock import patch

import numpy as np
from PIL import Image

from common import H, W

ROOT = Path(__file__).resolve().parents[1]
SCENES = ROOT / 'assets' / 'scenes'
OVERLAYS = ROOT / 'assets' / 'scene-motion'
INDEX = ROOT / 'src' / 'components' / 'SceneView' / 'idleScenes.json'


def capture_cast(build):
    """Capture the existing scene renderer's placements on the full-size canvas."""
    composite = Image.Image.alpha_composite
    placements = []
    background = None

    def capture(canvas, sprite, dest=(0, 0), source=(0, 0)):
        nonlocal background
        if canvas.size == (W, H) and sprite.size in {(34, 78), (30, 64), (24, 48)}:
            if background is None:
                background = canvas.copy()
            placements.append((sprite, dest))
        return composite(canvas, sprite, dest, source)

    with patch.object(Image.Image, 'alpha_composite', capture):
        result = build()
    return (result[0] if isinstance(result, tuple) else result), background, placements


def inhale_pose(sprite, lift):
    """Lift shoulders and upper chest, tapering the pixel shift to zero at the waist."""
    # Shoulder, chest and waist rows of the adult, school-age and small-child templates.
    shoulder, chest, waist = {78: (27, 38, 51), 64: (21, 29, 40), 48: (18, 23, 30)}[sprite.height]
    original = np.asarray(sprite)
    pose = original.copy()
    top = shoulder - lift
    pose[top:chest - lift] = original[shoulder:chest]
    rows = np.rint(np.linspace(chest, waist - 1, waist - chest + lift)).astype(int)
    pose[chest - lift:waist] = original[rows]
    # Keep any head and neck pixels that overlap the raised shoulders.
    occupied = original[top:shoulder, :, 3] > 0
    pose[top:shoulder][occupied] = original[top:shoulder][occupied]
    return Image.fromarray(pose)


def compose(background, placements):
    frame = background.copy()
    for sprite, point in placements:
        frame.alpha_composite(sprite, point)
    return np.asarray(frame.convert('RGB'))


def export_idle(name, picture, background, placements):
    breath = (0, 1, 2, 2, 1, 0, 0, 0)
    frame_ms = (420, 430, 490, 490, 550, 500, 500, 500)
    frames = []
    base = np.asarray(picture.convert('RGB'))
    resting = compose(background, placements)
    # Preserve any details drawn on top after the cast was placed, such as fencing foils.
    can_change = np.all(base == resting, axis=2)
    poses = [(point, (sprite, inhale_pose(sprite, 1), inhale_pose(sprite, 2)))
             for sprite, point in placements]
    for step in range(len(breath)):
        moved = compose(background, (
            (variants[breath[(step + 2 * i) % len(breath)]], point)
            for i, (point, variants) in enumerate(poses)
        ))
        changed = can_change & np.any(moved != base, axis=2)
        pixels = np.zeros((H, W, 4), dtype=np.uint8)
        pixels[changed, :3] = moved[changed]
        pixels[changed, 3] = 255
        frames.append(Image.fromarray(pixels))
    if not any(frame.getbbox() for frame in frames):
        return False
    frames[0].save(OVERLAYS / name, save_all=True, append_images=frames[1:],
                   duration=frame_ms, loop=0, disposal=0, blend=0, optimize=True)
    return True


def scene_renderers():
    renderers = [importlib.import_module(p.stem).build
                 for p in sorted(Path(__file__).resolve().parent.glob('scene_*.py'))
                 if p.stem not in ('scene_idle', 'scene_weather')]
    for module in ('places_philippines', 'places_asia_america', 'places_europe', 'places_more'):
        renderers.extend(importlib.import_module(module).SCENES.values())
    return renderers


def shipped_scenes():
    shipped = {}
    for image in sorted(SCENES.glob('*.png')):
        with Image.open(image) as picture:
            shipped[picture.convert('RGB').tobytes()] = image.name
    return shipped


def main():
    shipped = shipped_scenes()
    OVERLAYS.mkdir(parents=True, exist_ok=True)
    names = set()
    for build in scene_renderers():
        picture, background, placements = capture_cast(build)
        name = shipped.get(picture.convert('RGB').tobytes())
        if build.__module__ == 'scene_binan':
            name = 'binan_1869.png'
            if '--write-binan' in sys.argv:
                picture.save(SCENES / name, optimize=True)
            elif shipped.get(picture.tobytes()) != name:
                raise ValueError('Regenerate the Biñan scene with --write-binan before exporting.')
        if name and placements and export_idle(name, picture, background, placements):
            names.add(name)
    INDEX.write_text(json.dumps(sorted(names), indent=2) + '\n', encoding='utf-8', newline='\n')
    print(f'Exported {len(names)} scene idle overlays.')


if __name__ == '__main__':
    main()
