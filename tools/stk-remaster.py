"""Run from root with the supplied STG-44 BTS recording as argv[1].
Requires ffmpeg, scipy, numpy. Source and destination times in milliseconds.
"""
from pathlib import Path
import subprocess, sys
import numpy as np
from scipy import signal
from scipy.io import wavfile

raw = subprocess.check_output(['ffmpeg','-v','error','-i',sys.argv[1],'-ac','1','-ar','48000','-f','f32le','-'])
source = np.frombuffer(raw,'<f4')
def filt(x,hz,kind='lowpass'):
    return signal.sosfilt(signal.butter(2,hz,kind,fs=32000,output='sos'),x)

def taper(x,attack,release):
    for end,ms in ((x,attack),(x[::-1],release)):
        n=min(len(x),round(ms*32))
        end[:n]*=np.sin(np.linspace(0,np.pi/2,n))**2
    return x

def norm(x):
    return x/np.max(abs(x))

def cut(a,b,rate=1,hp=85,lp=14300,fade=22,attack=.8):
    x=source[48*a:48*b]
    x=signal.resample_poly(x,200,round(rate*300))
    x=filt(filt(x,hp,'highpass'),lp)
    return norm(taper(x,attack,fade))

def mix(ms,*parts):
    y=np.zeros(ms*32)
    for delay,gain,x in parts:
        k=delay*32
        assert k+len(x)<=len(y), (ms,delay,len(x)/32)
        y[k:k+len(x)]+=gain*x
    return y

bank={}
def store(key,y,peak=.81):
    bank[key]=peak*norm(taper(y,.35, min(85,len(y)/100)))

# Offline only. No source samples enter either report. Oversample the
# nonlinear pressure front, then filter down to the field bank rate.
def report(take):
    rng=np.random.default_rng(4700+take)
    sr=64000
    t=np.arange(1310*64)/sr
    def band(lo,hi):
        noise=rng.standard_normal(len(t))
        b=signal.butter(3,[lo,hi],btype='bandpass',fs=sr,output='sos')
        y=signal.sosfilt(b,noise)
        return y/y.std()

    def env(ms,attack,decay):
        age=np.maximum(t*1000-ms,0)
        return -np.expm1(-age/attack)*np.exp(-age/decay)

    # First pressure wave and rarefaction, followed by turbulent gas.
    u=np.maximum(t-.0008,0)
    z=u/.00165
    wave=(1-z)*np.exp(-z)*(-np.expm1(-u/.000065))
    crack=band(1750,13400)*env(.78,.045,4.8)
    bark=band(410,3420)*env(1.3,.45,13)
    growl=band(125,740)*env(3,1.7,24)
    chest=band(55,142)*env(5,2.4,29)
    dry=2.4*wave+.79*crack+.53*bark+.40*growl+.47*chest
    dry+=.53*band(540,7600)*env(6.3+take*.47,.09,3.1)
    dry=np.tanh(1.85*dry)

    # Two short, inharmonic receiver strikes on the animation clock.
    def steel(at,pitch):
        age=np.maximum(t-at/1000,0)
        ring=sum(np.sin(2*np.pi*age*f*pitch)*env(at,.14,d)
                 for f,d in [(687,6),(1863,11),(3217,8),(5824,4)])
        return .14*ring+band(1700,11200)*env(at,.06,2)
    action=.17*steel(24,.86)+.143*steel(83,1.04)

    # Scatter the same impulse over short terrain reflections. The slower,
    # darker return forms the valley tail, with no repeating echo loop.
    ir=(band(80,1840)*env(19,4,63)+.64*band(66,620)*env(68,16,173))
    for ms,gain in [(14,.53),(33,.43),(56,.30),(116,.23),(176,.15)]:
        ir+=gain*band(210,4200)*env(ms+rng.uniform(-2,2),.25,9)
    tail=signal.fftconvolve(dry,ir)[:len(t)]
    tail=signal.sosfilt(signal.butter(2,145,fs=sr,btype="highpass",output="sos"),tail)
    tail+=tail.std()*4*band(80,1750)*env(34,12,186)
    tail/=np.max(abs(tail))
    def render(y,ms):
        return filt(signal.resample_poly(y[:ms*64],1,2),44,'highpass')
    air=band(240,5300)*env(8,4,49)+.6*band(75,740)*env(56,16,147)
    # Lift the direct blast. Keep the edge short so the cycling steel,
    # terrain returns and distant shots retain their own level.
    edge=band(2250,10500)*env(.81,.035,4.8)
    direct=1.5*dry+2.28*edge
    direct=direct/(1+(direct/1.32)**4)**.25
    close=render(direct+action+.247*tail+.068*air,1120)
    distant=filt(render(dry+.39*tail+.08*air,1310),1480)
    # Balance the takes by energy over a single firing cycle.
    for key,y,rms,limit in [('stk',close,.189,.74),('stkfar',distant,.139,.56)]:
        peak=rms*np.max(abs(y))/np.mean(y[:3200]**2)**.5
        store('report:'+key+str(take),y,min(limit,max(.395,peak)))

for take in range(3):
    report(take)

def contact(name,ms,*layers):
    layers=[(at,gain,cut(a,b,rate,hp,lp,fade,45 if name in ("reach","equip") else .8))
            for at,gain,a,b,rate,hp,lp,fade in layers]
    y=mix(ms,*layers)
    if name in ('seat','slap','snap','pull','release','scrape'):
        # Parallel compression brings out the rattle between hard contacts.
        y=.55*y+.45*np.tanh(3.7*y)
    store('stk-'+name,y)

contact('release',190,(0,1,36817,36962,.93,160,12000,40))
contact('scrape',337,(0,1,15903,16173,.94,170,9300,53))
contact('reach',300,(0,1,17415,17642,.84,170,2400,110))
contact('pouch',460,(0,.57,29765,30068,.95,110,5500,80),(94,1,30338,30542,.85,90,3300,55))
contact('seat',225,(0,1,15422,15612,.89,80,10500,31),(3,.53,30360,30488,.68,85,1200,53))
contact('slap',286,(0,1,14943,15126,.79,73,9500,60),(5,.67,30884,31060,.93,88,850,50))
contact('pull',189,(0,1,2269,2434,.89,112,13500,28),(4,.31,31852,31975,.74,110,2800,42))
contact('snap',339,(0,1,2466,2704,.88,92,14200,69),(5,.57,18900,19102,.74,85,3300,53))
contact('selector',223,(0,1,29514,29692,.88,135,12000,31))
contact('dry',182,(0,1,16737,16893,.92,105,12800,40))
contact('equip',590,(0,.66,17415,17750,.89,136,4200,95),(109,1,36346,36589,.88,120,8300,48))

rows=[]
pcm=[]
for name,x in bank.items():
    at=sum(map(len,pcm))//32
    rows.append(f" '{name}':[{at},{len(x)//32}],")
    pcm.extend([x,np.zeros(128)])
wavfile.write('dist/stk47.wav',32000,np.rint(np.concatenate(pcm)*32767).astype('<i2'))
path=Path('dist/stk-bank.js')
pre,body=path.read_text().split('export const slices={')
path.write_text(pre+'export const slices={\n'+'\n'.join(rows)+'\n}'+body.split('}',1)[1])
