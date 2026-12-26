"""Cuts the speech model in three, so that a director can come in between.
   python3 tools/voice/split.py model.onnx outdir      (needs the `onnx` package)
   time.onnx   text, style                -> how long every sound lasts
   tune.onnx   text, style, those lengths -> the melody (Hz) and the loudness, 80 times a second
   voice.onnx  sounds, melody, loudness, style -> what you hear"""
import sys, onnx
from onnx import helper, TensorProto as T
src, out = sys.argv[1:3]
m = onnx.load(src); g = m.graph
made = {o: n for n in g.node for o in n.output}; store = {i.name: i for i in g.initializer}; order = {id(n): k for k, n in enumerate(g.node)}
LEN, F0, POWER, SOUND = '/encoder/Cast_output_0', '/encoder/Reshape_output_0', '/encoder/Reshape_1_output_0', '/encoder/MatMul_1_output_0'
RAW = '/encoder/predictor/ReduceSum_output_0'
KIND = {'input_ids': (T.INT64, [1, None]), 'style': (T.FLOAT, [1, 256]), LEN: (T.INT64, None), F0: (T.FLOAT, None), POWER: (T.FLOAT, None), SOUND: (T.FLOAT, None), RAW: (T.FLOAT, None), 'waveform': (T.FLOAT, None), 'speed': (T.FLOAT, [1])}
def part(name, ins, outs):
    todo, nodes, used = list(outs), {}, set()
    while todo:
        x = todo.pop()
        if x in ins or not x: continue
        if x in store: used.add(x); continue
        n = made.get(x)
        if n is None: raise SystemExit(f'{name}: {x} comes from nowhere')
        if id(n) in nodes: continue
        nodes[id(n)] = n; todo += list(n.input)
    info = lambda x: helper.make_tensor_value_info(x, *KIND[x])
    p = helper.make_graph([n for _, n in sorted(nodes.items(), key=lambda t: order[t[0]])], name, [info(x) for x in ins], [info(x) for x in outs], [store[x] for x in sorted(used)])
    q = helper.make_model(p, opset_imports=m.opset_import); q.ir_version = m.ir_version; onnx.save(q, f'{out}/{name}.onnx'); print(name, len(nodes), 'steps')
part('time', ['input_ids', 'style'], [RAW])
part('tune', ['input_ids', 'style', LEN], [F0, POWER, SOUND])
part('voice', [SOUND, F0, POWER, 'style'], ['waveform'])
