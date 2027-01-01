// Independent eight-hour watches at newly captured posts. No specified
// attackers, orders, routes, probabilities or expected number of alarms.
import assert from 'node:assert/strict'
import {fieldSurvey} from './road-clearance.mjs'
import {startLife,locate} from '../dist/roadlife.js'
import {sleepWatch,unsafeRest} from '../dist/camp-sleep.js'
import {campSites} from '../dist/camp-sites.js'
import {conditions,rng,dist,hourSeconds} from '../dist/sector.js'
import {bindField} from '../dist/field-history.js'
import {staffPosts} from '../dist/post-roster.js'
import {sleepFor} from '../dist/orders.js'
import {fresh} from '../dist/gear.js'
import {Scene,Group} from '../dist/lib/three.module.min.js'
import {factions} from '../dist/factions.js'

const {phys,land}=fieldSurvey(),doors=land.tentDoors
const {spot}=factions(new Scene(),{...land,indoors:(x,z)=>land.rooms.some(r=>Math.abs(x-r.x)<r.w/2&&Math.abs(z-r.z)<r.d/2),shadow:()=>new Group()},phys,{},{})
const count={quiet:0,wire:0,attack:0,unsafe:0}
for(const i of [0,1,3,4,6,8,16,20,25,35,63,73,86,99,107,108]){
 Math.random=rng(1951+i)
 const h=campSites.find(h=>h.id==='post-'+i)
 const door=doors.entries.find(d=>d.site===h),{x,z}=door.room
 const elapsed=1940
 const p=Object.assign(fresh(),{x,z,y:0,yaw:0,ledger:[],drops:[],elapsed,climate:conditions(elapsed),
  maxHP:100,maxSt:120,st:80,sleep:2,alert:0,cacheState:{closedFlaps:{[door.key]:1}}})
 doors.reset(p)
 p.concealed=doors.concealed(p)
 assert.ok(p.concealed)
 startLife(p)
 const L=p.life
 Object.assign(L.bases[h.id],{taken:true,player:true,owner:3,changed:L.at,previous:h.team,response:L.at+100,sent:false,hold:45})
 bindField(p,{staff:elapsed+25,spot,locate,phys})
 staffPosts(p,spot)
 if(unsafeRest(p,h)){count.unsafe++;continue}
 let hit
 assert.ok(sleepFor(p,8,u=>(hit=sleepWatch(p,h,u))))
 const outcome=hit?.line?'wire':hit?'attack':'quiet'
 assert.equal(p.elapsed,L.at)
 assert.ok(doors.concealed(p))
 if(!hit)assert.equal(p.elapsed,elapsed+8*hourSeconds)
 if(hit?.line){
  assert.ok(hit.s.hp&&!hit.s.ally&&hit.s.members[hit.i].hp&&L.squads.includes(hit.s))
  assert.ok(h.lines.includes(hit.line))
  assert.ok(dist(hit,h)<30)
  assert.ok(p.elapsed<elapsed+8*hourSeconds)
 }
 count[outcome]++
 console.log(h.id,outcome,p.climate.clock,hit?.s?.unit||'-',hit?.s?.sortie?.kind||'-',hit?.s?dist(h,hit.s).toFixed(1):'-')
}
console.log(count)
