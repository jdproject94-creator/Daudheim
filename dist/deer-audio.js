// Trimmed mono 48 kHz recordings. Let the world mixer do the positioning,
// obstruction, filtering and falloff for each individual sound.
const takes={
 alarm:[[0,.625],[.65,.723],[1.398,.595]],
 step:[[2.018,.381],[2.424,.484],[2.933,.468],[3.426,.541]],
 breath:[[3.992,.718],[4.735,.716]],call:[[5.476,3.589]],
 bite:[[9.09,1.077],[10.192,.503],[10.72,.869]]
}
const levels={alarm:.33,step:.21,breath:.095,call:.37,bite:.158}
const ranges={alarm:42,step:26,breath:10,call:86,bite:13}
export async function loadDeer(ctx,bank,play){
 const response=await fetch(new URL('./deer.wav',import.meta.url))
 if(!response.ok)throw Error('Deer audio '+response.status)
 const strip=await ctx.decodeAudioData(await response.arrayBuffer())
 bank.set('deer',strip)
 const current=new Set(),next={}
 function stop(actor=null,voiceOnly=false){
  for(const v of current)if((!actor||v.actor===actor)&&(!voiceOnly||v.id!=='step')){
   v.fade();current.delete(v)
  }
 }
 function cue(id,actor,listener,intensity=1){
  let volume=levels[id]*intensity
  if(actor){
   if(!listener)return
   const distance=Math.hypot(actor.x-listener.position.x,actor.z-listener.position.z)
   volume*=Math.min(1,(1-distance/ranges[id])*2)
   if(volume<=.001)return
  }
  if(id!=='step')stop(actor,true)
  const rows=takes[id],index=next[id]||0,[at,duration]=rows[index]
  next[id]=(index+1)%rows.length
  const v={id,actor,at,duration,ended:()=>current.delete(v)}
  const pitch=(id==='step'?.88:1)*(.951+Math.random()*.093)
  v.fade=play('deer',volume,pitch,0,false,0,actor,false,false,0,v)
  if(v.fade)current.add(v)
 }
 return {cue,stop}
}
