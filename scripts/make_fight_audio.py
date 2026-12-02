#!/usr/bin/env python3
"""Build out/fight_mix.wav: CC0 music bed + CC0 hit SFX + synthesized whooshes/boom.
SFX: '37 Hits/Punches' (CC0, opengameart.org/content/37-hitspunches)
Music: 'Fast Fight Battle Music Looped' (CC0, opengameart.org/content/fast-fight-battle-music-looped)
Whooshes/boom: synthesized locally (public domain by construction)."""
import json, math, struct, subprocess, wave, os

SR = 44100
os.makedirs('/tmp/sfx', exist_ok=True)

def write_wav(path, samples):
    w = wave.open(path, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(struct.pack('<%dh' % len(samples), *[int(max(-1, min(1, s)) * 32767) for s in samples]))
    w.close()

def whoosh(path, dur, f0, f1, gain=0.7):
    """bandpass-swept noise"""
    import random
    random.seed(7)
    n = int(dur * SR); out = []
    # simple 2-pole resonant filter, swept
    y1 = y2 = 0.0
    for i in range(n):
        t = i / n
        fc = f0 + (f1 - f0) * t
        f = 2 * math.sin(math.pi * fc / SR)
        x = random.uniform(-1, 1)
        y = f * (y1 + x * 0.3) + y2 * 0.0
        # one-pole lowpass cascade approximation
        y1 = y1 + f * (x - y1)
        y2 = y2 + f * (y1 - y2)
        env = math.sin(math.pi * t) ** 1.5
        out.append(y2 * env * gain)
    write_wav(path, out)

def boom(path, dur=0.8, f0=58, gain=0.9):
    n = int(dur * SR); out = []
    for i in range(n):
        t = i / SR
        f = f0 * (1 - 0.35 * t / dur)
        s = math.sin(2 * math.pi * f * t) * math.exp(-5.5 * t)
        click = math.exp(-300 * t) * 0.5
        out.append((s + click) * gain)
    write_wav(path, out)

whoosh('/tmp/sfx/whoosh.wav', 0.32, 2600, 500)
whoosh('/tmp/sfx/whoosh_long.wav', 0.6, 2200, 300)
boom('/tmp/sfx/boom.wav')

cues = json.load(open('/tmp/fight_audio_cues.json'))
dur = cues['dur']
impacts = [(c['t'], c['big']) for c in cues['audioCues']]
# the 3rd impact (wall ~7.67) is the sword whiff: whoosh only
WHIFF_IDX = 2

H = '/tmp/hits/hits/%s'
small = [H % 'hit25.mp3.flac', H % 'hit23.mp3.flac', H % 'hit32.mp3.flac', H % 'hit31.mp3.flac']
big = [H % 'hit19.mp3.flac', H % 'hit36.mp3.flac', H % 'hit21.mp3.flac']

inputs = ['/tmp/fight_looped.wav']  # 0: music
filters = ['[0:a]atrim=0:%.2f,volume=0.42,afade=t=in:st=0:d=0.4,afade=t=out:st=%.2f:d=1.3[mus]' % (dur, dur - 1.3)]
mix = ['[mus]']
si = 0
for i, (t, isbig) in enumerate(impacts):
    ms = int(t * 1000)
    if i == WHIFF_IDX:
        inputs.append('/tmp/sfx/whoosh_long.wav'); si += 1
        filters.append(f'[{si}:a]volume=0.8,adelay={max(0,ms-420)}|{max(0,ms-420)}[w{i}]'); mix.append(f'[w{i}]')
        continue
    # whoosh just before contact
    inputs.append('/tmp/sfx/whoosh.wav'); si += 1
    lead = 300 if isbig else 260
    filters.append(f'[{si}:a]volume=0.55,adelay={max(0,ms-lead)}|{max(0,ms-lead)}[w{i}]'); mix.append(f'[w{i}]')
    # hit
    src = big[i % len(big)] if isbig else small[i % len(small)]
    inputs.append(src); si += 1
    vol = 1.0 if isbig else 0.85
    filters.append(f'[{si}:a]volume={vol},adelay={ms}|{ms}[h{i}]'); mix.append(f'[h{i}]')
    if i == len(impacts) - 1:  # finisher sub-boom
        inputs.append('/tmp/sfx/boom.wav'); si += 1
        filters.append(f'[{si}:a]adelay={ms}|{ms}[b{i}]'); mix.append(f'[b{i}]')

filters.append(''.join(mix) + f'amix=inputs={len(mix)}:normalize=0,alimiter=limit=0.95[out]')
cmd = ['ffmpeg', '-y', '-loglevel', 'error']
for inp in inputs: cmd += ['-i', inp]
cmd += ['-filter_complex', ';'.join(filters), '-map', '[out]', '-t', '%.2f' % dur, '/tmp/studio-new/out/fight_mix.wav']
subprocess.run(cmd, check=True)
print('wrote out/fight_mix.wav')
