// The same M01 rest surface is reused for static figures and baked bunk poses.
// Only UV splits require duplicate vertices. Their weights and positions stay
// identical, including the joint with the independently swappable head.
import * as T from './lib/three.module.min.js'
import {points,faces,uv,weights,indices} from './m01-mesh.js'
import {fitPoint} from './shape-fit.mjs'
import {pool} from './m01-look.mjs'

const labels={pelvis:'hips',spine:'torso',chest:'torso',neck:'neck',head:'neck',
 clavicle:'torso',upper_arm:'arm',forearm:'fore',hand:'hand',thumb:'hand',
 thumb_tip:'hand',tip:'hand',mitten:'hand',thigh:'thigh',shin:'knee',foot:'ankle',toe:'ankle'}
function joint(id){
 const name=id.replace(/_[RL]$/,'')
 const label=labels[name]
 return label==='torso'||name===id?label:label+(id.endsWith('_L')?1:-1)
}
const verts=[],lookup=new Map(),tex=[],ix=[]
for(let f=0;f<824;f++){
 const row=faces[f].map((id,k)=>{
  const [u,v]=uv[f][k],key=id+'/'+u+'/'+v
  if(!lookup.has(key)){
   lookup.set(key,verts.length)
   const [[a],[b,w]=[a,0]]=Object.entries(weights[id])
   verts.push([id,joint(a),joint(b),w])
   tex.push(u,1-v)
  }
  return lookup.get(key)
 })
 for(const index of indices[f])ix.push(row[index])
}
const collarless=ix.slice(0,136*6).concat(ix.slice(172*6))
export function m01BodyGeometry(profile,rest,neck=true){
 const {gender,face}=pool.fromProfile(profile)
 const geo=new T.BufferGeometry(),xyz=[]
 for(const [id,a,b,w] of verts){
  const [x,y,z]=fitPoint(...points[id],gender,face)
  if(rest)rest.place(xyz,x,y,z,a,b,w,id)
  else xyz.push(x,y,z)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
 geo.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(xyz.length).fill(1),3))
 geo.setIndex(neck?ix:collarless);geo.computeVertexNormals()
 geo.userData.rig='RIG_BASE_M01_SPEC'
 return geo
}
