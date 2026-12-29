"""Rebuild the Barrow sound bank from its original mono cues without moving any cue boundary."""
from pathlib import Path
import json
import numpy as np
from scipy import signal
from scipy.io import wavfile

base=Path(__file__).resolve().parent
dist=base.parents[1]/'dist'
rate,pcm=wavfile.read(base/'dry.wav')
takes=json.loads((dist/'barrow-takes.js').read_text().split('takes=')[1])
mix=np.zeros_like(pcm)
rng=np.random.default_rng(71)
def band(x,lo,hi):
    return signal.sosfilt(signal.butter(2,[lo,hi],fs=rate,btype='band',output='sos'),x)
def delayed(x,sec):
    n=round(sec*rate)
    return np.pad(x,(n,0))[:len(x)]
def level(x):
    return x/max(1e-8,np.max(np.abs(x)))
for name,cues in takes.items():
    for k,(at,length) in enumerate(cues):
        a=round(rate*at)
        n=round(rate*length)
        x=level(pcm[a:a+n].astype(float))
        t=np.arange(n)/rate
        if name in ('swing','thrust'):
            # Keep the original impact transient. Let grit and a short
            # metallic scrape follow the sword, dry wood follow the spear.
            sword=name=='swing'
            grit=level(band(x,1250 if sword else 460,5600 if sword else 2210))
            y=.81*x+.18*delayed(grit,.014)+.13*delayed(grit,.048)
            y+=.17*level(band(x,110,470))
        else:
            # A second, uneven register under the throat. Resample only
            # the low layer so the primary consonants keep their timing.
            long=name in ('groan','death')
            ratio=(.706 if k==0 else .787) if long else .82
            phase=t*ratio+.0024*np.sin(24*t)+.0033*np.sin(13*t)
            low=level(band(np.interp(phase,t,x),69,690))
            dry=level(band(x,82,6400))
            rasp=level(band(x,720,3800))
            env=signal.sosfilt(signal.butter(2,23,fs=rate,output='sos'),abs(dry))
            air=band(rng.normal(size=n),980,4700)*np.sqrt(np.maximum(env,0))
            # Breathy onset, broken phonation and a short hollow reflection.
            rattle=1+(.21 if long else .105)*np.sin(2*np.pi*(24*t+.63*np.sin(8*t)))
            y=.75*dry+(.47 if long else .32)*low*rattle+.15*rasp+.095*level(air)
            y=np.tanh(y*1.48)
            y+=delayed(band(y,140,2600),.047)*.138+delayed(band(y,95,1690),.092)*.095
        fade=np.minimum(np.clip(t/.006,0,1),np.clip((t[-1]-t)/(.092 if name in ('groan','death') else .035),0,1))
        mix[a:a+n]=(level(y*np.sin(fade*np.pi/2)**2)*27600).round().astype(np.int16)
wavfile.write(dist/'barrow70.wav',rate,mix)
