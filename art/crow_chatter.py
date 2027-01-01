"""Master the supplied freesound_community-crow-chatter-77612.mp3.
Run python3 art/crow_chatter.py path/to/original.mp3 with SciPy and FFmpeg.
Keep the original outside dist. The cuts retain their original pitch and timing.
"""
from pathlib import Path
import subprocess
import sys
import numpy as np
from scipy import signal

rate = 24000
out = Path(__file__).resolve().parents[1] / 'dist' / 'field' / 'chatter.mp3'
samples = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', sys.argv[1],
                                   '-ar', str(rate), '-ac', '2', '-f', 'f32le', '-'])
stereo = np.frombuffer(samples, dtype='<f4').reshape(-1, 2)
# Use the clearer left side for the direct call and a little of the diffuse
# right channel. The game positions each phrase once in the canopy.
mono = stereo @ np.array([.76, .24])
band = signal.butter(3, [295, 6100], 'bandpass', fs=rate, output='sos')
filtered = signal.sosfilt(band, mono)
# Pull the dominant 3.4 kHz calls back slightly against the quieter answers.
b, a = signal.iirpeak(3360, 3.1, fs=rate)
filtered -= .4 * signal.lfilter(b, a, filtered)
# Whole exchanges bounded by quiet air. Skip the click at 4.85 s and mic bump at 19.14 s.
# Match lengths in field-bank.js, including the soft lead and tail.
phrases = [(.75, 2.70), (8.38, 12.35), (13.13, 17.49),
           (23.17, 26.50), (27.05, 31.67), (32.32, 35.66), (35.92, 39.00),
           (39.24, 47.46), (48.04, 53.22)]
cuts = []
for start, end in phrases:
    y = filtered[round(rate*start):round(rate*end)].copy()
    # Mild level matching between perches, no gate within a phrase.
    level = 20*np.log10(np.sqrt(np.mean(y*y)))
    y *= 10**((22-.72*(level+46))/20)
    for side, duration in [(y, .21), (y[::-1], .34)]:
        n = round(duration*rate)
        side[:n] *= np.sin(np.linspace(0, np.pi/2, n))**2
    assert np.max(np.abs(y)) < .86
    cuts.append(y)
    print(round((end-start)*1000), round(20*np.log10(np.std(y)), 2), round(np.max(abs(y)), 3))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(rate),
                '-ac', '1', '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', '80k',
                '-write_xing', '1', '-metadata', 'title=chatter', str(out)],
               input=np.concatenate(cuts).astype('<f4').tobytes(), check=True)
