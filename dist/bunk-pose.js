import * as T from './lib/three.module.min.js'
import {hinge} from './limb-ik.js'
import {frame} from './human-frame.js'

const V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion()
const up=V(0,1,0),down=V(0,-1,0)
// Hip-to-ankle reach, outward displacement and the knee's lateral bias.
// The other two points are wrist targets. Coordinates use mattress height
// as Z and the same head-to-toe Y axis as the universal bind pose.
const poses=[
 {roll:-.07,turn:-.52,legs:[[.813,.048,-.4],[.683,.101,1.13]],
  arms:[[-.348,.947,.067],[.102,1.078,.335]]},
 {roll:.29,turn:.79,legs:[[.626,.053,.86],[.56,.014,.59]],
  arms:[[-.126,1.105,.365],[.358,.951,.104]]},
 {roll:.035,turn:.32,legs:[[.543,.144,-.71],[.81,.055,.56]],
  arms:[[-.334,.977,.069],[.322,.943,.074]]},
 {roll:-1.07,turn:-1.32,side:true,legs:[[.694,-.043,-5],[.57,.001,-1.93]],
  arms:[[-.327,1.044,.074],[-.238,1.184,.438]]}
]
function link(from,to,start,end){
 const r=Q().setFromUnitVectors(to.clone().sub(from).normalize(),end.clone().sub(start).normalize())
 return v=>v.sub(from).applyQuaternion(r).add(start)
}
export function settle(i,p,head){
 const {roll,turn,legs,arms,side}=poses[i]
 const pose={},heel=[[],[]],breath=[],a=V(),b=V()
 const twist=Q().setFromAxisAngle(up,roll)
 const pivot=V(0,0,side?.218:.135+Math.abs(roll)*.049)
 const hipRoll=Q().setFromAxisAngle(up,side?-.86:0),pelvis=V(0,0,side?.172:.125)
 pose.hips=v=>v.applyQuaternion(hipRoll).add(pelvis)
 pose.torso=v=>v.applyQuaternion(twist).add(pivot)
 head.rotation.set(-.08,turn,-.05*turn,'YXZ')
 head.position.set(.064*roll,frame.eye,0)
 // Seat the actual haircut, including braids, against the pillow.
 const bounds=new T.Box3().setFromObject(head,true)
 head.position.z=.095-bounds.min.z
 const eye=V(0,frame.eye,.012)
 pose.neck=v=>v.sub(eye).applyQuaternion(head.quaternion).add(head.position)
 for(const [n,s] of [-1,1].entries()){
  const shoulder=V(s*.204,1.388,0),elbow=V(s*.317,1.164,.005),wrist=V(s*.439,.943,.031)
  const start=pose.torso(shoulder.clone()),goal=V(...arms[n])
  const pole=side?(s<0?V(-.7,-1,.1):V(-.8,-1,.7)):V(.8*s,-.82,-.27)
  const bend=hinge(start,goal,pole,elbow.distanceTo(shoulder),wrist.distanceTo(elbow),V())
  pose['arm'+s]=link(shoulder,elbow,start,bend)
  pose['fore'+s]=link(elbow,wrist,bend,goal)
  const direction=goal.clone().sub(bend)
  direction.z=side&&s>0?.007:goal.z>.24?-.011:0
  const tip=goal.clone().add(direction.normalize().multiplyScalar(.15))
  const palm=link(wrist,wrist.clone().addScaledVector(down,.15),goal,tip)
  const curl=Q().setFromAxisAngle(down,s*(goal.z>.24?1.44:.78))
  pose['hand'+s]=v=>palm(v.sub(wrist).applyQuaternion(curl).add(wrist))
  const hipX=s*.122,hip=V(hipX,.936,0)
  const knee=V(s*.141,.501,-.003),ankle=V(s*.166,.117,-.003)
  const [reach,out,bias]=legs[n],base=pose.hips(hip.clone())
  const foot=V(hipX+s*out,.94-reach,.057)
  const joint=hinge(base,foot,V(bias,0,1),hip.distanceTo(knee),knee.distanceTo(ankle),V())
  const thigh=link(hip,knee,base,joint)
  const shin=link(knee,ankle,joint,foot)
  const tilt=Q().setFromAxisAngle(up,side?-1.04:0)
  pose['thigh'+s]=v=>thigh(v.sub(hip).applyQuaternion(tilt).add(hip))
  pose['knee'+s]=v=>shin(v.sub(knee).applyQuaternion(tilt).add(knee))
  const turnOut=Q().setFromEuler(new T.Euler(.26+reach*.25,side?-1.04:s*(.29+.22*Math.abs(bias)),s*.08,'YXZ'))
  pose['ankle'+s]=v=>v.sub(ankle).applyQuaternion(turnOut).add(foot)
 }
 function place(out,x,y,z,id,next,weight,vertex){
  if(vertex>=178&&vertex<190){id='neck';weight=0}
  if(vertex>=154&&vertex<178){id='torso';next='neck';weight=vertex>=166?.67:.32}
  const at=out.length/3
  pose[id](a.set(x,y,z))
  if(weight) a.lerp(pose[next](b.set(x,y,z)),weight)
  if(id.startsWith('ankle'))heel[id==='ankle1'?1:0].push(at)
  // Shallow mattress compression, with no stretch at the feet.
  if(a.z<.009)a.z=.009/(1+(.009-a.z)/.009)
  if(id==='torso'||id==='hips'||id.startsWith('arm')){
   const gain=Math.max(0,1-Math.abs(y-1.318)/.234)*T.MathUtils.smoothstep(a.z,.064,.246)
   if(gain)breath.push([at,a.z,gain])
  }
  out.push(a.x,a.y,a.z)
 }
 function bind(mesh){
  const g=mesh.geometry,v=g.attributes.position
  for(const indices of heel){
   const floor=Math.min(...indices.map(j=>v.getZ(j)))
   for(const j of indices)v.setZ(j,v.getZ(j)-floor)
  }
  g.userData.heel=heel
  g.computeVertexNormals()
  const attr=v.setUsage(T.DynamicDrawUsage)
  return t=>{
   const phase=t*(1.19+.087*i)+i*2.4
   const wave=.005*Math.sin(phase)+.001*Math.sin(phase*2-.7)
   for(const [j,z,k] of breath)attr.setZ(j,z+k*wave)
   attr.needsUpdate=true
  }
 }
 return {place,bind}
}
