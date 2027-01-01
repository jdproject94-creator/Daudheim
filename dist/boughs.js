import {rng} from './sector.js'
import * as T from './lib/three.module.min.js'
import {barkMap,sprayMap,pixelMap} from './woodcut.js'
import {bakeTrunk} from './timber.js'
const {sin,cos,abs,min,max,floor,PI}=Math
const V=(...a)=>new T.Vector3(...a)
const tau=PI*2

export function treePaint(){
 const wood=new T.MeshLambertMaterial({map:barkMap(),vertexColors:true,flatShading:true})
 const foliage=map=>new T.MeshBasicMaterial({map,alphaTest:.32,side:T.DoubleSide,vertexColors:true})
 const spray=foliage(sprayMap())
 const profiles=document.createElement('canvas')
 profiles.width=6*160;profiles.height=2*256
 const far=foliage(pixelMap(profiles))
 far.alphaTest=.36
 wood.userData.valleySurface='wood'
 spray.userData.valleySurface=far.userData.valleySurface='leaf'
 return {wood,spray,far}
}

// Record the branch paths and leaf planes once. Project the same cuts onto
// two perpendicular distance cards, leaving a real stem for timber hits.
export function grow(paint,batch,t,rnd=rng(91331+t*7321),x=0,z=0,h=16,town=false){
 const {wood,spray,far}=paint,b=batch(wood,x,z)
 const R=(a,b)=>a+rnd()*(b-a),ink=new T.Color(),cuts=[]
 let stem
 function limb(b,pts,radii,n,tint,light,trunk=false){
  const first=b.p.length
  const axis=pts.at(-1).clone().sub(pts[0]).normalize()
  const s=axis.clone().cross(abs(axis.z)<.88?V(0,0,1):V(1,0,0)).normalize()
  const cross=s.clone().cross(axis),turn=floor(rnd()*n)
  let v=rnd()
  for(let j=0;j<pts.length;j++){
   const p=pts[j],base=b.p.length/3
   if(j)v+=p.distanceTo(pts[j-1])*(trunk?.245:.37)
   const foot=trunk?min(1,.2+max(0,p.y)*.6):1
   ink.set(tint).multiplyScalar(light*foot)
   if(trunk&&p.y<1)ink.multiply(new T.Color(.73,.84,.61))
   for(let k=0;k<=n;k++){
    const a=tau*(k+turn)/n
    const radius=radii[j]*(trunk?1+.053*sin(a*3+t)+.033*cos(a*2-j*.57):1)
    const u=cos(a)*radius,w=sin(a)*radius
    b.p.push(p.x+u*s.x+w*cross.x,p.y+u*s.y+w*cross.y,p.z+u*s.z+w*cross.z)
    b.uv.push((t+(.5+63*k/n)/64)/6,v)
    b.c.push(ink.r,ink.g,ink.b)
    if(j&&k<n){
     const l=base+k-n-1
     b.ix.push(l,base+k,base+k+1,l,base+k+1,l+1)
    }
   }
  }
  if(trunk)stem=bakeTrunk(b,first,pts,radii,n)
  else if(!town&&pts[0].y>1)cuts.push({pts,radii,mid:pts[1]})
 }
 // xAxis and down are the two full edges of the textured plane.
 function fan(anchor,xAxis,down,flip,shade,tile=t){
  const o=anchor.clone()
  if(t<3)o.addScaledVector(down,-.5)
  else o.addScaledVector(xAxis,-.5).sub(down)
  const target=batch(spray,x,z),base=target.p.length/3
  const u=(tile+.019)/6,v=1-(flip+.019)*.5
  for(const [i,j] of [[0,1],[1,1],[1,0],[0,0]]){
   const p=o.clone().addScaledVector(xAxis,i).addScaledVector(down,j)
   target.p.push(p.x,p.y,p.z)
   target.uv.push(u+i*.962/6,v-j*.481)
   const level=shade*(t<3?.6+.6*i+.19*(1-j):.55+.53*(1-j))
   target.c.push(level,level,level)
  }
  target.ix.push(base,base+1,base+2,base,base+2,base+3)
  if(!town)cuts.push({o,xAxis,down,flip,mid:anchor})
 }
 function roots(r,a0,count){
  for(let j=0;j<count;j++){
   const a=a0+j*tau/count+R(-.31,.31),dx=r*cos(a),dz=r*sin(a),k=3.35+.83*cos(3*j+t)
   limb(b,[V(x+dx*.36,r*2.6,z+dz*.36),V(x+dx*1.53,r*.34,z+dz*1.53),
    V(x+dx*k+dz*.39,-.155,z+dz*k-dx*.39)],[r*.61,r*.47,r*.11],3,0xb4b08e,.58)
  }
 }
 function conifer(){
  const pine=t===1,broken=t===2
  h=[17.2,16.8,14.25][t]
  const r=[.295,.33,.36][t]
  const pts=[],radii=[]
  for(const f of [-.022,.014,.075,.24,.46,.65,.8,.92,1]){
   const u=max(0,f),bend=u*u
   pts.push(V(x+bend*[1.21,-.89,.32][t]+.29*u*sin(10*u+t),f*h,z+.38*u*sin(u*6+t)))
   radii.push(r*(f<0?1.88:f<.03?1.32:1.04-(broken?.78:1.01)*u**1.38))
  }
  limb(b,pts,radii,7,0xffffff,.97,true)
  roots(r,t,5)
  if(broken){
   const p=pts.at(-1)
   for(let j=0;j<3;j++){
    const a=j*2.1,q=p.clone().add(V(.064*cos(a),-.16,.064*sin(a)))
    limb(b,[q,q.clone().add(V(.08*cos(a),[.25,.72,.41][j],.09*sin(a)))],[.071,.004],3,0xffddb0,1.7)
   }
  }
  const count=pine?32:39
  for(let j=0;j<count;j++){
   const f=(j+R(.05,.87))/count,y=2.45+(h-2.57)*f
   let i=1
   while(pts[i].y<y)i++
   const start=pts[i-1].clone().lerp(pts[i],(y-pts[i-1].y)/(pts[i].y-pts[i-1].y))
   const a=j*2.4+R(-.27,.27),c=cos(a),s=sin(a)
   const stub=f<(pine?.41:broken?.155:.115)||rnd()<(broken?.22:.09)
   const span=pine?3.77*sin(PI*(.04+.94*f)):broken?3.69*(1-.58*f):4.1*(1-.95*f)**.75
   const l=stub?R(.26,1.12):span*R(.69,1.14)*(1+(t===0?-.22:.08)*c)
   const lift=stub?R(-.64,.34):l*(pine?R(-.09,.32)+f*.16:broken?R(-.33,.05)+.22*f:R(-.46,-.14)+.32*f)
   // Drooping spruce shelves, raised pine elbows and wind-stripped fir tips.
   const sweep=(broken?.21:pine?-.14:.09)*sin(j*1.73)
   const mid=start.clone().add(V(c*l*.52-s*l*sweep,lift*.52-(pine?.04:broken?.22:.16)*l,s*l*.52+c*l*sweep))
   const end=start.clone().add(V(c*l-s*l*.11,lift,s*l+c*l*.11))
   const width=r*(.31-.21*f)
   if(f>.74)mid.lerpVectors(start,end,.52)
   if(stub||f>.74)limb(b,[start,end],[width,stub?.026:.009],3,0xe0cfc0,.61)
   else limb(b,[start,mid,end],[width,width*.61,.009],3,0xe0cfc0,.61)
   if(stub)continue
   const edge=end.clone().sub(start).multiplyScalar(1.11)
   const spread=(pine?.73:broken?.88:1.12)*l*(.92+.14*cos(j*1.7))
   // Lateral, hanging and upturned sprays share the bough's exact origin.
   fan(start,edge,V(-s*.36*l,-spread,c*.36*l),j%2,.68+f*.51)
   fan(start,edge,V(-s*spread,(pine?.39:.13)*l,c*spread),1-j%2,.52+f*.41)
   for(const sign of [-1,1]){
    const tip=end.clone().add(V(-.18*l*c-s*l*.34*sign,.12*l,-.18*l*s+c*l*.34*sign))
    // Above the first heavy whorls the fork is painted in the fan.
    if(j%4===1&&f<.65)limb(b,[mid,tip],[width*.55,.007],3,0xe5d8c9,.66)
    fan(mid,tip.clone().sub(mid).multiplyScalar(1.34),V(-s*.18*l,-spread*.71,c*.18*l),sign>0?1:0,.93+f*.31)
   }
  }
  return r
 }
 function hardwood(){
  const pale=t!==4
  const r=R(.014,.021)*h*(pale?.84:1.13)
  const tint=pale?0xf1eedf:0xfff3e4,lean=R(-.083,.086),tilt=R(-.058,.079)
  const pts=[],radii=[],a0=R(0,tau)
  const narrow=town&&abs(x)<21 && abs(z)<30
  for(const f of [-.018,.016,.071,.18,.3,.41,.53,.65,.76,.87,1]){
   const y=h*f,wobble=max(0,f)*h*(pale?.038:.052)
   pts.push(V(x+y*lean+sin(f*13)*wobble,y,z+y*tilt+cos(f*9)*wobble))
   radii.push(f<.01?r*2:f<.025?r*1.52:r*(1.027-f**1.34))
  }
  limb(b,pts,radii,7,tint,R(.83,1.12),true)
  if(x===-9.74){
   const branch=(start,end,width,taper)=>limb(b,[start,end],[width,taper],4,0xbdb8a8,.64)
   const spine=[pts[6],V(-8.4,9.78,10.1),V(-7.1,10.4,10.29),V(-5.74,10.84,10.1),V(-4.54,11.13,9.6),V(-3.15,11.03,9.6)]
   for(let k=1;k<spine.length;k++){
    const p=spine[k],w=.045*(6-k)
    branch(spine[k-1],p,w,w-.032)
    for(const s of [-1,1]){
     const tip=V(p.x+.5+.18*sin(k),p.y+s*(1+.34*sin(k+s)),p.z+cos(k*3+s))
     branch(p,tip,.078-.01*k,.025)
     for(let j=0;j<5;j++){
      const o=tip.clone().lerp(p,.16*j),q=V(o.x+.26+.33*sin(j*k),o.y+s*(j%2?.47:.18),o.z+.43*cos(k+j))
      branch(o,q,.023,.012)
      if(j%2)branch(q,V(q.x+.23,q.y+.06*sin(j),q.z+.19),.014,.008)
     }
    }
   }
  }
  roots(r,a0,5)
  for(let j=0;j<13;j++){
   const q=3.14+j*.51,f=q%1,o=pts[floor(q)].clone().lerp(pts[floor(q)+1],f)
   const ang=a0+j*2.4+R(-.42,.42),stub=j<2 || rnd()<.14
   let len=(stub?R(.42,1.16):h*R(.131,.286))*(1-.036*j)
   // The old pasture beeches split sideways early, unlike the silver birch.
   if(!pale&&!stub)len*=1.14+.2*cos(j)
   if(narrow && o.y<6.9)len=min(len,abs(x)<8?1.75:1.23)
   const dx=cos(ang)*len,dz=sin(ang)*len
   const rise=(stub?R(-.3,.5):(R(.29,.87)+j*.071)*(pale?1:.79))*len
   const p=V(o.x+dx*.36,o.y+rise*(.2+.18*sin(j)),o.z+dz*.36)
   const u=V(o.x+dx*.74+dz*.12,o.y+rise*(.46+.25*cos(j)),o.z+dz*.74-dx*.12)
   const end=V(o.x+dx,o.y+rise,o.z+dz)
   const base=r*R(.26,.5)*(1-j*.044)
   if(stub)limb(b,[o,end],[base,base*.29],3,tint,.66)
   else limb(b,[o,p,u,end],[base,base*.7,base*.45,narrow?.026:.009],3,tint,.66)
   if(stub)continue
   const elbow=pale?.46:.64
   const fork=V(u.x+dz*elbow,u.y+len*((pale?.26:.09)+.19*sin(j)),u.z-dx*elbow)
   limb(b,[p,fork],[base*.46,narrow?.019:.006],3,tint,.53)
   const size=len*R(.79,1.24),hanging=pale && j<10
   if(x===-9.74)continue
   function twig(point,a,down,flip,scale){
    const bare=t===5||town&&(j<5||point.y<6.1||abs(x)<5.5)
    const length=min(size,h*.235)*scale*(bare?.85:pale?1.17:1.13)
    const width=length*(bare?.97:pale?.91:1.48)
    const across=V(width*cos(a),width*.14*sin(a*4),width*sin(a))
    const reach=length*(pale?.32:.69+.21*sin(a*4))
    const fall=V(-reach*cos(ang),length*(down?1.08:pale?-1.02:-.59+.28*sin(a*3)),-reach*sin(ang))
    fan(point,across,fall,flip,.82+.023*j,bare?5:t)
   }
   twig(end,ang+.32,hanging&&j%2===1,j%2,1)
   twig(u,ang+1.51,hanging,1-j%2,.92)
   twig(fork,ang+1.04,hanging&&j%3===0,j%2,.89)
   if(t!==5&&(!town||j>4)){
    twig(end,ang+1.86,false,1-j%2,.94)
    twig(p,ang+1.28,false,j%2,1.1)
    twig(u,ang-.62,false,1-j%2,1.02)
    if(j%2)twig(fork,ang+2.41,false,1-j%2,.82)
   }
  }
  if(t!==5&&x!==-9.74){
   // Fill the fork under the terminal shoot from the adjoining ring.
   for(let j=0;j<3;j++){
    const a=a0+j*2.094
    fan(pts[8],V(3.4*cos(a),.15,3.4*sin(a)),V(1.24*sin(a),-h*.21,-1.24*cos(a)),j%2,.82)
   }
   for(let j=0;j<4;j++){
    const a=a0+j*1.6
    fan(pts[9],V(2.8*cos(a),.34*sin(3*a),2.8*sin(a)),V(sin(a),-h*.176,-cos(a)),j%2,.95)
   }
  }
  return r
 }
 const radius=t<3?conifer():hardwood()
 const near=stem
 function distant(){
  const ids=t<3?[0,2,5,8]:[0,2,6,10]
  limb(batch(wood,x,z),ids.map(i=>near.points[i]),ids.map(i=>near.radii[i]),4,0xf4eddf,.89,true)
  const dst=batch(far,x,z)
  const ctx=far.map.image.getContext('2d')
  const bounds=new T.Box3()
  for(const cut of cuts){
   if(cut.pts)for(const p of cut.pts)bounds.expandByPoint(p)
   else{
    const {o,xAxis,down}=cut
    bounds.expandByPoint(o);bounds.expandByPoint(o.clone().add(xAxis))
    bounds.expandByPoint(o.clone().add(down));bounds.expandByPoint(o.clone().add(xAxis).add(down))
   }
  }
  for(let i=0;i<2;i++){
   const axis=i?'z':'x',depth=i?'x':'z'
   const left=bounds.min[axis]-.3,right=bounds.max[axis]+.3
   const bottom=bounds.min.y-.32,top=bounds.max.y+.32
   const sx=160/(right-left),sy=256/(top-bottom)
   ctx.save();ctx.translate(t*160,i*256)
   ctx.beginPath();ctx.rect(0,0,160,256);ctx.clip()
   ctx.imageSmoothingEnabled=false
   ctx.lineCap='round';ctx.strokeStyle=t===3?'#827966':t===5?'#544d44':'#392e29'
   for(const {pts,radii,o,xAxis,down,flip} of cuts.sort((a,b)=>a.mid[depth]-b.mid[depth])){
    if(pts){
     for(let n=1;n<pts.length;n++){
      ctx.lineWidth=max(1.35,(radii[n]+radii[n-1])*sx)
      ctx.beginPath();ctx.moveTo((pts[n-1][axis]-left)*sx,(top-pts[n-1].y)*sy)
      ctx.lineTo((pts[n][axis]-left)*sx,(top-pts[n].y)*sy);ctx.stroke()
     }
    }else{
     ctx.save()
     ctx.transform(xAxis[axis]*sx,-xAxis.y*sy,down[axis]*sx,-down.y*sy,(o[axis]-left)*sx,(top-o.y)*sy)
     ctx.drawImage(spray.map.image,t*96+2,flip*96+2,92,92,0,0,1,1);ctx.restore()
    }
   }
   ctx.restore()
   const base=dst.p.length/3
   for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
    const lateral=u?right:left
    dst.p.push(i?0:lateral,v?top:bottom,i?lateral:0)
    dst.uv.push((t+u)/6,(1-i+v)/2)
    const k=v?.96:.72
    dst.c.push(k,k,k)
   }
   dst.ix.push(base,base+1,base+2,base,base+2,base+3)
  }
  return stem
 }
 return {near,distant,radius}
}

export function treeGeometry(bins,wood){
 const parts=[]
 for(const {m,p,c,uv,ix} of bins.values()){
  const g=new T.BufferGeometry()
  for(const [key,data,n] of [['position',p,3],['color',c,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,n))
  g.setIndex(ix)
  if(m===wood)g.computeVertexNormals()
  g.computeBoundingSphere()
  parts.push([g,m])
 }
 return parts
}
