import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector4} from '../dist/lib/three.module.min.js'
import {LIMIT,conditions,crossesBoom,boomDelay,frontPeriod} from '../dist/sector.js'
import {highlands,landmarkRanges} from '../dist/highlands.js'
import {iceFront} from '../dist/niflheim.js'

test('the Tor keeps its framing and each horizon grows gradually on approach',()=>{
 const out=new Vector4()
 for(const [x,z] of [[0,0],[0,-146],[-66,76],[150,0]]){
  assert.equal(landmarkRanges(out,{x,z}),out)
  assert.deepEqual(out.toArray(),[1,1,1,1])
 }
 for(const [i,[dx,dz]] of [[0,-1],[1,0],[0,1],[-1,0]].entries()){
  let previous=0
  for(let d=-LIMIT;d<=LIMIT;d++){
   landmarkRanges(out,{x:d*dx,z:d*dz})
   const size=1/out.getComponent(i)
   assert.ok(size>=previous)
   if(previous)assert.ok(size-previous<.0003)
   else assert.ok(size>.85&&size<.86)
   previous=size
  }
  assert.ok(previous>1.20&&previous<1.21)
 }
})

test('diagonal travel changes both facing plates and accounts for lateral distance',()=>{
 const out=new Vector4()
 const dueNorth=landmarkRanges(out,{x:0,z:-LIMIT}).x
 const [north,east,south,west]=landmarkRanges(out,{x:LIMIT,z:-LIMIT}).toArray()
 assert.equal(north,east)
 assert.equal(south,west)
 assert.ok(dueNorth<north&&north<1&&south>1&&1/south>.84)
})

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

test('both terrain resolutions join the ice, scree and terraced outlet to the valley',()=>{
 for(const soft of [true,false]){
  const {width,height,data}=highlands(soft).image
  function section(bearing,radius){
   let samples=0,snow=0,cliffs=0,columns=0,crest=0
   for(let x=0;x<width;x++){
    const d=(360*x/width-bearing+540)%360-180
    if(Math.abs(d)>radius)continue
    let y=height-1
    while(y>0&&!data[4*(x+width*y)+3])y--
    columns++
    crest+=y*.75/height
    for(;y>0;y--){
     const k=4*(x+width*y)
     assert.ok(data[k+3]>0,'no exposed sky below the ridge')
     if(data[k+1]<60)cliffs++
     snow+=data[k+2]/255
     samples++
    }
   }
   return {height:crest/columns,snow:snow/samples,cliffs:cliffs/samples}
  }
  const ice=section(0,9),rock=section(90,23),banks=section(270,23)
  assert.ok(ice.snow>.65&&ice.snow>section(21,3).snow)
  assert.ok(rock.snow<.04&&banks.snow<.04)
  assert.ok(banks.cliffs>rock.cliffs&&rock.cliffs>ice.cliffs)
  for(const side of [-1,1]){
   assert.ok(section(90,4).height+.035<section(90+side*19,4).height)
   assert.ok(section(270,4).height+.045<section(270+side*19,4).height)
  }
  // The central falls should open into water below the 0.13 slope line.
  assert.ok(section(270,4).height<.1)
 }
})
