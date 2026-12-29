import {sit} from './likeness.js'
import {staticHand,cupHand} from './civilian-hands.js'
import {ArmConstraintSolver} from './arm-constraints.js'
import * as T from './lib/three.module.min.js'
import {rig} from './actors.js'
import {weathered} from './oilskin.js'
import {uniformParts} from './wardrobe.js'
import {frame,shoulderSpan} from './human-frame.js'
import {stationLegs} from './service-kit.js'

export function barkeep(){
 const {root,joint,cube,shape,shell,finish}=rig(weathered())
 const base=joint(root,0,0,0),body=joint(base,0,0,0),legs=joint(root,0,0,0)
 root.userData.legProfile='barkeep'
 const clothes=uniformParts({name:'Emil',team:8,group:'Residents'})
 const {head,torso}=clothes
 const skin=new T.Color(clothes.p.skin).multiplyScalar(.60)
 root.userData.kit=clothes.kit
 const {sin,cos}=Math
 function turn(part,c,x,y,z,r,h,d,top=1,rx=0,rz=0){
  shape(part,c,x,y,z,r,h,d,rx,0,rz,new T.CylinderGeometry(top,1,1,9,1))
 }
 const arms=[],V=(...v)=>new T.Vector3(...v)
 const pole=V(),wrist=V()
 // Geometry runs up local Y, the shared hinge frame runs down it.
 const toSleeve=new T.Quaternion(1,0,0,0)
 const mitt=joint(base,0,0,0),glass=joint(base,0,0,0)
 const rag=joint(mitt,0,-.034,0)
 for(const s of [-1,1]){
  const upper=joint(base,0,0,0),forearm=joint(base,0,0,0)
  const solver=new ArmConstraintSolver({side:s})
  upper.name='Emil upper '+s;forearm.name='Emil forearm '+s
  arms.push({upper,forearm,solver})
  const sleeve=clothes.arms[s],cuff=clothes.fore[s]
  upper.add(sleeve);forearm.add(cuff)
  sleeve.rotation.x=cuff.rotation.x=Math.PI
  sleeve.scale.y=solver.upper/.326;cuff.scale.y=solver.fore/.286
 }
 // Thick-bottomed, faceted tumbler. Split highlights on the bevels
 // alternate in the bar light as Emil rotates the vessel.
 const rim=0xd9d9b8
 turn(glass,0x526971,0,-.006,0,.052,.134,.052,1.16)
 turn(glass,0x819899,0,-.072,0,.053,.014,.053)
 turn(glass,0x374846,0,.065,0,.058,.008,.058)
 turn(glass,0x171d1c,0,.069,0,.053,.006,.053)
 for(let i=0;i<10;i++){
  const a=i*Math.PI*.2
  const x=sin(a),z=cos(a)
  cube(glass,i%3?0x93afb1:rim,x*.059,.068,z*.059,.037,.009,.006,.03,a)
  if(i%3===0)cube(glass,0xacc4ba,x*.056,.003,z*.056,.008,.095,.005,.061,a)
 }
 cupHand(shell,glass,skin,1)
 staticHand(shell,mitt,skin,(x,y,z)=>[z-.084,.023+y,-x-.012],false)
 // Soft folds in the linen shorten under pressure against the counter.
 for(let i=0;i<6;i++){
  const x=(i-2.5)*.019
  cube(rag,i%2?0xcfc8a3:0xb2a684,x,.003,.011*sin(i*17),.024,.076,.116,.025*cos(i),.08*sin(i),.091*cos(i))
  cube(rag,i%2?0x37736d:0x468582,x,.018,.056+.011*sin(i*17),.024,.013,.01,.03,.09,.06)
 }
 finish()
 stationLegs(legs,clothes)
 torso.position.y=frame.hip
 head.position.set(0,frame.eye,.025)
 body.add(torso,head)
 sit('Emil',head)
 root.userData.contact={name:'Emil',role:'Barkeep',faction:'Draugr',where:'The Eighth Horn',gender:clothes.p.gender,face:clothes.p.face}
 // The forward socket sits inside the linen shoulder cap and leaves a
 // slight bend at the farthest wipe. Both prop transforms remain authored.
 function reach(i,prop,dx,dy,dz){
  const {upper,forearm,solver}=arms[i],s=solver.side
  upper.position.set(shoulderSpan(clothes.width)*s,frame.shoulder,.025).applyQuaternion(body.quaternion).add(body.position)
  wrist.set(dx,dy,dz).applyQuaternion(prop.quaternion).add(prop.position)
  solver.solve(upper.position,wrist,pole.set(.67*s,-1,-.29))
  upper.quaternion.copy(solver.upperQuaternion).multiply(toSleeve)
  forearm.position.copy(solver.elbow)
  forearm.quaternion.copy(solver.foreQuaternion).multiply(toSleeve)
 }
 function ease(a,b,t){
  const u=T.MathUtils.clamp((t-a)/(b-a),0,1)
  return u*u*(3-2*u)
 }
 // Wrist and palm follow the bottle until the instant it coasts free.
 // An answering toast with his own glass gives way to his usual routine.
 function serve(t,ale){
  const follow=ease(.17,.88,t)-ease(1.39,2.19,t)
  const toast=ease(1.82,2.66,t)-ease(3.14,4.49,t)
  const nod=ease(.32,.62,t)-ease(.65,1.12,t)+ease(3.08,3.43,t)-ease(3.49,4.08,t)
  const lean=.123+.244*follow+.025*sin(1.62*t)
  body.rotation.set(lean,-.052-.046*toast,.022*follow)
  body.position.set(-.021*follow,frame.hip*(1-cos(lean))+.003*sin(t*2.36),-frame.hip*sin(lean))
  head.rotation.set(.111-lean+.259*follow+.104*nod+.018*sin(t*5.61),-.134-.057*follow+.03*sin(t*2.56),-.05*toast+.022*sin(t*1.76))
  const speaking=ease(.27,.48,t)-ease(5.27,5.88,t)
  const withdraw=ease(1.145,1.965,t)
  const x=Math.max(-.246,ale.position.x-root.position.x)
  const z=Math.min(.746,ale.position.z-root.position.z)
  mitt.position.set((x+.014)*(1-withdraw)+(-.307+.033*sin(t*2.27))*withdraw,
    1.114+.023*sin(t*2.3)*withdraw+.032*sin(Math.PI*withdraw),
    (z-.107)*(1-withdraw)+(.489+.011*sin(t*3.64))*withdraw)
  mitt.rotation.set(.051,-1.48+1.73*withdraw,.194*follow)
  glass.position.set(.237-.098*toast+.032*sin(1.27*t),1.169+.221*toast+.017*sin(2.21*t),
                     .461+.125*toast+.009*sin(t*2.02))
  glass.rotation.set(.023+.069*toast,-.135-.082*sin(t*3),.054+.063*toast)
  reach(0,mitt,-.079,.021,-.025)
  reach(1,glass,.104,-.011,-.036)
 }
 function pose(clip,t,ale){
  rag.visible=clip!=='Serve'
  if(clip==='Serve'){serve(t,ale);return}
  const phase=clip==='Wipe'?9.25+(t%4.6):clip==='Polish'?(t%6):t%16
  const change=(a,b,c,d)=>ease(a,b,phase)-ease(c,d,phase)
  const remove=change(5.99,6.75,15.15,16)
  const put=change(6.45,7.92,14.08,15.56)
  const wipe=change(7.71,8.77,13.84,14.89)
  const glance=change(2.06,3.04,3.79,4.65)+change(10.33,10.91,11.84,12.92)
  const swing=(phase-9.25)*2*Math.PI/2.3
  const stroke=wipe*sin(swing)
  const turn=sin(t*Math.PI*(clip==='Polish'?5/3:7/4))
  const polish=(1-remove)*turn
  const lean=.041+.346*put+.033*wipe*cos(2*swing)
  body.rotation.set(lean,-.025+.081*stroke+.023*sin(t*1.57),.034*wipe-.023*stroke)
  body.position.set(-.049*wipe+.029*stroke,frame.hip*(1-cos(lean))+.003*sin(t*2.36),-frame.hip*sin(lean))
  head.rotation.set(.239-.146*put-.283*glance+.017*sin(t*3.14),.17*sin(t*.785)-.323*wipe+.249*stroke+.3*glance,-.043*sin(t*1.57))
  // A small rising arc clears the edge of the counter before the heel
  // of the glass lands. During the wipe the hand braces it in place.
  glass.position.set(.036+.248*put+.012*polish,1.202-.102*put+.036*sin(Math.PI*put)+.011*polish,
                     .413+.158*put+.007*polish)
  glass.rotation.set(-.06*(1-put),-.57*polish,.16*(1-put)+.074*polish)
  const small=1-wipe
  mitt.position.set((.017-.148*remove+.012*polish)*small+(-.192+.279*sin(swing))*wipe,
    (1.315+.094*remove+.018*polish)*small+1.067*wipe,
    (.402+.077*remove+.017*polish)*small+(.642+.043*cos(2*swing))*wipe)
  mitt.rotation.set(.02*small,.728*polish+.21*stroke,-.255*small-.156*polish)
  rag.position.y=-.034+.011*wipe
  rag.scale.set(.872+.743*wipe,1.35-.798*wipe,.808+.539*wipe)
  reach(0,mitt,-.079,.021,-.025)
  reach(1,glass,.104,-.011,-.036)
 }
 pose('Idle',0)
 return {root,yaw:0,clips:{Idle:16,Polish:6,Wipe:4.6},pose}
}
