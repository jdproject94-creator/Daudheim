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

def effects():
    # Contacts and crow calls are now mastered separately by boot_mix.py.
    # The two wind recordings have their own master in wind_mix.py.
    for name in ['inn','rain','night','waterbed']:
        x=highpass(read24(name),44 if name!='inn' else 51)
        # The game crossfades the head into the tail *after* MP3 decoding.
        x*=min(.104/np.sqrt(np.mean(x*x)),1.22/np.max(abs(x)))
        x=.76*np.tanh(x/.76)
        encode(x,out/(name+'.mp3'),'96k',name)
if len(sys.argv)==2 or sys.argv[2]=='effects':effects()
if len(sys.argv)==2 or sys.argv[2]=='music':music()
