import {torStairs,south} from './stair-profile.js'
import {ascent} from './tor-profile.js'
export const stairClips={'Stairs up':2.5,'Stairs down':2.5}
const surface=(_,z)=>ascent(z)
export const stairDirection=clip=>clip==='Stairs up'?1:clip==='Stairs down'?-1:0
export function stairFrame(clip,u){
 const dir=stairDirection(clip)
 const z=south.edge-south.run*(5+4*(dir>0?u:1-u))
 return {dir,z,y:ascent(z)}
}
export function stageGait(m,clip,u){
 const {dir,z}=stairFrame(clip,u)
 m.footGround=dir?surface:null
 m.footStairs=dir?torStairs:null
 m.seek=true
 m.x=m.travelX=0;m.z=z;m.facing=dir>0?Math.PI:0
 m.travelZ=-dir
}

// These review clips drive the same gait inputs as patrols. Seek by time,
// without a previous frame, so the editor and exported poses agree.
export const gaitClips={Walk:2.5,Crouch:3,'Crouched aim':3,'Crouch walk':2.5,...stairClips}
const tau=2*Math.PI
function ramp(a,b,t){
 const x=Math.max(0,Math.min(1,(t-a)/(b-a)))
 return x*x*(3-2*x)
}
export function gaitPose(m,clip,t){
 const u=Math.max(0,Math.min(1,t/gaitClips[clip]))
 stageGait(m,clip,u)
 const moving=!!stairDirection(clip)||clip==='Walk'||clip==='Crouch walk'
 const change=clip==='Crouch'
 const stage=change?ramp(.035,.39,u)*(1-ramp(.67,.97,u)):0
 m.walk=moving?1:0
 m.stride=moving?tau*2*u:0
 m.duck=change?stage:clip==='Crouched aim'||clip==='Crouch walk'?1:0
 m.ready=change?ramp(.21,.77,stage):m.duck
 m.phase=tau*u
 m.pitch=0
 // Patrol breath and carry use incommensurate frequencies. Limit the
 // secondary motion to a reversible time span over the clip loop.
 return 2.212+.29*Math.sin(tau*u)
}
