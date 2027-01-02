// SPEC-2047. All cuts use the existing arm / coat frame, in metres.
import * as T from './lib/three.module.min.js'
import {makeAtlas} from './psx-paint.js'
import {inkAt} from './allegiances.js'
import {dyes} from './lineage.js'
import {fieldFinish} from './field-finish.js'
const materials=new Map()
export function fieldWeave(coat=1){
 if(materials.has(coat))return materials.get(coat)
 const p=makeAtlas(128),c=new T.Color()
 for(let y=0;y<128;y++)for(let x=0;x<65;x++){
  const grain=.92+.11*Math.sin(x*73+y*117)+.067*Math.cos((x>>2)*37-(y>>2)*43)
  const fold=.94+.17*Math.cos(x*.23+Math.sin(.13*y))+.1*Math.sin(y*.62-x*.14)
  p.pixel(x,y,c.setHex(0x414239).multiplyScalar(grain*fold).getHex())
 }
 // Embroidered raven, web tape and covered snaps.
 const {rect,line}=p
 rect(0,0,64,64,0x15191b);rect(2,2,60,60,0x58594e);rect(3,3,58,58,0x30332e)
 for(let y=0;y<54;y++)for(let x=0;x<54;x++)if(inkAt(3,(x+.5)*100/54,(y+.5)*100/54))
  p.pixel(x+5,y+5,(x+3*y)%7?0xdddacc:0xaba999)
 for(let i=0;i<4;i++){
  const y=65+i*15
  rect(1,y,30,13,0x222321);rect(2,y,28,10,0x48493e)
  line(2,y,29,y,0x646355);rect(14,y+1,2,9,0x32332c)
 }
 rect(34,66,29,55,0x222321);rect(36,68,25,49,0x404035)
 rect(37,71,23,20,0x585747);rect(37,91,23,3,0x191c1c)
 rect(45,83,7,27,0x292822);rect(45,94,7,5,0x757264)
 // The woven hem follows the rolled edge. Keep the front UV join quiet.
 for(let x=65;x<=127;x++){
  const t=(x-66)/60*Math.PI*2
  for(let y=0;y<128;y++){
   const crease=y-53-5*Math.sin(t*3)-2*Math.cos(t*7)
   const ridge=Math.exp(-((crease+5)**2)/18)
   const valley=Math.exp(-(crease**2)/13)
   const weave=((x+2*y)%5===0 ? .07 : 0)+.08*Math.cos((x>>1)*9+(y>>1)*23)
   let light=.94+weave+.19*ridge-.31*valley+.12*Math.sin(t*5+y*.064)
   if(y>87)light*=.61
   if(y===76||y===84)light*=.54
   if(y===79&&x%4<2)light*=1.58
   if(Math.abs(x-96)<=1)light*=x===95?1.14:.73
   p.pixel(x,y,c.setHex(dyes[coat]??dyes[1]).multiplyScalar(light).getHex())
  }
 }
 const material=new T.MeshLambertMaterial({map:fieldFinish(p,coat,true).texture(),vertexColors:true,side:T.DoubleSide,flatShading:true})
 materials.set(coat,material)
 return material
}
const crest=[0,0,63,63],web=[1,65,31,123],canvas=[67,3,126,119],bag=[34,66,62,120]
export function fieldCut({grid},packed=true){
 // A returned edge embeds each pocket into the cloth. No floating decals.
 function panel(frame,w,h,depth,uv,bevel=.006){
  grid(2,4,(i,t,j)=>{
   const u=[0,1,1,0,0][j],v=[1,1,0,0,1][j],b=i===2?bevel:0
   return [...frame((u-.5)*(w-2*b),(.5-v)*(h-2*b),[-.026,depth-bevel,depth][i]),38+j*5,122+i*2,i===0?.53:.86]
  })
  grid(1,1,(i,t)=>[...frame((t-.5)*(w-2*bevel),(i-.5)*(h-2*bevel),depth),uv[0]+t*(uv[2]-uv[0]),i?uv[1]:uv[3],1])
 }
 // Folded hood. The narrow front returns sit between the shoulder
 // straps. The rear fold pools over the upper edge of the radio pack.
 const rows=[
  [.099,.111,-.004,.011,.54],[.118,.131,.021,.046,.85],
  [.113,.126,.033,.061,.67],[.121,.128,.054,.072,1.02],
  [.108,.121,.082,.056,1.13],[.099,.112,.084,.044,1.24],
  [.091,.099,.072,.022,.69],[.069,.071,.026,.008,.48]]
 // Rest heights and depths at the nape. The top seam falls outward
 // into the fold. Without a pack the lower courses hang down the coat.
 const nape=packed?
  [[.012,.112],[.026,.126],[.032,.139],[.045,.146],[.063,.14],[.094,.112],[.092,.1],[.021,.076]]:
  [[-.073,.136],[-.088,.164],[-.062,.168],[-.054,.164],[.021,.144],[.09,.119],[.081,.103],[.021,.076]]
 grid(rows.length-1,24,(i,t)=>{
  const a=t*Math.PI*2,[w,d,h,lap,shade]=rows[i]
  const z=Math.cos(a),side=Math.sin(a),front=Math.max(0,z),back=Math.max(0,-z)
  const gather=side**6,fall=front**5,fold=Math.sin(i*1.8+z*6)
  // Spread the hanging fabric across the shoulder blades while leaving
  // the neckline and the front returns fitted between the straps.
  const loose=[.019,.031,.03,.026,.02,.008,.003,0][i]
  // Flare the front panels toward the straps without moving the throat.
  const flare=front*[.01,.019,.021,.018,.024,.021,.009,0][i]
  const x=side*(w-.017*gather+.002*back+.004*fold*gather+loose*back+flare)
  const drape=packed?back**1.45:back**.86,[height,reach]=nape[i]
  const y=h*(1-drape)+height*drape-.013*fall+.016*front+.008*gather+.006*side+.004*fold*gather+.012*back*gather+.009*back*side**2-.014*back*side**2*(i<4?1:0)
  const depth=(.012+z*d-back*lap+.006*fall)*(1-drape)-reach*drape+.012*back*side**2
  return [x,y,depth,66+60*t,5+i*16,shade*(1+.12*fold*gather)]
 })
 for(const side of [-1,1]){
  const path=[[.121,-.211,.144],[.114,-.071,.154],[.158,.007,.114],[.161,.045,.047],[.161,.042,-.071],[.136,-.023,-.131],[.113,-.181,-.145]]
  grid(path.length-1,4,(i,t,j)=>{
   const [mid,y,z]=path[i],pad=[0,.019,.022,.019,0][j]
   const width=[.062,.077,.080,.083,.082,.072,.064][i]
   const anchor=packed?(i===5?.024:i===6?.045:0):0
   const course=[449,391,352,324,276,238,182][i]
   return [side*(mid+(t-.5)*width),y+pad*(i>=2&&i<=4?1:0),z+pad*Math.sign(z)-anchor,
    (442.5+35*t)/2-.5,(course+.5)/2-.5,j===0||j===4?.49:1]
  })
  for(let j=0;j<2;j++){
   const x=.037+j*.074
   panel((u,v,d)=>[x*side+u,-.273+v,.159+d-x*.15-side*u*.18],.069,.121,.044,bag)
  }
  panel((u,v,d)=>[.146*side+u*.79+side*d*.62,-.405+v,.102+d*.79-side*u*.62],.086,.096,.04,bag)
 }
 panel((u,v,d)=>[u,-.047+v,.143+d-.28*v],.080,.071,.017,crest,.004)
}
