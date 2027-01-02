// Mimir-designed F–42, issued by Altland. The recorder stays on the harness; the removable Field Tape
// is a single keyed ceramic cartridge. Same fittings on the cache and dock.
import * as T from './lib/three.module.min.js'
import {makeAtlas,paintRecorder} from './psx-paint.js'

const graphite=0x171f26,black=0x070d10,titanium=0x7e8e91,grey=0x364951
const enamel=0xe5d7ad,amber=0xff9e25,copper=0xc18c4b
export const camPos={x:0,y:.431,z:.213},tabPos={x:0,y:.403,z:.245}
// Convex panels with separate UVs per face, measured on a 64 px sheet.
function panelGeometry(build){
 const xyz=[],uv=[],ix=[]
 function face(points,project){
  const base=xyz.length/3
  for(const point of points){
   xyz.push(...point)
   const [u,v]=project(...point)
   uv.push(u/64,v/64)
  }
  for(let i=1;i<points.length-1;i++)ix.push(base,base+i,base+i+1)
 }
 build(face)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ix);g.computeVertexNormals()
 return g
}
// A single revolved barrel, including the recessed glass. Both the
// field camera and the jacket batch sample this same 32 px front plate.
function housing(face){
 const n=16
 const loop=(w,h,z,cy=0,power=1)=>Array.from({length:n},(_,i)=>{
  const a=(i+.5)*2*Math.PI/n
  const f=x=>Math.sign(x)*Math.abs(x)**power
  return [w*f(Math.cos(a)),cy+h*f(Math.sin(a)),z]
 })
 const rows=[loop(.062,.056,-.027,0,.56),loop(.062,.056,.012,0,.56),
  loop(.057,.051,.018,0,.6),loop(.039,.039,.018,-.008),
  loop(.036,.036,.025,-.008),loop(.031,.031,.029,-.008),
  loop(.026,.026,.029,-.008),loop(.024,.024,.024,-.008)]
 const project=(x,y)=>[15.5+x*246,18.5-(y+.008)*246]
 face([...rows[0]].reverse(),()=>[47.5,.5])
 for(let k=1;k<rows.length;k++)for(let i=0;i<n;i++){
  const j=(i+1)%n,a=rows[k-1],b=rows[k]
  const uv=k===1&&i===7?(x,y,z)=>[32.1+13.8*(z+.027)/.039,16-15.9*y/.051]:
   k<3?()=>[k===1?47.5:48.5,.5]:project
  face([a[i],a[j],b[j],b[i]],uv)
 }
 face(rows.at(-1),project)
}
export function vestRecorder(){
 const g=panelGeometry(housing),a=g.attributes.uv
 g.userData.region='Recorder'
 g.userData.panelUV=[]
 for(let i=0;i<a.count;i++){
  const x=a.getX(i)*64,y=a.getY(i)*64
  g.userData.panelUV.push(...(x<32?[63.5+x,169.5+y]:[100,197]))
 }
 return g
}
let shell
const panels=[]
export function recorderMaterial(loaded,recording=false){
 const state=recording?2:loaded?1:0
 if(panels[state])return panels[state]
 const p=makeAtlas(64)
 paintRecorder(p,0,0,loaded)
 if(recording)p.rect(19,5,3,2,0xef3522)
 p.rect(32,0,14,32,graphite)
 p.rect(37,14,7,18,titanium)
 p.rect(38,14,5,18,black)
 p.rect(37,12,7,1,amber)
 p.pixel(47,0,graphite);p.pixel(48,0,grey);p.pixel(63,63,0xffffff)
 return panels[state]=new T.MeshLambertMaterial({map:p.texture(),flatShading:true,alphaTest:.5})
}
export function fieldCamera(loaded=true){
 const cam=new T.Mesh(shell??=panelGeometry(housing),recorderMaterial(loaded))
 cam.name='F–42 • field recorder'
 return cam
}
export function mountRecorder(chest,x,y,z,pitch=0){
 const recorder=fieldCamera()
 recorder.position.set(x,y,z)
 recorder.rotation.x=pitch
 chest.add(recorder)
 return recorder
}
// The asymmetric corner keys the tape. Keep the amber end exposed at
// the latch and print the contacts directly onto both sides of the wafer.
function wafer(face){
 const corners=[[-34,-26.5],[34,-26.5],[41,-20],[41,10],[25,26.5],[-34,26.5],[-41,20],[-41,-20]]
 const ring=z=>corners.map(([x,y])=>[x*.001,y*.001,z])
 const back=ring(-.006),front=ring(.007)
 face(front,(x,y)=>[24+23.9*x/.041,16-15.9*y/.0265])
 face([...back].reverse(),(x,y)=>[24+23.9*x/.041,48-15.9*y/.0265])
 for(let i=0;i<8;i++){
  const j=(i+1)%8
  face([back[i],back[j],front[j],front[i]],()=>[i===6?50.5:51.5,.5])
 }
}
function printTape(){
 const p=makeAtlas(64),r=p.rect
 r(0,0,48,64,black);r(1,1,46,30,grey);r(1,33,46,30,graphite)
 r(0,3,6,26,amber);r(2,8,3,16,graphite)
 r(0,35,6,26,amber);r(1,37,1,22,0xffc56b)
 r(9,6,26,16,enamel);r(11,8,14,3,graphite)
 r(28,15,5,5,0xc5712e)
 r(8,24,28,4,black);r(28,25,6,2,amber)
 r(9,39,28,18,grey)
 for(let i=0;i<4;i++)r(12+5*i,41,4,2,titanium)
 for(let i=0;i<7;i++){
  r(11+2*i,15,1,5,graphite)
  for(const offset of [0,32]){
   r(39,9+3*i+offset,7,2,copper)
   r(40,9+3*i+offset,5,1,0xf2bf6e)
  }
 }
 p.pixel(50,0,amber);p.pixel(51,0,graphite)
 return new T.MeshLambertMaterial({map:p.texture(),flatShading:true})
}
let cartridge
export function fieldTape(){
 if(!cartridge){
  cartridge=new T.Group()
  cartridge.name='Altland • removable Field Tape'
  const part=new T.Group()
  part.name='Field Tape'
  part.add(new T.Mesh(panelGeometry(wafer),printTape()))
  cartridge.add(part)
 }
 return cartridge.clone()
}
export function camStudy(){
 const root=new T.Group(),cam=fieldCamera(),wafer=fieldTape()
 root.add(cam,wafer)
 wafer.position.set(-.027,-.023,-.001)
 return {root,yaw:.33,clips:{Release:4},pose(clip,t){
  const f=Math.min(1,Math.max(0,1.7*Math.sin(t*Math.PI/4)-.24))
  const pull=f*f*(3-2*f),clear=Math.max(0,(pull-.8)*5)
  cam.material=recorderMaterial(pull<.04)
  // Withdraw along the same left-hand slot as the tape exchange. Tilt
  // the cartridge for inspection only once its contacts have cleared.
  wafer.position.set(-.027-.107*pull,-.023-.018*clear,-.001+.023*clear)
  wafer.rotation.z=.18*clear
 }}
}
