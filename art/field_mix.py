"""Master the three instrumental mixes and the environment bank from dry takes.
Usage: python art/field_mix.py <source-dir> [music|effects]
Requires 48 kHz stereo WAV masters named after the ids below, SciPy and FFmpeg.
Keep raw takes outside the served tree. The shipped mix is self-contained.
"""
import sys, subprocess
from pathlib import Path
import numpy as np
from scipy.io.wavfile import read, write
from scipy import signal

source = Path(sys.argv[1])
dist = Path(__file__).resolve().parents[1] / 'dist'
out = dist / 'field'
out.mkdir(exist_ok=True)
sr = 24000

def pcm(x): return np.int16(np.round(np.clip(x,-1,1)*32767))
def read24(name):
    rate, data = read(source / (name+'.wav'))
    assert rate==48000 and data.dtype==np.int16 and data.shape[1]==2
    return signal.resample_poly(np.float32(data)/32768,1,2,axis=0)
def highpass(x,cut):
    return signal.sosfilt(signal.butter(2,cut,fs=sr,btype='highpass',output='sos'),x,axis=0)
def encode(x,path,rate,title):
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ac','2','-ar',str(sr),
       '-i','pipe:0','-c:a','libmp3lame','-b:a',rate,'-metadata','title='+title,
       '-metadata','album=Daudheim','-write_xing','1',str(path)],input=pcm(x).tobytes(),check=True)

def music():
    for name,title,boost in [('tor','Tor at Twilight',12.2),('birch','Birch Smoke',8.2),('messel','Below Messel',2.35)]:
        x=highpass(read24(name),30)
        # Gentle, linked stereo gain riding. Keep dynamic phrasing, soften the
        # most exposed swells and leave space for an equal-power crossfade.
        env=np.sqrt(np.mean(x.reshape(-1,2400,2)**2,axis=(1,2)))
        slow=np.sqrt(np.convolve(np.pad(env**2,(25,25),mode='edge'),np.hanning(51)/25,'valid'))
        db=20*np.log10(slow+1e-7)
        ride=np.clip((db+boost+24)*-.38,-4.2,3.8)
        x*=10**((np.interp(np.arange(len(x))/2400,np.arange(len(ride))+.5,ride)+boost)/20)[:,None]
        x=.8*np.tanh(x/.8)
        x[:2400]*=np.linspace(0,1,2400)[:,None]
        x[-sr*4:]*=np.cos(np.linspace(0,np.pi/2,sr*4))[:,None]
        encode(x,dist/'music'/(name+'.mp3'),'112k',title)

# Each row holds distinct heel strikes, not five pitch shifts of one take.
peaks={
 'wood':[.23,1.14,2.04,3,7.01],
 'stone':[.54,1.62,3.68,6.70,8.82],
 'metal':[.13,1.24,2.40,5.85,8.13],
 'gravel':[.36,1.55,3.55,5.67,6.73],
 'dirt':[.53,2.70,4.86,5.99,7.09],
 'grass':[.22,1.18,2.28,4.31,7.37],
 'mud':[.26,1.26,2.31,4.40,8.33],
 'powder':[1.53,2.53,4.53,5.55,6.53],
 'water':[.11,2.13,4.18,6.19,8.10],
 'crow':[.45,1.37,7.50,8.76,9.86]
}
def resonance(x,name,i):
    # Short damped modes excited by the recorded impact. Plate rings out
    # longer than a slab, and the floorboards have a lower hollow body.
    modes={'metal':([188,359,714,1261,2611],.119,.30),'stone':([365,1183,1963],.027,.16),
           'wood':([98,181,284],.108,.27)}
    if name not in modes: return x
    freqs,tau,gain=modes[name]
    t=np.arange(len(x))/sr
    body=np.zeros_like(x)
    for j,f in enumerate(freqs):
        kernel=np.sin(2*np.pi*f*(1+.012*(i-2))*t)*np.exp(-t*(1+.28*j)/tau)
        y=signal.fftconvolve(x,kernel)[:len(x)]
        body+=y/np.linalg.norm(y)
    return x+gain*body*np.linalg.norm(x)/np.linalg.norm(body)

def effects():
    slots=[]
    for name,times in peaks.items():
        x=highpass(read24(name).mean(axis=1),135 if name=='powder' else 58)
        if name=='dirt': x=signal.sosfilt(signal.butter(2,3150,fs=sr,output='sos'),x)
        for i,peak in enumerate(times):
            chunk=x[max(0,int((peak-.29)*sr)):int((peak+.12)*sr)]
            rms=np.sqrt(np.mean(chunk[:len(chunk)//120*120].reshape(-1,120)**2,axis=1))
            gate=.18 if name=='powder' else .084
            attack=max(0,int((peak-.29)*sr))+max(0,np.argmax(rms>gate*rms.max())-2)*120
            if name=='powder' and i==3: attack+=1200
            y=x[attack:attack+14400].copy()
            if name!='crow':
                # Keep the transient well forward at a sprint, including on settled ash.
                if peak-attack/sr>.16:
                    attack=int((peak-.152)*sr)
                    y=x[attack:attack+14400].copy()
                fall=4800 if name in ('wood','stone','dirt','metal') else 7800
                y[fall:]*=np.cos(np.linspace(0,np.pi/2,len(y)-fall))**3
                y=resonance(y,name,i)
            y[:100]*=np.linspace(0,1,100)
            y[-1200:]*=np.linspace(1,0,1200)
            level=np.max(np.sqrt(np.mean(y.reshape(-1,1200)**2,axis=1)))
            y*=min(.22/level,.97/max(abs(y)))
            slots.append(.93*np.tanh(y/.93))
    write(out/'steps.wav',sr,pcm(np.concatenate(slots)))
    # The two wind recordings have their own master in wind_mix.py.
    for name in ['inn','rain','night','waterbed']:
        x=highpass(read24(name),44 if name!='inn' else 51)
        # The game crossfades the head into the tail *after* MP3 decoding.
        x*=min(.104/np.sqrt(np.mean(x*x)),1.22/np.max(abs(x)))
        x=.76*np.tanh(x/.76)
        encode(x,out/(name+'.mp3'),'96k',name)
if len(sys.argv)==2 or sys.argv[2]=='effects':effects()
if len(sys.argv)==2 or sys.argv[2]=='music':music()
