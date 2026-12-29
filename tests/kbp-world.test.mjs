import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Box3,Triangle,Vector3} from '../dist/lib/three.module.min.js'
import {guns,gunSound} from '../dist/arsenal.js'
import {kbpDuration,kbpEvents,kbpTactical,kbpStroke} from '../dist/kbp-cycle.js'
import {caches} from '../dist/caches.js'
import {patrolModel} from '../dist/patrol.js'
import {stashUnits,recover} from '../dist/drop.js'
import {itemIcon,items,prices,fresh,stats} from '../dist/gear.js'
import {initRun,receive,stock,byId} from '../dist/orders.js'
import {restore,snapshot} from '../dist/vault.js'
import {conditions} from '../dist/sector.js'
import {spec} from '../dist/rig.js'

const land={features:[],ruins:[],dens:[],fields:[],indoors:()=>true}
function player(){
 const p=fresh()
 initRun(p);stats(p)
 return Object.assign(p,{elapsed:0,x:0,z:0,yaw:0,hp:100,opening:false,climate:conditions(0),known:new Set(),seen:new Set(),ledger:[]})
}
test('KBP-9 inherits owned sidearm IDs, saved ammunition, reserve stack, prices and fittings',()=>{
 const before=player()
 assert.equal(guns.pm.name,'KBP-9')
 assert.equal(guns.pm.cap,13)
 assert.equal(prices.pm,guns.pm.price)
 assert.equal(before.mag.pm,13)
 assert.equal(items.rounds[0],'9×19 mm')
 assert.match(items.rounds[2],/KBP-9/)
 assert.match(items.pm[3],/SEMI · 9×19/)
 assert.ok(stock(before,byId('vesna'),'guns').includes('pm'))
 const calls=[]
 gunSound({cue:(...args)=>calls.push(args)},'pm')
 assert.deepEqual(calls,[['kbp-shot',.88]])
 before.mag.pm=8
 before.rounds=19
 receive(before,'pm',1,{loaded:3,mounts:{rail:'rail'}})
 const copy=before.bag.at(-1)
 const p=player()
 restore(p,JSON.parse(JSON.stringify(snapshot(before,land,0))),land,0,()=>{})
 assert.equal(p.gear.pm,'pm')
 assert.equal(p.mag.pm,8)
 assert.equal(p.mag[copy],3)
 assert.equal(p.mounts[copy].rail,'rail')
 assert.equal(p.rounds,19)
 assert.equal(spec(p,copy).reload,kbpTactical)
 p.mag[copy]=0
 assert.equal(spec(p,copy).reload,kbpDuration)
 assert.match(itemIcon(copy,p.mounts[copy]),/KBP-9.*9x19mm/)
 assert.doesNotMatch(itemIcon('falcon')+itemIcon('kestrel'),/KBP-9/)
})
test('One field bag can display a KBP-9 and a Talon and release either independently',()=>{
 const scene=new Scene()
 const loot=caches(scene,land,{clear:()=>true,blocked:()=>false},{cue(){}},{})
 const p=player()
 loot.reset(p)
 receive(p,'pm',1,{loaded:7,mounts:{}})
 const copy=p.bag.at(-1)
 receive(p,'val',1,{loaded:11,mounts:{}})
 assert.match(stashUnits(p,copy,1),/KBP-9/)
 assert.match(stashUnits(p,'val',1),/SP-Talon/)
 const pistol=scene.getObjectByName('KBP-9 · field stash')
 assert.ok(pistol?.isMesh)
 const size=new Box3().setFromObject(pistol)
 assert.ok(size.max.y-size.min.y>.18&&size.max.y-size.min.y<.20)
 const bag=loot.open(p,loot.focus(p).obj)
 recover(p,bag.list.shift());loot.changed(p,bag)
 assert.equal(p.mag[copy],7)
 assert.equal(scene.getObjectByName(pistol.name),undefined)
 assert.ok(scene.getObjectByName('SP-Talon · field stash'))
})
// Compare the actual glove vertices with the animated part in weapon space.
// A matching wrist transform alone can conceal a gap between palm and steel.
function touches(hand,surface,[start,end]){
 const glove=hand.children[0].geometry.attributes.position
 const {index,attributes:{position}}=surface.geometry
 const point=new Vector3(),nearest=new Vector3(),triangle=new Triangle()
 for(let i=0;i<index.count;i+=3){
  if(index.getX(i)<start||index.getX(i)>=end)continue
  triangle.a.fromBufferAttribute(position,index.getX(i))
  triangle.b.fromBufferAttribute(position,index.getX(i+1))
  triangle.c.fromBufferAttribute(position,index.getX(i+2))
  for(let j=0;j<glove.count;j++){
   point.fromBufferAttribute(glove,j).applyMatrix4(hand.matrix)
   triangle.closestPointToPoint(point,nearest)
   if(point.distanceTo(nearest)<.002)return true
  }
 }
 return false
}
test('Carried KBP-9 separates slide and retained magazine motion and resets to rifle geometry',t=>{
 const model=patrolModel(3,'pm')
 t.after(model.dispose)
 const joint=name=>model.root.getObjectByName(name)
 const gun=joint('weapon').children.find(o=>o.isMesh)
 const bind=gun.geometry
 const state={phase:0,stride:0,walk:0,duck:0,hit:0,death:0,recoil:0,ready:1,pitch:0,poseNear:true}
 function pose(at,extra={}){
  model.pose({...state,reloadProgress:at/kbpDuration,...extra},at)
  model.root.updateMatrixWorld(true)
 }
 const {slide,ranges}=bind.userData
 const shift=(axis,i)=>gun.geometry.attributes.position[axis](i)-bind.attributes.position[axis](i)
 pose(.6)
 assert.ok(touches(joint('hand1'),gun,ranges))
 assert.equal(shift('getZ',slide[0]),0)
 assert.ok(shift('getY',ranges[0])<-.12)
 pose(kbpEvents.releaseSlide)
 assert.ok(touches(joint('hand1'),gun,slide))
 assert.ok(Math.abs(shift('getZ',slide[0])+kbpStroke*.01)<1e-6)
 assert.equal(shift('getY',ranges[0]),0)
 pose(0)
 assert.equal(gun.geometry,bind)
 pose(0,{rifle:'stk47'})
 assert.notEqual(gun.geometry,bind)
 pose(0,{rifle:'pm'})
 assert.equal(gun.geometry,bind)
})
