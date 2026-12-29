import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stanceFrame,fillLine,paintVitals,followStance,thermalTitle} from '../dist/field-vitals.js'
import {plateInfo} from '../dist/stance-plate.js'
import {insignia} from '../dist/allegiances.js'
import {fresh,stats,xpNext} from '../dist/gear.js'
import {applyColdCap} from '../dist/thermal.js'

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
test('no visible HP text, actionable exposure warnings and no writes to player state',()=>{
 const messages=[],nop=()=>{},gradient={addColorStop:nop}
 const ctx=new Proxy({canvas:{width:700,height:392},fillText:t=>messages.push(String(t)),createRadialGradient:()=>gradient,createLinearGradient:()=>gradient},{get(o,k){return k in o?o[k]:nop}})
 const draw=paintVitals(ctx,{}, {getContext:()=>ctx},class {},insignia[3])
 for(const [n,warnings,v,title] of [[95,0,0,'TEMPERATE'],[21,0,.4,'HOT'],[20,3,-1,'FROSTBITE RISK'],[0,3,1,'EXHAUSTION RISK']]){
  const p=fresh();stats(p);Object.assign(p,{hunger:n,thirst:n,sleep:n,stance:1,hp:47})
  p.thermal.value=v;applyColdCap(p)
  const snapshot=structuredClone(p)
  messages.length=0;draw(p,'Operative',xpNext(p))
  assert.equal(messages.filter(t=>t==='!').length,2*warnings)
  assert.ok(!messages.includes('47')&&!messages.includes('/ '+p.maxHP))
  assert.ok(messages.includes(title))
  assert.deepEqual(p,snapshot)
 }
 assert.equal(thermalTitle({exhausted:true,value:.82}),'HEAT EXHAUSTION')
 assert.equal(thermalTitle({frostbite:true,value:-.83}),'FROSTBITE')
})

test('stamina uses only the segmented arc and leaves the surplus area clear',()=>{
 const labels=[],symbols=[],arcs=[],nop=()=>{},gradient={addColorStop:nop}
 let currentArc
 const ctx=new Proxy({canvas:{width:700,height:392},fillText:t=>labels.push(String(t)),
  fill:shape=>{if(shape)symbols.push(shape)},arc:(x,y,r)=>{currentArc=r},beginPath:()=>{currentArc=0},
  stroke(){if(currentArc===72)arcs.push(this.strokeStyle)},
  createRadialGradient:()=>gradient,createLinearGradient:()=>gradient},{get(o,k){return k in o?o[k]:nop}})
 const draw=paintVitals(ctx,{}, {getContext:()=>ctx},class {constructor(d){this.d=d}},insignia[3])
 const p=fresh();stats(p);p.maxSt=114
 for(const [st,n] of [[114,32],[57,16],[0,0]]){
  p.st=st;arcs.length=labels.length=symbols.length=0
  draw(p,'Operative',xpNext(p))
  assert.equal(arcs.filter(v=>v==='#c0d69b').length,n)
  assert.ok(!labels.includes(String(st))&&!labels.includes('114'))
  assert.equal(symbols.length,3) // fork, water and rest
 }
})
