"""Redraw every shipped picture from its script (after a cast change, cast.py), then split the
living scenes again (export_stage.py) and copy their plates and figures into assets/.

Run: python rebuild_all.py
"""
import glob
import importlib
import os
import shutil
import subprocess
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)
sys.path.insert(0, HERE)
SCENES_DIR = os.path.join(HERE, '..', 'assets', 'scenes')

import export_stage  # noqa: E402  (its SCENES map: stop → script, shipped name)

PLACE_MODULES = ['places_philippines', 'places_asia_america', 'places_europe', 'places_more', 'places_bagumbayan']


def main():
    subprocess.run([sys.executable, 'cast.py'], check=True)
    # 1. the stop scenes
    for stop, (module, shipped) in export_stage.SCENES.items():
        mod = importlib.import_module(module)
        result = mod.build()
        img = result[0] if isinstance(result, tuple) else result
        img.convert('RGB').save(os.path.join(SCENES_DIR, f'{shipped}.png'), optimize=True)
    print('scenes:', len(export_stage.SCENES))
    # 2. the story pictures (only those already shipped)
    count = 0
    for module in PLACE_MODULES:
        mod = importlib.import_module(module)
        for name, fn in mod.SCENES.items():
            target = os.path.join(SCENES_DIR, f'story_{name}.png')
            if os.path.exists(target):
                fn().convert('RGB').save(target, optimize=True)
                count += 1
    # the two v2.4 pictures with scripts of their own
    for module, shipped in (('scene_makiling1887', 'makiling_1887'), ('scene_malacanang1887', 'malacanang_1887')):
        img = importlib.import_module(module).build()[0]
        img.convert('RGB').save(os.path.join(SCENES_DIR, f'{shipped}.png'), optimize=True)
        count += 1
    print('story pictures:', count)
    # 3. plates and figures
    subprocess.run([sys.executable, 'export_stage.py'], check=True, stdout=subprocess.DEVNULL)
    for f in glob.glob('out/stage/*_plate.png'):
        shutil.copyfile(f, os.path.join(SCENES_DIR, os.path.basename(f)))
    for f in glob.glob('out/stage/actors/*.png'):
        shutil.copyfile(f, os.path.join(SCENES_DIR, 'actors', os.path.basename(f)))
    subprocess.run([sys.executable, 'stage_cast.py'], check=True, stdout=subprocess.DEVNULL)
    too_big = [f for f in glob.glob(os.path.join(SCENES_DIR, '*.png')) if os.path.getsize(f) > 60 * 1024]
    print('over 60 KB:', [os.path.basename(f) for f in too_big])


if __name__ == '__main__':
    main()
