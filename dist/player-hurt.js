// Start and length in milliseconds in the mono player-hurt.wav strip.
// Rows 0–5: general injuries (three intensities per voice), 6–7: impacts.
// Rows 8–11: gunshot reactions (ordinary and severe per voice).
const takes=[
 [[0,528],[552,486],[1062,439]],
 [[1525,490],[2039,390],[2453,454]],
 [[2931,529],[3484,540],[4048,631]],
 [[4703,336],[5063,429],[5516,356]],
 [[5896,346],[6266,377],[6667,215]],
 [[6906,324],[7254,326],[7604,319]],
 [[7947,121],[8092,112],[8228,164]],
 [[8416,199],[8639,167],[8830,205]],
 [[9059,376],[9459,361],[9844,339]],
 [[10207,395],[10626,440],[11090,456]],
 [[11570,385],[11979,438],[12441,380]],
 [[12845,446],[13315,455],[13794,308]]
]
const [lastStart,lastDuration]=takes.at(-1).at(-1)
const stripSeconds=(lastStart+lastDuration+24)/1000
const key='playerHurt'
const voiceGain=[.17,.235,.295]
const noop=()=>{}

export function playerHurt(bank,play){
 const bags=takes.map(()=>[]),previous=[]
 let loading,stop,lastShot=false,impactAt=0,freeAt=0,nextVoice=0,nextExposure=0,nextStrain=0
 async function load(ctx){
  const url=new URL('./player-hurt.wav',import.meta.url)
  url.search=new URL(import.meta.url).search
  const r=await fetch(url)
  if(!r.ok)throw Error('Player reactions unavailable')
  const strip=await ctx.decodeAudioData(await r.arrayBuffer())
  if(strip.numberOfChannels!==1||Math.abs(strip.duration-stripSeconds)>.002)
   throw Error('Invalid player reactions')
  bank.set(key,strip)
 }
 function prime(ctx){
  if(!ctx?.decodeAudioData||bank.has(key))return
  return loading??=load(ctx).catch(()=>{loading=null}) // Keep impact feedback offline.
 }
 function draw(group){
  const bag=bags[group]
  if(!bag.length){
   bag.push(0,1,2)
   for(let i=2;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    const a=bag[i];bag[i]=bag[j];bag[j]=a
   }
   if(bag[2]===previous[group])bag.reverse()
  }
  previous[group]=bag.pop()
  const [at,length]=takes[group][previous[group]]
  return {at:at/1000,duration:length/1000,ended:noop}
 }
 function reset(){
  stop?.();stop=null;lastShot=false
  impactAt=freeAt=nextVoice=nextExposure=nextStrain=0
 }
 function hit(now,p,damage,kind){
  if(!(damage>0))return
  const shot=kind==='shot',strain=kind==='strain',exposure=kind==='exposure'
  const heavy=damage>=20||p?.hp===0||(p?.hp<=20&&damage>=10)
  const intensity=heavy?2:damage>=9?1:0
  const ready=bank.has(key)
  // The transient follows the hit, even while a previous cry is audible.
  if(!strain&&!exposure&&now>=impactAt){
   impactAt=now+.15
   if(ready)play(key,heavy?.46:shot?.41:.31,.96+Math.random()*.08,0,false,0,null,false,false,0,draw(shot||heavy?7:6))
   else play('hurt',.32,1,0,false,.15)
  }
  if(!ready||strain&&now<nextStrain||exposure&&now<nextExposure)return
  // A bullet can cut off a quieter reaction. A burst still gets one cry.
  if(shot&&!lastShot){
   if(now<freeAt)stop?.()
  }else if(now<freeAt||now<nextVoice)return
  lastShot=shot
  const female=p?.identity?.gender===1
  const severe=heavy||damage>=16
  const group=shot?(female?10:8)+(severe?1:0):(female?3:0)+intensity
  const take=draw(group)
  const delay=shot?.085:strain||exposure?0:.032
  const level=shot?(severe?.325:.275):strain?.11:voiceGain[intensity]
  stop=play(key,level,1,0,false,0,null,false,false,delay,take)
  freeAt=now+delay+take.duration+.11
  nextVoice=now+(shot?1.5:1.05)+Math.random()*.36
  if(exposure)nextExposure=now+3.7
  if(strain)nextStrain=now+18
 }
 return {prime,hit,reset}
}
