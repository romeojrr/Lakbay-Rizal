"""Render tree sway and water loops as transparent pixel-art overlays."""

import json
import math
from unittest.mock import patch

import numpy as np
from PIL import Image

from artkit import Canvas
from scene_idle import INDEX, ROOT, scene_renderers, shipped_scenes

OVERLAYS = ROOT / 'assets' / 'scene-weather'
FRAMES = 12


def render(build, phase=None):
    with patch.object(Canvas, 'motion_phase', phase):
        result = build()
    image = result[0] if isinstance(result, tuple) else result
    return np.asarray(image.convert('RGB'))


def export_weather(build, base, name):
    frames = []
    for frame in range(FRAMES):
        picture = render(build, math.tau * frame / FRAMES)
        changed = np.any(picture != base, axis=2)
        if frame == 1 and not changed.any() and not frames[0].getbbox():
            return False
        pixels = np.zeros((*changed.shape, 4), dtype=np.uint8)
        pixels[changed, :3] = picture[changed]
        pixels[changed, 3] = 255
        frames.append(Image.fromarray(pixels))
    frames[0].save(OVERLAYS / name, save_all=True, append_images=frames[1:],
                   duration=220, loop=0, disposal=0, blend=0, optimize=True)
    return True


def main():
    shipped = shipped_scenes()
    OVERLAYS.mkdir(parents=True, exist_ok=True)
    names = []
    for build in scene_renderers():
        base = render(build)
        name = shipped.get(base.tobytes())
        if name and name != 'bagumbayan_1896.png' and export_weather(build, base, name):
            names.append(name)
    INDEX.with_name('weatherScenes.json').write_text(
        json.dumps(sorted(set(names)), indent=2) + '\n', encoding='utf-8', newline='\n')
    print(f'Exported weather motion for {len(set(names))} scenes.')


if __name__ == '__main__':
    main()
