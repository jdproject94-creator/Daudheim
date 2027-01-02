import {oldLodgeSite,lodgeClearing} from './hunt-layout.js'
import {fixedBranch} from './field-scene.js'
import {remnants} from './field-remnants.js'
import {exits} from './camp-routes.js'
import {campSites,hideouts,patrolPitches} from './camp-sites.js'
import {plantClimate,regionWind} from './plant-climate.js'
import {biome,frozenHost,smooth} from './biomes.js'
import {bridgeAt,bridgeApron} from './hydrology.js'
import {flora} from './flora.js'
import {northAxisGLSL} from './north-wind.js'
import {groundCover} from './ground-cover.js'
import {clipGrove} from './field-culling.js'
import {shoulderForegroundGLSL} from './shoulder-foreground.js'
import {sunCasterVolume,sunCasterReach,SUN_EXTENT} from './shadow-volume.js'
import {paths} from './routes.js'
import {treePaint,grow,treeGeometry} from './boughs.js'
import {LIMIT,verge,places,roadX,roadZ} from './sector.js'
import {myths} from './myths.js'
import {ground,dryBed,mineral,surveyTrees,canopyShade,meadow,clearings as siteClearings} from './terrain.js'
import * as T from './lib/three.module.min.js'

// The visual-only corridor follows the cursor plane rather than whichever
// object the gameplay picker happens to hit. Distances are in projected
// metres: extend past a nearby pointer but bound the clearing to the view.
export const canopyAimReach=38
export const canopyOpeningRadius=halfSpan=>Math.min(6.2,Math.max(4.45,3.1+.36*halfSpan))
export function extendCanopyAim(offset,halfSpan,looking=false){
 const span=Math.hypot(offset.x,offset.y)
 if(span<.001)return offset.set(0,0,0)
 const reach=looking?Math.min(28,Math.max(14,halfSpan*2.8)):Math.min(canopyAimReach,Math.max(18,halfSpan*3.4))
 const extension=T.MathUtils.smoothstep(span,.60,3.15)
 const length=Math.min(reach,Math.max(span,Math.min(reach,halfSpan*2.35+7)*extension))
 return offset.multiplyScalar(length/span)
}

export function forest(scene,walls,rooms,soft,catalog=false){
 const {PI,cos,sin,abs,floor,ceil,max,min,hypot}=Math
 const root=new T.Group()
 root.name='Dornwald • copper beech and spruce'
 scene.add(root)
 // Preserve settlement placement independently of the plant atlas.
 let seed=601611287
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const R=(lo,hi)=>lo+(hi-lo)*rnd()
 function canvas(w,h,draw){
  const node=document.createElement('canvas')
  node.width=w;node.height=h
  draw(node.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(node)
  tex.colorSpace=T.SRGBColorSpace
  return tex
 }
 const paint=treePaint(),{wood,spray,far:profiles}=paint
 const town=[]
 const ao=new T.MeshBasicMaterial({transparent:true,opacity:.8,depthWrite:false,
  map:canvas(128,128,g=>{
   const q=g.createRadialGradient(64,64,3,64,64,63)
   q.addColorStop(0,'#040505');q.addColorStop(.34,'#04050595');q.addColorStop(1,'#04050500')
   g.fillStyle=q;g.fillRect(0,0,128,128)
  }),vertexColors:true})
 // Static batches culled in sectors. No runtime tree traversal or billboarding.
 let bins=new Map(),instancing=false
 const color=new T.Color()
 function batch(m,x,z){
  const size=m===wood?40:84,offset=m===wood?20:0
  const key=instancing?m.id:m.id+'_'+floor((x+offset)/size)+'_'+floor((z+offset)/size)
  if(!bins.has(key))bins.set(key,{m,p:[],c:[],uv:[],ix:[]})
  return bins.get(key)
 }
 function sheet(m,k,x,y,z,a,w,h,tint,light=1){
  const b=batch(m,x,z),i=b.p.length/3,dx=w*.5*cos(a),dz=w*.5*sin(a)
  const {cols=1,rows=1}=m.userData
  const u=(k%cols+.008)/cols,v=1-(floor(k/cols)+.008)/rows,du=.984/cols,dv=.984/rows
  const dy=m===ao?0:h,along=m===ao?-h:0
  b.p.push(x-dx,y,z-dz,x+dx,y,z+dz,x+dx,y+dy,z+dz+along,x-dx,y+dy,z-dz+along)
  b.uv.push(u,v-dv,u+du,v-dv,u+du,v,u,v)
  color.set(tint).multiplyScalar(light)
  for(let j=0;j<4;j++)b.c.push(color.r,color.g,color.b)
  b.ix.push(i,i+1,i+2,i,i+2,i+3)
 }
 function shade(x,z,w,d){
  sheet(ao,0,x,.014,z+d*.5,0,w,d,0xffffff)
 }
 walls.trunkTable=[]
 const trees=[]
 // Sample against the established planting plan. Keep the original random
 // sequence for other crowns, then exclude the new footprint and apron.
 const station=rooms.find(r=>r.freight)
 const freightPlot=(x,z)=>station&&((x>-32.6&&x<-4.1&&z>29.9&&z<42.1)||(x>-23&&x<-10&&z>=42&&z<47.8))
 function tree(x,z,h,pale,bare=false){
  const skip=freightPlot(x,z),saved=bins
  if(skip)bins=new Map()
  const {near,radius:r}=grow(paint,batch,pale?3:4,rnd,x,z,h,true)
  if(skip){bins=saved;trees.push({x,z,skip});return}
  shade(x,z,3+4*r,2.8+4*r)
  const width=r*2.18
  walls.push({x,z,y:0,w:width,d:width,h,trunk:near})
  // Bare birch still has a collidable trunk, but no heat-blocking crown.
  trees.push({x,z,h,type:bare?5:pale?3:4})
 }
 const nearRooms=rooms.filter(r=>!r.freight&&abs(r.x)<80&&abs(r.z)<80)
 const nearWalls=walls.filter(r=>!r.freight&&abs(r.x)<80&&abs(r.z)<80)
 if(station){
  nearRooms.push({x:-27,z:36,w:9.8,d:11.64})
  nearWalls.push({x:-17,z:46,w:5.03,d:3.78})
 }
 const clear=(x,z,r)=>!nearRooms.some(b=>abs(x-b.x)<b.w*.5+r && abs(z-b.z)<b.d*.5+r)
 const core=places.filter(a=>!a.site&&!a.id.startsWith('rim-'))
 const commons=(x,z)=>{
  for(const a of core){
   const dx=abs(a.x-x),dz=abs(a.z-z),r=a.kind==='settlement'?20:a.kind==='camp'?8:3
   if(dx<r&&dz<r||r===20&&max(dx,dz)<32&&min(dx,dz)<3.8)return true
  }
  return false
 }
 // Patrol links are short. Index by 32m forest cell before planting
 // so a route through the woodland never ends in the middle of a trunk.
 const links=new Map()
 function reserve(path){
  for(let k=0;k<path.length-2;k+=2){
   const x=path[k],z=path[k+1],u=path[k+2],v=path[k+3],a=u-x,b=v-z
   const seg={x,z,a,b,inv:1/max(.001,a*a+b*b)}
   for(let i=floor((min(x,u)-7)/32);i<=floor((max(x,u)+7)/32);i++)
   for(let j=floor((min(z,v)-7)/32);j<=floor((max(z,v)+7)/32);j++){
    const key=i+j*256
    if(!links.has(key))links.set(key,[])
    links.get(key).push(seg)
   }
  }
 }
 for(const [,,path] of paths)reserve(path)
 for(const h of campSites)for(const lane of exits[h.id]||[]){
  reserve([h.x,h.z+2.6,...lane.path.flatMap(p=>[p.x,p.z])])
 }
 function onTrail(x,z,radius=.9){
  const list=links.get(floor(x/32)+floor(z/32)*256)
  if(!list)return false
  for(const l of list){
   const u=x-l.x,v=z-l.z,t=max(0,min(1,(u*l.a+v*l.b)*l.inv))
   if((u-l.a*t)**2+(v-l.b*t)**2<radius*radius)return true
  }
  return false
 }
 const blocked=(x,z,r)=>z< -31&&abs(x)<44||hypot(x+12,z-32)<4.6||nearWalls.some(b=>abs(x-b.x)<b.w*.5+r && abs(z-b.z)<b.d*.5+r)
 for(const spec of [[6.02,30.34,15,true],[-7.44,31.12,12,true],[8.69,10.97,12,true],
  [-9.74,10.15,16,true,true],[5.14,-7.7,14,true],[7.15,-11.43,10,false],
  [-10.23,-10.8,15,true],[-7.25,-34.81,17,true],[9.85,-30.53,13,false]]){
  const [x,z]=spec
  if(clear(x,z,1.21) && !blocked(x,z,.52))tree(...spec)
 }
 for(let j=0;j<500 && trees.length<65;j++){
  const x=R(-51,51),z=R(-53,53)
  if(abs(x)<4.8 || abs(z)<5 || abs(abs(x)-37)<1.3 || (abs(x)<23 && abs(z)<30) || (z< -30&&abs(x)<44))continue
  if(!clear(x,z,3) || onTrail(x,z) || blocked(x,z,1.1) || trees.some(p=>hypot(p.x-x,p.z-z)<4.8))continue
  tree(x,z,R(9,20),rnd()<.56)
 }
 // Reserve the full crown width at each landing.
 // Skipping a draw must not move the other seeded plants or tree shapes.
 const landings=nearRooms.filter(r=>r.doorX!=null&&r.doorZ===r.z&&r.doorX!==r.x)
 function onLanding(x,z,r){
  return landings.some(b=>abs(x-b.doorX-Math.sign(b.doorX-b.x)*.58)<.7+r&&abs(z-b.doorZ)<1.12+r)
 }
 function patch(x,z,n,spread){
  const bush=rnd()<.22
  for(let i=0;i<n;i++){
   const u=x+R(-spread,spread),v=z+R(-spread,spread)
   if(abs(u)<4 || !clear(u,v,.43) || blocked(u,v,.13))continue
   const k=bush && !i && abs(u)>5.5?5:floor(rnd()*5)
   const h=k===5?R(.73,1.65):R(.19,.59)*(k===4?1.36:1)
   const width=k===5?h*1.61:h*R(1.15,1.82)
   const dry=k!==5&&rnd()<.5
   const a=R(0,PI),level=R(.39,.97)
   // Clear tall brush in the firing lanes after the seeded draws. Keep low grass.
   if(k===5&&abs(u+21.9)<3.38+width*.5&&v>-31&&v< -19.5)continue
   if(freightPlot(u,v)||u>-9&&u<-4&&abs(v-21)<1.05||commons(u,v)||onLanding(u,v,width*.5))continue
   const type=['grass',dry?'bracken':'fern',dry?'bent':'grass','dock','yarrow','thorn'][k]
   const scale=Math.min(1.36,h/(k===5?.99:.44))
   town.push({type,x:u,z:v,a,w:Math.min(scale,width*1.28),h:scale*(.8+.26*level)})
  }
 }
 for(const p of trees)patch(p.x,p.z,12,1.18)
 for(let i=0;i<500;i++)patch(R(-52,52),R(-54,54),8,1.64)
 for(let i=0;i<145;i++)patch((i%2?1:-1)*R(4.22,7.94),R(-45,41),8,.92)
 for(let i=trees.length-1;i>=0;i--)if(trees[i].skip)trees.splice(i,1)
 function geometries(){
  const parts=treeGeometry(bins,wood)
  bins=new Map()
  return parts
 }
 // The model viewer needs the same seeded branch shapes as a run, but
 // never uploads village foliage or populates the terrain's shade or map.
 if(catalog)bins.clear()
 const village=new T.Group();root.add(village)
 for(const [g,m] of geometries()){
  const mesh=new T.Mesh(g,m)
  mesh.name='Dornwald • town '+(m===wood?'trunks':'foliage')
  mesh.matrixAutoUpdate=false
  clipGrove(mesh)
  village.add(mesh)
 }
 fixedBranch(village)
 // Bake a bank of tree shapes once, then stream transforms from nearby cells.
 // A shared breeze bends canopy and trunks together in world space. The
 // anchored base keeps roots and collisions still. Software mode skips tint.
 const wind={value:new T.Vector3()},treeFade={value:new T.Vector2(210,258)}
 // The band follows the actual eye every frame, including between sector
 // rebuilds. Depth and colour use the same eye even for the sun camera.
 const canopyView={value:new T.Vector4()}
 // The colour-only opening follows a point on the operative in view
 // space. Preserve lower trunks (physical cover) and every shadow depth
 // sample. Their high branches can feather to retain a readable silhouette.
 const crownFocus={value:new T.Vector4()},crownAim={value:new T.Vector4()},crownShoulder={value:0},aimPoint=new T.Vector3()
 const aimOffset=new T.Vector3(),aimTrack=new T.Vector3(),lookOffset=new T.Vector3()
 let lastOpeningTime=NaN,trackingOpening=false
 for(const material of [spray,profiles])material.defines={...material.defines,CROWN_SCREEN:1}
 wood.defines={...wood.defines,WOOD_SCREEN:1}
 for(const material of [wood,spray,profiles]){
  material.onBeforeCompile=shader=>{
   plantClimate(shader,material===wood?'wood':'crown')
   shader.uniforms.vesnaWind=wind
   shader.uniforms.treeFade=treeFade
   shader.uniforms.canopyView=canopyView
   shader.uniforms.crownFocus=crownFocus
   shader.uniforms.crownAim=crownAim
   shader.uniforms.crownShoulder=crownShoulder
   const vary=`varying vec2 groveFade;
    #if (defined(CROWN_SCREEN) || defined(WOOD_SCREEN)) && !defined(FULL_TREE_SHADOW)
     uniform vec4 crownFocus;
     uniform vec4 crownAim;
     uniform float crownShoulder;
     varying vec3 crownOffset;
     #ifdef WOOD_SCREEN
      varying float stemHeight;
     #endif
    #endif
   `
   shader.vertexShader=vary+'attribute float canopyTier; uniform vec4 canopyView;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    groveFade=vec2(-1.,0.);
    #ifdef USE_INSTANCING
     float dTree=distance(instanceMatrix[3].xz,canopyView.xy);
     groveFade=vec2(dTree,canopyTier*(1.+smoothstep(canopyView.z,canopyView.w,dTree)));
    #endif
   `)
   // A complementary pixel mask gives both meshes one opaque depth sample
   // together. There is no transparent pass, ghost layer or frame counter.
   shader.fragmentShader=vary+shoulderForegroundGLSL+'uniform vec2 treeFade;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    #ifndef FULL_TREE_SHADOW
    #if defined(CROWN_SCREEN) || defined(WOOD_SCREEN)
    if(isOrthographic && crownFocus.w>0.){
     // A clear center and broad feather preserve navigation underneath
     // the crown without flashing an entire tree out on the boundary.
     // Foreground depth remains relative to the operative/inspected point.
     float radius=crownFocus.w*(1.+.12*crownAim.w);
     float opening=(1.-smoothstep(.60*radius,radius*1.26,length(crownOffset.xy)))
         *smoothstep(.03,1.12,crownOffset.z);
     // At the close shoulder lens, keep most of the woodland around the
     // character visible; only soften leaves in the immediate body window.
     // Existing gaze/aim corridor remains independent of this local relief.
     opening=mix(opening,shoulderForeground(crownOffset),crownShoulder);
     if(crownAim.w>.001){
      vec2 axis=crownAim.xy;
      float along=clamp(dot(crownOffset.xy,axis)/max(.001,dot(axis,axis)),0.,1.);
      float width=mix(radius*1.18,radius*.90,along)*mix(1.3,1.,smoothstep(.91,1.,crownAim.w));
      float corridor=(1.-smoothstep(width*.58,width*1.14,length(crownOffset.xy-axis*along)))
          *smoothstep(.05,1.55,crownOffset.z-crownAim.z*along)*crownAim.w;
      opening=max(opening,corridor);
     }
     #ifdef WOOD_SCREEN
      // Fade only high foreground branches and stems. The grounded
      // lower trunk stays unmistakable as a solid physical obstruction.
      opening*=.70*smoothstep(2.35,5.2,stemHeight);
     #endif
     // A fixed 8x8 Bayer pattern offers 64 coverage levels, independent
     // of the LOD mask below. The feather stays screen-pixel crisp but
     // opacity changes in smaller steps; there is no animated noise.
     vec2 cell=mod(floor(gl_FragCoord.xy),8.);
     vec2 lo=mod(cell,2.),mi=mod(floor(cell*.5),2.),hi=floor(cell*.25);
     float rank=(16.*mod(2.*lo.x+3.*lo.y,4.)+4.*mod(2.*mi.x+3.*mi.y,4.)
                 +mod(2.*hi.x+3.*hi.y,4.)+.5)/64.;
     if(rank<opening)discard;
    }
    #endif
    if(groveFade.y!=0.){
     float split=abs(groveFade.y)-1.;
     float coverage=1.-smoothstep(treeFade.x,treeFade.y,groveFade.x);
     float threshold=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
     if(coverage<=fract(threshold+.43) || (groveFade.y>0. ? threshold<split : threshold>=split))discard;
    }
    #endif
   `)
   const move=T.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix',`
    #ifdef USE_INSTANCING
    // A shared, low-frequency crown bend and pools of canopy light.
    // Every LOD samples the same patch, leaving foot-level stems still.
    vec3 base=instanceMatrix[3].xyz;
    float high=smoothstep(2.7,16.,position.y);
    vec2 lean=normalize(instanceMatrix[0].xz);
    vec2 branch=mvPosition.xz-base.xz;
    // Shared exposure across a stand, with smaller variation per tree.
    // Grow wider crowns in the basin and narrower spires on the ice approach.
    float pocket=sin(dot(base.xz,vec2(.092,.063)));
    float breadth=.095*pocket+.074*lean.y+.077*stand.a-.068*stand.r;
    mvPosition.xz+=high*(lean*.83+branch*breadth);
    mvPosition.y+=high*(1.12*lean.x-.54*pocket+dot(lean.yx,branch)*.086);
    #if defined(USE_COLOR) && !defined(SOFT_BREEZE)
    float canopy=.5+.23*sin(base.x*.17+base.z*.27)+.19*sin(base.z*.21-base.x*.084);
    vec3 pigment=mix(vec3(.61,.73,.81),vec3(1.14,1.04,.79),canopy);
    vec2 off=mvPosition.xz-base.xz;
    float sunlit=clamp(.58+.48*high+.16*off.x+.091*off.y,.29,1.63);
    vColor.rgb*=mix(vec3(1.),pigment*sunlit,smoothstep(.3,2.,position.y));
    #endif
    #endif
    float sway=sin(dot(mvPosition.xz,vec2(.23,.14))-vesnaWind.x*1.73)
         +.32*sin(mvPosition.z*.8+vesnaWind.x*2.81);
    ${regionWind}
    // A weather-pruned birch still meets the timber collision rings at
    // shoulder height. The high branches lean away from Jötunheim.
    mvPosition.xz+=vec2(-2.7,.88)*stand.g*smoothstep(2.55,15.,position.y);
    if(vesnaWind.z>0.){
     #ifdef USE_INSTANCING
      vec2 rootXZ=instanceMatrix[3].xz;
     #else
      vec2 rootXZ=mvPosition.xz;
     #endif
     // Crossfade displacements. Rotating a world-space phase would make
     // distant crowns whip around as the weather changes.
     downwind=mix(downwind,${northAxisGLSL},vesnaWind.z);
     float gustPhase=dot(rootXZ,${northAxisGLSL})*.146-.898*vesnaWind.x;
     sway=mix(sway,.66*sin(2.*gustPhase+.24)+.26*sin(4.*gustPhase+mvPosition.y*.41),vesnaWind.z);
     // The canopy lags the passing gust slightly.
     gustPhase+=.18;
     float gustBend=.38+.27*sin(gustPhase)+.093*sin(gustPhase*1.83+.51);
     float crown=smoothstep(.25,17.,position.y);
     float flex=gustBend*crown+.073*sway*smoothstep(.025,.67,position.y);
     mvPosition.xz+=downwind*vesnaWind.z*flex;
     mvPosition.y-=.078*vesnaWind.z*crown*gustBend;
    }
    mvPosition.xz+=downwind*sway*vesnaWind.y*
      (.64*smoothstep(.11,16.,position.y)+.068*smoothstep(-.01,.59,position.y));
    mvPosition = modelViewMatrix`)
   shader.vertexShader=(soft?'#define SOFT_BREEZE\n':'')+'uniform vec3 vesnaWind;\n'+shader.vertexShader.replace('#include <project_vertex>',move+`
    #if (defined(CROWN_SCREEN) || defined(WOOD_SCREEN)) && !defined(FULL_TREE_SHADOW)
     crownOffset=mvPosition.xyz-crownFocus.xyz;
     #ifdef WOOD_SCREEN
      stemHeight=0.;
      #ifdef USE_INSTANCING
       // Use the original root-relative height: weather bending and
       // terrain slopes cannot accidentally erase the collision-bearing base.
       stemHeight=position.y*length(instanceMatrix[1].xyz);
      #endif
     #endif
    #endif
   `)
  }
  material.userData.treeSway=material.onBeforeCompile
 }
 const sectors=new Map(),key=(x,z)=>x+z*2048
 const ranges=[],dummy=new T.Object3D()
 function instances(g,m,level,capacity){
  const mesh=new T.InstancedMesh(g,m,capacity)
  mesh.name='Dornwald • '+level+' '+(m===wood?'trunks':m===ao?'contact':'foliage')
  mesh.count=0;mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh)
  return mesh
 }
 function bundle(level,capacity){
  if(catalog)return geometries()
  const out=geometries().map(([g,m])=>{
   // The instanced stem material is shared between both levels. A byte per
   // template vertex identifies the layer without a second shader or draw.
   if(m!==ao)g.setAttribute('canopyTier',new T.Int8BufferAttribute(
    new Int8Array(g.attributes.position.count).fill(level==='near'?1:-1),1))
   return instances(g,m,level,capacity)
  })
  ranges.push(out)
  return out
 }
 function put(parts,shadow=true){
  for(const m of parts)if((m.material!==ao||shadow&&dummy.position.y===0)&&m.count<m.instanceMatrix.count)m.setMatrixAt(m.count++,dummy.matrix)
 }
 const plants=flora(soft,wind)
 instancing=true
 const variants=[]
 for(let t=0;t<6;t++){
  const shape=grow(paint,batch,t)
  walls.trunkTable.push(shape.near)
  shade(0,0,7,7)
  const near=bundle('near',480)
  if(!catalog)for(const mesh of near)if(mesh.material!==ao){
   // Local lights retain the old caster count; the eye never processes
   // the out-of-view directional-only tail of this same instance buffer.
   let restore=0
   mesh.userData.localCount=mesh.userData.colorCount=0
   mesh.onBeforeShadow=(renderer,object,camera,shadowCamera)=>{
    restore=mesh.count
    if(!shadowCamera.isOrthographicCamera)mesh.count=mesh.userData.localCount
   }
   mesh.onAfterShadow=()=>{mesh.count=restore}
   mesh.onBeforeRender=()=>{restore=mesh.count;mesh.count=mesh.userData.colorCount}
   mesh.onAfterRender=()=>{mesh.count=restore}
  }
  // Outside the shadow volume, share the original geometry and
  // materials but submit only the visible sector. No extra shadow casters.
  const fringe=[]
  if(!catalog){
   for(const mesh of near)if(mesh.material!==ao){
    const extra=instances(mesh.geometry,mesh.material,'fringe',soft?320:480)
    extra.receiveShadow=mesh.material===wood
    fringe.push(extra)
   }
   ranges.push(fringe)
  }
  walls.trunkTable.push(shape.distant())
  shade(0,0,7,7)
  const far=bundle('far',soft?1280:1600)
  variants.push({near,far,fringe,contact:catalog?[]:far.filter(m=>m.material===ao),sunVisible:[],sunHidden:[]})
 }
 if(catalog){
  variants.plants=plants
  return variants
 }
 // The scattered woodland stream is independent of the hand-placed
 // trees in The Tor. New structures in town cannot move distant trunks.
 seed=0x0d3e342
 // One jittered point per grid square prevents impossible thickets.
 const extent=Math.ceil((1000+122)/5.1)
 const clearings=new Map(),expansion=new Map(),belt={}
 function opening(x,z,w,d){
  for(let i=floor((x-w)/32);i<=floor((x+w)/32);i++)for(let j=floor((z-d)/32);j<=floor((z+d)/32);j++){
   const id=key(i,j)
   if(!expansion.has(id))expansion.set(id,[])
   expansion.get(id).push({x,z,w,d})
  }
 }
 opening(0,-72,45,31)
 opening(-4,-108,11,7)
 opening(0,52,45,3)
 for(const c of siteClearings)opening(c.x,c.z,c.r,c.r)
 for(const site of myths)opening(site.x,site.z,site.radius+3,site.radius+3)
 const quarry=places.find(o=>o.id==='quarry')
 if(quarry)opening(quarry.x+80,quarry.z,72,70)
 for(const a of places){
  const r=a.id==='train'?29:a.site?24:a.kind==='camp'?10:0
  if(r)opening(a.x,a.z,r,r)
 }
 for(let r of rooms){
  // Retain the old clearing for the hunter’s open-air work yard.
  if(r.hunt)r={...r,...oldLodgeSite,w:10,d:8}
  if(max(abs(r.x),abs(r.z))>1000||places.some(p=>p.site&&abs(r.x-p.x)<38&&abs(r.z-p.z)<38)){opening(r.x,r.z,r.w*.5+4,r.d*.5+4);continue}
  for(let i=floor((r.x-14)/32);i<=floor((r.x+14)/32);i++)
  for(let j=floor((r.z-14)/32);j<=floor((r.z+14)/32);j++){
   if(!clearings.has(key(i,j)))clearings.set(key(i,j),[])
   clearings.get(key(i,j)).push(r)
  }
 }
 const scars=remnants(root,walls,wood.map,(x,z,r)=>{
  if(lodgeClearing(x,z,r)||onTrail(x,z,r+1)||bridgeAt(x,z,3+r,bridgeApron)||verge(x,z)<3.8+r||frozenHost(x,z)||
     dryBed(x,z)>.32||ground(x,z)<-.02||mineral(x,z)>64)return false
  for(let i=floor((x-r)/32);i<=floor((x+r)/32);i++)for(let j=floor((z-r)/32);j<=floor((z+r)/32);j++){
   const id=key(i,j)
   if(expansion.get(id)?.some(b=>abs(x-b.x)<b.w+r&&abs(z-b.z)<b.d+r))return false
   if(clearings.get(id)?.some(b=>abs(x-b.x)<b.w*.5+3.8+r&&abs(z-b.z)<b.d*.5+3.8+r))return false
  }
  return true
 })
 // Reserve the original forest seed sequence before growing the outer belt.
 // One packed transform per tree also feeds the collision index and Muninn’s map.
 function plant(x,z){
  const id=key(floor(x/32),floor(z/32))
  if(abs(x)<49&&abs(z)<51)return
  const road=verge(x,z)
  const edge=(abs(x)>=1062||abs(z)>=907.5)
  // Always consume the old RNG sequence in the inner 2 km. Apply the new
  // safety buffers only after choosing the old tree's transform.
  if(edge&&max(abs(x),abs(z))<=extent*5.1+1.8){
   const i=max(-4,min(4,Math.round(x/236))),j=max(-5,min(5,Math.round(z/165)))
   const lane=j?abs(z-roadZ(x,j)):min(abs(z-roadZ(x,-1)),abs(z-roadZ(x,1)))
   if(min(abs(x-roadX(z,i)),lane)<4.37)return
  }else if(road<4.37)return
  if(commons(x,z)||rnd()<.083)return
  if(clearings.get(id)?.some(b=>abs(x-b.x)<b.w*.5+3.8&&abs(z-b.z)<b.d*.5+3.8))return
  const mature=R(.69,1.31),a=R(-PI,PI),draw=rnd(),y=ground(x,z)
  if(lodgeClearing(x,z,.5)||road<4.37||y<-.024||mineral(x,z)>64||onTrail(x,z)||bridgeAt(x,z,3,bridgeApron)||frozenHost(x,z)||dryBed(x,z)>.4)return
  if(expansion.get(id)?.some(b=>abs(x-b.x)<b.w&&abs(z-b.z)<b.d))return
  biome(x,z,belt)
  if(scars.seed(x,z,y,belt,draw,a,mature))return
  // Woods trade places in belts instead of a uniform species lottery.
  // Wide, grazed valleys break up the canopy, with isolated orchard trees.
  const open=meadow(x,z)/255
  if(open>.06&&abs(sin(x*71.7+z*4.26))<min(.998,open*1.25))return
  const grove=sin(.023*x-.017*z)+.63*cos(z*.055+x*.03)+min(y,27)*.032
  let type=grove>.53?floor(draw*3):draw<.53?4:draw<.89?3:5
  if(draw>.921)type=5
  if(open>.36)type=4
  let size=mature*(open>.36?.66:grove<.53?.96:1.04)
  if(belt.mid<1){
   const {n,e,s,w,r}=belt
   const scar=smooth(615,836,r)*Math.sqrt(s)
   const ice=smooth(738,1010,r)*n,heath=smooth(665,1050,r)*e
   // A scattered belt of bleached survivors precedes the fallen trunks.
   // Separate continuous survival probability from the species choice.
   const survive=1-ice-heath-s*smooth(.48,.89,scar)
   const roll=Math.abs(sin(x*37.27+z*93.7)*809.21)%1
   if(roll>=survive)return
   const mix=Math.abs(sin(x*16.36-z*56.1)*199.23)%1
   if(mix<n)type=draw<.69?0:draw<.92?2:5
   else if(mix<n+e)type=draw<.72?3:draw<.91?5:1
   else if(mix<n+e+s)type=draw<.55+scar*.45?5:2
   else if(mix<n+e+s+w)type=draw<.68?4:draw<.97?3:5
   size*=1-.48*heath-.34*ice-.39*scar+.18*w
  }
  canopyShade(x,z,size)
  if(!sectors.has(id))sectors.set(id,[])
  sectors.get(id).push(x,z,y,size,a,type)
 }
 // The v190 woodland ran on a single RNG. Reserve the old head of each
 // 5.1 m planting strip next to the Tor, so moving an outpost a kilometre
 // west cannot move the first tree you see on leaving the south gate.
 const torSeeds=[
  -725196367,151389388,-9789746,261063703,-80120379,169745262,3151727498,305596928,1930698557,
  787144557,-367505320,382933893,2571809466,647964507,1378456576,1436026140,1341078553,1625394525,
  46920049,2329279402,1723321822,274602947,2746832052,244136600,193318233,441143648,3047729493,
  830230398,945504025,942914130,208000672,143622052,2212337509,3039755,2150726051,25975081,
  -556601062,-825200678,230738835,2323944424,-269784992,2075555590,-738644189,1674771401,306844553
 ]
 for(let i=-extent;i<=extent;i++)for(let j=-extent;j<=extent;j++){
  if(abs(i)<=22&&j===-31)seed=torSeeds[i+22]
  plant(i*5.1+R(-1.8,1.8),j*5.1+R(-1.8,1.8))
 }
 const end=ceil((LIMIT+122)/6.45)
 for(let i=-end;i<=end;i++)for(let j=-end;j<=end;j++){
  if(max(abs(i),abs(j))*6.45<extent*5.1+4.7)continue
  plant(i*6.45+R(-2.23,2.23),j*6.45+R(-2.23,2.23))
 }
 // Exclude bunk floors and the open flap after the seeded plant draws.
 // Do not add these to the tree clearings or the physical wall registry.
 const pitches=hideouts.flatMap((h,i)=>h.type==='zealot'?[]:
  patrolPitches(i).map(p=>({x:h.x+p.x,z:h.z+p.z,w:4.9,d:5.2})))
 const cover=groundCover(root,plants,rooms.concat(pitches),walls,town)
 // Vertical spans must follow the hills. A single mean altitude clips
 // treetops on the ridge and retains low valley trees behind the eye.
 const sectorBounds=new Map()
 for(const [cell,list] of sectors){
  let bottom=Infinity,top=-Infinity
  for(let i=0;i<list.length;i+=6){
   bottom=min(bottom,list[i+2]-2);top=max(top,list[i+2]+23*list[i+3])
  }
  sectors.set(cell,new Float32Array(list))
  sectorBounds.set(cell,{y:(bottom+top)*.5,r:hypot(35,(top-bottom)*.5)})
 }
 walls.trees=sectors
 surveyTrees((left,right,top,bottom,draw)=>{
  for(let i=floor(left/32);i<=floor(right/32);i++)for(let j=floor(top/32);j<=floor(bottom/32);j++){
   const set=sectors.get(key(i,j))
   if(!set)continue
   for(let a=0;a<set.length;a+=6){
    const u=set[a],v=set[a+1]
    if(u>=left&&u<=right&&v>=top&&v<=bottom)draw(u,v,set[a+3])
   }
  }
 })
 // Test a vertical cylinder rather than the much wider sphere around
 // the whole tree. Include the upper bend, gust and cached eye movement.
 function inView(u,h,v,size,margin){
  const r=8.2*size+3.35+margin,ry=11.5*size,y=h+10.5*size
  for(const plane of planes.planes){
   const n=plane.normal
   const support=r*Math.sqrt(max(0,1-n.y*n.y))+ry*abs(n.y)
   if(n.x*u+n.y*y+n.z*v+plane.constant < -support)return false
  }
  return true
 }
 const planes=new T.Frustum(),view=new T.Matrix4(),axis=new T.Quaternion(),bounds=new T.Sphere()
 const sunVolume=sunCasterVolume(),lastKey=new T.Vector3(),lastPan=new T.Vector2(),lastSunCenter=new T.Vector3()
 let lastSunExtent=SUN_EXTENT
 let lastOverhead=false
 let oldX=Infinity,oldY=Infinity,oldZ=Infinity,lastFov=0,lastLift=0,lastAspect=0,lastFar=0,lastClose=0
 function update(x,z,day,cam,fog,t,rain,gust=0,pale=0,skyKey,coverage){
  wind.value.set(t,.068+.25*gust+.16*rain,pale)
  spray.color.setScalar(.07+.61*day);profiles.color.copy(spray.color)
  const anchor=cam.userData?.operatingPoint
  if(cam.isOrthographicCamera&&anchor){
   // Wide panorama framing shifts the projection upwards; the span,
   // not the displaced top coordinate, controls the cutaway size.
   const halfSpan=(cam.top-cam.bottom)*.5
   crownFocus.value.set(anchor.x,anchor.y,anchor.z,1).applyMatrix4(cam.matrixWorldInverse)
   crownFocus.value.w=canopyOpeningRadius(halfSpan)
   crownShoulder.value=T.MathUtils.clamp(cam.userData.shoulderWeight||0,0,1)
   const target=cam.userData.foliageAim??cam.userData.aimOpening
   const look=cam.userData.foliageLook
   const aimAmount=T.MathUtils.clamp(target?.w??0,0,1)
   const lookAmount=look?.w>.001?1:0
   if(aimAmount>.001||lookAmount){
    // Resolve each relative endpoint in world space. Blend the relaxed
    // gaze corridor and focused cursor corridor before easing their length.
    // A camera rotation cannot create a second trailing opening.
    function relativeOffset(target,out,looking=false){
     out.set(target.x-anchor.x,target.y-anchor.y,target.z-anchor.z)
     aimPoint.copy(anchor).add(out).applyMatrix4(cam.matrixWorldInverse)
     aimPoint.x-=crownFocus.value.x;aimPoint.y-=crownFocus.value.y;aimPoint.z-=crownFocus.value.z
     const pointerSpan=hypot(aimPoint.x,aimPoint.y)
     extendCanopyAim(aimPoint,halfSpan,looking)
     out.multiplyScalar(pointerSpan>.001?hypot(aimPoint.x,aimPoint.y)/pointerSpan:0)
    }
    if(aimAmount>.001)relativeOffset(target,aimOffset)
    else aimOffset.set(0,0,0)
    if(lookAmount){
     relativeOffset(look,lookOffset,true)
     aimOffset.lerp(lookOffset,1-aimAmount)
    }
    // Easing the extended endpoint through zero avoids an abrupt flip
    // when the operative turns around or releases aim while walking.
    const dt=t-lastOpeningTime
    if(!trackingOpening||!(dt>=0&&dt<.25))aimTrack.copy(aimOffset)
    else aimTrack.lerp(aimOffset,1-Math.exp(-dt*14))
    lastOpeningTime=t;trackingOpening=true
    aimPoint.copy(anchor).add(aimTrack).applyMatrix4(cam.matrixWorldInverse)
    aimPoint.x-=crownFocus.value.x;aimPoint.y-=crownFocus.value.y;aimPoint.z-=crownFocus.value.z
    const projectedSpan=hypot(aimPoint.x,aimPoint.y)
    if(projectedSpan>canopyAimReach)aimPoint.multiplyScalar(canopyAimReach/projectedSpan)
    crownAim.value.set(aimPoint.x,aimPoint.y,aimPoint.z,aimAmount+(1-aimAmount)*lookAmount*.91)
   }else{crownAim.value.w=0;trackingOpening=false}
  }else{crownFocus.value.w=crownAim.value.w=crownShoulder.value=0;trackingOpening=false}
  const zoom=min(1,max(0,cam.position.opticZoom||0))
  // Keep the original fog/LOD budget in first person. The overhead orbit's
  // translation is not the visual horizon; its explicit radial envelope
  // is derived from the intended scenic frustum around the operative.
  const reach=cam.userData?.fieldLandscapeReach??(cam.far||384)
  const fogReach=2.2/fog*(cam.userData?.fieldFogRangeScale??1)
  const limit=min(258+zoom*(soft?167:239),fogReach,reach-8)
  const far=ceil(limit/8)*8
  treeFade.value.set(max(0,limit-min(48,limit*.22)),limit)
  const shadowRange=soft?32:40
  const hasSun=!!skyKey&&skyKey.lengthSq()>.5
  const shadowCenter=coverage?.center??anchor??cam.position,shadowExtent=coverage?.extent??SUN_EXTENT
  const sunSearch=sunCasterReach(shadowExtent)+hypot(shadowCenter.x-x,shadowCenter.z-z)
  const search=hasSun?max(far,sunSearch):far
  // Reserve three metres at either edge: the packed list can lag the
  // current camera by up to two metres per axis. Do not quantize zoom.
  const outer=(soft?50:68)+zoom*(soft?40:64)
  const inner=outer-(soft?14:20)*(1+zoom*.65)
  canopyView.value.set(x,z,inner,outer)
  const close=(inner+outer)*.5
  const nearEnd=outer+3,farStart=inner-3
  const villageRange=max(155,far+48)
  village.visible=abs(x)<villageRange&&abs(z)<villageRange
  // Use a narrower safety margin and refresh more often under magnification.
  // The zoom cone reaches several hundred metres, so discard entire 32 m
  // sectors first. No new trees, colliders or instances are built on zoom.
  // The overhead camera pans and zooms continuously. Use a conservative
  // view margin and an aperture/orbit deadband rather than rebuilding
  // packed instance lists on each tiny eased zoom step.
  const overhead=!!cam.isOrthographicCamera,pan=cam.userData?.panOffset
  const turn=overhead?.29:zoom>.45?.062:.18
  const aperture=overhead?cam.top-cam.bottom:cam.fov,lift=overhead?(cam.top+cam.bottom)*.5-crownFocus.value.y:0
  if(abs(oldX-x)<2&&abs(oldY-cam.position.y)<2&&abs(oldZ-z)<2&&lastFar===far&&lastClose===close&&lastAspect===cam.aspect&&lastOverhead===overhead&&(!overhead||!pan||lastPan.distanceToSquared(pan)<4)&&
    (!hasSun?lastKey.lengthSq()===0:lastKey.distanceToSquared(skyKey)<.000625&&lastSunExtent===shadowExtent&&lastSunCenter.distanceToSquared(shadowCenter)<4)&&
    abs(lastLift-lift)<1.65&&abs(lastFov-aperture)<(overhead?.85:zoom>.45?.79:2)&&abs(axis.dot(cam.quaternion))>(overhead?.989:zoom>.45?.99982:.99756))return
  const treeView=walls.treeView??={}
  treeView.x=x;treeView.z=z;treeView.close=close;treeView.far=far;treeView.fadeStart=treeFade.value.x;treeView.fadeEnd=treeFade.value.y
  oldX=x;oldY=cam.position.y;oldZ=z;lastAspect=cam.aspect;lastFov=aperture;lastLift=lift;lastFar=far;lastClose=close;axis.copy(cam.quaternion);lastOverhead=overhead
  if(pan)lastPan.copy(pan);else lastPan.set(0,0)
  if(hasSun){lastKey.copy(skyKey);lastSunCenter.copy(shadowCenter);lastSunExtent=shadowExtent;sunVolume.set(shadowCenter,skyKey,shadowExtent)}else lastKey.set(0,0,0)
  cam.updateMatrixWorld()
  planes.setFromProjectionMatrix(view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  cover(x,z,planes,turn)
  scars.update(x,z,planes,far,turn)
  for(const group of ranges)for(const mesh of group)mesh.count=0
  for(const part of variants){part.sunVisible.length=part.sunHidden.length=0}
  for(let i=floor((x-search)/32);i<=floor((x+search)/32);i++)for(let j=floor((z-search)/32);j<=floor((z+search)/32);j++){
   const id=key(i,j),set=sectors.get(id)
   if(!set)continue
   const cx=i*32+16,cz=j*32+16,dist=hypot(cx-x,cz-z)
   if(dist>search+23)continue
   // The camera cone does not limit directional shadows. Reject sectors
   // only if they can affect neither the eye nor the light volume.
   const span=sectorBounds.get(id)
   const sunSector=hasSun&&dist<=sunSearch+23&&sunVolume.sphere(cx,span.y,cz,span.r)
   if(dist>shadowRange+23&&!sunSector){
    if(dist>far+23)continue
    bounds.center.set(cx,span.y,cz)
    bounds.radius=span.r+turn*(dist+23)
    if(!planes.intersectsSphere(bounds))continue
   }
   for(let k=0;k<set.length;k+=6){
    const u=set[k],v=set[k+1],h=set[k+2],size=set[k+3],d=(u-x)**2+(v-z)**2
    const local=d<=shadowRange*shadowRange
    const casts=local||(sunSector&&sunVolume.tree(u,h,v,size))
    const visible=d<=far*far&&(local||inView(u,h,v,size,turn*Math.sqrt(d)))
    if(!casts&&!visible)continue
    dummy.position.set(u,h,v);dummy.rotation.y=set[k+4];dummy.scale.setScalar(size)
    const part=variants[set[k+5]]
    dummy.updateMatrix()
    // The caster batch remains a stable full crown even past the visual LOD.
    // Its colour shader still fades at the original view-based distances.
    if(local)put(part.near)
    else if(casts)(visible&&d<nearEnd*nearEnd?part.sunVisible:part.sunHidden).push(u,h,v,size,set[k+4])
    else if(visible&&d<nearEnd*nearEnd)put(part.fringe)
    if(visible&&d>farStart*farStart)put(part.far,!local&&d<125*125)
    else if(visible&&!local&&dummy.position.y===0)put(part.contact)
   }
  }
  let dropped=0,totalCasters=0
  function append(part,list){
   const marker=part.near.find(m=>m.material!==ao)
   for(let i=0;i<list.length;i+=5){
    dummy.position.set(list[i],list[i+1],list[i+2]);dummy.scale.setScalar(list[i+3]);dummy.rotation.y=list[i+4]
    dummy.updateMatrix()
    if(marker&&marker.count>=marker.instanceMatrix.count)dropped++
    put(part.near,false)
   }
  }
  for(const part of variants){
   for(const mesh of part.near)if(mesh.material!==ao)mesh.userData.localCount=mesh.count
   append(part,part.sunVisible)
   for(const mesh of part.near)if(mesh.material!==ao)mesh.userData.colorCount=mesh.count
   append(part,part.sunHidden)
   totalCasters+=part.near.find(m=>m.material!==ao)?.count||0
  }
  treeView.shadowDropped=dropped;treeView.shadowCasters=totalCasters;treeView.shadowExtent=shadowExtent
  for(const group of ranges)for(const m of group){
   m.visible=m.count>0
   if(m.visible){
    m.instanceMatrix.clearUpdateRanges()
    m.instanceMatrix.addUpdateRange(0,m.count*16)
    m.instanceMatrix.needsUpdate=true
    if(m.instanceColor){
     m.instanceColor.clearUpdateRanges()
     m.instanceColor.addUpdateRange(0,m.count*3)
     m.instanceColor.needsUpdate=true
    }
   }
  }
 }
 return {root,update,plants,townTrees:trees}
}
