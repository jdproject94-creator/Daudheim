// Viewer-only moving section of the Tor. The motion in a GLB stays in
// place. Move the same surveyed stonework backwards through the rig.
import * as T from './lib/three.module.min.js'
import {south} from './stair-profile.js'
import {stairClips,stairFrame,stairDirection} from './patrol-clips.js'
export function stairStage(){
 const p=[],rgb=[],idx=[]
 const ink=new T.Color()
 function strip(z,y,d,h,hex){
  const n=p.length/3
  p.push(-.65,y,z,.65,y,z,.65,y+h,z+d,-.65,y+h,z+d)
  ink.setHex(hex)
  for(const k of [.84,.72,.86,1])rgb.push(ink.r*k,ink.g*k,ink.b*k)
  idx.push(n,n+2,n+1,n,n+3,n+2)
 }
 // Reuse a complete loop of courses on both sides of the crossing point.
 const first=5,edge=south.edge-south.run*first
 for(let i=-5;i<11;i++){
  const z=i*south.run,h=south.top(first+i)-first*.2
  strip(z,h-.2,0,.175,0x202c34)
  strip(z,h-.025,0,.025,0x697379)
  strip(z,h,.019,0,0x8d918e)
  strip(z+.019,h,south.run-.019,0,i%2?0x445560:0x40505b)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(idx)
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 mesh.name='The Tor · stair reference'
 mesh.visible=false
 return {mesh,update(clip,t){
  mesh.visible=!!stairDirection(clip)
  if(!mesh.visible)return false
  const {dir,y,z}=stairFrame(clip,Math.max(0,Math.min(1,t/stairClips[clip])))
  mesh.rotation.y=dir>0?0:Math.PI
  mesh.position.set(0,first*.2-y,dir*(z-edge))
  return true
 },dispose(){mesh.removeFromParent();g.dispose();mesh.material.dispose()}}
}
