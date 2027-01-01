import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stanceFrame,fillLine,paintVitals,drainTracker,drainTier,followStance,thermalTitle} from '../dist/field-vitals.js'
import {plateInfo} from '../dist/stance-plate.js'
import {fresh,stats} from '../dist/gear.js'

test('the whole-body percentage survives the entire crouch and different health caps',()=>{
 for(let i=0;i<plateInfo.tops.length;i++){
  const head=fillLine(i,0,125),feet=fillLine(i,125,125)
  assert.equal(feet,196)
  assert.equal(fillLine(i,189,125),feet)
  assert.equal(fillLine(i,-4,125),head)
  for(const hp of [2,33,50,76,99,123]){
   assert.ok(Math.abs((fillLine(i,hp,125)-head)/(feet-head)-hp/125)<1e-6)
  }
  assert.equal(fillLine(i,80,160),fillLine(i,50,100))
 }
})
test('all universal stencil poses fit the common baseline and fill bounds',async()=>{
 const {default:sharp}=await import('sharp')
 const {data,info}=await sharp('dist/operative-stance.png').ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const {columns,w,h,tops}=plateInfo
 assert.equal(info.width,w*columns);assert.equal(info.height,Math.ceil(tops.length/columns)*h)
 for(let i=0;i<tops.length;i++){
  let a=h,b=-1,n=0
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(data[((Math.floor(i/columns)*h+y)*info.width+(i%columns)*w+x)*4+3]){
    a=Math.min(a,y);b=Math.max(b,y);n++
    assert.ok(x>1&&x<w-2)
   }
  }
  assert.ok(n>3000)
  assert.ok(Math.abs(a-fillLine(i,0,100))<=1)
  assert.equal(b+1,fillLine(i,100,100))
  if(i)assert.ok(Math.abs(tops[i]-tops[i-1])<=2)
 }
})
test('damping is frame-rate independent and handles reversal, swimming and reduced motion',()=>{
 const p={stance:0}
 for(const fps of [30,60,144]){
  const memory={}
  assert.equal(followStance(memory,p,0),0)
  const up=[]
  for(let i=1;i<=fps*.5;i++)up.push(followStance(memory,{stance:1},1000*i/fps))
  assert.deepEqual(up,[...up].sort((a,b)=>a-b))
  assert.equal(up.at(-1),36)
  assert.equal(followStance(memory,p,520,true),0)
 }
 const m={}
 followStance(m,p,0)
 const midway=followStance(m,{stance:1},75)
 assert.ok(midway>14&&midway<24)
 assert.ok(Math.abs(midway-followStance(m,p,82))<4)
 assert.equal(followStance(m,p,350),0)
 assert.equal(stanceFrame({stance:1,afloat:.7}),0)
 assert.equal(stanceFrame({stance:1,gear:{vest:'vest'}}),stanceFrame({stance:1,gear:{vest:'heavy'}}))
})
test('one health display, hit feedback, hotbar and field readouts remain in the game',()=>{
 const html=readFileSync('dist/index.html','utf8')
 assert.doesNotMatch(html,/id="(?:fieldPortrait|nutrition|hpText|stText)"|class="vitals"/)
 for(const name of ['fieldVitals','hotbar','status','fieldCam','wound','aim','ammo'])assert.equal(html.split('id="'+name+'"').length,2)
})
test('each warning measures the thermal multiplier at the same exertion',()=>{
 assert.deepEqual([1,1.2499,1.25,1.7499,1.75,2].map(r=>drainTier(20,r)),[0,0,1,1,2,2])
 const update=drainTracker(),p=fresh()
 Object.assign(p,{sprint:1,hunger:20,thirst:12,sleep:87})
 const step=(v,ms)=>{p.thermal.value=v;return update(p,ms)}
 assert.equal(step(0,0),0)
 assert.equal(step(0,1000),0)
 assert.equal(step(-.25,1010),0)
 assert.equal(step(-.25,1710),1)
 assert.equal(step(-.75,1800),1)
 assert.equal(step(-.74,2200),1)
 assert.equal(step(-.75,2300),1)
 assert.equal(step(-.75,3000),2)
 p.hunger=0
 assert.equal(step(-1,3001),0)
 step(.25,3100)
 assert.equal(step(.25,3800),1<<2)
 step(.75,3900)
 assert.equal(step(.75,4600),2<<2)
 p.thermal.exhausted=true
 step(1,4700)
 assert.equal(step(1,5400),(2<<2)|(2<<4))
 p.thirst=0
 assert.equal(step(1,5401),2<<4)
 assert.equal(update(structuredClone(p),5402),0)
})
function recorder(){
 const calls=[],nop=()=>{}
 let x,y
 const ctx={setTransform(a,b,c,d,u,v){x=u;y=v},resetTransform:nop,clearRect:nop,
  fill(){calls.push([this.fillStyle,x,y])},
  fillRect(x,y,w,h){calls.push([this.fillStyle,x,y,w,h])},
  drawImage(...args){calls.push(['pose',...args.slice(-4)])}}
 const draw=paintVitals(ctx,{},class {rect(){}})
 return (p,drain=0)=>{calls.length=0;draw(p,true,stanceFrame(p),drain);return calls}
}
test('Watch Marks shows exact low values alongside the warning, never HP text or a false shelter mark',()=>{
 const draw=recorder(),p=fresh();stats(p)
 Object.assign(p,{hunger:90,thirst:20,sleep:21,hp:47})
 p.thermal.value=.4
 const snapshot=structuredClone(p)
 let calls=draw(p,1<<2)
 assert.deepEqual(calls.filter(([k])=>k==='#ff913d'),[['#ff913d',74,40]])
 assert.deepEqual(calls.filter(([k,x,y])=>k==='#ff6241'&&y===50).map(a=>a[1]),[63,69])
 assert.equal(calls.filter(([k])=>k==='pose').length,2)
 assert.ok(!calls.some(([k,x,y])=>k==='#c3d998'&&y===18))
 assert.deepEqual(p,snapshot)
 p.thermal.value=.85
 calls=draw(p,2<<2)
 assert.deepEqual(calls.filter(([k])=>k==='#ff503d'),[['#ff503d',74,38]])
 assert.ok(!calls.some(([k,x,y])=>k==='#c3d998'&&y===18))
 p.thermal.shaded=true
 assert.ok(draw(p).some(([k,x,y])=>k==='#c3d998'&&y===18))
 assert.equal(thermalTitle({exhausted:true,value:.82}),'HEAT EXHAUSTION')
 assert.equal(thermalTitle({frostbite:true,value:-.83}),'FROSTBITE')
})
test('ten stamina marks scale with the current cap and stay legible through exhaustion',()=>{
 const draw=recorder(),p=fresh();stats(p);p.maxSt=114
 for(const [st,n,color] of [[114,10,'#c3d998'],[57,5,'#c3d998'],[1,1,'#ff6241'],[0,0,'#ff6241']]){
  p.st=st
  assert.equal(draw(p).filter(([k,x,y,w,h])=>k===color&&w===5&&h===3).length,n)
 }
})
test('all 37 Watch Marks poses have aligned healthy, locked and damaged pixels',async()=>{
 const {default:sharp}=await import('sharp')
 const {data,info}=await sharp('dist/watch-stance.png').ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const {columns,tops}=plateInfo,rows=Math.ceil(tops.length/columns)
 assert.equal(info.width,columns*47)
 assert.equal(info.height,rows*47*3)
 const stride=data.length/3
 for(let i=0;i<tops.length;i++){
  let count=0
  for(let y=0;y<47;y++)for(let x=0;x<47;x++){
   const j=4*((Math.floor(i/columns)*47+y)*info.width+(i%columns)*47+x)+3
   assert.equal(data[j],data[j+stride])
   assert.equal(data[j],data[j+2*stride])
   if(data[j])count++
  }
  assert.ok(count>250)
 }
})
test('a delayed change invalidates a stationary HUD and updates its accessible description',async t=>{
 const {fieldVitals}=await import('../dist/field-vitals.js')
 let now=0,label
 const nop=()=>{}
 const c={fill:nop,fillRect:nop,clearRect:nop,setTransform:nop,resetTransform:nop,drawImage:nop}
 const canvas={getContext:()=>c,setAttribute:(key,v)=>{if(key==='aria-label')label=v}}
 for(const [key,value] of Object.entries({Image:class {},Path2D:class {rect(){}},window:{}})){
  const prior=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{value,configurable:true})
  t.after(()=>prior?Object.defineProperty(globalThis,key,prior):delete globalThis[key])
 }
 t.mock.method(performance,'now',()=>now)
 const update=fieldVitals(canvas,()=>'Péter',()=>300)
 const p=fresh();stats(p);p.thirst=12;p.thermal.value=.75
 assert.equal(update(p),true)
 assert.match(label,/water 12%, rest/)
 now=699;assert.equal(update(p),false)
 now=700;assert.equal(update(p),true)
 assert.match(label,/water 12%, draining rapidly, rest/)
 now=800;assert.equal(update(p),false)
 p.thermal.value=0
 update(p)
 now=1500;assert.equal(update(p),true)
 assert.doesNotMatch(label,/draining/)
})
