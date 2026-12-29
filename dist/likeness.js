import {registerStudio} from './faces.js'
import * as T from './lib/three.module.min.js'
// Shared studio. The player turntable and once-per-character prints share a
// context, never changing visibility, pose or materials on world actors.
const heads=new Map(),prints=new Map()
export function sit(name,head){
 if(!name||!head)return
 if(head.userData?.printName&&head.userData.printName!==name&&heads.get(head.userData.printName)===head){
  heads.delete(head.userData.printName)
 }
 head.userData.printName=name
 heads.set(name,head);prints.delete(name)
}
let studio
export function easel(){
 if(studio)return studio
 const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'})
 r.setClearColor(0,0)
 const s=new T.Scene()
 // Rotate portrait lights with the camera, so each turn reveals
 // comparable planes without flattening the shaded side.
 const stand=new T.Group()
 s.add(stand,new T.HemisphereLight(0xf3f4ff,0xe0cec1,.89))
 for(const [color,p,x,y,z] of [[0xffe8d0,2.28,-3,3.5,5],[0xdbe5f2,.89,4,.8,3],[0x99b9df,2.28,3,3,-3]]){
  const a=new T.DirectionalLight(color,p);a.position.set(x,y,z);stand.add(a)
 }
 const cam=new T.OrthographicCamera()
 return studio=(object,y,h,canvas,yaw=0,tilt=0)=>{
  const w=canvas.width,d=canvas.height,ratio=w/d
  if(r.domElement.width!==w||r.domElement.height!==d)r.setSize(w,d,false)
  Object.assign(cam,{left:-h*.5*ratio,right:h*.5*ratio,top:h*.5,bottom:-h*.5,near:.01,far:20})
  stand.rotation.y=yaw
  cam.position.set(4*Math.sin(yaw),y+tilt,4*Math.cos(yaw))
  cam.lookAt(0,y,0);cam.updateProjectionMatrix()
  s.add(object);r.render(s,cam);s.remove(object)
  const g=canvas.getContext('2d')
  g.clearRect(0,0,w,d);g.drawImage(r.domElement,0,0)
 }
}
// Frame a bust in the actor's own coordinate system. Reuse the real coat,
// hood, neck and straps. Discard the world pose and any carried items.
function bust(head){
 const group=new T.Group(),spine=head.parent
 if(!spine||spine.isScene)return null
 let face
 function copy(node,parent){
  if(node.visible===false&&node!==head||node.name==='Backpack'||node.name==='flash'||node.name==='Mule cassette'||node.name==='rifle'||node.name==='weapon')return
  // Travellers can be standing hundreds of metres above the studio.
  // Use their original coat so the world-height dissolve cannot clip it.
  const o=node.isMesh?new T.Mesh(node.geometry,node.material.studioSource||node.material):new T.Group()
  o.position.copy(node.position);o.scale.copy(node.scale)
  if(node===head){
   face=o
   o.rotation.set(.01,-.112,-.018)
  }else o.quaternion.copy(node.quaternion)
  parent.add(o)
  for(const child of node.children)copy(child,o)
 }
 for(const child of spine.children)copy(child,group)
 if(!face)return null
 const root=new T.Group()
 group.position.copy(face.position).multiplyScalar(-1)
 root.add(group)
 root.updateMatrixWorld(true)
 const box=new T.Box3().setFromObject(face)
 if(box.isEmpty())return null
 return {root,box}
}

const tints={Merc:[26,53,71],enemy:[72,33,28],Scientist:[22,62,66],Seeker:[51,62,43],Remnant:[84,50,32],Draugr:[52,53,49]}
const dither=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
export function woodcut(head,team,emil=false){
 const subject=bust(head)
 if(!subject)return ''
 const {root,box}=subject
 const height=Math.max(.415,Math.min(.595,(box.max.y-box.min.y)*1.255),emil?.535:0)
 const aim=box.max.y-height*.428
 const C=document.createElement('canvas');C.width=C.height=144
 const g=C.getContext('2d',{willReadFrequently:true})
 easel()(root,aim,height,C,-.305,.132)
 const px=g.getImageData(0,0,C.width,C.height),a=px.data
 const base=tints[team]||tints.Draugr
 for(let y=0;y<C.height;y++)for(let x=0;x<C.width;x++){
  const i=(x+144*y)*4,grain=(dither[(x&3)+4*(y&3)]-7.5)*.47
  const glow=Math.max(0,1.19-Math.hypot(x-100,y-45)/110)
  const opacity=a[i+3]/255
  const gray=.25*a[i]+.65*a[i+1]+.1*a[i+2]
  for(let k=0;k<3;k++){
   const bg=base[k]*(.48+glow)+(x+y)%9*.48
   const fg=gray+.88*(a[i+k]-gray)+.044*(gray-105)+2
   const value=bg+(fg-bg)*opacity
   a[i+k]=Math.round((value+grain)/8)*8
  }
  a[i+3]=255
 }
 g.putImageData(px,0,0)
 return C.toDataURL()
}
export function actorPrint(c){
 if(!c||typeof document==='undefined')return ''
 const target=c.actor?.model?.head||c.actor?.head||heads.get(c.name)
 if(!target)return ''
 // One still per actor. Skipping the render on a hover keeps the frame
 // stable when turning between a squad, a vendor and an open conversation.
 // A pooled camp rig can later return under the same callsign in a respirator.
 const id=c.actor?'unit'+c.actor.team+'-'+c.name+'-'+target.uuid+'-'+target.children[0]?.geometry?.id:c.name
 if(!prints.has(id)){
  const pic=woodcut(target,c.hostile?'enemy':c.faction,c.name==='Emil')
  if(!pic)return ''
  if(prints.size>145)prints.delete(prints.keys().next().value)
  prints.set(id,pic)
 }
 return prints.get(id)
}
export function identityStyle(c){
 const photo=actorPrint(c)
 return photo?'--film:url('+photo+');--enlarge:100%;--cut:50% 50%;--print:none;image-rendering:auto;':''
}

registerStudio(identityStyle)
