import {colors} from './lineage.js'
import * as T from './lib/three.module.min.js'
// Pupil plane is y=0. A single set of landmarks registers the two sheets.
// Dimensions in mm until upload, in metres in the rest of the rig.
// Shared scalp contours [height, width radius, depth radius, centre Z].
export const dome=[[14.49,98,107,-1],[46,98,108,-3],[75,92,103,-5],[100,78,89,-7],[119,56,64,-9],[130,29,35,-10],[134,0,0,-10]]
const sections=[[-124,20,37,44],[-114,43,55,36],[-98,60,76,20],[-77,72,87,11],[-66,77,92,8],[-51,83,96,6],[-42,87,99,4],[-31,92,101,3],[-14.49,97,103,1],[0,97,104,0],...dome]
const meshBank=new Map(),mask=new T.Texture()
const mats=colors.map(color=>{
const mat=new T.MeshLambertMaterial({vertexColors:true,color:0xbf967c,side:T.DoubleSide})
// Mix facet and area-weighted normals along the mandibular curve.
// Above the mouth the planes stay sharp, including the eye socket seam.
mat.onBeforeCompile=shader=>{
 shader.uniforms.groomMask={value:mask}
 shader.uniforms.groomTint={value:new T.Color(color).multiplyScalar(1.41)}
 shader.vertexShader='attribute vec2 groomingUV; varying vec2 vGroom; varying float jawBlend;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vGroom=groomingUV;
   jawBlend=.72*smoothstep(.08,.117,-position.y)*(1.-smoothstep(.125,.15,-position.y));`)
 shader.fragmentShader='uniform sampler2D groomMask; uniform vec3 groomTint; varying vec2 vGroom; varying float jawBlend;\n'+shader.fragmentShader.replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   vec3 plane=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
   normal=normalize(mix(plane,normal,jawBlend));`).replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 strand=texture2D(groomMask,vGroom).rg;
   diffuseColor.rgb=mix(diffuseColor.rgb,groomTint*strand.r,strand.g);`)
}
mat.customProgramCacheKey=()=> 'dossier69'
return mat
})
let pending
function load(url){
 return new Promise((resolve,reject)=>{
  const image=new Image()
  image.onload=()=>resolve(image)
  image.onerror=()=>reject(Error('Missing '+url))
  image.src=url
 })
}
export function atlas(){
 if(typeof Image==='undefined')return
 return pending??=Promise.all([load('visage68.webp'),load('whiskers69.png')]).then(([skin,detail])=>{
  const tex=new T.Texture(skin)
  tex.colorSpace=T.SRGBColorSpace
  mask.image=detail
  for(const t of [tex,mask]){
   t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true
  }
  for(const mat of mats){mat.map=tex;mat.color.setScalar(1.04);mat.needsUpdate=true}
 }).catch(e=>{pending=null;throw e})
}
export function skull(p,asleep=false){
 const eye=asleep?7:p.eyes,beard=p.gender?0:p.beard||0
 const key=p.face+7*p.gender+14*eye+112*beard
 if(!meshBank.has(key)){
  const grooming=[],xyz=[],uv=[],shade=[],idx=[],female=p.gender
  function add(x,y,z,light,back=false,strip=false,u=0,vv=0){
   xyz.push(x*.001,y*.001,z*.001)
   grooming.push((u+.5)/2048,1-(vv+.5)/192)
   shade.push(light,light,light)
   const v=strip?492+(eye*2+female)*24:120+240*female
   uv.push((96+p.face*192+(back?90:x*24/29))/1344,1-(v-(back?0:strip?Math.max(-11.43,Math.min(11.43,y*24/29)):y*24/29))/864)
  }
  function loft(rows,angles,build){
   const start=xyz.length/3,n=angles.length
   rows.forEach((row,i)=>angles.forEach((a,j)=>{
    build(row,a*Math.PI/180,i)
    const v=start+i*n+j
    if(i&&j)idx.push(v-n-1,v-n,v-1,v-1,v-n,v)
   }))
  }
  const ring=[-90,-65,-48,-35,-22,-11,-5,0,5,11,22,35,48,65,90,118,150,180,210,242,270]
  const rim=[]
  function region(rows,strip=false){
   for(const side of [ring.slice(0,15),ring.slice(14)])loft(rows,side,([y,w,d,cz,i],a)=>{
   const x=w*Math.sin(a)*(female?.956-.041*Math.min(1,Math.max(0,(-y-20)/64)):1),r=Math.abs(x),front=Math.cos(a)
   let z=cz+d*front
   if(front>0){
    z+=Math.max(0,1-r/22)*[0,0,0,0,1,6,21,18,12,6,1,0,0,0,0,0,0][i]*(female?.8:1)
    z+=Math.max(0,1-Math.abs(r-39)/29)*(i===9?-2.2:i===10?2:i===8?2:0)
    z+=Math.max(0,1-r/46)*(i===3?4:i===4?3:i===2?2:0)
   }
   // Lift the jaw angle below the ear. Keep the chin centred and the
   // lower rim of the mandible continuous with the throat.
   const rise=i<4?[9,8,6,4][i]*(1-Math.max(0,front)**2):0
   const back=side[0]===90
   let u=0,v=0
   if(!strip&&!back){
    if(i>=10){
     u=(p.face+7*female)*128+64+Math.max(-63,Math.min(62,x*24/29))
     v=128+Math.max(0,46-y*24/29)
    }else if(beard){
     u=beard*256+128+a*73
     v=-y-14
    }
   }
   if(i===0&&(!back||a>Math.PI/2&&a<Math.PI*1.5))rim.push(xyz.length/3)
   add(x,y+rise,z,1,back,strip,u,v)
   // Grow the chin from its own contours. Skin and stubble share
   // these vertices, so nothing can drift off the cheek in profile.
   if(i<5&&beard>1){
    const f=Math.max(0,front),n=xyz.length
    const goatee=beard===4||beard===5
    const size=[0,0,5,20,6,10,24,37][beard]*.001*(goatee?f**4:Math.max(0,Math.min(1,1+front*2)))
    xyz[n-3]+=size*Math.sin(a)*[.78,.62,.39,.12,0][i]
    xyz[n-2]-=size*[1,.80,.32,0,0][i]*(.63+.37*f*f)
    xyz[n-1]+=size*f*[.46,.52,.29,.035,.045][i]
   }
  })}
  const rows=sections.map((r,i)=>[...r,i])
  region(rows.slice(0,9))
  region(rows.slice(8,11),true)
  region(rows.slice(10))
  // Outer helix, inset concha and lobe on one tilted oval per ear.
  for(const s of [-1,1])loft([[.78,-13,.8],[1,0,.79],[.84,10,.99],[.58,9,.84],[.4,5,.52],[0,6,.64]],
   [0,40,80,120,160,200,240,280,320,360],([r,h,b],a)=>{
    const v=r*Math.cos(a),u=r*Math.sin(a)
    const x=94+6*v+5*u+h,z=1-7*v-15*u+4*h/10
    add(s*x*(female?.956:1),-17+31*v,z,b,true)
   })
  loft([[-214,92,82,-30],[-172,71,69,-30],[-133,61,61,-26],[-107,59,62,-19],[-76,66,73,-11],[-46,67,74,-8]],
   [-90,-54,-23,0,23,54,90,126,162,198,234,270],([y,r,d,c],a)=>{
    add(r*Math.sin(a)*(female?.89:1),y,c+d*Math.cos(a)*(female?.94:1),1,true)
   })
  // Close the underside, both ear bowls and the dome without zero-area triangles.
  const clean=[]
  const same=(a,b)=>Math.abs(xyz[a*3]-xyz[b*3])+Math.abs(xyz[a*3+1]-xyz[b*3+1])+Math.abs(xyz[a*3+2]-xyz[b*3+2])<1e-8
  const start=xyz.length/3
  for(const j of rim)add(xyz[j*3]*1000,xyz[j*3+1]*1000,xyz[j*3+2]*1000,1,true,false,256*beard+128,106)
  for(let i=1;i<rim.length-1;i++)idx.push(start,start+i+1,start+i)
  for(let i=0;i<idx.length;i+=3){
   const a=idx[i],b=idx[i+1],c=idx[i+2]
   if(!same(a,b)&&!same(a,c)&&!same(b,c))clean.push(a,b,c)
  }
  const g=new T.BufferGeometry()
  for(const [name,data,n] of [['position',xyz,3],['color',shade,3],['uv',uv,2],['groomingUV',grooming,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,n))
  g.setIndex(clean);g.computeVertexNormals();g.userData.shared=true;meshBank.set(key,g)
 }
 const o=new T.Mesh(meshBank.get(key),mats[p.color]||mats[0])
 o.name='Visage';return o
}
