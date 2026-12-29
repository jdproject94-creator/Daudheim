import {patrolModel} from './patrol.js'
import {residentAppearance} from './service-kit.js'
import {slateHand} from './civilian-hands.js'
import {broker} from './sector.js'
import * as T from './lib/three.module.min.js'

// At the hall the clerk handles the ledger instead of keeping his rifle up.
function clerk(){
 const root=new T.Group(),top=new T.Group(),head=new T.Group()
 root.name=broker.name
 root.add(new T.Group(),top)
 const pos=[],index=[]
 for(const s of [-1,1]){
  const {vertices,faces}=slateHand(s,.126,.019),start=pos.length/3
  for(const [x,y,z] of vertices)pos.push(x,y+1.15,z+.338)
  for(const i of faces)index.push(i+start)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setIndex(index);geo.computeVertexNormals()
 top.add(new T.Mesh(geo,new T.MeshLambertMaterial({color:0x36302c,flatShading:true})))
 const ledger=new T.Mesh(new T.BoxGeometry(.252,.038,.184),new T.MeshLambertMaterial({color:0x574034}))
 ledger.position.set(0,1.15,.338);top.add(ledger)
 top.add(head)
 root.userData.ledger=true
 residentAppearance(root,{name:broker.name,faction:'Draugr',role:'Feast Hall',group:'Tor staff'})
 function animate(t){
  top.position.y=.004*Math.sin(t*2.1)
  head.rotation.set(.083+.33*Math.max(0,Math.cos(t*.77))**4,.092*Math.sin(.93*t),.025*Math.sin(t))
 }
 return {root,animate}
}

// The Tor uses the patrol rig and gait. The contact owns its face and
// keeps the same duty uniform even while looking down at a sleeve.
export function sentry(i,posted=false){
 if(!i&&posted)return clerk()
 const field=i===1||i===3
 const {root,head,flash,pose,dispose,dress}=patrolModel(field?3:8)
 dress({name:[broker.name,'Lynx','Vaska','Moth','Pavel'][i],team:field?3:8,group:'Tor staff'})
 const state={phase:i*2,hit:0,death:0,recoil:0,pitch:0,poseNear:true}
 const empty={}
 function animate(t,walk,watch=false,phase=t*5.56+i*2.2,m=empty){
  state.aimShots=m.aimShots;state.serial=m.serial;state.rifle=m.rifle
  state.hit=m.hit||0;state.recoil=m.recoil||0;state.pitch=m.pitch||0
  state.root=m.root;state.walk=walk;state.stride=phase
  state.duck=m.duck||0;state.ready=m.ready||0
  state.footGround=m.footGround;state.footStairs=m.footStairs
  state.x=m.x;state.z=m.z;state.facing=m.facing;state.id=m.id
  state.travelX=m.travelX;state.travelZ=m.travelZ;state.seek=m.seek
  pose(state,t)
  if(watch)head.rotation.set(.214+.016*Math.sin(t*2.44+i),.078+.056*Math.sin(.77*t),-.033,'YXZ')
 }
 return {root,flash,animate,dispose}
}
