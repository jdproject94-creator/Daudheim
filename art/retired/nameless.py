"""March of the Nameless • Daudheim title cue. Rebuild with python art/retired/nameless.py.
48 bars of 12/8. The horn motif D-A-Bb-A-Eb-D is answered by the voices.
Instrument design and score are original, including the choir (no samples).
"""
from pathlib import Path
import subprocess
import numpy as np
from scipy import signal as dsp
from scipy.io import wavfile
import score as s
from score import S, TAU, clock, soft, form, en, filt, norm, air, drift, power, pitch, fr

B=.3
bars=48
r=None
def pulse(t,n,spread,slide,slow,fast):
    # Independent breath, delayed vibrato, and a pitch scoop into the attack.
    offset=r(-spread,spread)+4.8*drift(t,3)+1.9*drift(t,26)
    offset+=np.sin(TAU*t*r(4.1,5.35)+r(0,TAU))*soft((t-.26)/.7)*slow
    offset+=slide*np.exp(-t*fast)-r(6,31)*soft((t-t[-1]+.19)/.19)
    return np.cumsum(2**(offset/1200)*(TAU*pitch(n)/S),dtype='d').astype('f')+r(0,TAU)

def brass(n,d,force):
    t=clock(d)
    p=pulse(t,n,7,r(-92,-29),4,15)
    depth=(.66+.32*soft(t/(d*.55))+.07*drift(t,3.6)+.015*drift(t,32))*force
    breath=air(t,110,6500)
    a=p+.47*np.sin(p-.18)+.064*np.sin(2*p-.22)+.011*breath
    ll=np.sin(a)
    # Asymmetric lip pulse and a pressure-dependent high brass edge.
    core=np.tanh((ll+.29*np.sin(2*a))*1.34*depth)
    lip=np.tanh((ll+.12)*2.7*depth)-core
    v=core+.51*lip+.032*breath+.024*air(t,500,1800)*np.exp(-8*t)
    v=s.body(v,[(197,150,.55),(429,275,1.0),(740,264,.93),(1170,412,.46),(1980,560,.34)])
    v=filt(v,51,3000)
    return norm(v)*(.82*depth+.23)*en(t,r(.08,.19),min(d*.35,.54))

def sing(n,d,high,attack,open_vowel):
    t=clock(d)
    p=pulse(t,n,13,r(-68,-21),r(10,23) if high else r(6,15),11)
    # Glottal pulse, a ragged octave below the lowest voices, a breathy onset.
    q=p+.49*np.sin(p-.36)+.046*np.sin(2*p)+.017*air(t,140,6600)
    v=np.tanh(1.07*(np.sin(q)+.56*np.sin(2*q-.31)+.23*np.sin(3*q-.69)))
    if not high:v*=.88+.15*np.sin(p*.5+.8)
    v+=air(t,95,5220)*(.036+.24*np.exp(-t*15))
    wide=r(.91,1.08)*(1.173 if high else 1)
    def vowel(spec):
        out=0
        for f,b,a in spec:out+=a*form(v,f*wide,b*wide)
        return norm(out)
    u=vowel([(322,69,1.03),(668,94,.63),(2280,184,.16),(2900,202,.07)])
    a=vowel([(714,107,1),(1110,141,.75),(2490,196,.25),(3060,215,.11)])
    x=soft((t-.036)/min(.58,d*.35))*soft((d-t)/min(.8,d*.65))
    w=np.clip(x*(open_vowel+.085*drift(t,1.9)),0,1)
    voice=(1-w)*u+w*a+.34*np.sin(p)+.048*air(t,300,4740)
    env=en(t,min(d*.31,attack*r(.72,1.3)),min(.68,d*.36))*(.93+.084*drift(t,4.1)+.054*drift(t,1.74))
    return norm(filt(voice,60,4520))*env

def drum(hz,skin):
    t=clock(3.94)
    y=np.zeros_like(t)
    for j,f in enumerate([1,1.48,1.96,2.17,2.70,3.16,4.21,5.68,7.41]):
        decay=(1.87 if skin else 1.29)*(1+.46*j)
        y+=np.sin(TAU*hz*r(.977,1.018)*f*(t+.008*(1-np.exp(-46*t)))+r(0,2))*np.exp(-t*decay)/(1+.72*j)
    y+=.83*air(t,42,343)*np.exp(-t*5.84)+.53*air(t,200,1960)*np.exp(-t*27)
    y+=air(t,1300,6810)*np.exp(-t*74)*(.63 if skin else .23)
    return np.tanh(1.17*y)*en(t,.0027,.5)

class March(s.Music):
    def __init__(self):
        super().__init__('nameless',60/B,bars*12//16)
        self.ir=[s.hall(1.07),s.hall(1.1)]
    def strike(self,at,level,pan=0,small=False):
        # Two deep hides, offset just enough to hear the leather.
        self.add(drum((88 if small else 49)*r(.93,1.06),small),B*at,level,pan,.44)
        if level>.5:
            self.add(drum(r(67,75),True),B*at+r(.018,.04),level*.53,-.54,.71)
            self.add(drum(r(84,103),True),B*at+r(.034,.059),level*.37,.53,.65)
    def blow(self,at,n,d,level,pan=0):
        for i,p in enumerate([-.42,.41,.06]):
            f=n-12 if i==2 and n>=0 else n
            self.add(brass(f,B*d*r(.965,1.04),r(.79,1.12)),B*at+r(-.052,.042),
                level*(.51 if i==2 else .75),pan+p,.49)
    def call(self,at,n,d,level,high=False,softly=False):
        count=5 if high else 6
        for p in np.linspace(-.81,.81,count):
            snd=sing(n,d*B*r(.95,1.03),high,.38 if softly else .122,.48 if softly else .96)
            self.add(snd,B*at+r(-.074,.073),level*1.24/np.sqrt(count),p,.64)
    def strings(self,at,n,d,v,wide=False):
        for p in [-.57,.63]:
            self.note('bow' if wide else 'bass',at+r(-.15,.13),n+r(-.1,.1),d*r(.975,1.02),v*.73,p,.62)
    def rise(self,at,sz,level):
        for p in [-.61,.69]:
            t=clock(B*sz)
            swell=air(t,239,6900)*.31+air(t,163,1354)*.62+air(t,45,217)*.71
            self.add(swell*(t/t[-1])**2*en(t,.16,.063),B*(at-sz),level*.6,p,.7)
            # Bow across a bronze rim, trailing away after the downbeat.
            edge=s.hit('iron',12+r(-.04,.04))
            self.add(edge,B*at+r(-.04,.02),level*.43,p,.8)
            t=clock(5)
            self.add((.58*air(t,1700,8650)+.32*air(t,200,1880))*en(t,.016,.72)*np.exp(-1.4*t),B*at,level*.92,p,.82)
    def depth(self,at,d,n,level):
        t=clock(d*B)
        hz=pitch(n-24)
        sub=fr(t,hz)+.41*fr(t,hz*2.003)+.17*fr(t,hz*2.986)
        self.add(sub*en(t,.36,.66),B*at,level,0,.07)
    def finish(self):
        for i in range(2):
            hall=dsp.oaconvolve(self.wet[i]+self.wet[1-i]*.24,self.ir[i])
            self.dry[i]+=.88*hall[:self.size]
            self.dry[i,:len(hall)-self.size]+=.88*hall[self.size:]
        # Circular bus EQ, progressive soft knee over the large drum attacks.
        a=np.pad(self.dry,((0,0),(2*S,0)),mode='wrap')
        a=filt(a,29,10200)
        a=(a+.45*filt(a,470,5600)+.31*filt(a,1900,9200))[:,2*S:]
        # Pull the low end into the centre while keeping the outer choirs wide.
        low=dsp.sosfiltfilt(dsp.butter(2,125,fs=S,output='sos'),np.pad(a,((0,0),(S,S)),mode='wrap'))[:,S:-S]
        a+=.45*(low.mean(axis=0)-low)
        a*=.127/power(a)
        a=.65*np.tanh(a/.65)
        a*=.105/power(a)
        assert np.isfinite(a).all() and abs(a).max()<.95
        print(len(a.T)/S,'seconds, peak',np.max(np.abs(a)),'level',power(a))
        wavfile.write('/tmp/nameless.wav',S,(a.T*32760).astype('int16'))
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/nameless.wav','-c:a','libmp3lame','-b:a','112k','-ar',str(S),'-metadata','title=March of the Nameless','-metadata','album=Daudheim • The Messel Obelisk','-metadata','artist=Daudheim','-id3v2_version','3',str(s.outdir/'nameless.mp3')],check=True)

def march():
    global r
    s.rng=np.random.default_rng(20420007)
    s.r=r=s.rng.uniform
    m=March()
    # Two related strains. The characteristic semitone falls above and
    # below a fifth. The final answer lifts to D instead of resolving down.
    first=[(0,0,8.6),(8.7,7,3.8),(12,8,6.6),(18,7,5.9),
           (24,3,6.5),(30,1,6.1),(36,0,10.6)]
    reply=[(0,7,6.1),(6,8,3.4),(9,10,4.2),(12,12,8.9),(21,10,3.3),
           (24,8,4.1),(27,7,6.4),(33,5,3.5),(36,7,10.9)]
    song=[(0,12,6),(5.8,13,3.4),(9,12,3.8),(12,7,6.7),(18,8,3.9),(21,7,3.2),
          (24,5,6),(30,3,3.5),(33,1,3.6),(36,0,10.2)]
    chant=[(0,0,4.3),(6,0,2.5),(9,-5,3),(12,-4,5.1),(18,-4,4.8),
           (24,-2,3.8),(30,-2,2.8),(33,1,2.8),(36,0,8.3)]
    harmony=[(0,-4,1,0),(0,-4,-2,0),(0,-4,-2,0),(-4,-2,-4,-5),
             (0,-4,1,0),(-4,-2,1,0),(0,0,1,0),(0,-4,-2,-5),
             (0,-4,1,0),(-4,-2,-4,-5),(0,-4,1,0),(0,0,1,0)]
    energy=[.85,.66,.88,1.03,.48,.55,.77,.96,1.12,1.1,1.06,.45]
    for j,roots in enumerate(harmony):
        print('section',j,flush=True)
        a=j*48
        # Fog carries across phrase boundaries on a separate clock.
        t=clock(B*57)
        m.add(en(t,3,4)*(.031*air(t,57,322)+.009*air(t,470,2000)+.004*air(t,2690,7470))*(1+.12*drift(t,.83)),(a-4)*B,1,.37*(-1)**j,.88)
        for bar,n in enumerate(roots):
            p=a+12*bar
            v=energy[j]
            m.strings(p-.89,n-12,13.7,.19*v)
            m.depth(p-.46,13.1,n,.198*v)
            if j!=11 or bar<2:m.strings(p-1,n-5,13.75,.116*v)
            m.strings(p+.32,n+7,10.68,.065*v,True)
            if j in (0,1,2,3,6,7,8,9,10):
                if j==0 and not bar:
                    hits=[(1.64,1.26),(6,.57),(9,.37),(10,.21)]
                elif j in (0,1,6):
                    hits=[(0,1),(6,.68),(9,.25)] if bar%2==0 else [(0,.91),(3,.32),(5,.46),(9,.51),(10.74,.24)]
                else:
                    hits=[(0,1.12),(2,.28),(3,.46),(5,.34),(6,.87),(9,.56),(11,.28)]
                    if bar==3:hits=[(0,1),(3,.37),(6,.79),(8,.29),(9,.46),(10,.37),(11,.72)]
                for k,x in hits:m.strike(p+k+r(-.055,.046),x*v,r(-.22,.22),x<.5)
                if j in (2,3,7,8,9,10):
                    for k in [1.52,4.47,5.5,7.44,10.44]:
                        m.drum(p+k+r(-.048,.04),r(-5,3),r(.026,.064),.49 if k<6 else -.46,'knock')
            # Short bowed downstrokes feed the slow horn line.
            if j in (1,2,3,6,7,8,9,10):
                for k,i in zip([0,2,3,5,6,8,9,11],[0,7,0,7,0,12,7,7]):
                    if k%3 and j in (1,6):continue
                    m.note('tagel',p+k+r(-.074,.051),n+i-12,r(1.04,1.64),v*(.087 if k%3 else .146),-.36,.46)
                    if j in (3,7,8,9,10):
                        m.note('bow',p+k+.04,n+i,r(.92,1.42),.081*v,.47,.58)
            if j in (1,4,5,6,11):
                ns=[n,n+7,n+12,n+19,n+12,n+7]
                for k,nn in zip([0,2.86,4.04,6.05,9.06,11.1],ns):
                    if bar==3 and k>5:break
                    m.note('lyre',p+k+r(-.1,.092),nn,r(7.6,10.8),(.093 if j in (4,5) else .057)*r(.64,1.16),-.51,.56)
                if not bar%2:m.drum(p+.16,n,.045,-.41,'iron')
        if j in (0,8,10):
            # A full bronze fanfare, then a choral reflection. A pickup just
            # after the first beat leaves space for the initial impact.
            for k,n,d in first:
                z=a+k+(1.81 if j==0 and k==0 else 0)
                m.blow(z,n,d-.88 if k==0 else d,.254 if j==0 else .217,-.1)
                m.call(z+.26,n-12,d,.155 if j==0 else .193)
                if j!=0:m.call(z+.08,n+12,d,.125,True)
            if j==0:
                m.call(a-.22,0,10,.144,False,True)
                m.call(a+15,12,10,.131,True,True)
                m.blow(a+35,-12,12,.162)
        if j in (1,2,7):
            for k,n,d in chant:
                m.call(a+k,n,d,.143 if j==1 else .21,False,j==1)
                if j!=1:m.call(a+k+.16,n-12,d,.142)
                if j==7 and k<27:m.blow(a+k,n,d,.141,.22)
        if j in (3,9):
            for k,n,d in reply:
                m.blow(a+k,n-12,d,.19,-.17)
                m.call(a+k,n,d,.207,True)
                m.strings(a+k-.2,n+12,d+.81,.121,True)
                if j==9:m.call(a+k+.08,n-12,d,.174)
        if j in (1,3,6,8,9):
            for b,n in enumerate(roots):
                m.call(a+12*b-.44,n,10.51,.109,False,True)
        if j in (2,4,5,6,10):
            # A single rough horsehair melody at the break, then the same
            # phrase doubled above the returning procession.
            for k,n,d in song:
                if j==5 and k<18:continue
                m.note('tagel',a+k+r(-.11,.09),n,d+.43,.127 if j in (4,5) else .084,.27,.74,-.32 if k%12==0 else .15)
                if j in (4,6):m.call(a+k+.28,n,d,.092,True,True)
                if j==5:m.note('bone',a+k+.36,n+12,d,.092,.16,.79)
        if j in (4,5,11):
            m.call(a-.46,-12,20,.141,False,True)
            m.call(a+22,-5 if j==5 else 0,16,.112,False,True)
            m.strike(a,.73)
            if j==5:
                m.blow(a,-4,10,.131,.22)
                for k in (24,30,36,39,42,45,46,47):m.strike(a+k,.19+(k-24)*.017)
            if j==11:
                m.drum(a+11,0,.062,.13,'iron')
                m.note('bone',a+19,13,6.1,.058,.42,.91)
                m.note('bone',a+25,12,12.5,.065,.42,.91)
                m.call(a+34,-12,15.4,.09,False,True)
        if j in (2,3,4,6,7,8,9,10,11):
            m.rise(a,9 if j in (4,8) else 4.4,.089 if j in (4,11) else .139)
    m.rise(1.62,8.61,.116)
    m.finish()

if __name__=='__main__':march()
