import * as T from './lib/three.module.min.js'
import {across,depth} from './glove-profile.js'
import {FingerPoseSanitizer,RIFLE_GRIP,RELAXED,PISTOL_GRIP,digits} from './finger-pose.js'
import {section,panelUV} from './mitt-leather.js'
const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion(),M=()=>new T.Matrix4()
const unit=V(1,1,1),hands=new Map()
// Keep the gameplay sockets and the fifteen joint frames used by the
// exporter. Only the thumb and index have individual sleeves. The three
// remaining chains drive the edges and centre of a single leather panel.
function cut(palm,paths,s){
 const pos=[],uv=[],shade=[],index=[],spans=[]
 function vertex(p,tex,tone){
  pos.push(p.x,p.y,p.z);uv.push(...tex);shade.push(tone)
 }
 function stitch(rows,n,at){
  for(let i=0;i<rows;i++)for(let j=0;j<n;j++){
   const a=at(i,j),b=at(i,(j+1)%n)
   if(i)index.push(at(i-1,j),at(i-1,(j+1)%n),a,a,at(i-1,(j+1)%n),b)
   if(i===rows-1&&j>0&&j<n-1)index.push(at(i,0),a,b)
  }
 }
 function sleeve(rows,n,isPalm=false){
  const start=pos.length/3
  rows.forEach(({p,q,w,h,tone,link},i)=>{
   if(!isPalm&&link!==rows[i-1]?.link)spans.push(pos.length/3)
   for(let j=0;j<n;j++){
    const t=(j+.5)*Math.PI*2/n,c=Math.cos(t),d=Math.sin(t)
    const f=i/(rows.length-1),v=V(w*across(c),h*depth(d),0).applyQuaternion(q).add(p)
    const acrossPanel=isPalm?(s<0?d:.86*c+.5*d):c
    vertex(v,[15.5+14.75*acrossPanel,isPalm?.5+13.5*f:15+15*f],tone*(.95-.12*d))
   }
  })
  stitch(rows.length,n,(i,j)=>start+n*i+j)
 }
 sleeve(palm,6,true)
 sleeve(paths[0],6)
 sleeve(paths[1],5)
 const [high,middle,low]=paths.slice(2),axis=s<0?V(0,1,0):V(0,0,1)
 const last=middle.length-1,n=section.length,ids=[]
 // Store by joint for the live stream and glTF, then index by row. No
 // duplicate edges or open seams, including at full release.
 for(const side of [1,0,-1])for(let i=0;i<=last;i++){
  const {w,link}=middle[i]
  if(link!==middle[i-1]?.link)spans.push(pos.length/3)
  const normal=V().subVectors(middle[Math.min(i+1,last)].p,middle[Math.max(i-1,0)].p).cross(axis).normalize()
  section.forEach(([u,v],j)=>{
   if(Math.sign(u)!==side)return
   const r=w*(.91+.065*u)
   const p=low[i].p.clone().lerp(high[i].p,.5+.5*u).addScaledVector(axis,u*r).addScaledVector(normal,v*r)
   ids[n*i+j]=pos.length/3
   vertex(p,panelUV(u,i/last),(.89+.16*v+.055*u)*(!i||i===last?.72:1))
  })
 }
 spans.push(pos.length/3)
 stitch(last+1,n,(i,j)=>ids[n*i+j])
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('shade',new T.Float32BufferAttribute(shade,1))
 g.userData.panelUV=uv
 g.setIndex(index);g.computeVertexNormals()
 g.userData.fingerSpans=spans
 return g
}
// Receiver-local profiles from the faction fitting. The straight index
// lies alongside the guard. The three wrapped knuckles sit lower on
// the StK grip than on the compact sidearm or the Talon.
// Angles in radians, fitted to the three different guard openings.
// The last two sections make the curl. The base stays sewn to the mitt.
const triggerFits={
 stk47:{bend:[.25,.26,.65,.82],drop:.417,tipDrop:.185,press:.094},
 val:{bend:[.247,.203,.54,.73],drop:.052,tipDrop:.052,press:.109},
 pm:{bend:[.247,.287,.64,.8],drop:.09,tipDrop:.09,press:.13}
}
const indexedBend=[.24,.16,.065,.17]
function closeTrigger(id,contact){
 const pm=id==='pm',val=id==='val'
 const rows=[
  [[-36,-85,208,14],[-15,-70,217,14],[11,-65,214,12],[30,-56,235,11],[29,-49,260,10],[27,-47,276,7]],
  [[-40,-60,267,12],[-33,-58,292,11],[-29,-53,317,10],[-28,-50,343,9],[-25,-47,355,6]]
 ]
 if(contact){
  const finger=rows[1],rest=finger.slice(),fit=triggerFits[id]
  const angles=contact==='lowered'?indexedBend:fit.bend
  const dir=V(),base=V().fromArray(finger[0])
  for(let i=1;i<finger.length;i++){
   const length=dir.fromArray(rest[i]).distanceTo(V().fromArray(rest[i-1]))
   const swing=angles[i-1],fall=i<3?fit.drop:fit.tipDrop
   dir.set(Math.sin(swing)*Math.cos(fall),-Math.sin(fall),Math.cos(swing)*Math.cos(fall))
   base.addScaledVector(dir,length)
   finger[i]=[base.x,base.y,base.z,finger[i][3]]
  }
 }
 for(let j=0;j<3;j++){
  const y=(pm?-91:val?-92:-123)-18*j,z=(pm?308:val?325:304)-j*(pm?4:val?6:9)
  rows.push([[-38,y+(pm||val?0:13),pm||val?273-4*j:263-5*j,11],[-32,y,z-10,10.6],
    [-14,y,z+1,10],[9,y,z+2,9.7],[26,y,z-6,9.2],[26,y,z-22+3*j,7.1]])
 }
 return rows
}
// A two-handed sidearm brace has to cup the other glove. Fold the
// thumb along its outside and keep the tips clear of the trigger guard.
function pistolBrace(){
 const rows=[[[52,-39,10,15],[46,-39,18,14],[40,-39,24,14],[29,-34,38,13],[16,-26,49,11],[3,-21,55,8]]]
 for(let i=0;i<4;i++){
  const z=27-i*18.8,x=-32+2*i,r=10.8-.29*i
  const line=[[x+10,-41,z,r],[x-7,-36,z,r],[x-12,-20,z,r*.95],[x-12,-3,z,r*.92],
    [x-11,15,z+1,r*.85],[x-9,28-i*2,z+2,r*.63]]
  if(i===0)line.splice(3,1)
  rows.push(line)
 }
 return rows
}
function fitPaths(paths,rows,offset){
 rows.forEach((line,d)=>{
  let up=V(0,1,0)
  line.forEach(([x,y,z,r],i)=>{
   const row=paths[d][i]
   row.p.set(x-83,y,z+offset).multiplyScalar(.001)
   row.w=row.h=r*.001
   if(d>1)return
   const dir=V().fromArray(line[Math.min(line.length-1,i+1)]).sub(V().fromArray(line[Math.max(0,i-1)])).normalize()
   const across=V().crossVectors(up,dir).normalize()
   up=V().crossVectors(dir,across)
   row.q.setFromRotationMatrix(M().makeBasis(across,up,dir))
  })
 })
}
function palm(s,field,rifle){
 const q=Q()
 if(s>0)q.setFromAxisAngle(V(0,1,0),-Math.PI/2)
 const sections=rifle&&s>0?[
  [73,-46,492,33,30,.56],[50,-42,529,43,28,.62],[30,-43,544,47,23,.96],
  [2,-39,548,48,16,1.16],[-32,-38,550,43,14,.67]
 ]:rifle?[
  [-49,-103,204,31,32,.58],[-49,-96,225,27,42,.72],[-43,-90,257,24,47,1.08],
  [-38,-89,281,20,43,.98],[-34,-92,294,14,36,.68]
 ]:s<0?[
 // centre in receiver frame, half-widths, value
  [-32,-102,197,26,32,.57],
  [-39,-97,233,30,44,.67],
  [-44,-94,267,24,49,1.16],
  [-43,-93,278,20,45,.95],[-42,-93,286,12,38,.61]
 ]:[
  [73,-46,field?492:459,33,30,.56],
  [50,-51,field?522:508,43,28,.62],
  [30,-57,field?551:536,47,23,.96],
  [-11,-61,551,51,21,1.16],
  [-29,-59,552,44,13,.67]
 ]

 return sections.map(([x,y,z,w,h,tone])=>({p:V(x-83,y,z).multiplyScalar(.001),q,w:w*.001,h:h*.001,tone}))
}
function poseKey(contact){return contact==='lowered'?'_lowered':contact?'_contact':''}
function gloveData(s,field,rifle,contact=false){
 const key=rifle?rifle+s+poseKey(contact):s+(field?4:0)
 if(hands.has(key))return hands.get(key)
 const clean=new FingerPoseSanitizer(),joints=[],paths=[]
 const digit=(start,dir,axis,links,radius)=>{
  const rows=[],i=paths.length
  const base=V(...start).multiplyScalar(.001);base.x-=.083
  const z=V(...dir).normalize(),y=V().crossVectors(z,V(...axis)).normalize(),x=V().crossVectors(y,z)
  const basis=Q().setFromRotationMatrix(M().makeBasis(x,y,z))
  const q=Q(),v=base.clone(),rel=Q(),p=V()
  basis.multiply(clean.sample(rel,RIFLE_GRIP,i,0,s).invert())
  q.copy(basis)
  for(let j=0;j<3;j++){
   clean.sample(rel,RIFLE_GRIP,i,j,s)
   q.multiply(rel)
   const len=links[j]*.001,bind=M().compose(v,q,unit)
   joints.push({digit:digits[i],i,j,basis,base,len,bind,inverse:bind.clone().invert()})
   const r=radius*.001*(1-j*.088)
   const loop=(u,size,tone)=>{
    p.set(0,0,len*u).applyQuaternion(q).add(v)
    rows.push({p:p.clone(),q:q.clone(),w:r*size,h:r*size*.95,tone,link:j})
   }
   if(j===0){loop(-.23,1.12,.68);loop(.77,1.06,1.12)}
   else if(j===1&&i===1)loop(.52,1.13,.82)
   else if(j===1){loop(.23,1.12,.86);loop(.88,1.07,1)}
   else {loop(.36,1.04,1.03);loop(1,.65,.67)}
   v.add(p.set(0,0,len).applyQuaternion(q))
  }
  paths.push(rows)
 }
 if(s<0){
  digit([-36,-85,226],[.95,.26,-.13],[0,-1,0],[36,29,24],14.4)
  digit([-48,-59,276],[-.018,.14,1],[0,1,0],[38,26,18],11.8)
  for(let i=0;i<3;i++){
   digit([-45,-81-i*22,278-i*5],[.24,.02,1],[0,1,0],[35-i*1.5,27-i*1.3,22-i],11.9-.55*i)
  }
 }else{
  digit([61,-50,field?555:499],[.07,.93,.34],[1,0,0],[39,29,23],14.1)
  for(let i=0;i<4;i++){
   digit([[-22,-24,-23,-19][i],-59-i,586-23.7*i],[-1,.29-.018*i,0],[0,0,-1],[35-i*.7,25-i,20-i],12.1-.44*i)
  }
 }
 if(rifle)fitPaths(paths,s<0?closeTrigger(rifle,contact):pistolBrace(),s<0?0:550)
 else if(s>0&&field){
  // Lay the thumb along the guard instead of pointing above the barrel.
  fitPaths(paths,[[[52,-42,10,15],[46,-33,20,14],[42,-21,22,13],[39,-5,20,13],
   [38,12,18,11],[36,25,16,8]]],550)
 }
 const result={joints,geometry:cut(palm(s,field,rifle),paths,s)}
 if(contact)result.geometry.userData.pressPivot=paths[1][2].p
 hands.set(key,result)
 return result
}
export function glove(kit,parent,s,anchor){
 const hand=kit.part(parent,'hand'+s)
 const {geometry}=gloveData(s,!!parent.userData.fieldIssue)
 hand.userData.wrist=anchor.toArray()
 hand.userData.digitSide=s
 kit.shape(hand,0xffffff,0,0,0,1,1,1,0,0,0,geometry)
}

// On the live rig only a releasing hand needs a private vertex stream.
// Exporters read the same rigid phalanx frames for standard glTF skinning.
const liveHands=new WeakMap(),sharedPoses=new WeakMap()
const sanitizer=new FingerPoseSanitizer(),q=Q(),rot=Q(),p=V(),v=V(),xf=M()
function bind(hand){
 const s=hand.userData.digitSide,{joints}=gloveData(s,!!hand.parent.userData.fieldIssue)
 const object=hand.children.find(o=>o.isMesh)
 const geometry=object.geometry,spans=geometry.userData.fingerSpans
 const frames=joints.map(j=>j.bind.clone())
 const rig={s,joints,spans,frames,object,geometry,preset:RIFLE_GRIP,release:0,brace:0}
 liveHands.set(hand,rig)
 return rig
}
export function gloveRig(hand){return liveHands.get(hand)||bind(hand)}
// Change only the fitted positions on a weapon swap. The laminate, UVs,
// connectivity and animations remain shared with the base garment.
const fitted=new Map()
function fittedShape(rig,rifle,contact=false){
 const id=rifle+rig.s+poseKey(contact)
 let g=fitted.get(id)
 if(!g){
  const profile=gloveData(rig.s,true,rifle,contact).geometry
  g=new T.BufferGeometry()
  g.setIndex(rig.geometry.index)
  for(const [key,attr] of Object.entries(rig.geometry.attributes))g.setAttribute(key,profile.attributes[key]??attr)
  if(contact){
   g.userData.pressPivot=profile.userData.pressPivot
   // The first ring is sewn to the palm, also in the shared held pose.
   const pos=g.attributes.position.array
   pos.set(rig.geometry.attributes.position.array.subarray(3*rig.spans[3],3*(rig.spans[3]+5)),3*rig.spans[3])
  }
  g.userData.fingerSpans=rig.spans
  fitted.set(id,g)
 }
 return g
}
export function fitTrigger(hand,rifle){
 const rig=gloveRig(hand)
 rig.geometry=rig.object.geometry=fittedShape(rig,rifle)
 rig.rifle=rifle
 rig.contact=rig.lowered=null
 if(rig.stream){
  rig.refresh=true
  rig.stream.bindShape=rig.geometry
  rig.stream.attributes.position.copyArray(rig.geometry.attributes.position.array)
 }
}
function makeStream(rig){
 const g=rig.geometry,stream=new T.BufferGeometry()
 stream.bindShape=g
 stream.userData.fingerSpans=g.userData.fingerSpans
 stream.setIndex(g.index)
 for(const name in g.attributes)stream.setAttribute(name,g.attributes[name])
 stream.setAttribute('position',g.attributes.position.clone().setUsage(T.DynamicDrawUsage))
 if(!g.boundingSphere)g.computeBoundingSphere()
 stream.boundingSphere=g.boundingSphere.clone()
 stream.boundingSphere.radius+=.13
 return stream
}
// Only the free index moves. Held poses share immutable surfaces, and
// only entry, squeeze and release need the actor's private position stream.
export function poseTrigger(hand,contact,pull){
 const rig=liveHands.get(hand)
 if(!rig?.rifle)return
 if(!contact){rig.object.geometry=rig.geometry;return}
 const held=rig.contact??=fittedShape(rig,rig.rifle,true)
 if(contact===1&&!pull){rig.object.geometry=held;return}
 const stream=rig.stream??=makeStream(rig),dst=stream.attributes.position
 // Lower alongside the receiver before curling in. Reverse this path
 // on release so the pad clears the bottom edge of the receiver.
 const lowered=rig.lowered??=fittedShape(rig,rig.rifle,'lowered')
 const down=contact<.5
 const a=(down?rig.geometry:lowered).attributes.position
 const b=(down?lowered:held).attributes.position
 const phase=down?2*contact:2*contact-1
 const blend=phase*phase*(3-2*phase)
 const first=rig.spans[3],end=rig.spans[6]
 // Flex about the middle joint. Rotate each ring as a unit so a press
 // cannot shear the tip or fold the leather back through the knuckle.
 const angle=pull*triggerFits[rig.rifle].press
 const c=Math.cos(angle),s=Math.sin(angle)
 const {x:px,z:pz}=held.userData.pressPivot
 for(let i=first;i<end;i++){
  let x=b.getX(i),z=b.getZ(i)
  if(!down&&pull&&i>=rig.spans[5]){
   const dx=x-px,dz=z-pz
   x=px+c*dx+s*dz
   z=pz+c*dz-s*dx
  }
  const u=i<first+5?0:blend
  dst.setXYZ(i,a.getX(i)+(x-a.getX(i))*u,
   a.getY(i)+(b.getY(i)-a.getY(i))*u,a.getZ(i)+(z-a.getZ(i))*u)
 }
 dst.clearUpdateRanges()
 if(!rig.refresh)dst.addUpdateRange(3*first,3*(end-first))
 rig.refresh=false
 dst.needsUpdate=true
 rig.object.geometry=stream
}
// No blending on a held pose. Instances of the same mesh reuse a single
// buffer and joint palette per preset, including after a near/far transition.
export function poseGlove(hand,release=0,preset=RIFLE_GRIP,brace=0){
 if(release>=1){preset=RELAXED;release=0}
 if(preset!==RIFLE_GRIP&&preset!==PISTOL_GRIP)preset=RELAXED
 // Untouched grips share the immutable, preposed meshes at every distance.
 let rig=liveHands.get(hand)
 if(!rig&&!brace&&release===0&&preset===RIFLE_GRIP)return
 rig??=bind(hand)
 if(rig.preset===preset&&rig.release===release&&rig.brace===brace)return
 rig.preset=preset;rig.release=release;rig.brace=brace
 if(!release&&preset===RIFLE_GRIP){
  if(!brace)rig.object.geometry=rig.geometry
  else{
   const held=fittedShape(rig,'pm')
   if(brace===1)rig.object.geometry=held
   else{
    const stream=rig.stream??=makeStream(rig),dst=stream.attributes.position
    const a=rig.geometry.attributes.position.array,b=held.attributes.position.array
    for(let i=0;i<a.length;i++)dst.array[i]=a[i]+(b[i]-a[i])*brace
    dst.needsUpdate=true
    rig.object.geometry=stream
   }
  }
  for(let k=0;k<15;k++)rig.frames[k].copy(rig.joints[k].bind)
  return
 }
 const {spans,frames,geometry}=rig
 let cache,stream
 if(!release){
  cache=sharedPoses.get(geometry)
  if(!cache){cache=new Map();sharedPoses.set(geometry,cache)}
  const held=cache.get(preset)
  if(held){
   rig.object.geometry=held.stream
   for(let k=0;k<15;k++)frames[k].copy(held.frames[k])
   return
  }
  stream=makeStream(rig)
 }else stream=rig.stream??=makeStream(rig)
 const src=geometry.attributes.position,dst=stream.attributes.position
 // The grip blend also moves the palm, outside the animated spans. Read
 // its bind positions on every sample, including interrupted slide pulls.
 if(release)for(let i=0;i<3*spans[0];i++)dst.array[i]=src.array[i]
 for(let k=0;k<15;k++){
  const j=rig.joints[k]
  if(!j.j){p.copy(j.base);rot.copy(j.basis)}
  sanitizer.sample(q,preset,j.i,j.j,rig.s,release)
  rot.multiply(q)
  frames[k].compose(p,rot,unit)
  xf.multiplyMatrices(frames[k],j.inverse)
  for(let i=spans[k];i<spans[k+1];i++){
   v.fromBufferAttribute(src,i).applyMatrix4(xf)
   dst.setXYZ(i,v.x,v.y,v.z)
  }
  p.add(v.set(0,0,j.len).applyQuaternion(rot))
 }
 // A slide pull unwinds the brace as the support thumb opens.
 if(brace&&release){
  const held=fittedShape(rig,'pm').attributes.position.array
  for(let i=0;i<held.length;i++)dst.array[i]+=(held[i]-dst.array[i])*brace
 }
 if(cache)cache.set(preset,{stream,frames:frames.map(m=>m.clone())})
 dst.needsUpdate=true
 rig.object.geometry=stream
}
export function releaseGlove(hand){
 const rig=liveHands.get(hand)
 if(rig)rig.object.geometry=rig.geometry
 if(rig?.stream){
  rig.stream.setIndex(null)
  for(const name in rig.stream.attributes)if(name!=='position')rig.stream.deleteAttribute(name)
  rig.stream.dispose()
 }
 liveHands.delete(hand)
}
