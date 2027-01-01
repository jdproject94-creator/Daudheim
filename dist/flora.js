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
 function pair(tile,t,x,y,z,w,a,k,bend,flip){
  for(const s of [-1,1]){
   p.push(x+s*w*cos(a),y,z-s*w*sin(a))
   uv.push((tile%4+.5+s*flip*.48)*.25,((tile>>2)+.02+.96*t)*.25)
   n.push(.36*sin(a),1,.36*cos(a))
   c.push(k,k,k);flex.push(bend)
  }
 }
 for(const [i,tile] of tiles.entries()){
  const a=i*2.4+.58*roll(),r=radius*(.56+.44*roll())
  const rosette=tile>=4&&tile<=7,twig=tile===8||tile===9
  const rank=sin(seed+3.9*i),flip=i%2?-1:1
  const h=height*(.77+.35*roll()),w=width*(.4+.17*roll())
  const k=.78+.36*roll(),steps=arch?3:1
  for(let j=0;j<=steps;j++){
   const t=j/steps,b=p.length/3
   // Younger shoots sit above spreading older fronds. Briar canes bow
   // outwards from a narrow stool before turning back towards the light.
   const bow=sin(PI*t),tip=rosette?1+.18*rank:1+.13*rank
   const d=r*(.035+.965*t*(2-tip)+(twig?.28*bow:0))
   const y=h*(t*tip+arch*bow*(1.08-.25*rank))-.051*(1-t)
   const twist=a+t*(rosette?.32:.24)*rank
   const spread=rosette?.46+.50*bow+.19*t:twig?.53+.29*bow+.42*t:.69+.38*t
   pair(tile,t,d*sin(a),y,d*cos(a),w*spread,twist,k*(.48+.62*t),h*t*t,flip)
   if(j)ix.push(b-2,b-1,b,b,b-1,b+1)
  }
 }
 return geometry(p,n,uv,c,ix,flex)
}
function pad(){
 const p=[0,0,0],uv=[.625,.875],n=[0,1,0],c=[.78,.83,.72],ix=[],flex=[0]
 for(let i=0;i<=12;i++){
  const a=.16+(PI*2-.32)*i/12,x=sin(a),z=cos(a)
  p.push((.23+.014*sin(i*3))*x,.009+.009*sin(i*4),(.215+.016*cos(i*5))*z)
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
  fern:crown(928,[4,4,4,4,4,4,4],.32,.41,.61,.43),
  bracken:crown(433,[5,4,5,5,5,5],.34,.43,.64,.48),
  dock:crown(127,[6,7,6,6,7,6],.24,.27,.34,.32),
  thorn:crown(174,[8,9,8,8,9],.86,.92,.41,.14),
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
