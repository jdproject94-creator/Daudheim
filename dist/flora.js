import {plantClimate,regionWind} from './plant-climate.js'
import * as T from './lib/three.module.min.js'
import {herbarium} from './herbarium.js'
import {rng} from './sector.js'
import {northAxisGLSL} from './north-wind.js'
const {sin,cos,PI}=Math

// Individual leaves follow a rising, then drooping spine. The low grasses
// use shallower fans with one plane per spray, rooted in a narrow crown.
function crown(seed,tiles,width,height,radius,arch){
 const p=[],uv=[],n=[],c=[],ix=[],flex=[],roll=rng(seed)
 function pair(tile,t,x,y,z,w,a,k,bend){
  for(const s of [-1,1]){
   p.push(x+s*w*cos(a),y,z-s*w*sin(a))
   uv.push((tile%4+.5+s*.48)*.25,((tile>>2)+.02+.96*t)*.25)
   n.push(.36*sin(a),1,.36*cos(a))
   c.push(k,k,k);flex.push(bend)
  }
 }
 for(const [i,tile] of tiles.entries()){
  const a=i*2.4+.42*roll(),r=radius*(.52+.48*roll())
  const h=height*(.77+.35*roll()),w=width*(.4+.17*roll())
  const k=.78+.36*roll(),steps=arch?3:1
  for(let j=0;j<=steps;j++){
   const t=j/steps,b=p.length/3
   const d=r*(.07+.93*t),y=h*(t+arch*sin(PI*t))-.048*(1-t)
   pair(tile,t,d*sin(a),y,d*cos(a),w*(arch?(.69+.31*sin(PI*t)):(.83+.17*t)),a,k*(.53+.55*t),h*t*t)
   if(j)ix.push(b-2,b-1,b,b,b-1,b+1)
  }
 }
 return geometry(p,n,uv,c,ix,flex)
}
function pad(){
 const p=[0,0,0],uv=[.625,.875],n=[0,1,0],c=[.78,.83,.72],ix=[],flex=[0]
 for(let i=0;i<=12;i++){
  const a=.16+(PI*2-.32)*i/12,x=sin(a),z=cos(a)
  p.push(.24*x,.012+.006*sin(i*4),.21*z)
  uv.push(.625+.122*x,.875-.122*z)
  n.push(-.1*x,1,-.1*z);c.push(1,1,1);flex.push(0)
  if(i)ix.push(0,i,i+1)
 }
 return geometry(p,n,uv,c,ix,flex)
}
function geometry(p,n,uv,c,ix,flex){
 const g=new T.BufferGeometry()
 for(const [name,data,w] of [['position',p,3],['normal',n,3],['uv',uv,2],['color',c,3],['bend',flex,1]])
  g.setAttribute(name,new T.Float32BufferAttribute(data,w))
 g.setIndex(ix);g.normalizeNormals();g.computeBoundingSphere()
 g.boundingSphere.radius+=.22
 return g
}
export function flora(soft=false,wind={value:new T.Vector3()}){
 const shapes={
  grass:crown(132,[0,2,0],.69,.39,.29,0),
  bent:crown(378,[1,0,1],.78,.47,.33,0),
  fern:crown(928,[4,4,4,4,4,4,4],.29,.41,.62,.44),
  bracken:crown(433,[5,4,5,5,5,5],.33,.45,.65,.54),
  dock:crown(127,[6,7,6,6,7,6],.24,.27,.34,.32),
  thorn:crown(174,[8,9,8,8,9],.76,.94,.38,.09),
  yarrow:crown(516,[10,0,10],.39,.58,.16,0),
  rye:crown(787,[3,15,3,15],.63,.76,.27,0),
  poppy:crown(812,[12,1,12],.35,.59,.17,0),
  cornflower:crown(517,[13,0,13],.35,.54,.18,0),
  sedge:crown(162,[2,2,1,2],.61,.89,.39,0),
  reed:crown(657,[11,2,11,2,2],.49,1.13,.27,0),
  lily:pad()
 }
 const range=soft?36:60
 const material=new T.MeshLambertMaterial({map:herbarium(),vertexColors:true,side:T.DoubleSide,alphaTest:.28})
 material.userData={groundFlora:true,valleySurface:'leaf'}
 material.onBeforeCompile=s=>{
  s.uniforms.vesnaWind=wind
  s.uniforms.herbRange={value:range}
  s.vertexShader='attribute float bend; uniform vec3 vesnaWind; uniform float herbRange;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   #ifdef USE_INSTANCING
    vec2 foot=instanceMatrix[3].xz;
    float phase=dot(foot,vec2(.29,.43))-vesnaWind.x*2.15;
    float breeze=vesnaWind.y*(sin(phase)+.36*sin(phase*2.7+foot.y));
    ${regionWind}
    if(vesnaWind.z>0.){
     float pulse=dot(foot,${northAxisGLSL})*.146-.898*vesnaWind.x;
     breeze=mix(breeze,.41+vesnaWind.y*(.78*sin(pulse)+.31*sin(3.*pulse+foot.x*.33)),vesnaWind.z);
     downwind=mix(downwind,${northAxisGLSL},vesnaWind.z);
    }
    // Rotate the prevailing wind into the local frame of each crown.
    vec2 dir=downwind*mat2(instanceMatrix[0].xz,instanceMatrix[2].xz);
    transformed.xz+=dir/max(.17,length(dir))*bend*.41*breeze;
    float growth=1.-smoothstep(.66*herbRange,herbRange,distance(foot,cameraPosition.xz));
    transformed*=growth;
   #endif`)
  plantClimate(s,'ground')
  // Both sides of a thin leaf transmit light. Keep the growth normal
  // stable when the camera crosses a leaf plane.
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
   T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''))
 }
 function batch(root,id,name,limit){
  const mesh=new T.InstancedMesh(shapes[id],material,limit)
  mesh.name=name;mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(mesh)
  return mesh
 }
 return {shapes,material,range,wind,batch}
}
