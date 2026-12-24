"""Lay the voice lines on a new timeline and write voice/timing.json:
starts (new seconds), dur, and warp anchors [new_t, design_t] that map the new timeline onto the one the shots were designed on."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__)); V = os.path.join(HERE, 'voice')
d1 = json.load(open(os.path.join(V, 'dur_v1.json'))); dn = json.load(open(os.path.join(V, 'dur.json')))
OLD = {'h1': .6, 'h2': 5.7, 'y1': 9.9, 'y2': 14.3, 'y3': 16.9, 'y4': 20.9, 'm1': 25.2, 'm2': 30.4, 'm3': 32.7, 'd1': 38.0, 'd2': 42.6, 'd3': 46.4, 'f1': 50.1, 'f2': 54.0, 'e1': 59.4, 'e2': 65.3}
OLD_END = 74.0
d1['o1'] = 1.4; OLD['o1'] = 70.4          # the goodbye line sits over the title, after its strips have grown
ids = list(OLD); starts = {}; warp = [[0.0, 0.0]]; t = OLD['h1']
for i, k in enumerate(ids):
    if i:
        p = ids[i - 1]; gap = max(.3, OLD[k] - (OLD[p] + d1[p])); t = starts[p] + dn[p] + gap
    starts[k] = round(t, 3)
    warp.append([round(t, 3), OLD[k]]); warp.append([round(t + dn[k], 3), round(OLD[k] + d1[k], 3)])
last = ids[-1]; tail = OLD_END - (OLD[last] + d1[last]); dur = round(starts[last] + dn[last] + tail, 2)
warp.append([dur, OLD_END])
json.dump({'starts': starts, 'dur': dur, 'warp': warp}, open(os.path.join(V, 'timing.json'), 'w'), indent=1)
print('dur', dur); print(starts)
