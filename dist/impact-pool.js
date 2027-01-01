import * as T from './lib/three.module.min.js'

// Colour pair, count, fragment radius and elongation, speed, lifetime, powder.
const recipes={
 wood:[0x60432b,0xb39464,11,.013,4.9,3.1,.39,0x866d50],
 stone:[0x605a51,0xb9b09c,9,.021,1.46,3.4,.34,0xa09788],
 gravel:[0x524739,0x918370,13,.019,1.19,2.85,.41,0x85745e],
 earth:[0x38271b,0x68523b,12,.024,1.28,2.45,.33,0x67523c],
 mud:[0x241b16,0x473324,10,.025,1.48,1.9,.32],
 metal:[0x544c40,0xb2aba0,7,.011,1.86,3.87,.23],
 plate:[0x32373b,0x838786,5,.009,1.68,2.9,.165],
 cloth:[0x484237,0x827860,5,.008,3.57,1.82,.28,0x685d4e],
 water:[0x65777d,0xabbdc2,16,.014,2.51,3.15,.49,0x92a4a7],
 powder:[0x959da0,0xd6d9d2,13,.021,1.02,2.15,.48,0xadb5b3],
 ice:[0x718b91,0xbdd4d3,11,.017,2.28,3.32,.41,0x95aeb4],
 glass:[0x748589,0xc2d1c7,10,.015,2.9,3.18,.43],
 flesh:[0x360b0c,0x68181a,12,.013,2.23,2.35,.30]
}
const ember=new T.Color(0xffc482)
for(const row of Object.values(recipes)){
 for(const n of [0,1,7])if(row[n])row[n]=new T.Color(row[n])
}

// A short ragged puff of fines. One camera-facing batch, independent of
// distance and frame rate, with a stable grain field on each expanding puff.
function fines(root){
 const geo=new T.PlaneGeometry(),opacity=new T.InstancedBufferAttribute(new Float32Array(8),1)
 geo.setAttribute('density',opacity)
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:`
  attribute float density;
  varying vec2 p;
  varying vec4 dye;
  void main(){
   p=uv-.5;
   dye=vec4(instanceColor,density);
   vec4 center=modelViewMatrix*instanceMatrix[3];
   center.xy+=p*instanceMatrix[0].x;
   gl_Position=projectionMatrix*center;
  }`,
  fragmentShader:`
  varying vec2 p;
  varying vec4 dye;
  float speck(vec2 q){return fract(sin(dot(floor(q),vec2(17.11,41.23)))*3458.77);}
  void main(){
   float grain=.46*speck(p*13.)+.54*speck(p*44.);
   float edge=length(p)+.14*(grain-.5);
   float a=(1.-smoothstep(.05,.46,edge))*(.46+.86*grain);
   gl_FragColor=vec4(dye.rgb,dye.a*a);
   #include <colorspace_fragment>
  }`})
 const mesh=new T.InstancedMesh(geo,mat,8),matrix=new T.Matrix4()
 mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.name='Impact dust'
 // The loading pass compiles hidden batches before the first shot.
 mesh.setColorAt(0,recipes.stone[7])
 root.add(mesh)
 const puffs=Array.from({length:8},()=>({p:new T.Vector3(),v:new T.Vector3(),life:0}))
 let cursor=0
 return {
  emit(point,normal,tint,power){
   const s=puffs[cursor++%8]
   s.p.copy(point).addScaledVector(normal,.035)
   s.v.copy(normal).multiplyScalar(.52*power);s.v.y+=.23
   s.life=s.span=.31+Math.random()*.18;s.tint=tint;s.size=power
  },
  advance(dt){
   for(const s of puffs)if(s.life>0){s.life-=dt;s.p.addScaledVector(s.v,dt);s.v.multiplyScalar(Math.exp(-5*dt))}
  },
  upload(){
   let n=0
   for(const s of puffs)if(s.life>0){
    const f=s.life/s.span
    matrix.makeScale((.17+.68*(1-f*f))*s.size,1,1).setPosition(s.p)
    mesh.setMatrixAt(n,matrix);mesh.setColorAt(n,s.tint);opacity.setX(n++,.52*f*f)
   }
   mesh.count=n;mesh.visible=n>0
   if(n)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=opacity.needsUpdate=true
   return n
  }
 }
}
export function impactPool(scene,ground,capacity=54){
 const geometry=new T.OctahedronGeometry(1)
 const colors=[]
 for(let i=0;i<8;i++){
  const shade=[.68,1,.56,.87,.41,.73,.53,.36][i]
  for(let j=0;j<9;j++)colors.push(shade)
 }
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({vertexColors:true}),capacity)
 mesh.name='Impact fragments';mesh.frustumCulled=false;mesh.count=0;mesh.visible=false
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.setColorAt(0,ember);mesh.instanceColor.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 const dust=fines(mesh)
 const slots=Array.from({length:capacity},()=>({o:new T.Object3D(),v:new T.Vector3(),life:0,tint:new T.Color()}))
 const normal=new T.Vector3(),axis=new T.Vector3(0,0,1),direction=new T.Vector3()
 let cursor=0
 function burst(at,dir,kind,critical=false,face,power=1){
  if(typeof kind!=='string')kind=kind?'flesh':'stone'
  const [dark,light,count,radius,stretch,speed,span,powder]=recipes[kind]||recipes.earth
  const rand=Math.random,blood=kind==='flesh',water=kind==='water'
  if(face)normal.copy(face)
  else normal.copy(dir).negate()
  if(powder)dust.emit(at,normal,powder,power)
  const sparks=kind==='metal'||kind==='plate'
  const n=Math.max(3,Math.round(count*power))
  for(let i=0;i<n;i++){
   const s=slots[cursor++%capacity],o=s.o
   const hot=sparks&&i<(kind==='plate'?1:2)
   const scale=radius*(.46+rand()*.87)*power
   s.tint.copy(hot?ember:rand()<.49?dark:light)
   s.life=s.span=hot?.055+.042*rand():span*(.63+.52*rand())
   s.limit=water?at.y-.015:-Infinity
   s.spin=hot||blood||water?0:(rand()-.5)*36
   o.position.copy(at)
   s.v.set(rand()-.5,rand()-.5,rand()-.5)
   if(blood)s.v.addScaledVector(dir,i<3?-.55:.76)
   else{
    s.v.addScaledVector(normal,.53+rand()*.66)
    if(!water)s.v.addScaledVector(dir,.34)
    s.v.addScaledVector(normal,Math.max(0,.14-s.v.dot(normal)))
   }
   s.v.y+=water?.45:.16
   s.v.normalize().multiplyScalar((hot?6.1:speed)*(.54+rand()*.78)*power)
   o.quaternion.setFromUnitVectors(axis,direction.copy(s.v).normalize())
   o.scale.set(hot?.004:scale,hot?.004:scale*(kind==='glass'?.23:.73),hot?.061:scale*stretch)
   o.updateMatrix()
  }
 }
 // A pair of hooves throws a few dark clods behind the animal.
 // Stick to free slots so a landing never erases a weapon impact.
 function earth(x,z,dx,dz){
  let n=0
  for(const s of slots)if(s.life<=0){
   const o=s.o,side=(n%2?1:-1)*(.14+.14*Math.random()),kick=.48+Math.random()
   const u=x+side*dz,v=z-side*dx
   s.life=.17+.13*Math.random();s.tint.setHex(n%2?0x49392c:0x655443);s.spin=0;s.limit=-Infinity;s.span=s.life
   o.position.set(u,ground(u,v)+.037,v)
   s.v.set(side*dz*3-kick*dx,.55+.93*Math.random(),-side*dx*3-kick*dz)
   o.rotation.set(n*.9,n*.6,n*.42)
   o.scale.set(.014,.016,.016).multiplyScalar(.76+Math.random())
   o.updateMatrix()
   if(++n===8)break
  }
 }
 function advance(dt){
  dust.advance(dt)
  for(const s of slots)if(s.life>0){
   const p=s.o.position
   s.life-=dt;p.addScaledVector(s.v,dt);s.v.y-=9.81*dt
   if(s.life>0&&p.y>Math.max(s.limit,ground(p.x,p.z))){
    if(s.spin)s.o.rotateX(s.spin*dt)
    else s.o.quaternion.setFromUnitVectors(axis,direction.copy(s.v).normalize())
    if(s.life<s.span*.32)s.o.scale.multiplyScalar(s.life/(s.life+dt))
    s.o.updateMatrix()
   }
   else s.life=0
  }
 }
 function upload(){
  let n=0
  for(const s of slots)if(s.life>0){
   mesh.setMatrixAt(n,s.o.matrix);mesh.setColorAt(n++,s.tint)
  }
  const haze=dust.upload()
  mesh.count=n;mesh.visible=n>0||haze>0
  if(n){
   const a=mesh.instanceMatrix,b=mesh.instanceColor
   a.clearUpdateRanges();b.clearUpdateRanges();a.addUpdateRange(0,n*16);b.addUpdateRange(0,n*3)
   a.needsUpdate=b.needsUpdate=true
  }
 }
 function reset(){for(const s of slots)s.life=0;cursor=0;dust.advance(1);upload()}
 return {burst,earth,advance,upload,reset}
}
