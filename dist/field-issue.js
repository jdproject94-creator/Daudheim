import {guns,issueRifle} from './arsenal.js'

// Route seats, sentry posts and arrivals already have stable integer IDs.
// Choosing by those IDs keeps the same weapon when an actor pool is recycled
// and doesn't consume a draw from the world simulation's random stream.
// Patrol team order follows allegiances.js and the faction fittings.
// Field Operatives keep the occasional suppressed rifle assignment.
const issue=['val','stk47','val','stk47','val','pm','stk47','val','stk47']
export function issueFor(serial=0,team=3){
 return team===3&&serial%5===2?'val':issue[team]??issueRifle
}

// Mimir's two escort positions are Field Operatives, including when the
// surveyors travel with them. Preserve seat numbers after a casualty.
export const roadTeam=(s,i)=>s.mimir&&i<2?3:s.team
export const roadIssue=(s,i)=>issueFor(2*s.id+i,roadTeam(s,i))

// Magazine state belongs to the persistent crew member, not the mesh.
// Distant combat advances by bursts. A new burst follows a reload pause.
export function reloadIssue(record,rifle){
 if(record.loaded!==0)return
 if(record.reserve==null){delete record.loaded;return}
 record.loaded=Math.min(guns[rifle].cap,record.reserve)
 record.reserve-=record.loaded
}
export function spendRounds(record,rifle,count){
 reloadIssue(record,rifle)
 const used=Math.min(record.loaded??guns[rifle].cap,count)
 record.loaded=(record.loaded??guns[rifle].cap)-used
 if(record.wear!=null)record.wear=Math.max(0,record.wear-used*.62)
 return used
}
export function recoverRifle(list,rifle,record,spare){
 const gun=guns[rifle]
 // Supply an explicit empty mount list so a search never rerolls the
 // fittings or turns a second copy of the rifle into scrap.
 const n=record?.reserve??spare
 if(n)list.push([gun.ammo,n])
 list.push([rifle,1,{mounts:{},loaded:record?.loaded??gun.cap}])
}
