import {inkPortrait} from './portrait-ink.js'
import {uniformParts,issued,kitFor} from './wardrobe.js'
import {frame} from './human-frame.js'
import {banners} from './allegiances.js'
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
 heads.set(name,head)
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
 const sky=new T.HemisphereLight(0xf3f4ff,0xe0cec1,.89)
 s.add(stand,sky)
 for(const [color,p,x,y,z] of [[0xffe8d0,2.28,-3,3.5,5],[0xdbe5f2,.89,4,.8,3],[0x99b9df,2.28,3,3,-3]]){
  const a=new T.DirectionalLight(color,p);a.position.set(x,y,z);stand.add(a)
 }
 const cam=new T.OrthographicCamera()
 const still=[4.65,.54,4.2],normal=stand.children.map(a=>a.intensity)
 return studio=(object,y,h,canvas,yaw=0,tilt=0,portrait=false)=>{
  sky.intensity=portrait?.85:.89
  stand.children.forEach((a,i)=>a.intensity=(portrait?still:normal)[i])
  stand.children[0].position.set(portrait?-5.9:-3,3.5,5)
  stand.children[2].position.set(portrait?4.5:3,portrait?2:3,portrait?-1.75:-3)
  const w=canvas.width,d=canvas.height,ratio=w/d
  if(r.domElement.width!==w||r.domElement.height!==d)r.setSize(w,d,false)
  Object.assign(cam,{left:-h*.5*ratio,right:h*.5*ratio,top:h*.5,bottom:-h*.5,near:.01,far:20})
  stand.rotation.y=yaw
  cam.position.set(4*Math.sin(yaw),y+tilt,4*Math.cos(yaw))
  cam.lookAt(0,y,0);cam.updateProjectionMatrix()
  s.add(object);r.render(s,cam);s.remove(object)
  const g=canvas.getContext('2d',portrait?{willReadFrequently:true}:undefined)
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

export function woodcut(head,team){
 const subject=bust(head)
 if(!subject)return ''
 const {root,box}=subject
 // The eye joint is the origin. A gas mask bib extends into the coat
 // and must not push the eyes out of the top third of the frame.
 const height=Math.max(.313,Math.min(.41,box.max.y+.212))
 const aim=box.max.y+.018-height*.5
 const C=document.createElement('canvas');C.width=C.height=72
 const g=C.getContext('2d',{willReadFrequently:true})
 easel()(root,aim,height,C,-.48,.16,true)
 const px=g.getImageData(0,0,C.width,C.height)
 inkPortrait(px,team)
 g.putImageData(px,0,0)
 return C.toDataURL()
}

// Distant optics use a silhouette. Reconstruct that member's uniform
// and face without adding a second live actor or registering a sitting.
function standIn(row){
 let kit=row.convoy?kitFor(4,1,row.index<2?1:2,0):issued(row)
 if(row.rest)kit={...kit,helmet:null,pack:null}
 const {head,torso}=uniformParts(row,kit)
 const group=new T.Group()
 torso.position.y=frame.hip
 head.position.set(0,frame.eye,.026)
 group.add(torso,head)
 return head
}
export function actorPrint(c){
 if(!c||typeof document==='undefined')return ''
 const actor=c.actor,name=c.name
 const direct=actor?.model?.head||actor?.head
 const registered=heads.get(name)
 const target=direct||(registered?.userData.printName===name?registered:null)
 const team=actor?.team??(c.faction==='Draugr'?8:banners.indexOf(c.faction))
 const k=target?.userData.kit?.k??team
 const tint=c.hostile||[0,1,2,7].includes(k)?'enemy':banners[k]||c.faction||'Draugr'
 // A rig may be dressed again under the same callsign, with the same
 // geometry but different hair, headgear or clothing.
 if(!target&&!name)return ''
 const s=actor?.s
 const row=target?null:{name,team:team>=0?team:undefined,gender:c.gender,face:c.face,
  group:actor?.guard?'Watch':s?s.shift&&team===3?'Relief pool':'Road crews':typeof actor?.key==='string'?'Hideouts':undefined,
  detail:team>=0?c.role||'':'',rest:actor?.rest>.5,index:actor?.index,
  convoy:!actor?.guard&&s?.team===4&&s.origin==null&&s.members?.length===4}
 const id=target?[name,tint,target.uuid,target.children[0]?.uuid].join('/'):JSON.stringify([tint,row])
 if(!prints.has(id)){
  const pic=woodcut(target||standIn(row),tint)
  if(!pic)return ''
  if(prints.size>=144)prints.delete(prints.keys().next().value)
  prints.set(id,pic)
 }
 return prints.get(id)
}
export function identityStyle(c){
 const photo=actorPrint(c)
 return photo?'--film:url('+photo+');--enlarge:100%;--cut:50% 50%;--print:none;image-rendering:pixelated;':''
}
registerStudio(identityStyle)
