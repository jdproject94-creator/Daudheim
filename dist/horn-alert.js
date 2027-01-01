import {damageWindow} from './sector.js'

// Both displays use the simulation deadline, including after save restoration.
export function hornAlert(event){
 const active=event.left<=damageWindow
 const seconds=Math.ceil(active?event.left:event.left-damageWindow)
 const clock=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')
 const action=event.sheltered?'Stay sheltered':'Seek shelter'
 const order=(event.sheltered?'Avoid windows. ':'')+'Do not look at the sky.'
 return {active,clock,action,order,title:active?'Gjallarhorn active':'Gjallarhorn warning'}
}
