"""People added to a living scene who are not in its shipped picture (owner, 2026-11-28 and
2026-12-05: the story told as conversation). Each is drawn from cast.py in that scene's colour
grade: a standing frame and two walking frames, the size of the scene's other figures, written
straight to assets/scenes/actors/. Close-ups come from cast.py only.

Run: python stage_cast.py   (rebuild_all.py runs it too)
"""
import os

from PIL import Image

from cast import F
from common import grade_fn

ACTORS = os.path.join(os.path.dirname(__file__), '..', 'assets', 'scenes', 'actors')

# Each scene's grade, exactly as its scene script sets it.
BINAN = grade_fn('#9FB0B8', 0.10, contrast=1.02)          # scene_binan.py
CALAMBA_1887 = grade_fn('#F4D8A8', 0.08, contrast=1.04)   # scene_calamba1887.py
USA = grade_fn('#F6DEB0', 0.08, contrast=1.05)            # scene_usa.py
FORT = grade_fn('#D8A070', 0.12, contrast=1.06)           # scene_fortsantiago.py

# file name → (cast member, grade)
CAST = {
    'binan-1869_paciano': ('paciano', BINAN),               # brings José to the maestro (ch. 2)
    'calamba-1887_taviel': ('taviel', CALAMBA_1887),         # his bodyguard (ch. 2)
    'usa-1888_suehiro': ('suehiro', USA),                    # crossed America with him (ch. 2-4)
    'fortsantiago-1896_luis-taviel': ('luis-taviel', FORT),  # his defender (ch. 3)
}


def main():
    for name, (who, grade) in CAST.items():
        fn, kw = F[who]
        fn(**{**kw, 'grade': grade}).save(os.path.join(ACTORS, f'{name}.png'))
        for stride in (1, 2):
            fn(**{**kw, 'grade': grade, 'stride': stride}).save(os.path.join(ACTORS, f'{name}_walk{stride}.png'))
    figs = [Image.open(os.path.join(ACTORS, f'{n}{s}.png')) for n in CAST for s in ('', '_walk1', '_walk2')]
    sheet = Image.new('RGBA', (40 * len(figs) + 8, 84), (232, 224, 206, 255))
    for i, im in enumerate(figs):
        sheet.alpha_composite(im, (4 + i * 40, 4))
    os.makedirs('out', exist_ok=True)
    sheet.resize((sheet.width * 3, sheet.height * 3), Image.NEAREST).save('out/stage_cast.png')
    print('ok', list(CAST))


if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    main()
