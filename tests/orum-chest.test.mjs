import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Scene,Vector3,Raycaster,PerspectiveCamera} from '../dist/lib/three.module.min.js'
import {tavern} from '../dist/tavern.js'
import {buildVillage} from '../dist/village.js'
import {field} from '../dist/field.js'
import {collision} from '../dist/movement.js'
import {fresh} from '../dist/gear.js'
import {initRun} from '../dist/orders.js'
import {conditions} from '../dist/sector.js'
import {snapshot} from '../dist/vault.js'

test('Eighth Horn chest is reachable from the street and pays exactly once per opening',t=>{
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
 t.after(()=>{delete globalThis.document;delete globalThis.Path2D})
 const scene=new Scene(),town=buildVillage(scene,[])
 const bar=tavern(scene,town.walls),chest=bar.orumChest,phys=collision(town.walls)
 const land={...town,orumChest:chest,indoors:()=>town.rooms[1],dens:[],fields:[],features:[],ruins:[],shadow:()=>new Group()}
 const awards=[],cues=[]
 const world=field(scene,land,phys,{cue:id=>cues.push(id)},{},{},null,{focus:()=>null})
 const p={...fresh(),credits:37,elapsed:1,climate:conditions(1),known:new Set(),seen:new Set(),ledger:[],award:(id,n)=>awards.push([id,n])}
 initRun(p)
 // The door, eastward welcome mat, passage to Emil and right turn to the chest stay clear.
 for(const [ax,az,bx,bz] of [[6,23,10.6,23],[10.6,23,10.6,chest.z],[10.6,23,10.6,20.2],[10.6,20.2,12.2,20.2]]){
  for(let i=0;i<=64;i++)assert.ok(!phys.blocked(ax+(bx-ax)*i/64,az+(bz-az)*i/64))
 }
 assert.ok(phys.blocked(chest.x,chest.z))
 const lid=bar.root.getObjectByName('Eighth Horn • Orum chest lid')
 const bound=()=>new Box3().setFromObject(lid,true)
 assert.ok(bound().max.y<.77)
 const p1={x:10.6,z:chest.z,yaw:Math.PI/2,pitch:-.63,stance:0}
 const eye=new Vector3(p1.x,1.67,p1.z)
 const aim=new Vector3(chest.x,.745,chest.z).sub(eye).normalize()
 bar.root.updateMatrixWorld(true)
 const ray=new Raycaster(eye,aim);ray.camera=new PerspectiveCamera()
 assert.equal(ray.intersectObject(bar.root)[0].object.parent,lid)
 Object.assign(p,p1)
 const focus=world.focus(p)
 assert.equal(focus?.what,'orumChest')
 assert.match(focus.text,/50,000 Orum/)
 for(const state of [{x:7.99},{x:12.66},{yaw:-Math.PI/2},{pitch:.5}]){
  Object.assign(p,p1,state)
  assert.notEqual(world.focus(p)?.what,'orumChest')
  assert.equal(world.open(p,focus),null)
 }
 Object.assign(p,p1)
 assert.deepEqual(world.open(p),{what:'orumChest',list:[]})
 assert.equal(p.focus,null)
 assert.equal(world.open(p,focus),null)
 p.elapsed+=.48
 world.display(p,p.elapsed,[])
 assert.ok(bound().max.y>1.22&&bound().min.x>8.74)
 assert.notEqual(world.focus(p)?.what,'orumChest')
 assert.equal(p.credits,50037)
 assert.deepEqual(awards,[['cr',50000]])
 assert.deepEqual(cues,['click'])
 assert.equal(p.ledger[0].amount,50000)
 assert.equal(snapshot(p,land,p.elapsed).data.credits,50037)
 p.elapsed+=1.3
 world.display(p,p.elapsed,[])
 assert.ok(bound().max.y<.77)
 assert.equal(world.open(p)?.what,'orumChest')
 assert.equal(p.credits,100037)
 assert.equal(awards.length,2)
})
