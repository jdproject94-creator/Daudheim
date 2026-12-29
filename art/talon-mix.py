"""Build the SP-Talon sound bank from dry Sound foley.

python art/talon-mix.py <folder of 48 kHz stereo PCM16 WAVs>
Requires NumPy and SciPy. Prints the cut table for dist/talon-audio.js.
Inputs: thump, bolt, reload, glove, shink, chuff, brass, soft, hand, slide.
All cut positions are in milliseconds in the dry recordings. No voice,
ambient bed or background score is baked into the effects.
"""
from pathlib import Path
import json
import sys

import numpy as np
from scipy import signal
from scipy.io import wavfile

inputs = Path(sys.argv[1])
dist = Path(__file__).resolve().parents[1] / 'dist'
rate = 48000
rng = np.random.default_rng(9485)
out, takes = [], {}


def ms(x):
    return round(x * rate / 1000)


def read(name):
    sr, x = wavfile.read(inputs / (name + '.wav'))
    assert sr == rate and x.dtype == np.int16 and x.ndim == 2
    return x.mean(axis=1) / 32768


def band(x, low, high):
    sos = signal.butter(2, [low, high], 'bandpass', fs=rate, output='sos')
    return signal.sosfilt(sos, x)


def peak(x, p=1):
    return x * (p / np.max(np.abs(x)))


def fade(x, rise, fall):
    x[:ms(rise)] *= np.sin(np.linspace(0, np.pi / 2, ms(rise)))**2
    x[-ms(fall):] *= np.cos(np.linspace(0, np.pi / 2, ms(fall)))**2
    return x


def cut(x, a, b, speed=1, low=100, high=17000, rise=.55, fall=14):
    y = x[ms(a):ms(b)]
    if speed != 1:
        y = signal.resample_poly(y, 100, round(100 * speed))
    return peak(fade(band(y, low, high), rise, fall))


def mix(length, *tracks):
    x = np.zeros(ms(length))
    for at, gain, wave in tracks:
        dst = x[ms(at):ms(at) + len(wave)]
        dst += gain * wave[:len(dst)]
    return x


def add(name, x, drive=1.35):
    x = peak(np.tanh(peak(x, drive)), .89)
    x = fade(x, .28, 13)
    takes.setdefault(name, []).append([sum(map(len, out)) // 48, len(x) // 48])
    out.extend([x, np.zeros(ms(5))])


thump, bolt, latch, glove, steel, gas, brass = map(
    read, ['thump', 'bolt', 'reload', 'glove', 'shink', 'chuff', 'brass']
)


def early(x, room):
    # Short metallic box response under the existing stereo reflection bus.
    # Outdoors the widely separated, low-passed reflections are much quieter.
    reflections = [(8, .157), (15, -.16), (21, .098), (29, .073), (41, -.067)] if room else [
        (65, .035), (109, -.021), (138, .011)]
    length = 240 if room else 320
    ir = rng.normal(size=ms(length)) * np.exp(-np.arange(ms(length)) / ms(41 if room else 62))
    ir[:ms(7 if room else 55)] = 0
    ir *= (.255 if room else .064) / np.linalg.norm(ir)
    for t, v in reflections:
        ir[ms(t)] += v
    ir = band(ir, 330 if room else 110, 6500 if room else 1630)
    return signal.fftconvolve(x, ir)[:len(x)]


def shots():
    # Four slightly different metal contacts and two source pressure pulses.
    # Shorten the recorded low thumps to put their weight in the 120-250 Hz band.
    for i, (a, b, speed) in enumerate([(370, 523, 2.69), (3463, 3605, 1.93),
                                       (370, 544, 2.88), (3462, 3621, 2.12)]):
        punch = cut(thump, a, b, speed, 97, 330)
        pressure = cut(thump, a, b, speed * .76, 80, 1420)
        start = [738, 3823, 322, 4753][i]
        impact = cut(bolt if i < 2 else latch, start, start + 69, .95 - i * .036, 650)
        slide = cut(steel, 2704, 2829, 2.88, 570, 7800)
        release = cut(bolt, 2556, 2663, 1.51, 530, 15500)
        snap = cut(steel, 1179, 1269, .53 + .036 * i, 700, 9500)
        hiss = cut(gas, 1181, 1343, 1.72 + .04 * i, 1350, 9000)
        breath = cut(gas, 940, 1055, 1.12, 230, 3900)
        clack = cut(bolt, 5252, 5347, 1.41, 550, 13800)
        for first in (False, True):
            if first and i > 1:
                continue
            # Pre-mix the clack, pressure and vent into one reusable source
            # so automatic fire costs only a report and a delayed shell.
            body = mix(325,
                       (0, .94, impact), (4, .57, release),
                       (4, .73 if i % 2 == 0 else .87, punch), (6, .36, pressure),
                       (6, .32, hiss), (10, .42, breath), (9, .122, slide),
                       (44 + i, .54, clack), (45 + i, .185, snap))
            if first:
                body += mix(325, (1, .64, cut(thump, 3461, 3574, 1.23, 335, 3700)),
                            (1, .41, cut(bolt, 2561, 2651, .88, 270, 8200)))
            body = band(body, 70, 9600)
            for indoor in (False, True):
                key = ('room' if indoor else 'field') + ('First' if first else '')
                add(key, body + early(body, indoor), 1.51 if first else 1.32)


def handling():
    grip = cut(glove, 537, 741, .99, 90, 10100)
    rattle = cut(bolt, 541, 644, .81)
    tension = cut(steel, 872, 1136, 1.35, 210, 5300)
    rustle = cut(glove, 2883, 3173, 1.1, 140, 13300)
    add('equip', mix(341, (0, .33, rustle), (65, .23, rattle), (117, .16, tension), (164, .45, grip)))

    # Close, dry foley. Leave space between the contacts for the moving
    # sleeve and hand. Most of the attack is from the original performance.
    mag, hand, slide = map(read, ['soft', 'hand', 'slide'])
    for i in range(3):
        def layer(source, windows, low, high, rise=.65, fall=15):
            a, b, speed = windows[i]
            return cut(source, a, b, speed, low, high, rise, fall)

        def contact(name, length, *layers):
            # Keep the natural crest factor of the quiet handling sounds.
            add(name, mix(length, *layers), .86)

        pull = layer(slide, [(2315,2594,1.12),(3827,4065,.96),(666,935,1.1)], 200, 5300, 8, 24)
        cuff = layer(glove, [(512,731,1.12),(2960,3176,.93),(2895,3144,1.06)], 92, 4250)
        drag = layer(bolt, [(544,723,.9),(3678,3823,.73),(553,718,.85)], 140, 3640)
        contact('pull', 285, (0,.54,cuff), (17,.39,pull), (36,.55,drag))
        catch = layer(mag, [(1699,1817,.85),(3504,3580,.76),(4143,4238,.87)], 340, 6000)
        pad = layer(slide, [(1855,1992,1.18),(1051,1168,.86),(3547,3650,.81)], 114, 1850)
        # Quiet fabric follows the off-hand across the receiver, down to
        # the pouch, then back up. Keep it within the same audio voices.
        sleeve = layer(glove, [(1497,1801,.95),(1641,2048,1.1),(1600,1973,1.13)], 170, 3390, 70, 77)
        contact('lock', 315, (0,.84,catch), (5,.53,pad), (58,.034,sleeve))

        paddle = layer(mag, [(606,717,.87),(5790,5875,.84),(3322,3428,.8)], 230, 5160)
        contact('release', 144, (0,.77,paddle), (2,.43,cut(glove,2065,2161,1.08+.1*i,160,1830)))
        strip = layer(mag, [(5932,6149,.89),(5969,6224,.97),(5982,6270,1.14)], 122, 4800, 3, 35)
        swish = layer(glove, [(1547,1817,1.03),(1690,2029,1.15),(1524,1822,.97)], 200, 5900, 12, 49)
        body = layer(latch, [(1926,2133,.78),(1931,2133,.83),(1930,2115,.92)], 137, 2850)
        pouch = layer(glove, [(2880,3150,.88),(470,745,.9),(2860,3166,1.04)], 108, 2150, 44, 49)
        contact('out', 641, (0,.53,strip), (29,.64,body), (78,.104,swish), (271,.26,pouch), (350,.026,sleeve))

        guide = layer(slide, [(3416,3568,.9),(843,1024,1.19),(1767,1929,1.05)], 181, 3460)
        edge = layer(mag, [(6117,6270,1.02),(5934,6035,.87),(5960,6110,1.14)], 330, 4340)
        contact('in', 184, (0,.54,guide), (17,.51,edge), (5,.32,drag))
        seat = layer(mag, [(3632,3770,.79),(6430,6580,.78),(1699,1841,.75)], 230, 6800)
        press = layer(glove, [(3011,3160,.92),(2066,2208,1.09),(637,747,.9)], 93, 2850)
        contact('seat', 468, (0,[.55,.77,.58][i],press), ([28,34,23][i],1,seat), (154,.045,sleeve))

        # A single padded palm impact. The forward stroke is a separate
        # animation marker 31 ms later. Its stop lands at battery, not here.
        palm = layer(hand, [(712,928,1.09),(2665,2881,1.11),(4758,4990,1.17)], 91, 7200)
        rub = layer(glove, [(1587,1780,1.17),(1672,1908,1.24),(1755,1978,1.2)], 500, 7200, 3, 63)
        contact('slap', 213, (0,1,palm), (4,.09,rub))
        travel = layer(slide, [(2480,2595,1.64),(3950,4065,1.76),(803,915,1.79)], 340, 5120, 1, 7)
        stop = layer(slide, [(2595,2741,.84),(4065,4204,.8),(2596,2744,.76)], 255, 6900)
        at = [65,61,68][i]
        case = layer(bolt, [(749,936,.92),(3836,4014,.95),(750,914,.83)], 180, 3260)
        contact('bolt', 403, (0,.22,travel), (at,.69,stop), (at-3,.78,case), (164,.025,rub))
        settle = layer(glove, [(2936,3194,1.13),(531,757,1.05),(2961,3190,.92)], 117, 3520)
        contact('settle', 283, (0,.92,settle), (9,.045,swish))


def shells():
    for i in range(2):
        ping = cut(brass, 361, 543, .72 + .04 * i, 2000, 12700)
        ping2 = cut(brass, 3410, 3583, .81 + .03 * i, 2700, 11400)
        skip = cut(brass, 3939, 4249, 1.16 - .08 * i, 1190, 10700)
        knock = cut(latch, 2002, 2062, 1.23, 400, 5000)
        soft = cut(glove, 2064, 2145, 1.5, 210, 4200)
        add('stone', mix(393, (0, .66, ping2), (0, .3, knock), (98 + i * 13, .39, ping), (132, .32, skip)))
        add('wood', mix(262, (0, .85, knock), (0, .42, ping), (73, .17, ping2), (74, .41, soft)))
        add('mud', mix(127, (0, .77, soft), (2, .16, peak(band(ping2, 725, 4400))), (7, .28, knock)))


shots()
handling()
shells()
wavfile.write(dist / 'talon.wav', rate, np.round(np.concatenate(out) * 32767).astype('<i2'))
print(json.dumps(takes, separators=(',', ':')))
