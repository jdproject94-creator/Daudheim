import {issueFor} from './field-issue.js'
import {warmRemains} from './remains.js'
import {Group} from './lib/three.module.min.js'
import {stageFall} from './ragdoll.js'
import {banners,hostileTeams,callsigns,roles} from './allegiances.js'
import {patrolModel,patrolPost} from './patrol.js'

// Staged rigs go straight to the first patrols. Later actors clone the same
// immutable geometry and maps via patrolModel, never another actor's joints.
const ready=[]
let alternate
export function takePatrol(team,rifle=issueFor(0,team)){
 const val=team===3&&rifle==='val'
 if(!val&&rifle!==issueFor(0,team))return patrolModel(team,rifle)
 const model=val?alternate:ready[team]
 if(!model)return patrolModel(team,rifle)
 if(val)alternate=undefined
 else ready[team]=undefined
 return model
}

const flat=()=>0
export async function warmPatrols(step){
 for(let team=0;team<banners.length;team++){
  // Stage in a disposable parent. Framing and scene transforms applied by
  // the loader must never affect the hips or spawn transform of a live rig.
  const group=new Group(),rigs=[]
  function stage(rifle,optic){
   const model=patrolModel(team,rifle)
   const state={root:model.root,team,rifle,optic,x:0,z:0,facing:0,phase:1,
    stride:1,walk:.8,ready:.5,pitch:0,hit:0,duck:0,death:0,recoil:.7,
    footGround:flat,poseNear:true}
   rigs.push({model,state})
   group.add(model.root)
   // Exercise the close pose, glove streams, weapon variants and flash.
   // No callsign or record, so this never registers a portrait or an NPC.
   model.pose(state,0)
  }
  try{
   stage(issueFor(0,team))
   if(team===3){stage('val');stage('stk47','holo1')}
   // Cache the already-settled road casualty once, away from play.
   warmRemains(team)
   await step(team,group,hostileTeams.includes(team)?patrolPost(team):undefined)
   for(const {model,state} of rigs){
    model.root.removeFromParent()
    // Clear planted feet and restore the shared distant geometry.
    state.poseNear=false
    state.recoil=state.walk=state.ready=0
    model.pose(state,0)
    if(state.optic)continue
    if(team===3&&state.rifle==='val')alternate??=model
    else ready[team]??=model
   }
  }finally{
   group.removeFromParent()
   for(const {model} of rigs)if(model!==ready[team]&&model!==alternate)model.dispose()
  }
 }
}

// One private rig per raid identity. A concurrent namesake takes the
// ordinary construction path so two actors can never share moving joints.
const reserve=new Map(),owners=new WeakMap()
export function takeRaider(team,name){
 const slot=reserve.get(name)
 if(!slot||slot.team!==team||slot.busy)return
 slot.busy=true
 return slot.model
}
export function returnRaider(model){
 const slot=owners.get(model)
 if(!slot)return false
 model.root.removeFromParent()
 model.park()
 slot.busy=false
 return true
}
export async function warmRaiders(team,collect){
 if(!callsigns[team])return
 const rifle=issueFor(0,team)
 for(const name of callsigns[team]){
  if(reserve.has(name))continue
  const model=patrolModel(team,rifle)
  const state={root:model.root,team,rifle,x:0,z:0,facing:0,phase:1,stride:0,walk:0,
   ready:0,pitch:0,hit:0,duck:0,death:0,recoil:0,footGround:flat,poseNear:true,
   home:{raid:true},info:{name,faction:banners[team],role:roles[team],hostile:true},staging:true}
  try{
   model.pose(state,0)
   await collect(model.root)
   state.poseNear=false
   model.pose(state,0)
   await stageFall(model,team,name,rifle,collect)
   const slot={model,team,busy:false}
   reserve.set(name,slot)
   owners.set(model,slot)
  }finally{
   if(!owners.has(model))model.dispose()
  }
 }
}
