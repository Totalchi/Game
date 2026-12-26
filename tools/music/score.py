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

# ---- more of everything: a second tune for every place, and fights that do not all march
T['cinder2'] = dict(bpm=96, beats=3,
  A=('Am Am F F C C E E Am Am F F Dm E Am Am', ['A4:2 C5:1', 'E5:3', 'F5:2 E5:1', 'C5:3', 'G5:2 E5:1', 'C5:2 D5:1', 'E5:2 D5:1', 'B4:3', 'A4:2 C5:1', 'E5:2 A5:1', 'A5:2 G5:1', 'F5:3', 'D5:1 F5:1 A5:1', 'G#5:2 E5:1', 'A5:3', 'r:3']),
  B=('F G C C Dm G C C F G Em Am Dm E Am E', ['A5:2 G5:.5 F5:.5', 'G5:2 D5:1', 'E5:2 G5:1', 'E5:3', 'F5:2 E5:.5 D5:.5', 'D5:2 B4:1', 'C5:3', 'r:1 G4:1 C5:1', 'A5:2 C6:1', 'B5:2 G5:1', 'G5:2 E5:1', 'C5:2 A4:1', 'D5:1 F5:1 A5:1', 'G#5:1 B5:1 G#5:1', 'A5:3', 'E5:3']))
T['reach2'] = dict(bpm=76, beats=4,
  A=('Dm Am Bb F Gm Dm Eb A', ['D5:1.5 E5:.5 F5:2', 'E5:1.5 C5:.5 A4:2', 'D5:1 F5:1 Bb5:1.5 A5:.5', 'A5:3 r:1', 'G5:1.5 A5:.5 Bb5:1 G5:1', 'F5:1 E5:.5 D5:.5 A4:2', 'G5:1.5 F5:.5 Eb5:2', 'C#5:1 E5:1 A5:1 r:1']),
  B=('Bb C Am Dm Bb C F A', ['F5:2 D5:1 F5:1', 'E5:2 G5:2', 'C5:1 E5:1 A5:1.5 G5:.5', 'F5:3 r:1', 'Bb5:1.5 A5:.5 G5:1 F5:1', 'G5:1.5 E5:.5 C5:1 E5:1', 'A5:2 F5:1 C5:1', 'E5:2 C#5:1 r:1']))
T['rot2'] = dict(bpm=132, beats=3,
  A=('Em Em A A Em Em D D Em Em A A C D Em Em', ['E5:1 G5:1 B5:1', 'G5:1 B5:1 E5:1', 'C#5:1 E5:1 A5:1', 'E5:1 A5:1 C#5:1', 'E5:1 G5:1 B5:1', 'E6:1 B5:1 G5:1', 'F#5:1 A5:1 D5:1', 'F#5:2 r:1', 'E5:1 G5:1 B5:1', 'G5:1 B5:1 G5:1', 'A5:1 E5:1 C#5:1', 'E5:2 r:1', 'G5:1 E5:1 C5:1', 'F#5:1 D5:1 A4:1', 'B4:1 E5:1 G5:1', 'E5:2 r:1']),
  B=('G G D D Am Am Em Em C C G G Am B Em Em', ['B5:2 A5:1', 'G5:2 D5:1', 'F#5:2 E5:1', 'D5:3', 'C5:1 E5:1 A5:1', 'A5:1 E5:1 C5:1', 'B4:1 E5:1 G5:1', 'B5:2 r:1', 'C6:2 B5:1', 'G5:2 E5:1', 'D5:1 G5:1 B5:1', 'B5:1 G5:1 D5:1', 'E5:1 A5:1 C6:1', 'B5:1 F#5:1 D#5:1', 'E5:3', 'r:3']))
T['span2'] = dict(bpm=90, beats=4,
  A=('G D Em C G D C D', ['D5:1 G5:1 B5:2', 'A5:1.5 F#5:.5 D5:2', 'G5:1 B5:1 E6:1.5 D6:.5', 'C6:1 B5:.5 G5:.5 E5:2', 'D5:1 G5:1 B5:1 D6:1', 'A5:2 F#5:1 r:1', 'E5:1 G5:1 C6:1 B5:.5 G5:.5', 'A5:3 r:1']),
  B=('Em Bm C G Am Em C D', ['E5:1.5 F#5:.5 G5:1 B5:1', 'F#5:2 D5:1 B4:1', 'C5:1 E5:1 G5:1.5 E5:.5', 'D5:3 r:1', 'C5:1 E5:1 A5:1.5 B5:.5', 'G5:2 E5:1 B4:1', 'C6:1.5 B5:.5 G5:1 E5:1', 'F#5:1 A5:1 D6:1 r:1']))
T['pyre2'] = dict(bpm=74, beats=4,
  A=('Cm Bb Ab Eb Fm Cm Ab G', ['C5:1.5 D5:.5 Eb5:2', 'D5:1.5 C5:.5 Bb4:2', 'C5:1 Eb5:1 Ab5:1.5 G5:.5', 'G5:3 r:1', 'Ab5:1.5 G5:.5 F5:1 C5:1', 'Eb5:1.5 D5:.5 C5:1 G4:1', 'Ab4:1 C5:1 Eb5:1 C5:1', 'D5:2 B4:1 r:1']),
  B=('Ab Bb Eb Cm Fm G Cm G', ['C5:1 Eb5:1 Ab5:2', 'Bb5:1.5 Ab5:.5 F5:2', 'G5:1.5 F5:.5 Eb5:1 Bb4:1', 'Eb5:3 r:1', 'F5:1 Ab5:1 C6:1.5 Bb5:.5', 'B5:1.5 G5:.5 D5:2', 'Eb5:1 D5:.5 C5:.5 G4:2', 'B4:1 D5:1 G5:1 r:1']))
T['hollow2'] = dict(bpm=88, beats=5,
  A=('Bm Bm G G Em Em F# F#', ['B4:1 D5:1 F#5:2 r:1', 'F#5:1 D5:1 B4:2 r:1', 'D5:1 G5:1 B5:2 r:1', 'B5:1 G5:1 D5:2 r:1', 'E5:1 G5:1 B5:2 r:1', 'G5:1 F#5:1 E5:2 r:1', 'F#5:1 E5:1 C#5:2 r:1', 'A#4:1 C#5:1 F#5:2 r:1']),
  B=('D A Bm G Em G F# F#', ['A5:2 F#5:1 D5:1 r:1', 'E5:2 C#5:1 A4:1 r:1', 'D5:1 F#5:1 B5:2 r:1', 'B5:1 A5:1 G5:1 D5:1 r:1', 'G5:2 E5:1 B4:1 r:1', 'D5:1 G5:1 B5:2 r:1', 'C#6:1 A#5:1 F#5:2 r:1', 'E5:1 C#5:1 A#4:2 r:1']))
# Fights. Somebody running, somebody dancing, something heavy, somebody on tiptoe, a wave, and one that is simply glad to be here.
T['run'] = dict(bpm=148, beats=4,
  A=('Am Am F G Am F G E', ['A5:.5 B5:.5 C6:1 B5:1 A5:1', 'E5:1 A5:1 C6:.5 A5:.5 E5:1', 'F5:.5 G5:.5 A5:1 C6:1 A5:1', 'B5:1.5 A5:.5 G5:1 D5:1', 'A5:.5 B5:.5 C6:1 E6:1 C6:1', 'A5:1 F5:1 C5:1 F5:1', 'G5:.5 A5:.5 B5:1 D6:1 B5:1', 'G#5:1 E5:1 B5:1 r:1']),
  B=('F G Em Am F G C E', ['A5:2 C6:2', 'B5:2 D6:1 B5:1', 'G5:2 B5:1 G5:1', 'A5:1.5 B5:.5 C6:1 r:1', 'A5:1 F5:1 A5:1 C6:1', 'B5:1 G5:1 B5:1 D6:1', 'E6:2 C6:1 G5:1', 'B5:1 G#5:1 E5:1 r:1']),
  C=('Am Em F C Dm Am E E', ['A4:2 C5:1 E5:1', 'G5:2 E5:1 B4:1', 'A4:1 C5:1 F5:2', 'E5:2 G5:1 E5:1', 'F5:1.5 E5:.5 D5:1 A4:1', 'C5:2 E5:1 A5:1', 'G#5:2 B5:1 G#5:1', 'E5:3 r:1']))
T['jig'] = dict(bpm=174, beats=3,
  A=('Dm Dm C C F C Am Am Dm Dm C C F C Dm Dm', ['D5:.5 E5:.5 F5:.5 A5:1 F5:.5', 'D5:1 A4:.5 D5:1 r:.5', 'C5:.5 E5:.5 G5:.5 E5:1 C5:.5', 'G4:1 C5:.5 E5:1 r:.5', 'F5:.5 G5:.5 A5:.5 C6:1 A5:.5', 'G5:1 E5:.5 C5:1 r:.5', 'A4:.5 C5:.5 E5:.5 A5:1 G5:.5', 'E5:1.5 r:1.5', 'D5:.5 E5:.5 F5:.5 A5:1 F5:.5', 'D6:1 A5:.5 F5:1 D5:.5', 'E5:.5 G5:.5 C6:.5 G5:1 E5:.5', 'C5:1 E5:.5 G5:1 r:.5', 'A5:1 F5:.5 C5:1 F5:.5', 'E5:1 G5:.5 E5:1 C5:.5', 'D5:1.5 F5:1 E5:.5', 'D5:1.5 r:1.5']),
  B=('F F C C Gm Gm Dm Dm Bb Bb F F Gm C Dm Dm', ['A5:1 C6:.5 A5:1 F5:.5', 'C5:1 F5:.5 A5:1 r:.5', 'G5:1 E5:.5 C5:1 E5:.5', 'G5:1.5 r:1.5', 'Bb5:1 A5:.5 G5:1 D5:.5', 'G5:1 Bb5:.5 D6:1 r:.5', 'A5:1 F5:.5 D5:1 F5:.5', 'A5:1.5 r:1.5', 'D6:1 Bb5:.5 F5:1 Bb5:.5', 'D5:1 F5:.5 Bb5:1 r:.5', 'C6:1 A5:.5 F5:1 A5:.5', 'C5:1 F5:.5 A5:1 r:.5', 'G5:.5 A5:.5 Bb5:.5 D6:1 Bb5:.5', 'C6:1 G5:.5 E5:1 C5:.5', 'D5:1 F5:.5 A5:1 F5:.5', 'D5:1.5 r:1.5']))
T['iron'] = dict(bpm=92, beats=4,
  A=('Gm Gm Eb D Gm Cm Eb D', ['G4:1.5 A4:.5 Bb4:1 D5:1', 'G5:2 F5:1 D5:1', 'Eb5:1.5 D5:.5 Bb4:1 G4:1', 'A4:1 D5:1 F#5:1 r:1', 'G5:1.5 F5:.5 D5:1 Bb4:1', 'C5:1 Eb5:1 G5:1.5 F5:.5', 'Eb5:1 G5:1 Bb5:1 G5:1', 'A5:1 F#5:1 D5:1 r:1']),
  B=('Bb F Cm Gm Eb F D D', ['D5:2 F5:1 Bb5:1', 'A5:2 F5:1 C5:1', 'Eb5:1.5 F5:.5 G5:1 C5:1', 'D5:3 r:1', 'G5:1.5 F5:.5 Eb5:1 Bb4:1', 'A4:1 C5:1 F5:1 A5:1', 'F#5:2 A5:1 F#5:1', 'D5:2 r:2']))
T['sneak'] = dict(bpm=116, beats=4,
  A=('Em Em C B Em Em C B', ['E5:.5 r:.5 G5:.5 r:.5 B5:1 r:1', 'B4:.5 r:.5 E5:.5 r:.5 G5:1 r:1', 'C5:.5 E5:.5 G5:.5 E5:.5 C6:1 r:1', 'B5:.5 A5:.5 F#5:.5 D#5:.5 B4:1 r:1', 'E5:.5 r:.5 G5:.5 r:.5 B5:1 E6:1', 'E6:.5 B5:.5 G5:.5 E5:.5 B4:1 r:1', 'C5:.5 E5:.5 G5:.5 C6:.5 E6:1 C6:1', 'B5:1 F#5:1 D#5:1 r:1']),
  B=('Am Em F# B Am Em C B', ['C6:1.5 B5:.5 A5:1 E5:1', 'B5:1.5 A5:.5 G5:1 E5:1', 'A#5:1 C#6:1 A#5:1 F#5:1', 'B5:2 D#5:1 r:1', 'A5:1 C6:1 E6:1 C6:1', 'B5:1 G5:1 E5:1 G5:1', 'C6:1 G5:1 E5:1 C5:1', 'D#5:1 F#5:1 B5:1 r:1']))
T['wave'] = dict(bpm=126, beats=5,
  A=('F#m F#m D E F#m D Bm C#', ['F#5:1 A5:1 C#6:1 A5:1 F#5:1', 'C#5:1 F#5:1 A5:2 r:1', 'D5:1 F#5:1 A5:1 F#5:1 D5:1', 'E5:1 G#5:1 B5:2 r:1', 'C#6:1 A5:1 F#5:1 A5:1 C#6:1', 'D6:1 A5:1 F#5:2 r:1', 'B5:1 D6:1 B5:1 F#5:1 D5:1', 'G#5:1 F5:1 C#5:2 r:1']),
  B=('D E A F#m D E C# C#', ['A5:2 F#5:1 D5:2', 'B5:2 G#5:1 E5:2', 'C#6:2 A5:1 E5:2', 'F#5:3 A5:2', 'D6:2 A5:1 F#5:2', 'E6:2 B5:1 G#5:2', 'F5:1 G#5:1 C#6:2 B5:1', 'G#5:3 r:2']))
T['bright'] = dict(bpm=132, beats=4,
  A=('C Bb F C C Bb F G', ['C5:1 G5:1 E5:.5 F5:.5 G5:1', 'F5:1.5 D5:.5 Bb4:2', 'A4:1 C5:1 F5:1 A5:1', 'G5:3 r:1', 'C6:1 G5:1 E5:.5 F5:.5 G5:1', 'Bb5:1.5 F5:.5 D5:2', 'A5:1 C6:1 A5:1 F5:1', 'B5:1 D6:1 G5:1 r:1']),
  B=('Am Em F C Dm G C G', ['C6:2 B5:.5 A5:.5 E5:1', 'G5:2 B5:1 G5:1', 'A5:1.5 G5:.5 F5:1 C5:1', 'E5:2 G5:1 r:1', 'F5:1 A5:1 D6:1.5 C6:.5', 'B5:1 G5:1 D5:1 G5:1', 'C6:2 G5:1 E5:1', 'D5:1 G5:1 B5:1 r:1']))
T['elite'] = dict(bpm=124, beats=4,
  A=('Cm Cm Ab G Cm Fm Ab G', ['C5:.5 C5:.5 Eb5:1 D5:.5 C5:.5 G4:1', 'C5:.5 C5:.5 Eb5:1 G5:1 r:1', 'Ab5:1 G5:.5 F5:.5 Eb5:1 C5:1', 'D5:1 B4:1 G4:1 r:1', 'C5:.5 C5:.5 Eb5:1 G5:1 C6:1', 'Ab5:1.5 G5:.5 F5:1 C5:1', 'Eb5:1 Ab5:1 C6:1 Ab5:1', 'G5:1 D5:1 B4:1 r:1']),
  B=('Ab Bb Gm Cm Ab Fm G G', ['C6:2 Ab5:1 Eb5:1', 'D6:2 Bb5:1 F5:1', 'Bb5:2 G5:1 D5:1', 'Eb5:2 G5:1 C6:1', 'C6:1 Ab5:1 Eb5:1 Ab5:1', 'F5:1 Ab5:1 C6:2', 'B5:2 D6:1 B5:1', 'G5:2 r:2']))
T['boss2'] = dict(bpm=150, beats=4,
  A=('Em F Em D Em F G B', ['E5:.5 E5:.5 E5:1 G5:1 r:1', 'F5:.5 F5:.5 A5:1 C6:1 r:1', 'B5:1 G5:1 E5:1 G5:1', 'A5:1 F#5:1 D5:1 r:1', 'E5:.5 E5:.5 E5:1 B5:1 r:1', 'C6:1.5 A5:.5 F5:1 C5:1', 'D5:1 G5:1 B5:1 D6:1', 'D#6:1 B5:1 F#5:1 r:1']),
  B=('C D Em Em Am Bm C B', ['G5:3 E5:1', 'A5:3 F#5:1', 'B5:2 E6:1 B5:1', 'G5:2 E5:1 r:1', 'A5:2 C6:1 E6:1', 'D6:2 B5:1 F#5:1', 'E5:1 G5:1 C6:1 E6:1', 'D#6:2 B5:1 r:1']),
  C=('Em Em C C Am Am B B', ['E5:4', 'B5:3 r:1', 'C6:4', 'G5:3 r:1', 'A5:4', 'C6:2 A5:2', 'B5:4', 'F#5:2 r:2']))
T['boss3'] = dict(bpm=168, beats=3,
  A=('Fm Fm Db Db Eb Eb C C Fm Fm Db Db Bbm C Fm Fm', ['F5:1 Ab5:1 C6:1', 'C6:2 Ab5:1', 'Db6:1 Ab5:1 F5:1', 'Ab5:2 r:1', 'G5:1 Bb5:1 Eb6:1', 'Eb6:2 Bb5:1', 'E5:1 G5:1 C6:1', 'G5:2 r:1', 'F5:1 Ab5:1 C6:1', 'F6:2 C6:1', 'Db6:1 C6:1 Ab5:1', 'F5:2 r:1', 'Bb5:1 Db6:1 Bb5:1', 'C6:1 G5:1 E5:1', 'F5:3', 'r:3']),
  B=('Ab Ab Eb Eb Fm Fm Cm Cm Db Db Ab Ab Bbm C Fm C', ['C6:3', 'Ab5:2 Eb5:1', 'Bb5:3', 'G5:2 Eb5:1', 'Ab5:3', 'F5:2 C5:1', 'Eb5:3', 'G5:2 C5:1', 'F5:2 Ab5:1', 'Db6:3', 'C6:2 Ab5:1', 'Eb5:3', 'Db5:1 F5:1 Bb5:1', 'C6:1 Bb5:1 G5:1', 'Ab5:2 F5:1', 'E5:2 r:1']))
# Two more for by the fire: one for the morning, when things get mended, and one for when the lamps are lit.
T['morning'] = dict(bpm=100, beats=4,
  A=('C F C G Am F G C', ['E5:1 G5:1 C6:1.5 B5:.5', 'A5:1 F5:1 C5:2', 'E5:1 G5:.5 E5:.5 C5:1 E5:1', 'D5:3 r:1', 'C5:1 E5:1 A5:1.5 G5:.5', 'F5:1 A5:1 C6:1 A5:1', 'B5:1 G5:1 D5:1 F5:1', 'E5:2 C5:1 r:1']),
  B=('F C G Am F C Dm G', ['A5:1.5 G5:.5 F5:1 A5:1', 'G5:2 E5:1 C5:1', 'D5:1.5 E5:.5 D5:1 B4:1', 'C5:2 E5:1 r:1', 'F5:1 A5:1 C6:1.5 A5:.5', 'G5:1 E5:1 C5:1 E5:1', 'D5:1 F5:1 A5:1 F5:1', 'G5:1 D5:1 B4:1 r:1']))
T['dusk'] = dict(bpm=92, beats=3,
  A=('F Am Bb F Gm C F C F Am Bb F Gm C F F', ['A5:2 F5:1', 'E5:2 C5:1', 'D5:1 F5:1 Bb5:1', 'A5:3', 'G5:2 Bb5:1', 'G5:1 E5:1 C5:1', 'F5:2 A5:1', 'G5:3', 'A5:2 C6:1', 'C6:2 A5:1', 'Bb5:1 A5:1 F5:1', 'C5:3', 'D5:1 G5:1 Bb5:1', 'E5:2 G5:1', 'F5:3', 'r:3']),
  B=('Bb C Am Dm Bb C F F Bb C Am Dm Gm C F C', ['D5:1 F5:1 Bb5:1', 'C6:2 G5:1', 'A5:2 E5:1', 'F5:3', 'D5:1 F5:1 D5:1', 'E5:2 C5:1', 'A4:1 C5:1 F5:1', 'A5:3', 'Bb5:2 F5:1', 'G5:2 E5:1', 'C5:1 E5:1 A5:1', 'F5:2 D5:1', 'Bb4:1 D5:1 G5:1', 'E5:2 C5:1', 'F5:3', 'C5:2 r:1']))
# And three beds to lay a voice on: something warm, something heavy, something that looks up.
T['warmth'] = dict(bpm=62, beats=4,
  A=('Bb F Gm Eb Bb F Eb F', ['D5:3 r:1', 'C5:3 r:1', 'Bb4:2 D5:2', 'G4:3 r:1', 'F5:3 r:1', 'C5:2 A4:2', 'G4:2 Bb4:2', 'A4:3 r:1']),
  B=('Gm Eb Bb F Gm Eb F F', ['Bb4:3 r:1', 'r:2 Bb4:2', 'D5:3 r:1', 'C5:3 r:1', 'D5:2 Bb4:2', 'G4:3 r:1', 'A4:2 C5:2', 'r:4']))
T['weight'] = dict(bpm=58, beats=4,
  A=('Cm Cm Ab Ab Fm Fm G G', ['G4:4', 'r:4', 'Eb5:3 r:1', 'C5:4', 'Ab4:4', 'r:2 C5:2', 'D5:3 r:1', 'B4:4']),
  B=('Ab Eb Fm Cm Ab Eb G G', ['C5:4', 'Bb4:3 r:1', 'Ab4:2 F4:2', 'G4:4', 'r:2 C5:2', 'G4:3 r:1', 'B4:4', 'r:4']))
T['window'] = dict(bpm=68, beats=4,
  A=('D A Bm G D A G A', ['F#5:3 r:1', 'E5:3 r:1', 'D5:2 F#5:2', 'B4:3 r:1', 'A5:3 r:1', 'E5:2 C#5:2', 'D5:2 B4:2', 'C#5:3 r:1']),
  B=('G D Em Bm G D A A', ['B4:2 D5:2', 'F#5:3 r:1', 'G5:2 E5:2', 'D5:3 r:1', 'B4:2 G4:2', 'A4:3 r:1', 'C#5:2 E5:2', 'r:4']))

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

OFF = [(0.5, 0.8, 0.4), (1.5, 0.9, 0.4), (2.5, 0.8, 0.4), (3.5, 1, 0.4)]
FOLK = [(0, 1, 0.9), (1, 0.7, 0.4), (1.5, 0.6, 0.4), (2, 0.9, 0.9), (3, 0.7, 0.4), (3.5, 0.6, 0.4)]
HIT = [(0, 1.1, 0.3), (1.5, 0.95, 0.3), (3, 1, 0.3)]
SONGS.update({
  # A slow waltz on a cold hearth, a boat with nobody in it, a crooked dance, a high wind, a chapel, and five steps down.
  'cinder2':  ('cinder2', [('A', [('mel', 71, 76, {}), ('arp', 25, 56, dict(pat=[0, 1, 2, 3, 2, 1])), ('bass', 32, 54, dict(pat='two'))]),
                           ('B', [('mel', 40, 74, {}), ('arp', 25, 52, dict(pat=[0, 1, 2, 3, 2, 1])), ('pad', 49, 40, {}), ('bass', 32, 58, dict(pat='two'))]),
                           ('A', [('mel', 21, 66, {}), ('counter', 42, 54, {}), ('arp', 25, 50, dict(pat=[0, 2, 1, 3, 1, 2])), ('pad', 49, 40, {}), ('bass', 32, 58, dict(pat='two')), ('drums', 0, 36, dict(kit='brush'))]),
                           ('B', [('mel', 71, 74, {}), ('mel', 40, 60, dict(oct=-1)), ('counter', 42, 54, {}), ('arp', 46, 46, dict(pat=[0, 1, 2, 3, 2, 1])), ('pad', 49, 46, {}), ('bass', 32, 60, dict(pat='two')), ('drums', 0, 40, dict(kit='brush'))])]),
  'reach2':   ('reach2', [('A', [('mel', 42, 78, dict(oct=-1)), ('arp', 46, 56, dict(pat=[0, 1, 2, 3, 4, 3, 2, 1])), ('pad', 89, 34, {})]),
                          ('B', [('mel', 68, 70, {}), ('arp', 46, 52, dict(pat=[0, 1, 2, 3, 4, 3, 2, 1])), ('pad', 48, 40, {}), ('bass', 43, 50, dict(pat='long'))]),
                          ('A', [('mel', 8, 62, dict(oct=1)), ('counter', 42, 62, {}), ('arp', 46, 48, dict(pat=[0, 2, 1, 3, 2, 4, 3, 1])), ('pad', 48, 42, {}), ('bass', 43, 52, dict(pat='long'))]),
                          ('B', [('mel', 40, 72, {}), ('mel', 68, 56, {}), ('arp', 46, 48, dict(pat=[0, 1, 2, 3, 4, 3, 2, 1])), ('pad', 48, 50, {}), ('counter', 42, 56, {}), ('bass', 43, 56, dict(pat='long'))])]),
  'rot2':     ('rot2', [('A', [('mel', 70, 80, dict(oct=-1, short=True)), ('ost', 45, 60, dict(pat=[0, 2, 1])), ('bass', 32, 60, dict(pat='two'))]),
                        ('B', [('mel', 71, 76, {}), ('arp', 12, 56, dict(pat=[0, 2, 1, 2, 3, 2])), ('ost', 45, 52, dict(pat=[0, 2, 1])), ('bass', 32, 60, dict(pat='two')), ('drums', 0, 40, dict(kit='wood3'))]),
                        ('A', [('mel', 11, 70, dict(oct=1)), ('mel', 70, 68, dict(oct=-1, short=True)), ('ost', 45, 56, dict(pat=[0, 2, 1])), ('pad', 49, 36, {}), ('bass', 32, 62, dict(pat='two')), ('drums', 0, 42, dict(kit='wood3'))]),
                        ('B', [('mel', 73, 72, {}), ('mel', 71, 62, dict(oct=-1)), ('arp', 12, 52, dict(pat=[0, 2, 1, 2, 3, 2])), ('ost', 45, 50, dict(pat=[0, 2, 1])), ('pad', 49, 42, {}), ('bass', 32, 62, dict(pat='two')), ('drums', 0, 44, dict(kit='wood3'))])]),
  'span2':    ('span2', [('A', [('mel', 78, 56, {}), ('strum', 25, 50, dict(hits=FOLK)), ('bass', 32, 54, dict(pat='two'))]),
                         ('B', [('mel', 40, 74, {}), ('strum', 25, 48, dict(hits=FOLK)), ('pad', 49, 40, {}), ('bass', 32, 58, dict(pat='two'))]),
                         ('A', [('mel', 73, 74, {}), ('arp', 46, 50, dict(pat=[0, 1, 2, 3, 4, 3, 2, 1])), ('pad', 49, 46, {}), ('counter', 60, 48, {}), ('bass', 32, 58, dict(pat='two')), ('drums', 0, 40, dict(kit='frame'))]),
                         ('B', [('mel', 40, 74, {}), ('mel', 73, 56, dict(oct=1)), ('strum', 25, 46, dict(hits=FOLK)), ('pad', 49, 50, {}), ('counter', 60, 52, {}), ('bass', 32, 62, dict(pat='two')), ('drums', 0, 44, dict(kit='frame'))])]),
  'pyre2':    ('pyre2', [('A', [('mel', 41, 82, {}), ('pad', 19, 36, {}), ('bass', 43, 50, dict(pat='long'))]),
                         ('B', [('mel', 53, 70, {}), ('pad', 52, 42, {}), ('arp', 46, 46, dict(pat=[0, 1, 2, 3])), ('bass', 43, 54, dict(pat='long'))]),
                         ('A', [('mel', 68, 68, {}), ('counter', 42, 62, {}), ('pad', 19, 40, {}), ('arp', 46, 44, dict(pat=[0, 2, 1, 3])), ('bass', 43, 54, dict(pat='long')), ('knell', 14, 44, dict(first=True))]),
                         ('B', [('mel', 41, 80, {}), ('mel', 53, 60, {}), ('counter', 42, 60, {}), ('pad', 52, 50, {}), ('arp', 46, 44, dict(pat=[0, 1, 2, 3])), ('bass', 43, 58, dict(pat='long')), ('knell', 14, 46, dict(first=True))])]),
  'hollow2':  ('hollow2', [('A', [('mel', 11, 78, {}), ('bass', 32, 60, dict(pat='five'))]),
                           ('B', [('mel', 42, 74, dict(oct=-1)), ('arp', 11, 48, dict(pat=[0, 1, 2, 3, 2])), ('pad', 89, 38, {}), ('bass', 32, 60, dict(pat='five'))]),
                           ('A', [('mel', 71, 70, dict(oct=-1)), ('mel', 11, 52, dict(oct=1)), ('pad', 89, 40, {}), ('bass', 32, 60, dict(pat='five')), ('drums', 0, 36, dict(kit='drip'))]),
                           ('B', [('mel', 40, 68, {}), ('counter', 42, 58, {}), ('arp', 11, 46, dict(pat=[0, 1, 2, 3, 2])), ('pad', 53, 40, {}), ('bass', 32, 62, dict(pat='five')), ('drums', 0, 40, dict(kit='drip'))])]),
  'run':      ('run', [('A', [('mel', 40, 92, {}), ('ost', 48, 58, dict(pat=[0, 2, 1, 2, 3, 2, 1, 2])), ('bass', 43, 80, dict(pat='drive')), ('drums', 0, 72, dict(kit='gallop'))]),
                       ('B', [('mel', 73, 84, {}), ('mel', 40, 70, {}), ('stab', 60, 64, dict(hits=HIT)), ('ost', 48, 54, dict(pat=[0, 2, 1, 2, 3, 2, 1, 2])), ('bass', 43, 82, dict(pat='drive')), ('drums', 0, 78, dict(kit='gallop'))]),
                       ('C', [('mel', 57, 86, dict(oct=-1)), ('trem', 48, 56, {}), ('bass', 43, 76, dict(pat='long')), ('drums', 0, 70, dict(kit='half'))]),
                       ('A', [('mel', 40, 90, {}), ('mel', 56, 72, dict(short=True)), ('ost', 48, 60, dict(pat=[0, 2, 1, 2, 3, 2, 1, 2])), ('bass', 43, 84, dict(pat='drive')), ('drums', 0, 84, dict(kit='gallop', full=True))]),
                       ('C', [('mel', 42, 84, dict(oct=-1)), ('ost', 45, 66, dict(pat=[0, 2, 1, 2, 3, 2, 1, 2])), ('pad', 52, 44, {}), ('bass', 32, 70, dict(pat='two')), ('drums', 0, 60, dict(kit='taps'))]),
                       ('B', [('mel', 56, 86, {}), ('mel', 40, 84, {}), ('counter', 60, 66, {}), ('pad', 48, 58, {}), ('bass', 43, 86, dict(pat='drive')), ('drums', 0, 88, dict(kit='gallop', full=True))])]),
  'jig':      ('jig', [('A', [('mel', 110, 78, {}), ('strum', 25, 56, dict(hits=[(0, 1, 0.8), (1, 0.6, 0.3), (1.5, 0.9, 0.8), (2.5, 0.6, 0.3)])), ('bass', 32, 72, dict(pat='jig')), ('drums', 0, 64, dict(kit='jig'))]),
                       ('B', [('mel', 21, 74, {}), ('strum', 25, 54, dict(hits=[(0, 1, 0.8), (1, 0.6, 0.3), (1.5, 0.9, 0.8), (2.5, 0.6, 0.3)])), ('pad', 48, 42, {}), ('bass', 32, 74, dict(pat='jig')), ('drums', 0, 68, dict(kit='jig'))]),
                       ('A', [('mel', 73, 82, {}), ('mel', 110, 62, {}), ('ost', 45, 62, dict(pat=[0, 2, 1, 2, 3, 1])), ('bass', 32, 76, dict(pat='jig')), ('drums', 0, 74, dict(kit='jig', full=True))]),
                       ('B', [('mel', 60, 80, dict(oct=-1)), ('trem', 48, 48, {}), ('bass', 43, 76, dict(pat='jig')), ('drums', 0, 74, dict(kit='jig', full=True))]),
                       ('A', [('mel', 71, 78, dict(oct=-1)), ('ost', 45, 60, dict(pat=[0, 2, 1, 2, 3, 1])), ('bass', 32, 72, dict(pat='jig')), ('drums', 0, 60, dict(kit='jig'))]),
                       ('B', [('mel', 110, 78, {}), ('mel', 73, 74, {}), ('mel', 21, 56, {}), ('counter', 60, 62, {}), ('strum', 25, 56, dict(hits=[(0, 1, 0.8), (1, 0.6, 0.3), (1.5, 0.9, 0.8), (2.5, 0.6, 0.3)])), ('bass', 43, 80, dict(pat='jig')), ('drums', 0, 84, dict(kit='jig', full=True))])]),
  'iron':     ('iron', [('A', [('mel', 57, 92, dict(oct=-1)), ('ost', 43, 78, dict(pat=[0, 0, 2, 0, 1, 0, 2, 1], oct=-1)), ('drums', 0, 92, dict(kit='half'))]),
                        ('B', [('mel', 60, 90, {}), ('trem', 48, 60, {}), ('bass', 43, 84, dict(pat='two')), ('drums', 0, 90, dict(kit='half'))]),
                        ('A', [('mel', 61, 86, dict(oct=-1)), ('mel', 48, 74, {}), ('ost', 43, 78, dict(pat=[0, 0, 2, 0, 1, 0, 2, 1], oct=-1)), ('pad', 52, 48, {}), ('drums', 0, 96, dict(kit='half', full=True))]),
                        ('B', [('mel', 56, 86, {}), ('mel', 60, 80, {}), ('stab', 61, 66, dict(hits=HIT)), ('trem', 48, 62, {}), ('bass', 43, 90, dict(pat='two')), ('drums', 0, 100, dict(kit='half', full=True))])]),
  'sneak':    ('sneak', [('A', [('mel', 45, 92, dict(short=True)), ('bass', 32, 72, dict(pat='two')), ('drums', 0, 60, dict(kit='taps'))]),
                         ('B', [('mel', 71, 80, {}), ('ost', 45, 66, dict(pat=[0, 2, 1, 2, 3, 2, 1, 2])), ('bass', 32, 74, dict(pat='two')), ('drums', 0, 64, dict(kit='taps'))]),
                         ('A', [('mel', 13, 80, dict(oct=1, short=True)), ('mel', 45, 84, dict(short=True)), ('stab', 45, 60, dict(hits=OFF)), ('bass', 32, 78, dict(pat='drive')), ('drums', 0, 70, dict(kit='taps', full=True))]),
                         ('B', [('mel', 40, 84, {}), ('counter', 70, 66, {}), ('stab', 45, 62, dict(hits=OFF)), ('bass', 43, 80, dict(pat='drive')), ('drums', 0, 74, dict(kit='taps', full=True))]),
                         ('A', [('mel', 70, 84, dict(oct=-1, short=True)), ('trem', 48, 44, {}), ('bass', 32, 72, dict(pat='two')), ('drums', 0, 60, dict(kit='clock'))]),
                         ('B', [('mel', 40, 86, {}), ('mel', 73, 72, {}), ('counter', 60, 60, {}), ('ost', 48, 58, dict(pat=[0, 2, 1, 2, 3, 2, 1, 2])), ('bass', 43, 84, dict(pat='drive')), ('drums', 0, 78, dict(kit='march'))])]),
  'wave':     ('wave', [('A', [('mel', 68, 84, {}), ('ost', 46, 66, dict(pat=[0, 1, 2, 3, 2, 1, 2, 3, 2, 1])), ('bass', 43, 78, dict(pat='five')), ('drums', 0, 74, dict(kit='five'))]),
                        ('B', [('mel', 60, 88, {}), ('ost', 48, 58, dict(pat=[0, 2, 1, 2, 3, 2, 1, 2, 3, 1])), ('pad', 48, 48, {}), ('bass', 43, 80, dict(pat='drive')), ('drums', 0, 78, dict(kit='five'))]),
                        ('A', [('mel', 40, 86, {}), ('mel', 68, 66, {}), ('counter', 42, 64, {}), ('ost', 48, 56, dict(pat=[0, 2, 1, 2, 3, 2, 1, 2, 3, 1])), ('bass', 43, 82, dict(pat='drive')), ('drums', 0, 82, dict(kit='five', full=True))]),
                        ('B', [('mel', 56, 86, {}), ('mel', 40, 76, {}), ('counter', 60, 68, {}), ('pad', 52, 54, {}), ('bass', 43, 86, dict(pat='drive')), ('drums', 0, 88, dict(kit='five', full=True))])]),
  'bright':   ('bright', [('A', [('mel', 56, 82, {}), ('strum', 25, 56, dict(hits=FOLK)), ('bass', 32, 76, dict(pat='two')), ('drums', 0, 70, dict(kit='march'))]),
                          ('B', [('mel', 40, 86, {}), ('ost', 48, 56, dict(pat=[0, 2, 1, 2, 3, 2, 1, 2])), ('bass', 43, 78, dict(pat='drive')), ('drums', 0, 74, dict(kit='march'))]),
                          ('A', [('mel', 73, 84, {}), ('mel', 60, 74, dict(oct=-1)), ('stab', 48, 58, dict(hits=OFF)), ('bass', 43, 80, dict(pat='drive')), ('drums', 0, 78, dict(kit='gallop'))]),
                          ('B', [('mel', 60, 86, {}), ('counter', 42, 64, {}), ('pad', 48, 54, {}), ('bass', 43, 76, dict(pat='two')), ('drums', 0, 66, dict(kit='frame'))]),
                          ('A', [('mel', 56, 86, {}), ('mel', 40, 80, {}), ('counter', 60, 66, {}), ('pad', 48, 54, {}), ('bass', 43, 86, dict(pat='drive')), ('drums', 0, 86, dict(kit='march', full=True))]),
                          ('B', [('mel', 73, 80, {}), ('mel', 40, 82, {}), ('counter', 60, 68, {}), ('pad', 48, 58, {}), ('bass', 43, 86, dict(pat='drive')), ('drums', 0, 88, dict(kit='gallop', full=True))])]),
  'elite':    ('elite', [('A', [('mel', 48, 90, dict(short=True)), ('ost', 47, 70, dict(pat=[0, 0, 2, 0], oct=-1)), ('bass', 43, 82, dict(pat='drive')), ('drums', 0, 82, dict(kit='tribal'))]),
                         ('B', [('mel', 52, 84, {}), ('stab', 57, 70, dict(hits=HIT)), ('bass', 43, 84, dict(pat='drive')), ('drums', 0, 86, dict(kit='tribal'))]),
                         ('A', [('mel', 57, 90, dict(oct=-1, short=True)), ('mel', 48, 74, dict(oct=1, short=True)), ('trem', 48, 52, {}), ('bass', 43, 86, dict(pat='drive')), ('drums', 0, 90, dict(kit='war'))]),
                         ('B', [('mel', 60, 90, {}), ('mel', 52, 72, {}), ('stab', 57, 70, dict(hits=HIT)), ('pad', 48, 56, {}), ('bass', 43, 90, dict(pat='drive')), ('drums', 0, 94, dict(kit='war', full=True))])]),
  'boss2':    ('boss2', [('A', [('mel', 61, 92, dict(oct=-1, short=True)), ('ost', 48, 66, dict(pat=[0, 0, 1, 0, 2, 0, 1, 0])), ('bass', 43, 90, dict(pat='drive')), ('drums', 0, 90, dict(kit='war'))]),
                         ('B', [('mel', 56, 90, {}), ('mel', 60, 74, dict(oct=-1)), ('trem', 48, 56, {}), ('bass', 43, 90, dict(pat='drive')), ('drums', 0, 92, dict(kit='war'))]),
                         ('C', [('mel', 52, 88, {}), ('knell', 14, 60, dict(first=True)), ('trem', 48, 48, {}), ('bass', 43, 78, dict(pat='long')), ('drums', 0, 84, dict(kit='half'))]),
                         ('A', [('mel', 61, 94, dict(oct=-1, short=True)), ('mel', 56, 80, dict(short=True)), ('ost', 48, 68, dict(pat=[0, 0, 1, 0, 2, 0, 1, 0])), ('bass', 43, 92, dict(pat='drive')), ('drums', 0, 96, dict(kit='war', full=True))]),
                         ('C', [('mel', 42, 84, dict(oct=-1)), ('mel', 52, 70, {}), ('ost', 45, 68, dict(pat=[0, 2, 1, 2, 3, 2, 1, 2])), ('bass', 43, 80, dict(pat='two')), ('drums', 0, 74, dict(kit='tribal'))]),
                         ('B', [('mel', 56, 92, {}), ('mel', 52, 80, {}), ('counter', 60, 72, {}), ('pad', 48, 60, {}), ('bass', 43, 94, dict(pat='drive')), ('drums', 0, 100, dict(kit='war', full=True))])]),
  'boss3':    ('boss3', [('A', [('mel', 48, 88, {}), ('ost', 45, 62, dict(pat=[0, 2, 3])), ('bass', 43, 86, dict(pat='two')), ('drums', 0, 78, dict(kit='waltz'))]),
                         ('B', [('mel', 60, 88, {}), ('trem', 48, 54, {}), ('bass', 43, 86, dict(pat='two')), ('drums', 0, 82, dict(kit='waltz'))]),
                         ('A', [('mel', 19, 74, {}), ('mel', 57, 78, dict(oct=-1)), ('pad', 52, 50, {}), ('bass', 43, 90, dict(pat='two')), ('drums', 0, 88, dict(kit='waltz', full=True))]),
                         ('B', [('mel', 52, 84, {}), ('arp', 46, 56, dict(pat=[0, 1, 2, 3, 2, 1])), ('pad', 19, 44, {}), ('bass', 43, 74, dict(pat='long'))]),
                         ('A', [('mel', 40, 88, {}), ('mel', 56, 78, {}), ('ost', 48, 60, dict(pat=[0, 2, 1, 2, 3, 1])), ('bass', 43, 92, dict(pat='drive')), ('drums', 0, 94, dict(kit='waltz', full=True))]),
                         ('B', [('mel', 60, 90, {}), ('mel', 40, 80, dict(oct=1)), ('pad', 52, 62, {}), ('stab', 57, 64, dict(hits=[(0, 1.1, 0.4), (2, 0.8, 0.3)])), ('bass', 43, 92, dict(pat='two')), ('drums', 0, 96, dict(kit='waltz', full=True))])]),
  'morning':  ('morning', [('A', [('mel', 21, 66, {}), ('strum', 25, 54, dict(hits=FOLK)), ('bass', 32, 60, dict(pat='two'))]),
                           ('B', [('mel', 71, 70, {}), ('strum', 25, 52, dict(hits=FOLK)), ('counter', 42, 48, {}), ('bass', 32, 62, dict(pat='two')), ('drums', 0, 40, dict(kit='wood'))]),
                           ('A', [('mel', 40, 72, {}), ('mel', 21, 50, {}), ('strum', 25, 52, dict(hits=FOLK)), ('bass', 32, 64, dict(pat='two')), ('drums', 0, 44, dict(kit='frame'))]),
                           ('B', [('mel', 21, 64, {}), ('mel', 12, 52, dict(oct=1)), ('ost', 45, 54, dict(pat=[0, 2, 1, 2, 3, 2, 1, 2])), ('pad', 49, 40, {}), ('bass', 32, 64, dict(pat='two')), ('drums', 0, 46, dict(kit='frame'))])]),
  'dusk':     ('dusk', [('A', [('mel', 10, 64, {}), ('arp', 46, 48, dict(pat=[0, 1, 2]))]),
                        ('B', [('mel', 42, 72, dict(oct=-1)), ('arp', 46, 50, dict(pat=[0, 1, 2, 3, 2, 1])), ('pad', 49, 38, {}), ('bass', 32, 48, dict(pat='long'))]),
                        ('A', [('mel', 68, 64, {}), ('mel', 10, 46, dict(oct=1)), ('arp', 24, 50, dict(pat=[0, 1, 2, 3, 2, 1])), ('pad', 49, 42, {}), ('bass', 32, 52, dict(pat='two'))]),
                        ('B', [('mel', 40, 66, {}), ('counter', 42, 56, {}), ('arp', 46, 48, dict(pat=[0, 1, 2, 3, 2, 1])), ('pad', 49, 46, {}), ('bass', 32, 54, dict(pat='two'))])]),
  'warmth':   ('warmth', [('A', [('mel', 24, 56, {}), ('pad', 49, 38, {}), ('bass', 42, 42, dict(pat='long'))]), ('B', [('mel', 71, 44, dict(oct=-1)), ('arp', 24, 40, dict(pat=[0, 1, 2, 3])), ('pad', 49, 38, {}), ('bass', 42, 42, dict(pat='long'))])]),
  'weight':   ('weight', [('A', [('mel', 42, 50, dict(oct=-1)), ('pad', 89, 40, {}), ('bass', 43, 44, dict(pat='long'))]), ('B', [('mel', 0, 48, {}), ('pad', 49, 36, {}), ('counter', 41, 40, {}), ('bass', 43, 44, dict(pat='long'))])]),
  'window':   ('window', [('A', [('mel', 0, 50, {}), ('arp', 46, 38, dict(pat=[0, 1, 2, 3])), ('pad', 49, 38, {})]), ('B', [('mel', 40, 44, {}), ('arp', 0, 34, dict(pat=[0, 2, 1, 3])), ('pad', 49, 40, {}), ('bass', 42, 40, dict(pat='long'))])]),
})
