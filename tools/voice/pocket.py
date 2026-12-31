"""Record Pocket roles locally. See README.md for model and preset versions."""
import copy
import json
from pathlib import Path
import sys

import numpy as np
from pocket_tts import TTSModel
from scipy.io.wavfile import write
import torch


def record(lines, presets, out):
    cast = json.loads(Path(__file__).with_name('cast.json').read_text(encoding='utf8'))
    roles = [line for line in lines if cast[line['who']].get('pocket')]
    out.mkdir(parents=True, exist_ok=True)
    torch.set_num_threads(1)
    model = TTSModel.load_model()
    states = {}
    for i, line in enumerate(roles):
        dest = out / (line['id'] + '.wav')
        if dest.exists():
            continue
        name = cast[line['who']]['pocket']
        if name not in states:
            state = model.get_state_for_audio_prompt(str(presets / (name + '.safetensors')))
            # Translate the v3 preset's cache offset to the 1.1.1 state format.
            for layer in state.values():
                if 'offset' in layer:
                    layer['current_end'] = torch.zeros(int(layer.pop('offset').item()))
            states[name] = state
        torch.manual_seed(322 + i)
        audio = model.generate_audio(copy.deepcopy(states[name]), line['text'].replace('’', "'")).numpy()
        peak = np.max(np.abs(audio))
        if not np.isfinite(peak) or peak == 0:
            raise ValueError(f'Invalid take for {dest}')
        write(dest, 24000, (audio * 27000 / peak).astype('int16'))


if __name__ == '__main__':
    source, presets, out = map(Path, sys.argv[1:])
    record(json.loads(source.read_text(encoding='utf8')), presets, out)
