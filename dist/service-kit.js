import {frame,shoulderSpan} from './human-frame.js'
import {sit} from './likeness.js'
// Settlement roles use the same issued gear and registered identity as
// the roaming actors. Only their grip targets and idle stance are local.
import * as T from './lib/three.module.min.js'
import {uniformParts,issued} from './wardrobe.js'
const V=(...v)=>new T.Vector3(...v),down=V(0,-1,0)
const folded=new Map()
export const stationPose={...frame,x:.102,kx:.139,ax:.152,z:.046,bend:.017,kneelZ:.4638,minTrack:frame.stance}
// The carrier solver places the shoulder socket 27 mm below its mount.
export const carrierMount=frame.shoulder+.027
const clamp=x=>Math.min(1,Math.max(0,x))

// Most residents stand in place. Flatten their articulated clothing once
// per cut, retaining the painted islands and the split boot/knee seams.
// The walking viewer reverses this stance before solving the leg chain.
export function stationLegs(target,{hips,kit,p,width}){
 const id=[kit.k,kit.body,p.gender,kit.body==='vest'?p.coat:0].join('/')
 let mesh=folded.get(id)
 if(!mesh){
  hips.updateMatrixWorld(true)
  const xyz=[],rgb=[],tex=[],faces=[]
  let mat
  const v=V(),bp=stationPose
  const sole=new T.Box3().setFromObject(hips,true).min.y
  hips.traverse(m=>{
   if(!m.isMesh)return
   const {index,attributes:{position,color,uv}}=m.geometry
   mat=m.material
   const start=xyz.length/3
   for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld)
    const side=v.x<0?-1:1
    const y=(v.y-sole)*bp.hip/-sole
    const u=clamp((y-bp.ankle)/(bp.knee-bp.ankle)),f=clamp((y-bp.knee)/(bp.hip-bp.knee))
    const z=(side*bp.z+bp.bend*u)*(1-f)
    const x=side*((bp.ax-bp.x)+(bp.kx-bp.ax)*u+(bp.x-bp.kx)*f)
    const taper=clamp((y-.71)/.203)
    xyz.push(v.x*(1-.065*taper)+x,y,v.z*(1-.045*taper)+z)
    rgb.push(color.getX(i),color.getY(i),color.getZ(i))
    tex.push(uv.getX(i),uv.getY(i))
   }
   for(const i of index.array)faces.push(i+start)
  })
  const geo=new T.BufferGeometry()
  for(const [name,values,size] of [['position',xyz,3],['color',rgb,3],['uv',tex,2]])geo.setAttribute(name,new T.Float32BufferAttribute(values,size))
  geo.setIndex(faces);geo.computeVertexNormals()
  geo.userData.shared=true
  mesh=new T.Mesh(geo,mat)
  folded.set(id,mesh)
 }
 target.clear()
 target.add(mesh.clone())
 target.scale.x=Math.min(1.04,Math.max(.85,width))
}
function serviceSleeve(parent,piece,a,b,length){
 const d=b.clone().sub(a)
 piece.scale.y=d.length()/length
 piece.position.copy(a)
 piece.quaternion.setFromUnitVectors(down,d.normalize())
 parent.add(piece)
}
const faction={Merc:3,Seeker:4,Scientist:5,Norse:6,Remnant:6,Draugr:8}
export function residentAppearance(actor,c=actor.userData.contact){
 const top=actor.children[1],head=top.children.at(-1)
 const team=faction[c.faction]??(c.place==='hall'?6:8)
 const row={...c,team,group:c.group||'Residents',detail:c.role}
 const kit=issued(row),clothes=uniformParts(row,kit)
 const {torso,p,width}=clothes
 c.gender=p.gender;c.face=p.face
 actor.userData.kit=kit
 stationLegs(actor.children[0],clothes)
 torso.position.y=frame.hip
 const chest=torso.children.find(o=>o.userData.slot==='body')
 if(kit.body==='tross')chest?.traverse(o=>{if(o.isMesh)o.name='Trossman jacket'})
 top.add(torso)
 const lodge=actor.userData.legProfile==='lodge',lab=actor.userData.legProfile==='survey',ledger=actor.userData.ledger
 const axe=actor.name==='axe'
 for(const s of [-1,1]){
  const upper=top.getObjectByName('arm'+s),lower=top.getObjectByName('fore'+s)
  if(upper&&lower){
   // The carrier still owns the bones and both wrist contacts.
   for(const target of [upper,lower])for(const o of [...target.children])if(o.isMesh)target.remove(o)
   clothes.arms[s].name=clothes.fore[s].name=''
   upper.add(clothes.arms[s]);lower.add(clothes.fore[s])
  }else{
   const shoulder=V(shoulderSpan(width)*s,frame.shoulder,.012)
   const elbow=ledger?V(s*.305,1.11,.083):lodge?V(s*.314,1.111,.057):lab?V(s*.299,1.102,.096):V(s*.302,1.095,.096)
   const wrist=ledger?V(s*.145,1.158,.298):lodge?V(s*(axe?.177:.099),1.161+(axe?-.127:.026)*s,.319):
    lab?V(.147*s,1.136,.318):V(.158*s,1.134,.318)
   serviceSleeve(top,clothes.arms[s],shoulder,elbow,.326)
   serviceSleeve(top,clothes.fore[s],elbow,wrist,.286)
  }
 }
 head.position.set(0,frame.eye,.026)
 head.userData=clothes.head.userData
 head.clear();head.add(...clothes.head.children)
 top.add(head)
 if(!c.sample)sit(c.name,head)
}
