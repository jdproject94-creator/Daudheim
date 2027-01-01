// Fallen forest, glacial erratics and columnar lava. The growing forest
// offers a single candidate per planting square, before its tree line test.
// Keep the static obstacles alive even when their cell has streamed out.
import * as T from './lib/three.module.min.js'
import {rng,LIMIT} from './sector.js'
import {ground,dryBed} from './terrain.js'
import {smooth} from './biomes.js'
import {barkU,barkStep} from './bark-uv.js'
const {min,max,abs,sin,cos,hypot,floor}=Math
const V=(x,y,z)=>new T.Vector3(x,y,z)
const tau=2*Math.PI
const rockColors=[0x686660,0x504f4d,0x534943,0x383436,0x888f94,0x4e5347]
const key=(x,z)=>floor(x/32)+floor(z/32)*2048

// Bark strips are shared with the standing species. Old cambium comes
// away in splinters at the break, fresh grain is exposed at the crown.
function timber(stump,variant,distant=false){
 const p=[],uv=[],c=[],ix=[],r=rng(3811+471*variant),color=new T.Color()
 function branch(a,b,width,end,tile,ink,n=4){
  const axis=b.clone().sub(a).normalize()
  const u=axis.clone().cross(abs(axis.x)<.8?V(1,0,0):V(0,0,1)).normalize()
  const v=u.clone().cross(axis),h=a.distanceTo(b),offset=r(),k=p.length/3
  const phase=r()*tau,step=barkStep(h,width,end,n)
  for(let i=0;i<=n;i++){
   const angle=phase+i*tau/n
   for(const second of [0,1]){
    const size=(second?end:width)*(.92+.08*sin(3*angle))
    const pt=(second?b:a).clone().addScaledVector(u,size*cos(angle)).addScaledVector(v,size*sin(angle))
    p.push(pt.x,pt.y,pt.z)
    uv.push(barkU(tile,i/n,second?end:width,n,offset),offset+second*step)
    color.setHex(ink).multiplyScalar(.42+.69*smooth(-.13,.36,pt.y))
    c.push(color.r,color.g,color.b)
   }
   if(i<n){
    const j=k+2*i
    ix.push(j,j+1,j+3,j,j+3,j+2)
   }
  }
  // Give the cut face its own planar coordinates and hard rim. Using the
  // side vertices here collapsed the entire broken end onto a single row.
  const cap=p.length/3
  for(let i=0;i<n;i++){
   const j=(k+2*i+1)*3,angle=phase+i*tau/n
   p.push(p[j],p[j+1],p[j+2])
   c.push(c[j],c[j+1],c[j+2])
   uv.push((tile+.5+cos(angle)*end/1.8)/6,offset+sin(angle)*end/5.4)
   if(i>1)ix.push(cap,cap+i,cap+i-1)
  }
 }
 if(distant){
  // Silhouette pass uses the same end points as the full trunk. A
  // crossing of three broken roots retains a readable fork through fog.
  if(stump)branch(V(0,-.25,0),V(-.04,.97,0),.41,.17,2,0x938375,4)
  else{
   branch(V(0,.21,-.18),V(.08,-.059,8),.29,.135,5,0xb8a993,4)
   for(const side of [-1,0,1])branch(V(0,.12,0),V(.86*side,side?.67:1.25,-.31),.21,.05,2,0xa49a8a,3)
  }
 }else if(stump){
  branch(V(0,-.45,0),V(-.04,.6,0),.46,.245,2,0x867870,7)
  for(let j=0;j<7;j++){
   const a=j*tau/7,x=cos(a),z=sin(a)
   branch(V(.18*x,.38,.18*z),V(.21*x,.64+.65*r(),.22*z),.095,.008,5,j%2?0xbbab92:0x7c6b5d,3)
   branch(V(.12*x,.36,.12*z),V(.79*x,-.18,.79*z),.143,.06,2,0x786e68,3)
  }
 }else{
  // A windthrow tips its root fan back towards the vent. The bole lies
  // along local +Z, most of it buried in the ash behind the root plate.
  branch(V(0,.24,-.18),V(0,-.145,1.6),.32,.25,2,0xb1a396,7)
  branch(V(0,-.15,1.35),V(.08,-.059,8),.26,.135,5,0xc7bda6,6)
  for(let j=0;j<10;j++){
   const a=.13+j*.36,dx=cos(a),dy=sin(a),l=.59+r()*.6
   const toe=V(dx*l*.62,.18+dy*l*.6,-.26+r()*.36)
   branch(V(.06*dx,.23+.12*dy,.02),toe,.17,.088,2,0x968578)
   const tip=V(dx*l,.16+dy*l,-.24-r()*.34)
   branch(toe,tip,.095,.023,2,0xa39b92,3)
   if(j%2)branch(toe,V(dx*l-.24*dy,.28+dy*l,.01),.061,.013,5,0xbdb6a3,3)
  }
  for(let j=0;j<6;j++){
   const x=(j%2?1:-1)*(.37+r()*.65)
   branch(V(0,-.062,1.45+j),V(x,.05+.12*r(),2.04+j+r()*.48),.10,.022,5,0xb7a995,3)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ix);g.computeVertexNormals()
 return g
}

// Chipped wedges cut from a common fault plane. On the shortest, widest
// stone a diagonal 0.55 m/m hillside can drop 1.30 heights across a radius.
// Allow the full drop plus the extra dip of the tilted cap.
function block(seed,column){
 const r=rng(seed),p=[],ix=[],n=column?6:8
 const tilt=(r()-.5)*.72,jag=(r()-.5)*.54
 for(let i=0;i<n;i++){
  const a=(i+r()*.23)*tau/n,u=cos(a),v=sin(a)
  const x=u*(.84+r()*.26),z=v*(.84+r()*.26)
  const top=.9+u*tilt+v*jag,cap=column?.87:.59+r()*.22
  p.push(x,-1.5,z,x,.27+r()*.19,z,x*.91+.04,top-.12-r()*.16,z*.93,x*cap+.08,top,z*cap)
  const k=4*i,next=4*((i+1)%n)
  for(let j=0;j<3;j++)ix.push(k+j,k+j+1,next+j+1,k+j,next+j+1,next+j)
  if(i>0&&i<n-1)ix.push(3,next+3,k+3)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setIndex(ix);g.computeVertexNormals()
 // Interior edges occur twice, with opposite winding. The open bottom
 // edge runs parallel to the first ledge and is buried in the slope.
 const edges=g.userData.edges=[]
 for(let i=0;i<ix.length;i++){
  const a=ix[i],b=ix[i%3===2?i-2:i+1]
  if(a<b)edges.push(a,b)
 }
 return g
}

function transform(matrix,a){
 const u=cos(a.a),v=sin(a.a)
 return matrix.set(u*a.w,0,v*a.d,a.x, 0,a.h,a.dy,a.y, -v*a.w,0,u*a.d,a.z, 0,0,0,1)
}

// Rows of ordinary world walls follow the rotated footprint. A single
// bounding box would leave invisible corners well outside the larger rocks.
// Clip the mesh edges once at planting time, including the sloping crown.
// Narrower rows at the ends follow the faster turn of the rim.
const chips=[0,.175,.825,1],erratics=[0,.08,.22,.37,.63,.78,.92,1]
function stoneWalls(walls,geometry,matrix,vertices,rows){
 const {position}=geometry.attributes,ix=geometry.userData.edges
 let left=Infinity,right=-Infinity,base=matrix.elements[13]
 for(let i=0;i<position.count;i++){
  const p=vertices[i]??=new T.Vector3()
  p.fromBufferAttribute(position,i).applyMatrix4(matrix)
  left=min(left,p.x);right=max(right,p.x)
  if(i%4===0)base=min(base,ground(p.x,p.z))
 }
 for(let j=1;j<rows.length;j++){
  const lo=left+(right-left)*rows[j-1],hi=left+(right-left)*rows[j]
  let near=Infinity,far=-Infinity,top=-Infinity
  for(let k=0;k<ix.length;k+=2){
   let p=vertices[ix[k]],q=vertices[ix[k+1]]
   if(p.x>q.x){const t=p;p=q;q=t}
   if(p.x>hi||q.x<lo)continue
   const a=p.x>=lo?0:(lo-p.x)/(q.x-p.x),b=q.x<=hi?1:(hi-p.x)/(q.x-p.x)
   const z0=p.z+(q.z-p.z)*a,z1=p.z+(q.z-p.z)*b
   near=min(near,z0,z1);far=max(far,z0,z1)
   top=max(top,p.y+(q.y-p.y)*(q.y>p.y?b:a))
  }
  const x=(lo+hi)/2,z=(near+far)/2,y=ground(x,z),bottom=min(y,base)-.12
  walls.push({x,z,w:hi-lo,d:far-near,h:top-bottom,y:bottom-y,remnant:'stone'})
 }
}

function fieldStone(){
 // Per-channel 8-bit print. Split mineral faces, colonies of lichen, and
 // pale seams share one small tile. Project at a fixed scale so the giant
 // blocks have the same grain size as the smaller stones at their feet.
 const n=128,data=new Uint8Array(n*n*4),r=rng(6381724)
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){
  const u=i*tau/n,v=j*tau/n
  const joint=abs(sin(4*u+v+.35*sin(v*4)+.1*cos(u*11)))+.05*r()
  const stratum=sin(3*v-u+.28*sin(2*u))
  const chip=sin(5*v+7*u)+.45*sin(u*17-v*13)+r()
  const vein=joint<.097&&chip<1.2
  const level=vein?46:133+32*stratum+16*chip+23*r()+(joint<.18?37:0)
  data[k++]=min(255,floor(level/15)*15)
  data[k++]=sin(u*2+v)+cos(3*v-u)+.37*chip+.65*r()>1.77?137+105*r():0
  data[k++]=stratum>.925&&r()>.26?120:0
  data[k++]=255
 }
 const map=new T.DataTexture(data,n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.NearestFilter
 map.minFilter=T.NearestMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true
 const m=new T.MeshLambertMaterial({flatShading:true})
 m.userData.valleySurface='stone'
 m.onBeforeCompile=shader=>{
  shader.uniforms.cutStone={value:map}
  shader.vertexShader='varying vec3 slab;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   slab=(instanceMatrix*vec4(position,1.)).xyz;`)
  shader.fragmentShader='varying vec3 slab; uniform sampler2D cutStone;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 face=normalize(cross(dFdx(slab),dFdy(slab)));
   vec3 side=abs(face);
   vec2 grain=side.y>max(side.x,side.z)?slab.xz:side.x>side.z?slab.zy:slab.xy;
   vec3 pits=texture2D(cutStone,grain*.071).rgb;
   vec3 stone=texture2D(cutStone,grain*.31+.037*pits.rg).rgb;
   stone.r=mix(stone.r,pits.r,.39);
   stone.g=max(stone.g,.62*step(.71,pits.g)*step(.34,stone.r));
   float cold=smoothstep(815.,1260.,-slab.z);
   float oxidised=smoothstep(826.,1230.,slab.z);
   vec3 mineral=mix(vec3(.116,.146,.066),vec3(.214,.094,.055),oxidised);
   mineral=mix(mineral,vec3(.41,.48,.51),cold);
   diffuseColor.rgb*=.31+1.14*stone.r;
   diffuseColor.rgb=mix(diffuseColor.rgb,mineral,.41*stone.g+stone.b*.19);
   diffuseColor.rgb+=cold*vec3(.26,.34,.40)*smoothstep(.39,.90,face.y)*stone.r;`)
 }
 return m
}

export function remnants(root,walls,bark,allowed){
 const stone=fieldStone(),wood=new T.MeshLambertMaterial({map:bark,flatShading:true,vertexColors:true})
 wood.userData.valleySurface='wood'
 const cells=new Map(),matrix=new T.Matrix4(),tint=new T.Color()
 const groups=[],vertices=[]
 function group(name,geometry,material,capacity=512){
  const m=new T.InstancedMesh(geometry,material,capacity)
  m.count=0;m.visible=false;m.name=name;m.frustumCulled=false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  if(material===stone)m.setColorAt(0,tint)
  m.receiveShadow=true
  root.add(m);groups.push(m)
  return m
 }
 for(let j=0;j<2;j++)group('Burn Scar • exposed roots',timber(false,j),wood)
 group('Burn Scar • splintered stump',timber(true,2),wood)
 for(let j=0;j<3;j++)group(j===2?'Basalt • column':'Moraine • fracture',block(6926+93*j,j===2),stone)
 group('Dornwald • far blown timber',timber(false,0,true),wood,1800)
 group('Dornwald • far stumps',timber(true,1,true),wood,1800)
 function add(group,x,y,z,a,w,h,d,dy,color){
  const id=key(x,z)
  if(!cells.has(id))cells.set(id,[])
  const entry={group,x,y,z,a,w,h,d,dy,color}
  cells.get(id).push(entry)
  return entry
 }
 function seed(x,z,y,b,draw,turn,age){
  if(b.mid===1||max(abs(x),abs(z))>LIMIT-6)return false
  const r=b.r,field=.5+.27*sin(x*.04+z*.03)+.23*cos(.053*z-.073*x)
  if(b.s>.13&&r<1110&&draw<b.s*(.44+.24*field)*(1-smooth(985,1110,r))){
   const scale=age*(.77+.21*field)
   const stump=smooth(895,1050,r),q=abs(sin(741*x+31*z))
   const a=Math.atan2(x,z-1950)+.063*turn
   let d=(.88+.14*turn)*(1-.55*stump),rise=0
   const u=sin(a),v=cos(a)
   let broken=q<stump||r>1050
   if(!broken){
    const end=ground(x+8*d*u,z+8*d*v)
    rise=(end-y)/8
    for(let i=2;i<=8;i+=2){
     const X=x+i*d*u,Z=z+i*d*v
     if(!allowed(X,Z,.52)||abs(ground(X,Z)-(y+i*rise))>.118){broken=true;break}
    }
   }
   if(!allowed(x,z,1))return false
   add(broken?2:turn>0?1:0,x,y,z,a,scale,scale,broken?scale:d,rise,0)
   walls.push({x,z,w:.71*scale,d:.71*scale,h:(broken?.85:.92)*scale,y:0,remnant:'root'})
   return true
  }
  // East has long trains of blocks, north a low scattered moraine, south
  // bare flats followed by close-packed outcrops as the lava rises.
  const east=b.e*smooth(702,1180,r),north=b.n*smooth(888,1350,r),south=b.s*smooth(982,1420,r)
  const density=(east*.111+north*.039+south*.065)*(.21+field*1.58)
  if(draw>=density)return false
  const great=east>.55&&turn>.03
  const w=great?2.47+age:1.1+.86*age
  const d=w*(.8+.2*cos(turn))
  const bedded=.5+.5*sin(x*1.315+z*.468)
  const h=(great?4.6+4.5*field:1.62+1.33*field)*(south>.52?1.55:1)*age*(great?.32+.68*bedded*bedded:.64+.36*bedded)
  if(!allowed(x,z,w+1)||dryBed(x,z)>.05)return false
  // The large erratics used to select just one cut and half a turn.
  // Vary the cut independently and let the bedding dip along each ridge.
  const group=south>.45?5:draw<density*.5?4:3
  const ink=rockColors[south>.45?(turn>0?2:3):north>.38?4:field<.39?5:age>1?0:1]
  const dip=.16*h*sin(.047*x+.031*z)
  const entry=add(group,x,y,z,great?2*turn:turn,w,h,d,dip,ink)
  stoneWalls(walls,groups[group].geometry,transform(matrix,entry),vertices,great?erratics:chips)
  return true
 }
 const sphere=new T.Sphere()
 function update(x,z,planes,far,turn){
  for(const mesh of groups)mesh.count=0
  const reach=min(265,far+12)
  for(let i=floor((x-reach)/32);i<=floor((x+reach)/32);i++)
   for(let j=floor((z-reach)/32);j<=floor((z+reach)/32);j++){
    const set=cells.get(i+j*2048)
    if(!set)continue
    for(const a of set){
     const d=hypot(x-a.x,z-a.z)
     if(d>reach)continue
     sphere.center.set(a.x,a.y,a.z);sphere.radius=12+turn*d
     if(d>50&&!planes.intersectsSphere(sphere))continue
     const farTimber=a.group<3&&d>39
     const m=groups[farTimber?(a.group===2?7:6):a.group],k=m.count
     if(k>=m.instanceMatrix.count)continue
     m.setMatrixAt(k,transform(matrix,a))
     if(a.color)m.setColorAt(k,tint.setHex(a.color))
     m.count++
    }
   }
  for(const m of groups){
   m.visible=m.count>0
   if(m.visible){
    for(const buffer of [m.instanceMatrix,m.instanceColor]){
     if(!buffer)continue
     buffer.clearUpdateRanges()
     buffer.addUpdateRange(0,m.count*buffer.itemSize)
     buffer.needsUpdate=true
    }
   }
  }
 }
 return {seed,update}
}
