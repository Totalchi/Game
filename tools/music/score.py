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
  'home2':    ('home', calm(71, 73, 24, 48, 32, extra=[answer], fill=True)),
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
}
