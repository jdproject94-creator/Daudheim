"""Bake the KBP-9 bank from the original Sound effects (shot, tail, reload,
glove, usp, action). Run python art/kbp-mix.py <directory> with NumPy and SciPy.
All times in ms. Emit the playback offsets for dist/kbp-audio.js.
"""
import json
import sys
from pathlib import Path

import numpy as np
from scipy import signal
from scipy.io import wavfile

rate = 48000
rng = np.random.default_rng(718)
bank, offsets = [], {}
# Accept the original file names as well as the short stem names.
stems = {
    'shot': 'music-6.4s-a69a1a662ed8.wav',
    'tail': 'music-4.9s-858b3848b2d1.wav',
    'reload': 'music-5.8s-9a83fd42cc1e.wav',
    'glove': 'music-3.9s-bf55f82b4d88.wav',
    'usp': 'music-8.2s-dad0e0fa39c8.wav',
    'action': 'music-7.3s-16838b3fe3a5.wav',
}


def read(name):
    folder = Path(sys.argv[1])
    path = folder / (name + '.wav')
    sr, samples = wavfile.read(path if path.exists() else folder / stems[name])
    assert sr == rate and samples.dtype == np.int16
    return samples.mean(1) / 32768


def band(x, low, high):
    return signal.sosfilt(signal.butter(2, [low, high], 'bandpass', fs=rate, output='sos'), x)


def peak(x):
    return x / np.max(np.abs(x))


def trim(x, start, end, speed=1, low=95, high=14500, fade=9):
    y = signal.resample_poly(x[48*start:48*end], 100, round(100*speed))
    y = band(y, low, high)
    y[:20] *= np.linspace(0, 1, 20)
    y[-48*fade:] *= np.linspace(1, 0, 48*fade)**2
    return peak(y)


def stack(ms, *layers):
    y = np.zeros(48*ms)
    for at, level, sound in layers:
        dst = y[48*at:48*at+len(sound)]
        dst += level*sound[:len(dst)]
    return y


def add(name, y, drive=1.12):
    # Keep the first 75 ms of each discharge in a consistent loudness range.
    # Set drive before the peak limit so the tails decay without pumping.
    y = peak(y)
    if name in ('shot', 'quiet'):
        target = .286 if name == 'shot' else .246
        low, high = 1., 4.25
        for _ in range(12):
            drive = (low+high)*.5
            head = np.tanh(drive*y[:48*75]) / np.tanh(drive)
            if np.mean(head*head) < target**2:
                low = drive
            else:
                high = drive
    y = .89*peak(np.tanh(drive*y))
    y[:12] *= np.linspace(0, 1, 12)
    y[-48*13:] *= np.linspace(1, 0, 48*13)
    offsets.setdefault(name, []).append([sum(map(len, bank))//48, len(y)//48])
    bank.extend([y, np.zeros(48*4)])


def reflections(y, start, decay, low, high):
    # Scattering from the ground and forest edge. Playback remains mono
    # so the game can spatialize the full report at the shooter’s position.
    dt = np.arange(len(y))/48 - start
    ir = rng.normal(size=len(y)) * np.exp(-np.maximum(dt, 0)/decay)
    ir[dt < 0] = 0
    ir = band(ir, low, high)
    return signal.fftconvolve(y, ir/np.linalg.norm(ir))[:len(y)]


shot, tail, mag, glove, usp, action = map(read, ('shot', 'tail', 'reload', 'glove', 'usp', 'action'))

# Direct pressure, sharp muzzle transient, and a short steel slide. Keep the
# two mechanical contacts near the slide animation extremes at 21 and 65 ms.
for i, onset in enumerate((204, 1770, 3388, 4982)):
    variation = (1.02, .99, .965, 1.04)[i]
    start = (295, 4272)[i % 2]
    field = trim(usp, start, start+624, variation, 125, 17300, 85)
    # Soften the paired hard echoes in the isolated take while leaving the
    # slower, filtered outdoor tail intact.
    field *= np.interp(np.arange(len(field))/48, [0, 42, 86, 197, 295], [1, 1, .47, .41, .84])
    snap = trim(shot, onset, onset+138, variation, 1150, 17600)
    report = trim(usp, start, start+74, .52*variation, 95, 810, 26)
    pressure = trim(usp, start, start+37, .26*variation, 67, 216, 32)
    muzzle = stack(610, (0, 1.05, snap), (2, .57, report), (1, .38, pressure))
    # Retain the first arrival, then scattered ground reflections and the
    # quieter return through the forest. No hard copy of the full report.
    body = muzzle + stack(610, (0, 1.03, field))
    body += .219*reflections(body, 3, 13, 350, 14500)
    body += .127*peak(reflections(muzzle, 4, 31, 70, 218))
    body += .116*reflections(muzzle, 42+i*2, 169, 135, 3480)
    woods = trim(tail, 231, 822, .99+.02*i, 220, 4200, 135)
    body += stack(610, (19, .07, woods))
    flash = trim(tail, 206, 375, 1.03*variation, 2230, 16800, 50)
    body += stack(610, (1, .56, flash))
    body += .061*reflections(body, 74, 159, 176, 3870)
    steel = (1903, 5752)[i % 2]
    open_stop = trim(action, steel, steel+70, 1.24*variation, 1350, 14600)
    rebound = trim(mag, 4584, 4681, 1.07*variation, 395, 13300)
    cycling = stack(610, (17, .214, open_stop), (62, .338, rebound))
    add('shot', body+cycling)
    if i < 2:
        # The optional suppressor damps the blast but exposes more of the slide.
        add('quiet', (band(muzzle, 81, 1190) + .91*cycling)[:48*320])

# Quiet, separate contacts. The sleeve, pouch, heel of the glove and steel
# all move on the same clock. No magazine impact on the floor.
for i in range(2):
    leather, pat = ((579, 1104), (2674, 2998))[i]
    touch = trim(glove, pat, pat+151, 1.43, 86, 2120)
    cloth = trim(glove, leather, leather+184, .76, 220, 5940)
    catch = trim(mag, 744, 820, .73+.11*i, 520, 9130)
    slide = trim(mag, 2791, 2984, .86+.09*i, 470, 7680)
    edge = trim(mag, 3097, 3138, .78+.03*i, 200, 5900)
    plastic = trim(mag, 3145, 3210, .77+.06*i, 110, 6510)
    lever = trim(mag, 531, 603, .93-.08*i, 520, 11250)
    clasp, strike = ((445, 1903), (4011, 5752))[i]
    lock = trim(action, strike, strike+81, .827+.034*i, 365, 12500)
    catchback = trim(action, clasp, clasp+84, .765+.06*i, 425, 11700)
    add('release', stack(115, (0, .63, lever), (3, .41, touch), (8, .48, catchback)))
    add('extract', stack(581, (0, .49, plastic), (4, .32, slide[::-1]),
                         (49, .26, cloth), (295, .31, touch), (350, .178, cloth)))
    add('insert', stack(214, (0, .33, edge), (1, .21, cloth), (8, .25, slide), (122, .19, catchback)))
    add('seat', stack(246, (0, .76, touch), (2, .52, plastic), (18, .42, catch), (23, .43, lock), (64, .094, cloth)))
    pull = trim(mag, 4356, 4469, .89-.05*i, 377, 12800)
    shut = trim(mag, 4584, 4671, .93-.055*i, 250, 14560)
    add('rack', stack(203, (0, .38, lever), (0, .29, cloth), (6, .4, touch),
                      (22, .155, slide[::-1]), (94, .55, catchback), (133, .51, pull)))
    add('releaseSlide', stack(86, (0, .66, edge), (1, .43, trim(mag, 2859, 2917, 1+.04*i, 350, 11200))))
    add('close', stack(265, (0, .8, shut), (0, .57, lock), (0, .43, plastic), (2, .38, touch),
                       (12, .29, catch), (67, .089, cloth)))

wavfile.write(Path(__file__).resolve().parents[1]/'dist/kbp9.wav',
              rate, np.round(np.concatenate(bank)*32767).astype('<i2'))
print(json.dumps(offsets, separators=(',', ':')))
