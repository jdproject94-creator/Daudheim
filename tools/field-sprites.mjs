import {counterProp} from './counter-props.mjs'
// Served in dist by field-sprites.py. Keep all model dependencies out of the HUD.
import * as T from './lib/three.module.min.js'
import {arms} from './inspect-arms.js'
import {props} from './inspect-world.js'
import {fieldTape} from './field-hardware.js'
import {smokingRig} from './cigarette-rig.js'
import {items} from './gear.js'
import {plateIds} from './icons.js'

const renderer=new T.WebGLRenderer({alpha:true,antialias:false,preserveDrawingBuffer:true})
renderer.setSize(192,192)
const scene=new T.Scene(),stage=new T.Group()
scene.add(stage,new T.HemisphereLight(0xf2f8ff,0x956c4a,2.05))
function lamp(x,y,z,color,power){
 const light=new T.DirectionalLight(color,power)
 light.position.set(x,y,z)
 scene.add(light)
}
lamp(-3,5,4,0xffdfab,3.3)
lamp(2,3,-4,0xb4deff,4.4)
const camera=new T.OrthographicCamera(-1,1,1,-1,.001,100)
camera.position.z=5
const smoke=new T.Group(),dummy=()=>new T.Group()
smokingRig(smoke,{},dummy,dummy,dummy)
smoke.getObjectByName('Hinged steel cap').rotation.z=2.1
smoke.getObjectByName('Wick flame').visible=false
async function profile(id){
 if(id==='fieldTape')return fieldTape()
 if(id==='cigarettes'||id==='lighter')return smoke.getObjectByName(id==='lighter'?'Petrol lighter':'Falkenrot • 20').clone()
 const entry=[...arms,...props].find(e=>['gun-','gear-','artifact-','fitting-'].some(k=>e.id===k+id.toLowerCase()))
 if(!entry)return counterProp(id)
 const model=await entry.create()
 model.pose(model.clips.Profile===0?'Profile':'Float',0)
 if(id==='bow')model.root.getObjectByName('Nocked arrow').visible=false
 return model.root
}
const angles={wire:[.35,-.67,-.15],longmag:[.18,-1.05,-.16],clip:[.15,-1,.12],binoculars:[.8,-.28,0],val:[.06,1.48,0],pm:[0,1.57,0],bow:[0,1.57,1.57],kit:[0,.2,-.42],water:[.22,-.45,.08],coffee:[.24,-.42,0],lighter:[.14,-.35,0],cigarettes:[.16,-.32,0]}
function render(root,id){
 stage.clear()
 stage.add(root)
 stage.position.set(0,0,0)
 stage.scale.setScalar(1)
 stage.rotation.set(...(angles[id]||[.25,-.46,0]),id==='bow'?'ZYX':'XYZ')
 stage.updateMatrixWorld(true)
 const bounds=new T.Box3()
 root.traverseVisible(m=>{
  if(!m.isMesh)return
  if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
  bounds.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld))
 })
 if(bounds.isEmpty())throw Error('Empty profile '+id)
 const size=bounds.getSize(new T.Vector3()),scale=1.8/Math.max(size.x,size.y)
 stage.scale.setScalar(scale)
 stage.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-scale)
 renderer.render(scene,camera)
 return renderer.domElement
}
window.bake=async()=>{
 const wide={}
 for(const id of ['val','pm','bow']){
  const source=render(await profile(id),id)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=192
  const c=canvas.getContext('2d',{willReadFrequently:true})
  c.drawImage(source,0,0)
  const frame=c.getImageData(0,0,192,192),data=frame.data
  let top=191,bottom=0
  for(let j=0;j<data.length;j+=4){
   if(!data[j+3])continue
   const row=Math.floor(j/768)
   top=Math.min(top,row);bottom=Math.max(bottom,row)
   for(let k=j;k<j+3;k++)data[k]=Math.round(data[k]*1.48/10)*10
  }
  canvas.height=bottom-top+5
  c.putImageData(frame,0,2-top)
  wide[id]=canvas.toDataURL()
 }
 const sheet=document.createElement('canvas'),ids={}
 const list=[...Object.keys(items).filter(k=>!plateIds.includes(k)&&!k.startsWith('fieldTape')&&!['stk47','knife','val','bow','pm'].includes(k)),'echo','binoculars','bolt','fieldTape','ale','map','journal','contracts','factions','wallet','skills','radio','settings']
 sheet.width=512;sheet.height=64*Math.ceil(list.length/8)
 const ctx=sheet.getContext('2d',{willReadFrequently:true})
 ctx.imageSmoothingQuality='high'
 for(const [i,id] of list.entries()){
  const root=await profile(id),source=render(root,id)
  const x=i%8*64,y=Math.floor(i/8)*64
  ctx.drawImage(source,x,y,64,64)
  const frame=ctx.getImageData(x,y,64,64),data=frame.data
  let pixels=0,low=64,high=0
  for(let j=0;j<data.length;j+=4){
   if(data[j+3]<82){data.fill(0,j,j+4);continue}
   pixels++
   const row=Math.floor(j/256);low=Math.min(low,row);high=Math.max(high,row)
   data[j+3]=255
   const noise=((j/4^j/256)&1)?4:-4
   for(let k=j;k<j+3;k++)data[k]=Math.round((data[k]*(['kit','echo'].includes(id)?1.55:1.13)+noise)/12)*12
  }
  if(!pixels)throw Error('Blank sprite '+id)
  ctx.putImageData(frame,x,y)
  ids[id]=[i,Math.max(0,low-2),Math.min(64,high+3)]
  console.log(i,id,root?'mesh':'print',pixels)
 }
 return {wide,ids,image:sheet.toDataURL()}
}
