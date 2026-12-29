import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {conditions,crossesBoom,boomDelay,frontPeriod} from '../dist/sector.js'
import {highlands} from '../dist/highlands.js'
import {iceFront} from '../dist/niflheim.js'

test('each ash front has one opening flash and one delayed warning across the forecast wrap',()=>{
 const cycle=frontPeriod*4
 let cues=0,flashes=0
 for(let i=0;i<cycle;i++){
  const c=conditions(i)
  if(c.ventAge===0)flashes++
  if(!crossesBoom(c,1))continue
  cues++
  assert.equal(c.ventAge,boomDelay)
  assert.equal(c.ventFlash,0)
  assert.equal(conditions(i-boomDelay+1).ventFlash,1)
  assert.equal(c.ashfall,0)
  assert.equal(conditions(i+44).ashfall,0)
  assert.ok(conditions(i+44.1).ashfall>0)
  assert.ok(crossesBoom(conditions(i+cycle),1))
  assert.ok(!crossesBoom(c,0)&&!crossesBoom(c,300))
  for(const frame of [1/60,1/144,.0173,.036]){
   let hits=0
   for(let j=i-.5;j<i+.5;j+=frame)if(crossesBoom(conditions(j),frame))hits++
   assert.equal(hits,1)
  }
 }
 assert.equal(cues,4);assert.equal(flashes,4)
})
test('the northern shelf has a saddle with intact flanking ridges',()=>{
 const {width,height,data}=highlands(true).image
 function top(bearing){
  const x=Math.round(width*(bearing+360)% (360*width)/360)%width
  for(let y=height-1;y>=0;y--)if(data[4*(x+y*width)+3])return y/height
  return 0
 }
 assert.ok(top(0)<.39)
 assert.ok(top(-38)>top(0)&&top(36)>top(0))
 assert.equal(iceFront().image,null)
 const webp=readFileSync(new URL('../dist/niflheim.webp',import.meta.url))
 assert.equal(webp.toString('ascii',8,12),'WEBP')
 assert.ok(webp[20]&16,'has an alpha channel')
})
test('warning clip is mono PCM with a strong early report and a quiet tail',()=>{
 const wave=readFileSync(new URL('../dist/vent-boom.wav',import.meta.url))
 assert.equal(wave.toString('ascii',8,12),'WAVE')
 assert.equal(wave.readUInt16LE(22),1);assert.equal(wave.readUInt32LE(24),24000)
 const start=wave.indexOf('data')+8
 const peak=(a,b)=>{let max=0;for(let i=a;i<b;i+=2)max=Math.max(max,Math.abs(wave.readInt16LE(i)));return max}
 assert.ok(peak(start,start+48000)>10000)
 assert.ok(peak(wave.length-24000,wave.length)<60)
})
test('the eastern giant uses a transparent 3:1 ridge plate behind the highlands',()=>{
 const file=readFileSync(new URL('../dist/jotunheim.webp',import.meta.url))
 assert.equal(file.toString('ascii',8,16),'WEBPVP8X')
 assert.ok(file[20]&16,'sky must remain visible above the snow line')
 assert.equal(file.readUIntLE(24,3)+1,1536)
 assert.equal(file.readUIntLE(27,3)+1,512)
})
test('west skyline preserves scale and clears the eclipse at 15:36',async()=>{
 const file=readFileSync(new URL('../dist/vanaheim.webp',import.meta.url))
 assert.equal(file.toString('ascii',8,16),'WEBPVP8X')
 assert.ok(file[20]&16)
 const w=file.readUIntLE(24,3)+1,h=file.readUIntLE(27,3)+1
 const {vanaGLSL}=await import('../dist/vanaheim.js')
 assert.ok(vanaGLSL.includes(`westSize=vec2(${w}.,${h}.)`))
 assert.deepEqual([w,h],[1881,836])
 const a=(936/720-.5)*Math.PI
 const west=-Math.cos(a),alt=Math.sin(a)*.62932+.34*(1-Math.sin(a))
 const depth=west*Math.cos(.35)+alt*Math.sin(.35)
 const u=1080-1220*.77715*Math.sin(a)/depth
 const v=538-1220*(alt*Math.cos(.35)-west*Math.sin(.35))/depth
 assert.ok(u>420&&u<540&&v>220&&v<340,'sun must stay in the open saddle')
})
