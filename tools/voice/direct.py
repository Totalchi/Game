"""Turns the director's notes into tools/voice/direct.json:  python3 direct.py lines.json notes...
A note is `<number> <moods>[:word,word]`: one letter for every sentence, and the words that carry the weight."""
import json, re, sys
KEY = dict(p='plain', w='warm', t='tender', s='sad', b='broken', d='tired', g='grave', h='whisper', o='wonder', y='wry', z='tease', j='joy', x='thrill', r='proud', n='stern', a='angry', u='hurry', f='afraid', q='ask', e='teach', v='story')
L = json.load(open(sys.argv[1])); out = {}; bad = []
for f in sys.argv[2:]:
    for row in open(f, encoding='utf8'):
        if not row.strip(): continue
        n, note = row.split(maxsplit=1); l = L[int(n)]; code, _, hits = note.strip().partition(':')
        hits = [h for h in hits.split(',') if h]; low = l['text'].lower()
        if any(c not in KEY for c in code): bad.append(('letter', row.strip()))
        for h in hits:
            if h.lower() not in re.findall(r"[a-z’'-]+", low): bad.append(('word', row.strip(), l['text'][:70]))
        out[l['id']] = code + (':' + ','.join(hits) if hits else '')
json.dump(out, open('tools/voice/direct.json', 'w', encoding='utf8'), ensure_ascii=False, indent=0, separators=(',', ':'))
print(len(out), 'of', len(L), 'lines directed'); print(*bad, sep='\n'); print('left:', [i for i, l in enumerate(L) if l['id'] not in out][:20])
