import {bootContact} from './boot-contact.js'
import {loadWard,wardPlayback} from './ward-audio.js'
import {loadSmoking} from './smoking-audio.js'
import {gjallarhorn} from './gjallarhorn.js'
import {ventX,ventZ,ventSlope} from './ash-wind.js'
import {playerHurt} from './player-hurt.js'
import {loadBlitz,thunderStrike,loadWunders,wunderRange,wunderGain} from './wunder-audio.js'
import {wunderNames} from './wunder-names.js'
// Daudheim • original procedural audio. Reuse short PCM clips so even a
// sustained burst creates only a single source and a gain node per shot.
import {call} from './calls.js'
import {foley} from './foley.js'
import {kbpAudio} from './kbp-audio.js'
import {playTalonReload,talonDuration} from './talon-cycle.js'
import {inTor} from './sector.js'
import {inNiflheim,inMuspelheim} from './biomes.js'
import {nearFire} from './records.js'
import {makePlaylist} from './music.js'
import {muninnReceiver} from './muninn-receiver.js'
import {loadCoffee,coffeePan} from './coffee-audio.js'
import {loadMeals,mealPan} from './meal-audio.js'
import {loadCanteen} from './canteen-audio.js'
import {reports,eating,fieldClip} from './field-audio.js'
const stkLevels={reach:.034,pouch:.098,release:.19,scrape:.106,seat:.235,slap:.22,pull:.22,snap:.26}
const TAU=Math.PI*2, SR=24000
const unit=x=>Math.max(0,Math.min(1,x))
const rand=(a,b)=>a+Math.random()*(b-a)
// Tin wire alarms are local camp Foley, not a map-wide warning.
// Retain the close rattle, ease its tail all the way to silence at 30 m.
export const tinAlarmRange=30
export function tinAlarmGain(distance){
 const tail=unit((tinAlarmRange-distance)/(tinAlarmRange-4))
 return tail*tail*(3-2*tail)
}
function printClip(ctx,length,render,overlap=0){
 const size=Math.ceil(SR*length),seam=Math.round(SR*overlap)
 const buf=ctx.createBuffer(1,size,SR)
 const out=seam?new Float32Array(size+seam):buf.getChannelData(0)
 // Exponential pitch slide, with an optional second harmonic for metal.
 function tone(at,dur,f0,f1,amp,bright=0,rise=.0015){
  const start=Math.floor(at*SR),n=Math.min(out.length-start,Math.floor(dur*SR))
  let phase=0,f=f0*TAU/SR,ratio=Math.pow(f1/f0,1/n)
  for(let i=0;i<n;i++){
   const a=i/n,s=Math.sin(phase)
   out[start+i]+=amp*unit(i/(rise*SR))*(1-a)**3*(s+bright*Math.sin(phase*2.01))
   phase+=f;f*=ratio
  }
 }
 // Filtered noise bands for the cloth, action, discharge and ground layers.
 function noise(at,dur,lo,hi,amp,rise=.0005){
  const start=Math.floor(at*SR),n=Math.min(out.length-start,Math.floor(dur*SR))
  const a=1-Math.exp(-TAU*lo/SR),b=1-Math.exp(-TAU*hi/SR)
  // Cascaded poles keep the air out of low impacts. A single lowpass
  // leaked enough high end to give mud, wood and cloth the same white hiss.
  let slow=0,fast=0,mid=0,low=0
  const weight=amp*(1.62-.62*b)
  for(let i=0;i<n;i++){
   fast+=b*(Math.random()*2-1-fast)
   mid+=b*(fast-mid);low+=b*(mid-low)
   slow+=a*(low-slow)
   out[start+i]+=weight*unit(i/(rise*SR))*(1-i/n)**2*(low-slow)
  }
 }
 function steel(t,a,p=1){
  noise(t,.014,1360,9500,a*.93);noise(t+.001,.043,380,3420,a*1.04)
  noise(t+.005,.072,119,941,1.32*a)
  for(const [f,g,d] of [[456,.24,.063],[924,.15,.033],[1841,.14,.047],[3422,.052,.074]]){
   tone(t+.001,d,f*p,f*p,g*a,.04,.0004)
  }
  noise(t+.012,.019,1730,6200,a*.32)
 }
 render(tone,noise,steel,out)
 // For continuous noise, print past the end and carry that continuation
 // into the beginning of the loop, with equal power across the join.
 for(let i=0;i<seam;i++){
  const a=i/seam*TAU*.25
  out[i]=out[i]*Math.sin(a)+out[i+size]*Math.cos(a)
 }
 // Gentle peak control without spending a compressor node per source.
 let peak=.001
 for(let i=0;i<size;i++)peak=Math.max(peak,Math.abs(out[i]))
 const gain=1.34/peak
 for(let i=0;i<size;i++){
  const s=out[i]*gain
  out[i]=s/(.91+Math.abs(s)*.37)
 }
 if(seam)buf.getChannelData(0).set(out.subarray(0,size))
 return buf
}

// Sampled guns have their own loading banks. Prepare their synthesized
// fallbacks too, without overwriting any successfully decoded recordings.
export const combatClips=[
 ...[...new Set([...Object.values(reports).map(r=>r[0]),'bastion'])].filter(k=>k!=='stk')
  .flatMap(f=>[0,1,2].map(i=>'report:'+f+i)),
 ...['reach','release','seat','pull','snap','pouch'].map(k=>'mechanism-'+k),
 ...['lift','down','open','shut','wind','slap','shell','hull'].map(k=>'action-'+k),
 ...['wood','stone','gravel','grit','pine','mud'].flatMap(kind=>[0,1,2,3].map(i=>'boot:'+kind+i)),
 'ready','clip','reload','empty','drawKnife','bladeWall','slash','lunge','stab','bowDraw','loose','nock',
 'flesh','hurt','death','strap','boltDrop','click',
 'lungeInhale',
 'pound','smash','val','pm','horn','tinAlarm','luchs','meshPacket','flyover','gateRoll'
]
function clip(ctx,key){
 // Two short filtered RF-static tails follow the cover and reveal. They
 // are electronic UI feedback, not spatial world sounds or a music cue.
 if(key==='viewSignalIn'||key==='viewSignalOut'){
  const reveal=key==='viewSignalOut'
  return printClip(ctx,reveal?.198:.145,(tone,noise)=>{
   // Narrow-band electrical noise, a short dropout, then receiver lock.
   if(!reveal){
    noise(0,.085,330,4900,.78,.005)
    noise(.012,.037,1600,8500,.71,.001)
    noise(.048,.058,180,1540,.53,.004)
    tone(.043,.045,890,392,.098,.13,.002)
    noise(.091,.048,750,5700,.48,.004)
   }else{
    noise(0,.063,380,5200,.65,.004)
    noise(.014,.036,1900,7400,.62,.001)
    tone(.058,.044,510,1320,.11,.08,.003)
    noise(.074,.028,850,5700,.43,.002)
    noise(.103,.086,310,2700,.26,.008)
   }
  })
 }

 if(key==='loose')return printClip(ctx,.52,(tone,noise)=>{
  noise(0,.042,340,6900,.63);noise(.014,.155,111,1500,1.34)
  tone(.004,.233,202,96,.21,.39);tone(.01,.113,539,254,.11)
  noise(.028,.46,725,3700,.29,.02)
 })
 if(key==='nock')return printClip(ctx,.92,(tone,noise)=>{
  noise(.06,.47,280,2580,.67,.071);noise(.48,.064,440,6100,.53);tone(.485,.091,514,325,.19)
 })
 if(key==='bowDraw')return printClip(ctx,.69,(tone,noise)=>{
  noise(.01,.64,317,2600,.25,.11)
  for(let j=0;j<7;j++)noise(.09*j,.11,246+j*69,790+j*82,.69,.024)
 })
 if(key==='lungeInhale')return printClip(ctx,.41,(_,noise)=>{
  // A short, frayed intake of air before the teeth part.
  noise(0,.34,228,1610,.82,.18)
  noise(.032,.3,1090,5580,.47,.14)
  noise(.12,.28,181,760,.63,.09)
 })
 if(key==='meshPacket')return printClip(ctx,.43,(tone,noise)=>{
  noise(0,.113,910,4140,.23);noise(.075,.321,1670,2420,.103)
  tone(.055,.148,1982,1962,.042);noise(.32,.083,200,2890,.16)
 })
 // Dry, short backup for devices that have not decoded the field bank yet.
 if(key==='tinAlarm')return printClip(ctx,.85,(tone,noise)=>{
  for(const t of [0,.043,.112,.159,.267,.421,.635]){
   const weight=.9-t,f=rand(470,726)
   noise(t,.063,440,6300,.32*weight)
   for(const partial of [1,1.72,2.45,4.1])tone(t,.19,f*partial,f*partial*.94,.13*weight)
  }
 })
 if(key==='luchs')return printClip(ctx,1.52,(tone,noise,steel,out)=>{
  noise(0,3.6,176,1680,.24,.18)
  for(let i=0;i<out.length;i++){
   const t=i/SR,phase=t*TAU*144+2.2*Math.sin(12*t)
   out[i]=(out[i]+.058*Math.sin(phase)+.024*Math.sin(phase*1.96)+.006*Math.sin(phase*4.041))*Math.min(1,t*7,(1.52-t)*5)
  }
 })
 if(key.startsWith('voiceStone')||key==='lostChild'){
  const child=key==='lostChild',j=child?0:Number(key.slice(10))%7,fund=[98,123,146,164,196,221,247][j]
  // Formants are different from pitch. Shape the harmonics of a glottal
  // pulse around three resonances and detune each singer independently.
  return printClip(ctx,child?4.21:3.97,(tone,noise,steel,out)=>{
   let phase=0
   const g=(x,mu,s)=>Math.exp(-((x-mu)**2)/(s*s))
   for(let i=0;i<out.length;i++){
    const t=i/SR,u=child?(t%1.42):t
    const vibrato=Math.sin((29+j*1.63)*t+j)
    const f=child?412+145*Math.sin(2.99*Math.min(1.47,u))+.19*15*vibrato+10*Math.sin(42*t):fund*(1+.007*vibrato+.003*Math.sin(3*t+j))
    const env=child?unit(u*6)*unit((1.15-u)*2.27)*(1-t*.13):unit(t*1.57)*unit((3.97-t)*1.13)*(.84+.09*Math.sin(4*t+j))
    phase+=TAU*f/SR
    let y=0
    for(let k=1;k<=9;k++){
     const a=k*f,weight=child?g(a,902+151*Math.sin(u*4),321)+.79*g(a,1670,391)+.39*g(a,3260,447):
      g(a,250+j*21,135)+.21*g(a,970+67*j,176)+.117*g(a,1980+83*j,240)
     y+=Math.sin(phase*k)*(.4/k+weight/Math.sqrt(k))
    }
    out[i]=(y+rand(-.023,.023))*env
   }
  })
 }
 const take=foley(ctx,key,printClip)||call(ctx,key,printClip)
 if(take)return take
 // Two related drones made from integer cycles in an eight-second loop.
 // A 1/4 Hz difference in the bass gives the same four-second breath as
 // the corona. The upper partials become audible within arm's reach.
 if(key==='obelisk' || key==='obelisk-air'){
  const high=key==='obelisk-air'
  return printClip(ctx,8,(_tone,_noise,_steel,out)=>{
   const {sin,cos}=Math
   for(let i=0;i<out.length;i++){
    const t=TAU*i/out.length
    if(high){
     const shimmer=sin(3*t)*.71+sin(5*t)*.32
     out[i]=(.69+.23*sin(2*t)+.08*cos(7*t))*
      (sin(t*1736+shimmer)+.52*cos(t*1757-shimmer)+.41*sin(t*2593+2*shimmer)+.138*cos(5217*t))
    }else{
     const tide=sin(t*2)*.21
     out[i]=sin(432*t)+.397*sin(434*t-.97)+.45*sin(648*t+tide)+.385*sin(864*t-tide)+.19*cos(1297*t)
    }
   }
  })
 }

 const field=fieldClip(ctx,key,printClip)
 if(field)return field
 if(/^(shallows|wade|stroke)[01]$/.test(key)){
  const shallow=key.startsWith('shallows'),swim=key.startsWith('stroke')
  return printClip(ctx,swim?1.15:.87,(_,noise)=>{
   const reach=swim?.86:shallow?.37:.57
   noise(.003,swim?.56:.23,66,swim?380:480,1.68,swim?.11:.032)
   noise(.04,swim?.49:.26,560,2190,.57,swim?.045:.027)
   if(swim)noise(.32,.69,61,570,1.28,.12)
   for(let i=0;i<7;i++){
    const at=rand(0,reach*.8)
    noise(at,rand(.14,.47),90,rand(620,2100),rand(.26,.52),.06)
   }
   for(let i=0;i<(shallow?45:110);i++){
    const t=.007+Math.random()**1.34*reach,f=380+Math.random()**2*1650
    noise(t,rand(.034,.128),f*.7,f*1.87,rand(.04,.18),.009)
   }
  })
 }
 if(key==='eaves')return printClip(ctx,2.07,(tone,noise)=>{
  for(let i=0;i<35;i++){
   const t=rand(0,1.82),v=rand(.16,.61)
   noise(t,.046,640,5100,v,.0018)
   noise(t,rand(.065,.14),138,rand(481,1345),v*1.2,.002)
  }
 })
 if(key==='canopy')return printClip(ctx,3.7,(tone,noise)=>{
  noise(.01,3.68,115,613,.95,.76)
  noise(.24,2.97,731,3246,.61,.62)
  for(let n=0;n<42;n++)noise(rand(.24,2.94),rand(.16,.65),rand(310,1800),5840,rand(.05,.28),.047)
 })
 // Sling webbing slides first, then a loose buckle settles against cloth.
 if(key==='coverShift')return printClip(ctx,.24,(tone,noise)=>{
  noise(0,.22,260,1450,.52,.038)
  noise(.027,.14,890,2900,.17,.023)
  for(const [at,level,hz] of [[.042,1,1120],[.065,.61,1430],[.107,.32,980]]){
   noise(at,.029,570,3760,.45*level,.003)
   tone(at,.032,hz,hz*.96,.089*level,0,.002)
   tone(at+.002,.019,hz*1.57,hz*1.51,.037*level,0,.002)
  }
 })
 if(key==='cloth'||key==='rustle')return printClip(ctx,key==='cloth'?.73:1.69,(tone,noise)=>{
  const outside=key==='rustle'
  for(let i=0;i<(outside?4:2);i++){
   const a=i*(outside?.323:.19)
   noise(a,.53,110,1580,.92,.095)
   noise(a+.04,.39,1460,5100,.34,.12)
   if(outside){
    for(let j=0;j<16;j++)noise(a+rand(.07,.29),rand(.014,.09),550,6100,rand(.12,.48))
    tone(a+.13,.38,128,48,.26)
   }
  }
 })
 // Iron latch, staggered wheel joints and the timber against its stop.
 if(key==='hallSlide'||key==='hallReturn')return printClip(ctx,.74,(tone,noise)=>{
  noise(0,.065,490,5900,.45);tone(.003,.14,710,508,.15,.19)
  noise(.04,.67,76,685,.77,.22);noise(.1,.52,356,1900,.18,.15)
  for(const at of [.1,.22,.305,.373,.443,.526,.63]){
   noise(at,.097,78,460,.4)
   tone(at,.076,135,81,.106,.22)
  }
 })
 if(key==='hallStop'||key==='hallBump')return printClip(ctx,.47,(tone,noise)=>{
  noise(0,.118,82,987,.92);tone(.003,.285,111,63,.55,.17)
  tone(.01,.19,214,172,.145,.26);noise(.051,.076,440,3700,.33)
  tone(.054,.214,583,568,.065,.04)
 })
 if(key==='creak')return printClip(ctx,.85,(tone,noise)=>{
  // Grain slips in little groups as the weight shifts in a chair.
  for(const [at,n,amp] of [[.006,8,.79],[.14,11,1],[.379,6,.47]]){
   let t=at
   for(let i=0;i<n;i++){
    noise(t,.034,256,rand(974,3420),amp*rand(.16,.6))
    const f=rand(198,223)
    tone(t,.089,f,f*.992,.14*amp,.21)
    tone(t,.042,f*2.57,f*2.57,.095*amp,.09)
    t+=rand(.006,.021)
   }
   noise(at,.29,88,697,amp,.029)
  }
  noise(.43,.392,53,344,1.46,.026)
 })
 if(key==='pound'||key==='smash')return printClip(ctx,key==='smash'?2.25:.93,(tone,noise,steel)=>{
  noise(0,.129,178,2690,1.63);noise(0,.593,39,421,3.6)
  noise(.013,.71,21,108,4.79,.01)
  for(const f of [83,121,187,245,331,409])tone(.004,.39,f,f*.986,44/f,.09)
  steel(.082,.43,.57);steel(.126,.29,.65)
  if(key!=='smash')return
  noise(.037,1.41,83,990,2.51)
  // Main break, sections landing, and falling dust.
  for(const t of [.041,.084,.172,.31,.456,.749,1.21]){
   noise(t,.085,260,7640,1.48/(1+t*2))
   noise(t,.351,52,420,3.89/(1+t))
  }
  for(let i=0;i<99;i++){
   const t=.037+Math.random()**1.9*1.79,a=1.19-.57*t,f=rand(285,2010)
   noise(t,rand(.015,.071),447,5380,a*.68)
   noise(t,.135,164,1530,a*.79)
   if(i%4===0)tone(t,.095,f,f,a*.19,.05)
  }
  noise(.22,2,120,2180,.72,.143)
 })
 if(key==='ready')return printClip(ctx,.61,(tone,noise,steel)=>{
  noise(0,.32,90,3150,.73,.065);steel(.068,.89,.69);steel(.154,.65,1.19)
  noise(.13,.17,195,3400,.83);steel(.244,1.21,.81);tone(.25,.19,257,122,.36)
 })
 if(key==='val'||key==='pm')return fieldClip(ctx,key==='pm'?'report:pistol0':'report:quiet0',printClip)
 // Sheath catch, rasp of the blade spine and a short inharmonic ring.
 if(key==='drawKnife')return printClip(ctx,.47,(tone,noise,steel)=>{
  steel(.002,.78,.83)
  noise(.018,.255,430,3400,.65,.044)
  noise(.046,.177,2210,9600,.48,.074)
  for(let i=0;i<9;i++)noise(.045+i*.012,.015,1250,7700,rand(.1,.35),.001)
  noise(.097,.159,1300,5200,.32,.026)
  tone(.158,.305,2290,2281,.036,.12)
  tone(.158,.235,3943,3937,.023)
  steel(.17,.38,1.37)
 })
 if(key==='slash'||key==='lunge'){
  const heavy=key==='lunge',s=heavy?1.17:1
  return printClip(ctx,.32*s,(tone,noise,steel,out)=>{
   // A moving air band peaks partway into the stroke. The fabric trails it.
   let air=0,body=0
   for(let i=0;i<out.length;i++){
    const x=i/out.length
    const width=.18+1.04*Math.exp(-27*(x-.28)**2)
    air+=(1-Math.exp(-width))*(Math.random()*2-1-air)
    body+=.086*(air-body)
    out[i]+=(air-body)*Math.sin(Math.PI*x)**2*(1-x)**3*5.6
   }
   noise(0,.265*s,70,heavy?510:790,heavy?2.65:1.52,.079*s)
   noise(.044*s,.16*s,1810,9950,.4,.033*s)
   noise(.114*s,.192*s,250,2480,.47,.023*s)
   if(heavy)noise(.048,.235,61,212,1.73,.031)
   steel(.162*s,.19,.76)
  })
 }
 if(key==='bladeWall')return printClip(ctx,.43,(tone,noise,steel)=>{
  steel(0,1.47,.76)
  noise(0,.069,940,8600,1.32)
  noise(0,.171,90,850,1.74)
  tone(.001,.425,2166,2153,.086,.18)
  tone(.002,.238,3850,3837,.07)
  noise(.022,.184,1080,4250,.44)
 })
 if(key.startsWith('action-'))return printClip(ctx,.29,(tone,noise,steel)=>{
  const event=key.slice(7)
  if(event==='hull'){
   steel(.002,.52,1.57);tone(.011,.12,2861,2854,.094);noise(.016,.17,560,3210,.33,.014)
  }else if(event==='shell'){
   noise(.002,.102,410,2640,.49,.022);steel(.053,.39,1.206);tone(.064,.098,245,167,.547)
  }else if(event==='wind'){
   for(let i=0;i<3;i++)steel(.034*i,.36,1.14+i*.142)
  }else if(event==='slap'){
   noise(.001,.071,126,2840,.81,.001);tone(.005,.089,208,101,.47);steel(.013,.28,.69)
  }else if(event==='shut'){
   steel(.002,1.15,.646);steel(.015,.46,1.243);tone(.007,.127,178,73,.791);noise(.007,.123,280,3240,.642)
  }else if(event==='open'){
   noise(.002,.159,467,2721,.447,.051);noise(.031,.167,341,1689,.48,.039);steel(.142,.537,.846)
  }else{
   steel(.001,.84,event==='lift'?.86:1.435);tone(.009,.061,387,198,.292)
  }
 })
 if(key.startsWith('mechanism-'))return printClip(ctx,.275,(tone,noise,steel)=>{
  switch(key){
   case 'mechanism-reach':
    noise(0,.242,390,3300,.35,.062);noise(.051,.185,205,1200,.5,.043)
    break
   case 'mechanism-release':
    steel(.002,.79,1.13);steel(.033,.69,.71)
    noise(.033,.194,320,2810,.51,.034);tone(.014,.059,259,144,.44)
    break
   case 'mechanism-pouch':
    noise(.002,.254,220,2920,.66,.058);noise(.064,.141,610,6210,.19,.014)
    tone(.074,.084,143,73,.21)
    break
   case 'mechanism-seat':
    noise(0,.063,224,2840,.821);tone(.004,.116,216,89,.682)
    steel(.003,.98,.719);steel(.024,.759,1.261);tone(.017,.117,574,569,.129)
    break
   case 'mechanism-pull':
    noise(.001,.107,390,4320,.753,.02);noise(.017,.119,151,967,1.46,.029)
    steel(.067,.63,.817);steel(.084,.471,1.314)
    break
   case 'mechanism-snap':
    noise(.001,.05,641,6400,.987);steel(.009,1.11,1.18);steel(.024,.649,.748)
    tone(.024,.124,246,106,.614);tone(.014,.146,1657,1655,.092)
    break
  }
 })
 if(key==='reload'||key==='clip')return printClip(ctx,key==='clip'?1.39:1.86,(tone,noise,steel)=>{
  const s=key==='clip'?.71:1
  noise(0,.43,460,4100,.31,.073)
  steel(.15*s,.64,1.22)
  steel(.24*s,.62,.72)
  noise(.35*s,.69*s,190,2620,.37,.13)
  noise(.91*s,.3*s,380,5300,.46,.074)
  steel(1.075*s,1,.8)
  tone(1.09*s,.14,211,111,.44)
  noise(1.37*s,.28*s,460,3850,.56,.051)
  steel(1.4*s,.75,1.16);steel(1.58*s,.98,.94)
 })
 if(key==='thunder')return printClip(ctx,4.95,(tone,noise)=>{
  noise(.012,.35,412,2700,.36,.008)
  noise(0,1.74,38,470,1.47,.031)
  noise(.04,1.34,26,137,2.64,.12)
  for(let j=0;j<10;j++){
   const t=.08+.245*j+rand(0,.21), a=(1-j*.078)
   noise(t,rand(1.46,2.92),22,rand(121,235),a*2.5,.16)
   noise(t,.89,87,760,a*.32,.083)
  }
 })
 return null
}

function landscape(ctx,music,rain){
 const now=ctx.currentTime
 function wave(key,hz,target,depth){
  const osc=ctx.createOscillator(),g=ctx.createGain()
  osc.type=key;osc.frequency.value=hz;g.gain.value=depth
  osc.connect(g).connect(target);osc.start(now)
 }
 // A little distant wind covers silence during a cold load.
 const bed=ctx.createBuffer(2,SR*7,SR)
 for(let j=0;j<2;j++){
  const data=bed.getChannelData(j)
  for(let i=0;i<data.length;i++)data[i]=(Math.random()-.5)*1.6
 }
 const wind=ctx.createBufferSource(),fallback=ctx.createGain()
 fallback.connect(rain)
 wind.buffer=bed;wind.loop=true
 for(const [mode,f,q,amp,drift,speed] of [['lowpass',3950,.38,.078,511,.052],['bandpass',188,.78,.171,41,.041],['bandpass',561,.92,.029,101,.036]]){
  const filter=ctx.createBiquadFilter(),g=ctx.createGain()
  filter.type=mode;filter.frequency.value=f;filter.Q.value=q;g.gain.value=amp
  wave('sine',speed,filter.frequency,drift)
  wave('sine',speed*.57,g.gain,amp*(q>1?.9:.29))
  wind.connect(filter).connect(g).connect(fallback)
 }
 const air=ctx.createBiquadFilter(),level=ctx.createGain()
 air.type='lowpass';air.frequency.value=270;level.gain.value=.194
 wind.connect(air).connect(level).connect(music)
 // The gale passes high in the crowns, with a much slower pressure
 // sound under the eaves. The loose broad bands keep the peaks airy.
 const rush=ctx.createGain()
 rush.gain.value=0
 for(const [frequency,q,amp,drift,rate] of [[148,.64,.189,59,.061],[827,.81,.064,340,.102],[2210,.49,.019,487,.17]]){
  const filter=ctx.createBiquadFilter(),level=ctx.createGain()
  filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=q
  level.gain.value=amp
  wave('sine',rate,filter.frequency,drift)
  wave('sine',rate*.97,level.gain,.48*amp)
  wave('sine',rate*1.73,level.gain,.24*amp)
  wind.connect(filter).connect(level).connect(rush)
 }
 rush.connect(rain)
 wind.start(now)
 // Under the wind, a separate stereo layer of droplets on canvas and leaves.
 // Its prime-length period is independent of the wind and the moving filters.
 const drops=ctx.createBuffer(2,11*SR,SR)
 for(let j=0;j<2;j++){
  const data=drops.getChannelData(j)
  for(let k=0;k<1403;k++){
   const at=Math.floor(rand(0,data.length)),n=rand(180,1670)
   const amp=.021+Math.random()**5*.136,pole=rand(.085,.73)
   let air=0,body=0
   for(let i=0;i<n;i++){
    air+=pole*(rand(-1,1)-air);body+=.08*(air-body)
    data[(at+i)%data.length]+=amp*(air-body)*(1-i/n)**3
   }
  }
 }
 const drizzle=ctx.createBufferSource()
 const patter=ctx.createGain()
 drizzle.buffer=drops;drizzle.loop=true
 drizzle.connect(patter).connect(rain);drizzle.start(now)
 return [patter.gain,rush.gain,fallback.gain]
}

export function soundscape(announce=()=>{},stateChanged=()=>{},archive=false){
 let patter,gale,fallbackWind,droplets=0,windMix=0,playlist,musicLevel=.7,receiver,rainMix=.135
 let horn,ctx,bus,weather,score,world,fx,mode='menu',radio=false,gain=.82,side=1
 const bank=new Map(),live=new Set(),last=new Map()
 const ward=wardPlayback(bank,play)
 let wardReady
 function primeWard(){
  if(!ctx?.decodeAudioData)return
  return wardReady??=loadWard(ctx,bank,archive)
 }
 const ramp=(param,v,dt)=>param.setTargetAtTime(v,ctx.currentTime,dt)
 // Panners use camera space with Web Audio's listener at the origin.
 // In first person all physical-eye lean, pitch and roll still apply.
 // Overhead play instead hears from the operative, facing screen-up:
 // aiming, scenic pitch, zoom and camera pan cannot move the listener
 // or unexpectedly swap the audible left and right sides of the screen.
 const voices=new Set(),reflections=[]
 let listener,physicalCamera,overheadView,visibility,room=false,roof,wet=0,depth=0,lastUpdate=-1
 // Stable, read-only coordinates use current player travel and the actual
 // eye height, even when a contact fires between two render submissions.
 const overheadEar={
  position:{
   get x(){return currentPlayer.x},
   get y(){return physicalCamera.position.y},
   get z(){return currentPlayer.z}
  },
  rotation:{x:0,z:0,get y(){return overheadView.rotation.y}}
 }
 let shoe=0,duck=1,stressUntil=0
 let wundersReady=false
 let currentPlayer,worldLand,classify,ambience,fieldRequest,weatherFloor
 let habitatMix={}
 function trackWorld(p,t){
  const {x,z,climate:c={}}=p,tor=inTor(x,z)
  const altar=Math.hypot(x,z+80)
  const threat=p.alert>.48||p.hurt>.18
  if(threat)stressUntil=t+4
  const tension=t<stressUntil
  const near=p.inMessel||altar<24||!!p.hazard
  const danger=near||p.emission||c.cinder>.45||tension||c.storm>.27||c.rain>.65
  const region=p.inMessel?null:inNiflheim(x,z)?'drift':inMuspelheim(x,z)?'skardaz':null
  playlist?.follow(region??(danger?'messel':tor?'tor':c.light<.36?'messel':'birch'))
  const trim=p.scene?.44:tension?.61:near?.72:1
  if(duck!==trim){duck=trim;setScore(trim===1?1.7:.22)}
 }
 function setScore(seconds){
  const base=radio||mode==='audition'?0:mode==='menu'?.94:mode==='play'?.56*duck:mode==='intro'?.20:.31
  ramp(score.gain,musicLevel*base,seconds)
 }
 let nextLeaves=0,nextStorm=0,nextVoice=0,nextStep=0
 const atPoint=(radius,height=0)=>{
  const a=rand(0,TAU),o=listener.position
  return {x:o.x+Math.sin(a)*radius,y:o.y+height,z:o.z+Math.cos(a)*radius}
 }
 function position(v,first=false){
  const {point:s,panner:p,filter,level}=v,o=listener.position,r=listener.rotation
  const dx=s.x-o.x,dz=s.z-o.z,dy=(s.y??((s.root?.position?.y??s.base??o.y-1)+(s.height??1.1)*.76))-o.y
  const x=dx*Math.cos(r.y)-dz*Math.sin(r.y),z=dx*Math.sin(r.y)+dz*Math.cos(r.y)
  const y=dy*Math.cos(r.x)+z*Math.sin(r.x),roll=r.z||0
  const right=x*Math.cos(roll)+y*Math.sin(roll),up=y*Math.cos(roll)-x*Math.sin(roll),back=z*Math.cos(r.x)-dy*Math.sin(r.x)
  const set=(param,value)=>{if(first)param.value=value;else ramp(param,value,.016)}
  if(p.positionX){
   set(p.positionX,right);set(p.positionY,up);set(p.positionZ,back)
  }else if(p.setPosition)p.setPosition(right,up,back)
  else if(p.pan)set(p.pan,right/Math.max(.8,Math.hypot(right,back)))
  if(ctx.currentTime<v.check)return
  v.check=ctx.currentTime+(v.loop?.081:.155)
  const d=Math.hypot(dx,dz)
  // Skip terrain traces on distant ambience and sounds above the rooftops.
  const blocked=v.sky?room:d>1.2&&d<(v.wunder?wunderRange:56)&&visibility?.clear?.(o,s)===false
  set(filter.frequency,blocked?(v.sky?716:1370):v.softHit?2450:v.contact?Math.max(4200,18000-194*d):v.wunder?Math.max(2550,11700-165*d):Math.max(3780,12500-138*d))
  const target=v.gain*(blocked?(v.sky?.54:.43):1)*(v.tinAlarm?tinAlarmGain(d):1)
  if(v.loop)ramp(level.gain,target,.069)
  else set(level.gain,target)
 }
 function listen(player,camera,indoors=false,waterDepth=0,phys,land,surfaceAt,overheadCamera=null){
  if(!ctx||!camera?.position||!camera.rotation)return
  const previous=listener
  physicalCamera=camera
  overheadView=overheadCamera?.isOrthographicCamera&&overheadCamera.userData?.fieldOverhead&&overheadCamera.rotation&&Number.isFinite(player?.x)&&Number.isFinite(player?.z)?overheadCamera:null
  listener=overheadView?overheadEar:camera
  visibility=phys;currentPlayer=player;worldLand=land;classify=surfaceAt
  const t=ctx.currentTime
  // Immediately reorient existing tails on view changes, without
  // running the ambient clocks any more often than in first person.
  if(t-lastUpdate<.031){
   if(previous!==listener)for(const v of voices)position(v)
   return
  }
  lastUpdate=t
  if(room!==indoors){
   room=indoors
   ramp(roof.frequency,room?795:9200,.19)
   for(const {echo,level} of reflections){
    // Fade the short and long returns instead of pitch-bending a live delay.
    ramp(level.gain,(echo===room)?(room?.132:.07):0,.121)
   }
  }
  for(const v of voices)position(v)
  if(mode!=='play'||!gain)return
  horn?.update(player)
  trackWorld(player,t)
  fire(player,t)
  depth=waterDepth
  if(t>nextLeaves){
   nextLeaves=t+rand(8,17)
   if(!ambience?.forest&&!room&&habitatMix.forest>.22)play('canopy',rand(.022,.041),rand(.72,1.13),0,false,0,atPoint(rand(4,13),rand(2,6)),true)
  }
  if(wet>.18&&room&&t>nextStorm){
   nextStorm=t+rand(2.4,5.1)
   play('eaves',.064*wet,rand(.88,1.12),0,false,0,atPoint(2.1,1.9))
  }
 }
 function habitat(next){
  habitatMix=next
  const enabled=gain&&(mode==='play'||archive&&mode==='audition')
  ambience?.set(enabled?next:{},archive,!!room&&!archive)
 }
 function syncField(){
  if(!ambience)return
  habitat(habitatMix)
  // Hand off the broadband noise to the field recording independently
  // of the rain. The Pale Gale pressure and droplets keep their own paths.
  if(fallbackWind)ramp(fallbackWind,mode==='play'&&ambience.wind?0:1,.42)
  ramp(weatherFloor.gain,mode==='play'&&ambience.rain?.12:1,.42)
 }
 async function primeCrow(){
  if(!ctx?.decodeAudioData)throw Error('Audio unavailable')
  if(bank.has('takes:crow'))return
  const {loadContacts}=await import('./field-bank.js')
  await loadContacts(ctx,bank)
 }
 function primeField(){
  if(!ctx||!ctx.decodeAudioData){
   if(archive)return Promise.reject(Error('Audio unavailable'))
   return
  }
  return fieldRequest??=import('./field-bank.js').then(async({loadField,loadChatter,loadStrikes})=>{
   const impacts=loadStrikes(ctx,bank).catch(()=>console.warn('Missing material impacts'))
   // This optional recording must never hold up footsteps or the weather.
   if(!archive)loadChatter(ctx,bank).catch(error=>console.warn('Using single canopy calls',error))
   ambience=await loadField(ctx,bank,world)
   await impacts
   syncField()
   if(archive&&!ambience.complete)throw Error('Incomplete archive')
  }).catch(error=>{
   fieldRequest=null
   if(archive)throw error
   console.warn('Using fallback field sounds',error)
  })
 }
 function mix(){
  if(!ctx)return
  // An opened menu tab can play before it gets focus. Hidden gameplay
  // still pauses and goes silent.
  const hidden=globalThis.document?.hidden
  if(hidden||!gain||mode!=='play'){stopChatter();horn?.stop()}
  ramp(bus.gain,mode!=='menu'&&hidden?0:gain,.027)
  syncField()
  receiver(radio&&gain>0&&!hidden)
  setScore(radio?.015:.16)
  ramp(weather.gain,mode==='audition'?0:mode==='play'?rainMix:mode==='menu'?.51:.19,.36)
  ramp(world.gain,mode==='pause'?.19:1,.046)
 }
 let barrowBank,barrowLoad
 function primeBarrow(){
  if(!ctx?.decodeAudioData)return Promise.reject(Error('Audio unavailable'))
  return barrowLoad??=import('./barrow-audio.js').then(({loadBarrows})=>loadBarrows(ctx,bank,play))
   .then(b=>{barrowBank=b}).catch(error=>{barrowLoad=null;throw error})
 }
 function barrow(id,actor=null,rate=1,variant=actor?.variant){
  if(gain&&mode===(actor?'play':'audition'))return barrowBank?.cue(id,actor,variant,rate)
 }
 function stopBarrow(actor){barrowBank?.stop(actor)}
 let strayBank,strayLoad
 function primeStray(){
  if(!ctx?.decodeAudioData)return Promise.reject(Error('Audio unavailable'))
  return strayLoad??=import('./stray-audio.js').then(({loadStray})=>loadStray(ctx,bank,play,m=>classify?.(worldLand,m.x,m.z,currentPlayer?.climate,0,currentPlayer?.inMessel)))
   .then(b=>{strayBank=b}).catch(error=>{strayLoad=null;throw error})
 }
 function stray(id,actor=null,weight,surface){
  if(gain&&mode===(actor?'play':'audition'))strayBank?.cue(id,actor,listener,weight,surface)
 }
 function stopStray(actor){strayBank?.stop(actor)}
 let boarBank,boarLoad
 function primeBoar(){
  if(!ctx?.decodeAudioData)return Promise.reject(Error('Audio unavailable'))
  return boarLoad??=import('./boar-audio.js').then(({loadBoar})=>loadBoar(ctx,bank,play))
   .then(b=>{boarBank=b}).catch(error=>{boarLoad=null;throw error})
 }
 function boar(id,actor=null,intensity=1){
  if(!gain||mode!==(actor?'play':'audition'))return
  if(boarBank)return boarBank.cue(id,actor,listener,intensity)
  if(actor&&(id==='warn'||id==='charge'))play('boar',.32,1,0,false,0,actor)
 }
 function stopBoar(actor){boarBank?.stop(actor)}
 let deerBank,deerLoad
 function primeDeer(){
  if(!ctx?.decodeAudioData)return Promise.reject(Error('Audio unavailable'))
  return deerLoad??=import('./deer-audio.js').then(({loadDeer})=>loadDeer(ctx,bank,play))
   .then(b=>{deerBank=b}).catch(error=>{deerLoad=null;throw error})
 }
 function deer(id,actor=null,intensity=1){
  if(gain&&mode===(actor?'play':'audition'))deerBank?.cue(id,actor,listener,intensity)
 }
 function stopDeer(actor){deerBank?.stop(actor)}
 let relayLoad
 function primeRelay(){
  return relayLoad??=fetch(new URL('./tor-relay.wav',import.meta.url))
   .then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes))
   .then(buffer=>bank.set('relay',buffer)).catch(()=>{relayLoad=null})
 }
 function relay(point,level,rate){
  if(mode!=='play'||!gain||!ctx||!bank.has('relay'))return
  play('relay',level,rate,0,false,0,point)
 }
 let ventLoad
 function primeVent(){
  return ventLoad??=fetch(new URL('./vent-boom.wav',import.meta.url))
   .then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes))
   .then(buffer=>bank.set('ventBoom',buffer)).catch(()=>{ventLoad=null})
 }
 // Load the four half-second sweeps only when the sword is drawn.
 let swordLoad
 function primeSword(){
  if(!ctx?.decodeAudioData)return
  if(swordLoad)return swordLoad
  const url=new URL('./zweihander.wav',import.meta.url)
  url.search=new URL(import.meta.url).search
  swordLoad=fetch(url).then(r=>{
   if(!r.ok)throw Error('Sword sample unavailable')
   return r.arrayBuffer()
  }).then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>bank.set('greatsword',buffer))
   .catch(()=>{}) // Retain the local blade cues offline without retrying every frame.
  return swordLoad
 }
 let stormLoad
 function primeStorm(){
  if(!ctx?.decodeAudioData)return
  return stormLoad??=fetch(new URL('./storm71.wav',import.meta.url))
   .then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes))
   .then(buffer=>bank.set('stormCrack',buffer)).catch(()=>{stormLoad=null})
 }
 function primePlay(){
  if(!archive&&ctx?.decodeAudioData){
   reactions.prime(ctx)
   primeWard();primeStorm();primeVent();primeRelay();primeStK();primeTalon().catch(()=>{});primeKbp().catch(()=>{})
   primeBoar().catch(error=>console.warn('Using fallback boar sounds',error))
   primeDeer().catch(error=>console.warn('Deer audio unavailable',error))
   primeBarrow().catch(error=>console.warn('Barrow sound unavailable',error))
   primeStray().catch(error=>console.warn('Using fallback dog sounds',error))
  }
  primeField()
 }
 const reactions=playerHurt(bank,play)
 const kbp=kbpAudio(bank,play)
 function primeKbp(){return kbp.prime(ctx)}
 let talonBank,talonLoad
 function primeTalon(){
  if(!ctx?.decodeAudioData)return Promise.reject(Error('Audio unavailable'))
  return talonLoad??=import('./talon-audio.js').then(({loadTalon})=>loadTalon(ctx,bank,play))
   .then(batch=>{talonBank=batch}).catch(error=>{talonLoad=null;throw error})
 }
 function stopTalon(){talonBank?.stop()}
 const backup={pull:'pull',lock:'snap',out:'pouch',release:'release',in:'reach',seat:'seat',bolt:'snap',settle:'reach',equip:'reach'}
 function talon(name,rate=1,delay=0){
  if(!gain||mode==='pause')return
  const pan=name==='equip'?.09:-.15
  if(talonBank?.cue(name,{pan,rate,delay}))return
  const level=name==='equip'?.26:name==='slap'?.17:.1
  play(name==='slap'?'action-slap':'mechanism-'+backup[name],level,rate,pan,false,0,null,false,false,delay)
 }
 function talonReload(before,now,duration=talonDuration,empty=true){
  playTalonReload(before,now,duration,talon,empty)
 }
 let stkLoad
 function primeStK(){
  if(!ctx||!ctx.decodeAudioData)return
  return stkLoad??=import('./stk-bank.js').then(({loadStK})=>loadStK(ctx,bank)).catch(error=>{
   // A failed download keeps the procedural rifle and equipment cues available.
   console.warn('Using fallback weapon sounds',error)
   stkLoad=null
  })
 }
 // A single long synthesized sound can outlast an idle deadline. Build
 // these during deployment instead. Already played or decoded cues win.
 const doorSamples=new URLSearchParams(globalThis.location?.search).get('cells')==='0'?[]:['hallSlide','hallReturn','hallBump','hallStop']
 const clipKeys=[...combatClips,...doorSamples,'viewSignalIn','viewSignalOut','coverShift','groan','obelisk','obelisk-air','cloth','hearth','ember:1',
  'dog','boar','canopy','wade1','wade0','shallows0','shallows1','stroke0','stroke1','thunder','creature',
  'bolt','disrupt',...wunderNames.flatMap((_,i)=>['drone:'+i,'surge:'+i])]
 async function prepareClips(progress=()=>{}){
  if(!ctx||ctx.state==='closed'||archive)return progress(1)
  const queue=clipKeys.filter(key=>!bank.has(key))
  if(!queue.length)return progress(1)
  await progress(0)
  let i=0
  while(i<queue.length){
   const start=performance.now()
   do{
    if(ctx.state==='closed')return progress(1)
    const key=queue[i++]
    if(!bank.has(key))bank.set(key,clip(ctx,key))
   }while(i<queue.length&&performance.now()-start<8)
   await progress(i/queue.length)
  }
 }
 function unlock(){
  if(ctx){if(ctx.state!=='running')ctx.resume()?.catch?.(()=>{});return}
  const Context=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!Context)return
  try{
   ctx=new Context({latencyHint:'interactive'})
   // Decode the mechanical samples at unlock. Synthesized cues remain usable offline.
   if(!archive)reactions.prime(ctx)
   if(!archive&&ctx.decodeAudioData){
    loadCanteen(ctx,bank).catch(()=>{})
    loadMeals(ctx,bank).catch(()=>{})
    loadCoffee(ctx,bank).catch(()=>{})
    loadSmoking(ctx,bank).catch(()=>{})
   }
   if(!archive&&ctx.decodeAudioData)loadWunders(ctx,bank).then(()=>{wundersReady=true}).catch(()=>{})
   if(!archive&&ctx.decodeAudioData)for(const key of ['gateRoll','hazeIn','hazeOut','hazeField',...doorSamples]){
    const url=new URL('./tor-'+key+'.wav',import.meta.url)
    url.search=new URL(import.meta.url).search
    fetch(url).then(r=>{
     if(!r.ok)throw Error(key+' sample unavailable')
     return r.arrayBuffer()
    }).then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>bank.set(key,buffer))
     .catch(()=>{}) // Offline play uses the synthesized mechanical cues.
   }
   const node=(parent,gain=1)=>{
    const g=ctx.createGain();g.gain.value=gain;g.connect(parent);return g
   }
   bus=node(ctx.destination,0)
   const limiter=ctx.createDynamicsCompressor()
   limiter.threshold.value=-9;limiter.knee.value=9;limiter.ratio.value=6
   limiter.attack.value=.002;limiter.release.value=.18
   limiter.connect(bus)
   receiver=muninnReceiver(ctx,limiter)
   roof=ctx.createBiquadFilter()
   roof.type='lowpass';roof.frequency.value=9200;roof.Q.value=.51;roof.connect(limiter)
   weatherFloor=node(roof);weather=node(weatherFloor,0);score=node(limiter,0);world=node(limiter);fx=node(world)
   if(!archive)horn=gjallarhorn(ctx,roof,()=>bank.get('horn')||clip(ctx,'horn'))
   // Staggered damped reflections on each side, with short feedback tails.
   for(const early of [false,true])for(const side of [-1,1]){
    const echo=ctx.createDelay(.38),damp=ctx.createBiquadFilter()
    const pan=ctx.createStereoPanner?.()||ctx.createGain()
    if(pan.pan)pan.pan.value=side*.66
    echo.delayTime.value=early?(side<0?.019:.037):(side<0?.131:.189)
    damp.frequency.value=early?3450:1710;damp.Q.value=.55
    fx.connect(echo).connect(damp);damp.connect(node(echo,early?.33:.26))
    const level=node(world,early?0:.07)
    damp.connect(pan).connect(level)
    reflections.push({echo:early,level})
   }
   ctx.addEventListener?.('statechange',stateChanged)
   ctx.resume()?.catch?.(()=>{})
   globalThis.document?.addEventListener?.('visibilitychange',mix)
   if(archive){mix();return}
   if(mode==='play')primePlay()
   const bed=node(score)
   ;[patter,gale,fallbackWind]=landscape(ctx,bed,weather)
   patter.value=mode==='play'?droplets:1;gale.value=mode==='play'?windMix:0
   playlist=makePlaylist(ctx,score,bed,announce,mode==='menu')
   mix()
  }catch{ctx?.close?.()?.catch?.(()=>{});ctx=null}
 }
 function play(key,level,pitch=1,pan=0,ui=false,interval=0,point=null,sky=false,loop=false,delay=0,take=null){
  if(!ctx||!gain||ctx.state==='closed'||!ui&&mode==='pause'||key==='breath'||level<=.0001)return
  // No distant tin source: even the stereo-only fallback remains local.
  if(key==='tinAlarm'&&point&&(!listener||tinAlarmGain(Math.hypot(point.x-listener.position.x,point.z-listener.position.z))===0))return
  const t=ctx.currentTime
  if(interval&&t-(last.get(key)??-100)<interval)return
  // One audible warning per pack, with a quiet gap for footsteps and weapons.
  if(key==='creature'||key==='boar'||key==='dog'){
   if(t<nextVoice||t-(last.get(key)??-100)<4.25)return
   nextVoice=t+rand(2.7,3.9)
   level*=key==='creature'?.24:.33
  }else if(key==='groan')level*=.245
  else if(key==='crow')level*=.22
  else if(key==='rift')level*=.59
  else if(key.startsWith('wunderHit:'))level*=.794
  if(!bank.has(key)){
   let fallback=key.startsWith('wunderHit:')?'disrupt':key
   if(key==='hazeIn'||key==='hazeOut'||key==='hazeField')fallback='threshold'
   if(key.startsWith('report:stk'))fallback='report:rifle'+key.at(-1)
   if(key==='stk-selector')fallback='click'
   else if(key==='stk-dry')fallback='empty'
   else if(key==='stk-equip')fallback='mechanism-reach'
   else if(key.startsWith('stk-'))fallback=key==='stk-slap'?'action-slap':key==='stk-scrape'?'mechanism-release':'mechanism-'+key.slice(4)
   const b=bank.get(fallback)||clip(ctx,fallback)
   if(!b)return
   bank.set(key,b)
  }
  last.set(key,t)
  // Keep the existing warning gate and fallback synthesis RNG unchanged.
  if(key==='dog'&&point?.type==='dog'&&strayBank)return stray('bark',point)
  const source=ctx.createBufferSource(),g=ctx.createGain()
  // The material takes already include their local reflections.
  const contact=key==='flesh'||key.startsWith('strike:')
  const route=ui?bus:contact?world:fx
  source.buffer=bank.get(key);source.playbackRate.value=pitch
  source.loop=loop;g.gain.value=loop?0:level
  source.connect(g)
  let voice,panner
  if(point&&listener&&Number.isFinite(point.x)&&Number.isFinite(point.z)&&(ctx.createPanner||ctx.createStereoPanner)){
   const wunder=key.startsWith('drone:')||key.startsWith('surge:')||key.startsWith('wunderHit:')
   panner=ctx.createPanner?.()||ctx.createStereoPanner()
   if(ctx.createPanner){
    panner.panningModel=voices.size<8?'HRTF':'equalpower'
    panner.distanceModel='inverse';panner.refDistance=6
    panner.rolloffFactor=wunder?.10:sky?.14:.24
   }
   const filter=ctx.createBiquadFilter()
   filter.type='lowpass';filter.Q.value=.53
   g.connect(filter).connect(panner).connect(route)
   voice={point,panner,filter,contact,softHit:key==='flesh',level:g,gain:level,check:0,sky,loop,wunder,tinAlarm:key==='tinAlarm'}
   position(voice,true)
   voices.add(voice)
  }else if(pan&&ctx.createStereoPanner){
   panner=ctx.createStereoPanner();panner.pan.value=Math.max(-1,Math.min(1,pan))
   g.connect(panner).connect(route)
  }else g.connect(route)
  if(!loop&&live.size>=26){
   const oldest=live.values().next().value
   oldest.stop();live.delete(oldest)
  }
  if(!loop)live.add(source)
  if(mode==='audition'&&(key==='crow'||key.startsWith('sole:crow')))crowPreview.add(source)
  source.onended=()=>{
   crowPreview.delete(source)
   if(voice){voices.delete(voice);voice.filter.disconnect()}
   take?.ended()
   panner?.disconnect();source.disconnect();g.disconnect();live.delete(source)
  }
  if(take)source.start(delay?t+delay:0,take.at,take.duration)
  else if(loop&&key.startsWith('drone:'))source.start(0,((point.key||0)*.618034%1)*(source.buffer.duration||0))
  else if(key==='hearth')source.start(0,rand(0,8.8))
  else source.start(delay?t+delay:0)
  if(loop)return {source,voice,g}
  if(take||key==='gateRoll'||key==='hallSlide'||key==='hallReturn')return ()=>{
   if(!live.has(source))return
   if(voice)voices.delete(voice)
   const fade=take?.fadeSeconds
   ramp(g.gain,0,fade??(take?.009:.018))
   const release=fade?fade*5.4:take?.048:.09
   source.stop(take&&!fade?Math.min(t+take.duration,ctx.currentTime+release):ctx.currentTime+release)
  }
 }

 // Only two nearest continuous emitters are needed, independent of the
 // transient voice budget. A moving core keeps its panner and loop phase.
 // The stone is felt in the whole body, independent of head direction.
 // Its two voices stay phase locked, ramp gently on approach and fade
 // before their looping sources are stopped. The normal mix ducks both
 // while the player reads the field record.
 let resonance=null
 function quietStone(){
  if(!resonance)return
  for(const e of resonance)if(e)fade(null,e)
  resonance=null
 }
 function obelisk(proximity){
  const near=unit(proximity||0)
  if(!ctx||!gain||mode!=='play'||near<.006)return quietStone()
  if(!resonance){
   if(near<.046)return
   resonance=['obelisk','obelisk-air'].map(key=>play(key,.001,1,0,false,0,null,false,true))
  }
  const [bass,air]=resonance
  if(bass)ramp(bass.g.gain,.183*near**1.43,.113)
  if(air)ramp(air.g.gain,.055*near**4.1,.145)
 }
 const emitters=new Map()
 let nextField=0,blitzLoad
 function fade(c,e){
  emitters.delete(c)
  if(e.tails)for(const take of e.tails)take.stop()
  if(e.voice)voices.delete(e.voice)
  ramp(e.g.gain,0,.048)
  e.source.stop(ctx.currentTime+.3)
 }
 // Fire is audible before reaching the healing radius. Anchor a continuous
 // bed to the actual firepit, with cracks from individual pieces of timber.
 let hearth=null,nextHearth=0
 const embers={}
 function clearFire(){
  if(hearth)fade(null,hearth)
  hearth=null
 }
 function fire(player,t){
  if(t<nextHearth)return
  nextHearth=t+.078
  if(!nearFire(player,embers,hearth?14:13))return clearFire()
  const {x,z}=embers
  const proximity=unit((13-Math.hypot(player.x-x,player.z-z))/11)
  const strength=proximity*proximity
  if(hearth&&(hearth.at.x!==x||hearth.at.z!==z))clearFire()
  if(!hearth){
   const y=listener.position.y-1.33-(player.y||0)+.59*(player.stance||0)
   const at={x,z,y}
   hearth=play('hearth',.001,rand(.963,1.038),0,false,0,at,false,true)
   if(!hearth)return
   hearth.at=at;hearth.next=t+rand(.32,1.47)
  }
  if(hearth.voice)hearth.voice.gain=.134*strength
  else ramp(hearth.g.gain,.134*strength,.071)
  if(t>=hearth.next&&proximity>.18){
   const id=Math.floor(Math.random()*4)
   const at={x:x+rand(-.28,.28),z:z+rand(-.28,.28),y:hearth.at.y-.09}
   play('ember:'+id,rand(.076,.151)*strength,rand(.86,1.16),0,false,0,at)
   hearth.next=t+(id===3?rand(1.26,3.59):rand(.33,2.42))
  }
 }
 function clearFields(){
  clearFire();nextHearth=nextStep=0
  for(const [c,e] of emitters)fade(c,e)
  nextField=0
 }
 function field(f,t,scan){
  const c=f.core,kind=c.kind
  const near=wunderGain(f.range)*(scan?.62:1)
  const strength=near*(.33+.67*c.pulse+.32*(c.warn||0))
  if(kind===0&&!blitzLoad&&ctx.decodeAudioData)
   blitzLoad=loadBlitz(ctx,bank).catch(()=>false)
  const thunder=kind===0&&bank.has('drone:blitz')
  const key=thunder?'drone:blitz':'drone:'+kind
  // Leave space for footsteps and the detector. Keep the onset of a
  // pulsed hazard more prominent than the continuous field.
  const gain=(thunder?.19:wundersReady?.112:.059)*strength
  let e=emitters.get(c)
  if(!e||e.source.buffer!==bank.get(key)){
   // Crossfade an already audible fallback when its recording arrives.
   const previous=e
   if(previous)fade(c,previous)
   else if(f.range>wunderRange-1)return
   e=play(key,gain,rndRate(c),0,false,0,c,false,true)
   if(!e)return
   e.next=previous?.next??t+rand(.26,1.46);e.charged=previous?.charged??false
   emitters.set(c,e)
  }
  if(e.voice)e.voice.gain=gain
  else ramp(e.g.gain,gain,.069)
  if(thunder){thunderStrike(e,c,f.range,near,play);return}
  // Vented hazards announce the actual onset of danger. Continuous hazards
  // sputter irregularly, leaving clear gaps for the detector signal.
  const charged=c.pulse>.42
  if(near>.012&&(kind>=6?charged&&!e.charged:t>=e.next)){
   const burst=wundersReady?(kind>=6?.222:.162):(kind>=6?.158:.098)
   play('surge:'+kind,burst*near,rand(.91,1.08),0,false,.38,c)
   e.next=t+rand(1.8,4.87)
  }
  e.charged=charged
 }
 function rndRate(c){return .973+((c.key||0)*.0197)%.057}
 function fields(nearby,scan=false){
  if(!ctx||!listener||!gain||mode!=='play'||ctx.currentTime<nextField)return
  const t=ctx.currentTime
  nextField=t+.047
  let first,second
  for(const f of nearby){
   if(f.range>=wunderRange)continue
   if(!first||f.range<first.range){second=first;first=f}
   else if(!second||f.range<second.range)second=f
  }
  for(const [c,e] of emitters)if(c!==first?.core&&c!==second?.core)fade(c,e)
  if(first)field(first,t,scan)
  if(second)field(second,t,scan)
 }
 let take=0
 function report(family,level,pitch,pan=0,point=null){
  if(family==='stk'&&point&&listener&&Math.hypot(point.x-listener.position.x,point.z-listener.position.z)>24)family='stkfar'
  take=(take+1+(Math.random()<.5?1:0))%3
  play('report:'+family+take,level,pitch*rand(.962,1.036),pan,false,0,point)
 }
 function shot(gun='val',mounts){
  if(gun==='wardbore'&&!mounts?.muzzle&&ward.report())return
  if(gun==='pm'&&kbp.shot(mounts?.muzzle))return
  if(gun==='val'&&talonBank){
   const p=currentPlayer
   const surface=p&&classify?.(worldLand,p.x,p.z,p.climate,p.platform??0,p.inMessel,depth)
   if(talonBank.cue('shot',{indoor:room,surface:surface||(room?'wood':'mud')}))return
  }
  const [family,pitch,level]=reports[gun]||reports.val
  const muzzle=mounts?.muzzle
  if(muzzle==='tube')report('quiet',level*.76,pitch*(family==='pistol'?1.23:.94))
  else if(muzzle==='brake')report(family,level*1.08,pitch*1.06)
  else if(muzzle==='prong')report(family,level*.95,pitch*.94)
  else report(family,level,pitch)
 }
 // Coalesce a pellet cluster at its point of contact, without silencing
 // another target or the far side of the same firefight.
 const strikes=new Map()
 const levels={wood:.55,stone:.52,metal:.45,plate:.38,earth:.34,mud:.34,gravel:.39,water:.42,powder:.21,ice:.40,glass:.37,cloth:.18,flesh:.175}
 function impact(point,kind,power=1){
  if(!ctx||!point||!levels[kind])return
  const {x,y,z}=point,t=ctx.currentTime,last=strikes.get(kind)
  if(last&&t-last.t<.042&&(x-last.x)**2+(y-last.y)**2+(z-last.z)**2<2.25)return
  const i=last?(last.i+1+Math.floor(Math.random()*2))%3:Math.floor(Math.random()*3)
  const key=kind==='flesh'?'flesh':'strike:'+kind+i
  if(kind!=='flesh'&&!bank.has(key))return
  strikes.set(kind,{x,y,z,t,i})
  // Projectile flight is already simulated. Only delay the return sound.
  const ear=listener?.position
  const delay=ear?Math.hypot(x-ear.x,(y??ear.y)-ear.y,z-ear.z)/343:0
  play(key,levels[kind]*power,rand(.988,1.012),0,false,0,{x,y,z},false,false,delay)
 }
 // Rotate each gesture independently. Interrupting an action does not
 // advance takes that never played. The old cues cover a cold audio bank.
 const takes=new Map()
 const mealFallback={sleeve:'cloth',fold:'packet',rip:'tear',slide:'packet',rye:'bite',roll:'bite',rim:'tab',broth:'slice',oats:'slice',taste:'gulp',finish:'gulp'}
 const canteenFallback={grip:'cloth',loosen:'cap',tilt:'pop',sip:'glug',gulp:'glug',lower:'cloth',seal:'cap',dip:'glug'}
 const canteenPan={loosen:-.09,seal:-.09,tilt:.13}
 const coffeeFallback={grip:'cloth',pull:'tab',tilt:'glug',sip:'glug',gulp:'glug',lower:'cloth'}
 function consume(id,phase,previous=0){
  if(!eating[id])return
  const water=id==='water'||id==='refill',coffee=id==='coffee'
  const prefix=coffee?'coffee:':water?'canteen:':'meals:'
  const pan=coffee?coffeePan:water?canteenPan:mealPan
  const fallback=coffee?coffeeFallback:water?canteenFallback:mealFallback
  for(const [at,key,level,pitch=1] of eating[id]){
   if(previous>=at||phase<at)continue
   if(!fallback[key]){
    play(key,level,pitch*rand(.96,1.04),at<.5?.104:0)
    continue
   }
   const contact=prefix+key,take=takes.get(contact)||0,asset=contact+take
   if(bank.has(asset)){
    play(asset,level,rand(.988,1.012),pan[key]??0)
    takes.set(contact,1-take)
   }else play(fallback[key],level*.77,pitch)
  }
 }
 let exchange=null
 function stopChatter(){
  exchange?.()
  exchange=null
 }
 function chatter(point,level){
  if(!gain||mode!=='play'||ctx?.state!=='running'||globalThis.document?.hidden)return
  const take=bank.get('takes:chatter')
  if(!take)return crow(point,level)
  stopChatter()
  const phrase=take()
  // Use one fixed real perch for both birds. The short return and distance
  // loss come from the same outdoor effects path as the single calls.
  const stop=play('chatter',level*.56,rand(.975,1.015),0,false,0,point,true,false,0,{
   ...phrase,fadeSeconds:.063,ended(){if(exchange===stop)exchange=null}
  })
  exchange=stop
 }
 const crowPreview=new Set()
 function stopCrow(){
  for(const source of crowPreview)source.stop()
  crowPreview.clear()
 }
 function crow(point,level=.5,rate=1,alarm=false){
  if(alarm)stopChatter()
  const take=bank.get('takes:crow')
  if(!take)return play('crow',level,rate,0,false,0,point,true)
  // A quiet bird stays on its perch. Only the wildlife alarm scatters
  // voices, so nearby birds in the trees can't sound like a fleeing roost.
  const count=alarm?3:1
  for(let i=0;i<count;i++){
   const origin=point&&alarm?{x:point.x+rand(-2,2),z:point.z+rand(-2,2),
    y:(point.y??listener?.position.y??0)+1.4+i*1.3}:point
   play(take(),level*(alarm?.76-i*.093:.58),rate*(alarm?rand(.94,1.14):rand(.83,.93)),
    alarm?(i-1)*.32:0,false,0,origin,true,false,i===2?.51:i*.19)
  }
 }
 function footfall(id,level,rate,pan,point){
  const take=bank.get('takes:'+id)
  if(take)return play(take(),level*rand(.94,1.03),rate,pan,false,0,point)
  // Retain a cheap fallback while samples are in flight.
  shoe=(shoe+1+Math.floor(Math.random()*3))%4
  const kind=id==='ice'?'stone':['snow','cinder','wet'].includes(id)?'grit':id==='grass'?'pine':id==='metal'?'stone':id==='powder'||id==='dirt'?'grit':id
  const key=id==='water'?'shallows'+(shoe%2):'boot:'+kind+shoe
  play(key,level*.58,rate,pan,false,0,point)
 }
 return {
  unlock,primeWard,prepareClips,primeSword,primeStorm,primeStK,primeTalon,stopTalon,talonReload,primeKbp,stopKbp:kbp.stop,kbpReload:kbp.reload,primeField,primeCrow,primeStray,stray,stopStray,primeBoar,boar,stopBoar,primeDeer,deer,stopDeer,primeBarrow,barrow,stopBarrow,habitat,chatter,stopChatter,crow,stopCrow,listen,fields,obelisk,relay,shot,impact,consume,
  running:()=>ctx?.state==='running',
  music(v){if(Number.isFinite(v)){musicLevel=unit(v);mix()}return musicLevel},
  chooseMusic(id){playlist?.choose(id)},
  volume(v){if(Number.isFinite(v)){gain=unit(v);if(!gain){reactions.reset();clearFields();quietStone();stopStray();stopBoar()}mix()}return gain},
  weather(rain,inside,wind=0,ashfall=0,flurry=0,pale=0){
   // Patter belongs to falling water. Blowing dust has no drops.
   const taps=unit(rain*2.37)
   if(Math.abs(taps-droplets)>.005){
    droplets=taps
    if(patter&&mode==='play')ramp(patter,droplets,.44)
   }
   const gust=unit(pale)*(.62+.29*wind)*(inside?.38:1)
   if(Math.abs(gust-windMix)>.008){
    windMix=gust
    if(gale&&mode==='play')ramp(gale,windMix,.72)
   }
   wet=rain
   const next=(.086+.31*wind*(1-rain)+rain*1.02+ashfall*(.13*flurry-.07))*(inside?.44:1)
   if(Math.abs(next-rainMix)<.01)return
   rainMix=next
   if(ctx&&mode==='play')ramp(weather.gain,next,.34)
  },
  scene(m){
   // The receiver overlays a running simulation. Keep loops, tails,
   // contact triggers and positional sources alive across tab changes.
   const listening=m==='radio'
   if(listening)m='play'
   if(m===mode&&radio===listening)return
   radio=listening
   if(m===mode){mix();return}
   mode=m
   stopCrow();stopStray();stopBoar();stopTalon();kbp.stop()
   if(mode==='play'&&!archive)primePlay()
   if(patter)ramp(patter,m==='play'?droplets:1,.28)
   if(gale)ramp(gale,m==='play'?windMix:0,.31)
   if(m!=='play'){reactions.reset();clearFields()}
   if(m!=='play'&&m!=='pause')quietStone()
   if(ctx&&mode==='menu'){
    listener=physicalCamera=overheadView=currentPlayer=worldLand=classify=null;habitatMix={};depth=0;stressUntil=0;duck=1
    if(room){
     room=false;ramp(roof.frequency,9200,.22)
     for(const {echo,level} of reflections)ramp(level.gain,echo?0:.07,.12)
    }
   }
   playlist?.setMenu(mode==='menu')
   mix()
  },
  cue(key,level=.31,rate=1,pan=0,point){
   if(key.startsWith('ward:'))return ward.contact(key)
   if(key.startsWith('smoking:'))return bank.has(key)&&play(key,level,rate,pan)
   if(key==='kbp-shot')return shot('pm')
   if(key.startsWith('talon-'))return talon(key.slice(6),rate)
   if(key==='crow')return crow(point,level,rate,true)
   if(key==='flyover'&&point&&listener){
    play(key,level,rate,0,false,2,{x:point.x,z:point.z,y:listener.position.y+40},true)
   }else if(key==='click'&&point){
    const {x,y,z}=point
    play('boltDrop',level*1.32,rand(.8,1.07),pan,false,0,{x,y,z})
   }else if(key==='mg50'&&point){
    report('bastion',level,rate,pan,{x:point.x,y:point.y,z:point.z})
   }else if(key==='pm'&&point){
    // Freeze the position at discharge. The echo stays at the firing point
    // even when a shooter sprints or a patrol model is returned to its pool.
    const {x,z}=point,y=point.y??((point.root?.position?.y??point.base??0)+1.36)
    if(point.rifle==='wardbore'&&ward.report(level,rate,pan,{x,y,z}))return
    if(point.rifle==='pm'&&kbp.shot(null,level,rate,pan,{x,y,z}))return
    if(point.rifle==='val'&&talonBank?.cue('shot',{actor:point,point:{x,y,z},level,pitch:rate,pan,indoor:!!worldLand?.indoors?.(x,z)}))return
    const profile=reports[point.rifle]
    if(profile)report(profile[0],level*profile[2],rate*profile[1],pan,{x,y,z})
    else report(point.elite?'heavy':'rifle',level*1.13,rate,pan,{x,y,z})
   }else return play(key,key==='transfer'?level*.67:level,rate,pan,false,0,point)
  },
  hareStep({x,z,base},run){
   if(!ctx||!listener||!gain||mode!=='play'||!currentPlayer)return
   const d=Math.hypot(x-listener.position.x,z-listener.position.z)
   if(d>=8)return
   const surface=classify?.(worldLand,x,z,currentPlayer.climate,0,false)
   footfall(surface??'grass',(run?.047:.026)*(1-d/8),rand(1.38,1.56),0,{x,y:base+.04,z})
  },
  npcStep(actor,from,to=actor.stride){
   // The two soles plant a quarter and three quarters through a stride.
   // Use resolved travel so a stopped, blocked or newly spawned actor is silent.
   if(!(to>from)||Math.floor(from/Math.PI+.5)===Math.floor(to/Math.PI+.5))return
   if(!ctx||!listener||!gain||mode!=='play'||ctx.currentTime<nextStep)return
   const {x,z}=actor,d=Math.hypot(x-listener.position.x,z-listener.position.z)
   if(d>=14)return
   const y=(actor.root?.position?.y??actor.base??0)+.085
   const level=.14*unit((14-d)/12)*(actor.ally?.63:1)*(1-.53*(actor.duck||0))
   const surface=classify?.(worldLand,x,z,currentPlayer.climate,0,currentPlayer.inMessel,undefined,true)
   bootContact(surface??'dirt',false,false,0,0,footfall,{x,y,z,level})
   nextStep=ctx.currentTime+.04+.005*d
  },
  step(sprinting=false,waterDepth=depth,crouch=false,swimming=false,surface,landing=0){
   side*=-1
   const material=surface??(waterDepth>.012?'water':room?'wood':'dirt')
   const stroke=material==='water'&&(swimming||waterDepth>1.28)
   if(!stroke)bootContact(material,sprinting,crouch,landing,side,footfall)
   if(stroke||material==='water'&&waterDepth>.27){
    const pace=(landing?.88:crouch?.92:sprinting?1.055:1)*rand(.955,1.045)
    const weight=landing?.33+.19*landing:crouch?.087:sprinting?.374:.273
    const key=(stroke?'stroke':'wade')+(side<0?0:1)
    play(key,stroke?.157:weight*.36,pace*rand(.91,1.06),side*(stroke?.38:.22),false,stroke?.54:.16)
   }
   if(!stroke&&(landing||sprinting&&side===1))play('strap',landing?.034:.018,rand(.9,1.12),-.26,false,.28)
  },
  drawKnife(){play('drawKnife',.39,rand(.95,1.04),.16,false,.13)},
  cleave(heavy,cut=0){
   if(bank.has('greatsword')){
    // The vertical cut uses the first sweep, lower and centred.
    const overhead=!heavy&&cut===3
    const duration=.52,at=(heavy?3:overhead?0:cut)*duration
    const pan=heavy?.04:overhead?0:cut===0?-.11:.11
    play('greatsword',.83,overhead?rand(.91,.94):rand(.966,1.018),pan,false,0,null,false,false,0,{at,duration,ended(){}})
    return
   }
   play('slash',heavy?.65:.57,rand(.69,.74),.08)
   play('lunge',heavy?.61:.44,rand(.78,.85),-.09,false,0,null,false,false,.045)
  },
  slash(heavy=false){play(heavy?'lunge':'slash',heavy?.68:.54,rand(.94,1.06),.07)},
  stab(wall=false){play(wall?'bladeWall':'stab',wall?.48:.69,rand(.91,1.07))},
  // Crossings use simulation time, including handling bonuses and interruptions.
  cycleSound(id,before,now){
   const turn=id==='eiger',pitch=turn?.866:1.136
   const at=(t,key,level)=>{if(before<t&&now>=t)play(key,level,pitch*rand(.98,1.02),.21)}
   if(turn)at(.29,'action-lift',.18)
   at(turn?.383:.28,'mechanism-pull',.275)
   at(.686,'mechanism-snap',.286)
   if(turn)at(.789,'action-down',.246)
  },
  handling(profile,before,now,empty,reserve){
   if(profile.action==='stk'){
    for(const [t,name] of empty?profile.emptyCues:profile.cues){
     if(before<t&&now>=t)play('stk-'+name,stkLevels[name],rand(.962,1.028),name==='pouch'?-.34:-.115)
    }
    return
   }
   const small=['heel','drop','overhand'].includes(profile.action)
   const pitch=small?1.264:profile.action==='drum'?.738:1.116-profile.span*.081
   for(const track of (empty?[profile.emptyCues||profile.cues,profile.extra]:[profile.cues])){
    for(const [t,name] of track)if(before<t&&now>=t){
     if(name==='shell'&&t>.69&&(!empty||reserve===1))continue
     const key=['reach','release','seat','pull','snap','pouch'].includes(name)?'mechanism-':'action-'
     const level={reach:.124,pouch:.179,seat:.431,snap:.396,hull:.258,wind:.227}[name]??.31
     play(key+name,level,pitch*rand(.971,1.029),name==='pull'||name==='snap'?.197:-.124)
    }
   }
  },
  reload(gun='val'){play(gun==='pm'?'clip':'reload',.47,rand(.99,1.02),.12,false,.37)},
  reward(cash){play(cash?'reward':'pickup',cash?.27:.25,rand(.88,1.04),0,true,.1)},
  hurt(player=currentPlayer,damage=10,kind='hit'){
   if(ctx?.state==='running'&&gain&&mode==='play')reactions.hit(ctx.currentTime,player,damage,kind)
  },
  creature(distance=5,angle=0,point){play('creature',.58*unit(13/(3+distance)),rand(.78,1.13),angle,false,1.36,point)},
  pickup(item){
   if(item==='water'&&bank.has('canteen:pour0'))play('canteen:pour0',.256,rand(.98,1.03),0,true)
   else play('pickup',.24,rand(.95,1.04))
  },
  level(){play('level',.25,1,0,true)},
  ventBoom(){
   // Keep the bearing fixed to the vent as the player moves or turns.
   const point=listener?{get x(){return listener.position.x+16*ventX},get y(){return listener.position.y+16*ventSlope},get z(){return listener.position.z+16*ventZ}}:null
   if(bank.has('ventBoom'))play('ventBoom',.80,1,0,false,0,point,true)
   else play('thunder',.38,.48,0,false,0,point,true)
  },
  thunder(distant=false){
   const pan=rand(-.75,.75),az=listener?atPoint(17,11):null
   if(bank.has('stormCrack'))play('stormCrack',distant?.4:.86,rand(.84,1.05),pan,false,3.2,az,true)
   play('thunder',distant?.55:.64,rand(.59,.76),pan*.6,false,3.2,az,true,false,.25)
   play('thunder',.32,rand(.49,.58),-pan,false,0,null,true,false,1.25)
  },
  viewSignal(phase){
   if(mode!=='play'||globalThis.document?.hidden||!gain)return
   if(phase==='in'){unlock();play('viewSignalIn',.135,1,0,true)}
   if(phase==='out')play('viewSignalOut',.115,1,0,true)
  },
  click(){play('click',.094,rand(.93,1.14),0,true,.04)},
  win(){play('win',.37,1,0,true)},
  death(){play('death',.48,1,0,true)},
  empty(id){play(id==='stk47'?'stk-dry':'empty',.29,1,0,false,.12)}
 }
}
