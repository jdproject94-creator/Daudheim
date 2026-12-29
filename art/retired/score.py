"""Daudheim original score. Rebuild with python art/retired/score.py <cue-name>.
Requires NumPy, SciPy, ffmpeg. All exciters and acoustic spaces are made here.
Each line in the score is sixteen beats. Pitch is semitones above the open D.
"""
import os, sys, subprocess, math
from pathlib import Path
import numpy as np
from scipy import signal as dsp
from scipy.io import wavfile
S=24000
TAU=2*np.pi
BASE=146.15
outdir=Path(__file__).resolve().parent/"mixes"
outdir.mkdir(exist_ok=True)
def clock(d):return np.arange(round(S*d),dtype='f')/S
def filt(x,lo,hi,order=2):
    return dsp.sosfilt(dsp.butter(order,[lo,hi],fs=S,btype='bandpass',output='sos'),x).astype('f')
def power(x):return math.sqrt(float(np.mean(x*x))+1.e-14)
def norm(x):return x/power(x)
def soft(x):
    a=np.clip(x,0,1)
    return a*a*(3-2*a)
def fr(t,hz):return np.sin(t*(TAU*hz)+r(0,TAU))
def rand(n):return rng.standard_normal(n,dtype='f')
def drift(t,rate=2):
    return np.interp(t,np.arange(-1,2+int(t[-1]*rate))/rate,rand(3+int(t[-1]*rate))).astype('f')
def en(t,a,b):return soft(t/a)*soft((t[-1]-t)/b)
def air(t,l,h):return norm(filt(rand(len(t)),l,h))
def form(x,h,b):return dsp.lfilter(*dsp.iirpeak(h,h/b,fs=S),x).astype('f')
def body(x,peaks):
    y=.23*x
    for f,w,v in peaks:y+=form(x,f,w)*v
    return y
def pitch(n):return BASE*2**(n/12)
def voice(kind,n,d,slip=0,scale=1):
    t=clock(d);f=pitch(n)
    singer=kind in ('hum','chant','alto')
    bow=kind in ('tagel','bow','bass')
    horn=kind=='lur'
    flute=kind=='bone'
    lyre=kind=='lyre'
    grain=air(t,70,8100)
    if lyre:
        # A bridge and a small hollow box couple the individual courses.
        x=0
        for k in range(1,min(38,int(8900/f))):
            x+=fr(t,f*k*np.sqrt(1+k*k*.000041))*(np.exp(-t*(.77+k*.28))*math.sin(k*1.04)/(k**.82))
        x+=.036*grain*np.exp(-t*62)+.035*air(t,200,1100)*np.exp(-t*16)
        x=body(x,[(192,41,1.35),(352,57,.96),(739,95,.83),(1362,270,.63),(2924,463,.44)])
        return norm(filt(x,72,5220))*en(t,.002,.21)/math.sqrt(d)*1.4
    flutter=.27*drift(t,12)+.13*drift(t,42)+.69*drift(t,2.7)
    vib=fr(t,r(4.42,5.59))*(.65+.33*fr(t,.51))*soft(t/.54)
    cents=flutter*(8.0 if singer else 4.9 if bow else 5.7)+vib*(15 if singer else 9 if kind=='tagel' else 4)
    cents+=r(-9,9)+slip*100*(1-soft(t/r(.09,.26)))
    cents-=r(12,48)*(1-soft((t[-1]-t)/.39))
    if horn:cents-=130*np.exp(-t*7)
    if singer:cents-=52*np.exp(-t*10)
    phase=np.cumsum((TAU*f/S)*2**(cents/1200),dtype='d').astype('f')+r(0,TAU)
    rms=1+.068*drift(t,4.3)+.07*drift(t,1.3)+.045*fr(t,.85)
    if singer:
        # A changing glottal opening feeds two adjacent vowel shapes.
        a=phase+.45*np.sin(phase)+.023*grain
        v=np.sin(a)+.68*np.sin(2*a-.25)+.39*np.sin(3*a-.65)
        v=np.tanh(v*1.17)+.058*grain
        if kind=='chant':
            v=v*(.83+.24*np.sin(.5*phase+.18))
            v+=.04*air(t,55,700)
        def vowel(data):
            z=0
            for h,w,gain in data:z+=form(v,h*scale,w*scale)*gain
            return norm(z)
        oh=vowel([(399,98,1.32),(759,115,.73),(2175,164,.21),(3021,240,.09)])
        ah=vowel([(665,124,1.2),(1107,156,.73),(2350,200,.24),(3280,215,.1)])
        hu=vowel([(275,87,1.42),(688,124,.37),(1540,218,.06)])
        xx=np.clip(.20+.72*np.sin(np.pi*t/d)+.16*fr(t,.32),0,1)
        if kind=='hum':xx*=.29
        x=(1-xx)*hu+xx*oh
        mix=soft(t/d*1.82)*soft((d-t)/d*3)*(.1 if kind=='hum' else .76)
        x=x*(1-mix)+ah*mix+.22*np.sin(phase)+.038*air(t,300,3200)
        amp=en(t,min(d*.3,r(.31,1.2)),min(.38*d,.84))
        return norm(filt(x,58,3550))*amp*rms
    if bow:
        # Horsehair friction and repeated bow changes, resonances of the bridge.
        b=kind=='bass';solo=kind=='tagel'
        stroke=(t/r(2.56,4.63)+.08*fr(t,.24)+.06)%1
        pressure=1-.38*np.exp(-((stroke-.91)/.066)**2)
        bright=.58+.25*fr(t,.19)+.12*drift(t,1.8)
        x=np.zeros_like(t)
        for k in range(1,min(30 if not b else 17,int(7600/f))):
            kphase=k*phase+r(-.27,.27)+k*.006*fr(t,r(.8,3.1))
            portion=np.sin(kphase)*(r(.87,1.12)/k**(.93 if solo else 1.17))
            x+=portion if k<4 else portion*bright
        x+=air(t,535,4580)*(.023+.043*(1-pressure)+.062*np.exp(-t*13))
        x+=air(t,94,1553)*(.055 if solo else .08)
        x=body(x,[(177,74,.61),(286,97,.78),(550,165,.84),(938,182,.51),(1640,217,.44),(2600,341,.23)])
        x=norm(filt(x,34,1150 if b else 4500 if solo else 2430))
        return x*rms*pressure*en(t,min(d*.23,r(.044,.18) if solo else .88),min(.27*d,.36 if solo else 1.22))
    if horn:
        mouth=.33+.66*soft(t/d*1.94)*soft((d-t)/d*1.75)+drift(t,3)*.04
        x=np.tanh((np.sin(phase)+.36*np.sin(2*phase)+.14*np.sin(phase*3)+.048*grain)*mouth*1.93)
        x=body(x,[(264,125,1),(502,200,.87),(888,274,.68),(1463,456,.32)])
        return norm(filt(x,54,1830))*mouth*rms*en(t,.48,.68)
    if flute:
        hiss=air(t,900,5200)
        x=np.sin(phase)+.22*np.sin(phase*2+.19)+.102*np.sin(phase*3)+.046*np.sin(phase*4)
        x+=.092*hiss+.078*air(t,240,930)+.032*grain
        return norm(filt(x,113,4350))*en(t,min(.24,d*.18),min(d*.24,.39))*rms
    raise KeyError(kind)

def hit(kind,n):
    t=clock(4.1)
    if kind in ('skin','bassdrum','knock'):
        f=pitch(n);c=kind=='knock'
        decay=6 if c else 2.2 if kind=='skin' else 1.38
        # Inharmonic membrane modes, the slap and the wooden rim.
        x=np.zeros_like(t)
        for i,m in enumerate([1,1.55,2.117,2.36,2.88,3.72,4.46,6.66]):
            k=TAU*f*m*r(.982,1.012)
            x+=np.sin(k*(t+.0061*(1-np.exp(-t*37)))+r(0,2.3))*np.exp(-t*decay*(1+.52*i))/(1+i*.81)
        x+=air(t,100,880)*.69*np.exp(-t*16)+air(t,724,4140)*(.86 if c else .24)*np.exp(-t*82)
        x+=air(t,40,430)*.35*np.exp(-t*6)
        return norm(x)*en(t,.0023,.4)
    x=0
    for j,m in enumerate([.505,1,1.212,1.55,2.013,2.74,3.09,4.2,5.78,7.33,8.1]):
        x+=fr(t,pitch(n)*m)*np.exp(-t*(.41+.075*j))*r(.69,1.15)/(1+j*.21)
    x+=.11*air(t,130,4700)*np.exp(-t*40)
    return norm(x)*en(t,.003,.91)

def hall(size):
    t=clock(7.52)
    x=np.zeros_like(t)
    for lo,hi,d,v in [(57,370,6.8,1),(360,2100,5.26,.69),(1800,7344,3.1,.28)]:
        x+=air(t,lo,hi)*np.exp(-6.91*t/(d*size))*v
    x*=soft((t-.031)/.137)
    for q in [.025,.043,.067,.085,.106,.148,.211,.28]:
        x[int(S*q*r(.91,1.07))]+=r(-90,90)
    return x/np.sqrt(np.sum(x*x))
def master(stem,signal):
    # Mild bus saturation. Leave plenty of room for gameplay.
    signal=filt(signal.T,34,10100).T
    signal+=.37*filt(signal.T,485,5320).T
    signal*=.082/power(signal)
    signal=.59*np.tanh(signal/.59)
    signal*=.083/power(signal)
    wavfile.write('/tmp/'+stem+'.wav',S,(signal*32760).astype('int16'))
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i','/tmp/'+stem+'.wav','-codec:a','libmp3lame','-b:a','96k','-ar',str(S),'-metadata','title='+data[stem][0],'-metadata','album=Daudheim • The Messel Obelisk','-metadata','artist=Daudheim','-id3v2_version','3',str(outdir/(stem+'.mp3'))],check=True)

class Music:
    def __init__(self,stem,bpm,count):
        self.stem=stem;self.beat=60/bpm
        self.size=round(16*count*self.beat*S)
        self.dry=np.zeros((2,self.size),dtype='f')
        self.wet=np.zeros_like(self.dry)
        self.ir=[hall(r(.77,1.07)) for _ in range(2)]
    def add(self,x,at,gain,pan=0,room=.6):
        # Wrap releases to the beginning so the title can repeat exactly.
        i=round(at*S)%self.size
        for j,theta in enumerate([1-pan,1+pan]):
            k=round(i+max(0,1-theta)*.00059*S)%self.size
            snd=x*gain*math.sqrt(theta*.5)
            m=min(self.size-k,len(x))
            for stem,v in [(self.dry,1-.68*room),(self.wet,room)]:
                stem[j,k:k+m]+=snd[:m]*v
                if m<len(x):stem[j,:len(x)-m]+=snd[m:]*v
    def note(self,kind,at,n,d,gain=.2,pan=0,room=.68,slide=0):
        self.add(voice(kind,n,self.beat*d,slide),at*self.beat,gain,pan,room)
    def choir(self,at,n,d,gain,style='hum',pan=0,count=4):
        for i in range(count):
            p=pan+(i/(count-1)-.5)*.89
            k=n+r(-.16,.16)
            self.add(voice(style,k,d*self.beat*r(.93,1.05),scale=r(.926,1.12)*(1.16 if style=='alto' else 1)),
                at*self.beat+r(-.2,.2),gain/math.sqrt(count),p,.91)
    def drum(self,at,n=-15,gain=.3,pan=0,kind='skin'):
        self.add(hit(kind,n),at*self.beat,gain,pan,.81 if kind=='iron' else .49)
    def finish(self):
        for ch in range(2):
            wet=dsp.oaconvolve(self.wet[ch]+.26*self.wet[1-ch],self.ir[ch])
            self.dry[ch]+=wet[:self.size]*.85
            self.dry[ch,:len(wet)-self.size]+=wet[self.size:]*.85
        master(self.stem,self.dry.T)


# Name, tempo, and harmonic floor for each cue. 0 = D, -5 = A.
data={
 'raben':('Embers at The Eighth Horn',62,[0,0,5,0,-2,-5,0,3,-2,0,0]),
 'pines':('Between the Pines',46,[0,-5,0,0,3,-2,-5,0]),
 'cairn':('The Hollow Cairn',48,[0,-2,0,1,0,-5,0,-2,0]),
 'eighth':('The Eighth Day',51,[0,3,-2,0,5,3,-5,0,0]),
 'well':('Mimir’s Well',49,[0,0,-2,-5,0,5,-2,0]),
 'iron':('Iron Rain',63,[0,-2,0,0,3,5,0,-2,-5,0,0])
}
def compose(id,count=None):
    global r,rng
    title,bpm,roots=data[id];rng=np.random.default_rng(9774+list(data).index(id)*51);r=rng.uniform
    if count:roots=roots[:count]
    m=Music(id,bpm,len(roots))
    note=m.note;choir=m.choir;drum=m.drum
    # The four-note descending figure at the stone returns in fragments.
    def phrase(kind,gain,pan,notes,room=.63):
        for start,p,d,*args in notes:
            color=args[0] if args else 1
            bend=args[1] if len(args)>1 else 0
            note(kind,t+start+r(-.028,.028),p,d,gain*color,pan+r(-.073,.073),room,bend)
    for j,root in enumerate(roots):
        t=j*16
        # Breathing drones, two slow independent strokes and a darker air layer.
        base=-12+root
        width=(.54+.34*np.sin(j*1.71+.62))
        fog=clock(20*m.beat)
        wash=air(fog,66,295)*.087+air(fog,387,1170)*.027+air(fog,2460,6570)*.009
        m.add(wash*en(fog,5,7)*(1+.14*drift(fog,1.12)),(t-3.6)*m.beat,1,(-1)**j*.47,.76)
        note('bass',t-1.47,base,10.36,.31 if id!='raben' else .19,-.18,.48)
        note('bass',t+6.48,base+.046,10.88,.29 if id!='raben' else .19,.19,.55)
        if j%3!=1:
            note('bass',t-.44,base+7,15.91,.19,.36,.78)
        note('bow',t+2.52,root+7,8.29,.082*width+.03,-.51,.82)
        arrange(id,j,root,t,m,phrase)
    m.finish()



def arrange(id,j,root,t,m,phrase):
    base=root-12
    note=m.note;choir=m.choir;drum=m.drum
    if id=='raben':
        # A player close to the hearth. Open fifths under an unfinished tune.
        strings=[(0,7,12,15,14,7),(0,7,12,19,17,15),(0,5,12,14,12,5),
          (0,7,15,14,12,7),(-2,5,10,14,10,5),(-5,2,7,12,10,7)]
        ns=strings[[0,1,2,3,4,5,0,1,4,3,0][j]]
        pattern=[0,1.53,2.48,4.1,5.55,7.04,8.04,9.47,10.46,11.94,12.55,14.97]
        if j in (2,4,7):pattern=pattern[:4]+[6.74,7.42,8.13,9.02,10.59,11.83,13.5,14.8]
        if j in (5,10):pattern=pattern[:5]
        for k,a in enumerate(pattern):
            nn=ns[k%6] if k<6 else ns[[0,2,1,4,3,2][k-6]]
            phrase('lyre',.177 if j!=7 else .135,-.29,[(a,nn,3.01,1 if k%3==0 else r(.48,.88))],.34)
            if k%6==0:phrase('lyre',.095,.22,[(a+.064,nn+7,3.05)],.53)
        if j in (0,2,4,6,8,9):
            ns=[[7,5,3,2,0],[5,7,9,7,5],[5,3,2,0,-2]][[0,2,4,6,8,9].index(j)%3]
            phrase('tagel',.143,.32,[(1.01,ns[0],3.08,.88,-.48),(4,ns[1],.91),(4.94,ns[2],2.91),
                   (8.57,ns[3],1.89,.8,.3),(10.5,ns[4],4.1)],.54)
        elif j in (1,3,7):
            phrase('bone',.094,.34,[(.81,12,2.51),(3.49,14,.49,.73),(4.1,15,2.54),
                (6.59,14,.46,.81),(7.24,12,2.15),(10.8,7,3.91,.7)],.78)
        if j in (3,4,6,7,8):
            for k in [0,3,6,8,11,14]:drum(t+k+r(.02,.1),-7+r(-1,1),.043 if k%4 else .102,.1,'knock')
        if j in (0,1,5,7,9):
            note('bow',t+5.66,root,8.84,.108,.39,.68)
        if j==10:choir(t+3,0,8,.116,'hum')
    if id=='pines':
        # Hollow wood and whistling overtones in open country.
        if j in (0,1,3,5,7):
            p=[[19,17,15,14,12],[14,12,10,7,14],[12,15,17,19,17],[17,15,14,10,5],[19,17,15,12,7]][[0,1,3,5,7].index(j)]
            phrase('bone',.093,.26,[(1.77,p[0],1.97,.93,-.43),(3.91,p[1],.73,.74),(4.82,p[2],2.7),
              (9.58,p[3],1.08,.73),(10.88,p[4],3.33,.87)],.92)
            phrase('bow',.132,-.28,[(.05,root,6.44),(8.08,root+7,6.57)])
        if j%2==0:
            choir(t,root-5,8.97,.177,'hum',.03,3)
            choir(t+7,root,7.16,.14,'alto',.14,3)
        if j in (1,2,4,5,6):
            phrase('lyre',.096,-.37,[(.73,root,4.07),(1.21,root+7,3.37),(4.5,root+12,4.8),(8.46,root+7,4.3),(12.06,root,4.29)],.85)
            drum(t+12.07,-14,.176)
        if j in (2,4,6):
            phrase('tagel',.158,.02,[(1,root+7,3.8),(4.71,root+5,1.45),(6.08,root+3,3.7),(10,root,4.3)],.69)
    if id=='cairn':
        # A staggered procession, with the fifth closing to a tritone.
        choir(t-.21,base,10,.235,'chant',-.22,5)
        choir(t+8.21,root-5,6.75,.203,'chant',.19,4)
        if j in (0,2,3,5,6,8):
            for k,a in [(0,.26),(.63,.085),(5.96,.13),(8,.29),(8.65,.094),(13.67,.083)]:
                drum(t+k+r(-.039,.039),-17+r(-1,1),a,.17,'bassdrum')
        if j in (1,3,4,7):
            drum(t+2,root,.117,.45,'iron')
            drum(t+9.5,root+7,.071,-.31,'iron')
            phrase('bow',.146,.36,[(1,root+6,6.65),(7.4,root+7,6.85)],.94)
        if j in (2,4,6):
            phrase('lur',.174,-.29,[(.5,base+7,6.51,1,-.74),(8.25,base,5.86)],.84)
            choir(t+2,root,5.11,.169,'alto',.21,3)
            choir(t+9,root+1 if j==4 else root+7,5.81,.104,'alto',-.14,3)
        if j in (3,5,7):
            phrase('tagel',.13,-.37,[(.25,0,4.25),(4.48,1,2.05),(6.52,-2,3.27),(10,0,4.46)],.81)
    if id=='eighth':
        # The song for those declared dead. Low calls answered by a distant group.
        ns=[(0,3,2,0),(3,5,7,10),(10,7,5,3),(7,5,3,0),(5,7,9,7),(3,7,10,12),(7,5,2,0),(7,5,3,2),(0,0,-5,0)][j]
        if j!=8:
            for i,(p,start,d) in enumerate(zip(ns,[.01,4.08,6.52,10.18],[4.05,2.61,3.68,4.57])):
                choir(t+start,p-12,d,.217 if j!=2 else .173,'chant',-.12,4)
                if j in (2,4,5,7):choir(t+start+.13,p,d,.173,'hum',.23,3)
        if j%2==0:
            choir(t+2.54,root+7,4.86,.112,'alto',.06,4)
            choir(t+8.14,root,6.62,.166,'alto',.13,3)
            phrase('lyre',.095,-.39,[(1.48,root,4.24),(3,root+7,4),(9,root+7,3.86),(14,root,4)])
        if j in (1,3,5,6,7):
            phrase('tagel',.157,.19,[(1.21,ns[0],2.47),(3.54,ns[1],2.95),(6.53,ns[2],4.16),(10.9,ns[3],4.45,1,-.6)],.8)
            for k,a in [(0,.28),(6,.13),(8,.17),(14,.13)]:drum(t+k,-16,a)
        if j==8:note('lur',t+2.19,-5,6.84,.14,.19,.92)
    if id=='well':
        # Ripple canons, slowly drifting out of step.
        for i,k in enumerate([.46,4.24,8.43,11.66]):
            n=root+[12,7,14,7][i]
            phrase('lyre',.092,.54,[(k,n,4.49)],.93)
            phrase('lyre',.065,-.52,[(k+.89+j*.084,n-12,4.36)],.96)
        if j in (0,3,5,7):
            drum(t+2.3,root,.087,-.32,'iron')
            drum(t+10,root-5,.069,.32,'iron')
            choir(t+1,root+7,6,.118,'hum')
        if j in (1,2,4,6):
            choir(t-.06,root,7.87,.17,'alto',-.21)
            choir(t+6.24,base,7.65,.224,'chant',.12)
            phrase('bone',.085,.38,[(2.16,root+19,3.77),(6,root+17,1.51),(7.5,root+12,3.56)],.97)
        note('bow',t+5.62,root,8.45,.178,.17,.86)
    if id=='iron':
        # Bowed ostinato and a second drummer answering off to the left.
        if j not in (4,10):
            for i in [0,8]:
                drum(t+i,-16,.37,0,'bassdrum')
                for k,a in [(2.97,.19),(4.47,.107),(5.99,.18),(7.5,.079)]:
                    drum(t+i+k+r(-.026,.026),-10+r(-.66,.58),a,-.35,'skin')
                if j in (2,3,6,7,8):
                    for k in [1.46,3.64,5.28,6.51]:
                        drum(t+i+k+r(-.034,.027),-3,.068,.49,'knock')
            for k in [0,3,6,8,11,14]:
                phrase('tagel',.139,-.33,[(k,root-5 if k%4 else base,1.27,1 if k%4 else 1.25)],.6)
        if j in (1,3,6,7,9):
            choir(t+.19,root-5,7,.183,'chant')
            choir(t+8.46,root,6.3,.151,'chant')
            note('lur',t+.47,root,5.96,.216,.33,.88)
            note('lur',t+6.4,root-5,5.76,.242,-.23,.91)
        if j in (2,4,5,7,8):
            phrase('bow',.22,.3,[(.5,root,3.28),(3.7,root+3,1.69),(5.37,root+5,3.81),(9,root+7,4.91)],.73)
            choir(t+2.2,root,9.62,.132,'hum',-.17,3)
        if j==10:choir(t+1,base,9.46,.197,'hum')

if __name__=='__main__':
    for stem in sys.argv[1:] or ['nameless', *data]:
        if stem=='nameless':
            from nameless import march
            march()
        else:
            compose(stem)

