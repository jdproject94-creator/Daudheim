// Dornwald 750 ml. Local cm, drinking edge Y=0, closed lid centre Y=-.57.
import * as T from './lib/three.module.min.js'
import {group,kit} from './weapon.js'

const {sin,cos,PI,abs,hypot,floor,min,max}=Math,tau=2*PI
const ink=0x141718,graphite=0x333638,gun=0x596063,steel=0x9fa9a6,lip=0xd9d6bd
const W=288,H=320

// A single small atlas. Unrolled shell and neck, then the die on the crown.
// Positive V on the stamp points toward -Z, away from the user.
function finish(){
 const data=new Uint8ClampedArray(W*H*4)
 let seed=10743
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function dab(x,y,c){
  if(y<0||y>=H)return
  const p=(y*W+(x+W)%W)*4
  data[p]=c>>16;data[p+1]=c>>8&255;data[p+2]=c&255
 }
 function stamp(x,y){
  const r=hypot(x,y)
  if(abs(r-.848)<.033||abs(r-.941)<.014)return true
  if(r>.73&&r<.82&&abs(sin(6*Math.atan2(y,x)))<.22)return true
  // The drop, a small cut for reflected light, then the two ripples.
  if(y<-.51)return (y>-.565&&abs(x)<.4)||(abs(y+.649)<.021&&abs(x)<.246)
  const drop=y<.07?hypot(x,y+.116)<.373:abs(x)<(.674-y)*.535
  return drop&&!(x<-.07&&y<.063&&hypot(x,y+.103)<.286&&hypot(x-.055,y+.06)>.271)
 }
 for(let j=0;j<H;j++){
  const grain=12*rnd()-6
  for(let i=0;i<W;i++){
   const p=(j*W+i)*4,a=i>>2,b=j>>2
   const stain=sin(a*.58+b*.31)+cos(.65*b-a*.33)+sin(.429*b+a*.99)
   const grit=grain+floor(rnd()*5-2)*6+stain*7
   let r,g,blue
   if(j<96){
    // Pressed phenolic. Vertical lands polish to a lighter warm brown.
    const y=(j-48)/36,v=abs(i%16-8)
    const ridge=abs(y)<.87?(v<2?14:v<4?6:v<6?-10:-23):0
    const edge=abs(abs(y)-.89)<.044||abs(y-1.09)<.036
    const chip=(edge||v===3&&abs(y)<.81)&&stain+rnd()>.99
    const f=(chip?136:edge?82:48)+grit+ridge
    r=f+7;g=f;blue=f-5
   }else if(j<192){
    // Rolled steel, with a chipped orange witness band below the skirt.
    const y=(j-188)/32,paint=abs(y+2.106)
    if(paint<.149&&stain+2*rnd()+paint*9<3.76){
     r=220+grit;g=96+grit;blue=29+grit*.62
    }else{
     const f=paint<.154?stain>1.55?46:164:221
     r=f+grit;g=r-4;blue=r-10
    }
   }else{
    const x=(i-144)/59,y=(j-256)/59
    const d=hypot(x,y),mark=d<1&&stamp(x,y),shadow=!mark&&d<1&&stamp(x-.024,y+.031)
    const f=mark&&rnd()+.21*stain>-.034?206:shadow?12:d>.97?74:43
    r=f+grit+7;g=f+grit;blue=f+grit-(mark?28:6)
   }
   data[p]=r;data[p+1]=g;data[p+2]=blue;data[p+3]=255
  }
 }
 // Cuts across several ridges and occasional broken strokes in the stamp.
 for(let n=0;n<326;n++){
  const x=floor(rnd()*W),y=floor(rnd()*H),dx=2+14*rnd()**3,dy=rnd()-.5
  for(let a=0;a<dx;a++)if(rnd()>.17){
   const v=y+Math.round(a*dy)
   dab(x+a,v,0x251e19)
   if(rnd()>.32)dab(x+a,v-1,y<96?0x967f69:0xb0ae9f)
  }
 }
 // Vulcanised keeper. Two raised ribs and rubbed edges in the unused
 // margin of the stamp, with breaks across the grain of the rubber.
 for(let j=196;j<317;j++){
  const grain=8*sin(j*.27)+4*cos(j*.62)+12*rnd()
  for(let i=0;i<44;i++){
   const d=abs(i-22),rib=d>9&&d<13
   const f=(d>14?34:rib?83:d===8?18:49)+grain+27*(rnd()-.5)
   const p=(j*W+i)*4
   data[p]=f+4;data[p+1]=f;data[p+2]=f-9
  }
  if(rnd()<.22){
   const x=floor(26*rnd())+5,w=3+floor(10*rnd())
   for(let i=0;i<w;i++)dab(x+i,j+floor(.28*i),i%5?0x241f1b:0x988366)
  }
 }
 const map=new T.DataTexture(new Uint8Array(data.buffer),W,H)
 map.minFilter=T.NearestMipmapLinearFilter;map.magFilter=T.NearestFilter
 map.generateMipmaps=true;map.wrapS=T.RepeatWrapping;map.anisotropy=4
 map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
 return map
}

// Profiles are wound from the bore across the bottom and up the outside.
// Each continuous strip can wrap a full circle or follow a screw ramp.
function lathe(parent,name,material){
 const p=[],uv=[],colors=[],index=[],color=new T.Color()
 const flute=[0,.078,.112,.078]
 function strip(rows,n,zone,from=0,to=tau,rise=0){
  const start=p.length/3
  let previous
  for(const [y,r,tint=0xffffff,rib=0] of rows){
   color.set(tint)
   for(let i=0;i<=n;i++){
    const u=i/n,a=from+u*(to-from),Y=y+rise*u
    const R=r+rib*flute[i%4],x=R*sin(a),z=R*cos(a)
    const j=p.length/3
    p.push(x,Y,z)
    if(zone==='stamp')uv.push((144+x*36)/W,(256-z*36)/H)
    else if(zone==='seal')uv.push((144+x*14)/W,(159-z*14)/H)
    else uv.push(a/tau,(zone==='grip'?48+Y*36:zone==='liner'?159+Y*21:188+Y*32)/H)
    colors.push(color.r,color.g,color.b)
    if(i&&j>start+n){
     if(previous)index.push(j-n-2,j-n-1,j)
     if(r)index.push(j-n-2,j,j-1)
    }
   }
   previous=r
  }
  // Close the two cut ends of each interrupted thread.
  if(to-from<tau)for(let i=1;i<rows.length-1;i++){
   const b=start+i*(n+1)
   index.push(start,b,b+n+1,start+n,b+2*n+1,b+n)
  }
 }
 function build(){
  const g=new T.BufferGeometry()
  for(const [key,values,size] of [['position',p,3],['uv',uv,2],['color',colors,3]])
   g.setAttribute(key,new T.Float32BufferAttribute(values,size))
  g.setIndex(index);g.computeVertexNormals()
  const mesh=new T.Mesh(g,material)
  mesh.name=name
  parent.add(mesh)
 }
 return {strip,build}
}

const pin=2.46
function collar(root,name,mats,y,r){
 const swivel=group(root,name),k=kit(swivel,mats)
 swivel.position.y=y
 const profile=[[r-.12,-.136],[r-.03,-.136],[r,-.096],[r,.096],[r-.03,.136],[r-.12,.136]]
 k.put(new T.LatheGeometry(profile.map(([x,h])=>new T.Vector2(x,h)),32),0,0,0,gun)
 k.put(new T.CylinderGeometry(r+.006,r+.006,.08,32,1,true),0,0,0,graphite)
 // Two stamped ears and an upset steel pin through the end of the strap.
 for(const s of [-1,1])k.box(-2.238,0,s*.303,.53,.244,.083,steel)
 k.rod(-pin,0,0,.168,.7,gun)
 k.rod(-pin,0,0,.106,.755,lip,0,8)
 k.finish()
 return swivel
}

// Solve in bottle centimetres from the two sibling poses. The lower swivel
// follows the pull while the upper one can slip freely during the screw turn.
function keeper(bottle,lid,mats,material){
 const lower=collar(bottle,'Neck swivel',mats,-2.485,2.179)
 const upper=collar(lid,'Lid swivel',mats,-1.018,2.046)
 const v=()=>new T.Vector3(),inverse=new T.Quaternion(),relative=new T.Quaternion()
 const center=v(),axis=v(),right=v(),back=v(),radial=v(),local=v()
 const a=v(),b=v(),out=v(),end=v(),tangent=v(),width=v(),normal=v()
 const previous=v(),sample=v(),steps=18
 const points=Array.from({length:steps+1},v)
 const section=[[-1,-.52],[-.8,-1],[.8,-1],[1,-.52],[1,.52],[.8,1],[-.8,1],[-1,.52]]
 const g=new T.BufferGeometry(),uv=[],index=[],shade=[]
 const pos=new T.BufferAttribute(new Float32Array(3*(steps+1)*8),3).setUsage(T.DynamicDrawUsage)
 for(let i=0;i<=steps;i++)for(let j=0;j<8;j++){
  const k=i*8+j,h=i*8+(j+1)%8
  const tone=i===0||i===steps?.48:abs(section[j][0])===1?.68:1
  shade.push(tone,tone,tone)
  uv.push((22+section[j][0]*15)/W,(200+111*i/steps)/H)
  if(i)index.push(k-8,h-8,h,k-8,h,k)
 }
 g.setAttribute('position',pos);g.setAttribute('color',new T.Float32BufferAttribute(shade,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
 const mesh=new T.Mesh(g,material)
 mesh.name='Cap keeper';mesh.frustumCulled=false;bottle.add(mesh)

 function curve(p,t,d){
  const s=1-t
  return p.lerpVectors(a,b,t*t*(3-2*t)).addScaledVector(out,3*d*t*s*s).addScaledVector(end,3*d*s*t*t)
 }
 function update(){
  inverse.copy(bottle.quaternion).invert()
  center.subVectors(lid.position,bottle.position).applyQuaternion(inverse)
  relative.multiplyQuaternions(inverse,lid.quaternion)
  axis.set(0,1,0).applyQuaternion(relative)
  // The neck swivel follows the screw turn. As the hand lets go, the
  // upper eye slides around the rim to the high side of the hanging cap.
  right.set(axis.y,-axis.x,0)
  if(right.lengthSq()<.0001)right.set(1,0,0)
  right.normalize();back.crossVectors(right,axis)
  const side=min(1,max(0,(-center.x-2.1)/5.9)),turn=side*side*(3-2*side)
  local.set(-1,0,0).applyQuaternion(relative)
  const twist=Math.atan2(local.dot(back),-local.dot(right))
  const offset=.24*(1-turn),heading=twist*(1-turn)+offset+PI*turn
  radial.copy(right).multiplyScalar(-cos(heading)).addScaledVector(back,sin(heading))
  local.copy(radial).applyQuaternion(relative.invert())
  upper.rotation.y=Math.atan2(local.z,-local.x)
  b.copy(center).addScaledVector(axis,upper.position.y).addScaledVector(radial,pin)
  const yaw=lower.rotation.y=twist*(1-turn)+max(-.41,min(.41,.16*b.z))*turn
  a.set(-pin*cos(yaw),lower.position.y,pin*sin(yaw))
  out.set((-.98+.67*turn)*cos(yaw+offset),-.33+1.35*turn,sin(yaw+offset)).normalize()
  end.copy(radial);end.y+=.31*(1-turn);end.normalize()

  // Store the slack in an outward bow. Fit its length with a small fixed
  // number of samples; rubber stretches when pulled beyond the free length.
  let low=.55,high=5
  for(let n=0;n<7;n++){
   const d=(low+high)*.5
   let length=0
   previous.copy(a)
   for(let j=1;j<=7;j++){
    curve(sample,j/7,d)
    length+=sample.distanceTo(previous)
    previous.copy(sample)
   }
   if(length<6.9)low=d
   else high=d
  }
  for(let i=0;i<=steps;i++)curve(points[i],i/steps,(low+high)*.5)
  // Transport the rectangular section around the bend without rolling it.
  width.set(sin(yaw),0,cos(yaw))
  for(let i=0;i<=steps;i++){
   const p=points[i],w=i===0||i===steps?.193:.274
   tangent.subVectors(points[min(steps,i+1)],points[max(0,i-1)]).normalize()
   normal.crossVectors(tangent,width).normalize()
   width.crossVectors(normal,tangent)
   for(let j=0;j<8;j++){
    sample.copy(p).addScaledVector(width,w*section[j][0]).addScaledVector(normal,.084*section[j][1])
    pos.setXYZ(i*8+j,sample.x,sample.y,sample.z)
   }
  }
  pos.needsUpdate=true
 }
 update()
 return update
}

let material
export function flaskClosure(bottle,lid,mats){
 material??=new T.MeshPhongMaterial({map:finish(),vertexColors:true,flatShading:true,
  specular:mats[0].specular,shininess:26})
 const neck=lathe(bottle,'Rolled steel mouth',material)
 const cap=lathe(lid,'Bakelite cap',material)
 // The gasket touches the rounded lip at y=0. Keep the bore open to the
 // flask's shoulder, fading to near black below the top few millimetres.
 neck.strip([[-2.70,2.09,0x355955],[-2.56,2.09,0x54716c],[-2.45,2.015,0x83918b],
  [-2.4,2.015,ink],[-2.365,2.06,gun],[-2.3,2.06,steel],[-2.26,2.014,gun],
  [-2.225,2.014],[-1.978,2.014],[-1.93,2.045,graphite],[-1.865,2.045,lip],
  [-1.8,1.997,steel],[-1.8,1.78,ink],[-1.735,1.66,graphite],[-1.62,1.58,gun],
  [-.51,1.58,steel],[-.43,1.624,graphite],[-.34,1.624,steel],[-.29,1.66,gun],
  [-.105,1.66,steel],[-.034,1.625,lip],[0,1.58,0xfff8df],[0,1.46,0xc2c6ba],
  [-.068,1.39,steel],[-.21,1.39,gun],[-.48,1.39,0x2e3030],
  [-1.1,1.39,0x111514],[-2.7,1.39,0x090c0c]],32,'steel')
 // Internal butyl seal, reinforcing sleeve and exposed bottom rim.
 cap.strip([[.663,0,ink],[.663,1.23,graphite],[.621,1.315,ink],[.57,1.364,graphite],
  [.57,1.675,ink],[.65,1.72,graphite],[.65,1.846,ink]],36,'seal')
 cap.strip([[.65,1.846,ink],[.32,1.846,0x282726],
  [-1.089,1.846,gun],[-1.18,1.899,steel],[-1.18,1.948,lip],[-1.123,1.948,gun],
  [-1.071,1.907,graphite]],36,'liner')
 // Two coarse opposed ramps. After a 1.65 radian turn the short dogs
 // clear the ends of the ramps and can slide straight past the lip.
 const pitch=.54/1.65
 for(const a of [-.74,PI-.74]){
  neck.strip([[-1.43,1.56,graphite],[-1.398,1.73,gun],[-1.351,1.781,steel],
   [-1.272,1.781,lip],[-1.213,1.716,steel],[-1.18,1.56,gun]],10,'steel',
   a-.20,a+1.46,pitch*1.66)
  cap.strip([[-.925,1.86,gun],[-.9,1.729,steel],[-.872,1.707,gun],
   [-.798,1.707,steel],[-.766,1.86,gun]],3,'liner',a+.14,a-.14,-pitch*.28)
 }
 // Eighteen broad moulded ribs. Fade their relief at both rolled edges.
 cap.strip([[-1.09,1.907],[-1.019,1.969],[-.96,1.969],[-.918,1.89],[-.886,1.89],
  [-.813,1.908,0xffffff,1],[.762,1.908,0xffffff,1],[.876,1.89],
  [.925,1.969],[1.024,1.969],[1.107,1.899],[1.18,1.768],[1.18,1.64]],72,'grip')
 cap.strip([[1.18,1.64],[1.08,1.547],[1.08,0]],72,'stamp')
 neck.build()
 cap.build()
 return keeper(bottle,lid,mats,material)
}
