import {ventX,ventZ} from './ash-wind.js'
import * as T from './lib/three.module.min.js'
import {ground,waterline} from './terrain.js'
import {rng,ease} from './sector.js'

// One depth-tested pass. At distance each chip occupies one world-buffer
// pixel. Up close the ash tumbles edge-on and coals show a faint copper rim.
const vertexShader=`
 attribute vec4 grain;
 uniform float daylight;
 varying vec4 ink;
 varying vec3 cut;
 void main(){
  vec4 eye=viewMatrix*vec4(position,1.);
  float size=grain.x, opacity=grain.y, turn=grain.z, kind=grain.w;
  float hot=step(1.5,kind);
  float span=clamp((4.2+6.4*size)*projectionMatrix[1][1]/max(.6,-eye.z),1.,4.);
  gl_PointSize=floor(span+.5)+hot;
  vec3 flake=mix(vec3(.19,.223,.25),vec3(.79,.74,.61),daylight);
  vec3 soot=mix(vec3(.008,.009,.011),vec3(.044,.032,.025),daylight);
  float face=.5+.5*cos(turn);
  vec3 col=mix(flake*(.43+.57*face),soot,step(.5,kind));
  ink=vec4(mix(col,vec3(1.,.28+.17*face,.07),hot),opacity);
  cut=vec3(sin(turn),gl_PointSize,hot);
  gl_Position=projectionMatrix*eye;
 }`
const fragmentShader=`
 varying vec4 ink;
 varying vec3 cut;
 void main(){
  vec2 p=gl_PointCoord-.5;
  float alpha=ink.a;
  if(cut.z>.5){
   float edge=max(abs(p.x),abs(p.y));
   if(cut.y>2.5&&edge>.22)alpha*=.13;
  }else if(cut.y>2.5){
   if(abs(p.y+.56*cut.x*p.x)>.34-.13*abs(cut.x))discard;
  }
  gl_FragColor=vec4(ink.rgb,alpha);
  #include <colorspace_fragment>
 }`

// Periodic in world space, wrapping only where the radial fade is zero.
// Ground-relative cinders ride the updraft. Heavy ash falls past slopes.
export function fallout(scene,cam,soft,indoors){
 const rand=rng(81745),flakes=soft?268:584,coals=soft?16:32,count=flakes+coals+(soft?81:161)
 const seeds=Array.from({length:count},()=>({
  x:24*rand(),z:24*rand(),y:rand(),phase:6.283*rand(),size:rand(),rate:rand()
 }))
 const geometry=new T.BufferGeometry()
 const positions=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const grain=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('position',positions)
 geometry.setAttribute('grain',grain)
 const daylight={value:0}
 const points=new T.Points(geometry,new T.ShaderMaterial({
  uniforms:{daylight},vertexShader,fragmentShader,transparent:true,depthWrite:false
 }))
 points.name='Valley ash and cinders'
 points.visible=points.frustumCulled=false
 scene.add(points)
 const wrap=n=>n-24*Math.floor((n+12)/24)
 let last=-1,drift=0
 return (t,climate,enclosed,fire=0,settle=0)=>{
  const {wind=0,light=0}=climate,cinder=Math.max(climate.cinder||0,fire),ash=Math.max(.12*cinder,.62*settle)
  const {x,y,z,opticZoom=0}=cam.position
  // Integrate the wind so changing its sign never moves a whole front
  // in one frame. Re-anchor on a time jump from resting or loading a save.
  const dt=t-last
  const gust=wind*(1+.21*Math.sin(t*.89)+.12*Math.sin(t*1.61))
  drift=last<0||dt<0||dt>1?t*wind:drift+dt*gust
  last=t
  points.visible=false
  if(enclosed||Math.max(ash,cinder)<.002||indoors(x,z))return
  daylight.value=light
  const view=1-.67*opticZoom
  let n=0
  for(let i=ash>.001?0:flakes,end=cinder>.001?count:flakes;i<end;i++){
   const s=seeds[i],fall=i<flakes,hot=!fall&&i<flakes+coals
   const roll=s.phase+t*(1.27+s.rate*1.63)
   const flow=drift*(fall?.68+.71*s.rate:hot?.63+s.rate*.4:1.23+s.rate*1.5)
   const dx=wrap(s.x-ventX*flow+.45*Math.sin(.62*roll)-x)
   const dz=wrap(s.z-ventZ*flow+.3*Math.cos(.83*roll)-z)
   const range2=dx*dx+dz*dz
   if(range2>=144)continue
   const px=x+dx,pz=z+dz
   if(indoors(px,pz))continue
   const base=Math.max(waterline,ground(px,pz))
   let py,opacity
   if(fall){
    const h=10*s.y-t*(.48+.61*s.rate)+.19*Math.sin(roll)-base
    const above=h-10*Math.floor(h/10)
    py=base+above
    opacity=ash*(.32+.39*s.size)*ease(0,.39,above)*(1-ease(8.1,10,above))
   }else{
    const cycle=s.y+t*(.12+.14*s.rate),life=cycle-Math.floor(cycle)
    py=base+.14+life*(hot?1.45+s.size:2.49+s.size*2)+.14*Math.sin(roll)
    const spark=.34+.66*ease(-.34,.91,Math.sin(roll))
    opacity=cinder*ease(0,.16,life)*(1-ease(.62,1,life))*(hot?.91*spark:.36+.27*s.size)
   }
   const d2=range2+(py-y)**2
   opacity*=view*ease(.81,4,d2)*(1-ease(39,144,d2))
   if(opacity<.006)continue
   positions.setXYZ(n,px,py,pz)
   grain.setXYZW(n,s.size,opacity,roll,fall?0:hot?2:1)
   n++
  }
  geometry.setDrawRange(0,n)
  points.visible=n>0
  if(n)positions.needsUpdate=grain.needsUpdate=true
 }
}
