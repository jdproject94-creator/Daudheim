// Bake the carried variants once into receiver space. A single
// material, index buffer and draw call serve each carried rifle.
import * as T from './lib/three.module.min.js'
import {stkCarryModel,stkCarryOptic,stkGlassHeight,stkGlassZ} from './stk-model.js'
import {kbpModel,kbpTip} from './kbp-model.js'
import {talonModel} from './talon-model.js'

const shared=[]
const pistolY=-.017,pistolZ=.267
function bindShape(talon,holo,pistol=false){
 const root=new T.Group()
 const {body,mag,bolt,factory,stock,action,trigger,slide,lamp,selector,release,shoe}=pistol?kbpModel(root):talon?talonModel(root):stkCarryModel(root)
 const originY=pistol?pistolY:-.011,originZ=pistol?pistolZ:.293
 const points=[],colors=[],uv=[],index=[],geometry=new T.BufferGeometry()
 function add(mesh,y=0,z=0){
  const {attributes:a,index:faces}=mesh.geometry,base=points.length/3
  for(let j=0;j<a.position.count;j++){
   // Convert centimetres facing -Z into the carrier's metre, +Z basis.
   points.push(-.083-.01*a.position.getX(j),originY+.01*(a.position.getY(j)+y),originZ-.01*(a.position.getZ(j)+z))
   uv.push(a.uv.getX(j),a.uv.getY(j))
   colors.push(1,1,1)
  }
  for(const k of faces.array)index.push(k+base)
  return [base,points.length/3]
 }
 add(body)
 if(pistol){
  add(lamp)
  const {y,z}=trigger.position
  geometry.userData.shoe={range:add(trigger,y,z),y:originY+.01*y,z:originZ-.01*z}
  geometry.userData.slide=add(slide)
 }else if(talon){
  // The Talon shoe is part of the first surface, already in receiver space.
  const {range,y,z}=body.geometry.userData.shoe
  geometry.userData.shoe={range,y:originY+.01*y,z:originZ-.01*z}
  add(stock);add(factory)
  // Animated parts are adjacent so a stroke only updates the tail of
  // the vertex buffer. A detached magazine never takes the bolt with it.
  geometry.userData.handle=add(bolt)
  geometry.userData.carrier=add(action)
 }else{
  add(selector,selector.position.y,selector.position.z)
  // No glass decal here. The carried sight is open, with no projected dot.
  if(holo)add(stkCarryOptic(root).housing,stkGlassHeight,stkGlassZ)
  else add(factory)
  // Preserve the two hinge origins while flattening the moving parts.
  // Put the parts used every shot together, directly ahead of the magazine.
  function hinge(mesh){
   const {y,z}=mesh.position
   return {range:add(mesh,y,z),y:originY+.01*y,z:originZ-.01*z}
  }
  geometry.userData.stk={release:hinge(release),shoe:hinge(shoe),bolt:add(bolt)}
 }
 geometry.userData.ranges=add(mag)
 geometry.setIndex(index)
 for(const [key,data,size] of [['position',points,3],['color',colors,3],['uv',uv,2]])
  geometry.setAttribute(key,new T.Float32BufferAttribute(data,size))
 geometry.computeVertexNormals()
 const material=body.material.clone()
 material.vertexColors=true
 material.name=body.name
 return {geometry,material}
}

const talonCut=()=>shared[2]??=bindShape(true,false)

// Keep the existing field-stash ledger, including stacks and serials.
// The gun rests across the canvas roll, charging handle facing skyward.
export function stashedTalon(){
 const {geometry,material}=talonCut()
 const rifle=new T.Mesh(geometry,material)
 rifle.name='SP-Talon · field stash'
 rifle.rotation.set(0,-Math.PI/2,Math.PI/2,'YXZ')
 rifle.position.set(.38,.682,-.061)
 rifle.castShadow=rifle.receiveShadow=true
 return rifle
}

// Swap the actual receiver draw in place. The solver, loose-weapon
// ragdoll and skinned exporter all consume that same tagged surface.
export function equipFieldGun(joint){
 let surface=joint.children.find(o=>o.isMesh&&!o.name)
 const flash=joint.getObjectByName('flash')
 const mag=joint.getObjectByName('magazine')
 let current
 return (id,optic)=>{
  const pistol=id==='pm',talon=id==='val',holo=!talon&&!pistol&&optic==='holo1',key=pistol?3:talon?2:Number(holo)
  if(current===key)return false
  current=key
  joint.userData.optic=holo?'holo1':undefined
  const cut=talon?talonCut():(shared[key]??=bindShape(false,holo,pistol))
  if(!surface){surface=new T.Mesh(cut.geometry,cut.material);joint.add(surface)}
  surface.geometry=cut.geometry
  surface.material=cut.material
  joint.userData.rifle=pistol?'pm':talon?'val':'stk47'
  joint.userData.muzzle=pistol?pistolZ-.01*kbpTip:talon?.8364:.953
  if(flash){
   flash.position.set(-.083,pistol?pistolY:-.011,joint.userData.muzzle)
   flash.scale.setScalar(pistol?.67:talon?.18:1)
  }
  mag.userData.mount=pistol?[-.083,pistolY-.124,pistolZ]:talon?[-.083,-.1135,.429]:[-.083,-.163,.438]
  mag.position.fromArray(mag.userData.mount)
  return true
 }
}
