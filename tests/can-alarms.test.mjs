import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from '../dist/lib/three.module.min.js'
import {perimeter,rearm,sentryGear,shakeCans} from '../dist/hearthside.js'

function camp(){
 const home={x:90,z:-52,count:2},root=new Group(),sounds=[]
 sentryGear(home,root,0,{walls:[]})
 const sound={cue(...args){sounds.push(args)}}
 const line=home.lines[0]
 assert.ok(line)
 const point=(distance,y=0)=>line.axial
  ?{x:line.fixed+distance,z:line.centre,y}
  :{x:line.centre,z:line.fixed+distance,y}
 return {home,root,sound,sounds,point}
}

test('the same wire reacts independently to each boot crossing, rearms on exit and permits jumps',()=>{
 const {home,sound,sounds,point}=camp()
 const p={...point(0),elapsed:1}
 assert.equal(perimeter(home,p,sound,point(-.5)),true)
 p.elapsed=2
 assert.equal(perimeter(home,p,sound),false)
 const npc=point(.6,124)
 assert.equal(perimeter(home,npc,sound,point(-.6,124),2),true)
 Object.assign(p,point(.6))
 assert.equal(perimeter(home,p,sound,point(0)),false)
 Object.assign(p,point(-.6),{elapsed:3})
 assert.equal(perimeter(home,p,sound,point(.6)),true)
 Object.assign(p,point(.6,.7),{elapsed:4})
 assert.equal(perimeter(home,p,sound,point(-.6,.7)),false)
 assert.equal(perimeter(home,{x:home.x+8,z:home.z,elapsed:5},sound),false)
 assert.deepEqual(sounds.map(s=>s[0]),['tinAlarm','tinAlarm','tinAlarm'])
 for(const [,,,,origin] of sounds){
  assert.equal(origin.x,point(0).x)
  assert.equal(origin.z,point(0).z)
  assert.ok(Number.isFinite(origin.y))
 }
})

test('cans move on a single batched wire mesh, settle exactly and reset when rearmed',()=>{
 const {home,root,sound,point}=camp()
 const trip=root.getObjectByName('Tripwires')
 assert.equal(trip.children.length,1)
 const {position,color}=trip.children[0].geometry.attributes
 assert.equal(position.count,color.count)
 assert.ok(position.array.every(Number.isFinite))
 const rest=position.array.slice()
 const p={...point(0),elapsed:10}
 assert.equal(perimeter(home,p,sound,point(-.7)),true)
 shakeCans(home,10.1)
 assert.ok(rest.some((v,i)=>v!==position.array[i]))
 shakeCans(home,12)
 assert.deepEqual(position.array,rest)
 rearm(home)
 assert.equal(perimeter(home,p,sound,point(-.7)),true)
 shakeCans(home,10.1)
 rearm(home)
 assert.deepEqual(position.array,rest)
})
