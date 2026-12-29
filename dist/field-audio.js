// Each entry renders to a reusable mono buffer in soundscape's clip bank. The
// materials and mechanisms are baked into it so bursts cost one voice a shot.
const rnd=(a,b)=>a+Math.random()*(b-a)
const tau=Math.PI*2
// Family, pitch, level. Pool takes within a family, then tune per weapon.
export const reports={
 val:['quiet',1,.83],rook:['quiet',1.13,.78],volk:['quiet',.83,.87],kestrel:['quiet',1.28,.71],
 pm:['pistol',.98,.93],falcon:['pistol',1.13,.91],
 stk47:['stk',1,1],wraith:['rifle',1.11,.88],ulf:['rifle',.94,1],berkut:['rifle',.88,.98],
 vektor:['rifle',1.04,.96],lance:['rifle',.91,1.04],
 grom:['scatter',1,1.13],norn:['scatter',.88,1.19],brine:['scatter',1.09,1.1],
 jackal:['heavy',1.08,1.05],lynx:['heavy',.96,1.12],eiger:['heavy',.84,1.16]
}
// Match hand contact in the view model. Crossing a keyframe, even on a
// long frame, plays its cue once. Interrupted animations leave no timers.
const openCanteen=[[.055,'grip',.145],[.185,'loosen',.28]]
const closeCanteen=[[.739,'lower',.15],[.843,'seal',.29]]
function packed(bite){
 return [[.063,'fold',.122],[.161,'rip',.229],[.361,'slide',.152],
  [.472,'sleeve',.073],[.591,bite,.253],[.775,bite,.224],[.89,'finish',.067],[.898,'sleeve',.049]]
}
function tinned(meal){
 return [[.046,'sleeve',.084],[.193,'rim',.106],[.209,meal,.144],[.413,'taste',.136],
  [.499,'sleeve',.051],[.586,'rim',.089],[.598,meal,.149],[.79,'taste',.13],[.89,'finish',.079]]
}
export const eating={
 kit:[[.323,'pop',.15,1.28],[.558,'stim',.3],[.81,'cloth',.15,.84]],
 water:[...openCanteen,[.394,'tilt',.116],[.56,'sip',.3],[.70,'gulp',.25],...closeCanteen],
 refill:[...openCanteen,[.444,'dip',.30],...closeCanteen],
 coffee:[[.23,'tab',.235],[.54,'glug',.19,1.18],[.68,'glug',.16]],
 stew:tinned('broth'),porridge:tinned('oats'),
 ration:packed('rye'),roast:packed('roll')
}

function discharge(ctx,kind,render){
 const mounted=kind==='bastion',quiet=kind==='quiet',pistol=kind==='pistol',heavy=mounted||kind==='heavy',scatter=kind==='scatter'
 const weight=mounted?1.61:heavy?1.32:scatter?1.46:pistol?.73:quiet?.68:1
 const dur=mounted?2.14:quiet?.56:pistol?.91:heavy?1.69:scatter?1.44:1.23
 return render(ctx,dur,(tone,noise,steel,out)=>{
  // Striker, muzzle pressure, expanding gas. The low, irregular impulses
  // arrive just after the crack. No pitched sweep or tonal hit confirmation.
  const at=.002,d=.086*weight
  steel(.0001,quiet?.65:.21,.85)
  noise(at,quiet?.014:.038,1310,quiet?4640:10460,quiet?.92:2.33,.00013)
  noise(at,d*.65,235,quiet?1410:pistol?6200:3890,2.64,.00029)
  noise(at+.0004,d,83,quiet?880:1460,3.35,.00045)
  noise(at+.001,d*1.77,33,scatter?254:399,5.72,.0017)
  noise(at+.004,d*2.1,28,147,heavy?7.8:5.7,.004)
  const f=(quiet?127:pistol?131:heavy?72:94)*rnd(.93,1.06)
  tone(at,d,f*1.67,f,.81,.07,.0006);tone(at+.007,d*1.24,f*.79,f*.65,.65,.1,.003)
  if(scatter)for(let i=0;i<7;i++)noise(rnd(.006,.046),rnd(.036,.128),140,rnd(1420,6400),1.26)
  const shut=(quiet?.064:pistol?.049:scatter?.091:.071)*rnd(.93,1.07)
  if(mounted){
   noise(.004,.172,37,108,9.7,.002)
   noise(.017,.273,63,218,4.3,.007)
   steel(.086,.74,.61)
   for(const delay of [.147,.305,.511]){
    noise(delay,.44,38,417,1.15/(delay+.31),.015)
    noise(delay,.214,190,2130,.44/(delay+.3),.008)
   }
  }
  // Sling and bolt return, more exposed on a suppressed action.
  const mech=quiet?1.48:pistol?.83:.59
  steel(shut*.39,mech*.82,1.11)
  noise(shut*.44,.056,252,3250,mech*.62,.014)
  steel(shut,mech,.73)
  noise(shut+.003,.098,61,830,mech*1.39)
  // The first tree line reflects the report, then increasingly scattered,
  // darker returns from the far slopes. Light compression preserves the tail.
  const level=quiet?.21:pistol?.69:heavy?1.26:.96
  for(let i=0;i<6;i++){
   const t=.047+rnd(.013,.023)*i**1.62
   const a=level/(1+i*.58)
   noise(t,.095+.028*i,164,3880/(1+i*.74),1.26*a,.002+i*.003)
   noise(t,.184+i*.052,45,479,2.35*a,.007+i*.009)
  }
  noise(.071,dur*.87,42,568,1.11*level,.089)
  noise(.13,dur*.83,27,216,1.7*level,.092)
  for(let i=0;i<14;i++){
   const t=rnd(.117,dur*.78)
   noise(t,rnd(.13,.35),64,rnd(410,1810),.52*level*(1-t/dur)**2,.023)
  }
  for(let i=0;i<out.length;i++)out[i]=Math.tanh(out[i]*.81)*Math.min(1,(out.length-1-i)/660)
 })
}

function hit(ctx,key,render){
 const hard=key==='chip'||key==='ricochet',head=key==='crack'
 return render(ctx,hard?.63:.38,(tone,noise,steel)=>{
  const t=.016
  noise(t,.077,268,hard?6850:2410,1.32)
  noise(t,.103,81,hard?1530:585,2.51)
  noise(t+.005,.166,39,268,hard?2.26:4.23)
  if(hard){
   // Fragments settle at successively smaller intervals.
   for(let i=0;i<24;i++){
    const at=t+.008+Math.random()**1.79*.41,hz=rnd(509,3790)
    noise(at,rnd(.007,.049),650,7010,rnd(.29,.99)*(1-2*at))
    tone(at,.043,hz,hz,rnd(.069,.23)*(1-2*at),.16)
   }
   if(key==='ricochet'){
    steel(t,1.1,.84)
    for(const hz of [1683,2536,4122])tone(t,.169,hz,hz,.16,.11)
    noise(.041,.37,742,3570,.43,.033)
   }
  }else{
   if(head)for(const at of [.018,.031,.044])noise(at,.027,618,7750,1.37)
   for(let i=0;i<18;i++){
    const at=t+.01+Math.random()**1.86*.173
    noise(at,rnd(.005,.058),218,rnd(790,3860),rnd(.13,.57))
   }
   noise(.065,.247,182,1330,.71,.041)
  }
 })
}

function handling(ctx,key,render){
 if(key==='stim')return render(ctx,.36,(tone,noise,steel)=>{
  steel(0,.37,1.59);noise(.009,.079,64,815,.94)
  tone(.005,.091,167,72,.44)
  noise(.029,.235,1640,8610,.62,.036)
  noise(.093,.174,3500,7240,.33,.052)
  steel(.213,.125,2.14)
 })
 if(key==='bolt')return render(ctx,.35,(tone,noise,steel)=>{
  noise(0,.252,112,950,1.44,.047)
  noise(.034,.214,803,4700,.64,.034)
  steel(.019,.36,1.29)
  tone(.045,.192,2811,2620,.066,.31)
 })
 if(key==='boltDrop')return render(ctx,.401,(tone,noise,steel)=>{
  // The first edge bites, then two small, increasingly close bounces.
  for(const [at,a,f] of [[0,.93,1],[.122,.46,1.21],[.202,.21,.9]]){
   steel(at,a,.78*f)
   tone(at,.18,2170*f,2150*f,.235*a,.19)
   noise(at,.09,128,982,.74*a)
  }
 })
 if(key==='disrupt')return render(ctx,1.13,(tone,noise,steel)=>{
  steel(0,1.14,1.41)
  noise(0,.18,935,5720,.63);noise(.011,.37,48,347,4.3)
  noise(.033,.96,34,669,1.73,.056)
  for(let i=0;i<31;i++)noise(.034+Math.random()**2*.68,rnd(.011,.07),480,8500,rnd(.18,.75))
  noise(.13,.98,33,171,2.51,.09)
 })
 if(key==='glug'||key==='gulp')return render(ctx,.354,(tone,noise)=>{
  const wet=key==='glug'
  noise(.001,.27,118,1010,1.2,.065)
  for(let i=0;i<(wet?31:13);i++){
   const at=rnd(.013,.263),f=rnd(325,2678)
   noise(at,.043,f*.44,f*2,rnd(.1,.56))
   tone(at,rnd(.009,.036),f,f*1.14,rnd(.033,.092),.04)
  }
  for(const t of wet?[.012,.126,.174]:[.07,.119]){
   noise(t,.086,118,660,1.96,.016)
   noise(t,.093,685,2530,.45,.009)
   const f=rnd(335,569)
   tone(t,.044,f,f*1.19,.17,.16)
  }
  noise(.144,.201,152,624,.78,.073)
 })
 if(key==='cap'||key==='pop')return render(ctx,key==='pop'?.18:.29,(tone,noise)=>{
  const pop=key==='pop'
  for(const t of pop?[.003,.022]:[.003,.032,.051,.073,.111,.158,.174]){
   const f=rnd(510,835)
   noise(t,.042,373,5240,rnd(.41,.84));tone(t,.046,f,f,.194,.091)
  }
  if(pop){noise(.004,.095,129,728,1.98);noise(.007,.155,987,5160,.44,.019)}
  else noise(.01,.268,135,2270,.64,.04)
 })
 if(key==='tab'||key==='pierce'||key==='slice'||key==='peel')return render(ctx,.477,(tone,noise,steel)=>{
  const tab=key==='tab',pierce=key==='pierce'
  steel(.002,tab||pierce?.94:.41,pierce?.84:1.3)
  for(const f of [617,1279,2933])tone(.005,.28,f,f*.984,.135,.15)
  if(tab||pierce){
   steel(.061,.49,.92)
   noise(.019,.438,860,tab?8530:2800,tab?.64:.31,.023)
  }else{
   for(let i=0;i<13;i++)noise(.015+i*.012,.037,1080,7100,rnd(.2,.54))
   noise(.01,.236,420,key==='peel'?2610:1230,.56,.03)
   if(key==='peel')steel(.163,.79,.91)
  }
 })
 if(key==='tear'||key==='packet'||key==='bite')return render(ctx,.425,(tone,noise)=>{
  const bite=key==='bite'
  noise(0,.28,bite?98:398,bite?1014:6280,.9,.038)
  for(let i=0;i<43;i++){
   const at=key==='tear'?i*.004:Math.random()**1.5*.31
   noise(at,rnd(.008,.042),bite?620:1600,10200,rnd(.23,.87))
   if(bite)noise(at,.029,182,rnd(530,1310),.83)
  }
  if(bite){noise(0,.045,290,4700,1.14);tone(.03,.12,208,83,.39)}
 })
}

// Frequencies are half-Hz multiples so the hum and its modulation share the
// same 2 s period. Noise rolls straight across the join by warming the filter
// with the end of the raw buffer before printing its first sample.
//      base   beating partial  noise low/high  noise level  rumble
const spectrum=[
 [50,   100.5, 350,2740,.21, .39], // Blitz
 [48,    71.5,  36, 538,1.8, .14], // Kiln
 [39.5,  40,    23, 175,.55, .44], // Galdr
 [68,   201.5, 530,3230,.19, .24], // Webb
 [54,   107.5, 368,3310,.61, .12], // Krank
 [56.5,  85,    53, 379,1.5, .17], // Wirbel
 [75,   301.5, 900,6590,.42, .2 ], // Nadel
 [36,    73,    21, 162,.77, .47]  // Rekrut
]
function drone(ctx,kind,render){
 const [f,h,lo,hi,air,bass]=spectrum[kind]
 return render(ctx,2,(_tone,_noise,_steel,out)=>{
  const size=out.length,step=2*tau/size
  const a=1-Math.exp(-step*lo),b=1-Math.exp(-step*hi)
  let fast=0,slow=0
  for(let i=0;i<size;i++)out[i]=Math.random()*2-1
  for(let i=-1800;i<size;i++){
   fast+=b*(out[i<0?i+size:i]-fast)
   slow+=a*(fast-slow)
   if(i<0)continue
   const t=i*step,waver=Math.sin(t*.5)
   const resonance=Math.sin(f*t+.58*waver)+.34*Math.sin(2*f*t)+.39*Math.sin(h*t-.71*waver)
   const rasp=kind===3?.49*Math.sin(13*t):kind===6?.39*Math.sin(26*t):.12*Math.sin(3.5*t)
   out[i]=bass*resonance*(.81+.13*waver+rasp*.55)+(fast-slow)*air*(.82-.18*waver+rasp)
  }
 })
}

function surge(ctx,kind,render){
 return render(ctx,1.13,(tone,noise)=>{
  if(kind===0||kind===6){
   const pins=kind===6
   for(let i=0;i<(pins?71:21);i++){
    const t=Math.random()**1.48*(pins?.87:.22)
    noise(t,rnd(.01,.062),437,9860,rnd(.22,.94))
    if(pins)noise(t,.071,1860,4680,.24)
   }
   noise(0,.34,28,264,3.04)
  }else if(kind===3){
   // A breath gathering and dispersing in the suspended mist.
   noise(0,.93,167,1280,.88,.24)
   noise(.16,.69,730,2720,.29,.17)
  }else if(kind===1){
   noise(0,1.09,42,845,1.67,.19)
   noise(.05,.917,388,3167,.32,.11)
   for(let i=0;i<18;i++)noise(rnd(.02,.86),rnd(.012,.041),714,7430,rnd(.12,.49))
  }else if(kind===4){
   noise(0,1.02,319,5280,.41,.13)
   for(let i=0;i<21;i++){
    const f=rnd(158,792),t=rnd(.01,.77)
    noise(t,.095,f*.62,f*2.1,rnd(.69,1.83))
    noise(t,.149,261,2303,.49)
   }
  }else if(kind===5){
   noise(0,1.1,106,802,1.6,.23)
   noise(.02,.79,673,1517,.51,.14)
   noise(0,1.1,96,308,1.71,.26)
  }else{
   const drum=kind===7
   noise(0,1.12,25,397,1.56,drum?.035:.22)
   noise(.003,.89,39,drum?159:292,3.67,drum?.005:.171)
   for(let i=0;i<13;i++){
    const at=rnd(.11,.77)
    noise(at,.154,51,rnd(170,698),rnd(.44,1.26))
    noise(at,.084,182,3763,rnd(.16,.39))
   }
  }
 })
}
// Continuous draft through the logs. The low turbulence, open flame and
// faint top end fluctuate on different time scales. Small resin spits are
// baked in. The louder fractures are one-shots with independent positions.
function hearth(ctx,render){
 return render(ctx,9.6,(_tone,noise,_steel,out)=>{
  let low=0,mid=0,high=0,last=0,warm=0,lick=0,air=0
  for(let i=0;i<out.length;i++){
   const w=rnd(-1,1)
   low+=.011*(w-low)
   mid+=.065*(w-mid)
   high+=.51*(w-high)
   // Two cascaded filters on the body remove the thin edge of white noise.
   last+=.073*(mid-last)
   if(!(i%72)){
    warm+=.011*(rnd(-1,1)-warm)
    lick+=.14*(rnd(-1,1)-lick)
    air+=.61*(rnd(-1,1)-air)
   }
   out[i]=(last-low)*(.71+warm*1.24+lick*.4)+(high-mid)*(.039+.013*air+.023*lick)
  }
  for(let n=0;n<75;n++){
   const at=rnd(.02,9.51),size=rnd(.065,.24)
   for(let i=0;i<(n%3?3:10);i++){
    const t=at+rnd(0,.073)
    noise(t,rnd(.003,.016),rnd(680,1930),rnd(2850,7850),size*rnd(.19,.75),.0002)
    noise(t,rnd(.014,.038),190,1470,size*rnd(.19,.66))
   }
   if(n%6===0)noise(at,rnd(.18,.43),264,1690,.093,.037)
  }
 },.14)
}
function splitWood(ctx,id,render){
 const size=(id+1)/4
 return render(ctx,.61,(_tone,noise)=>{
  const at=.028
  noise(0,.087,125,895,.37,.02)
  noise(at,.024,870,6970,.56,.00022)
  noise(at,.068,340,2280,1.22,.0003)
  noise(at+.002,.09+.06*size,89,625,1.38,.002)
  for(let i=0;i<6+id*2;i++){
   const t=at+.01+Math.random()**2*(.11+size*.26)
   noise(t,rnd(.007,.035),850,6550,rnd(.08,.41),.00034)
   noise(t,rnd(.013,.067),136,1670,rnd(.11,.64),.001)
  }
  if(id===3)noise(.065,.5,190,1365,.86,.07)
 })
}
// A distant engine passes over the supply flare. Broad, pulsing noise
// carries the movement, with no thunderclap or alarm-like pitch sweep.
function flyover(ctx,render){
 return render(ctx,5.8,(_tone,noise,_steel,out)=>{
  noise(.01,5.78,27,197,2.18,1.84)
  noise(.38,5.31,121,594,1.12,1.69)
  noise(.64,4.93,590,1690,.243,1.85)
  let phase=0,a=0
  for(let i=0;i<out.length;i++){
   const u=i/out.length
   phase+=tau*(19.63-2.56*u)*5.8/out.length
   a+=.047*(out[i]-a)
   out[i]=(a+.28*out[i])*(.89+.12*Math.sin(phase)+.04*Math.sin(phase*2.04))
  }
 })
}
export function fieldClip(ctx,key,render){
 if(key==='flyover')return flyover(ctx,render)
 if(key==='hearth')return hearth(ctx,render)
 if(key.startsWith('ember:'))return splitWood(ctx,Number(key.slice(6)),render)
 if(key.startsWith('report:'))return discharge(ctx,key.slice(7,-1),render)
 if(key.startsWith('drone:'))return drone(ctx,Number(key.slice(6)),render)
 if(key.startsWith('surge:'))return surge(ctx,Number(key.slice(6)),render)
 if(key==='crack'||key==='chip'||key==='ricochet'||key==='flesh')return hit(ctx,key,render)
 return handling(ctx,key,render)
}
