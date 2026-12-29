import {standingIdle} from './npc-idle.js'
export const patrons=[
 ['Henrik Weiss','Trapper'],['Sina Berg','Herbalist'],['Felix Kern','Radio operator'],
 ['Konrad Voss','Scout'],['Lena Brandt','Medic'],['Anton Wolf','Cooper'],
 ['Jannik Maas','Tracker'],['Maren Fink','Forager'],['Kurt Stein','Miner'],
 ['Max Heller','Courier'],['Ralf König','Guide'],['Vera Roth','Tailor'],
 ['Lukas Hartmann','Surveyor'],['Anja Vogel','Paramedic'],['Simon Beck','Signals']
]

// The cast list needs only the display names. No tavern, face atlas or
// gait modules are loaded here until a workshop guest is actually opened.
export function guestEntries(){
 return patrons.map(([name,role],index)=>({
  id:'npc-'+name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll(' ','-'),
  name,detail:'The Eighth Horn · '+role,group:'NPCs',
  async create(){
   const [{guest},{prepareCast},{patrolSteps},clips]=await Promise.all([
    import('./raben-guests.js'),import('./identities.js'),import('./patrol-steps.js'),import('./patrol-clips.js')
   ])
   await prepareCast()
   return guest(index,0,0,0,0,parts=>standing(parts,index,patrolSteps,clips))
  }
 }))
}

export const guestWaist=-.088
export function standing({tools,uniform,torso,attachHead,staticHand,skin,brace,socket,relaxedArm},index,patrolSteps,{gaitClips,gaitPose}){
 const {root,joint,shell}=tools
 function bone(parent,name,x,y,z){
  const j=joint(parent,x,y,z)
  j.name=name
  return j
 }
 const hips=bone(root,'hips',0,.871,0)
 const arms=[],legs=[]
 torso.name='torso'
 for(const s of [-1,1]){
  {
   const hip=uniform.getObjectByName('thigh'+s)
   hips.add(hip)
   const knee=hip.getObjectByName('knee'+s),ankle=knee.getObjectByName('ankle'+s)
   legs.push({s,hip,knee,ankle})
  }
  const upper=bone(torso,'arm'+s,s*brace,socket.y,socket.z)
  const fore=bone(upper,'fore'+s,0,-relaxedArm.upper,0)
  arms.push({s,upper,fore})
  {
   const sleeve=uniform.getObjectByName('arm'+s),cuff=uniform.getObjectByName('fore'+s)
   sleeve.scale.y=relaxedArm.upper/.326
   cuff.scale.y=relaxedArm.fore/.286
   upper.add(sleeve);fore.add(cuff)
   sleeve.name=cuff.name=''
  }
  staticHand(shell,fore,skin,(x,y,z)=>[s*y,-relaxedArm.fore-z,x+.006],s>0,'loose')
 }
 hips.add(uniform.getObjectByName('trousers').children.find(o=>o.isMesh))
 const head=attachHead(torso)
 head.name='head'
 const steps=patrolSteps(hips,legs,.137,{minTrack:.1,kneelDrop:.438})
 const m={},idleSample={}
 const {sin,cos,PI}=Math
 const clips={Idle:14,...gaitClips}
 function pose(clip,t){
  if(clip==='Idle'){
   Object.assign(m,{walk:0,stride:0,duck:0,ready:0,phase:2*PI*t/clips.Idle,
    footGround:null,footStairs:null,seek:true})
  }else gaitPose(m,clip,t)
  walk(m,t)
 }
 function walk(m,t=0,amount=1){
  const breath=sin(m.phase+index*1.41),sway=sin(m.stride)*m.walk
  hips.position.x=.004*breath
  const idle=standingIdle(idleSample,m,t,index*1.41,amount)
  const roll=steps.update(m,true,idle)
  // Undo the coat's seated forward rake about the waistband. Both arms
  // can swing clear of the ribs without a cup or an invisible support.
  const pitch=steps.lean-.154+.037*m.walk+.114*m.duck
  const rhythm=sway*(1-steps.climb)+steps.swing
  torso.rotation.set(pitch,.093*rhythm-hips.rotation.y*.35,.014*rhythm-.028*steps.bank)
  if(idle){
   torso.rotation.x+=idle.mix*(.023-.025*idle.rise)
   torso.rotation.z-=.010*idle.balance*idle.mix
  }
  torso.position.set(0,guestWaist+(idle?idle.mix*.011*idle.rise:0),.008).applyQuaternion(torso.quaternion).add(hips.position)
  head.rotation.set(-pitch+.025*breath+steps.look,.085*cos(m.phase+index)-.043*rhythm,.014*breath)
  if(idle){
   head.rotation.x+=idle.mix*(.021*idle.follow-.025*breath)
   head.rotation.y+=idle.mix*(idle.look-.085*cos(m.phase+index))
   head.rotation.z+=idle.mix*(.016*idle.balance-.014*breath)
  }
  for(const {s,upper,fore} of arms){
   const swing=roll*(.41*sin(m.stride-.28)-.34*sway)*(1-m.ready)
   upper.rotation.set(-pitch+.157+s*(.34*rhythm+swing)-.34*m.ready,0,s*(.158+.068*m.duck))
   fore.rotation.set(-.403-.07*s*rhythm-.81*m.ready+.106*s*roll*sin(m.stride-.69),-s*.17,0)
   if(idle){
    upper.rotation.x+=idle.mix*(.022*idle.follow+.051*s*idle.balance)
    upper.rotation.z+=idle.mix*(.017*s*idle.rise+.021*idle.balance)
    fore.rotation.x-=idle.mix*(.035*idle.follow+.025*s*idle.balance)
   }
  }
 }
 pose('Idle',0)
 return {root,clips,pose,yaw:-.32,walk,hips,arms,legs,head,torso}
}
