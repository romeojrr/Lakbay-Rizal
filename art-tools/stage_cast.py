"""Story-as-conversation (owner, 2026-11-28): people added to a living scene who are not in its
shipped picture, drawn with chars.* in that scene's colour grade, standing frame + two walking
frames, the same size as the scene's other figures. Writes straight to assets/scenes/actors/.

Also draws the close-up portraits for the new speakers (portraits.py specs) to assets/portraits/.

Run: python stage_cast.py
"""
import os

from PIL import Image

import chars
import portraits
from common import grade_fn

ACTORS = os.path.join(os.path.dirname(__file__), '..', 'assets', 'scenes', 'actors')
PORTRAITS = os.path.join(os.path.dirname(__file__), '..', 'assets', 'portraits')

# Biñan 1869 (scene_binan.py grade). Paciano, 18: as in his portrait (dark coat, cropped hair,
# moustache), so the close-up and the figure match.
BINAN = grade_fn('#9FB0B8', 0.10, contrast=1.02)
CAST = {
    'binan-1869_paciano': (chars.man, dict(skin='rizal', hair='#1E1A22', hair_style='cropped', mustache=True,
                                           coat='sack', coat_col='#2C2A30', vest_col='#3A3640', tie='none',
                                           grade=BINAN)),
}

# New speakers' close-ups (64 × 64, 4 × 6 frames), matching how their figures look.
NEW_PORTRAITS = {
    # His cousin in Biñan (places_cast.cousin): a boy a little older, camisa.
    'cousin': dict(skin='brown', child=1, hair_style='cropped', outfit='camisa', shirt='#E8DCC2'),
    # José Guevarra, his classmate (scene_binan pupil_b, beside José): the other "class painter".
    'guevarra': dict(skin='morena2', child=1, hair_style='child', outfit='camisa', shirt='#DCD2BC'),
    # Arturo Camps, a Frenchman, friend of his father (places_cast.camps).
    'camps': dict(skin='fair', hair='#5A4030', hair_style='side', facial='mustache', coat='#3A3430',
                  vest='#5A5048', tie='string', age=1),
}


def main():
    for name, (fn, kwargs) in CAST.items():
        fn(**kwargs).save(os.path.join(ACTORS, f'{name}.png'))
        for stride in (1, 2):
            fn(**kwargs, stride=stride).save(os.path.join(ACTORS, f'{name}_walk{stride}.png'))
    for cid, spec in NEW_PORTRAITS.items():
        portraits.SPECS[cid] = spec
        portraits.sheet(cid).save(os.path.join(PORTRAITS, f'{cid}.png'))
    # a contact sheet to look at: figures 4×, portraits (neutral, happy talk) 3×
    figs = [Image.open(os.path.join(ACTORS, f'{n}{s}.png')) for n in CAST for s in ('', '_walk1', '_walk2')]
    faces = [portraits.draw(cid, m, f) for cid in NEW_PORTRAITS for m, f in (('neutral', 0), ('happy', 2))]
    sheet = Image.new('RGBA', (40 * len(figs) + 70 * len(faces) + 10, 90), (232, 224, 206, 255))
    x = 4
    for im in figs:
        sheet.alpha_composite(im, (x, 6))
        x += 40
    for im in faces:
        sheet.alpha_composite(im, (x, 12))
        x += 70
    os.makedirs('out', exist_ok=True)
    sheet.resize((sheet.width * 3, sheet.height * 3), Image.NEAREST).save('out/stage_cast.png')
    print('ok', list(CAST), list(NEW_PORTRAITS))


if __name__ == '__main__':
    main()
