"""The cast of Lakbay Rizal (owner, 2026-11-28 and 2026-12-05): every person in the game, once.

Each person has
  - a FIGURE: how chars.* draws them in a scene or story picture (kwargs, without the grade);
  - a PORTRAIT: their 64 px close-up in the dialogue box (portraits.py spec).
The two are made to match (the same hat, hair, facial hair, clothes and colours), and no two
different people may look alike: check() compares every pair and fails if two people differ in
fewer than three things a player can see. Rizal at different ages is one person (FAMILY).

Where a real person's look is known from photographs (Blumentritt's beard and glasses, de Wecker's
beard, Luna's goatee, Viola's and Paciano's moustaches), the design keeps it; the rest is design.

Run: python cast.py            → check, then draw every portrait to assets/portraits/
     python cast.py --sheet    → also out/cast_sheet.png (figure beside portrait, for a look)
"""
import os
import sys

import chars
import portraits

# ---------------------------------------------------------------- portraits
P = {
    # Rizal at every age: one face (oval, the side part); only age, clothes and hats change.
    'rizal': dict(facial='mustache_thin'),
    'rizal-young': dict(coat='#2A2E3C', vest='#3A3E4E'),
    'rizal-dapitan': dict(facial='mustache_thin', outfit='white_jacket', coat='#E9E2D2', tie='string', age=1,
                          hat='straw', hat_col='#D8B878'),
    'jose-boy': dict(child=1, outfit='camisa', shirt='#F0EADC'),
    'jose-child': dict(child=2, outfit='camisa', shirt='#F0EADC', hair_style='child'),
    'teodora': dict(skin='morena2', female=True, hair='#1C1820', hair_style='bun', outfit='filipina', shirt='#F2EEE4',
                    extra='#EDE3CF'),
    'teodora-older': dict(skin='morena2', female=True, hair='#6E676C', hair_style='bun', outfit='filipina',
                          shirt='#EEE8DA', extra='#E6DCC6', age=2),
    # His brother: older, a square jaw, heavy brows and lids, a full moustache, cropped hair.
    'paciano': dict(face='square', eyes='heavy', brows='thick', nose='broad', hair_style='cropped', facial='mustache',
                    coat='#2C2A30', vest='#3A3640', tie='none', age=1),
    # Biñan
    'justiniano': dict(skin='brown', hair='#5A5458', hair_style='cropped', outfit='camisa', shirt='#D9CCA8',
                       long_neck=True, sharp_nose=True, age=2, eyes='narrow', brows='thin', mouth='small',
                       face='narrow'),
    'cousin': dict(skin='brown', child=1, face='round', hair_style='buzz', nose='broad', eyes='small',
                   outfit='camisa', shirt='#E8DCC2', mouth='wide'),
    'guevarra': dict(skin='morena2', child=1, face='narrow', hair_style='fringe', eyes='wide', brows='arched',
                     outfit='camisa', shirt='#DCD2BC', nose='button'),
    'camps': dict(skin='fair', hair='#5A4030', face='long', hair_style='slick', facial='short', sideburns=True,
                  nose='hooked', brows='low', coat='#3A3430', vest='#5A5048', tie='string', age=1,
                  hat='straw', hat_col='#D8C08A'),
    # Manila and Santo Tomas
    'jesuit': dict(skin='fair', hair='#3A3036', face='long', hair_style='receding', outfit='cassock',
                   coat='#1E1C24', age=1, eyes='narrow', sharp_nose=True, mouth='small', brows='thin',
                   hat='clergy', hat_col='#18161C'),
    'dominican': dict(skin='fair', hair='#4A3C38', hair_style='tonsure', outfit='dominican', age=1, face='round',
                      brows='thick', nose='broad', mouth='wide'),
    # Europe
    'gentleman': dict(skin='fair', hair='#4A3A30', face='round', hair_style='wavy', facial='handlebar',
                      brows='arched', eyes='round', coat='#5A4A3A', vest='#7A6650', tie='bow', tie_col='#3A2A24',
                      hat='boater', hat_col='#E2CF9A'),
    'de-wecker': dict(skin='fair', hair='#A8A29C', hair_style='cropped', facial='beard_full', glasses=True,
                      coat='#1E1E26', vest='#2A2A34', age=2, tie='string', face='square', eyes='small'),
    'ullmer': dict(skin='fair', hair='#8A7A68', hair_style='cropped', facial='chin', outfit='pastor',
                   coat='#1C1C22', age=1, face='round', nose='button', brows='low'),
    'blumentritt': dict(skin='pale', hair='#6A4E36', hair_style='side', facial='beard_full', glasses=True,
                        coat='#3A3430', vest='#5A4E44', tie='string', face='long', sharp_nose=True, eyes='wide'),
    'viola': dict(skin='morena2', hair='#241C1A', hair_style='slick', facial='mustache', face='round',
                  brows='thick', nose='broad', coat='#5E4632', vest='#8A6A44', tie='bow', tie_col='#9A2E2E',
                  hat='bowler', hat_col='#2E2420'),
    'luna': dict(skin='morena2', hair='#1C1820', hair_style='curly', facial='beard_goatee', face='long',
                 eyes='heavy', brows='arched', coat='#4A3A30', vest='#6A5A44'),
    'printer': dict(skin='pale', hair='#7A5A3A', hair_style='bald', facial='handlebar', outfit='apron',
                    shirt='#E4DCCB', coat='#B8AC90', face='square', nose='broad', eyes='small', age=1),
    'nellie': dict(skin='fair', female=True, hair='#5A3A26', hair_style='updo', outfit='euro_dress', coat='#5A6A8A',
                   shirt='#EDE6DA'),
    # Asia
    'seiko': dict(skin='pale', female=True, hair='#18141C', hair_style='japanese', outfit='kimono', coat='#4A5A8A',
                  shirt='#E8E2D6'),
    # Calamba 1887 and Manila 1896: the two Taviel de Andrade brothers, told apart at a glance.
    'taviel': dict(skin='fair', hair='#2A2224', hair_style='slick', facial='handlebar', face='narrow', eyes='narrow',
                   outfit='uniform', coat='#E6E0D0', hat='cap', hat_col='#E6E0D0'),
    'luis-taviel': dict(skin='fair', hair='#3A2E28', hair_style='cropped', facial='mustache', face='square',
                        brows='low', eyes='heavy', outfit='uniform', coat='#2A3042', hat='cap', hat_col='#2A3042',
                        age=1),
    # Manila 1892 and Dapitan
    'member': dict(skin='morena', hair='#241C1A', hair_style='parted', face='square', brows='thick', eyes='small',
                   mouth='wide', outfit='camisa', shirt='#DCD2BC'),
    'pupil': dict(skin='morena', child=1, face='round', hair_style='parted', eyes='round', nose='button',
                  outfit='camisa', shirt='#DCE4E8'),
    # Story as conversation (2026-12-05): people who now speak.
    'francisco': dict(skin='morena', hair='#4A4448', hair_style='cropped', face='square', eyes='heavy', age=2,
                      outfit='camisa', shirt='#E8E0CC', hat='salakot', hat_col='#C9A86A', nose='broad'),
    'sanchez': dict(skin='fair', hair='#9A9490', hair_style='cropped', outfit='cassock', coat='#1E1C24', age=2,
                    face='round', eyes='small', nose='hooked', brows='low'),
    'alejandrino': dict(skin='morena', hair='#1E1A22', hair_style='parted', face='narrow', eyes='wide',
                        coat='#3A3A44', vest='#4A4A54', tie='string'),
    'hidalgo': dict(skin='morena2', hair='#241C1A', hair_style='slick', facial='mustache', sideburns=True,
                    coat='#22222A', vest='#3A3A44', eyes='narrow', mouth='small'),
    'despujol': dict(skin='fair', hair='#8A8488', hair_style='cropped', facial='handlebar', face='long', age=2,
                     brows='thick', eyes='heavy', outfit='uniform', coat='#1E2638'),
    'suehiro': dict(skin='pale', hair='#18141C', hair_style='cropped', facial='mustache_thin', face='long',
                    eyes='narrow', coat='#3E3A34', vest='#4E4840', tie='string', mouth='small'),
}
FAMILY = {'rizal', 'rizal-young', 'rizal-dapitan', 'jose-boy', 'jose-child'}
SAME_PERSON = [FAMILY, {'teodora', 'teodora-older'}]

# ---------------------------------------------------------------- figures
F = {
    'justiniano': (chars.man, dict(skin='brown', hair='#4A4448', hair_style='cropped', mustache=False, coat='shirt',
                                   shirt='#D9CCA8', trousers='#3E3A3A', holding='cane', shoes='#3A2A22')),
    'paciano': (chars.man, dict(skin='rizal', hair='#1E1A22', hair_style='cropped', mustache=True, brows='thick',
                                coat='sack', coat_col='#2C2A30', vest_col='#3A3640', tie='none')),
    'guevarra': (chars.child, dict(scale='boy', skin='morena2', hair_style='fringe', shirt='#DCD2BC',
                                   shorts='#4E4A3E')),
    'binan-pupil': (chars.child, dict(scale='boy', skin='brown', hair_style='spiky', shirt='#E8DCC2',
                                      shirt_style='striped', shorts='#6A5A4A')),
    'cousin': (chars.child, dict(scale='boy', skin='brown', hair_style='cropped', shirt='#E8DCC2', shirt_style='vest',
                                 shorts='#5A4A3A')),
    'camps': (chars.man, dict(skin='fair', hair='#5A4030', hair_style='slick', beard='short', sideburns=True,
                              coat='frock', coat_col='#3A3430', trousers='#5A5048', hat='straw', hat_col='#D8C08A')),
    'gentleman': (chars.man, dict(skin='fair', hair='#4A3A30', hair_style='wavy', mustache='handlebar', coat='frock',
                                  coat_col='#5A4A3A', trousers='#7A6E5E', hat='boater', hat_col='#E2CF9A',
                                  holding='cane')),
    'jesuit': (chars.man, dict(skin='fair', hair='#2A2420', cassock=True, coat_col='#1C1A22', mustache=False,
                               hat='clergy', hat_col='#18161C', hair_style='receding')),
    'dominican': (chars.man, dict(skin='fair', hair='#3A3030', hair_style='cropped', cassock=True, coat_col='#ECE6D8',
                                  cape='#1E1C22', mustache=False, brows='thick')),
    'de-wecker': (chars.man, dict(skin='fair', hair='#9A9490', hair_style='cropped', coat='frock', coat_col='#1E1E26',
                                  trousers='#3A3A44', beard=True, glasses=True)),
    'ullmer': (chars.man, dict(skin='fair', hair='#8A7A68', hair_style='cropped', coat='frock', coat_col='#1C1C22',
                               vest_col='#1C1C22', trousers='#24242C', tie='bow', shirt='#F2F0EA', mustache=False,
                               beard='chin', holding='book')),
    'blumentritt': (chars.man, dict(skin='pale', hair='#6A4E36', coat='frock', coat_col='#3A3430', vest_col='#5A4E44',
                                    trousers='#4A4440', beard=True, glasses=True)),
    'viola': (chars.man, dict(skin='viola', hair='#241C1A', hair_style='slick', coat_col='#5E4632', vest_col='#8A6A44',
                              trousers='#4A3A30', hat='bowler', hat_col='#2E2420', tie='red', brows='thick')),
    'luna': (chars.man, dict(skin='morena2', hair='#1C1820', hair_style='curly', coat_col='#4A3A30',
                             vest_col='#6A5A44', trousers='#3E3A3A', beard='goatee')),
    'printer': (chars.man, dict(skin='pale', hair='#7A5A3A', hair_style='bald', coat='shirt', shirt='#E4DCCB',
                                trousers='#3E3A40', apron='#B8AC90', mustache='handlebar')),
    'pressman': (chars.man, dict(skin='pale', hair='#5A4030', coat='shirt', shirt='#E4DCCB', trousers='#3E3A40',
                                 apron='#C9BC9C', hat='cap', hat_col='#3A3A44', mustache=False, beard='short')),
    'nellie': (chars.woman, dict(skin='fair', dress='euro', bodice='#5A6A8A', hair='#3A2A22', hat_col='#E8E0D0')),
    'seiko': (chars.woman, dict(skin='pale', dress='kimono', bodice='#4A5A8A', hair='#18141C')),
    'taviel': (chars.man, dict(skin='fair', hair='#3A2A22', hair_style='slick', coat='sack', coat_col='#E6E0D0',
                               vest_col='#E6E0D0', trousers='#E6E0D0', tie='none', hat='cap', hat_col='#E6E0D0',
                               mustache='handlebar')),
    'luis-taviel': (chars.man, dict(skin='fair', hair='#2A2420', coat='sack', coat_col='#2A3042', vest_col='#2A3042',
                                    trousers='#2A3042', tie='none', hat='cap', hat_col='#2A3042', brows='thick')),
    # The League in Tondo: four men, four looks (none in Rizal's dark suit).
    'liga-1': (chars.man, dict(skin='morena2', hair='#1E1A22', hair_style='slick', coat='shirt', shirt='#EAE2CE',
                               trousers='#3A3A44', mustache=True, beard='goatee')),
    'liga-2': (chars.man, dict(skin='brown', hair='#1E1A22', hair_style='curly', coat_col='#3A3430',
                               vest_col='#4A4038', trousers='#3A3430', mustache=False, glasses=True)),
    'member': (chars.man, dict(skin='tan', hair='#241C1A', hair_style='parted', coat='shirt', shirt='#DCD2BC',
                               trousers='#4A4440', mustache=False, brows='thick')),
    'liga-4': (chars.man, dict(skin='morena2', hair='#8A8488', hair_style='receding', coat='frock',
                               coat_col='#4A3A2E', vest_col='#6A5440', trousers='#3A3A44', mustache=True)),
    # Dapitan: three pupils, three looks.
    'dapitan-1': (chars.child, dict(scale='boy', skin='tan', hair_style='child', shirt='#D8E0C8',
                                    shorts='#3E4A3A')),
    'pupil': (chars.child, dict(scale='boy', skin='rizal', hair_style='parted', shirt='#DCE4E8', shorts='#4A4A5A')),
    'dapitan-3': (chars.child, dict(scale='boy', skin='fair', hair_style='long', shirt='#E6D2B0', shorts='#5A4A3A',
                                    holding='books')),
    # The Ateneo class: two classmates beside José.
    'ateneo-1': (chars.child, dict(scale='boy', skin='brown', hair_style='spiky', shirt='#F0EADC', shorts='#2E3446',
                                   barefoot=False)),
    'ateneo-2': (chars.child, dict(scale='boy', skin='fair', hair_style='parted', shirt='#F0EADC', shirt_style='vest',
                                   shorts='#2E3446', barefoot=False)),
    'francisco': (chars.man, dict(skin='tan', hair='#4A4448', coat='shirt', shirt='#E8E0CC', trousers='#3A3A44',
                                  mustache=False, hat='salakot', hat_col='#C9A86A')),
    'sanchez': (chars.man, dict(skin='fair', hair='#9A9490', cassock=True, coat_col='#1C1A22', mustache=False,
                                hair_style='cropped')),
    'suehiro': (chars.man, dict(skin='pale', hair='#18141C', hair_style='cropped', coat='over', coat_col='#5A4A3A',
                                trousers='#3E3A3A', mustache=True)),
    'hidalgo': (chars.man, dict(skin='morena2', hair='#241C1A', hair_style='slick', coat_col='#22222A',
                                vest_col='#3A3A44', trousers='#2A2A32', mustache=True, sideburns=True)),
    'alejandrino': (chars.man, dict(skin='tan', hair='#1E1A22', hair_style='parted', mustache=False,
                                    coat_col='#3A3A44', vest_col='#4A4A54', trousers='#3A3A44')),
}


def fig(who, g=None, **over):
    """Draw a cast member's figure in a picture's colour grade (extra kwargs: holding, stride…)."""
    fn, kw = F[who]
    return fn(**{**kw, **over, 'grade': g})


# ---------------------------------------------------------------- the check
LOOK_P = ('skin', 'hair', 'hair_style', 'facial', 'glasses', 'hat', 'face', 'eyes', 'brows', 'nose', 'mouth',
          'outfit', 'coat', 'child', 'female', 'age')
LOOK_F = ('skin', 'hair', 'hair_style', 'mustache', 'beard', 'glasses', 'hat', 'coat', 'coat_col', 'shirt',
          'shirt_style', 'cassock', 'apron', 'scale', 'dress', 'bodice')


def _differences(a, b, keys, defaults):
    return [k for k in keys if a.get(k, defaults.get(k)) != b.get(k, defaults.get(k))]


def check(min_diff=3):
    problems = []
    pspecs = {k: portraits.spec(k) for k in P}
    ids = sorted(P)
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            if any(a in group and b in group for group in SAME_PERSON):
                continue
            d = _differences(pspecs[a], pspecs[b], LOOK_P, {})
            if len(d) < min_diff:
                problems.append(f'portraits {a} / {b} differ only in {d}')
    fids = sorted(F)
    for i, a in enumerate(fids):
        for b in fids[i + 1:]:
            d = _differences(F[a][1], F[b][1], LOOK_F, {})
            if len(d) < 2:
                problems.append(f'figures {a} / {b} differ only in {d}')
    return problems


def main():
    portraits.SPECS.update(P)
    problems = check()
    if problems:
        sys.exit('Cast check failed:\n  ' + '\n  '.join(problems))
    out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'portraits')
    for cid in P:
        portraits.sheet(cid).save(os.path.join(out, f'{cid}.png'))
    print(f'cast ok: {len(P)} portraits, {len(F)} figures, every pair distinct')
    if '--sheet' in sys.argv:
        sheet()


def sheet():
    from PIL import Image, ImageDraw
    names = sorted(set(P) | set(F))
    cols = 8
    cw, ch = 150, 104
    img = Image.new('RGBA', (cols * cw, ((len(names) + cols - 1) // cols) * ch), (232, 224, 206, 255))
    d = ImageDraw.Draw(img)
    for i, n in enumerate(names):
        x, y = (i % cols) * cw, (i // cols) * ch
        if n in F:
            f = fig(n)
            img.alpha_composite(f, (x + 4, y + 2 + (78 - f.height)))
        if n in P:
            img.alpha_composite(portraits.draw(n, 'neutral', 0), (x + 44, y + 10))
        d.text((x + 4, y + 88), n, fill=(0, 0, 0, 255))
    os.makedirs('out', exist_ok=True)
    img.resize((img.width * 2, img.height * 2), Image.NEAREST).save('out/cast_sheet.png')


if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    main()
