import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {recognition} from '../dist/recognition.js'
import {fieldAwareness} from '../dist/field-awareness.js'
import {collision} from '../dist/movement.js'
import {ground} from '../dist/terrain.js'
import {observe} from '../dist/contacts.js'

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
  const pick=at=>{contact.identifyOverhead(p,view,at,aware.canSee);return p.contact}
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
