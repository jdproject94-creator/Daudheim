// The sheet only holds offsets from homecoming.welcomeView. The authored
// bottle, arm and camera poses remain the source of truth at each timestamp.
import * as api from '@theatre/core'
const core=api.getProject?api:api.default
export const projectId='Daudheim - Eighth Horn'
const sheetId='Homecoming', lensId='Camera offsets'
export const duration=19.45
export function cameraState(){
 const tracks={trackIdByPropPath:{},trackData:{}}
 const times=[0,.91,1.89,5.76,7.19,10.48,11.82,14.30,15.27,17.04,18.27,duration]
 for(const prop of ['fov','pitch','yaw','roll','side','lift','dolly']){
  const track='camera-'+prop
  tracks.trackIdByPropPath[JSON.stringify([prop])]=track
  tracks.trackData[track]={
   type:'BasicKeyframedTrack',__debugName:lensId+'.'+prop,
   keyframes:times.map((position,i)=>({id:track+'-'+i,position,value:0,
    handles:[.5,1,.5,0],connectedRight:true,type:'bezier'}))
  }
 }
 return {definitionVersion:'0.4.0',revisionHistory:['homecoming-v49'],
  sheetsById:{[sheetId]:{staticOverrides:{byObject:{}},sequence:{
   type:'PositionalSequence',length:duration,subUnitsPerUnit:60,tracksByObject:{[lensId]:tracks}
  }}}}
}
export function createTimeline(cam,state=cameraState()){
 const project=core.getProject(projectId,{state})
 const sheet=project.sheet(sheetId)
 const control=(label,limit)=>core.types.number(0,{label,range:[-limit,limit],nudgeMultiplier:.05})
 const lens=sheet.object(lensId,{
  fov:control('FOV (degrees)',15),pitch:control('Pitch (degrees)',8),yaw:control('Yaw (degrees)',8),
  roll:control('Roll (degrees)',6),side:control('Side (cm)',10),lift:control('Lift (cm)',10),dolly:control('Dolly (cm)',10)
 })
 const sequence=sheet.sequence
 // Read synchronously so stepping or scrubbing never samples the previous frame.
 function apply(){
  const v=lens.value, rad=Math.PI/180
  if(v.side)cam.translateX(v.side/100)
  if(v.lift)cam.translateY(v.lift/100)
  if(v.dolly)cam.translateZ(-v.dolly/100)
  if(v.yaw)cam.rotateY(v.yaw*rad)
  if(v.pitch)cam.rotateX(v.pitch*rad)
  if(v.roll)cam.rotateZ(v.roll*rad)
  if(v.fov){cam.fov=Math.max(24,Math.min(118,cam.fov+v.fov));cam.updateProjectionMatrix()}
 }
 return {project,sheet,lens,apply,sequence,position:()=>Math.min(duration,Math.max(0,sequence.position))}
}
