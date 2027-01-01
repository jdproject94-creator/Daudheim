import test from 'node:test'
import assert from 'node:assert/strict'
import {highlands,horizonGLSL} from '../dist/highlands.js'
import {eruptionGLSL} from '../dist/muspelheim.js'
import {iceGLSL} from '../dist/niflheim.js'
import {jotunGLSL} from '../dist/jotunheim.js'
import {vanaGLSL} from '../dist/vanaheim.js'

test('all horizon layers sample in local picture planes rather than screen coordinates',()=>{
 for(const shader of [eruptionGLSL,iceGLSL,jotunGLSL,vanaGLSL,horizonGLSL]){
  assert.match(shader,/realmPixel\(/)
  assert.doesNotMatch(shader,/gl_FragCoord/)
 }
 assert.match(horizonGLSL,/realmPixel\(vec2\(u,elevation\/\.75\),vec2\(864\.,96\.\)\)/)
 assert.match(horizonGLSL,/textureLod\(highlands,ridgeUV,0\.\)/)
 assert.match(horizonGLSL,/smoothstep\(\.93,\.985,lineAz\.y\)/)
 assert.match(eruptionGLSL,/float spark=1\.-smoothstep\(\.23,1\.20,max\(abs\(delta\.x\),abs\(delta\.y\)\)\)/)
})

test('snapped cylindrical ridge preserves opaque lower slopes and north/south saddles at either quality',()=>{
 for(const soft of [true,false]){
  const {width,height,data}=highlands(soft).image
  const cell=(i,j)=>data[4*(Math.floor((i+.5)*width/864)+width*Math.floor((j+.5)*height/96))+3]
  const tops=[]
  for(let i=0;i<864;i++){
   let top=95
   while(top>0&&!cell(i,top))top--
   assert.ok(top>0)
   for(let j=0;j<=top;j++)assert.ok(cell(i,j)>0,'no exposed sky under the sampled ridge')
   tops.push((top+.5)*.75/96)
  }
  assert.ok(Math.abs(tops[0]-tops[863])<.05)
  assert.ok(tops[0]<.39&&tops[432]<.28)
  assert.ok(tops[216]<.20&&tops[648]<.20)
 }
})

test('narrow softened cell transitions preserve the flat pixel centers and continuous wrap',()=>{
 assert.match(eruptionGLSL,/smoothstep\(vec2\(0\.\),vec2\(\.14\),phase\)/)
 assert.match(eruptionGLSL,/smoothstep\(vec2\(\.86\),vec2\(1\.\),phase\)/)
 const smooth=(a,b,x)=>{const f=Math.min(1,Math.max(0,(x-a)/(b-a)));return f*f*(3-2*f)}
 const pixel=x=>{const k=Math.floor(x),f=x-k;return k+.5+.5*(smooth(0,.14,f)+smooth(.86,1,f)-1)}
 for(let i=-5;i<5;i++){
  for(const f of [.14,.2,.5,.8,.86])assert.equal(pixel(i+f),i+.5)
  assert.ok(Math.abs(pixel(i-1e-6)-pixel(i+1e-6))<1e-8)
  assert.ok(Math.abs(pixel(i+864)-pixel(i)-864)<1e-8)
 }
})

test('all nine weather profiles affect the horizon through the real climate drivers',async()=>{
 const {conditions,weather}=await import('../dist/sector.js')
 const {daylight}=await import('../dist/daylight.js')
 const T=await import('../dist/lib/three.module.min.js')
 const profiles={'Clear':2336,'Overcast':4426,'Low overcast':844,'Rainfall':940,'Thunderstorm':1278,'Blodrain':1104,'Valley fog':1554,'Niflmist':694,'Ashfall':0}
 assert.deepEqual(Object.keys(profiles).sort(),Object.keys(weather).sort())
 const U={solar:{value:new T.Vector3()},pearl:{value:new T.Vector3()},haze:{value:new T.Color()}}
 const light=daylight(U,new T.DirectionalLight(),new T.HemisphereLight())
 const results=new Map()
 const smooth=(a,b,x)=>{const f=Math.min(1,Math.max(0,(x-a)/(b-a)));return f*f*(3-2*f)}
 for(const [name,time] of Object.entries(profiles)){
  const c=conditions(1900,time);assert.equal(c.weather,name);light(1900,0,c)
  const mist=smooth(.024,.052,Math.max(.0105,c.fog*(.95-.13*c.warm)))
  const veil=1-(1-.24*c.ash)*(1-.31*c.rain)*(1-.16*c.pale)*(1-.19*c.blod)*(1-.62*mist)
  assert.ok(veil>=0&&veil<1)
  assert.equal(U.air.value.x,c.ash);assert.equal(U.pale.value,c.pale);assert.equal(U.blod.value,c.blod)
  results.set(name,{veil,haze:U.haze.value.toArray(),cloud:c.cloud})
 }
 for(const name of ['Rainfall','Thunderstorm','Blodrain','Valley fog','Niflmist','Ashfall'])assert.ok(results.get(name).veil>results.get('Clear').veil)
 assert.ok(results.get('Low overcast').cloud>results.get('Overcast').cloud)
 assert.notDeepEqual(results.get('Blodrain').haze,results.get('Clear').haze)
 assert.match(horizonGLSL,/float weatherVeil=ridgeWeatherVeil\(mist\)/)
 assert.match(horizonGLSL,/float woodedVeil=ridgeWeatherVeil\(mist\)/)
 assert.match(eruptionGLSL,/distanceVeil\+=\.11\*clamp\(air.x/)
 assert.match(iceGLSL,/fogBank=.*clamp\(air.x/)
 for(const shader of [jotunGLSL,vanaGLSL])assert.match(shader,/veil=.*air.x/)
})

test('scenic sky uses one angular lens and an operative-stable parallax observer',async()=>{
 const {readFile}=await import('node:fs/promises')
 const source=await readFile(new URL('../dist/land.js',import.meta.url),'utf8')
 assert.doesNotMatch(source,/mix\(original,scenic/)
 assert.match(source,/theta=skylineScreen.x\*min\(1\.5707963,horizonAspect\*\.90\)\+horizonAzimuthOffset/)
 assert.match(source,/forward\*cos\(theta\)\+east\*sin\(theta\)/)
 assert.match(source,/horizonPitch.value=overhead\?-camera.rotation.x:0/)
 assert.match(source,/const observer=overhead&&camera.userData.operatingPoint\|\|camera.position/)
 assert.match(source,/if\(overhead\)U.realmObserver.value.y=0/)
 assert.match(source,/landmarkRanges\(U.zoneRange.value,overhead\?observer:cam.position\)/)
 for(const shader of [eruptionGLSL,iceGLSL,jotunGLSL,vanaGLSL,horizonGLSL])assert.doesNotMatch(shader,/cameraPosition/)
})


test('fixed cylindrical skyline has constant horizontal rotation rate and preserves all cardinal meridians',()=>{
 const pi=Math.PI,theta=(x,aspect)=>x*Math.min(pi/2,aspect*.90)
 for(const aspect of [1,1.6,16/9,2.39]){
  const pixel=(bearing,worldDirection)=>Math.atan2(Math.sin(worldDirection-bearing),Math.cos(worldDirection-bearing))/theta(1,aspect)
  for(const cardinal of [0,pi/2,pi,-pi/2]){
   assert.ok(Math.abs(pixel(cardinal,cardinal))<1e-10)
   const turn=pi/180*4
   const before=[-.9,-.5,0,.5,.9].map(x=>pixel(cardinal,cardinal+theta(x,aspect)))
   const after=[-.9,-.5,0,.5,.9].map(x=>pixel(cardinal+turn,cardinal+theta(x,aspect)))
   before.forEach((x,i)=>assert.ok(Math.abs(x-after[i]-turn/theta(1,aspect))<1e-10))
  }
  // At typical display aspects, even the centre of the earlier
  // perspective lens rotated as quickly; the edges moved much faster.
  if(aspect<=16/9)assert.ok(theta(1,aspect)>.81*aspect)
 }
})
