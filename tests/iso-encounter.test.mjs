import test from 'node:test'
import assert from 'node:assert/strict'
import {OrthographicCamera,PerspectiveCamera,Vector3} from '../dist/lib/three.module.min.js'
import {ground} from '../dist/terrain.js'
import {encounterView,encounterReadable,encounterInView,retainEncounter,offscreenEncounter,encounterHud,awarenessCue,confirmAwareness,monsterAwareness} from '../dist/iso-encounter.js'

const p={x:-145,z:-170,elapsed:0}
function camera(x=p.x,z=p.z,span=12,bearing=0){
 const cam=new OrthographicCamera(-span,span,span*.6,-span*.6,.18,80)
 const y=ground(x,z)+1.1
 cam.position.set(x+Math.sin(bearing)*19,y+24,z+Math.cos(bearing)*19)
 cam.lookAt(new Vector3(x,y,z))
 cam.updateMatrixWorld();cam.updateProjectionMatrix()
 return cam
}
const npc=(dx,dz)=>({x:p.x+dx,z:p.z+dz,active:true,human:true,hp:100,chase:false,suspect:0,serial:1,record:{}})
test('new contacts must be in the active overhead view, except immediate encounters',()=>{
 const on=npc(0,-1),off=npc(24,0),near=npc(2.9,0)
 encounterView(p,camera())
 assert.equal(encounterInView(camera(),on),true)
 assert.equal(encounterReadable(p,on),true)
 assert.equal(encounterReadable(p,off),false)
 encounterView(p,camera(p.x,p.z,1.25))
 assert.equal(encounterInView(camera(p.x,p.z,1.25),near),false)
 assert.equal(encounterReadable(p,near),true)
 // Panning changes the actual visible region; looking elsewhere is not
 // equivalent to the former heading-based actor cull.
 encounterView(p,camera(off.x,off.z))
 assert.equal(encounterReadable(p,off),true)
 // A first-person player has exactly the existing awareness rules.
 encounterView(p,new PerspectiveCamera())
 assert.equal(encounterReadable(p,off),true)
})
test('an acquired contact survives rotation, zoom and view switching; forgets normally',()=>{
 const m=npc(18,6)
 encounterView(p,camera(m.x,m.z))
 assert.equal(encounterReadable(p,m),true)
 m.chase=true;m.suspect=1
 retainEncounter(p,m)
 for(const turn of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
  encounterView(p,camera(p.x,p.z,2,turn))
  assert.equal(encounterInView(camera(p.x,p.z,2,turn),m),false)
  assert.equal(encounterReadable(p,m),true)
  const cue=offscreenEncounter(p,m)
  assert.ok(cue&&cue.x>=7&&cue.x<=93&&cue.y>=12&&cue.y<=88&&Number.isFinite(cue.angle))
 }
 encounterView(p,null)
 assert.equal(encounterReadable(p,m),true)
 assert.equal(offscreenEncounter(p,m),null)
 encounterView(p,camera(p.x,p.z,2))
 assert.equal(encounterReadable(p,m),true)
 // Changing modes does not invent a new observation. Actual refreshed sight does.
 assert.equal(awarenessCue(p,m),null);confirmAwareness(p,m)
 m.chase=false;m.suspect=.1
 assert.equal(encounterReadable(p,m),false)
 // The last visual cue can fade for a moment after awareness is lost.
 p.elapsed+=4;assert.equal(offscreenEncounter(p,m),null)
})
test('new offscreen actors and allies are not revealed; pooled models never inherit contact',()=>{
 const m=npc(23,0)
 encounterView(p,camera())
 m.chase=true;m.suspect=1 // e.g. an unverified squad warning
 assert.equal(encounterReadable(p,m),false)
 assert.equal(offscreenEncounter(p,m),null)
 retainEncounter(p,m)
 assert.ok(offscreenEncounter(p,m))
 m.ally=true
 assert.equal(offscreenEncounter(p,m),null)
 m.ally=false;m.serial++
 assert.equal(encounterReadable(p,m),false)
 assert.equal(offscreenEncounter(p,m),null)
 m.target=p  // legitimate existing engagement (e.g. switching views)
 assert.equal(encounterReadable(p,m),true)
 assert.equal(offscreenEncounter(p,m),null)
 confirmAwareness(p,m);assert.ok(offscreenEncounter(p,m))
 m.target=null;m.hp=0
 assert.equal(offscreenEncounter(p,m),null)
})

test('direct provocation cannot be used as camera immunity; ordinary interest still expires',()=>{
 const m=npc(30,0)
 encounterView(p,camera(p.x,p.z,2))
 p.elapsed=1
 retainEncounter(p,m,true)
 assert.equal(encounterReadable(p,m),true)
 p.elapsed=8
 assert.equal(encounterReadable(p,m),false)
})

test('live faction decisions respect the viewport when initiating an encounter but retain a known player contact',async()=>{
 const {Group}=await import('../dist/lib/three.module.min.js')
 const {factions}=await import('../dist/factions.js')
 const {collision}=await import('../dist/movement.js')
 const {conditions}=await import('../dist/sector.js')
 const q={x:75,z:10,y:0,yaw:0,elapsed:0,hp:100,climate:{...conditions(0),light:1,fog:.011,rain:0},stance:0,sprint:0,walk:0,lit:true,known:new Set(),alert:0}
 const land={fields:[],walls:[],features:[],indoors:()=>false,shadow:()=>new Group()}
 const phys=collision([])
 phys.move=()=>{};phys.trace=(_,span)=>span;phys.clear=()=>true
 const h=factions(new Group(),land,phys,{cue(){}},{notify(){}})
 h.reset(q);h.assault(q,[{x:90,z:10}],{x:90,z:10},0,120)
 const m=h.list.find(a=>a.active&&a.home.gate)
 assert.ok(m)
 Object.assign(m,{x:90,z:10,facing:-Math.PI/2,rest:0,chase:false,suspect:.98,target:null,cool:100,think:0})
 const step=()=>{m.think=0;m.facing=-Math.PI/2;m.cool=100;q.elapsed+=.2;h.update(q,.2,q.elapsed,[])}
 encounterView(q,camera(q.x,q.z,3));step()
 assert.notEqual(m.target,q)
 assert.equal(m.chase,false)
 encounterView(q,camera(m.x,m.z,3))
 for(let i=0;i<6;i++)step()
 assert.equal(m.target,q)
 assert.equal(m.chase,true)
 encounterView(q,camera(q.x,q.z,3,Math.PI/2));step()
 assert.equal(m.target,q)
 assert.ok(offscreenEncounter(q,m))
})


test('edge cue HUD reveals only established human contacts and clears outside the field view',()=>{
 const old=globalThis.document,hud={children:[],append(n){this.children.push(n)}}
 const node=()=>({children:[],hidden:false,style:{setProperty(k,v){this[k]=v}},append(...n){this.children.push(...n)},setAttribute(){}})
 globalThis.document={getElementById:id=>id==='hud'?hud:null,createElement:node}
 try{
  const q={...p,elapsed:30},cam=camera(q.x,q.z,2),m=npc(30,0),unseen=npc(-30,0)
  const draw=encounterHud();encounterView(q,cam)
  unseen.chase=true;unseen.suspect=1
  draw(q,cam,[m,unseen]);assert.equal(hud.children.length,0)
  m.chase=true;m.suspect=1;retainEncounter(q,m)
  q.elapsed+=.12;draw(q,cam,[m,unseen]);assert.equal(hud.children.length,1)
  assert.equal(hud.children[0].hidden,false);assert.equal(hud.children[0].children[1].textContent,'SPOTTED');assert.equal(hud.children[0].children[1].hidden,false)
  q.elapsed+=1;confirmAwareness(q,m);draw(q,cam,[m,unseen]);assert.equal(hud.children[0].children[1].hidden,true)
  draw(q,null,[m,unseen]);assert.equal(hud.children[0].hidden,true)
 }finally{globalThis.document=old}
})


test('confirmed awareness pulses for a visible NPC, quantizes bearing across camera rotation, then fades without following hidden motion',()=>{
 const q={...p,elapsed:100},m=npc(6,0)
 encounterView(q,camera(q.x,q.z,12))
 m.chase=true;m.suspect=1
 assert.equal(awarenessCue(q,m),null)
 assert.equal(confirmAwareness(q,m),true)
 const one=awarenessCue(q,m);assert.equal(one.fresh,true);assert.equal(one.sector,0)
 m.z+=27 // moving after losing sight must not change the cue
 q.elapsed+=.42
 assert.equal(awarenessCue(q,m).sector,0)
 encounterView(q,camera(q.x,q.z,12,Math.PI/2))
 assert.equal(awarenessCue(q,m).sector,2)
 q.elapsed+=.65
 const faded=awarenessCue(q,m);assert.equal(faded.fresh,false);assert.ok(faded.opacity<one.opacity)
 q.elapsed+=4;assert.equal(awarenessCue(q,m),null)
 confirmAwareness(q,m);assert.equal(awarenessCue(q,m).fresh,true)
 m.ally=true;assert.equal(awarenessCue(q,m),null)
})

test('monster pursuit gives no sense unless sight is confirmed; repeated checks are bounded and inactive modes never check',()=>{
 const q={...p,elapsed:130},m={...npc(4,5),human:false,chase:true};let checks=0,clear=false
 const trace=()=>{checks++;return clear}
 encounterView(q,camera(q.x,q.z,12))
 assert.equal(monsterAwareness(q,m,trace,false),false);assert.equal(checks,0)
 assert.equal(awarenessCue(q,m),null)
 q.elapsed+=.2;assert.equal(monsterAwareness(q,m,trace),false);assert.equal(checks,0)
 q.elapsed+=.21;clear=true
 assert.equal(monsterAwareness(q,m,trace),true);assert.equal(checks,1)
 assert.equal(awarenessCue(q,m).fresh,true)
 assert.equal(monsterAwareness(q,m,trace),false);assert.equal(checks,1)
 q.elapsed+=.4;m.retaliate={attacker:{}}
 assert.equal(monsterAwareness(q,m,trace),false);assert.equal(checks,1)
 encounterView(q,null);assert.equal(monsterAwareness(q,m,trace,true),false)
 assert.equal(awarenessCue(q,m),null)
})
