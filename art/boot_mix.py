"""Run with the folder of Sound takes and baseline.wav (the v282 contact strip).
Mono 24 kHz. Five 400 ms boots per surface then the untouched five crow calls.
"""
from pathlib import Path
import sys
import numpy as np
from scipy import signal
from scipy.io import wavfile

src=Path(sys.argv[1])
rate=24000
length=9600
# Selected sole contacts in centiseconds, high and low cutoff, loudest 50 ms RMS.
takes={
 'wood':([112,305,472,671,None],87,4200,.147),
 'stone':([113,279,356,521,686],92,5400,.15),
 'metal':([130,237,454,571,683],95,5800,.141),
 'gravel':([35,248,355,449,736],112,4800,.131),
 'dirt':([117,210,298,479,724],85,3300,.128),
 'grass':([38,131,326,487,660],110,5600,.123),
 'mud':([182,440,543,650,769],94,3900,.137),
 'ash':([20,109,212,332,458],110,2650,.117),
 'water':([34,159,265,501,727],115,6500,.126),
 'snow':([29,135,257,371,587],122,4300,.128),
 'ice':([60,247,330,414,492],105,6300,.138),
 'cinder':([47,139,317,517,602],132,5200,.121),
 'wet':([138,262,386,508,632],97,5200,.132)
}
sr,old=wavfile.read(src/'baseline.wav')
assert sr==rate and len(old)==30*rate
old=old.reshape(50,-1)
def norm(x):
 return x/max(np.max(abs(x)),1e-8)
def band(x,low,high):
 return signal.sosfilt(signal.butter(2,[low,high],btype='bandpass',fs=rate,output='sos'),x)
def cut(x,peak):
 p=peak*240
 a=max(0,p-3600)
 y=x[a:p+1200]
 rms=np.sqrt(np.mean(y[:len(y)//72*72].reshape(-1,72)**2,axis=1))
 start=a+max(0,np.argmax(rms>.13*rms.max())-2)*72
 return np.pad(x[start:start+length],(0,max(0,start+length-len(x))))
def colour(x,key,i):
 # Drive short, damped floor resonances with the strike itself.
 modes={'wood':([154,231,418],.051,.21),'metal':([342,721,1270,2134],.06,.23),
        'ice':([780,1640],.024,.11),'stone':([351,636],.018,.09)}
 if key in modes:
  freqs,decay,gain=modes[key]
  t=np.arange(length)/rate
  ir=sum(np.sin(t*2*np.pi*f*(1+.009*(i-2)))*np.exp(-t*(1+.22*j)/decay)
         for j,f in enumerate(freqs))
  tail=signal.fftconvolve(x,ir)[:length]
  x=x+gain*tail*np.linalg.norm(x)/np.linalg.norm(tail)
 return x
out=[]
for key,(marks,lo,hi,level) in takes.items():
 sr,raw=wavfile.read(src/(key+'.wav'))
 assert sr==48000
 x=band(signal.resample_poly(raw.mean(axis=1)/32768,1,2),lo,hi)
 for i,peak in enumerate(marks):
  # The fourth floorboard release is followed by a shuffle. Keep one older
  # planted heel instead of treating that release as a new strike.
  y=cut(x,peak) if peak else band(old[1,:length]/32768,lo,2600)
  # Round hard grit and suction edges before they hit the shared limiter.
  if key in ('grass','water','mud','ice','wet','snow','gravel','cinder'):
   soft=signal.sosfilt(signal.butter(2,2050,fs=rate,output='sos'),y)
   y=.48*y+.52*soft
  # Centre late shuffles on the planted foot. Under lighter surface
  # scrapes retain a little of the same boot's dry, low-mid contact.
  if key in ('grass','mud','ice','cinder'):
   shift=max(0,np.argmax(abs(y))-1680)
   y=np.pad(y[shift:],(0,shift))
   y=band(y,198 if key!='ice' else 135,3400)
   body=band(out[20+(i+2)%5]/32768,112,645)
   y=norm(y)+(.52 if key=='ice' else .64)*norm(body)
  y=colour(y,key,i)
  y[:108]*=np.sin(np.linspace(0,np.pi/2,108))**2
  decay=2700 if key in ('wood','stone','metal','ice') else 3950
  y[decay:]*=np.cos(np.linspace(0,np.pi/2,length-decay))**3
  y[-300:]=0
  loud=max(np.sqrt(np.mean(y.reshape(-1,1200)**2,axis=1)))
  y*=min(.81/max(abs(y)),level/loud)
  # Bring sustained shuffles down beside shorter heel strikes.
  airy=band(y,430,7900)
  y*=min(1,.031/max(1e-6,np.sqrt(np.mean(airy**2))))
  y=.76*np.tanh(y/.76)
  if max(abs(y))<.37:y=.37*norm(y)
  out.append(np.int16(np.round(y*32767)))
 print(key,round(min(max(abs(t))/32768 for t in out[-5:]),3))
wavfile.write(Path(__file__).resolve().parents[1]/'dist/field/steps.wav',rate,np.concatenate(out+list(old[-5:])))
