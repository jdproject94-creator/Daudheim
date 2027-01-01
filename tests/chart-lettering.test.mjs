import test from 'node:test'
import assert from 'node:assert/strict'
import {districts} from '../dist/biomes.js'
import {survey} from '../dist/sector.js'
import {belts,sectorName,pointsInView,lettering} from '../dist/chart-lettering.js'

test('map windows follow the twenty named belts, the ice and the town',()=>{
 for(const [key,u,v] of [['n',0,-1],['e',1,0],['s',0,1],['w',-1,0]]){
  for(const [i,r] of [706,862,1042,1210,1400].entries()){
   const x=key==='n'&&i===4?200:r*u,z=r*v,name=districts[key][i+1]
   assert.ok(belts(x,z,184,116).some(b=>b.name===name),name)
  }
 }
 assert.equal(sectorName(-86,-1320),'The Frozen Host')
 assert.equal(sectorName(0,0),'The Tor')
 assert.equal(sectorName(0,310),'Dornwald')
})

test('index requires discovery, separates detail levels and follows the panned window',()=>{
 const x=820,z=1040,p={x,z,seen:new Set(),known:new Set()}
 const camp={name:'Post',kind:'hideout',x,z}
 const room={name:'Shelter',survey:camp,x:x+4,z}
 const note={name:'Generator',x:x+6,z}
 const game={rooms:[room],fieldNotes:[note]}
 const index=(zoom,cx=x)=>pointsInView(p,game,zoom,cx,z,61,42)
 assert.deepEqual(index(5),[])
 survey(p,{features:[]})
 assert.deepEqual(index(4),[])
 p.known.add(camp)
 assert.deepEqual(index(1),[])
 assert.deepEqual(index(2),[camp])
 assert.deepEqual(index(3),[camp])
 assert.deepEqual(index(4),[camp,room])
 assert.deepEqual(index(5),[camp,room,note])
 assert.deepEqual(index(5,x+100),[])
})

test('upper-case tactical tags prioritise the pin, avoid the player and never overlap',()=>{
 const tags=[],ctx={
  save(){},restore(){},translate(){},scale(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},
  measureText(t){return {width:7*t.length}},
  fillRect(x,y,w,h){if(w>2)tags.push({x,y,w,h,color:this.fillStyle})},
  strokeText(t,x,y){
   const w=this.measureText(t).width+4
   tags.push({x:x-w/2,y:y-7.5,w,h:15})
  },
  fillText(t){tags.at(-1).name=t;assert.match(this.font,/^500 .*IM,monospace/)}
 }
 const type=lettering(ctx,2,430,250,-100,-60)
 type.reserve(0,0,15)
 for(let i=0;i<20;i++)type.label('Draugr '+i,0,0)
 type.label('Spur Camp',0,0,1,'#ffd398','target')
 type.paint()
 assert.equal(tags[0].name,'SPUR CAMP')
 assert.equal(tags[0].color,'#ffc278')
 assert.ok(tags.length>1&&tags.length<21)
 const blocked=[{x:185,y:105,w:30,h:30}]
 for(const t of tags){
  assert.ok(t.x>=0&&t.y>=0&&t.x+t.w<=430&&t.y+t.h<=250)
  for(const b of blocked)assert.ok(t.x>=b.x+b.w||b.x>=t.x+t.w||t.y>=b.y+b.h||b.y>=t.y+t.h)
  blocked.push(t)
 }
})

test('short world charts use the free margins for all four district names',()=>{
 const labels=[]
 const ctx={save(){},restore(){},translate(){},scale(){},strokeText(){},
  measureText(text){return {width:8*text.length}},
  fillText(text,x,y){labels.push(text);assert.ok(x<182||x>309);assert.ok(y>0&&y<122)}
 }
 const s=122/3200
 const type=lettering(ctx,s,491,122,-245.5/s,-1600)
 type.reserve(0,0,61)
 // The displaced home label can occupy the west margin if placed first.
 type.label('The Tor · Obelisk',-26/s,0,-1,undefined,'major')
 for(const [key,u,v] of [['n',0,-1],['e',1,0],['s',0,1],['w',-1,0]])
  type.label(districts[key][0],u*1145,v*1145,0,undefined,'district')
 type.paint()
 for(const names of Object.values(districts))assert.ok(labels.includes(names[0].toUpperCase()))
})
