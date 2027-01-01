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

import {soundscape,tinAlarmGain,tinAlarmRange} from '../dist/sound.js'

test('tin alarms retain near-field volume then fade smoothly to silence at 30 m',()=>{
 assert.equal(tinAlarmRange,30)
 assert.equal(tinAlarmGain(0),1)
 assert.equal(tinAlarmGain(4),1)
 assert.ok(tinAlarmGain(18)<.5)
 assert.ok(tinAlarmGain(25)<.1)
 assert.equal(tinAlarmGain(30),0)
 assert.equal(tinAlarmGain(100),0)
 for(let d=0;d<60;d+=.25)assert.ok(tinAlarmGain(d)>=tinAlarmGain(d+.25))
})

test('actual audio route gates only tin alarms and follows listener movement',t=>{
 const old=globalThis.AudioContext,fired=[]
 t.after(()=>{if(old===undefined)delete globalThis.AudioContext;else globalThis.AudioContext=old})
 const param=()=>({value:0,setTargetAtTime(v){this.value=v}})
 const node=()=>({connect(n){this.target=n;return n},disconnect(){},gain:param(),frequency:param(),Q:param(),delayTime:param(),playbackRate:param(),pan:param(),threshold:param(),knee:param(),attack:param(),ratio:param(),release:param()})
 let ctx
 globalThis.AudioContext=class{
  state='running';currentTime=10
  constructor(){ctx=this}
  resume(){}
  createGain=node;createDelay=node;createBiquadFilter=node;createStereoPanner=node;createDynamicsCompressor=node
  createBuffer(channels,n,rate){const data=new Float32Array(n);return {getChannelData:()=>data,sampleRate:rate,length:n,numberOfChannels:channels}}
  createBufferSource(){return {...node(),start(){fired.push(this)},stop(){}}}
 }
 const sound=soundscape(undefined,undefined,true)
 sound.scene('audition');sound.unlock()
 const camera={position:{x:0,y:1.6,z:0},rotation:{x:0,y:0,z:0}}
 const listen=()=>sound.listen({climate:{}},camera,false,0,null,{},()=> 'dirt')
 listen()
 sound.cue('tinAlarm',.46,1,0,{x:31,y:.3,z:0})
 assert.equal(fired.length,0,'outside radius creates no voice')
 sound.cue('tinAlarm',.46,1,0,{x:4,y:.3,z:0})
 assert.equal(fired.length,1)
 const local=fired[0].target
 assert.equal(local.gain.value,.46)
 camera.position.x=-14;ctx.currentTime+=.2;listen()
 assert.ok(Math.abs(local.gain.value-.46*tinAlarmGain(18))<1e-10)
 camera.position.x=-30;ctx.currentTime+=.2;listen()
 assert.equal(local.gain.value,0,'voice fades as listener leaves radius')
 sound.cue('click',.2,1,0,{x:100,y:.3,z:0})
 assert.equal(fired.length,2,'generic spatial cue remains unaffected')
})
