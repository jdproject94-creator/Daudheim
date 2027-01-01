import {rng} from './sector.js'
import * as T from './lib/three.module.min.js'
import {sprayMap,pixelMap,SPRAY,CUTS,GUTTER} from './woodcut.js'
import {barkMap} from './cambium.js'
import {barkU,barkStep} from './bark-uv.js'
import {bakeTrunk} from './timber.js'
const {sin,cos,abs,min,max,floor,PI}=Math
const V=(...a)=>new T.Vector3(...a)
const tau=PI*2

export function treePaint(){
 const wood=new T.MeshLambertMaterial({map:barkMap(),vertexColors:true,flatShading:true})
 const foliage=map=>{
  // Crisp magnification, continuous filtering as a spray shrinks below
  // a pixel. Both levels use the same coverage threshold.
  map.minFilter=T.LinearMipmapLinearFilter
  return new T.MeshBasicMaterial({map,alphaTest:.276,side:T.DoubleSide,vertexColors:true})
 }
 const spray=foliage(sprayMap())
 const profiles=document.createElement('canvas')
 profiles.width=6*160;profiles.height=2*256
 const far=foliage(pixelMap(profiles))
 wood.userData.valleySurface='wood'
 spray.userData.valleySurface=far.userData.valleySurface='leaf'
 return {wood,spray,far}
}

// Record the branch paths and leaf planes once. Project the same cuts onto
// two perpendicular distance cards, leaving a real stem for timber hits.
export function grow(paint,batch,t,rnd=rng(91331+t*7321),x=0,z=0,h=16,town=false){
 const {wood,spray,far}=paint,b=batch(wood,x,z)
 const R=(a,b)=>a+rnd()*(b-a),ink=new T.Color(),cuts=[]
 // Isolate the crown details from the placement and collision RNG.
 const bud=rng(24931+173*t+Math.floor(x*1251+z*517))
 const vary=(a,b)=>a+bud()*(b-a)
 let stem
 function limb(b,pts,radii,n,tint,light,trunk=false){
  const first=b.p.length
  const axis=pts.at(-1).clone().sub(pts[0]).normalize()
  const s=axis.clone().cross(abs(axis.z)<.88?V(0,0,1):V(1,0,0)).normalize()
  const cross=s.clone().cross(axis),turn=floor(rnd()*n)
  const offset=rnd()
  let v=offset
  for(let j=0;j<pts.length;j++){
   const p=pts[j],base=b.p.length/3
   if(j)v+=barkStep(p.distanceTo(pts[j-1]),radii[j-1],radii[j],n,trunk)
   const foot=trunk?min(1,.2+max(0,p.y)*.6):1
   ink.set(tint).multiplyScalar(light*foot)
   if(trunk&&p.y<1)ink.multiply(new T.Color(.73,.84,.61))
   // Leaf-bearing tips terminate in a point. Keep full rings on the
   // contact stem, root collars and snapped stubs.
   if(!trunk&&j===pts.length-1&&radii[j]<.023){
    b.p.push(p.x,p.y,p.z)
    b.uv.push(barkU(t,.5,0,n,offset),v)
    b.c.push(ink.r,ink.g,ink.b)
    for(let k=base-n-1;k<base-1;k++)b.ix.push(k,base,k+1)
    continue
   }
   for(let k=0;k<=n;k++){
    const a=tau*(k+turn)/n
    const radius=radii[j]*(trunk?1+.053*sin(a*3+t)+.033*cos(a*2-j*.57):1)
    const u=cos(a)*radius,w=sin(a)*radius
    b.p.push(p.x+u*s.x+w*cross.x,p.y+u*s.y+w*cross.y,p.z+u*s.z+w*cross.z)
    b.uv.push(barkU(t,k/n,radii[j],n,offset,trunk),v)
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
 // Build an orthogonal frame around the shoot. A skewed plane turns leaves
 // into streaks, particularly when a fork is aligned with its parent.
 function fan(anchor,xAxis,down,shade,tile=t){
  const needle=tile<3,along=needle?xAxis:down,across=needle?down:xAxis
  const len=along.length()
  const width=max(.82*len,min(1.16*len,across.length()))
  across.addScaledVector(along,-across.dot(along)/(len*len))
  if(across.lengthSq()<.0001)across.copy(along).cross(abs(along.y)<.9*len?V(0,1,0):V(0,0,1))
  across.setLength(width)
  const o=anchor.clone()
  if(needle)o.addScaledVector(down,-.5)
  else o.addScaledVector(xAxis,-.5).sub(down)
  const target=batch(spray,x,z),base=target.p.length/3
  const row=floor(bud()*CUTS),pad=(GUTTER+.5)/SPRAY,span=1-2*pad
  // Turn the outer half of each spray out of plane. Both triangles
  // share their centre diagonal and the petiole stays on the branch.
  const curl=xAxis.clone().cross(down).setLength(len*(.18+.08*sin(base*1.41)))
  if(row===1)curl.negate()
  for(const [i,j] of [[0,1],[1,1],[1,0],[0,0]]){
   const p=o.clone().addScaledVector(xAxis,i).addScaledVector(down,j)
   if(needle?i&&j:!i&&!j)p.add(curl)
   target.p.push(p.x,p.y,p.z)
   target.uv.push((tile+pad+i*span)/6,1-(row+pad+j*span)/CUTS)
   const level=shade*(needle?.56+.61*i+.19*(1-j):.56+.64*(1-j))
   target.c.push(level,level,level)
  }
  target.ix.push(base,base+1,base+2,base,base+2,base+3)
  if(!town)cuts.push({o,xAxis,down,row,curl,mid:o.clone().addScaledVector(xAxis,.5).addScaledVector(down,.5)})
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
  // Small, offset whorls. The leader of a spruce carries short fresh
  // growth, while the Scots pine keeps a wide, sun-seeking upper crown.
  const count=pine?31:32
  for(let j=0;j<count;j++){
   const tier=floor(j/3),slot=j%3
   const f=min(.988,(j+.55+.54*(1-slot)+R(-.24,.24))/count)
   const y=2.55+(h-2.68)*f
   let i=1
   while(pts[i].y<y)i++
   const start=pts[i-1].clone().lerp(pts[i],(y-pts[i-1].y)/(pts[i].y-pts[i-1].y))
   const a=tier*1.39+slot*2.094+R(-.38,.38),c=cos(a),s=sin(a)
   const stub=f<(pine?.34:broken?.16:.096)||f<.85&&rnd()<(broken?.25:.083)
   const span=pine?3.7*sin(PI*(.08+.86*f))**.66:broken?3.52*(1-.63*f):4.24*(1-.892*f)**.67
   const l=stub?R(.23,1.03):span*R(.79,1.15)*(1+(t===0?-.14:.09)*c)
   const lift=stub?R(-.69,.28):l*(pine?R(.04,.41)+f*.16:broken?R(-.38,.07)+.23*f:R(-.62,-.29)+.47*f)
   const sweep=R(-.17,.19)
   const mid=start.clone().add(V(c*l*.5-s*l*sweep,lift*.45-(pine?.08:broken?.21:.13)*l,s*l*.5+c*l*sweep))
   const end=start.clone().add(V(c*l-s*l*.087,lift,s*l+c*l*.087))
   const width=r*(.32-.23*f)
   if(f>.76)mid.lerpVectors(start,end,.5)
   if(stub||f>.76)limb(b,[start,end],[width,stub?.021:.009],3,0xe0cfc0,.61)
   else limb(b,[start,mid,end],[width,width*.61,.009],3,0xe0cfc0,.61)
   if(stub)continue
   const side=V(-s,0,c),rise=V(0,1,0)
   const angle=vary(-.98,.98)
   function needles(root,q,roll,stretch,shade){
    const axis=q.clone().sub(root).multiplyScalar(stretch)
    const down=side.clone().multiplyScalar(sin(roll)).addScaledVector(rise,-cos(roll)).multiplyScalar(axis.length()*.92)
    fan(root,axis,down,shade)
   }
   // Spread the foliage among the elbow, tip and two lateral shoots.
   // Never span the hollow of a bent branch with a single print.
   const light=.78+.42*f+vary(-.12,.12)
   if(!pine||f>.6)needles(start,mid,angle,1.66,light*.78)
   if(pine||broken||j%2)needles(start,mid,angle+1.51,pine?1.27:1.64,light*.75)
   needles(mid,end,angle+.22,1.51,light)
   needles(mid,end,angle+1.63,1.46,light*.88)
   for(const sign of [-1,1]){
    const tip=end.clone().addScaledVector(side,l*sign*vary(.28,.51))
    tip.add(V(-.19*l*c,l*(pine?vary(.04,.29):vary(-.37,.06)),-.19*l*s))
    if((pine||j%4===1)&&f<.56)limb(b,[mid,tip],[width*.55,.007],3,0xe5d8c9,.66)
    needles(mid,tip,vary(-1.22,1.17),vary(1.21,1.52),light*vary(.81,1.22))
   }
  }
  if(!broken){
   // A live terminal bud and shorter ascending laterals soften the pole.
   for(let j=0;j<5;j++){
    const a=j*2.4,k=(pine?1.48:.85)*vary(.74,1.18)
    const p=pts[7].clone().lerp(pts[8],j*.18+.15)
    fan(p,V(k*cos(a),k*vary(.57,1.15),k*sin(a)),V(-k*sin(a),-.22*k,k*cos(a)),vary(.94,1.22))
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
   const rise=(stub?R(-.3,.5):(R(.32,.95)+j*.062)*(pale?.9:.72))*len
   const p=V(o.x+dx*.36,o.y+rise*(.2+.18*sin(j)),o.z+dz*.36)
   const u=V(o.x+dx*.74+dz*.12,o.y+rise*(.46+.25*cos(j)),o.z+dz*.74-dx*.12)
   const end=V(o.x+dx,o.y+rise,o.z+dz)
   const base=r*R(.26,.5)*(1-j*.044)
   if(stub)limb(b,[o,end],[base,base*.29],3,tint,.66)
   else limb(b,[o,p,u,end],[base,base*.7,base*.45,narrow?.026:.009],3,tint,.66)
   if(stub)continue
   const elbow=pale?.46:.64
   const fork=V(u.x+dz*elbow,u.y+len*((pale?.33:.17)+.22*sin(j)),u.z-dx*elbow)
   limb(b,[p,fork],[base*.46,narrow?.019:.006],3,tint,.53)
   const size=len*R(.9,1.25)
   if(x===-9.74)continue
   const bare=t===5||town&&(j<5||abs(x)<5.5)
   function twig(point,azimuth,pitch,scale){
    const reach=min(size,h*.231)*scale*vary(.98,1.24)*(bare?1:pale?1.21:1.28)
    const down=V(-cos(azimuth)*cos(pitch),-sin(pitch),-sin(azimuth)*cos(pitch)).multiplyScalar(reach)
    const across=V(-sin(azimuth),vary(-.6,.62),cos(azimuth)).multiplyScalar(reach)
    fan(point,across,down,(.74+.026*j)*vary(.74,1.15),bare||town&&point.y<6.1?5:t)
   }
   // Unequal sub-forks carry the leaf mass. A birch has pendulous
   // laterals off an upright tip, beech grows in wider spreading layers.
   for(const sign of [-1,1]){
    const shoulder=sign>0?u:fork
    const a=ang+sign*vary(.52,1.39)
    const reach=len*vary(.27,.57)
    const tip=shoulder.clone().add(V(cos(a)*reach,reach*vary(.22,1.16),sin(a)*reach))
    // No extra draws from the settlement RNG when adding minor branchlets.
    if(!town)limb(b,[shoulder,tip],[base*.31,.008],3,tint,.66)
    else tip.copy(shoulder)
    const hanging=pale&&j<10&&!bare
    twig(tip,a,pale?vary(.74,1.29):vary(.1,.88),bare?.65:.74)
    twig(shoulder,a+sign*.67,hanging?vary(-1.36,-.68):vary(.14,.98),bare?.65:.8)
    if(!bare)twig(tip,a-sign*.69,hanging?vary(-.79,.07):vary(.45,1.35),.71)
   }
   twig(end,ang+.19,pale?1.13:.69,bare?.78:.92)
   twig(end,ang-1.26,pale?.33:.09,bare?.61:.72)
   if(!bare){
    twig(p,ang+1.29,vary(.58,1.19),.91)
    twig(u,ang+1.32,vary(.71,1.32),.88)
    twig(p,ang-.69,vary(.29,1.16),.96)
    twig(fork,ang-1.6,vary(.34,1.3),.8)
   }
  }
  if(x!==-9.74){
   for(let j=0;j<13;j++){
    const a=a0+j*2.4,y=j<2?6:j<5?7:j<9?8:9,k=h*(t===5?.114:pale?.194:.223)*vary(.73,1.08)
    const pitch=vary(.44,1.36)
    fan(pts[y],V(-k*sin(a),0,k*cos(a)),V(-cos(a)*cos(pitch),-sin(pitch),-sin(a)*cos(pitch)).multiplyScalar(k),vary(.78,1.15))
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
    const {o,xAxis,down,curl}=cut
    bounds.expandByPoint(o);bounds.expandByPoint(o.clone().add(xAxis))
    bounds.expandByPoint((t<3?o.clone().add(xAxis).add(down):o.clone()).add(curl))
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
   ctx.imageSmoothingEnabled=true
   ctx.lineCap='round';ctx.strokeStyle=t===3?'#827966':t===5?'#544d44':'#392e29'
   for(const {pts,radii,o,xAxis,down,row,curl} of cuts.sort((a,b)=>a.mid[depth]-b.mid[depth])){
    if(pts){
     for(let n=1;n<pts.length;n++){
      ctx.lineWidth=max(1.1,(radii[n]+radii[n-1])*sx)
      ctx.beginPath();ctx.moveTo((pts[n-1][axis]-left)*sx,(top-pts[n-1].y)*sy)
      ctx.lineTo((pts[n][axis]-left)*sx,(top-pts[n].y)*sy);ctx.stroke()
     }
    }else{
     // Bake both triangles with the same bend used by the close mesh.
     const w=SPRAY-2*GUTTER
     for(const outer of [false,true]){
      const bend=outer===(t<3)?curl:null
      const base=bend?o.clone().addScaledVector(bend,outer?-1:1):o
      const dx=bend?xAxis.clone().addScaledVector(bend,outer?1:-1):xAxis
      const dy=bend?down.clone().addScaledVector(bend,outer?1:-1):down
      ctx.save()
      ctx.transform(dx[axis]*sx,-dx.y*sy,dy[axis]*sx,-dy.y*sy,(base[axis]-left)*sx,(top-base.y)*sy)
      ctx.beginPath();ctx.moveTo(0,1);ctx.lineTo(1,0);ctx.lineTo(+outer,+outer);ctx.clip()
      ctx.drawImage(spray.map.image,t*SPRAY+GUTTER,row*SPRAY+GUTTER,w,w,0,0,1,1);ctx.restore()
     }
    }
   }
   ctx.restore()
   const base=dst.p.length/3
   for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
    const lateral=u?right:left
    dst.p.push(i?0:lateral,v?top:bottom,i?lateral:0)
    dst.uv.push((t+u)/6,(1-i+v)/2)
    const k=v?1.03:.69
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
