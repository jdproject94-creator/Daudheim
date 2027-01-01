// The Hart, the Heinzelmann and a herd that never landed.
// All coordinates in metres, +Z forward. Shared faceted profiles are batched
// per moving part. The stationary skeleton of each horse uses one draw call.
import {sighting} from './footage-sight.js'
import {idRange} from './ranging.js'
import {footing} from './footing.js'
import {stairClearance} from './stair-profile.js'
import * as T from './lib/three.module.min.js'
import {ground} from './terrain.js'
import {inTor,places,rng,ease,LIMIT} from './sector.js'
import {brush} from './pigment.js'
const {sin,cos,PI,abs,hypot,atan2,floor,min,max,sqrt}=Math
const tau=2*PI, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const orientX=V(1),orientZ=V(0,0,1),sides=[-1,1]
const group=(parent,x=0,y=0,z=0)=>{
 const node=new T.Group()
 node.position.set(x,y,z)
 parent?.add(node)
 return node
}

function carver(name,seed){
 const root=group(),parts=new Map(),rand=rng(seed),color=new T.Color()
 root.name=name
 const mat=brush(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),name==='White hart'?'fur':'prop')
 const fade={value:0},base={value:0}
 if(name==='White hart'){
  // The shell unravels from the feet to the tips of the antlers, following
  // the same height field used to release each speck of the ash cloud.
  const before=mat.onBeforeCompile,key=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>key+'/hart'
  mat.onBeforeCompile=(s,r)=>{
   before(s,r)
   Object.assign(s.uniforms,{ashRise:fade,hoofLevel:base})
   s.vertexShader='varying float wildHeight;\n'+s.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\n wildHeight=(modelMatrix*vec4(transformed,1.)).y;')
   s.fragmentShader='varying float wildHeight;uniform float hoofLevel, ashRise;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    if(ashRise<0. && stain.r < -ashRise)discard;
    if(ashRise>0.){
     float edge=wildHeight-hoofLevel-ashRise+(stain.r-.5)*.86;
     if(edge<0.)discard;
     outgoingLight+=vec3(.59,.76,.75)*max(0.,1.-edge*6.);
    }
    outgoingLight+=vColor.rgb*.16;
    #include <opaque_fragment>
   `)
  }
 }
 function face(node,tint,pts){
  let part=parts.get(node)
  if(!part)parts.set(node,part={p:[],c:[],ix:[]})
  const n=part.p.length/3
  color.set(tint).multiplyScalar(.86+rand()*.24)
  for(const v of pts){
   part.p.push(v.x,v.y,v.z)
   part.c.push(color.r,color.g,color.b)
  }
  for(let k=1;k+1<pts.length;k++)part.ix.push(n,n+k,n+k+1)
 }
 // Elliptical sections interpolate along a tangent, retaining the section
 // orientation as a branch bends away from the reference plane.
 function span(node,ink,path,n=6,ref=orientX){
  let prev,u
  const tint=k=>Array.isArray(ink)?ink[min(k,ink.length-1)]:ink
  for(const [j,a] of path.entries()){
   const center=V(...a),dir=V(...path[min(j+1,path.length-1)]).sub(V(...path[max(0,j-1)])).normalize()
   u=u||ref.clone()
   u.addScaledVector(dir,-dir.dot(u))
   if(u.lengthSq()<.001)u.crossVectors(dir,abs(dir.z)<.95?orientZ:orientX)
   u.normalize()
   const ring=[],v=V().crossVectors(dir,u)
   for(let k=0;k<n;k++){
    const angle=tau*k/n
    ring.push(center.clone().addScaledVector(u,a[3]*cos(angle)).addScaledVector(v,(a[4]??a[3])*sin(angle)))
   }
   if(!j)face(node,tint(0),ring.slice().reverse())
   else for(let k=0;k<n;k++){
    const h=(k+1)%n
    face(node,tint(j-1),[prev[k],prev[h],ring[h],ring[k]])
   }
   if(j===path.length-1)face(node,tint(j-1),ring)
   prev=ring
  }
 }
 function bead(node,ink,x,y,z,w,h=w,d=w,n=5){
  span(node,ink,[[x,y-h,z,w*.19,d*.17],[x,y-.22*h,z,w,d],[x,y+.51*h,z,.87*w,.86*d],[x,y+h,z,w*.27,d*.26]],n)
 }
 function finish(){
  for(const [node,{p,c,ix}] of parts){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setAttribute('color',new T.Float32BufferAttribute(c,3))
   g.setIndex(ix)
   g.computeVertexNormals()
   node.add(new T.Mesh(g,mat))
  }
  parts.clear()
 }
 return {root,mat,fade,base,face,span,bead,finish}
}

const chalk=0xf6f5e6,frost=0xdde3dc,dove=0xb0c3c9,coal=0x161d23,slate=0x43535c,flint=0x212931
import {pawFrame,pawTarget} from './paw-steps.js'
function hart(){
 const {root,mat,fade,base,span,bead,face,finish}=carver('White hart',9622)
 const spine=group(root),neck=group(spine,0,.06,.46),head=group(neck,0,.63,.35),tail=group(spine,0,.085,-.66)
 span(spine,[dove,frost,chalk,frost,chalk,frost],[
  [0,.03,-.72,.09,.13],[0,.01,-.58,.199,.265],[0,.008,-.39,.226,.27],
  [0,-.038,-.09,.185,.22],[0,-.034,.22,.235,.281],[0,.009,.46,.218,.303],[0,-.012,.61,.123,.19]
 ],8)
 span(tail,[dove,chalk],[[0,0,0,.047],[0,-.048,-.08,.079,.058],[0,-.195,-.119,.023]],5)
 span(neck,[dove,frost,chalk,frost],[[0,-.194,-.02,.171,.196],[0,.061,.024,.204,.206],[0,.267,.184,.175,.211],[0,.499,.282,.12,.156],[0,.639,.349,.093]],8)
 for(const s of sides){
  // Overlapping hackles on the throat catch the cool skylight.
  for(let i=0;i<6;i++){
   const h=.34-.085*i,z=.398-.026*i
   face(neck,[frost,chalk,dove][i%3],[V(0,h,z),V(s*.146,h+.054,z-.143),V(s*.038,h-.166,z+.006)])
  }
  for(let j=0;j<5;j++){
   const z=-.464+.18*j,x=.182+.026*cos(j*1.5)
   face(spine,chalk,[V(s*x,.096,z),V(s*(x+.043),.013,z+.056),V(s*(x+.012),.077,z+.031)])
  }
 }
 span(head,[frost,chalk,frost,dove,flint],[[0,.05,-.082,.076,.102],[0,.018,.01,.12,.151],[0,-.012,.111,.108,.125],[0,-.071,.209,.079,.073],[0,-.121,.305,.067,.059],[0,-.12,.348,.047,.033]],8)
 span(head,[dove,frost],[[0,-.084,.04,.079],[0,-.117,.203,.054,.04],[0,-.158,.302,.047,.027]],6)
 const ears=[]
 for(const s of sides){
  // Tear strip, wet nose and gold irises.
  face(head,slate,[V(s*.118,.034,.067),V(s*.127,.017,.117),V(s*.087,-.059,.199)])
  bead(head,coal,s*.108,.022,.108,.026,.027,.043)
  bead(head,0xffc271,s*.126,.021,.123,.012,.012,.018)
  bead(head,coal,s*.049,-.11,.319,.014,.012,.017)
  const ear=group(head,s*.075,.057,-.01);ears.push(ear)
  span(ear,[frost,dove],[[0,0,0,.021],[s*.117,.058,-.038,.046,.065],[s*.231,.13,-.061,.004]],5,orientZ)
  face(ear,0xab8980,[V(s*.034,.011,.018),V(s*.13,.096,.014),V(s*.216,.128,-.037),V(s*.115,.029,.016)])
  // Two forked basalt antlers. The brow tine projects in front of the eye.
  const rock=(path,tint=flint)=>span(head,tint,path.map(([x,y,z,r])=>[s*x,y,z,r]),5,orientZ)
  rock([[.061,.094,.029,.041],[.094,.176,-.034,.058],[.172,.249,-.117,.043],[.395,.364,-.226,.044],[.521,.554,-.228,.034],[.478,.749,-.117,.023],[.381,.929,-.06,.002]],[slate,coal,flint,coal,flint,coal])
  rock([[.104,.189,-.056,.035],[.126,.241,.148,.023],[.18,.314,.24,.012],[.183,.436,.291,.002]])
  rock([[.255,.289,-.155,.03],[.282,.467,-.046,.024],[.29,.579,.104,.016],[.269,.69,.147,.002]],coal)
  rock([[.368,.354,-.216,.034],[.395,.543,-.356,.023],[.351,.718,-.305,.003]])
  rock([[.491,.521,-.22,.033],[.66,.615,-.194,.021],[.735,.801,-.141,.003]],coal)
  rock([[.506,.624,-.184,.029],[.543,.807,-.272,.016],[.496,.915,-.284,.002]])
  rock([[.489,.69,-.156,.027],[.485,.762,.041,.017],[.458,.86,.094,.003]],coal)
 }
 // Four independently planted legs. Each pastern samples the terrain at
 // its footprint. The foreknee folds forward and the rear hock folds back.
 const legs=[]
 for(const f of sides)for(const s of sides){
  const front=f>0,x=s*.139,z=front?.417:-.478
  const upper=group(root,x,1,z),lower=group(root,x),foot=group(root,x)
  span(upper,[chalk,frost,dove],front?
   [[0,.071,0,.07,.099],[0,-.094,-.008,.104,.142],[0,-.345,-.036,.059,.078],[0,-.52,0,.043,.06]]:
   [[0,.078,.009,.094,.12],[0,-.12,.066,.114,.156],[0,-.271,.09,.077,.112],[0,-.52,0,.048,.061]],7)
  span(lower,[dove,frost,dove,slate],[[0,.046,0,.038],[0,-.018,0,.049],[0,-.16,.009,.037],[0,-.39,.002,.027],[0,-.478,0,.038]],6)
  span(foot,[slate,coal],[[0,.087,-.018,.036,.036],[0,.04,0,.047,.055],[0,.014,.025,.054,.071],[0,-.005,.025,.056,.072]],6)
  legs.push({x,z,upper,lower,foot,f,offset:(front?.25:0)+(s>0?.5:0)})
 }
 finish()
 // The hart has a separate hoof and a four-beat gait. Keep its own
 // leg solver, sharing only the flight and contact targets with the pack.
 const frame={}
 for(const leg of legs){
  const {x,z,offset,foot}=leg,p=foot.children[0].geometry.attributes.position
  leg.stance=V(x,0,z);leg.end=V();leg.pad=[];leg.sole=0
  leg.lead=(offset-.375)*.8
  leg.upper.rotation.order=leg.lower.rotation.order='ZXY'
  for(let i=0;i<p.count;i++){
   const point=V().fromBufferAttribute(p,i)
   leg.pad.push({point});leg.sole=max(leg.sole,-point.y)
  }
 }
 function pose(t,height,look=0,m){
  if(typeof height!=='function')height=()=>0
  const cycle=t*.85,phi=tau*cycle
  spine.position.y=1.08+.017*sin(2*phi+.58)
  const blend=pawFrame(frame,m,root)?frame.blend:0
  spine.rotation.x=blend?-blend*Math.atan(frame.rise*frame.forward):0
  spine.rotation.z=.026*sin(phi+.6)+(blend?blend*Math.atan(frame.rise*frame.side):0)
  if(blend)spine.position.y+=blend*(frame.bed-frame.base-.056)
  neck.rotation.x=.046*sin(phi*2-.69)+.045*cos(.81*t)
  neck.rotation.y=.29*look
  head.rotation.y=.53*look+.13*sin(.97*t)
  head.rotation.x=-.033*sin(2*phi)+.088*sin(.66*t)
  ears[0].rotation.y=.16*cos(t*3.16)+.37*Math.pow(max(0,sin(2.65*t)),22)
  ears[1].rotation.y=-.14*sin(t*2.1)-.42*Math.pow(max(0,cos(3.22*t)),22)
  tail.rotation.x=.13+.15*cos(2*phi);tail.rotation.z=.14*sin(phi)
  for(const leg of legs){
   const {x,z,f,offset,upper,lower,foot,end}=leg
   const step=(cycle+offset)%1,swing=max(0,(step-.62)/.38)
   let dx=0,dz=step<.62?.32-.64*step/.62:-.32+.64*ease(0,1,swing)
   let y=height(x,z+dz)+.016+.103*sin(PI*swing),h=spine.position.y-.078+.019*f*cos(phi)
   if(blend){
    pawTarget(leg,frame)
    dx=blend*(end.x-x);dz+=blend*(end.z-z-dz);y+=blend*(end.y-y)
    h+=x*sin(spine.rotation.z)-z*sin(spine.rotation.x)
   }
   const roll=atan2(dx,h-y-.074),reach=hypot(dx,h-y-.074)
   const angle=atan2(-dz,reach),dist=hypot(dz,reach)
   const flex=Math.acos(min(.998,dist/1.051))*f
   const a=angle-flex,b=angle+flex,k=dist/(2*cos(flex))
   upper.position.y=h;upper.rotation.x=a;upper.scale.y=(k+.019)/.52
   lower.rotation.z=upper.rotation.z=roll
   lower.position.set(x+k*cos(a)*sin(roll),h-k*cos(a)*cos(roll),z-k*sin(a))
   lower.rotation.x=b;lower.scale.y=(k+.009)/.478
   foot.position.set(x+dx,y,z+dz)
   foot.rotation.x=.29*sin(tau*swing)*(1-blend)
  }
 }
 pose(0)
 return {root,pose,mat,fade,base}
}

function gnome(){
 const {root,span,bead,finish}=carver('Heinzelmann',701)
 const scarlet=0xc84224,berry=0x822924,oat=0xcfc1a4,rust=0x763b27,bark=0x3f2a1d,pine=0x345049,skin=0xc6845e,brass=0xd9a459
 const body=group(root,0,.235),head=group(body,0,.251,.031),cap=group(head,0,.086)
 span(body,[pine,0x233e32,pine,0x496354],[[0,-.06,0,.131,.106],[0,.024,0,.134,.103],[0,.062,0,.108,.086],[0,.161,0,.122,.087],[0,.195,0,.062]],7)
 span(body,bark,[[0,.024,0,.14,.108],[0,.058,0,.12,.096]],8)
 bead(body,brass,0,.047,.104,.034,.028,.008,4)
 bead(body,rust,0,.106,-.11,.114,.127,.06,6)
 span(body,bark,[[0,.148,-.109,.112,.077],[0,.176,-.118,.112,.062],[0,.207,-.111,.087,.05]],6)
 bead(body,brass,0,.152,-.184,.014)
 bead(head,skin,0,.013,0,.103,.112,.105,8)
 bead(head,0xbc6a55,0,-.005,.108,.05,.042,.052)
 span(head,[oat,0xd7cbaf,frost],[[0,.015,.03,.114,.056],[0,-.062,.063,.108,.092],[0,-.122,.098,.077,.065],[.012,-.212,.118,.01]],7)
 span(cap,[berry,scarlet,0xaf3624,scarlet,berry],[[0,-.054,0,.122,.117],[0,-.014,0,.131,.122],[0,.048,-.01,.113],[0,.163,-.037,.079],[.019,.25,-.111,.043],[.028,.233,-.21,.003]],8)
 span(cap,brass,[[-.093,-.02,.077,.005],[0,-.008,.121,.008],[.094,-.019,.078,.005]],4,orientZ)
 const limbs=[]
 for(const s of sides){
  bead(head,oat,.098*s,.021,-.008,.033,.06,.05)
  bead(head,coal,.044*s,.019,.096,.016,.011,.014)
  span(head,chalk,[[s*.004,-.022,.122,.018],[s*.052,-.049,.141,.028],[s*.094,-.057,.105,.003]],5,orientZ)
  const arm=group(body,.118*s,.145),leg=group(root,.055*s,.222),boot=group(leg,0,-.099)
  span(arm,[pine,0x4b6053,berry,skin],[[0,.019,0,.034],[s*.031,-.067,-.023,.046],[s*.039,-.111,.033,.042],[s*.034,-.123,.046,.043],[s*.034,-.128,.094,.017]])
  bead(arm,skin,s*.031,-.119,.072,.035)
  span(leg,[bark,rust],[[0,.014,0,.041],[0,-.041,.017,.056],[0,-.115,0,.032]])
  span(boot,bark,[[0,0,0,.035],[0,-.09,0,.044],[0,-.095,.069,.039],[0,-.07,.106,.009]],5)
  limbs.push({s,arm,leg,boot})
 }
 finish()
 const clearance=footing(limbs.map(l=>l.boot))
 // The whole leg is about one Tor riser high. Bound one course at a
 // time with a short flight phase instead of stretching the shin to reach.
 function pose(t,m){
  const base=m?.footGround?.(m.x,m.z)??0
  const hit=m?.footStairs?.(m.x,m.z,base)
  const blend=hit?1-T.MathUtils.smoothstep(hit.distance,.25,.85):0
  let beat=t*17.6,hop=0
  if(blend){
   const {flight:f,index,phase}=hit,u=index+phase,i=floor(u+.5),p=u+.5-i
   const level=j=>j<0?(f.base??base):j>=f.count?(f.deck??base):f.top(j)
   const a=level(i-1),b=level(i)
   const air=sin(PI*p)**2
   hop=a+(b-a)*T.MathUtils.smoothstep(p,.01,.31)+stairClearance*air-base
   beat=(u-.5)*PI
  }
  const step=t*17.6,lean=sin(step)*(1-blend)+sin(beat)*blend,lift=abs(lean)*.039
  body.position.y=.229+lift;body.rotation.x=.285+.069*cos(2*beat);body.rotation.y=lean*.21
  head.rotation.x=-.2-.13*sin(2*beat+.2)
  head.rotation.y=.28*(sin(t*2.7)*(1-blend)+sin(beat)*blend)
  cap.rotation.x=.13*sin(2*beat-.4)
  for(const {s,leg,boot,arm} of limbs){
   leg.position.y=.226+lift
   leg.rotation.x=s*(.89-.61*blend)*lean-.183*(1-blend)
   boot.rotation.x=(.14+.96*max(0,-s*cos(step-.49)))*(1-blend)+.23*abs(lean)*blend
   arm.rotation.x=-s*.93*lean
  }
  // Retain the flight phase of the run. Lift only a buried boot.
  const low=clearance()
  const correction=min(0,low)*(1-blend)+(low-hop)*blend
  body.position.y-=correction
  for(const {leg} of limbs)leg.position.y-=correction
 }
 pose(0)
 return {root,pose,head}
}

function fossil(form=0){
 const {root,span,bead,face,finish}=carver('Messel • fossil horse',913+form*27)
 const loam=0x554435,ochre=0x8b6140,marrow=0xd2ad73,bone=0xe3cc95,amber=0xf6d490
 const line=(ink,path,n=5)=>span(root,ink,path,n)
 line([loam,ochre,loam,ochre,loam],[[0,1.17,-.843,.126],[0,1.174,-.648,.257,.298],[0,1.159,-.36,.194,.239],[0,1.128,.111,.179,.266],[0,1.14,.484,.254,.347],[0,1.201,.671,.158]],8)
 for(let i=0;i<14;i++)bead(root,i%3?marrow:ochre,0,1.41+.081*cos(i*.51),-.735+.093*i,.055,.051,.067,4)
 line([ochre,loam,ochre],[[0,1.12,.548,.204,.257],[0,1.32,.653,.188,.254],[0,1.543,.797,.152,.197],[0,1.649,1.027,.115,.161]],7)
 line([ochre,marrow,bone,ochre,marrow],[[0,1.591,.887,.124],[0,1.684,1.046,.151,.157],[0,1.625,1.16,.132,.155],[0,1.523,1.263,.089,.09],[0,1.439,1.372,.105,.078],[0,1.389,1.435,.064,.04]],6)
 line(marrow,[[0,1.587,1.014,.112],[0,1.493,1.124,.094],[0,1.361,1.339,.083,.044]])
 for(let i=0;i<7;i++){
  const z=.905-i*.066,y=1.82-i*.057
  line([loam,ochre],[[0,y-.092,z,.057],[0,y+.039,z-.078,.073,.047],[0,y-.04,z-.245,.008]],4)
 }
 for(const s of sides){
  line(ochre,[[s*.081,1.731,1.01,.051],[s*.102,1.918,.924,.012]])
  bead(root,coal,s*.134,1.661,1.143,.026,.062,.069)
  bead(root,coal,s*.088,1.461,1.351,.023,.03,.043)
  for(let i=0;i<8;i++){
   const z=-.317+i*.107,h=.084*cos(i*.816)
   line([marrow,bone,marrow],[[s*.032,1.413+h,z,.024],[s*.17,1.321+h,z-.07,.033],[s*(.245-.36*z*z),1.075+h,z-.06,.028],[s*.133,.917+h,z+.026,.015]],4)
  }
  const fore=(s===1)!==(form===1)
  const cannon=fore?[1.157,.782]:[.988,.734],hoof=fore?[1.562,.51]:[.48,.501]
  const leg=(a,b,c,d,e)=>{
   line([ochre,marrow,bone,ochre],[[s*.151,a[1],a[0],.128,.164],[s*.186,b[1],b[0],.078,.087],[s*.19,c[1],c[0],.048,.066],[s*.19,d[1],d[0],.033],[s*.19,e[1],e[0],.042]],6)
   bead(root,marrow,s*.189,c[1],c[0],.068,.064,.059)
   bead(root,coal,s*.189,e[1]-.036,e[0],.067,.084,.09)
  }
  leg([.467,1.29],[.42,.917],cannon,[(cannon[0]+hoof[0])*.5,hoof[1]+.099],hoof)
  if(form===2&&!fore)leg([-.58,1.26],[-.255,.876],[-.449,.641],[-.092,.53],[.086,.427])
  else if(fore)leg([-.61,1.24],[-.466,.944],[-.83,.588],[-1.19,.51],[-1.41,.478])
  else leg([-.621,1.24],[-.343,.896],[-.546,.558],[-.318,.24],[-.196,.141])
  line([marrow,bone,ochre],[[s*.18,1.321,.446,.092],[s*.23,1.214,.546,.091],[s*.226,.902,.424,.045],[s*.191,.763,.582,.019]])
  for(const [x,y,z] of [[.222,1.21,-.661],[.206,.96,.64],[.14,1.363,.641],[.177,.973,-.624]]){
   face(root,amber,[V(s*x,y,z),V(s*(x+.026),y-.052,z-.088),V(s*(x+.033),y+.019,z-.046)])
  }
 }
 line([ochre,loam,ochre,loam,ochre],[[0,1.271,-.741,.079],[0,1.264,-.946,.089],[.01,1.13,-1.118,.116],[.077,1.021,-1.342,.098],[.127,1.035,-1.526,.062],[.18,1.131,-1.711,.006]],6)
 line([loam,ochre,marrow],[[0,1.235,-.875,.027],[-.02,1.235,-1.139,.065],[-.09,1.135,-1.323,.036],[-.131,1.157,-1.48,.003]])
 finish()
 return {root,pose(){}}
}
export function wildModel(kind){
 return kind==='stag'?hart():kind==='gnome'?gnome():fossil()
}

// Sample the actual posed triangles (including the tips of each antler)
// when the animal scatters. Each point is released as the edge passes it.
function ashes(scene){
 const count=1340,position=new T.BufferAttribute(new Float32Array(count*3),3),color=new T.BufferAttribute(new Float32Array(count*3),3)
 const geo=new T.BufferGeometry(),mat=new T.PointsMaterial({vertexColors:true,size:.039,transparent:true,depthWrite:false})
 const points=new T.Points(geo,mat),start=new Float32Array(count*3),noise=Float32Array.from({length:count*4},rng(1975))
 geo.setAttribute('position',position.setUsage(T.DynamicDrawUsage))
 geo.setAttribute('color',color)
 points.name='Hart • windblown ash';points.frustumCulled=false;points.visible=false;scene.add(points)
 function cast(rig){
  const rand=rng(937),faces=[],a=V()
  let area=0
  rig.root.updateMatrixWorld(true)
  const base=rig.root.position
  points.position.copy(base)
  rig.root.traverse(m=>{
   if(!m.isMesh)return
   const {index,attributes:{position:xyz,color:rgb}}=m.geometry
   const local=i=>V().fromBufferAttribute(xyz,i).applyMatrix4(m.matrixWorld).sub(base)
   for(let i=0;i<index.count;i+=3){
    const j=index.getX(i),p=local(j),u=local(index.getX(i+1)).sub(p),v=local(index.getX(i+2)).sub(p)
    area+=a.crossVectors(u,v).length()
    faces.push({p,u,v,area,light:rgb.getX(j)})
   }
  })
  let k=0
  for(let j=0;j<count;j++){
   const goal=(j+rand())*area/count
   while(faces[k].area<goal)k++
   const {p,u,v,light}=faces[k],r=sqrt(rand()),s=rand()
   a.copy(p).addScaledVector(u,r*(1-s)).addScaledVector(v,r*s).toArray(start,j*3)
   const l=(.6+.66*rand())*(light<.09?.16:.93)
   color.setXYZ(j,l*.89,l,l*1.04)
  }
  color.needsUpdate=true
  points.visible=true
 }
 function blow(age,wind){
  for(let j=0;j<count;j++){
   const i=j*3,n=j*4,scatter=max(0,age-(start[i+1]+noise[n]*.38-.19)/3.2)
   if(!scatter){position.setXYZ(j,0,-1,0);continue}
   const phase=tau*noise[n],w=1.1+wind*2.87+1.72*noise[n+1]
   const d=w*scatter*ease(-.26,1.1,scatter),curl=min(1,scatter*1.2),a=phase+scatter*2.19
   position.setXYZ(j,start[i]+d+curl*.41*cos(a),
    start[i+1]+scatter*(.36+noise[n+2]*1.62)+.29*curl*sin(a),
    start[i+2]-d*.31+scatter*(noise[n+3]-.5)*1.24+.43*curl*sin(a+.41))
  }
  position.needsUpdate=true
  mat.opacity=1-ease(1.23,3.08,age)
  mat.size=.041-.023*ease(.7,2.54,age)
  if(age>=3.08)points.visible=false
 }
 return {points,cast,blow}
}
// A fading ring laid over the actual hillside instead of a floating quad.
function footprint(scene,w,d){
 const geom=new T.BufferGeometry(),arr=[],ix=[],color=[]
 for(let i=0;i<3;i++)for(let j=0;j<10;j++){
  const k=i*10+j,h=i*10+(j+1)%10
  arr.push(sin(j*tau/10)*w*[.07,.58,1][i],0,cos(j*tau/10)*d*[.07,.58,1][i])
  color.push(.001,.003,.007,[.68,.3,0][i])
  if(i>0)ix.push(k,h,k-10,h-10,k-10,h)
  else if(j>0&&j<9)ix.push(0,k,h)
 }
 const verts=new T.Float32BufferAttribute(arr,3)
 geom.setIndex(ix);geom.setAttribute('position',verts);geom.setAttribute('color',new T.Float32BufferAttribute(color,4))
 const obj=new T.Mesh(geom,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}))
 obj.visible=false;obj.material.forceSinglePass=true;scene.add(obj)
 return {obj,place(root,opacity){
  obj.visible=opacity>.001
  if(!obj.visible)return
  const yaw=root.rotation.y,c=cos(yaw),s=sin(yaw),{x,y,z}=root.position
  obj.position.set(x,y+.021,z);obj.rotation.y=yaw;obj.material.opacity=opacity
  for(let k=0;k<verts.count;k++){
   const u=verts.getX(k),v=verts.getZ(k)
   verts.setY(k,ground(x+u*c+v*s,z-u*s+v*c)-y)
  }
  verts.needsUpdate=true
 }}
}

export const fossilSites=[[-48,-180],[316,452],[-933,-952],[-1108,815]]
export function wildSigns(scene,land,cam,sound,phys){
 const stag=hart(),imp=gnome()
 const impMotion={footStairs:land.footStairs,footGround:ground}
 const walkers=[stag,imp],dust=ashes(scene)
 for(const rig of walkers)scene.add(rig.root)
 const hartFrame={root:stag.root,walk:1,footStairs:land.footStairs}
 stag.shade=footprint(scene,.57,1.02);imp.shade=footprint(scene,.23,.28)
 // Hard-frozen in running poses. Deliberately no animation on these.
 const originals=[0,1,2].map(i=>fossil(i).root)
 const herds=fossilSites.map(([x,z],i)=>{
  const root=group(scene,x,ground(x,z),z)
  root.visible=false;root.name='Flight from Messel'
  root.rotation.y=[-.37,1.13,2.88,1.72][i]
  for(let j=0;j<(i%2?2:3);j++){
   const animal=originals[j].clone(),[u,v,y]=[[.11,.09,1.68],[-2.24,2.67,2.46],[2.53,3.89,4.07]][j]
   animal.position.set(u,y,v)
   animal.rotation.set([-.038,.19,-.18][j],[.02,-.46,.24][j],[.047,.12,-.15][j])
   animal.scale.setScalar([1,.75,.93][j]);root.add(animal)
  }
  // Each suspended animal can be filmed. All of them belong to one discovery.
  const points=root.children.map(animal=>animal.localToWorld(V(0,1.14,0)))
  return {root,points,index:i}
 })
 const cap=V()
 let rand,active,path,age,vanish,previous,travel,stepBeat,film
 // Use the posed silhouette for shots. A large enclosing sphere is only a
 // cheap reject, so firing through a gap in the antlers doesn't scatter him.
 const ray=new T.Raycaster(),bound=new T.Sphere(V(),2.3),hits=[]
 const target={stag:true,active:false,hp:1,root:stag.root,x:0,z:0,
  sweep(shot,near){
   if(!target.active||!shot.intersectsSphere(bound))return Infinity
   ray.ray.copy(shot);ray.far=near
   hits.length=0
   stag.root.updateMatrixWorld(true)
   ray.intersectObject(stag.root,true,hits)
   return hits[0]?.distance??Infinity
  },
  dissolve(){
   if(!target.active)return
   target.active=false
   vanish=0;dust.cast(stag);dust.blow(0,0)
  }
 }
 function reset(){
  rand=rng(Math.floor(Math.random()*4294967296))
  age=travel=stepBeat=0;previous=active=path=null;vanish=-1
  target.active=false
  for(const a of walkers)a.root.visible=a.shade.obj.visible=false
  for(const herd of herds){
   herd.root.visible=false
   herd.film=sighting('fossil',herd.index,.24)
  }
  dust.points.visible=false
  stag.fade.value=0
 }
 reset()
 const closeToSite=(x,z)=>inTor(x,z,5)||places.some(site=>abs(site.x-x)<site.radius+3&&hypot(x-site.x,z-site.z)<site.radius+3)
 function dry(x,z,r){
  return abs(x)<LIMIT-1&&abs(z)<LIMIT-1&&ground(x,z)>-.03&&!land.indoors?.(x,z)&&!phys?.blocked(x,z,r,0,1.7)
 }
 function anchor(p,gnome){
  const trees=land.walls.trees
  if(!trees)return
  const far=gnome?20:min(45,1.16/(p.climate?.fog||.023)),near=gnome?11:max(29,far*.7)
  // Wait for a gap in the fog instead of materialising inside the flight radius.
  if(far<near+1)return
  const yaw=p.yaw??cam?.rotation?.y??0,fx=-sin(yaw),fz=-cos(yaw)
  const candidates=[]
  for(let i=floor((p.x-far)/32);i<=floor((p.x+far)/32);i++)for(let j=floor((p.z-far)/32);j<=floor((p.z+far)/32);j++){
   const set=trees.get(i+j*2048)
   if(!set)continue
   for(let k=0;k<set.length;k+=6){
    const x=set[k],z=set[k+1],dx=x-p.x,dz=z-p.z,dist=hypot(dx,dz)
    if(dist<near||dist>far||(fx*dx+fz*dz)<dist*(gnome?.77:.86)||gnome&&set[k+3]<.98||closeToSite(x,z))continue
    candidates.push({x,z,fx:dx/dist,fz:dz/dist,size:set[k+3]})
   }
  }
  // Score whole routes, never just the point where an actor first appears.
  // The gnome's last metre is on the far side of this same rendered trunk.
  for(let attempt=0;attempt<min(16,candidates.length*2);attempt++){
   const tree=candidates[floor(rand()*candidates.length)],s=rand()<.5?-1:1
   const {x,z,fx:u,fz:v}=tree
   const dist=gnome?9.8:14+rand()*6
   let dx=v*s,dz=-u*s
   if(gnome&&dx*fx+dz*fz<0){dx=-dx;dz=-dz}
   let trail
   if(gnome){
    const radius=.38*tree.size+.34
    trail=(d,player=p)=>{
     const t=d/dist,back=radius-3.1*(1-ease(.08,.82,t)),side=d-dist
     const follow=ease(.57,1,t)
     const theta=atan2(x-player.x,z-player.z),vx=u+(sin(theta)-u)*follow,vz=v+(cos(theta)-v)*follow
     return {x:x+side*dx+vx*back,z:z+side*dz+vz*back}
    }
   }else{
    const lead=.91+rand()*.75,offset=dist*(.28+rand()*.35)
    trail=d=>({x:x-u*lead+dx*(d-offset),z:z-v*lead+dz*(d-offset)})
   }
   let y,ok=true
   const start=gnome?0:-1,end=gnome?dist:dist+1
   for(let d=start;d<=end;d+=.38){
    const a=trail(d),h=ground(a.x,a.z)
    if(!dry(a.x,a.z,gnome?.181:.348)||y!=null&&abs(h-y)>(gnome?.146:.094)||closeToSite(a.x,a.z)){ok=false;break}
    y=h
   }
   const mid=trail(dist*.5)
   if(ok&&(!phys||phys.clear(p,mid)&&phys.clear(p,trail(dist*.75))))return {trail,dist,tree}
  }
 }
 function retire(){
  active.root.visible=active.shade.obj.visible=false
  if(active===stag)dust.points.visible=false
  target.active=false
  active=null;travel=0;age=0
 }
 function update(p,t,dt){
  if(p.opening||p.inMessel||p.fall)return
  const zoom=cam?.position?.opticZoom||0
  const rangeLimit=idRange(zoom,scene.fog?.density||p.climate?.fog)
  for(const {root,points,film} of herds){
   root.visible=(p.x-root.position.x)**2+(p.z-root.position.z)**2<(zoom?280:120)**2
   film(p,dt,cam,phys,root.visible?points:null,min(rangeLimit,55+106*zoom))
  }
  if(!dt||dt<0)return
  if(previous)travel+=min(dt*9,hypot(p.x-previous.x,p.z-previous.z))
  previous={x:p.x,z:p.z}
  if(!active){
   if(inTor(p.x,p.z,3)||p.scene||land.indoors?.(p.x,p.z))return
   // Share one field-time budget. Sleeping, loading and crossing the
   // threshold cannot force an immediate sighting or reset a long wait.
   const state=p.cacheState??={}
   const visit=state.wildSign??={delay:150+rand()*180,gnome:rand()<.5}
   if(visit.delay>0)visit.delay-=dt
   if(visit.delay>0||travel<42||p.alert>.25)return
   path=anchor(p,visit.gnome)
   if(!path){visit.delay=6+rand()*12;return}
   active=visit.gnome?imp:stag
   visit.serial=(visit.serial||0)+1
   film=sighting(visit.gnome?'gnome':'stag',visit.serial)
   visit.delay=285+rand()*270
   if(rand()<.81)visit.gnome=!visit.gnome
   age=stepBeat=0;vanish=-1;active.root.visible=true
  }
  const gnome=active===imp,root=active.root
  age+=dt
  if(vanish>=0){
   vanish+=dt
   stag.fade.value=vanish*3.2
   stag.root.visible=vanish<1.1
   stag.shade.place(root,1-ease(0,.53,vanish))
   dust.blow(vanish,p.climate?.wind||0)
   if(!dust.points.visible)retire()
   return
  }
  const distance=age*(gnome?2.64:.85*.64/.62)
  if(distance>=path.dist){retire();return}
  const pt=path.trail(distance,p),ahead=path.trail(distance+.03,p)
  const {x,z}=pt,y=ground(x,z),dir=atan2(ahead.x-x,ahead.z-z)
  const range=hypot(x-p.x,z-p.z)
  if(range>69){retire();return}
  root.position.set(x,y,z);root.rotation.y=dir
  const c=cos(dir),s=sin(dir)
  if(gnome){
   impMotion.x=x;impMotion.z=z
   imp.pose(age,impMotion)
   film(p,dt,cam,phys,imp.head.getWorldPosition(cap),rangeLimit)
   imp.shade.place(root,1)
   if(stepBeat<age){
    if(range<16)sound?.cue?.('trail:d'+floor(rand()*3),.017*ease(16,7,range),1.09+rand()*.14,0,{x,y:y+.04,z})
    stepBeat+=tau/17.6
   }
  }else{
   stag.base.value=y
   stag.fade.value=ease(0,1.12,age)-1
   hartFrame.x=x;hartFrame.z=z;hartFrame.facing=dir
   stag.pose(age,(u,v)=>ground(x+c*u+s*v,z-s*u+c*v)-y,
    (c*(p.x-x)-s*(p.z-z))/max(1,range)*(.44+.52*ease(33,21,range)),hartFrame)
   stag.shade.place(root,ease(0,.92,age))
   bound.center.set(x,y+1.34,z)
   film(p,dt,cam,phys,age>.72?bound.center:null,rangeLimit)
   target.x=x;target.z=z;target.active=true
   if(range<21||distance>path.dist-1)target.dissolve()
  }
 }
 return {reset,update,stag:target,walkers}
}

