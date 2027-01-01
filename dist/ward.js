import * as T from './lib/three.module.min.js'
import {weatheredIron} from './patina.js'
import {brush} from './pigment.js'
import {ground} from './terrain.js'
// Retired prop retained for asset recovery only; never spawned by the game.
const ward={x:-5,z:38}
import {rng} from './sector.js'
const {hypot,PI,sin,cos,exp,max}=Math,period=2.8
// Core, suspension cage and a resonant footing tied into the slate.
export function wardModel(){
 const root=new T.Group(),stamp=rng(4126)
 const hull=[],charge=[],ram=[]
 root.name='Ward 03 • Mimir'
 const black=0x181e20,iron=0x403532,edge=0x856348,ivory=0xcfc2a3,copper=0x9c4f2e,gold=0xbe8a48
 function place(g,color,x,y,z,bank=hull,turn=0,tilt=0){
  g.rotateZ(tilt);g.rotateY(turn);g.translate(x,y,z)
  const a=(g.index?g.toNonIndexed():g),p=a.attributes.position,c=new T.Color(color)
  for(let i=0;i<p.count;i++){
   if(i%3===0)c.set(color).multiplyScalar(.81+.32*stamp())
   bank.push(p.getX(i),p.getY(i),p.getZ(i),c.r,c.g,c.b)
  }
 }
 function drum(y,top,base,h,color,bank=hull,x=0,z=0,n=10){
  place(new T.CylinderGeometry(top,base,h,n),color,x,y,z,bank)
 }
 const P=(...v)=>new T.Vector3(...v),pole=P(0,1,0)
 function stave(a,b,base,top,color,bank=hull,n=6){
  const axis=b.clone().sub(a),mid=b.clone().lerp(a,.5)
  const g=new T.CylinderGeometry(top,base,axis.length(),n)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(pole,axis.normalize()))
  place(g,color,mid.x,mid.y,mid.z,bank)
 }
 function cable(points,r,color){
  const path=new T.CatmullRomCurve3(points.map(v=>P(...v)))
  place(new T.TubeGeometry(path,9,r,4),color,0,0,0)
 }
 // Mimir 03-B. A serviceable hydraulic hammer, strain relief and a
 // removable control cabinet. The whole moving assembly shares one draw.
 const enamel=0x526669,slate=0x344549,steel=0x8f9487,warning=0xd39a45
 const box=(c,x,y,z,w,h,d,b=hull,r=0)=>place(new T.BoxGeometry(w,h,d),c,x,y,z,b,0,r)
 drum(.052,1.015,1.065,.202,0x777369)
 drum(.192,.901,.966,.123,black)
 drum(.292,.846,.904,.114,slate)
 for(let j=0;j<10;j++){
  const a=j*PI/5
  drum(.375,.044,.052,.067,steel,hull,.786*sin(a),.786*cos(a),6)
 }
 drum(.57,.468,.633,.5,iron)
 drum(.847,.53,.53,.113,black)
 for(const t of [-1,1]){
  const x=t*.628
  box(slate,x,1.546,0,.211,2.41,.465)
  box(enamel,x,1.54,.22,.185,2.39,.082)
  box(ivory,x,2.416,.269,.187,.206,.015)
  box(warning,x,.75,.271,.185,.083,.019)
  box(steel,x+t*.113,1.44,.148,.028,1.79,.062)
  box(black,x,.489,0,.327,.285,.589)
  box(steel,x,.63,0,.34,.042,.608)
  for(const y of [.541,1.564,2.115,2.647])stave(P(x,y,.245),P(x,y,.307),.042,.04,steel)
  // Pressurized reservoirs, copper return lines, isolation couplings.
  drum(1.42,.148,.148,1.84,enamel,hull,t*.576,-.437,8)
  for(const y of [.71,1.38,2.194])drum(y,.169,.169,.085,black,hull,t*.576,-.437,8)
  drum(2.397,.081,.149,.12,steel,hull,t*.576,-.437)
  cable([[t*.576,2.405,-.437],[t*.57,2.65,-.5],[t*.325,2.712,-.51],[t*.26,2.48,-.29]],.04,black)
  cable([[t*.73,2.21,-.092],[t*.851,2.071,-.084],[t*.852,1.69,-.062],[t*.849,.95,-.063],[t*.725,.82,-.038]],.041,copper)
  for(const y of [1.082,1.815])box(iron,t*.792,y,-.062,.207,.073,.111)
  box(black,t*.52,2.721,0,.62,.224,.692)
  box(enamel,t*.52,2.75,0,.633,.135,.717)
 }
 // The exposed ram returns slowly, then drives into the anvil on the beat.
 drum(1.483,.241,.241,1.266,steel,ram)
 drum(1.644,.345,.388,.456,slate,ram)
 for(let j=0;j<5;j++)drum(1.486+j*.082,.39-j*.007,.397-j*.007,.046,j===0?warning:copper,ram)
 drum(1.402,.417,.417,.086,black,ram)
 drum(1.918,.359,.359,.101,steel,ram)
 drum(2.418,.426,.442,.634,slate)
 drum(2.086,.461,.429,.097,black)
 for(let j=0;j<5;j++)drum(2.193+j*.086,.481,.481,.045,j===3?ivory:enamel)
 drum(2.773,.537,.54,.2,steel)
 drum(2.942,.361,.51,.153,enamel)
 drum(3.039,.297,.327,.076,black)
 drum(3.136,.128,.128,.153,0xff8130,charge)
 drum(3.234,.155,.155,.057,iron)
 for(const t of [-1,1])box(black,t*.115,3.143,.067,.024,.18,.025)
 // Instrument fascia and conduit.
 box(black,0,.979,.457,1.152,.832,.392)
 box(enamel,0,.995,.639,1.098,.749,.132)
 box(ivory,0,1.243,.711,1.01,.161,.018)
 box(black,0,1.004,.717,.996,.26,.027)
 for(const t of [-1,1]){
  const x=t*.303
  stave(P(x,1.006,.733),P(x,1.006,.77),.116,.115,steel,hull,10)
  stave(P(x,1.006,.769),P(x,1.006,.778),.094,.094,ivory,hull,10)
  box(black,x+t*.018,1.013,.783,.011,.126,.007,hull,-t*.47)
  box(iron,x,.751,.714,.287,.113,.033)
  for(let j=0;j<4;j++)box(black,x-.093+j*.062,.755,.736,.028,.084,.024)
 }
 for(let i=0;i<3;i++)box(i===2?0xff9d40:0x9bd6b3,-.083+i*.083,1,.746,.051,.075,.022,charge)
 cable([[-.521,.917,.581],[-.744,.694,.508],[-.605,.382,.356],[-.385,.306,.319]],.047,black)
 function bake(raw,lit=true){
  const geo=new T.BufferGeometry(),buf=new T.InterleavedBuffer(new Float32Array(raw),6)
  geo.setAttribute('position',new T.InterleavedBufferAttribute(buf,3,0))
  geo.setAttribute('color',new T.InterleavedBufferAttribute(buf,3,3))
  geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,lit?new T.MeshLambertMaterial({vertexColors:true,flatShading:true}):new T.MeshBasicMaterial({vertexColors:true}))
  if(lit){
   const uv=new Float32Array(buf.count*2)
   for(let i=0;i<buf.count;i++){
    const x=raw[i*6],y=raw[i*6+1],z=raw[i*6+2]
    uv[i*2]=.53*x+.37*z;uv[i*2+1]=.51*y-.26*z
   }
   geo.setAttribute('uv',new T.BufferAttribute(uv,2))
   mesh.material.map=weatheredIron();brush(mesh.material,'prop')
  }
  root.add(mesh);return mesh
 }
 bake(hull)
 const power=bake(charge,false),piston=bake(ram)
 const canvas=document.createElement('canvas');canvas.width=160;canvas.height=26
 const g=canvas.getContext('2d')
 g.fillStyle='#cec6a8';g.fillRect(0,0,160,26)
 g.strokeStyle='#223437';g.lineWidth=2
 g.beginPath();g.moveTo(4,13);g.quadraticCurveTo(16,-6,28,13);g.quadraticCurveTo(16,32,4,13);g.stroke()
 g.fillStyle='#16292c';g.fillRect(13,10,6,6)
 g.font='bold 14px monospace';g.fillText('MIMIR',33,13)
 g.font='bold 9px monospace';g.fillText('INSTITUTE',33,23)
 g.fillRect(88,2,70,22);g.fillStyle='#f3d8a2';g.font='bold 10px monospace';g.fillText('WARD 03-B',96,17)
 for(let j=0;j<125;j++){
  g.fillStyle=j%2?'#181b193e':'#dfce974d'
  g.fillRect(stamp()*160,stamp()*26,1+stamp()*3,1)
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter
 const plate=new T.Mesh(new T.PlaneGeometry(1.012,.166),new T.MeshLambertMaterial({map}))
 plate.position.set(0,1.243,.724);root.add(plate)
 return {root,pulse(t){
  const a=t%period,jolt=exp(-8*a)
  power.material.color.setScalar(.34+.74*jolt+.36*(a/period)**6)
  piston.position.y=.116*(a/period)**2+.046*jolt*Math.abs(sin(29*a))
 }}
}
export function wardSite(scene,walls,sound){
 const {root,pulse}=wardModel(),{x,z}=ward,y=ground(x,z)
 root.position.set(x,y,z);root.rotation.y=PI/2;scene.add(root)
 walls.push({x,z,w:1.65,d:1.82,h:3.25,y:0})
 let last=-1
 return (p,t)=>{
  const dx=x-p.x,dz=z-p.z,d=hypot(dx,dz),tick=Math.floor(t/period)
  root.visible=!p.inMessel&&d<86
  if(root.visible)pulse(t)
  if(root.visible&&!p.opening&&!p.scene){
   if(tick!==last&&d<17){
    sound.cue('ward',.56*(1-d/17)**2,1,0,{x,y:y+.6,z})
    if(d<11)p.shake=max(p.shake,.004*(1-d/11))
   }
   if(d<3.6&&!p.skin&&!p.consume&&-sin(p.yaw)*dx-cos(p.yaw)*dz>d*.58)p.focus={what:'ward',text:'The Ward  /  Read instrument plate'}
  }
  last=tick
 }
}
