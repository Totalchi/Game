"""What has to be spoken, by whom and in what mood:  python3 jobs.py lines.json jobs.json [--todo public/voice]
lines.json comes from print.ts, the notes of the director from direct.json. A line without a note gets the mood of its speaker."""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); rd = lambda f: json.load(open(f, encoding='utf8'))
KEY = dict(p='plain', w='warm', t='tender', s='sad', b='broken', d='tired', g='grave', h='whisper', o='wonder', y='wry', z='tease', j='joy', x='thrill', r='proud', n='stern', a='angry', u='hurry', f='afraid', q='ask', e='teach', v='story')
cast, notes, lines = rd(f'{HERE}/cast.json'), rd(f'{HERE}/direct.json'), rd(sys.argv[1]); usual = {'teller': 'v', 'wren': 'w'}
todo = sys.argv[4] if len(sys.argv) > 4 and sys.argv[3] == '--todo' else None
def spell(t):
    t = re.sub(r"\b[A-Z][A-Z’]+\b", lambda m: m[0].lower() if m[0] != 'I' and len(m[0]) > 3 and t.isupper() else m[0], t)
    for a, b in (('Ilse', 'Ilsa'), ('—', ', ')): t = t.replace(a, b)
    return re.sub(r'^…+\s*', '', t)
# Words that are said in time with the music: the story song goes at 66 beats a minute.
PULSE = {'0hdlxnblj': [['one', 'two', 'three'], 60 / 66]}
out = []
for l in lines:
    if todo and os.path.exists(f"{todo}/{l['id']}.mp3"): continue
    code, _, hit = notes.get(l['id'], usual.get(l['who'], 'p')).partition(':'); text = spell(l['text'])
    # A line that opens with a silence has lost it above, so the mood of the silence goes too.
    out.append({'id': l['id'], 'who': l['who'], 'text': text, 'voice': cast[l['who']], 'mood': '+'.join(KEY[c] for c in code), 'hit': [h for h in hit.split(',') if h], **({'pulse': PULSE[l['id']]} if l['id'] in PULSE else {})})
json.dump(out, open(sys.argv[2], 'w', encoding='utf8'), ensure_ascii=False); print(len(out), 'lines')
