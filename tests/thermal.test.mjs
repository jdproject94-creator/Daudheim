import test from 'node:test'
import assert from 'node:assert/strict'
import {biome} from '../dist/biomes.js'
import {conditions} from '../dist/sector.js'
import {fresh,stats,use,canConsume} from '../dist/gear.js'
import {initRun,survive,eatBeforeRest,sleepFor,restPlan} from '../dist/orders.js'
import {headwind,travelStep,underCover} from '../dist/movement.js'
import {ground} from '../dist/terrain.js'
import {snapshot,restore} from '../dist/vault.js'
import {thermalStep,applyColdCap,newThermal,exposureLimit,thermalRelief,heatPace,foodRate,waterRate,sleepRate} from '../dist/thermal.js'

const open={features:[],ruins:[],dens:[],indoors:()=>null}
const close=(a,b,epsilon=1e-8)=>assert.ok(Math.abs(a-b)<epsilon,a+' vs '+b)
function player(z=0,elapsed=480){
 const p=fresh()
 initRun(p);stats(p)
 Object.assign(p,{z,x:0,y:0,yaw:0,stance:0,sprint:0,known:new Set(),seen:new Set(),elapsed})
 p.climate=conditions(elapsed,elapsed,p)
 return p
}
const spin=(p,seconds,against=0,shade=false)=>{
 const {n,s}=biome(p.x,p.z)
 thermalStep(p,seconds,n,s,false,null,null,against,shade)
}

test('real fronts and the biome field continuously weight the north, south and Tor',()=>{
 for(const [sign,time] of [[-1,720],[1,0]]){
  const pole=player(sign*1340,time),mid=player(0,time),edge=player(sign*805,time)
  for(const p of [pole,edge,mid])spin(p,60)
  close(pole.thermal.value,sign*.5)
  close(mid.thermal.value,sign*.1)
  assert.ok(edge.thermal.value*sign>.1&&edge.thermal.value*sign<.5)
 }
 const south=player(1150),north=player(-1150,950),mid=player()
 for(const p of [south,north,mid])spin(p,60)
 close(south.thermal.value,.2)
 assert.ok(north.thermal.value<-.2) // rain displaces the mist but the biome stays cold
 close(mid.thermal.value,0)
})

test('resolved motion against each front adds up to 15% to only the weather term',()=>{
 for(const [sign,time] of [[-1,720],[1,0]]){
  const p=player(0,time),c=p.climate
  close(headwind(c,0,0),0)
  close(headwind(c,0,sign),1)
  close(headwind(c,0,-sign),0)
  close(headwind(c,1,0),0)
  close(headwind(c,-1,0),0)
  assert.ok(headwind(c,.4,sign)>0&&headwind(c,.4,sign)<1)
  spin(p,60,1)
  close(p.thermal.value,sign*.115);assert.equal(p.thermal.against,1)
  const edge=player(sign*1340,time)
  spin(edge,60,1);close(edge.thermal.value,sign*(.4+.6*1.15)/2)
 }
 const dry=player(1340)
 spin(dry,60,1);close(dry.thermal.value,.2);close(dry.thermal.against,0)
})

test('shade halves heat gain, walls, roofs and shelter protect the body at the correct height',()=>{
 const p=player(1190,0),q=player(1190,0)
 spin(p,60,0,true);spin(q,60)
 close(p.thermal.value,q.thermal.value/2)
 assert.equal(p.thermal.shaded,true)
 const deck={...open,shelterMap:{staticAt:()=>ground(p.x,p.z)+2.9}}
 assert.ok(underCover(p,deck))
 assert.ok(underCover(p,open,{ridge:3}))
 p.y=3;assert.ok(!underCover(p,deck,{ridge:3}))
 thermalStep(p,1,0,1,true,null,null,1,true)
 assert.equal(p.thermal.against,0);assert.equal(p.thermal.shaded,false)
 assert.ok(p.thermal.value<.25)
 thermalStep(p,45,0,1,true)
 close(p.thermal.value,0)
})

test('rain and immersion soak clothing, shelter keeps rain off, fire dries and warms',()=>{
 const rain=player(0,1290),shelter=player(0,1290)
 thermalStep(shelter,60,0,0,true)
 close(shelter.thermal.wet,0)
 spin(rain,60)
 close(rain.thermal.wet,1)
 const wet=player(-1340),dry=player(-1340)
 wet.afloat=1;spin(wet,4);close(wet.thermal.wet,1)
 wet.thermal.value=0;spin(wet,60);spin(dry,60)
 close(wet.thermal.value,-.75);close(dry.thermal.value,-.5)
 wet.afloat=0;wet.nearHeat=true;spin(wet,30)
 close(wet.thermal.value,0);close(wet.thermal.wet,0)
 const soaked=player(),base=player()
 soaked.thermal.wet=1
 for(const p of [soaked,base]){p.thermal.value=-.6;spin(p,10)}
 assert.ok(soaked.thermal.value<base.thermal.value)
 spin(soaked,180);close(soaked.thermal.wet,0)
})

test('temperature combines with sprint, Fieldcraft, wind and rain without compounding',()=>{
 for(const v of [-1,-.5,0,.5,1]){
  const p=player(0,940)
  p.thermal.value=v;p.sprint=1;p.skills.survival=10
  const {hunger,thirst,sleep}=p
  survive(p,10,{})
  close(hunger-p.hunger,11.04/300*9*(1+Math.max(0,-v)))
  close(thirst-p.thirst,15.12/300*9*(1+Math.max(0,v)))
  close(sleep-p.sleep,8.52/300*9)
  for(const sprint of [false,true])for(let j=0;j<8;j++){
   const step=travelStep(p,open,1,0,4,sprint,{})
   close(step.speed,4*.95*(1-.25*Math.max(v,0)))
   close(step.z,-step.speed)
  }
  close(p.climate.effects.move,-5)
  p.inMessel=true
  close(travelStep(p,open,1,0,4,true,{}).speed,4)
 }
})

test('frostbite starts after 45 seconds at the stop and deals 1 HP every five seconds',()=>{
 for(const hz of [1,20,60,144]){
  const p=player(-1340),notices=[],hits=[]
  const note=s=>notices.push(s),sound={hurt:(_p,amount,kind)=>hits.push([amount,kind])}
  const run=sec=>{for(let i=0;i<sec*hz;i++)thermalStep(p,1/hz,1,0,false,note,sound)}
  run(120)
  close(p.thermal.value,-1);close(p.thermal.seconds,0)
  assert.equal(p.hp,67);assert.equal(p.maxHP,67);assert.equal(notices.length,1)
  run(44);assert.equal(p.thermal.frostbite,false)
  run(1);assert.equal(p.thermal.frostbite,true)
  run(4);assert.equal(p.hp,67)
  run(1);assert.equal(p.hp,66)
  run(10);assert.equal(p.hp,64)
  assert.equal(notices.length,2);assert.deepEqual(hits,Array(3).fill([1,'strain']))
  assert.equal(foodRate(p),2);assert.equal(waterRate(p),1);assert.equal(heatPace(p),1)
 }
})

test('heat reaches −25% speed and doubles rest drain only after sustained maximum heat',()=>{
 const p=player(1350,0)
 spin(p,164);close(p.thermal.seconds,44);assert.equal(sleepRate(p),1)
 assert.equal(heatPace(p),.75);assert.equal(foodRate(p),1);assert.equal(waterRate(p),2)
 thermalRelief(p,'water');close(p.thermal.value,.88);close(p.thermal.seconds,0)
 spin(p,14.4+exposureLimit);assert.ok(p.thermal.exhausted)
 const sleep=p.sleep
 survive(p,10,{});close(sleep-p.sleep,7.32/300*2*10)
 assert.equal(p.hp,100)
 for(let i=0;i<2;i++)thermalRelief(p,'water')
 assert.equal(sleepRate(p),2)
 thermalRelief(p,'water');assert.equal(sleepRate(p),1)
})

test('only withheld HP returns after warming and neither lethal damage nor level changes revive',()=>{
 const p=player(-1340)
 p.hp=88;spin(p,120)
 assert.equal(p.thermal.locked,21);assert.equal(p.hp,67)
 p.hp-=5
 for(let i=0;i<12;i++)stats(p)
 assert.equal(p.hp,62);assert.equal(p.thermal.locked,21)
 p.level++;p.skills.vitality++
 stats(p);assert.equal(p.baseHP,104);assert.equal(p.maxHP,70)
 thermalStep(p,45,1,0,true)
 assert.equal(p.maxHP,104);assert.equal(p.hp,83);assert.equal(p.thermal.locked,0)
 const injured=player(-1340)
 injured.hp=31;spin(injured,120);assert.equal(injured.thermal.locked,0)
 injured.nearHeat=true;spin(injured,25);assert.equal(injured.hp,31)
 const lethal=player(-1340)
 spin(lethal,165);lethal.hp=1;spin(lethal,5)
 assert.equal(lethal.thermal.locked,0);assert.equal(lethal.hp,0)
 lethal.thermal.value=0;applyColdCap(lethal);assert.equal(lethal.hp,0)
})

test('water and all meal actions help despite full hunger or thirst, once, without overshoot',()=>{
 for(const id of ['water','porridge','stew','ration','roast']){
  const p=player()
  p[id]=2;p.thirst=p.hunger=100
  assert.ok(!canConsume(p,id))
  const dir=id==='water'?1:-1
  p.thermal.value=.2*dir;applyColdCap(p)
  assert.ok(canConsume(p,id));assert.ok(use(p,id))
  assert.equal(p[id],1);close(p.thermal.value,.08*dir)
  assert.ok(eatBeforeRest(p,id));assert.equal(p[id],0);close(p.thermal.value,0)
  assert.equal(p.hp,100)
 }
 const p=player()
 p.hunger=p.thirst=100;p.thermal.value=-.4
 assert.ok(!canConsume(p,'water'))
 p.thermal.value=.4
 assert.ok(!canConsume(p,'ration'))
})

test('save, reload and bedding preserve the actual wound and damage timer, no stale contact flags',()=>{
 const p=player(-1340)
 spin(p,174,1);p.thermal.tick=4.5;p.thermal.wet=.95
 const before=p.hp
 const saved=snapshot(p,open,0)
 const q=player()
 restore(q,JSON.parse(JSON.stringify(saved)),open,0,()=>{})
 assert.equal(q.thermal.against,0);assert.equal(q.thermal.wet,.95)
 assert.equal(q.hp,before);assert.ok(q.thermal.frostbite)
 spin(q,.5);assert.equal(q.hp,before-1)
 assert.equal(saved.data.thermal.tick,4.5)
 const plan=restPlan(q,1)
 assert.ok(sleepFor(q,1))
 close(q.thirst,plan.thirst);close(q.hunger,plan.hunger);close(q.sleep,plan.sleep)
 assert.equal(q.hp,before-1+33);assert.equal(q.maxHP,100)
 assert.deepEqual(q.thermal,newThermal())
 delete saved.data.thermal
 restore(q,saved,open,0,()=>{});assert.deepEqual(q.thermal,newThermal())
})

test('paused or inactive states accrue no condition or wetness, invalid save values are bounded',()=>{
 const p=player(-1340);spin(p,167)
 const state=structuredClone(p.thermal)
 spin(p,0);assert.deepEqual(p.thermal,state)
 p.inMessel=true;spin(p,200);assert.deepEqual(p.thermal,state)
 p.hp=0;p.inMessel=false;spin(p,200);assert.deepEqual(p.thermal,state)
 const invalid=newThermal({value:NaN,wet:-Infinity,tick:Infinity,seconds:90,locked:77,frostbite:true})
 assert.deepEqual(invalid,newThermal())
})

test('boot-height water and raised footing keep clothes dry while wading is slower than swimming',()=>{
 const p=player()
 p.immersion=.2;spin(p,8);close(p.thermal.wet,0)
 p.immersion=.75;spin(p,4);close(p.thermal.wet,.5)
 p.immersion=1.28;spin(p,2);close(p.thermal.wet,1)
 p.immersion=0;p.afloat=1;spin(p,90);close(p.thermal.wet,.5)
})

test('Gjallarhorn heat starts at rupture, stops at cover and respects starting temperature',()=>{
 for(const hz of [10,60,144]){
  const p=player()
  p.climate={}
  p.emission={left:17,sheltered:false}
  thermalStep(p,2,0,0)
  close(p.thermal.value,0)
  p.emission.left=16
  for(let i=0;i<5*hz;i++)thermalStep(p,1/hz,1,0,false,null,null,0,true)
  close(p.thermal.value,1)
  close(p.thermal.seconds,0)
  assert.equal(p.thermal.exhausted,false)
  assert.equal(p.hp,100)
  p.emission.sheltered=true
  thermalStep(p,1,0,0,true)
  close(p.thermal.value,1-1/45)
  p.emission.sheltered=false
  p.thermal=newThermal({value:-1})
  thermalStep(p,5,1,0)
  close(p.thermal.value,0)
  p.emission=null
  thermalStep(p,1,0,0)
  close(p.thermal.value,0)
 }
})
