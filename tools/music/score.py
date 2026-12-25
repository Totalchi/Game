"""The score of Wardbound, written out by hand: chords and melodies per bar, and who plays them.
The Knell beats one, two, three, and then it waits. Nearly every tune here starts the same way: three notes and a breath.
At home that fourth beat stays empty until the end of the first night. After that somebody answers."""

# ---- tunes: (beats per bar, chords per bar, melody per bar)
T = {}
T['home'] = dict(bpm=88, beats=4,
  A=('F Dm Bb C F Dm Gm C', ['A4:1 C5:1 F5:1 r:1', 'E5:1 D5:1 A4:1 r:1', 'Bb4:1 D5:1 F5:1 r:1', 'E5:1 D5:.5 C5:.5 G4:1 r:1', 'A4:1 C5:1 F5:1 r:1', 'A5:1 G5:.5 F5:.5 D5:1 r:1', 'Bb4:1 D5:1 F5:1 r:1', 'E5:1 G4:1 C5:1 r:1']),
  B=('Bb F Gm Dm Bb F Gm C', ['D5:1.5 C5:.5 Bb4:1 D5:1', 'C5:2 A4:1 r:1', 'Bb4:1.5 A4:.5 G4:1 Bb4:1', 'A4:3 r:1', 'D5:1.5 C5:.5 Bb4:1 F5:1', 'F5:1 C5:1 A4:1 r:1', 'Bb4:1 D5:1 G5:1 r:1', 'E5:1 F5:.5 E5:.5 C5:1 r:1']))
T['cinder'] = dict(bpm=104, beats=4,
  A=('Am F C G Am Dm E Am', ['A4:1 C5:1 E5:1 r:1', 'F5:1 E5:.5 D5:.5 C5:2', 'E5:1 G5:1 E5:1 r:1', 'D5:1.5 C5:.5 B4:2', 'A4:1 C5:1 E5:1 r:1', 'F5:1 A5:1 G5:.5 F5:.5 D5:1', 'E5:1.5 D5:.5 B4:1 G#4:1', 'A4:3 r:1']),
  B=('F G C Am Dm Am F E', ['A4:.5 C5:.5 F5:1.5 E5:.5 C5:1', 'D5:1 B4:1 G4:1 r:1', 'G4:.5 C5:.5 E5:1.5 D5:.5 C5:1', 'E5:2 A4:1 r:1', 'F5:1 E5:.5 D5:.5 A4:1 D5:1', 'C5:1 E5:1 A5:1 r:1', 'A5:1 G5:.5 F5:.5 C5:1 A4:1', 'E5:1 G#5:1 B5:1 r:1']))
T['reach'] = dict(bpm=118, beats=3,
  A=('Dm Dm Bb F Gm Dm A A Dm Dm Bb C F Gm A Dm', ['D5:1 E5:1 F5:1', 'A4:2 r:1', 'Bb4:1 D5:1 F5:1', 'A5:2 r:1', 'G5:1 F5:1 D5:1', 'F5:1 E5:1 D5:1', 'C#5:1 E5:1 A4:1', 'E5:2 r:1', 'D5:1 E5:1 F5:1', 'A4:2 r:1', 'Bb4:1 D5:1 F5:1', 'G5:2 E5:1', 'A5:1 G5:1 F5:1', 'Bb5:1 G5:1 D5:1', 'E5:1 C#5:1 E5:1', 'D5:2 r:1']),
  B=('F C Dm Am Bb F Gm A Bb C F Dm Gm Dm A A', ['C5:2 A4:1', 'G4:2 C5:1', 'F5:2 E5:.5 D5:.5', 'E5:2 r:1', 'D5:2 F5:1', 'C5:2 A4:1', 'Bb4:1 A4:1 G4:1', 'A4:2 r:1', 'F5:2 D5:1', 'E5:2 G5:1', 'A5:2 F5:1', 'D5:2 r:1', 'G5:1 F5:1 D5:1', 'F5:1 D5:1 A4:1', 'C#5:1 E5:1 G5:1', 'E5:2 r:1']))
T['rot'] = dict(bpm=96, beats=4,
  A=('Gm C Gm F Eb Bb Cm D', ['G4:1 Bb4:1 D5:1 r:1', 'E5:1 D5:.5 C5:.5 G4:1 r:1', 'G4:1 Bb4:1 D5:1 r:1', 'C5:1.5 A4:.5 F4:1 r:1', 'G4:1 Bb4:1 Eb5:1 D5:.5 C5:.5', 'D5:1.5 Bb4:.5 F4:2', 'Eb5:1 D5:.5 C5:.5 G4:1 C5:1', 'A4:1 D5:1 F#5:1 r:1']),
  B=('Bb F Gm D Eb C Gm D', ['D5:1.5 F5:.5 D5:1 Bb4:1', 'C5:1.5 A4:.5 C5:2', 'Bb4:1.5 D5:.5 G5:1 F5:.5 D5:.5', 'F#5:2 D5:1 r:1', 'G5:1 F5:.5 Eb5:.5 Bb4:1 Eb5:1', 'E5:1 G5:1 E5:.5 D5:.5 C5:1', 'D5:1 Bb4:1 G4:1 r:1', 'F#4:1 A4:1 D5:1 r:1']))
T['span'] = dict(bpm=112, beats=4,
  A=('Em C G D Em C Am B', ['E5:1 G5:1 B5:1 r:1', 'G5:1 E5:1 C5:2', 'D5:1 G5:1 B5:1 r:1', 'A5:1.5 F#5:.5 D5:2', 'E5:1 G5:1 B5:1.5 A5:.5', 'G5:1.5 E5:.5 C5:1 E5:1', 'A5:1 G5:.5 E5:.5 C5:1 E5:1', 'D#5:1 F#5:1 B5:1 r:1']),
  B=('C D Bm Em C G Am B', ['E5:2.5 D5:.5 C5:1', 'D5:2 F#5:1 A5:1', 'F#5:2.5 E5:.5 D5:1', 'E5:2 B4:1 r:1', 'G5:2.5 F#5:.5 E5:1', 'D5:2 G5:1 B5:1', 'C6:1 B5:.5 A5:.5 E5:1 A5:1', 'F#5:1 D#5:1 B4:1 r:1']))
T['pyre'] = dict(bpm=92, beats=4,
  A=('Cm Ab Fm G Cm Ab Fm G', ['G4:1 C5:1 Eb5:1 r:1', 'Eb5:1 C5:1 Ab4:2', 'Ab4:1 C5:1 F5:1 r:1', 'D5:1.5 C5:.5 B4:2', 'G4:1 C5:1 Eb5:1 G5:1', 'Ab5:1.5 G5:.5 Eb5:1 C5:1', 'F5:1 Eb5:.5 C5:.5 Ab4:1 C5:1', 'B4:1 D5:1 G5:1 r:1']),
  B=('Eb Bb Cm G Ab Eb Fm G', ['Bb4:1 Eb5:1 G5:1.5 F5:.5', 'D5:2 F5:1 D5:1', 'Eb5:1.5 D5:.5 C5:1 G4:1', 'B4:2 D5:1 r:1', 'C5:1 Eb5:1 Ab5:1.5 G5:.5', 'G5:1.5 Eb5:.5 Bb4:2', 'Ab4:1 C5:1 F5:1 Ab5:1', 'G5:1 D5:1 B4:1 r:1']))
T['hollow'] = dict(bpm=84, beats=4,
  A=('Bm G Bm C Bm G Em F#', ['F#5:1 D5:1 B4:1 r:1', 'G5:1 D5:1 B4:1 r:1', 'F#5:1 D5:1 B4:1 r:1', 'E5:1 C5:1 G4:1 r:1', 'B4:1 D5:1 F#5:1 B5:1', 'B5:1.5 A5:.5 G5:1 D5:1', 'G5:1 F#5:.5 E5:.5 B4:1 E5:1', 'A#4:1 C#5:1 F#5:1 r:1']),
  B=('D A Bm G Em C Bm F#', ['A4:1.5 D5:.5 F#5:2', 'E5:1.5 C#5:.5 A4:2', 'B4:1 D5:1 F#5:1 r:1', 'D5:1 G5:1 B5:1 r:1', 'B5:1 G5:1 E5:1.5 F#5:.5', 'G5:1.5 E5:.5 C5:1 E5:1', 'D5:1 F#5:1 B5:1 r:1', 'C#5:1 A#4:1 F#4:1 r:1']))
T['boss'] = dict(bpm=138, beats=4,
  A=('Dm Dm Bb C Dm Gm A A', ['D5:1 D5:1 F5:1 r:1', 'A4:1 D5:1 E5:.5 F5:.5 E5:1', 'D5:1 D5:1 F5:1 r:1', 'E5:1 G5:1 E5:.5 D5:.5 C5:1', 'D5:1 F5:1 A5:1 r:1', 'Bb5:1.5 A5:.5 G5:1 D5:1', 'E5:1 C#5:1 A4:1 C#5:1', 'E5:1 G5:1 A5:1 r:1']),
  B=('Bb C F Dm Gm Dm Eb A', ['F5:3 D5:1', 'G5:3 E5:1', 'A5:2 C6:1 A5:1', 'F5:2 D5:1 r:1', 'Bb5:2 A5:1 G5:1', 'A5:2 F5:1 D5:1', 'G5:1.5 F5:.5 Eb5:1 Bb4:1', 'C#5:1 E5:1 A5:1 r:1']))
T['night'] = dict(bpm=128, beats=4,
  A=('Em C Am B Em F Am B', ['B4:1 E5:1 G5:1 r:1', 'G5:1 F#5:.5 E5:.5 C5:1 E5:1', 'A4:1 C5:1 E5:1 r:1', 'F#5:1 E5:.5 D#5:.5 B4:2', 'B4:1 E5:1 G5:1 B5:1', 'A5:1.5 G5:.5 F5:1 C5:1', 'E5:1 A5:1 G5:.5 F#5:.5 E5:1', 'D#5:1 F#5:1 B5:1 r:1']),
  B=('G D Em C G D C B', ['B4:1 D5:1 G5:1.5 A5:.5', 'F#5:2 D5:1 A4:1', 'G5:1.5 F#5:.5 E5:1 B4:1', 'E5:2 G5:1 r:1', 'B5:1.5 A5:.5 G5:1 D5:1', 'A5:2 F#5:1 D5:1', 'E5:1 G5:1 C6:1 B5:.5 A5:.5', 'B5:1 F#5:1 D#5:1 r:1']))
# Under a voice there should be very little: long notes, and room.
T['story'] = dict(bpm=66, beats=4,
  A=('Dm Bb F C Dm Bb Gm A', ['A4:2 D5:2', 'F5:3 r:1', 'C5:2 A4:2', 'G4:3 r:1', 'A4:2 D5:2', 'F5:2 D5:2', 'Bb4:2 G4:2', 'A4:3 r:1']),
  B=('Bb C F Dm Gm Bb C F', ['D5:3 r:1', 'E5:3 r:1', 'C5:1 A4:1 F5:2', 'D5:3 r:1', 'Bb4:2 D5:2', 'F5:3 r:1', 'E5:2 G4:2', 'A4:3 r:1']))

# ---- the five acts
# A skipping rhyme, five short lines. The game knows three of them for a long time. src/ui/audio.ts plays the same notes.
RHYME = ['C5:1 C5:.5 A4:.5 D5:1 C5:1', 'Bb4:1 Bb4:.5 G4:.5 C5:1 A4:1', 'A4:1 A4:.5 F4:.5 G4:2', 'A4:1 C5:.5 D5:.5 F5:1 C5:1', 'D5:1 C5:.5 A4:.5 G4:1 A4:1 C5:1']
# Four people who came from outside. The Keepers never change key, the Choir leaves out its last line, the Archive is exact.
T['keepers'] = dict(bpm=60, beats=4,
  A=('F Bb F Bb F Bb F F', ['A4:2 C5:2', 'D5:3 r:1', 'C5:2 A4:2', 'Bb4:3 r:1', 'A4:2 C5:2', 'D5:2 F5:2', 'C5:2 A4:2', 'F4:3 r:1']))
T['choir'] = dict(bpm=58, beats=4,
  A=('Dm Gm Dm A Dm Gm Bb A', ['D5:2 E5:1 F5:1', 'G5:2 D5:2', 'F5:2 E5:1 D5:1', 'E5:3 r:1', 'D5:2 E5:1 F5:1', 'G5:2 Bb4:2', 'D5:1 r:3', 'r:4']))
T['unbound'] = dict(bpm=96, beats=4,
  A=('G G C G G D C G', ['B4:1 D5:1 G5:1 r:1', 'E5:1 D5:.5 B4:.5 G4:2', 'E5:1 G5:1 E5:1 r:1', 'D5:1.5 B4:.5 A4:1 G4:1', 'B4:1 D5:1 G5:1 A5:1', 'F#5:1.5 E5:.5 D5:2', 'E5:1 G5:.5 E5:.5 C5:1 E5:1', 'D5:1 B4:1 G4:1 r:1']))
T['archive'] = dict(bpm=76, beats=4,
  A=('Am E Am E F C E Am', ['A4:1 C5:1 E5:1 C5:1', 'B4:1 E5:1 G#4:1 B4:1', 'A4:1 C5:1 E5:1 C5:1', 'B4:1 E5:1 G#4:1 B4:1', 'A4:1 C5:1 F5:1 C5:1', 'G4:1 C5:1 E5:1 C5:1', 'G#4:1 B4:1 E5:1 D5:1', 'C5:1 B4:1 A4:1 r:1']))
# Under the First Bell: Wren, Hale, Mourne and you, and then a rhyme that stops because somebody has forgotten how it goes on.
T['below'] = dict(bpm=126, beats=4,
  W=T['home']['A'],
  H=('Dm Dm Bb F Gm Dm A A', ['D5:1 E5:1 F5:1 r:1', 'A4:3 r:1', 'Bb4:1 D5:1 F5:1 r:1', 'A5:3 r:1', 'G5:1 F5:1 D5:1 r:1', 'F5:1 E5:1 D5:1 r:1', 'C#5:1 E5:1 A4:1 r:1', 'E5:3 r:1']),
  M=('Dm Bb Dm Eb Dm Bb Gm A', ['A5:1 F5:1 D5:1 r:1', 'Bb5:1 F5:1 D5:1 r:1', 'A5:1 F5:1 D5:1 r:1', 'G5:1 Eb5:1 Bb4:1 r:1', 'D5:1 F5:1 A5:1 D6:1', 'D6:1.5 C6:.5 Bb5:1 F5:1', 'Bb5:1 A5:.5 G5:.5 D5:1 G5:1', 'C#5:1 E5:1 A5:1 r:1']),
  Y=('Dm Bb F C Dm Gm A Dm', ['D5:1 F5:1 A5:1 r:1', 'Bb5:1 A5:.5 G5:.5 F5:2', 'A5:1 C6:1 A5:1 r:1', 'G5:1.5 F5:.5 E5:2', 'D5:1 F5:1 A5:1 r:1', 'Bb5:1 D6:1 C6:.5 Bb5:.5 G5:1', 'A5:1.5 G5:.5 E5:1 C#5:1', 'D5:3 r:1']),
  R=('F Gm C', RHYME[:3]), S=('C', ['r:4']))
# After it is over. One piano, and room.
T['hush'] = dict(bpm=56, beats=4,
  A=('F F Dm Dm Bb C C C', ['A4:1 C5:1 F5:2', 'r:4', 'E5:1 D5:1 A4:2', 'r:4', 'Bb4:1 D5:1 F5:2', 'r:2 E5:2', 'G4:4', 'r:4']),
  B=('Bb Bb F F Gm Gm C C', ['D5:2 C5:1 Bb4:1', 'r:4', 'A4:4', 'r:4', 'Bb4:1 D5:1 G5:2', 'r:4', 'E5:2 C5:2', 'r:4']))
# Five in a bar: the four of the bell, and one for whoever else is coming.
T['five'] = dict(bpm=100, beats=5,
  A=('F Gm C F Bb Gm C F', [x + ' r:1' for x in RHYME[:4]] + [RHYME[4], 'D5:1.5 C5:.5 Bb4:1 G4:1 r:1', 'G4:1 C5:1 E5:1 D5:1 C5:1', 'F5:3 r:2']),
  B=('F Dm Bb C F Bb Gm C', ['A4:1 C5:1 F5:2 r:1', 'E5:1 D5:1 A4:2 r:1', 'Bb4:1 D5:1 F5:2 r:1', 'E5:1 D5:.5 C5:.5 G4:2 r:1', 'A4:1 C5:1 F5:1 A5:1 F5:1', 'G5:1 F5:1 D5:2 r:1', 'Bb4:1 D5:1 G5:2 F5:1', 'E5:1 G4:1 C5:2 r:1']))

# ---- who plays: (kind, instrument number, loudness, options)
def calm(mel, mel2, arp, pad, bass, **k):
    """First time through nearly alone, then with company."""
    pat = k.get('pat', [0, 1, 2, 3, 2, 1, 2, 3]); low = k.get('low', 0); up = k.get('up', 0)
    one = [('mel', mel, 80 + up, dict(oct=low)), ('arp', arp, 60 - up // 2, dict(pat=pat)), ('bass', bass, 54, dict(pat='long'))]
    two = one[:2] + [('pad', pad, 42, {}), ('bass', bass, 58, dict(pat='two'))]
    three = [('mel', mel2, 82 + up, dict(oct=k.get('low2', low))), ('arp', arp, 48, dict(pat=pat)), ('pad', pad, 46, {}), ('counter', k.get('second', 42), 52, {}), ('bass', bass, 60, dict(pat='two'))] + k.get('extra', [])
    four = [('mel', mel, 76 + up, dict(oct=low)), ('mel', mel2, 66 + up, dict(oct=k.get('low2', low))), ('arp', arp, 48, dict(pat=pat)), ('pad', pad, 52, {}), ('counter', k.get('second', 42), 54, {}), ('bass', bass, 62, dict(pat='two'))] + k.get('extra', [])
    return [('A', one), ('B', two), ('A', three), ('B', four)] if not k.get('short') else [('A', two), ('B', four)]
def fight(mel, mel2, ost, bass, **k):
    dr = k.get('drums', 'march'); low = k.get('low', 0)
    base = [('ost', ost, 62, dict(pat=k.get('pat', [0, 2, 1, 2, 3, 2, 1, 2]))), ('bass', bass, 84, dict(pat='drive')), ('drums', 0, 78, dict(kit=dr))]
    one = [('mel', mel, 88, dict(oct=low, short=True))] + base
    two = [('mel', mel2, 86, {}), ('pad', 48, 58, {})] + base
    three = [('mel', mel, 92, dict(oct=low, short=True)), ('mel', 48, 70, dict(oct=1)), ('counter', 60, 66, {}), ('pad', 48, 52, {})] + base
    four = [('mel', mel2, 90, {}), ('mel', mel, 78, dict(oct=low)), ('counter', 60, 70, {}), ('pad', k.get('pad', 48), 62, {})] + base[:2] + [('drums', 0, 88, dict(kit=dr, full=True))]
    return [('A', one), ('B', two), ('A', three), ('B', four)] if not k.get('short') else [('A', three), ('B', four)]

wait = ('knell', 14, 44, dict(answer=False))
answer = ('knell', 14, 50, dict(answer=True))
SONGS = {
  'home':     ('home', calm(71, 73, 24, 48, 32, extra=[wait])),
  # The flute was Wren's. First there is a hole where it was; later other people play it, on what they have.
  'home1':    ('home', [('A', [('arp', 24, 58, dict(pat=[0, 1, 2, 3, 2, 1, 2, 3])), ('bass', 32, 54, dict(pat='long'))]),
                        ('B', [('mel', 71, 66, {}), ('arp', 24, 52, dict(pat=[0, 1, 2, 3, 2, 1, 2, 3])), ('pad', 48, 40, {}), ('bass', 32, 56, dict(pat='two'))]),
                        ('A', [('arp', 24, 54, dict(pat=[0, 1, 2, 3, 2, 1, 2, 3])), ('pad', 48, 42, {}), ('counter', 42, 50, {}), ('bass', 32, 56, dict(pat='two')), wait]),
                        ('B', [('mel', 71, 70, {}), ('arp', 24, 48, dict(pat=[0, 1, 2, 3, 2, 1, 2, 3])), ('pad', 48, 48, {}), ('counter', 42, 54, {}), ('bass', 32, 60, dict(pat='two')), wait])]),
  'home2':    ('home', calm(71, 68, 24, 48, 32, extra=[answer], fill=True)),
  'memory':   ('home', [('A', [('mel', 10, 84, dict(oct=1, fill=True)), ('arp', 8, 34, dict(pat=[0, 2, 1, 2]))]), ('B', [('mel', 10, 84, dict(oct=1, fill=True)), ('arp', 8, 34, dict(pat=[0, 2, 1, 2])), ('pad', 52, 34, {})])]),
  'story':    ('story', [('A', [('mel', 0, 52, {}), ('arp', 0, 34, dict(pat=[0, 1, 2, 3], oct=0)), ('pad', 48, 34, {}), ('bass', 42, 40, dict(pat='long'))]), ('B', [('mel', 68, 50, {}), ('arp', 46, 36, dict(pat=[0, 1, 2, 3])), ('pad', 48, 38, {}), ('counter', 42, 40, {}), ('bass', 42, 42, dict(pat='long'))])]),
  'cinder':   ('cinder', calm(68, 40, 15, 48, 32, extra=[('drums', 0, 46, dict(kit='frame'))])),
  'cinder_f': ('cinder', fight(60, 56, 48, 43, low=-1)),
  'reach':    ('reach', calm(21, 71, 46, 48, 42, pat=[0, 1, 2, 3, 2, 1], short=True, second=60, up=14)),
  'reach_f':  ('reach', fight(56, 60, 48, 43, pat=[0, 2, 1, 3, 1, 2], drums='waltz', short=True)),
  'rot':      ('rot', calm(70, 71, 12, 45, 32, low=-1, pat=[0, 2, 1, 2, 3, 2, 1, 2], extra=[('drums', 0, 40, dict(kit='wood'))])),
  'rot_f':    ('rot', fight(57, 71, 45, 43, low=0, drums='tribal')),
  'span':     ('span', calm(73, 60, 46, 48, 42, low2=-1, pat=[0, 1, 2, 3, 4, 3, 2, 1])),
  'span_f':   ('span', fight(56, 40, 48, 43, drums='gallop')),
  'pyre':     ('pyre', calm(42, 68, 46, 52, 43, low=-1, second=48, up=20, extra=[('knell', 14, 46, dict(first=True))])),
  'pyre_f':   ('pyre', fight(60, 56, 48, 43, pad=52, low=-1, drums='march')),
  'hollow':   ('hollow', calm(11, 8, 89, 53, 43, pat=[0, 2, 1, 2], second=42, up=22)),
  'hollow_f': ('hollow', fight(61, 40, 44, 43, pad=52, drums='tribal')),
  'boss':     ('boss', fight(61, 56, 48, 43, drums='war')),
  'night':    ('night', fight(60, 52, 48, 43, pad=19, low=-1, drums='war')),
  # Under a voice, so there is never much of it.
  'keepers':  ('keepers', [('A', [('mel', 20, 56, {}), ('pad', 19, 50, dict(strict=True)), ('bass', 19, 40, dict(pat='long', strict=True))])]),
  'choir':    ('choir', [('A', [('mel', 53, 66, {}), ('pad', 52, 34, {}), ('bass', 42, 36, dict(pat='long'))])]),
  'unbound':  ('unbound', [('A', [('mel', 21, 54, {}), ('arp', 105, 44, dict(pat=[0, 2, 1, 3, 2])), ('ost', 108, 50, dict(pat=[2, 0, 1], oct=1)), ('bass', 32, 48, dict(pat='two'))])]),
  'archive':  ('archive', [('A', [('mel', 6, 56, dict(strict=True)), ('arp', 6, 40, dict(pat=[0, 2, 1, 2], strict=True, oct=-1)), ('drums', 0, 44, dict(kit='clock'))])]),
  'below':    ('below', [
      ('W', [('mel', 73, 96, {}), ('ost', 48, 54, dict(pat=[0, 2, 1, 2, 3, 2, 1, 2])), ('pad', 52, 40, {}), ('bass', 43, 74, dict(pat='two')), ('knell', 14, 52, dict(first=True))]),
      ('H', [('mel', 60, 92, {}), ('counter', 42, 62, {}), ('ost', 48, 60, dict(pat=[0, 2, 1, 2, 3, 2, 1, 2])), ('pad', 48, 48, {}), ('bass', 43, 82, dict(pat='drive')), ('drums', 0, 70, dict(kit='march'))]),
      ('M', [('mel', 40, 92, {}), ('mel', 11, 62, {}), ('ost', 48, 62, dict(pat=[0, 2, 1, 2, 3, 2, 1, 2])), ('pad', 52, 58, {}), ('bass', 43, 84, dict(pat='drive')), ('drums', 0, 76, dict(kit='tribal'))]),
      ('Y', [('mel', 56, 94, {}), ('mel', 40, 74, {}), ('counter', 60, 68, {}), ('ost', 48, 64, dict(pat=[0, 2, 1, 2, 3, 2, 1, 2])), ('pad', 48, 58, {}), ('bass', 43, 88, dict(pat='drive')), ('drums', 0, 86, dict(kit='war', full=True))]),
      ('R', [('mel', 73, 90, {}), ('mel', 60, 84, {}), ('mel', 40, 84, {}), ('mel', 10, 70, dict(oct=1)), ('pad', 52, 60, {}), ('bass', 43, 84, dict(pat='drive')), ('drums', 0, 80, dict(kit='march'))]),
      ('S', [('knell', 14, 74, dict(first=True))]),
      ('R', [('mel', 52, 90, {}), ('mel', 10, 74, dict(oct=1)), ('bass', 43, 60, dict(pat='long'))]),
      ('S', [('knell', 14, 64, dict(first=True))])]),
  # Home, four times over. In time to the hair; without a bell; everybody at once; and in five, with a beginner on the flute.
  'last1':    ('home', [(x, [('mel', 53, 70, dict(fill=True, strict=True)), ('mel', 11, 62, dict(fill=True, strict=True)), ('mel', 42, 56, dict(fill=True, strict=True, oct=-1)), ('arp', 46, 46, dict(pat=[0, 1, 2, 3], strict=True)), ('pad', 48, 44, dict(strict=True)), ('bass', 32, 58, dict(pat='two', strict=True))]) for x in 'AB']),
  'last2':    ('hush', [('A', [('mel', 0, 62, {})]), ('B', [('mel', 0, 58, {})])]),
  'last3':    ('home', [('A', [('mel', 71, 74, {}), ('arp', 24, 50, dict(pat=[0, 2, 1, 3, 2])), ('ost', 108, 54, dict(pat=[2, 0, 1], oct=1)), ('bass', 32, 56, dict(pat='two'))]),
                        ('B', [('mel', 21, 66, {}), ('arp', 105, 48, dict(pat=[0, 2, 1, 3, 2])), ('ost', 12, 54, dict(pat=[2, 0, 1], oct=1)), ('pad', 48, 36, {}), ('bass', 32, 58, dict(pat='two')), ('drums', 0, 44, dict(kit='frame'))]),
                        ('A', [('mel', 40, 72, {}), ('mel', 75, 58, dict(line=RHYME[:4])), ('arp', 24, 48, dict(pat=[0, 2, 1, 3, 2])), ('ost', 108, 56, dict(pat=[2, 0, 1], oct=1)), ('pad', 48, 42, {}), ('bass', 32, 60, dict(pat='two')), ('drums', 0, 46, dict(kit='frame'))]),
                        ('B', [('mel', 71, 74, {}), ('mel', 21, 56, {}), ('arp', 105, 46, dict(pat=[0, 2, 1, 3, 2])), ('ost', 12, 54, dict(pat=[2, 0, 1], oct=1)), ('counter', 42, 54, {}), ('pad', 48, 46, {}), ('bass', 32, 60, dict(pat='two')), ('drums', 0, 48, dict(kit='wood'))])]),
  'last4':    ('five', [('A', [('mel', 73, 84, dict(learn=True)), ('arp', 24, 52, dict(pat=[0, 1, 2, 1, 3])), ('bass', 32, 56, dict(pat='long'))]),
                        ('B', [('mel', 71, 70, {}), ('arp', 24, 52, dict(pat=[0, 1, 2, 3, 2, 1, 2, 3, 2, 1])), ('pad', 48, 42, {}), ('bass', 32, 58, dict(pat='two')), ('knell', 14, 46, dict(answer=True, n=5))]),
                        ('A', [('mel', 73, 84, dict(learn=True)), ('mel', 68, 56, {}), ('arp', 24, 48, dict(pat=[0, 1, 2, 3, 2, 1, 2, 3, 2, 1])), ('pad', 48, 48, {}), ('counter', 42, 52, {}), ('bass', 32, 60, dict(pat='two'))]),
                        ('B', [('mel', 73, 80, dict(learn=True)), ('mel', 71, 64, dict(oct=-1)), ('arp', 24, 48, dict(pat=[0, 1, 2, 3, 2, 1, 2, 3, 2, 1])), ('pad', 48, 50, {}), ('counter', 42, 54, {}), ('bass', 32, 60, dict(pat='two')), ('knell', 14, 50, dict(answer=True, n=5))])]),
}
