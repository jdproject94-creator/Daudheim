import {Mesh,BoxGeometry,MeshLambertMaterial,MeshBasicMaterial,Color,Vector3} from './lib/three.module.min.js'
import {residentAppearance} from './service-kit.js'
import {mimirResident} from './mimir-suit.js'

// His Mimir shell is discoloured at the hems, elbows and top of the pack.
// Clone the colour buffer with the geometry so the station staff stay clean.
function fieldWear(group){
 const dye=new Color(),mud=new Color(0x654933),coat=new Color(0x465668)
 group.updateMatrixWorld(true)
 const v=new Vector3()
 group.traverse(m=>{
  if(!m.isMesh||!m.geometry.attributes.color)return
  const g=m.geometry=m.geometry.clone()
  const {position:p,color:c}=g.attributes
  for(let i=0;i<p.count;i++){
   const {x,y,z}=v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld)
   dye.fromBufferAttribute(c,i)
   const cloth=dye.g>.102&&dye.b<dye.g*1.12
   const fleck=.5+.5*Math.sin(x*173+y*112+z*431)*Math.sin(x*61-z*327)
   if(cloth&&y>1)dye.lerp(coat,.72)
   const stains=Math.max(0,1-y*2.16,1-Math.hypot(x*5,y*9-12.6,(z+.38)*6),
    1-Math.hypot((Math.abs(x)-.31)*8,(y-1.105)*9,(z-.085)*6))
   dye.lerp(mud,stains*(.33+.53*fleck)).multiplyScalar(.72+.27*fleck)
   c.setXYZ(i,dye.r,dye.g,dye.b)
  }
 })
}

export function falkModel(){
 const root=mimirResident(true),torso=root.children[1],head=torso.children.at(-1)
 root.name='Dr. Jonas Falk'
 root.position.set(0,0,0);root.rotation.set(0,0,0);root.visible=true
 root.userData.contact={name:root.name,role:'Expedition lead',faction:'Scientist',place:'falk'}
 root.scale.set(.965,1.01,.97)
 residentAppearance(root,{...root.userData.contact,group:'Archive'})
 fieldWear(root.children[0])
 for(const o of torso.children)if(o!==head&&o.isGroup)fieldWear(o)
 const unit=new BoxGeometry(1,1,1),shell=new MeshLambertMaterial({color:0x181f20}),tag=new MeshLambertMaterial({color:0xd3c5a4}),led=new MeshBasicMaterial({color:0xffb451})
 function panel(mat,x,y,z,w,h,d){
  const mesh=new Mesh(unit,mat)
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d)
  torso.add(mesh)
  return mesh
 }
 // Seat the receiver against the controller face at z=.214.
 const face=.237
 panel(shell,0,1.34,face-.013,.121,.059,.026)
 panel(led,-.032,1.34,face+.001,.028,.017,.004)
 panel(tag,.023,1.34,face+.001,.048,.023,.004)
 for(let i=0;i<3;i++)panel(shell,.008+i*.011,1.34,face+.004,.006,.02,.002)
 panel(tag,.263,1.318,.119,.086,.048,.014).rotation.z=.19
 // Keep the head last in the torso so pose tools can use the resident rig.
 torso.add(head)
 return {root,yaw:.22,pitch:.055,clips:{Idle:6,Portrait:6},views:{Portrait:{at:[0,1.627,.055],distance:1.1}},pose(clip,t){
  const a=t*Math.PI/3
  torso.position.y=.007*Math.sin(a*2)
  torso.rotation.y=.036*Math.sin(a)
  head.rotation.set(.073+.044*Math.sin(2*a)-.108*Math.cos(a),.16*Math.cos(a)-.11*Math.sin(a),-.046+.028*Math.cos(2*a))
  led.color.setHex(t%1<.09||Math.abs(t%1-.25)<.04?0xffd586:0xa44514)
 }}
}
