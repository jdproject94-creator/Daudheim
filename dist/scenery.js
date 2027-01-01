import * as T from './lib/three.module.min.js'
import {brush} from './pigment.js'

// Tiles are addressed in the fragment stage. Folding UVs at vertices would
// stretch one texel across any wall wider than the original repeating map.
export function propAtlas(surfaces){
 const canvas=document.createElement('canvas'),tiles=new Map()
 const size=128,cols=Math.ceil(Math.sqrt(surfaces.length))
 canvas.width=canvas.height=cols*size
 const ctx=canvas.getContext('2d')
 ctx.imageSmoothingEnabled=false;ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
 surfaces.forEach((m,i)=>{
  tiles.set(m,i)
  if(m.map)ctx.drawImage(m.map.image,i%cols*size,(cols-1-Math.floor(i/cols))*size,size,size)
 })
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.magFilter=map.minFilter=T.NearestFilter;map.generateMipmaps=false
 const material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,flatShading:true})
 material.name='Tor • shared prop atlas'
 material.customProgramCacheKey=()=>'tor-atlas-'+cols
 material.onBeforeCompile=sh=>{
  const varying='varying vec2 vTile;\n'
  sh.vertexShader=varying+'attribute float plate;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vTile=vec2(mod(plate,${cols}.),floor(plate/${cols}.));
   #ifdef USE_INSTANCING
    vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vec2 extent=abs(normal.x)>.5?span.zy:(abs(normal.y)>.5?span.xz:span.xy);
    vMapUv=vMapUv*extent*tileUv.z+tileUv.xy;
    vColor.rgb*=.68+.32*clamp((instanceMatrix*vec4(position,1.)).y/.8,0.,1.);
   #endif`)
  sh.vertexShader='#ifdef USE_INSTANCING\nattribute vec3 tileUv;\n#endif\n'+sh.vertexShader
  sh.fragmentShader=varying+sh.fragmentShader.replace('#include <map_fragment>',`
   vec2 texel=floor(fract(vMapUv)*${size}.)+.5;
   diffuseColor*=texture2D(map,(vTile+texel/${size}.)/${cols}.);`)
 }
 return {tiles,material:brush(material)}
}

// Also support the map preview and simulation's planar camera positions.
function horizontalDistanceSquared(box,p){
 const dx=Math.max(0,box.min.x-p.x,p.x-box.max.x),dz=Math.max(0,box.min.z-p.z,p.z-box.max.z)
 return dx*dx+dz*dz
}

// Immutable source indices also drive recognition, rain cover and shadow
// proxies. Only the visible index prefix is submitted to the GPU. No vertex
// buffer is copied and a stationary view does not dirty the index buffer.
export function sceneryGrid(){
 const draws=[],frustum=new T.Frustum(),view=new T.Matrix4(),p=new T.Vector3()
 function add(mesh,indoorCount=null){
  const g=mesh.geometry,attr=g.attributes.position,idx=g.index.array
  if(mesh.material.transparent||(g.boundingSphere.radius<14&&!mesh.material.userData.gridCull))return false
  const cells=new Map()
  for(let i=0;i<idx.length;i+=3){
   const a=idx[i],b=idx[i+1],c=idx[i+2]
   const x=attr.getX(a)+attr.getX(b)+attr.getX(c),z=attr.getZ(a)+attr.getZ(b)+attr.getZ(c)
   // Bin by centroid on an 8 m grid, bound by all three vertices so
   // a long wall crossing a cell boundary never disappears at the edge.
   const k=Math.floor(x/24)+2048*Math.floor(z/24)
   let cell=cells.get(k)
   if(!cell)cells.set(k,cell={box:new T.Box3(),indices:[],visible:true})
   cell.indices.push(a,b,c)
   for(let j=0;j<3;j++)cell.box.expandByPoint(p.fromBufferAttribute(attr,idx[i+j]))
  }
  const groups=Array.from(cells.values())
  for(const cell of groups){
   cell.indices=new idx.constructor(cell.indices)
   cell.box.translate(mesh.parent.position).expandByScalar(.35)
  }
  g.userData.offlineIndex=idx.slice()
  g.index.setUsage(T.DynamicDrawUsage)
  draws.push({groups,mesh,indoorCount,inside:false})
  return true
 }
 function update(cam,camera,inside,fog){
  if(camera){
   camera.updateMatrixWorld()
   frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  }
  const reach=camera?.userData?.fieldLandscapeReach??camera?.far??Infinity
  const fogReach=2.25/(fog||.011)*(camera?.userData?.fieldFogRangeScale??1)
  const reachSq=Math.min(reach,fogReach)**2
  for(const draw of draws){
   const {mesh,groups,indoorCount}=draw
   if(!mesh.parent.visible)continue
   const g=mesh.geometry,index=g.index
   const shelter=inside&&indoorCount!==null
   let changed=draw.inside!==shelter
   draw.inside=shelter
   if(shelter){
    if(!changed)continue
    index.array.set(g.userData.offlineIndex.subarray(0,indoorCount));g.setDrawRange(0,indoorCount)
   }else{
    for(const cell of groups){
     const d2=cam?horizontalDistanceSquared(cell.box,cam):0
     // Alpha-cutout fences cast their own shadows. Opaque walls use
     // independent, simplified occluders that need no offscreen margin.
     const visible=d2<reachSq&&(!camera||mesh.material.alphaTest>0&&d2<32*32||frustum.intersectsBox(cell.box))
     if(visible!==cell.visible){changed=true;cell.visible=visible}
    }
    if(!changed)continue
    let count=0
    for(const cell of groups)if(cell.visible){
     index.array.set(cell.indices,count)
     count+=cell.indices.length
    }
    g.setDrawRange(0,count)
   }
   index.clearUpdateRanges()
   if(g.drawRange.count){index.addUpdateRange(0,g.drawRange.count);index.needsUpdate=true}
  }
 }
 return {add,update}
}

// One unit solid shared by differently oriented stock, cases and rubble.
// Offsets, tint and wood grain scale are properties of the instance.
export function repeatedProps(material){
 const batches=new Map(),color=new T.Color(),small=[],rocks=[]
 function block(role,p,U,Y,Z,col,tile,density,rand){
  const key=role==='stakes'?role+'_'+Math.floor((p.x+32)/64)+'_'+Math.floor((p.z+32)/64):role
  let b=batches.get(key)
  if(!b)batches.set(key,b={role,matrices:[],colors:[],tiles:[],uv:[]})
  const matrix=new T.Matrix4().makeBasis(U,Y,Z).setPosition(p)
  if(matrix.determinant()<0)matrix.scale(new T.Vector3(-1,1,1))
  b.matrices.push(matrix);b.colors.push(col);b.tiles.push(tile)
  b.uv.push(density?rand():0,density?rand():0,density||1)
  // The old six authored quads each consumed a pair of random UV offsets.
  if(density)for(let i=0;i<10;i++)rand()
 }
 // A single faceted silhouette for the little loose stones in the verge.
 // The large, uniquely fractured cliff faces stay in the masonry batches.
 function pebble(x,z,d){rocks.push(x,z,d)}
 function flushRocks(root){
  const ring=[[-1,-.15,0],[0,.04,1],[1,.05,0],[0,-.13,-.8]],p=[],c=[]
  for(let i=0;i<4;i++){
   p.push(...ring[i],...ring[(i+1)%4],0,.39,0)
   color.set(i===1?0x7d7667:0x50493d)
   for(let j=0;j<3;j++)c.push(color.r,color.g,color.b)
  }
  const g=new T.BufferGeometry(),n=rocks.length/3
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(24),2))
  g.setAttribute('plate',new T.InstancedBufferAttribute(new Uint8Array(n),1))
  g.setAttribute('tileUv',new T.InstancedBufferAttribute(new Float32Array(n*3),3))
  g.computeVertexNormals()
  const mesh=new T.InstancedMesh(g,material,n),m=new T.Matrix4()
  for(let i=0;i<n;i++){
   const d=rocks[3*i+2]
   mesh.setMatrixAt(i,m.makeScale(d,d,d).setPosition(rocks[3*i],0,rocks[3*i+1]))
  }
  mesh.name='Village • rocks';mesh.matrixAutoUpdate=false
  mesh.computeBoundingBox();root.add(mesh)
  small.push({mesh,box:mesh.boundingBox,limit:34})
  rocks.length=0
 }
 function flush(root){
  if(rocks.length)flushRocks(root)
  for(const b of batches.values()){
   const g=new T.BoxGeometry()
   g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3))
   g.setAttribute('plate',new T.InstancedBufferAttribute(new Uint8Array(b.tiles),1))
   g.setAttribute('tileUv',new T.InstancedBufferAttribute(new Float32Array(b.uv),3))
   const mesh=new T.InstancedMesh(g,material,b.matrices.length)
   for(let i=0;i<b.matrices.length;i++){
    mesh.setMatrixAt(i,b.matrices[i])
    mesh.setColorAt(i,color.set(b.colors[i]))
   }
   mesh.name='Village • '+b.role
   mesh.userData.staticProps=true
   mesh.matrixAutoUpdate=false
   mesh.computeBoundingSphere();mesh.computeBoundingBox()
   const limit=b.role==='debris'?64:b.role==='crates'?132:174
   small.push({mesh,box:mesh.boundingBox.clone().translate(root.position),limit})
   root.add(mesh)
  }
  batches.clear()
 }
 function update(cam,inside,fog){
  const far=2.25/(fog||.011),zoom=1+3*(cam?.opticZoom||0)
  for(const {mesh,box,limit} of small)
   mesh.visible=!inside&&(!cam||horizontalDistanceSquared(box,cam)<Math.min(limit*zoom,far)**2)
 }
 return {block,pebble,flush,update}
}

// CPU-only non-duplicated corners for gameplay tests, independent of render
// visibility. Static prop transforms are baked once per site, never per frame.
const baked=new WeakMap()
export function sceneryGeometry(mesh){
 if(!mesh.userData.staticProps)return mesh.geometry
 if(baked.has(mesh))return baked.get(mesh)
 const g=new T.BufferGeometry(),m=new T.Matrix4(),v=new T.Vector3()
 const base=mesh.geometry,corners=[],local=[],unique=new Map()
 for(const id of base.index.array){
  v.fromBufferAttribute(base.attributes.position,id)
  const key=(v.x>0?1:0)+(v.y>0?2:0)+(v.z>0?4:0)
  if(!unique.has(key)){unique.set(key,corners.length);corners.push(id)}
  local.push(unique.get(key))
 }
 const pos=new Float32Array(mesh.count*corners.length*3),index=[]
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,m)
  const first=i*corners.length
  for(let j=0;j<corners.length;j++)v.fromBufferAttribute(base.attributes.position,corners[j]).applyMatrix4(m).toArray(pos,(first+j)*3)
  for(const j of local)index.push(first+j)
 }
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setIndex(index);g.computeBoundingBox()
 baked.set(mesh,g)
 return g
}

// Fixed additive lamp glows share a texture. Keep them in small districts so
// the renderer can still reject lights behind the camera. The rotating red
// beacon, actual light sources and other transparent effects stay separate.
export function batchHalos(root,sprites){
 const districts=new Map()
 for(const sprite of sprites){
  if(sprite.parent!==root)continue
  const {x,z}=sprite.position,key=Math.floor(x/32)+':'+Math.floor(z/32)
  if(!districts.has(key))districts.set(key,[])
  districts.get(key).push(sprite)
 }
 let material
 for(const group of districts.values()){
  if(group.length<2)continue
  if(!material){
   material=new T.MeshBasicMaterial({map:group[0].material.map,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
   material.customProgramCacheKey=()=>'lamp-billboard'
   material.onBeforeCompile=shader=>{
    const varying='varying float glow;\n'
    shader.vertexShader=varying+'attribute float strength;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     glow=strength;
     vec4 mvPosition=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
     mvPosition.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
     gl_Position=projectionMatrix*mvPosition;`)
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <opaque_fragment>',`
     diffuseColor.a*=glow;
     #include <opaque_fragment>`)
   }
  }
  const geo=new T.PlaneGeometry(1,1),mesh=new T.InstancedMesh(geo,material,group.length)
  const alpha=new T.InstancedBufferAttribute(new Float32Array(group.length),1)
  geo.setAttribute('strength',alpha)
  mesh.name='Village • lamp glows'
  for(let i=0;i<group.length;i++){
   const s=group[i]
   s.updateMatrix()
   mesh.setMatrixAt(i,s.matrix);mesh.setColorAt(i,s.material.color)
   alpha.setX(i,s.material.opacity)
   root.remove(s)
  }
  root.add(mesh)
 }
}
