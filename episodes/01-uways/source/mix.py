"""Sound for حكايات هدهود · أويس القرني: no music (the brief), voice + ambience + foley, all synthesised.
Reads events.json (exported from the page) and voice/*.wav, writes out/mix.wav (48 kHz stereo)."""
import os, sys, json
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import SR, bp, lp, hp, noise, brown, norm, add, compress, limit, t_, env_exp
rng = np.random.default_rng(11)
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']; EV = E['ev']
N = int(DUR * SR) + SR; mixbuf = np.zeros((N, 2)); amb = np.zeros((N, 2)); vox = np.zeros((N, 2))
db = lambda d: 10 ** (d / 20)

def fade(x, a=.004, b=.02):
    n, m = int(a * SR), int(b * SR); x = x.copy()
    if n: x[:n] *= np.linspace(0, 1, n)
    if m: x[-m:] *= np.linspace(1, 0, m)
    return x
def sine(f, d, ph=0): return np.sin(2 * np.pi * f * t_(d) + ph)
# ── foley ──
def flap(v=1):
    d = .14; e = np.exp(-t_(d) / .03) * (1 - np.exp(-t_(d) / .004))
    return fade(norm(bp(noise(d), 250, 1600) * e) * .8 + lp(noise(d), 180) * e * 2.0) * v
def snap(): d = .03; return fade(norm(hp(noise(d), 2500) * np.exp(-t_(d) / .004)))
def tick(f=2400, d=.25): return fade((sine(f, d) + .5 * sine(f * 1.5, d) + .25 * sine(f * 2.76, d)) * np.exp(-t_(d) / .05) * .5)
def crest(v=1): x = np.zeros(int(.3 * SR)); x[:len(snap())] += snap() * .9; tk = tick(2600); x[int(.01 * SR):int(.01 * SR) + len(tk)] += tk; return x * v
def shimmer(d=.8, f0=900, f1=2400, v=1, dens=10):
    x = np.zeros(len(t_(d)))
    for i in range(dens):
        f = f0 * (f1 / f0) ** (i / max(1, dens - 1)); st = int(i / dens * d * .7 * SR); dd = d - st / SR
        x[st:] += sine(f * (1 + .003 * rng.standard_normal()), dd)[:len(x) - st] * np.exp(-t_(dd)[:len(x) - st] / .35) * .3
    return fade(x) * v
def click(): d = .02; return fade(bp(noise(d), 1500, 6000) * np.exp(-t_(d) / .003))
def lighton(v=.5): x = np.zeros(int(.7 * SR)); c = click(); x[:len(c)] += c * .6; s = shimmer(.6, 1200, 2600, 1, 5); x[int(.02 * SR):int(.02 * SR) + len(s)] += s * .5; return x * v
def slide(d=.45, v=1):
    e = np.sin(np.pi * np.linspace(0, 1, len(t_(d)))) ** .7 * (.6 + .4 * np.abs(lp(noise(d), 30)) * 8).clip(0, 1.5)
    return fade(norm(bp(noise(d), 1400, 6500) * e) * v)
def whoosh(d=.6, v=1):
    x = noise(d); n = len(x); out = np.zeros(n); seg = 512
    for i in range(0, n, seg):
        u = i / n; fc = 300 + 2200 * np.sin(np.pi * u) ** 2; out[i:i + seg] = bp(x[max(0, i - 2048):i + seg], fc * .6, fc * 1.6)[-len(out[i:i + seg]):]
    return fade(norm(out * np.sin(np.pi * np.linspace(0, 1, n)) ** 1.5) * v)
def land(v=.6): d = .25; return fade(norm(bp(noise(d), 600, 3000) * np.exp(-t_(d) / .05)) * .5 + lp(noise(d), 200) * np.exp(-t_(d) / .03) * 1.5) * v
def pour(d=1.6):
    x = bp(noise(d), 500, 3000) * .25
    for k in range(int(d * 28)):
        st = rng.uniform(0, d - .05); f = rng.uniform(500, 1400); dd = .04
        b = np.sin(2 * np.pi * (f + 3000 * t_(dd)) * t_(dd)) * np.exp(-t_(dd) / .012) * .5; i = int(st * SR); x[i:i + len(b)] += b
    return fade(x * np.sin(np.pi * np.linspace(0, 1, len(x))) ** .4, .05, .2)
def tap(): return tick(1800, .3) * 1.2
def pin(v=.8): d = .3; f = 900 * np.exp(-t_(d) / .08) + 420; return fade(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t_(d) / .07) * .7 + snap()[:int(d * SR)].sum() * 0) * v
def scratch(d):
    e = (np.abs(lp(noise(d), 18)) * 12).clip(0, 1) * .8 + .2
    return fade(norm(bp(noise(d), 2200, 7000) * e) * .7, .02, .1)
def thump(v=1, f=60, d=.5): return fade(np.sin(2 * np.pi * f * t_(d) * (1 - .3 * t_(d))) * np.exp(-t_(d) / .12)) * v
def burst():
    d = 3.2; x = np.zeros(len(t_(d)))
    for f, a in [(523.3, .5), (784, .45), (1046.5, .4), (1568, .3), (2093, .22), (2637, .16), (3136, .1)]:
        x += sine(f, d, rng.uniform(0, 6)) * a * np.exp(-t_(d) / (1.6 - f / 4000))
    air = bp(noise(d), 3000, 9000) * np.exp(-t_(d) / .7) * .25
    s = shimmer(2.0, 1500, 4200, .8, 14); x[:len(s)] += s
    return fade(x + air, .002, .4) * .7
def cloth(): d = .5; return fade(norm(lp(bp(noise(d), 300, 3500), 2500) * np.sin(np.pi * np.linspace(0, 1, len(t_(d)))))) * .5
def camel(v=.5):
    d = .22; x = lp(noise(d), 260) * np.exp(-t_(d) / .05) * 2.5 + bp(noise(d), 2000, 6000) * np.exp(-t_(d) / .03) * .25
    return fade(x) * v
def bell(f): d = 1.0; return fade((sine(f, d) + .6 * sine(f * 2.4, d) + .3 * sine(f * 3.9, d)) * np.exp(-t_(d) / .35)) * .25
def step(v=.6): d = .18; return fade(lp(noise(d), 500) * np.exp(-t_(d) / .03) * 2 + bp(noise(d), 1500, 5000) * np.exp(-t_(d) / .02) * .4) * v
# ── ambience beds ──
def bedfade(x, a=.7, b=.7):
    n, m = int(a * SR), int(b * SR); x = x.copy(); x[:n] *= np.linspace(0, 1, n) ** 2; x[-m:] *= np.linspace(1, 0, m) ** 2; return x
def lfo(d, f, depth, ph=0): return 1 - depth + depth * (.5 + .5 * np.sin(2 * np.pi * f * t_(d) + ph))
def bed(kind, d):
    if kind == 'wind': x = lp(brown(d), 500) * lfo(d, .13, .6) + bp(noise(d), 600, 1400) * lfo(d, .09, .8, 2) * .05; return norm(x) * db(-30)
    if kind == 'desert': x = lp(brown(d), 700) * lfo(d, .17, .5) + bp(noise(d), 2500, 8000) * lfo(d, .23, .7) * .08; return norm(x) * db(-27)
    if kind == 'night': return norm(lp(brown(d), 300)) * db(-38)
    if kind == 'paper': return norm(bp(noise(d), 1500, 5000) * (np.abs(lp(noise(d), 4)) * 20).clip(0, 1)) * db(-40)
    if kind == 'palms': return norm(bp(noise(d), 900, 4500) * lfo(d, .21, .8) * lfo(d, .07, .5, 1)) * db(-36)
    if kind == 'murmur':
        x = np.zeros(len(t_(d)))
        for k in range(6):
            syl = (np.abs(lp(noise(d), 5 + k)) * 30).clip(0, 1); f0 = 220 + 70 * k
            x += bp(noise(d), f0, f0 * 2.8) * syl * lfo(d, .1 + .03 * k, .6, k)
        return norm(lp(x, 1600)) * db(-36)
    if kind == 'crickets':
        x = np.zeros(len(t_(d))); t = 0.0
        while t < d - .2:
            f = rng.uniform(4200, 5200); a = rng.uniform(.3, 1)
            for j in range(3):
                dd = .018; c = sine(f, dd) * np.sin(np.pi * np.linspace(0, 1, len(t_(dd)))); i = int((t + j * .035) * SR); x[i:i + len(c)] += c * a
            t += rng.uniform(.18, .5)
        return x / max(1e-9, np.abs(x).max()) * db(-34)
    return np.zeros(int(d * SR))

SND = {'flap': lambda e: flap(e.get('v', .8)), 'crest': lambda e: crest(e.get('v', 1)), 'lampon': lambda e: lighton(.6), 'lighton': lambda e: lighton(.32),
       'slide': lambda e: slide(.6, e.get('v', .8)), 'strip': lambda e: slide(.5, e.get('v', .8)), 'dive': lambda e: whoosh(.8, .9), 'wipe': lambda e: whoosh(.9, 1.0),
       'whoosh': lambda e: whoosh(.6, e.get('v', .7)), 'takeoff': lambda e: whoosh(.4, .5), 'land': lambda e: land(.6), 'pour': lambda e: pour(e.get('d', 1.6)), 'tap': lambda e: tap(),
       'pin': lambda e: pin(), 'route': lambda e: scratch(e.get('d', 2)), 'lampoff': lambda e: thump(.5, 55) + np.pad(shimmer(.6, 2000, 700, .4, 6), (0, int(.5 * SR) - int(.6 * SR)))[:int(.5 * SR)] if False else thump(.5, 55),
       'burst': lambda e: burst(), 'cloth': lambda e: cloth(), 'thread': lambda e: shimmer(e.get('d', 1.7), 700, 3000, .7, 16), 'camel': lambda e: camel(.45), 'step': lambda e: step(e.get('v', .6))}
GAIN = {'flap': db(-14), 'crest': db(-10), 'lampon': db(-16), 'lighton': db(-20), 'slide': db(-18), 'strip': db(-16), 'dive': db(-14), 'wipe': db(-13), 'whoosh': db(-16), 'takeoff': db(-18),
        'land': db(-18), 'pour': db(-15), 'tap': db(-20), 'pin': db(-15), 'route': db(-22), 'lampoff': db(-14), 'burst': db(-9), 'cloth': db(-22), 'thread': db(-14), 'camel': db(-16), 'step': db(-20)}
pan = lambda: float(rng.uniform(-.35, .35))
nbell = 0
for e in EV:
    k = e['type']
    if k == 'bed':
        d = e['t1'] - e['t']; x = bedfade(bed(e['bed'], d)); add(amb, x, e['t'], 1.0, 0)
        if e['bed'] in ('crickets', 'murmur', 'palms'): add(amb, bedfade(bed(e['bed'], d)) * .7, e['t'] + .013, 1.0, .6)
    elif k == 'voice':
        y, sr = sf.read(os.path.join(HERE, 'voice', e['id'] + '.wav'), dtype='float32')
        if sr != SR: y = soxr.resample(y, sr, SR)
        add(vox, y, e['t'], 1.0, 0)
    elif k in SND:
        add(mixbuf, SND[k](e), e['t'], GAIN[k], pan() if k in ('flap', 'camel', 'step', 'lighton') else 0)
        if k == 'camel':
            nbell += 1
            if nbell % 3 == 0: add(mixbuf, bell(float(rng.choice([1180, 1320, 1480, 1760]))), e['t'] + .03, db(-24), pan())

# voice: compress, then sit it about 10 dB above everything else
v = vox.mean(axis=1); v = compress(v / max(1e-9, np.abs(v).max()) * .9, thr=.18, ratio=3.0)
rms = lambda x: np.sqrt(np.mean(x[np.abs(x) > 1e-4] ** 2)) if np.any(np.abs(x) > 1e-4) else 1
v = v * (db(-18) / rms(v)); V = np.stack([v, v], 1)
# duck ambience and foley a little under speech
envv = np.abs(v); from scipy.ndimage import uniform_filter1d; envv = uniform_filter1d(envv, int(.25 * SR)); duck = 1 - .45 * (envv / max(1e-9, envv.max())).clip(0, 1) ** .5
out = V + (amb + mixbuf) * duck[:, None]
for ch in range(2): out[:, ch] = limit(out[:, ch], .95)
out = out[:int(DUR * SR)]
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), out.astype(np.float32), SR, subtype='PCM_24')
print('mix.wav', round(len(out) / SR, 2), 's, peak', round(float(np.abs(out).max()), 3))
