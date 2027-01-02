// The unarmed player borrows the loose hand silhouette from the standing
// settlement cast, while retaining the patrol sleeves and planted-foot gait.
import * as T from './lib/three.module.min.js'
import {handShape} from './civilian-hands.js'
const {sin,max,min}=Math
const geometry=new Map()
function looseHand(s,material){
 if(!geometry.has(s)){
  // Thumb toward the front, fingers relaxed along the forearm. The wrist
  // begins just inside the cuff, as in the settlement's loose hand pose.
  const g=handShape((x,y,z)=>[s*y*.001,-z*.001,x*.001+.006],s>0,'loose')
  const a=g.attributes.position,shade=g.attributes.shade,color=[],uv=[]
  for(let i=0;i<a.count;i++){
   const light=shade.getX(i)
   color.push(light,light,light)
   // Same 32px leather island as the issued mittens.
   uv.push((.5+30*min(1,max(0,(a.getZ(i)+.065)/.13)))/256,
    (.5+30*min(1,max(0,(-a.getY(i)+.01)/.17)))/256)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  g.userData.shared=true;geometry.set(s,g)
 }
 const mesh=new T.Mesh(geometry.get(s),material)
 mesh.name='Relaxed hand '+s
 mesh.visible=false;mesh.userData.playerReadability=true
 return mesh
}
export function unarmedArms(torso){
 const limbs=[-1,1].map(s=>{
  const arm=torso.getObjectByName('arm'+s),fore=torso.getObjectByName('fore'+s)
  const cuff=fore.getObjectByName('cuffPivot'+s)
  const source=torso.getObjectByName('hand'+s).children.find(o=>o.isMesh)
  const hand=looseHand(s,source.material);cuff.add(hand)
  return {s,arm,fore,cuff,hand,source}
 })
 const offset=new T.Vector3(),bend=new T.Quaternion(),e=new T.Euler()
 return {
  hide(){for(const {hand} of limbs)hand.visible=false},
  pose(m,rhythm){
   const run=(m.run||0)*(m.walk||0),duck=m.duck||0
   const swing=rhythm*(.30+.34*run)*(1-.38*duck)
   for(const {s,arm,fore,cuff,hand,source} of limbs){
    // The same gait rhythm that moves the opposite thigh drives the arm.
    // FK preserves both existing link lengths and never moves the body.
    arm.rotation.set(.035-.10*run-.24*duck+s*swing,0,s*(.13+.035*duck),'XYZ')
    fore.position.copy(arm.position).add(offset.set(0,-.326,0).applyQuaternion(arm.quaternion))
    const elbow=.18+.66*run+.25*duck+.08*s*sin((m.stride||0)-.6)*(m.walk||0)
    bend.setFromEuler(e.set(-elbow,-s*.045,-s*.035,'XYZ'))
    fore.quaternion.copy(arm.quaternion).multiply(bend)
    cuff.quaternion.identity()
    hand.material=source.material
    hand.visible=true
   }
  }
 }
}
