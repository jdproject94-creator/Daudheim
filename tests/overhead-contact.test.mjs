import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {recognition} from '../dist/recognition.js'
import {fieldAwareness} from '../dist/field-awareness.js'
import {collision} from '../dist/movement.js'
import {ground} from '../dist/terrain.js'
import {observe} from '../dist/contacts.js'
import {contactMarkerScale} from '../dist/iso-aim.js'

function fixture(){
 const scene=new T.Scene(),p={x:0,z:30,y:0,yaw:0,stance:0,elapsed:0,hp:100}
 const eye=new T.PerspectiveCamera(),view=new T.OrthographicCamera(-10,10,6,-6,.1,100)
 const actors=[]
 const add=(x,z,name,extra={})=>{
  const root=new T.Group()
  root.position.set(x,ground(x,z),z);scene.add(root)
  const m={root,active:true,human:true,hp:100,x,z,serial:1,info:{name,role:'Traveller',faction:'Merc'},...extra}
  actors.push(m)
  return m
 }
 const staff=(x,z,name,seated=false)=>{
  const root=new T.Group()
  root.position.set(x,ground(x,z)+(seated?.72:0),z)
  root.userData.contact={name,role:'Inn guest',faction:'Merc',seated};scene.add(root)
  return root
 }
 function camera(angle,zoom=12,offset=0){
  eye.position.set(p.x,ground(p.x,p.z)+1.67,p.z)
  view.top=zoom/2;view.bottom=-zoom/2;view.left=-zoom*.8;view.right=zoom*.8
  view.position.set(p.x+27*Math.sin(angle)+offset,ground(p.x,p.z)+24,p.z+27*Math.cos(angle))
  view.lookAt(p.x+offset,ground(p.x,p.z)+.7,p.z)
  view.updateProjectionMatrix();view.updateMatrixWorld(true)
 }
 const pointer=(root,height=.95)=>{
  const v=root.getWorldPosition(new T.Vector3());v.y+=height
  return v.project(view)
 }
 function sight(walls=[]){
  const phys=collision(walls),contact=recognition(scene,phys,eye,actors)
  const aware=fieldAwareness(scene,{actors,phys,contact})
  const pick=(at,aiming=false)=>{contact.identifyOverhead(p,view,at,aware.canSee,aiming);return p.contact}
  return {pick,aware,contact}
 }
 return {p,scene,eye,view,add,staff,camera,pointer,sight}
}
test('projected body and generous cursor margin at every orbit and zoom identify the real NPC with player-relative range',()=>{
 const f=fixture(),a=f.add(1,25,'Vale'),b=f.add(3,25,'Moth')
 const {pick}=f.sight()
 for(const zoom of [4.6,10.5,24])for(const angle of [0,.8,1.6,2.9,5.4]){
  f.camera(angle,zoom,angle===.8?.4:0)
  f.p.yaw=angle+Math.PI
  const at=f.pointer(a.root)
  // The small zoom can put a distant model outside the frame.
  if(Math.abs(at.x)>.82||Math.abs(at.y)>.82)continue
  assert.equal(pick({...at,x:at.x+.018})?.actor,a)
  assert.equal(f.p.contact.range,5)
  assert.equal(f.p.contact.point.x,a.x)
  const bt=f.pointer(b.root)
  if(Math.abs(bt.x)<.82&&Math.abs(bt.y)<.82)assert.equal(pick(bt)?.actor,b)
 }
})
test('a small pointer excursion keeps the selected person; a deliberate move chooses a neighbour; reused slots and hidden actors do not stick',()=>{
 const f=fixture(),a=f.add(-.7,27,'Vale'),b=f.add(.7,27,'Moth')
 const {pick}=f.sight();f.camera(0)
 assert.equal(pick(f.pointer(a.root))?.actor,a)
 const aAt=f.pointer(a.root),bAt=f.pointer(b.root)
 const edge=aAt.clone();edge.x-=.061
 assert.equal(pick(edge)?.actor,a)
 assert.equal(pick(bAt)?.actor,b)
 b.info={name:'New Traveller',faction:'Remnant'};b.serial=2
 assert.equal(pick(bAt)?.name,'New Traveller')
 b.active=false;b.root.visible=false
 assert.notEqual(pick(bAt)?.actor,b)
})
test('a friendly nearby person is a fallback without precise pointing, never a hostile, and the selected staff keeps its local world point',()=>{
 const f=fixture(),a=f.add(.4,28.8,'Hostile',{info:{name:'Hostile',hostile:true}})
 const npc=f.staff(1.2,27.9,'Barkeep',true)
 const {pick,contact}=f.sight();f.camera(-.5)
 const chosen=pick({x:.95,y:.92})
 assert.equal(chosen?.name,'Barkeep')
 assert.equal(chosen.nearby,true)
 assert.equal(contact.subject,npc)
 assert.equal(chosen.point.x,1.2)
 assert.ok(Math.abs(chosen.point.y-.72)<1e-6)
 assert.equal(pick(f.pointer(a.root))?.actor,a)
 assert.equal(pick(f.pointer(a.root))?.nearby,false)
})
test('camera angle and projected contact do not identify or initiate conversation through physical cover',()=>{
 const f=fixture(),a=f.add(0,26,'Vale')
 f.camera(.8,12,1.5)
 const screen=f.pointer(a.root),wall={x:0,z:28,w:5,d:.2,h:3,y:0}
 const {pick,aware}=f.sight([wall])
 assert.equal(pick(screen),null)
 f.p.z=27;f.camera(.8,12)
 assert.equal(pick(f.pointer(a.root))?.actor,a)
 f.p.focus={what:'chat'}
 aware.filterHud(f.p,f.eye.position)
 assert.equal(f.p.focus.what,'chat')
})
test('hover label and screen pip stay linked to selection and clear on first-person switch',()=>{
 const f=fixture(),a=f.add(1,26,'Vale')
 f.camera(0)
 const {pick,contact}=f.sight()
 const parts={strong:{},small:{},'.contactCrest':{},'.contactRange':{},'.contactAction':{}}
 const styles=new Map()
 const tag={hidden:true,dataset:{},style:{setProperty:(k,v)=>styles.set(k,v)},firstChild:{},querySelector:k=>parts[k]}
 pick(f.pointer(a.root));observe(f.p,tag)
 assert.equal('overheadContact' in tag.dataset,true)
 assert.match(styles.get('--npc-x'),/%$/)
 assert.equal(parts.strong.textContent,'Vale')
 const at=a.root.position.clone();at.y+=1.1;f.eye.lookAt(at)
 contact.identify(f.p);observe(f.p,tag)
 assert.equal('overheadContact' in tag.dataset,false)
 assert.equal(parts.strong.textContent,'Vale')
})

test('approach and actual Interact use the same selected conversation; other nearby actions retain priority', async()=>{
 const {createTravel}=await import('../dist/game-travel.js')
 const {createInteraction}=await import('../dist/main-interaction.js')
 const f=fixture()
 f.p.x=50;f.p.z=50
 f.p.climate={light:1}
 const visit=f.staff(51,48,'Traveller')
 f.camera(0);const {pick}=f.sight()
 assert.equal(pick({x:.9,y:.9})?.name,'Traveller')
 assert.equal(f.p.contact.nearby,true)
 const noop=()=>{},runtime={p:f.p,iso:{active:true},t:0}
 const {resonance}=createTravel({runtime,sound:{obelisk:noop},land:{},crossers:noop,gates:{focus:noop},obel:{update:noop},
   stories:{focus:noop},emil:{root:{userData:{contact:{name:'Emil'}}}},actions:{focus:noop},registry:{}})
 resonance()
 assert.equal(f.p.focus.text,'Talk to Traveller')
 assert.equal(f.p.focus.contact.name,'Traveller')
 assert.equal(f.p.focus.point.x,visit.position.x)
 let shown,greeted
 f.p.focus.contact.greet=()=>{greeted='Traveller'}
 f.p.contact={name:'Unrelated'}
 const app={mode:'play',p:f.p}
 createInteraction({app,cfg:{},show:id=>{shown=id}}).interact()
 assert.equal(shown,'chat')
 assert.equal(greeted,'Traveller')
 assert.equal(f.p.contact.name,'Traveller')
 pick({x:.9,y:.9})
 const loot=f.p.focus={what:'drop',text:'Search cache'}
 resonance();assert.equal(f.p.focus,loot)
 pick(f.pointer(visit))
 resonance();assert.equal(f.p.focus.what,'chat')
})


test('aimed inspection does not identify an unrelated nearby friendly and resumes the proximity aid on release',()=>{
 const f=fixture(),near=f.add(.6,28.2,'Nearby'),far=f.add(2,25,'Selected')
 f.camera(0,12)
 const {pick}=f.sight()
 const empty={x:.7,y:.85}
 assert.equal(pick(empty)?.actor,near)
 assert.equal(pick(empty,true),null)
 assert.equal(pick(f.pointer(far.root),true)?.actor,far)
 assert.equal(f.p.contact.aimHover,true)
 assert.equal(pick(empty,true),null)
 assert.equal(pick(empty)?.actor,near)
})
test('adjacent aimed labels stay stable across ambiguous mouse movement and switch immediately on a deliberate move',()=>{
 const f=fixture(),a=f.add(-.18,26,'Vale'),b=f.add(.18,26,'Moth')
 f.camera(0,12)
 const {pick}=f.sight()
 assert.equal(pick(f.pointer(a.root),true)?.actor,a)
 for(let i=0;i<40;i++){
  f.camera(i%2?.01:-.01,12)
  const aAt=f.pointer(a.root),bAt=f.pointer(b.root)
  const between={x:(aAt.x+bAt.x)/2+(i%2?.003:-.003),y:(aAt.y+bAt.y)/2}
  assert.equal(pick(between,true)?.actor,a)
 }
 assert.equal(pick(f.pointer(b.root),true)?.actor,b)
 // Never hold a now-hidden or inactive member of the old group.
 b.root.visible=false
 assert.equal(pick(f.pointer(a.root),true)?.actor,a)
})
test('a held hovered contact is cleared immediately if opaque cover intervenes',()=>{
 const f=fixture(),a=f.add(0,26,'Vale')
 const wall=new T.Mesh(new T.BoxGeometry(4,3,.25).translate(0,1.5,28),new T.MeshLambertMaterial())
 wall.geometry.computeBoundingBox();wall.name='Village • masonry and utility lines'
 f.scene.add(wall);wall.visible=false
 f.camera(0,12)
 const {pick}=f.sight()
 const at=f.pointer(a.root)
 assert.equal(pick(at,true)?.actor,a)
 wall.visible=true
 assert.equal(pick(at,true),null)
})
test('the existing visual endpoint dot remains a small dot as the scenic camera zooms out',()=>{
 for(const span of [4.6,10.5,24,32]){
  const camera=new T.OrthographicCamera(-12,12,span/2,-span/2,.1,150)
  const scale=contactMarkerScale(camera)
  // Approximate rendered diameter in the 360p retro buffer. At wide
  // zoom the dot must be visible but not resemble a large hit marker.
  const pixels=2*.033*scale*360/span
  assert.ok(pixels>=2.9&&pixels<5.3)
 }
 assert.equal(contactMarkerScale(new T.PerspectiveCamera()),1)
})


test('distant hover retains its tooltip while independently naming and opening the nearby speaker',async()=>{
 const {createTravel}=await import('../dist/game-travel.js')
 const {createInteraction}=await import('../dist/main-interaction.js')
 const f=fixture()
 f.p.x=50;f.p.z=50;f.p.climate={light:1}
 const near=f.staff(51,48,'Nearby'),far=f.staff(54,45,'Faraway'),other=f.staff(48,48,'Other')
 const wall=new T.Mesh(new T.BoxGeometry(.24,2.2,.12).translate(50.5,ground(50.5,49)+1.1,49),new T.MeshLambertMaterial())
 wall.geometry.computeBoundingBox();wall.name='Village • masonry and utility lines';f.scene.add(wall);wall.visible=false
 f.camera(0)
 const {pick,contact,aware}=f.sight()
 const noop=()=>{},runtime={p:f.p,iso:{active:true,aim:false},t:0}
 const {resonance}=createTravel({runtime,sound:{obelisk:noop},land:{},crossers:noop,gates:{focus:noop},obel:{update:noop},
   stories:{focus:noop},emil:{root:{userData:{contact:{name:'Emil'}}}},actions:{focus:noop},registry:{}})
 function frame(at,aiming=false,focus=null){
  runtime.iso.aim=aiming;f.p.focus=focus;pick(at,aiming)
  resonance();aware.filterHud(f.p,f.eye.position)
 }
 frame(f.pointer(far))
 assert.equal(f.p.contact.name,'Faraway')
 assert.equal(contact.subject,far)
 assert.equal(f.p.interactionContact.name,'Nearby')
 assert.equal(f.p.focus.text,'Talk to Nearby')
 assert.equal(f.p.focus.contact.subject,near)
 assert.equal(f.p.focus.point.x,near.position.x)
 const parts={strong:{},small:{},'.contactCrest':{},'.contactRange':{},'.contactAction':{}},styles=new Map()
 const tag={hidden:true,dataset:{},style:{setProperty:(k,v)=>styles.set(k,v)},firstChild:{},querySelector:k=>parts[k]}
 observe(f.p,tag)
 assert.equal(parts.strong.textContent,'Faraway')
 assert.match(styles.get('--npc-x'),/%$/)
 let shown,greeted
 f.p.focus.contact.greet=()=>{greeted='Nearby'}
 const app={mode:'play',p:f.p}
 createInteraction({app,cfg:{},show:id=>{shown=id}}).interact()
 assert.equal(shown,'chat')
 assert.equal(greeted,'Nearby')
 assert.equal(f.p.contact.name,'Nearby')
 // Explicit nearby pointing overrides the proximity fallback.
 frame(f.pointer(other))
 assert.equal(f.p.contact.name,'Other')
 assert.equal(f.p.focus.text,'Talk to Other')
 const loot={what:'drop',text:'Search cache'}
 frame(f.pointer(far),false,loot)
 assert.equal(f.p.focus,loot)
 // Looking at a far contact while aiming cannot silently pick a near one.
 frame(f.pointer(far),true)
 assert.equal(f.p.contact.name,'Faraway')
 assert.equal(f.p.interactionContact,null)
 assert.equal(f.p.focus,null)
 // If aim is pressed before the next render, a stale fallback cannot open.
 frame(f.pointer(far))
 shown=null;app.game={iso:{active:true,aim:true}}
 createInteraction({app,cfg:{},show:id=>{shown=id}}).interact()
 assert.equal(shown,null)
 assert.equal(f.p.contact.name,'Faraway')
 // The actual focus is independently revalidated after contact collection.
 wall.visible=true
 aware.filterHud(f.p,f.eye.position)
 assert.equal(f.p.focus,null)
 assert.equal(f.p.contact.name,'Faraway')
 // With a wall already present, choose the other visible nearby friendly.
 frame(f.pointer(far))
 assert.equal(f.p.contact.name,'Faraway')
 assert.equal(f.p.focus.text,'Talk to Other')
 // Return into first person clears the transient overhead action candidate.
 wall.visible=false
 frame(f.pointer(far))
 const aim=far.position.clone();aim.y+=1.1;f.eye.lookAt(aim)
 contact.identify(f.p)
 assert.equal(f.p.interactionContact,null)
})

test('transient overhead recipient with scene refs never enters the save snapshot',async()=>{
 const {snapshot}=await import('../dist/vault.js')
 const {fresh}=await import('../dist/gear.js')
 const f=fixture(),near=f.staff(1,28,'Nearby'),far=f.staff(4,25,'Faraway')
 f.camera(0);const {pick}=f.sight();pick(f.pointer(far))
 assert.equal(f.p.interactionContact.subject,near)
 const p=Object.assign(fresh(),f.p,{known:new Set(),seen:new Set()})
 const raw=snapshot(p,{dens:[],indoors:()=>null},0)
 assert.equal(Object.hasOwn(raw.data,'interactionContact'),false)
 assert.equal(Object.hasOwn(raw.data,'contact'),false)
 assert.doesNotThrow(()=>JSON.stringify(raw))
})


test('patrol trade dispatch uses the named action recipient, not the inspected actor',async()=>{
 const {createInteraction}=await import('../dist/main-interaction.js')
 const near={name:'Nearby',faction:'Merc'},far={name:'Faraway',faction:'Merc'}
 const squad={brake:0},obj={kind:'patrol',squad:0,id:'patrol0',name:'Nearby · Patrol'}
 const p={life:{squads:[squad]},focus:{what:'market',obj,contact:near},contact:far}
 const app={mode:'play',p,cfg:{}};let mode
 createInteraction({app,cfg:{},show:v=>mode=v}).interact()
 assert.equal(mode,'market')
 assert.equal(p.contact,near)
 assert.equal(app.place,obj)
 assert.equal(squad.met,true)
})
