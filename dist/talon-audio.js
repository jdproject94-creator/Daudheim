// One decoded buffer, with offsets and lengths in ms from art/talon-mix.py.
// Baked pressure, action and room reflections keep a burst at two voices per shot.
export const takes={
 field:[[0,325],[1320,325],[2640,325],[3300,325]],
 room:[[330,325],[1650,325],[2970,325],[3630,325]],
 fieldFirst:[[660,325],[1980,325]],
 roomFirst:[[990,325],[2310,325]],
 equip:[[3960,341]],
 pull:[[4306,285],[7287,285],[10268,285]],
 lock:[[4596,315],[7577,315],[10558,315]],
 release:[[4916,144],[7897,144],[10878,144]],
 out:[[5065,641],[8046,641],[11027,641]],
 in:[[5711,184],[8692,184],[11673,184]],
 seat:[[5900,468],[8881,468],[11862,468]],
 slap:[[6373,213],[9354,213],[12335,213]],
 bolt:[[6591,403],[9572,403],[12553,403]],
 settle:[[6999,283],[9980,283],[12961,283]],
 stone:[[13249,393],[14046,393]],
 wood:[[13647,262],[14444,262]],
 mud:[[13914,127],[14711,127]]
}
const levels={equip:.16,pull:.152,lock:.162,release:.13,out:.136,in:.124,seat:.207,slap:.287,bolt:.217,settle:.102}
const brass={stone:.073,wood:.05,mud:.03}

export async function loadTalon(ctx,bank,play){
 const response=await fetch(new URL('./talon.wav'+new URL(import.meta.url).search,import.meta.url))
 if(!response.ok)throw Error('SP-Talon audio '+response.status)
 const strip=await ctx.decodeAudioData(await response.arrayBuffer())
 for(const cuts of Object.values(takes))for(const [at,ms] of cuts){
  if((at+ms)*strip.sampleRate/1000>strip.length+1)throw Error('Truncated SP-Talon audio')
 }
 bank.set('talon',strip)
 const active=new Set(),previous=Object.create(null)
 let localLast=-Infinity,remoteLast=new WeakMap()
 function stop(){
  for(const take of active)take.fade()
  active.clear()
  localLast=-Infinity
  remoteLast=new WeakMap()
 }
 function sound(id,level,pitch,pan,point,delay=0){
  const cuts=takes[id]
  const index=previous[id]===undefined?Math.floor(Math.random()*cuts.length):
   (previous[id]+1+Math.floor(Math.random()*(cuts.length-1)))%cuts.length
  previous[id]=index
  const [at,ms]=cuts[index]
  const take={at:at/1000,duration:ms/1000,ended:()=>active.delete(take)}
  take.fade=play('talon',level,pitch,pan,false,0,point,false,false,delay,take)
  if(!take.fade)return false
  active.add(take)
  return true
 }
 function cue(id,{indoor=false,surface='mud',point=null,actor=point,level=1,pitch=1,pan=0,rate=1,delay=0}={}){
  if(id!=='shot'){
   if(!Object.hasOwn(levels,id))return false
   return sound(id,level*levels[id],pitch*rate*(.99+Math.random()*.02),pan,point,delay)
  }
  const now=ctx.currentTime,last=point?(remoteLast.get(actor)??-Infinity):localLast
  const first=now>=last+2.2
  const report=(indoor?'room':'field')+(first?'First':'')
  if(!sound(report,level*(first?.805:.72),pitch*(.985+Math.random()*.03),pan,point))return false
  if(point){
   remoteLast.set(actor,now)
  }else{
   localLast=now
   // Schedule the ejection on the audio clock. No timers survive pause or unequip.
   const bed=surface==='wood'?'wood':surface==='stone'||surface==='metal'||surface==='gravel'?'stone':'mud'
   const damp=surface==='powder'||surface==='water'?.4:1
   sound(bed,level*brass[bed]*damp,.96+Math.random()*.1,.34+Math.random()*.16,null,.27+Math.random()*.095)
  }
  return true
 }
 return {cue,stop}
}
