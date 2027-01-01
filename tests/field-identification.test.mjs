import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Group,PerspectiveCamera,Vector3,Mesh,BoxGeometry,MeshBasicMaterial} from '../dist/lib/three.module.min.js'
import {activity,affiliation} from '../dist/contact-activity.js'
import {recognition} from '../dist/recognition.js'
import {observe} from '../dist/contacts.js'
function aim(actors,scene=new Scene()){
 const cam=new PerspectiveCamera(65,1,.01,182),p={x:0,z:0,elapsed:0}
 cam.position.set(0,1.52,0)
 let traces=0,wall=Infinity
 const sight=recognition(scene,{trace:(_,length)=>{traces++;return Math.min(wall,length)}},cam,actors)
 function look(point){
  traces=0;cam.lookAt(point);sight.identify(p);assert.ok(traces<=1)
  return p.contact
 }
 return {p,look,obstruct:d=>wall=d}
}
test('creatures and passive wildlife never acquire a tooltip',()=>{
 for(const type of ['boar','dog','hollow','shambler','brute','static','pike','lurker','behemoth','deer']){
  const root=new Group()
  root.position.z=-8
  const s=aim([{root,type,x:0,z:-8,hp:50,active:true}])
  assert.equal(s.look(new Vector3(0,1,-8)),null)
  s.p.viewZoom=1
  assert.equal(s.look(new Vector3(0,1,-8)),null)
 }
})
test('visible humans retain range and cover checks',()=>{
 const m={human:true,active:true,root:new Group(),x:0,z:-8,hp:20,info:{name:'Lynx',faction:'Merc'}}
 m.root.position.z=m.z
 const pt=new Vector3(0,1.15,-8),s=aim([m])
 assert.equal(s.look(pt)?.name,'Lynx')
 s.obstruct(3);assert.equal(s.look(pt),null)
 const scene=new Scene(),screen=new Mesh(new BoxGeometry(6,4,.1).translate(0,1,-4),new MeshBasicMaterial())
 screen.geometry.computeBoundingBox();screen.name='Village • masonry and utility lines';scene.add(screen)
 assert.equal(aim([m],scene).look(pt),null)
})
test('live squad actions override orders without advancing the AI or inventing a target',()=>{
 const p={elapsed:5,hp:100},c={name:'Vale',faction:'Merc',role:'Escort',actor:{index:0,s:{},record:{}}},m=c.actor
 const check=(expected,patch)=>{Object.assign(m,patch);const before=structuredClone(m);assert.equal(activity(p,c),expected);assert.deepEqual(m,before)}
 check('Flanking',{battle:{plan:{stage:'move',flank:true}}})
 check('In cover',{battle:{plan:{stage:'hide'}}})
 check('Peeking out',{battle:{plan:{stage:'peek'}}})
 check('Aiming',{battle:null,ready:1,target:{hp:3,active:true}})
 check('Aiming at you',{target:p})
 check('Firing',{recoil:.4})
 check('Reloading',{recoil:0,cool:.9,reloadWindow:1})
 check('Out of ammo',{record:{loaded:0,reserve:0}})
 check('Approaching body',{record:{},reloadWindow:0,target:null,searching:true})
 check('Searching body',{searchProgress:.2})
 check('Stopping convoy',{searching:false,searchProgress:0,s:{holdup:{i:0}}})
 check('Taking cargo',{s:{holdup:{i:0,close:0}}})
 check('Held at gunpoint',{s:{heldBy:0}})
 check('Guarding survey',{s:{mimir:{phase:'study'}}})
 check('Taking a reading',{index:2,searchProgress:.4})
 check('Heading to rest',{s:{},move:1,record:{mind:{intent:{kind:'rest',until:6}}}})
 p.elapsed=7;check('Patrolling',{})
})
test('the same contact updates in place and keeps the bounty, range and public faction',()=>{
 const parts={strong:{},small:{},'.contactCrest':{},'.contactRange':{},'.contactAction':{}}
 const tag={hidden:true,dataset:{},firstChild:{},querySelector:key=>parts[key]}
 const p={elapsed:0,contact:{name:'Grimm',range:12,role:'Outlaw · #19',hostile:true,faction:'Red Wire',actor:{walk:1}}}
 observe(p,tag)
 assert.equal(parts.small.textContent,'Rogues · Outlaw · #19')
 assert.equal(parts['.contactRange'].textContent,'12 m')
 assert.equal(parts['.contactAction'].textContent,'Patrolling')
 assert.equal(parts.strong.textContent,'Grimm #19')
 assert.doesNotMatch(tag.firstChild.innerHTML,/<svg/)
 assert.match(parts['.contactCrest'].innerHTML,/<svg/)
 assert.equal(parts['.contactCrest'].hidden,false)
 const photo=tag.firstChild.innerHTML,emblem=parts['.contactCrest'].innerHTML
 p.contact.actor.recoil=1;observe(p,tag)
 assert.equal(parts['.contactAction'].textContent,'Firing')
 assert.equal(tag.firstChild.innerHTML,photo)
 assert.equal(parts['.contactCrest'].innerHTML,emblem)
 p.contact={name:'Luchs',range:5,drone:true,faction:'Scientist'};observe(p,tag)
 assert.equal(parts['.contactCrest'].hidden,true);assert.equal(parts['.contactCrest'].innerHTML,'')
 assert.match(tag.firstChild.innerHTML,/luchsMark/)
 p.contact={name:'Galdr',range:4,undr:true,faction:'Wunder'};observe(p,tag)
 assert.equal(parts['.contactCrest'].hidden,true);assert.match(tag.firstChild.innerHTML,/undrSeal/)
 p.contact={name:'Henrik Weiss',range:3,faction:'Remnant'};observe(p,tag)
 assert.equal(parts['.contactCrest'].hidden,false);assert.match(parts['.contactCrest'].innerHTML,/<svg/)
 p.contact=null;observe(p,tag);assert.equal(tag.hidden,true)
 assert.equal(affiliation({undr:true,moving:true,reach:'5.8'}),'Drifting · Reach 5.8 m')
 assert.equal(activity(p,{drone:true,state:'Picking up the artifact'}),'Retrieving artifact')
})
test('ordered moves and local work are distinct from a permanent role',()=>{
 const p={elapsed:4}
 for(const [s,label] of [[{order:{kind:'reinforce'}},'Reinforcing post'],[{order:{kind:'secure',until:7}},'Holding post'],
  [{sortie:{kind:'unloading'}},'Unloading supplies'],[{mimir:{phase:'outbound',kind:'survey'}},'Escorting team']])
  assert.equal(activity(p,{actor:{s,index:1,walk:1}}),label)
 assert.equal(activity(p,{seated:true,role:'Scout'}),'Seated')
 assert.equal(activity(p,{activity:'Standing up',seated:true}),'Standing up')
 assert.equal(activity(p,{role:'Barkeep'}),'Tending bar')
 assert.equal(activity(p,{actor:{target:p,ready:1,angle:2,facing:0}}),'On watch')
})

test('the label follows free aim between adjacent people and returns to the camera when locked',()=>{
 const cam=new PerspectiveCamera(),aimed=new PerspectiveCamera(),p={x:0,z:0}
 const actors=[0,.8].map(x=>{
  const root=new Group()
  root.position.set(x,0,-10)
  return {human:true,active:true,root,x,z:-10,hp:20,info:{name:'Patrol '+x}}
 })
 cam.position.set(0,1.5,0);aimed.position.copy(cam.position)
 aimed.lookAt(.8,1.5,-10)
 const sight=recognition(new Scene(),{trace:(_,len)=>len},cam,actors)
 sight.identify(p,aimed);assert.equal(p.contact.actor,actors[1])
 sight.identify(p,cam);assert.equal(p.contact.actor,actors[0])
})
