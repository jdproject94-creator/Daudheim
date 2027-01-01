"""Rebuild both stereo beds from traian1984-ambience-wind-blowing-through-trees-01-186986.mp3.
Run python3 art/wind_mix.py path/to/recording.mp3 with SciPy and FFmpeg.
The player crossfades the ends after decoding. Do not fade either end to silence.
"""
import subprocess
import sys
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.ndimage import gaussian_filter1d

rate = 24000
out = Path(__file__).resolve().parents[1] / 'dist' / 'field'
raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', sys.argv[1],
                               '-ac', '2', '-ar', str(rate), '-f', 'f32le', '-'])
stereo = np.frombuffer(raw, dtype='<f4').reshape(-1, 2)
if len(stereo) < 86 * rate:
    raise ValueError('Expected the full 90-second tree wind recording')

# Use one gain curve for both channels so the direction of the leaves stays
# intact. Work offline, before the two independent loops are encoded.
def clean_air(source):
    n, hop = 12288, 3072
    hz, _, spectrum = signal.stft(source.T, rate, nperseg=n, noverlap=n-hop)
    # Measure tonal ridges against nearby frequencies. Reduce sustained
    # whistles and broad passing swells below the upper leaf rustle.
    band = hz < 1300
    db = 10*np.log10(np.mean(abs(spectrum[:,band])**2, axis=0)+1e-15)
    level = gaussian_filter1d(db, .16*rate/hop, axis=1)
    local = gaussian_filter1d(level, 45*n/rate, axis=0)
    ridge = np.maximum(level-local-2, 0)
    swell = np.maximum(local-np.median(local, axis=1, keepdims=True)-1, 0)
    weight = np.clip((1150-hz[band])/650, 0, 1)[:,None]
    cut = gaussian_filter1d(ridge + .7*swell, 1, axis=0)
    spectrum[:,band] *= 10**(-weight*cut/20)
    # Ease only the loudest surges of leaves. A slow stereo gain avoids
    # a passing-car effect without flattening small changes within a gust.
    power = np.mean(abs(spectrum[:, (hz > 500) & (hz < 7000)])**2, axis=(0,1))
    rush = 10*np.log10(gaussian_filter1d(power, .65*rate/hop)+1e-15)
    spectrum *= 10**(-.55*np.maximum(0, rush - np.median(rush) - 2)/20)
    _, audio = signal.istft(spectrum, rate, nperseg=n, noverlap=n-hop)
    return audio.T[:len(source)]


def bed(name, start, end, low, high, target):
    source = stereo[round(start*rate):round(end*rate)]
    x = clean_air(source)
    # Steep low cut for the persistent 77 Hz hum and moving bass tones.
    for order, edge, kind in [(6, low, 'highpass'), (2, high, 'lowpass')]:
        sos = signal.butter(order, edge, btype=kind, output='sos', fs=rate)
        x = signal.sosfilt(sos, x, axis=0)
    x *= np.sqrt(np.mean(x**2) / np.mean(x**2, axis=0))
    # Soften the rustle in the band occupied by the existing bird replies.
    # A fixed bell avoids pumping the wind each time a bird calls.
    b, a = signal.iirpeak(3310, 1.05, fs=rate)
    x -= .43 * signal.lfilter(b, a, x, axis=0)
    # Leave headroom for the crossfade and the separately mixed birds.
    x *= min(10**(target/20)/np.sqrt(np.mean(x*x)), .8/np.max(abs(x)))
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(rate),
                    '-ac','2','-i','pipe:0','-c:a','libmp3lame','-b:a','112k',
                    '-write_xing','1','-metadata','title='+name,
                    '-metadata','album=Daudheim',str(out/(name+'.mp3'))],
                   input=x.astype('<f4').tobytes(), check=True)

# Exclude the sharp bump at 35 s and the entire engine-like sweep that
# follows. Use unequal periods so the open-air and canopy gusts drift.
bed('wind', 4.1, 34.65, 166, 4300, -23.8)
bed('forest', 54.0, 85.6, 228, 7070, -24.2)
