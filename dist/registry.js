import {calendarAt} from './world-clock.js'
import {daySeconds,hourSeconds} from './sector.js'

// The calendar crosses midnight before a full day of exposure. Count time
// inside Daudheim, excluding Messel, menus and loading, including bed rest.
export const deadline=9*daySeconds
export const status=p=>p.identity?.faction==='Draugr'?'Draugr':'Field Operative'
export const rate=60
export const payout=(p,face)=>p.identity?.faction==='Draugr'&&face?Math.max(1,Math.floor(face*rate/100)):face
export const legalText='Nine days in Daudheim. The authorities on the other side have declared you legally dead and seized your assets there. Your Field Operative registration has expired. You are now Draugr. Messel still accepts your recordings at '+rate+'% of the registered rate.'
export function timeRemaining(p){
 if(p.legalNotice||p.identity?.faction==='Draugr')return '0m'
 const minutes=Math.max(0,Math.ceil((deadline-calendarAt(p,p.elapsed||0))*60/hourSeconds))
 const parts=[Math.floor(minutes/1440)+'d',Math.floor(minutes/60)%24+'h',minutes%60+'m']
 return parts.slice(minutes>=1440?0:minutes>=60?1:2).join(' ')
}
const warningHours=[1,6,24]
export function deadlineWarning(p,dt){
 const left=deadline-calendarAt(p)
 if(p.legalNotice||p.identity?.faction==='Draugr'||left<=0||left>daySeconds||!dt)return ''
 for(const h of warningHours)if(left<=h*hourSeconds&&left+dt>h*hourSeconds){
  return timeRemaining(p)+' until Altland declares you legally dead. Messel will pay '+rate+'% for recordings.'
 }
 return ''
}
export function registerTime(p,dt,notify){
 const dead=!!p.legalNotice||calendarAt(p)>=deadline
 if(p.identity)p.identity.faction=dead?'Draugr':'Merc'
 if(dead&&!p.legalNotice)p.legalNotice='pending'
 if(notify&&calendarAt(p)>=deadline-daySeconds){
  const line=deadlineWarning(p,dt)
  if(line)notify(line)
 }
}
