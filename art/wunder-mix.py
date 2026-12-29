"""Render the v186 Wunder bank with Python, NumPy and SciPy.

Run python art/wunder-mix.py <dry-takes-directory> from the repository.
before.wav is dist/wunders.wav from v185. The 48 kHz stereo Sound takes
are take0 through take6 in field order, followed by take8 arc, take9
furnace, take10 wire, take11 collapse, take12 valley and take13 gust.
Take 7 was discarded. Negative clip IDs index v185 by -(kind+1).
Field layers specify gain, clip, offset, rate, band limits and optional
reverse. Event layers add delay and duration before the reverse flag.
"""
import sys
from pathlib import Path
src=Path(sys.argv[1])
import numpy as np, scipy.io.wavfile as wav, scipy.signal as sig
r=32000
N=lambda t:int(round(r*t))
db=lambda x:20*np.log10(np.maximum(x,1e-10))
rms=lambda x:np.mean(x*x)**.5
def unit(x):return x/(rms(x)+1e-12)
def filt(x,lo=38,hi=10700):
 return sig.sosfilt(sig.butter(2,[lo,hi],'bandpass',fs=r,output='sos'),x)
def kw(x):
 # BS.1770 prefilter and RLB weighting
 k=np.tan(np.pi*1681.97445/r);v=10**(3.99984/20);b=v**.49966677;q=.707175
 y=sig.lfilter([v+b*k/q+k*k,2*(k*k-v),v-b*k/q+k*k],[1+k/q+k*k,2*(k*k-1),1-k/q+k*k],x)
 k=np.tan(np.pi*38.13547/r);q=.500327
 return sig.lfilter([1,-2,1],[1,2*(k*k-1)/(1+k/q+k*k),(1-k/q+k*k)/(1+k/q+k*k)],y)
old=wav.read(src/'before.wav')[1].astype(float).reshape(8,-1)/32768
raw=[]
for i in range(14):
 if i==7:
  raw.append(None)
  continue
 sr,x=wav.read(src/('take%d.wav'%i))
 assert sr==48000 and x.ndim==2
 raw.append(x.astype(float).mean(1))
def take(i,t,d,rate=1,lo=40,hi=9500,rev=False):
 a=raw[i] if i>=0 else old[-1-i]
 z=t+np.arange(N(d))/r*rate
 y=np.interp(z*(48000 if i>=0 else r),np.arange(len(a)),a,right=0)
 return unit(filt(y[::-1] if rev else y,lo,hi))
def soft(x,k=4):
 return unit(np.tanh(unit(x)/k))
def envelope(y,start=.006,end=.06):
 y=y.copy()
 y[:N(start)]*=np.sin(np.linspace(0,np.pi/2,N(start)))**2
 y[-N(end):]*=np.cos(np.linspace(0,np.pi/2,N(end)))**2
 return y
def field(*layers):
 d=7.25
 x=0
 for gain,index,offset,rate,lo,hi,*rev in layers:
  y=take(index,offset,d,rate,lo,hi,*rev)
  # upward lift on quiet passages and control of isolated ticks
  power=sig.sosfiltfilt(sig.butter(1,1.75,fs=r,output='sos'),y*y)
  x=x+gain*soft(y/(np.maximum(.025,power)+.02)**.32,6)
 y=x[:N(6)].copy()
 a=np.linspace(0,np.pi/2,N(d-6))
 y[:len(a)]=x[N(6):]*np.cos(a)+y[:len(a)]*np.sin(a)
 return y
def event(d,layers,decay):
 y=np.zeros(N(d))
 for gain,i,t,rate,lo,hi,delay,span,*rev in layers:
  start=N(delay);end=min(len(y),start+N(span))
  x=take(i,t,span,rate,lo,hi,*rev)
  y[start:end]+=gain*envelope(soft(x,5),.003,min(.14,span*.4))[:end-start]
 # Sparse rock reflections, followed by a dark diffuse tail. Printed offline.
 early=filt(y,125,3300)
 for dt,g in [(.038,.127),(.079,-.097),(.114,.079),(.173,.067),(.243,-.052)]:
  y[N(dt):]+=g*early[:-N(dt)]
 rng=np.random.default_rng(38)
 ir=filt(rng.normal(size=N(1.4)),130,2350)*np.exp(-np.arange(N(1.4))/(r*decay))
 tail=sig.fftconvolve(y,ir)[:len(y)]
 y+=unit(tail)*rms(y)*.24
 return envelope(y,.004,.24 if d>1 else .11)
def surge(*args):return event(1.625,args,.29)
def hit(*args):return event(.625,args,.16)
B=[]
# Blitz
B.append([field((1,0,.44,1,96,8200),(.44,8,.77,.47,180,3200),(.71,12,4,1.19,70,650),(.32,-1,.2,.77,54,750)),
surge((1,8,.74,.83,100,8900,0,1.42),(.8,-1,6,.64,64,760,0,1.25),(.43,0,6.9,.95,270,8700,.04,1.56),(.59,12,6.7,1.47,180,2100,.1,1.5,True)),
hit((1,8,2.38,1.23,84,9300,0,.58),(.72,-1,7.63,.82,96,1060,0,.54),(.38,0,6.98,.75,150,6500,.032,.45))])
# Kiln
B.append([field((1,1,1.21,.9,63,6700),(.76,-2,.21,.76,46,970),(.42,0,1.8,.74,300,6200),(.51,12,2.3,.81,71,650)),
surge((1,9,1.075,.83,50,3500,0,1.6),(.47,1,1.77,1.14,130,7200,.01,1.6),(.57,-2,6,.88,110,1200,0,1.58)),
hit((1,9,1.18,1.18,67,4300,0,.61),(.7,1,1.81,1.4,180,7100,.024,.59),(.38,6,3.53,.68,500,8600,0,.43))])
# Galdr
B.append([field((1,12,6,.56,55,820,True),(.67,-3,.04,.79,42,560),(.28,2,5.88,.61,100,3000,True),(.31,3,2.1,.39,140,1200)),
surge((1,2,6.09,.84,56,4900,0,1.62),(.57,11,.32,.68,41,420,0,1.6),(.44,12,6,.53,90,1650,0,1.48,True),(.34,2,6.14,1.36,280,4100,.15,1.29,True)),
hit((1,2,6.17,1.33,80,5500,0,.61),(.72,11,.38,1.25,52,1600,0,.61),(.33,6,6.3,.52,380,6700,.08,.5))])
# Webb
B.append([field((.89,3,.5,.83,73,5600),(.48,10,.25,.32,230,2200,True),(.59,12,2.6,1.51,136,1300),(.28,-4,.11,.67,61,730)),
surge((.58,10,.244,.43,112,4050,0,1.62),(.65,3,6,.69,136,4400,0,1.6),(.53,13,.22,1.23,138,3400,.03,.86),(.47,12,6.5,1.96,270,1900,.2,1.41,True)),
hit((.63,10,.25,.72,140,4300,0,.61),(.52,8,2.42,.83,115,3400,0,.49),(.5,3,6,.99,270,6200,.04,.58))])
# Krank
B.append([field((1,4,1.09,.74,91,6400),(.52,4,2.8,1.21,480,8750,True),(.63,12,4,.87,92,880),(.39,-5,.1,.65,150,1600)),
surge((1,4,.38,.81,76,5600,0,1.62),(.49,8,2.69,.51,420,6200,.064,1.48),(.49,4,1.35,1.08,138,7700,.21,1.34),(.34,12,3.7,.94,115,750,0,1.61)),
hit((1,4,.48,1.34,95,7500,0,.62),(.64,4,1.19,.95,190,8800,.016,.52),(.32,-5,7.63,.77,87,930,0,.44))])
# Wirbel
B.append([field((.91,12,4.4,.91,60,2000),(.68,5,1.38,1.12,68,3100),(.55,13,.89,.69,100,6500),(.48,-6,.09,.75,86,1510)),
surge((1,13,.22,.63,58,5900,0,1.59),(.58,5,8.42,1.53,58,1800,.04,1.54),(.47,12,5.5,1.39,105,2200,.09,1.52,True),(.38,6,6.02,.48,180,3800,.33,1.27)),
hit((1,13,.24,1.37,85,6400,0,.61),(.73,5,8.64,1.13,65,1900,0,.62),(.4,6,9,.69,310,6100,.073,.51))])
# Nadel
B.append([field((.85,6,.79,.89,280,7600),(.85,12,4,1.32,130,1720,True),(.37,3,3,.89,120,3300),(.39,6,7,.67,468,7060,True)),
surge((1,6,6.23,1.17,154,10500,0,1.61),(.29,10,.22,1.43,280,5600,0,.75),(.62,13,.29,.95,82,2480,0,1.18),(.55,-7,6.19,.72,660,5100,.09,1.5)),
hit((1,6,3.59,1.22,220,10900,0,.58),(.66,6,6.26,.83,253,8620,.024,.59),(.33,10,.233,1.12,170,3400,.012,.47),(.45,2,6.18,1.52,88,1700,.01,.6))])
# Rekrut
B.append([field((.96,12,3.5,.76,46,670),(.79,-8,.07,.8,45,440),(.46,2,5.6,.43,160,1200),(.31,11,.78,.69,107,1700,True)),
surge((1,11,.375,1.04,43,2800,0,1.61),(.58,2,6.14,1.19,120,5200,.18,1.43),(.44,9,1.25,.74,64,710,0,1.52),(.43,12,4.4,.82,95,1100,.18,1.41)),
hit((1,11,.361,1.44,72,3300,0,.61),(.65,2,6.78,.91,190,5100,.03,.59),(.49,-8,7.63,.87,78,730,0,.59))])
names=['Blitz','Kiln','Galdr','Webb','Krank','Wirbel','Nadel','Rekrut']
def lv(x):return db(rms(kw(x)))
def orig(i,j):return np.split(old[i],[N(6),N(7.625)])[j]
if __name__=='__main__':
 out=[]
 for i,row in enumerate(B):
  print(names[i])
  for j,x in enumerate(row):
   base=orig(i,j)
   l=lv(base)
   v=soft(x,5)
   gain=10**((l-lv(v))/20)
   v=np.tanh(v/5)
   v=unit(v)
   v*=min(10**((l-lv(v))/20),.21,.792/np.max(abs(v)))
   if j==0:
    # Place the loop edit between neighboring samples with matching amplitude
    # and low slope. No gap or duplicated samples at the wrap.
    slope=abs(np.diff(v))
    pos=1+np.argmin(slope[:1600]+.15*abs(v[:1600]))
    v=np.roll(v,-pos)
   out.append(v)
   print(j,'level %+.1f to %+.1f | delta %+.1f | rms %.3f peak %.2f | onset %.3f'%(l,lv(v),lv(v)-l,rms(v),max(abs(v)),np.argmax(abs(v)>.13)/r))
 wav.write('dist/wunders.wav',r,np.rint(32767*np.concatenate(out)).astype('int16'))
