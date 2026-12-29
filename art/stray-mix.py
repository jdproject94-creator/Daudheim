"""Render the dog SFX. Run python art/stray-mix.py <dry-takes-directory>.
Expects the four 48 kHz stereo WAVs growl, bite, breath, hurt plus the
shipped contact strip. Requires NumPy and SciPy. Offsets are in seconds.
"""
from pathlib import Path
import sys
import numpy as np
from scipy import signal
from scipy.io import wavfile

src = Path(sys.argv[1])
dist = Path(__file__).resolve().parents[1] / 'dist'
sr = 24000

def samples(seconds):
    return int(round(seconds * sr))

def read(name):
    rate, x = wavfile.read(name)
    assert x.dtype == np.int16
    x = x.astype(float) / 32768
    if x.ndim > 1:
        x = x.mean(axis=1)
    if rate != sr:
        x = signal.resample_poly(x, sr, rate)
    return signal.sosfilt(signal.butter(2, 56, 'highpass', fs=sr, output='sos'), x)

def fade(x, attack, decay):
    a, b = samples(attack), samples(decay)
    x[:a] *= np.sin(np.linspace(0, np.pi/2, a))**2
    x[-b:] *= np.cos(np.linspace(0, np.pi/2, b))**2
    return x

def cut(wave, start, end, speed=1, band=(70, 9900), attack=.004, decay=.028):
    x = wave[samples(start):samples(end)]
    x = signal.resample_poly(x, 100, round(100*speed))
    x = signal.sosfilt(signal.butter(2, band, 'bandpass', fs=sr, output='sos'), x)
    return fade(x, attack, decay) / max(abs(x))

def mix(name, duration, level, *layers):
    x = np.zeros(samples(duration))
    for time, volume, layer in layers:
        i = samples(time)
        n = min(len(layer), len(x)-i)
        x[i:i+n] += volume * layer[:n]
    x = fade(x, .003, .019)
    # Match the loudest 50 ms instead of boosting the quiet end of a breath.
    window = samples(.05)
    def rms(x):
        c = np.cumsum(np.r_[0., x*x])
        return np.sqrt(max(c[window:]-c[:-window])/window)
    x *= level/rms(x)
    x = np.tanh(x/.88)*.88
    x *= min(.89/max(abs(x)), level/rms(x))
    index.setdefault(name, []).append([sum(len(s) for s in strip)/sr, duration])
    strip.extend((x, np.zeros(samples(.012))))

G, B, H, P = (read(src/(stem+'.wav')) for stem in ('growl','bite','hurt','breath'))
F = read(dist/'field'/'steps.wav')
strip, index = [], {}
mix('growl', 1.33, .15, (0, 1, cut(G, 1.19, 2.39, .91)))
mix('growl', 1.35, .15, (0, 1, cut(G, 4.665, 6, 1, decay=.086)))
mix('bark', .43, .22, (0, 1, cut(G, 2.798, 3.136, .87)))
mix('bark', .39, .22, (0, 1, cut(B, 4.534, 4.87, .9)))
# A short inhaled rasp, then the rising guttural end of each warning.
mix('windup', .326, .145,
    (0, .23, cut(P, 4.306, 4.534, .93, attack=.018)),
    (.007, 1, cut(G, 2.027, 2.353, 1.02, attack=.067, decay=.026)))
mix('windup', .326, .145,
    (0, .22, cut(P, 5.289, 5.585, .91, attack=.014)),
    (0, 1, cut(G, 5.701, 6.002, .92, attack=.07, decay=.046)))
# The wet, very short mouth clicks land 43 ms after the start of each cue.
# Keep the bark below the teeth so there is a clear point of contact.
mix('snap', .384, .22,
    (0, .52, cut(B, .713, .936, .82, (110, 4550))),
    (.001, .31, cut(G, 1.255, 1.57, .87, attack=.011, decay=.132)),
    (.015, 1, cut(P, 3.481, 3.613, .93, (525, 10800))),
    (.024, .56, cut(P, 1.156, 1.318, .81, (148, 7000))))
mix('snap', .397, .22,
    (0, .59, cut(B, 6.15, 6.408, .79, (112, 4280))),
    (.007, .34, cut(G, 4.715, 5.04, .92, attack=.012, decay=.11)),
    (.011, .88, cut(P, .51, .677, .86, (417, 10800))),
    (.024, .63, cut(P, 1.24, 1.354, .94, (135, 6350))))
# Lightweight, staggered forepaw contacts. Keep the upper tread noise out.
for i in (0, 1):
    dirt, grass = 12 + i*1.2, 15+i*1.2
    mix('land', .316, .12,
        (0, .93, cut(F, dirt, dirt+.289, 1.13, (65, 1800))),
        (.051+i*.012, .7, cut(F, dirt+.6, dirt+.865, 1.23, (80, 1450))),
        (.006, .35, cut(F, grass, grass+.283, 1.19, (186, 6300))))
mix('hurt', .291, .18, (0, 1, cut(H, 1.278, 1.504, .91)))
mix('hurt', .288, .18, (0, 1, cut(H, 3.801, 4.01, .86)))
# A falling yelp gives way to a single fading exhalation.
for i, (start, end, breath) in enumerate(((3.052, 3.312, 6.37), (6.176, 6.442, 7.444))):
    y = cut(H, start, end, .86, (110, 5100))
    t = np.arange(samples(.49))/sr
    falling = np.interp(sr*(t-.435*t*t), np.arange(len(y)), y, right=0)
    mix('death', .839, .18,
        (0, 1, falling*np.exp(-2.8*t)),
        (.112, .135, cut(G, 1.358, 1.888, .81, (72, 1120), attack=.091, decay=.495)),
        (.117, .136, cut(P, breath, breath+.328, .51, (65, 2580), attack=.047, decay=.299)))
mix('pant', 1.024, .065, (0, 1, cut(P, 4.747, 5.652, .92, attack=.027, decay=.06)))
mix('pant', 1.077, .065, (0, 1, cut(P, 6.858, 7.914, .97, attack=.033, decay=.09)))


# Toe and pad transients from field recordings. Trim the human heel
# and long scuff, with a short claw tick on solid surfaces.
for name, groups in [('paw', (4,5)), ('claw', (1,3)), ('squelch', (6,8))]:
    for i in range(4):
        def contact(group, variant, speed, band):
            a=3*group+.6*variant
            wave=F[samples(a):samples(a+.5)]
            onset=np.flatnonzero(abs(wave)>.10*max(abs(wave)))[0]
            start=a+max(0,onset/sr-.006)
            return cut(F,start,start+.23,speed,band,attack=.002,decay=.041)
        base=contact(4,i,1.15+.042*i,(62,1050))
        grit=contact(groups[0],i,1.32+.05*i,(140,3700))
        tip=contact(groups[1],(i+2)%5,1.63-.042*i,(850,7900))
        mix(name,.174,.146,(0,.87,base),(.008,.55,grit),
            (.017+.003*i,.21 if name=='paw' else .38,tip))

output = np.concatenate(strip)
wavfile.write(dist/'stray.wav', sr, np.rint(output*32767).astype(np.int16))
with (dist/'stray-takes.js').open('w') as f:
    f.write('// Generated by art/stray-mix.py. Start and length in seconds.\nexport const takes={\n')
    for name, takes in index.items():
        f.write(' '+name+':['+','.join(f'[{s:.3f},{d:.3f}]' for s,d in takes)+'],\n')
    f.write('}\n')
