"""Make the Blitz mono bank from the Sound takes and the original Blitz field.
Run python3 art/blitz-mix.py /path/to/Peals.wav /path/to/Rips.wav /path/to/Forks.wav
"""
import sys
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io import wavfile

rate=32000
def source(path):
    hz,x=wavfile.read(path)
    assert hz==48000 and x.shape[1]==2
    mono=signal.resample_poly(x.mean(axis=1)/32768,2,3)
    return signal.sosfilt(signal.butter(2,32,'highpass',fs=rate,output='sos'),mono)

peals,rips,forks=map(source,sys.argv[1:])
def part(wav,start,duration,speed=1):
    return np.interp(start*rate+np.arange(round(duration*rate))*speed,np.arange(len(wav)),wav)

def peak(clip):
    return clip/np.max(np.abs(clip))

# Preserve the old field's uneven corona hiss and sputtering. Run the
# filters through a full cycle first to keep the wrap phase continuous.
hz,field=wavfile.read('dist/wunders.wav')
assert hz==rate and field.ndim==1
def filtered(x,cut,kind):
    return signal.sosfilt(signal.butter(3,cut,kind,fs=rate,output='sos'),x)

wire=filtered(np.tile(field[:6*rate]/32768,2),[155,6600],'bandpass')[6*rate:]
clips=[wire*(.071/np.sqrt(np.mean(wire**2)))]

# The bright first break precedes a compact pressure wave. Strip the
# high end from the reflection before the next channel opens.
duration=.8
t=np.arange(round(duration*rate))/rate
for edge,speed,body,lag,decay,echo in [
    (6.727,1.11,2.572,.008,.164,.086),(.213,1.29,4.036,.015,.148,.064),
    (6.857,.965,2.611,.005,.187,.117),(.342,1.03,4.063,.011,.152,.088)]:
    snap=peak(filtered(part(forks,edge,duration,speed),260,'highpass'))
    snap*=np.exp(-np.maximum(0,t-.066)/.161)
    thump=peak(filtered(part(rips,body,duration,speed*.78),255,'lowpass'))
    thump*=np.exp(-np.maximum(0,t-.056)/decay)
    air=peak(part(peals,7.487,duration,speed))
    air*=np.exp(-np.maximum(0,t-.072)/.17)
    rumble=peak(filtered(part(rips,5.02+lag*32,duration,speed*.91),380,'lowpass'))
    rumble*=np.minimum(1,t/.125)*np.exp(-np.maximum(0,t-.17)/.175)
    pressure=.53*thump+.72*air+.43*rumble
    # Follow the initial break with a smaller split along the channel.
    tear=peak(part(rips,3.98+lag*18,duration,speed*.74))
    tear*=np.exp(-t/.114)
    a=1.1*snap+np.interp(t-lag,t,pressure,left=0)+.75*np.interp(t-echo,t,tear,left=0)
    a*=np.clip(t/.00065,0,1)*np.clip((duration-.001-t)/.18,0,1)**2
    clips.append(peak(np.tanh(1.75*a))*.93)
wavfile.write(Path('dist/blitz.wav'),rate,np.round(32767*np.concatenate(clips)).astype('<i2'))
