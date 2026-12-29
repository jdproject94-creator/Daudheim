import {creatureSteps} from './creature-steps.js'
import {inkUV,bindSkin} from './bestiary-ink.js'
import * as T from './lib/three.module.min.js'

// The hollow. Joint-space surfaces share a single skin and material draw.
// The bind pose is identity on every bone. Model distances are centimetres.
const {sin,cos,PI,abs,max,min,sqrt}=Math
const tau=2*PI, V=(...a)=>new T.Vector3(...a)
const mix=(a,b,v)=>a+(b-a)*v
const sat=v=>max(0,min(v,1))
const smooth=(v,a,b)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)}
const peak=(v,a,b,c,d)=>smooth(v,a,b)*(1-smooth(v,c,d))
const down=V(0,-1,0)
let shell
function figure(){
 const p=[],uv=[],rgb=[],ids=[],weights=[],ix=[],colors=new Map()
 const flesh=0x908a81,bone=0xcebf9d,hide=0x5c5955,bruise=0x43363f,sinew=0x84534a
 const wound=0x5c292d,black=0x160f12,marrow=0x29191c,ivory=0xe7d5ae,horn=0x413532
 let seed=887
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function vertex(j,v,c,shade=1,art,u,t){
  if(!colors.has(c))colors.set(c,c===-1?new T.Color(3,.56,.043):new T.Color(c))
  const ink=colors.get(c),{x,y,z}=v
  const mottling=.83+.119*sin(x*.92+cos(y*3.48))*cos(z*.91+y*.23)+.24*(random()-.5)
  const s=c===-1?1:mottling*shade
  uv.push(...inkUV(art||"wash",u??(.5+.015*x+.011*z),t??(.5-.006*y)))
  p.push(x,y,z);rgb.push(ink.r*s,ink.g*s,ink.b*s)
  ids.push(j,0,0,0);weights.push(1,0,0,0)
 }
 function ring(n){
  const base=p.length/3-n*2
  for(let k=0;k<n;k++){
   const a=base+k,b=base+(k+1)%n
   ix.push(a,b,b+n,a,b+n,a+n)
  }
 }
 // Rings follow the spine and taper into the adjoining muscles.
 function profile(j,rows,c,n=12,detail=0){
  const art=j===1?'rift':j===2?'boneface':j===0?'leather':j%6===5?'hide':'haunch'
  n=j===2?8:j===1?8:6
  if(rows.length>7)rows=rows.filter((_,i)=>!(i%2)||i===rows.length-1)
  for(let i=0;i<rows.length;i++){
   const [y,rx,rz,z=0,x=0,shade=1]=rows[i]
   for(let k=0;k<n;k++){
    const a=tau*k/n,f=1+(random()-.5)*detail
    vertex(j,V(x+f*rx*sin(a),y,z+f*rz*cos(a)),0xffffff,shade*(.82+.19*cos(a)),art,.5+sin(a)*.5,(y-rows.at(-1)[0])/(rows[0][0]-rows.at(-1)[0]))
   }
   if(i)ring(n)
  }
 }
 function mass(j,c,x,y,z,w,h,l,rz=0,rx=0,ry=0,n=8){
  const r=new T.Euler(rx,ry,rz),o=V(x,y,z),k=p.length/3
  for(const [a,b,d] of [[0,h,0],[w,0,0],[0,0,l],[-w,0,0],[0,0,-l],[0,-h,0]])vertex(j,V(a,b,d).applyEuler(r).add(o),c,1+.14*b/h)
  for(let i=1;i<=4;i++)ix.push(k,k+1+i%4,k+i,k+5,k+i,k+1+i%4)
 }
 function cord(j,c,points,widths,n=5){
  n=3
  const v=points.map(q=>V(...q))
  if(max(...widths)<=2.08&&c!==-1){
   // Small ribs and tendons read as painted slashes. Use a folded strip
   // with a shaded back instead of a complete tube.
   for(let i=0;i<v.length;i++){
    const t=v[min(i+1,v.length-1)].clone().sub(v[max(i-1,0)]).normalize()
    const span=t.cross(abs(t.z)>.92?V(0,1,0):V(0,0,1)).normalize()
    const b=p.length/3
    vertex(j,v[i].clone().addScaledVector(span,widths[i]),c,.68)
    vertex(j,v[i].clone().addScaledVector(span,-widths[i]),c,1.12)
    if(i)ix.push(b-2,b-1,b,b,b-1,b+1)
   }
   return
  }
  let b=V(0,0,1)
  for(let i=0;i<v.length;i++){
   const t=v[min(i+1,v.length-1)].clone().sub(v[max(i-1,0)]).normalize()
   if(abs(t.dot(b))>.978)b=abs(t.x)<.7?V(1,0,0):V(0,1,0)
   const a=t.clone().cross(b).normalize()
   b=a.clone().cross(t)
   for(let k=0;k<n;k++){
    const theta=tau*k/n
    vertex(j,v[i].clone().addScaledVector(a,widths[i]*sin(theta)).addScaledVector(b,widths[i]*cos(theta)),c)
   }
   if(i)ring(n)
  }
 }
 // Pelvis, hollow flanks, broken breastbone and exposed cervical column.
 profile(0,[[-13,1,2],[-10,11,7],[-5,15,10],[3,16,10],[10,13,8],[15,10,7],[19,2,1]],hide,13,.08)
 profile(1,[[-7,7,6],[-2,12,8],[6,11,8],[14,10,7,-1],[21,12.5,8,-1],[29,16,10,-.4],[36,19.5,11],[42,21.8,12],[49,22.4,11],[54,21,10,-.8],[59,13,8,-1],[62,8.5,7,1],[71,7.5,7,8],[75,4,4,10]],flesh,16,.065)
 cord(1,bruise,[[0,13,6.6],[0,24,8],[0,32,9.9],[0,44,12.4],[0,52,10.7]],[.3,2.6,1.6,1.2,.3])
 for(let i=0;i<4;i++){
  const y=21+i*10,d=y<29?9.6:y<53?11.1:9
  mass(1,bone,0,y,-d,2.15,1.78,2.35)
 }
 for(const s of [-1,1]){
  mass(0,flesh,s*11,1,1,5.8,10.8,8.1,-s*.34)
  cord(1,bone,[[s,51,10.1],[s*10,54,9.3],[s*20,54,5.8],[s*25,50,3]],[1.4,2,2.3,1.2])
  cord(1,hide,[[s*8,42,-10],[s*14,54,-9],[s*24,58,-4],[s*25,49,0]],[3,6,3.6,3])
  cord(1,sinew,[[s*2,52,10],[s*4,61,6.3],[s*6,70,12],[s*7,74,13.8]],[1.6,1.32,1.9,.45])
  cord(1,hide,[[s*10,-1,4],[s*7,13,6],[s*10,27,7],[s*14,35,5]],[2.2,1.6,1.4,1.2])
 }
 // A mask of bone has grown shut over the sockets. The opening down
 // the centre is the only place its light escapes.
 profile(2,[[-6.8,6.1,8,5.4],[-2.9,9.1,10.7,3.3],[3.1,11.3,12.5,2.1],[8.45,11.7,12,.86],[13.6,9.6,10.3,-1.4],[17,5.7,5.3,-1.8],[17.7,.12,.12,-2.1]],ivory,8,.055)
 mass(2,black,0,-8.1,7,7.7,7.4,6.6)
 for(const s of [-1,1]){
  cord(2,black,[[s*.2,13.7,9.32],[s*.58,9.4,13.11],[s*1.23,4,14.82],[s*.51,-1,14.44],[s*1.77,-5.1,13.62]],[.54,1.23,1.53,1.15,.36])
  cord(2,-1,[[.47*s,7.7,14.52],[.25*s,4.61,16.25],[.73*s,3,16.19],[.17*s,-.5,14.97]],[.01,.65,.41,.03],4)
  // Broken folds wrap around a single facial island, clear of the jaw.
  cord(2,bone,[[s*8,7.8,9.7],[s*10.76,6.4,8.81],[s*9.71,2.78,9.85],[s*10.5,-3,9.6]],[1.2,1.48,1.1,.03])
  for(let k=0;k<2;k++)cord(2,k?wound:horn,[[s*(8+k),2,8],[s*(10+k),-7,7],[s*9,-14,6],[s*11,-24+5*sin(k*5+s),3]],[1.11,.93,.61,.02])
  // Ragged fans around the neck cast the head in negative space.
  for(let k=0;k<(s>0?4:3);k++){
   const x=12+4*k,y=55-1.42*k,h=34-k*5.2+sin(k*3.6+s)*7
   cord(1,k%3?horn:hide,[[s*x,y-8,-6],[s*(x+6),y+6,-8],[s*(x+8+k*2),y+h*.68,-12],[s*(x+3+2*k),y+h,-16]],[5.4,4.32,1.72,.027])
  }
  cord(2,sinew,[[s*9,-.6,7.9],[s*9,-3,10],[s*7.35,-7,10.2],[s*5.8,-11.2,7.9]],[1.32,2.07,1.4,.6])
  cord(2,ivory,[[s*10.2,1,5.45],[s*10,-2.43,7.7],[s*7.8,-4.37,10.6],[s*6.63,-6.4,11.7]],[1.8,1.68,1.65,.06])
  cord(3,hide,[[s*7.5,.6,-4],[s*7.12,-6,1.4],[s*5.77,-10.4,6.3],[s*3.62,-11.82,10.55],[0,-12.45,11]],[1,1.73,1.92,1.87,1.3])
  for(let i=0;i<4;i++){
   const x=s*(i*1.5+.7),z=13.63-.089*x*x
   cord(2,ivory,[[x,-3.7,z-.6],[x*.97,-5.44,z],[x*.9,-7.5-(i===3?2.7:random()*1.7),z+.56]],[.93,.69,.012],4)
   cord(3,bone,[[x,-11.46,z-1.36],[x,-10.4,z-.24],[x*.89,-7.73+random()*2.6,z+.42]],[.68,.57,.013],4)
  }
 }
 // Ragged flesh stretches under the roots of the jaw.
 mass(3,marrow,0,-9.6,6.7,5.96,2.9,5.6,.02,.18)
 mass(3,sinew,0,-11.7,9.5,5.25,1.9,2.32)
 for(let i=0;i<2;i++){
  const j=4+i*6,s=i?1:-1
  profile(j,[[-54,1,1],[-48,4.8,5],[-44,4,4.4],[-34,4.1,4.82],[-22,6,6.6,1.64],[-10,6.43,6.7],[0,8.22,8.5],[5,6.13,5.4],[8,1,1]],hide,9,.068)
  cord(j,flesh,[[1.4*s,6,1],[4*s,1,4],[3.3*s,-14,4],[3*s,-35,3.25],[-1*s,-48,2]],[3.3,4.48,2.78,1.2,.44])
  profile(j+1,[[-50,2,1],[-47,3.6,3.8],[-32,3.53,4],[-21,5,6.3],[-11,5.95,6.1],[-3,5.48,5.2],[1,4.25,4.52],[5,1,1]],flesh,9,.12)
  cord(j+1,bruise,[[s*2,2,-3],[s*3.43,-9,-4.11],[s*3.74,-20,-4.91],[s*2.55,-30,-2.4],[s*2.6,-47,-1]],[.38,1.68,.8,.49,1])
  cord(j+1,bone,[[s*2,-4,-3],[s*5,3.8,-6.32],[s*6,11.8,-12.42]],[3.58,2.62,.04])
  mass(j+2,horn,0,-4,0,5.84,8.5,3.2,-s*.13)
  for(let k=0;k<4;k++){
   const x=(k-1.5)*2.42,f=1.3-abs(k-1.38)*.136
   cord(j+2,horn,[[x*.48,-1,0],[x*1.28,-10,-1],[x*1.78,-15*f,1],[x*2,-20*f,2.41]],[1.34,1.45,1.08,.82],5)
   cord(j+2,bone,[[x*1.98,-19.5*f,2],[x*2,-23*f,4],[x*1.53,-25.24*f,9]],[1.04,.69,.011],5)
  }
  cord(j+2,bruise,[[-s*3,-3,1],[-s*7,-8,3],[-s*9.3,-12,8],[-s*6,-18,13]],[2.1,1.9,1.43,.04],6)
  profile(j+3,[[-54,3,3],[-48,6.1,6.46,1],[-39,6.07,7.81],[-19,8.2,9.3],[-8,9.7,10.23],[3,7.41,7.83],[7,2,2]],hide,10,.08)
  cord(j+3,flesh,[[s*1,-4,7],[s*3,-14,7],[s*4,-26,6],[s*2,-39,6],[0,-48,5]],[2.89,3.77,3.14,2.61,.67])
  mass(j+4,hide,0,.2,3.35,5.47,6.26,3.28)
  profile(j+4,[[-51,1,1],[-47,3.75,3.5],[-37,3.75,3.6],[-24,5.14,6.17,-2],[-16,6.72,7.6,-2.7],[-6,5.55,6.9],[-1,6.18,6.54],[6,3,2]],hide,9,.08)
  cord(j+4,flesh,[[0,-4,4],[s,-13,5.44],[s*1.6,-36,3.38],[0,-47,3.3]],[2.65,1.94,.97,.75])
  mass(j+5,horn,0,-2.42,5,5.13,5.42,11.46,0,.24)
  for(let k=0;k<3;k++){
   const x=(k-1)*3
   cord(j+5,bruise,[[x*.51,-1,5],[x*1.35,-4,12],[x*1.62,-5,18],[x*1.72,-8,22]],[2.77,2.08,1.47,.03],5)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 g.setIndex(ix);g.computeVertexNormals()
 return g
}

export function makeHollow(seed=0){
 shell??=figure()
 const root=new T.Group(),bones=[]
 root.name='Hollow'
 const drift={value:0},fade={value:0},mat=new T.MeshPhongMaterial({vertexColors:true,shininess:5,specular:0x0a0808,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.hollowFade=fade;shader.uniforms.hollowTime=drift
  shader.fragmentShader='uniform float hollowFade, hollowTime;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float rimlight=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   outgoingLight+=vec3(.075,.12,.17)*rimlight*rimlight+diffuseColor.rgb*vec3(.127,.152,.19);
   if(vColor.r > 1.5) outgoingLight=vec3(3.5,.38,.02)*(.82+.18*sin(hollowTime*3.2))*(1.-.87*hollowFade);
   else if(hollowFade>.001){
    float ripple=sin(gl_FragCoord.y*.093+hollowTime*5.+sin(gl_FragCoord.x*.14-hollowTime*2.7));
    float holes=fract(52.982*fract(dot(gl_FragCoord.xy+vec2(1.6*ripple,0.),vec2(.06711056,.00583715))));
    float rim=pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    if(holes<hollowFade*(1.-.33*rim-.025*ripple))discard;
    outgoingLight=mix(outgoingLight,vec3(.34,.55,.56)*(.086+rim*(.79+.37*ripple)),hollowFade);
   }
   #include <opaque_fragment>`)
 }
 bindSkin(mat)
 const skin=new T.SkinnedMesh(shell,mat)
 root.add(skin)
 function joint(parent=skin){
  const b=new T.Bone()
  parent.add(b);bones.push(b)
  return b
 }
 const hips=joint(),chest=joint(hips),head=joint(chest),jaw=joint(head)
 const limbs=[-1,1].map(s=>{
  const upper=joint(chest),lower=joint(upper)
  return {s,upper,lower,hand:joint(lower),thigh:joint(),shin:joint(),foot:joint()}
 })
 hips.name='hips';chest.name='torso';head.name='head';jaw.name='jaw'
 for(const {s,upper,lower,hand,thigh,shin,foot} of limbs){
  upper.name='arm'+s;lower.name='fore'+s;hand.name='hand'+s
  thigh.name='thigh'+s;shin.name='knee'+s;foot.name='foot'+s
 }
 skin.bind(new T.Skeleton(bones));skin.scale.setScalar(.01)
 skin.boundingSphere=new T.Sphere(V(0,86,0),222)
 skin.castShadow=skin.receiveShadow=true
 const start=V(),delta=V(),knee=V(),bend=V(),dir=V(),sign=seed%2?1:-1
 function align(b,a,z){
  b.position.copy(a)
  b.quaternion.setFromUnitVectors(down,dir.subVectors(z,a).normalize())
 }
 function leg(l){
  start.set(l.s*9.14,-2.4,0).applyQuaternion(hips.quaternion).add(hips.position)
  delta.subVectors(l.foot.position,start)
  const d=max(1,delta.length()),along=.5*d+96/d
  delta.multiplyScalar(1/d)
  bend.set(l.s*.22,0,1)
  bend.addScaledVector(delta,-bend.dot(delta)).normalize()
  knee.copy(start).addScaledVector(delta,along).addScaledVector(bend,sqrt(max(0,49**2-along**2)))
  align(l.thigh,start,knee);align(l.shin,knee,l.foot.position)
 }
 const steps=creatureSteps(limbs,skin)
 function pose(m={}){
  const {time=0,walk=0,stride=0,attack=0,hit=0,shimmer=0}=m
  const t=time+seed*2.43
  const w=sat(walk),roll=sin(stride)*w,bob=abs(cos(stride))*w
  const flinch=hit,breath=sin(t*3.53),flick=max(0,cos(t*2.48))**22*sin(t*38)
  const coil=peak(attack,0,.29,.32,.535),slash=peak(attack,.3,.535,.61,.87)
  const across=peak(attack,.49,.725,.735,.96)
  drift.value=time;fade.value=sat(shimmer)
  hips.position.set(3*roll+1.4*sin(t*2.4),
   102-7*w-4*bob+.7*breath-6*coil-8*slash,
   8*slash-6*w)
  hips.rotation.set(0,.123*roll,.06*roll,'YXZ')
  chest.position.set(0,6,0)
  const hunch=.355+.043*breath+.185*w+.39*slash-.14*coil-.42*flinch
  chest.rotation.set(hunch,
   -.196*roll+.66*sign*(coil-across)+.135*sign*flinch,.081*roll+.069*flick,'YXZ')
  head.position.set(.62*breath,71+1.3*breath,11+3.4*w)
  head.rotation.set((-hunch+.036*breath+.133*flick-.14*flinch),
   .13*sin(t*2.2)-.21*sign*(coil-across),
   .089*sign+.253*Math.tanh(7*sin(t*1.08))*(1-w)+.039*breath+.154*flick+.26*flinch,'YXZ')
  jaw.position.set(0,-4.1-1.72*coil,1.2)
  jaw.rotation.x=.151+.063*breath+.43*coil+.41*slash+.211*max(0,cos(t*1.58))**7
  for(const l of limbs){
   const {s,upper,lower,hand,foot}=l,k=stride+(s<0?PI:0),step=sin(k)*w
   const lift=max(0,cos(k))*w
   const lead=s===sign,u=lead?coil:0,a=lead?slash:0,swing=lead?across:0
   upper.position.set(s*22.7,50.4+step*2+4*u,2+4*a)
   const carry=-.54-.16*w+.54*step+.08*breath
   upper.rotation.set(carry-1.66*a-1.61*u-.16*swing+.49*flinch,
    (.1+1.33*u-.79*swing)*s,(.27+.21*w+.2*u+.151*flinch)*s*(1-a),'YZX')
   lower.position.set(0,-47,0)
   lower.rotation.set(-.52+.25*a+.13*step-.34*u,-.04*s,-.22*s)
   hand.position.set(0,-46.5,0)
   hand.rotation.set(.19+.11*step+.26*flinch-.28*a,-.78*s+.112*breath,.18*s)
   foot.position.set(s*(15.2+2.62*w),
    8.35+20*lift,7*s*sign+36*step+12*s*sign*slash)
   foot.rotation.set(.21*lift,.19*s,.11*step)
   leg(l)
  }
  const climb=steps(m,hips)*(1-coil)*(1-slash)
  if(climb)for(const limb of limbs){
   limb.upper.rotation.x+=.36*climb
   limb.lower.rotation.x-=.85*climb
   limb.hand.rotation.x-=.46*climb
  }
 }
 pose()
 return {root,pose,head,dispose(){skin.skeleton.dispose();mat.dispose();root.removeFromParent()}}
}
