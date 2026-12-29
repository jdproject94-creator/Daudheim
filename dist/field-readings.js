import {locality} from './atlas.js'
import {ambientCelsius} from './ambient-temperature.js'

// Resolve at walking scale instead of searching the atlas every render.
// A room transition, new survey, teleport or crossing bypasses the cache.
export function fieldReadings(){
 const sample={place:'',celsius:0}
 let owner,lastRoom,lastPit,lastIntake,known,x,z,at=-Infinity,clock
 return (p,room)=>{
  const pit=!!p.inMessel,intake=pit&&!!p.checkingIn,now=p.elapsed
  const changed=p!==owner||pit!==lastPit||room!==lastRoom||intake!==lastIntake||
   p.known?.size!==known||now<at||Math.abs(p.x-x)>3||Math.abs(p.z-z)>3
  if(!changed&&now-at<.25&&p.climate.clock===clock)return sample
  if(changed||x!==p.x||z!==p.z){
   sample.place=pit?(intake?'Field Cam Intake':'Messel Pit'):room?.name||locality(p)
  }
  sample.celsius=ambientCelsius(p)
  owner=p;lastRoom=room;lastPit=pit;lastIntake=intake;known=p.known?.size
  x=p.x;z=p.z;at=now;clock=p.climate.clock
  return sample
 }
}
