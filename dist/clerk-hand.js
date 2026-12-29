import {handShape} from './civilian-hands.js'
import {section} from './mitt-leather.js'
import * as T from './lib/three.module.min.js'
import {minimumJerk as progress} from './sector.js'

const {PI,sin,cos,atan2,min,max}=Math
const V=(...p)=>new T.Vector3(...p)
const mix=(a,b,u)=>a+(b-a)*u

// A single sleeve of fabric from the knuckle to the fingertip. The
// centres follow the three bones. Only the rings over each crease rotate
// partway into the next link, so the knuckle keeps its volume when bent.
function fingerSkin(base,mid,end,a,b,c,r,thumb,material,tint){
 const ring=[
  [-.82*r,.46,0],[0,thumb?1.55:1.04,0],[.32*a,thumb?1.35:1,0],
  [a-.9*r,.91,.04],[a,.984,.5],[a+.84*r,.9,.96],
  [a+b-.75*r,.84,1.06],[a+b,.9,1.5],[a+b+.75*r,.828,1.94],
  [a+b+c,.818,2],[a+b+c+.49*r,.66,2],[a+b+c+.78*r,.34,2],[a+b+c+.86*r,.06,2]
 ]
 const count=8,geo=new T.BufferGeometry(),ix=[],verts=[],colors=[],uv=[]
 const dye=new T.Color(tint),slice=[]
 for(let i=0;i<count;i++)slice.push([cos(i*2*PI/count),sin(i*2*PI/count)])
 for(let row=0;row<ring.length;row++){
  for(let i=0;i<count;i++){
   const j=row*count+i,k=row*count+(i+1)%count
   const h=i===0?.715:.94+.055*slice[i][1]
   colors.push(dye.r*h,dye.g*h,dye.b*h)
   uv.push(i*.013,ring[row][0]*1.98)
   verts.push(0,0,0)
   if(row)ix.push(j-count,k-count,j,k-count,k,j)
   if(i>0&&i<count-1){
    if(!row)ix.push(0,k,j)
    if(row===ring.length-1)ix.push(row*count,j,k)
   }
  }
 }
 const pos=new T.Float32BufferAttribute(verts,3).setUsage(T.DynamicDrawUsage)
 geo.setIndex(ix);geo.setAttribute('position',pos)
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.boundingSphere=new T.Sphere(V(),a+b+c+r)
 base.add(new T.Mesh(geo,material))
 let prevX,prevY
 return ()=>{
  const x=mid.rotation.x,y=end.rotation.x
  if(x===prevX&&y===prevY)return
  prevX=x;prevY=y
  const sx=sin(x),cx=cos(x),sy=sin(x+y),cy=cos(x+y)
  let i=0
  for(const [z,width,angle] of ring){
   const pitch=angle<1?x*angle:x+y*(angle-1)
   const m=max(0,min(b,z-a)),n=max(0,z-a-b)
   const Y=-sx*m-sy*n,Z=min(a,z)+cx*m+cy*n
   const w=r*width,uy=w*cos(pitch),uz=w*sin(pitch)
   for(const [s,t] of slice)pos.setXYZ(i++,s*w,Y+t*uy,Z+t*uz)
  }
  pos.needsUpdate=true
  geo.computeVertexNormals()
 }
}

// Keep the clerk's animated contacts. A single strip spans all three
// lower chains, including the changing curl during typing and release.
function clerkMitt(palm,chains,side,material,tint){
 const rows=[[-.16,1],[.58,1.03],[1,.98],[1.5,.92],[2,.89],[2.71,.84],[3.32,.56]]
 const n=section.length,g=new T.BufferGeometry(),ix=[],colors=[],uv=[],dye=new T.Color(tint)
 const pos=new T.BufferAttribute(new Float32Array(n*rows.length*3),3).setUsage(T.DynamicDrawUsage)
 rows.forEach(([a],j)=>section.forEach(([u,v],i)=>{
  const k=j*n+i,l=j*n+(i+1)%n,tone=(.85+.11*v)*(j===2||j===4?.77:1)
  colors.push(dye.r*tone,dye.g*tone,dye.b*tone);uv.push(.06*(1+u),a*.05)
  if(j)ix.push(k-n,l-n,k,k,l-n,l)
  if(i>0&&i<n-1){
   if(!j)ix.push(0,l,k)
   if(j===rows.length-1)ix.push(j*n,k,l)
  }
 }))
 g.setAttribute('position',pos);g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix)
 g.boundingSphere=new T.Sphere(V(0,0,.10),.115)
 palm.add(new T.Mesh(g,material))
 const p=V(),q=new T.Quaternion(),local=new T.Quaternion()
 return ()=>{
  let i=0
  for(const [j,w] of rows)for(const [u,v] of section){
   const digit=chains[1-side*Math.sign(u)],{a,b,c,r,base,mid,end}=digit
   p.copy(base.position);q.copy(base.quaternion)
   p.add(delta.set(0,0,a*min(1,j)).applyQuaternion(q))
   if(j>=1){
    q.multiply(mid.quaternion)
    p.add(delta.set(0,0,b*min(1,j-1)).applyQuaternion(q))
   }
   if(j>=2){
    q.multiply(end.quaternion)
    p.add(delta.set(0,0,c*(j-2)).applyQuaternion(q))
   }
   if(j===1||j===2)q.multiply(local.setFromAxisAngle(hinge,-.5*(j===1?mid:end).rotation.x))
   p.add(delta.set(u*r*w,v*r*w,0).applyQuaternion(q))
   pos.setXYZ(i++,p.x,p.y,p.z)
  }
  pos.needsUpdate=true;g.computeVertexNormals()
 }
}

// Joint centres in metres, with local +Z down a phalanx and +Y out of
// the palm. Only the base can spread. PIP and DIP rotate in one plane.
// The shorter thumb starts at the saddle joint in the heel of the palm.
export function clerkHand(batch,palm,side,glove,material){
 const {shape,part}=batch
 const cut=handShape((x,y,z)=>[side*x*.001,-y*.001,z*.001],side>0,'palm')
 shape(palm,glove,0,0,0,1,1,1,0,0,0,cut)
 function digit(label,x,y,z,a,b,c,r,kind){
  const isThumb=kind==='thumb'
  const base=part(palm,label,side*x,y,z)
  const mid=part(base,label+' · second joint',0,0,a)
  const end=part(mid,label+' · final joint',0,0,b)
  part(end,label+' · pad',0,0,c)
  const skin=kind?fingerSkin(base,mid,end,a,b,c,r,isThumb,material,glove):null
  return {base,mid,end,a,b,c,r,skin}
 }
 const fingers=[
  digit('Finger '+side+' 0',.027,0,.066,.034,.021,.015,.01,'index'),
  digit('Finger '+side+' 1',.009,-.003,.082,.037,.024,.016,.0105),
  digit('Finger '+side+' 2',-.01,-.002,.079,.034,.022,.015,.0098),
  digit('Finger '+side+' 3',-.028,.001,.07,.028,.017,.013,.0086)
 ]
 const thumb=digit('Thumb '+side,.022,.015,.043,.043,.034,.025,.012,'thumb')
 return {fingers,thumb,mitt:clerkMitt(palm,fingers.slice(1),side,material,glove)}
}

const padTarget=V(),line=V(),bendAxis=V(),delta=V(),basis=new T.Matrix4()
const padQ=new T.Quaternion(),jointQ=new T.Quaternion(),hinge=V(1,0,0)
// Two coupled hinges define the knuckle-to-pad distance. Solve for
// their flexion, then point the whole bent chain towards the contact.
// The two segments of the thumb fold towards the index.
function grip({base,mid,end,a,b,c},pad,thumb,weight,open){
 const ratio=thumb?1.17:.62
 line.subVectors(pad,base.position)
 const r2=line.lengthSq(),limit=thumb?1.04:1.75
 let lo=0,hi=limit
 for(let n=0;n<12;n++){
  const m=(lo+hi)*.5,d=m*(1+ratio)
  const reach=a+b*cos(m)+c*cos(d),curl=b*sin(m)+c*sin(d)
  if(reach*reach+curl*curl>r2)lo=m
  else hi=m
 }
 const m=(lo+hi)*.5,d=m*(1+ratio)
 const baseFlex=atan2(b*sin(m)+c*sin(d),a+b*cos(m)+c*cos(d))
 line.normalize()
 if(thumb)bendAxis.set(-.15,-1,0)
 else bendAxis.set(0,1,0)
 delta.crossVectors(bendAxis,line).normalize()
 bendAxis.crossVectors(line,delta)
 basis.makeBasis(delta,bendAxis,line)
 padQ.setFromRotationMatrix(basis).multiply(jointQ.setFromAxisAngle(hinge,baseFlex+.21*open))
 base.quaternion.slerp(padQ,weight)
 mid.rotation.x=mix(mid.rotation.x,-m*(1-.15*open),weight)
 end.rotation.x=mix(end.rotation.x,-m*ratio*(1-.29*open),weight)
}

// This glove closes toward +Y using negative X flexion. Its opposed
// thumb has a 10 degree resting curl and a 162 degree saddle rotation.
// Limit the authored YXZ coordinates before resampling the cloth.
const rad=PI/180,thumbRest=10*rad,saddle=162*rad,spread=12*rad
function finishDigit({base,mid,end,skin},s,thumb){
 const e=base.rotation
 if(thumb){
  // Bound the direction of the thumb inside a 65° cone about its
  // resting axis, even when opposition and curl peak at the same time.
  const flex=max(thumbRest,min(thumbRest+55*rad,-e.x))
  const limit=(cos(65*rad)-sin(thumbRest)*sin(flex))/(cos(thumbRest)*cos(flex))
  const yaw=min(65*rad,Math.acos(max(-1,min(1,limit))))
  e.set(-flex,s*max(0,min(yaw,s*e.y)),
   s*saddle+max(-spread,min(spread,e.z-s*saddle)),'YXZ')
 }else{
  e.set(max(-PI/2,min(0,e.x)),max(-spread,min(spread,e.y)),0,'YXZ')
 }
 mid.rotation.set(max(thumb?-PI/2:-100*rad,min(0,mid.rotation.x)),0,0)
 end.rotation.set(max(-74*rad,min(0,end.rotation.x)),0,0)
 skin?.()
}

export function poseDigits({fingers,thumb,s,mitt},{t,a,keys,filing,offer,pinch,relax,contact,normal,edge,retain}){
 // Keep the palm broad. The three free fingers curl in sequence
 // as the hand rises, then let go from the little finger inwards.
 thumb.base.rotation.set(-.37,.51*s+.085*filing,s*2.74,'YXZ')
 thumb.mid.rotation.x=-.41-.12*filing
 thumb.end.rotation.x=-.35-.16*filing
 for(let j=0;j<4;j++){
  const {base,mid,end}=fingers[j]
  const press=s<0?keys*(1-offer)*max(0,sin(t*8.3-1.84*j))**3:0
  const rest=s>0?.33+.073*j:.122+.012*j+.186*press
  const fold=(s>0?offer:0)*(1-progress(1.62-.037*j,2.15-.047*j,a))
  const supporting=.78+.071*j+.12*progress(.24+.04*j,.83+.035*j,a)
  const curl=mix(rest+filing*(j?.06:.28),supporting,fold)
  base.rotation.set(-curl,(1.4-j)*.041*s,0,'YXZ')
  mid.rotation.x=-1.23*curl-.19*press
  end.rotation.x=-.66*curl-.13*press
 }
 if(filing>0)grip(thumb,edge,true,filing*retain,0)
 if(pinch>0){
  // Keep the pad on the outer label edge. The thumb joint needs more
  // clearance along the face normal as the cartridge tips forward.
  padTarget.set(-.0077,.009,-.0056).add(contact).addScaledVector(normal,.0111+.0052*normal.z)
  grip(thumb,padTarget,true,pinch,relax)
  // Release perpendicular to the label before drawing the index back.
  const lower=progress(1.51,1.69,a)*(1-progress(1.78,2.16,a))
  grip(fingers[0],padTarget.copy(contact).addScaledVector(normal,-.0146-.011*lower),false,pinch,0)
 }
 for(const finger of fingers)finishDigit(finger,s,false)
 finishDigit(thumb,s,true)
 mitt()
}
