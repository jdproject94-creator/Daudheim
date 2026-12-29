import {residentAppearance} from './service-kit.js'
import {slateHand} from './civilian-hands.js'
import * as T from './lib/three.module.min.js'
import {batch} from './body-mesh.js'
import {weathered} from './oilskin.js'

// Mimir Institute field issue. The same hood, filtered air pack and bonded
// oversuit fit both the stationary researchers and the armed survey teams.
const {cos}=Math
const V=(...v)=>new T.Vector3(...v)
const porcelain=0xd1d3be, shell=0xa4b9b1, tape=0xec8e35, ice=0x91e3da
const rubber=0x182126, seam=0x33464c, dark=0x0c181f, blue=0x266675
export const surveyColors={coat:porcelain,accent:blue,pants:shell,plate:seam,pack:blue}
const fabric=weathered(undefined,1.13)

// Share only the meter, hands and joints. The assigned post supplies
// each researcher's shell and respirator.
let lab
export function mimirResident(template=false){
 const model=(lab??=surveyProps()).clone()
 if(!template){
  model.userData.contact={name:'Dr. Lis',role:'Research lead',faction:'Scientist'}
  residentAppearance(model)
 }
 return model
}
function surveyProps(){
 const kit=batch(fabric)
 const {part,root,shape,rect}=kit
 part(root,'Sealed boots')
 const top=part(root,'Survey suit')
 root.userData.legProfile='survey'
 const reader=V(0,1.155,.338),tilt=.17
 for(const s of [-1,1]){
  const {vertices,faces}=slateHand(s,.132,.022)
  const glove=new T.BufferGeometry()
  glove.setAttribute('position',new T.Float32BufferAttribute(vertices.flatMap(([x,y,z])=>[x,y,z]),3))
  glove.setAttribute('shade',new T.Float32BufferAttribute(vertices.map(p=>p[3]),1))
  glove.setIndex(faces)
  shape(top,seam,reader.x,reader.y,reader.z,1,1,1,tilt,0,0,glove)
 }
 // Mimir handheld spectrometer sits on the gloves at a reading angle.
 rect(top,rubber,reader.x,reader.y,reader.z,.264,.041,.178,tilt)
 rect(top,blue,0,1.16,.338,.252,.039,.176,.17)
 rect(top,dark,0,1.18,.341,.211,.011,.142,.17)
 for(let i=0;i<8;i++){
  const h=.036+.035*(1+cos(i*2.47))
  rect(top,ice,-.075+i*.017,1.194-h*.088,.286+h*.5,.009,.006,h,.17)
 }
 rect(top,tape,.083,1.185,.336,.011,.01,.089,.17)
 rect(top,ice,0,1.14,.428,.084,.009,.005)
 kit.finish()
 const head=new T.Group();head.name='Pressure hood';head.position.set(0,1.65,.026)
 top.add(head)
 return root
}
