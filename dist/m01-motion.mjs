import {noteNpcShot} from './npc-aim.js'
import {Group} from './lib/three.module.min.js'
import {patrolModel} from './patrol.js'
import {gaitClips,gaitPose} from './patrol-clips.js'
import {searchPose} from './search-pose.js'
import {guns} from './arsenal.js'
import {pool} from './m01-catalog.mjs'
import {issueFor} from './field-issue.js'
export const clips=['Idle',...Object.keys(gaitClips),'Aim','Fire','Reload','Partial','Search','Sit','Hit','High aim','Low aim','Transition']
export function fitting(team,rifle=issueFor(0,team)){
 const model=patrolModel(Math.min(8,team),rifle),root=new Group()
 root.add(model.root)
 const m={model,rifle,phase:0,hp:100,death:0}
 function wear(kit,gender=0,preset={}){
  const p={gender,face:1,hair:gender?7:2,hairColor:1,beard:gender?0:5,mustache:gender?0:6,eyes:1,...preset}
  model.dress(pool.toIdentity({name:'M01',player:true,sample:true},p),kit)
 }
 function pose(clip,u){
  const f=Math.sin(Math.PI*u)**2,a=u*2*Math.PI
  Object.assign(m,{poseNear:true,phase:0,stride:0,walk:0,ready:0,pitch:0,hit:0,recoil:0,duck:0,seek:true,rest:0,
   x:0,z:0,facing:0,travelZ:1,travelX:0,footGround:null,footStairs:null,reloadProgress:0,partialReload:false,searchProgress:0})
  m.aimShots=undefined
  let t=4*u
  if(gaitClips[clip])t=gaitPose(m,clip,u*gaitClips[clip])
  if(['Aim','Fire','Reload','Partial','High aim','Low aim'].includes(clip))m.ready=1
  if(clip==='Aim')m.ready=f
  if(clip==='Fire'){
   t=1.8*u
   const interval=guns[rifle].delay
   for(let i=0;i<3&&t>=.4+i*interval;i++){
    noteNpcShot(m,.4+i*interval)
    m.recoil=Math.max(0,1-7.4*(t-m.aimShots.last))
   }
  }
  if(clip==='Reload'||clip==='Partial'){m.reloadProgress=u;m.partialReload=clip==='Partial';t=u*guns[rifle].reload}
  if(clip==='Search')m.searchProgress=u
  if(clip==='Sit')m.rest=f
  if(clip==='Hit')m.hit=f
  if(clip==='High aim'||clip==='Low aim')m.pitch=(clip==='High aim'?-1:1)*.58*f
  if(clip==='Transition'){m.poseNear=u<.35||u>.69;m.walk=1;m.stride=a}
  model.pose(m,t)
  if(m.searchProgress)searchPose(m,u)
  root.updateMatrixWorld(true)
 }
 return {root,model,m,pose,wear,dispose:model.dispose}
}
