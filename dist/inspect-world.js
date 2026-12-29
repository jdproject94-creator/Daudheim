import * as T from './lib/three.module.min.js'
import {cacheModel} from './cache-props.js'
import {disturbance, materialKit} from './anomaly-effects.js'
import {survey, advance} from './anomaly-fields.js'
import {places,regions,publicFaction} from './sector.js'
import {dwellings} from './village.js'
import {myths} from './myths.js'
import {mythModel} from './myth-mesh.js'
import {seams} from './terrain.js'

const tau=2*Math.PI
const world=(id,name,detail,create)=>({group:'World',id:'world-'+id,name,detail,create})
const artifact=(id,name,detail,create)=>({group:'Artifacts',id:'artifact-'+id,name,detail,create})

// Assemble the recorder and the mill's moving vanes in the same local frame as
// streamLandmarks. Never attach a shared cache prototype to the viewer.
function landmark(kind,name,detail,yaw){
 return world(kind,name,detail,async()=>{
  const root=cacheModel('site-'+kind).clone()
  const lamp=new T.Mesh(new T.SphereGeometry(.071,7,5),new T.MeshBasicMaterial({color:0xff9d38}))
  lamp.position.set(-.82,1.29,3)
  const recorder=cacheModel('archive').clone()
  recorder.position.set(0,-.019,3)
  root.add(lamp,recorder)
  if(kind!=='mill')return {root,yaw}
  const rotor=cacheModel('site-rotor').clone()
  rotor.position.set(0,7.31,1.01)
  root.add(rotor)
  return {root,yaw,clips:{Breeze:tau/.21,Storm:tau/.44},pose(clip,t){
   rotor.rotation.z=t*(clip==='Storm'?.44:.21)
   lamp.scale.setScalar(.92+.12*Math.sin(3*t))
  }}
 })
}

// As in caches.js, only the interactive geometry changes on opening. The
// painted panels of vehicles and crate shells stay attached across states.
function cache(kind,name,detail,yaw=.48,paint=0){
 return world(kind,name,detail,async()=>{
  const root=cacheModel(kind,'full',false,paint).clone()
  if(['stash','casualty'].includes(kind))return {root,yaw,pitch:kind==='casualty'?.58:.18}
  const states=kind==='nest'?{Full:'full',Empty:'empty'}:{Closed:'full',Open:'open',Empty:'empty'}
  if(kind==='patrol')states.Wired='full'
  const clips=Object.fromEntries(Object.keys(states).map(k=>[k,0]))
  return {root,yaw,clips,pose(clip){
   root.geometry=cacheModel(kind,states[clip],clip==='Wired',paint).geometry
  }}
 })
}

async function fieldCase(){
 const {caseModel}=await import('./remains.js')
 const root=new T.Group(),{obj,lid}=caseModel(root)
 obj.visible=true
 return {root,yaw:.45,clips:{Closed:0,Open:0},pose(clip){
  lid.rotation.x=clip==='Open'?-1.92:0
 }}
}

// Extract the actual cot and the labelled chest, without the shelter's
// window lights, dust, interior or collision volumes.
let furnishings
async function furniture(locker){
 if(!furnishings){
  const {shelter}=await import('./shelter.js')
  const room=new T.Group()
  const kit=shelter(room,{rooms:[{name:'Draugr lodging',doorX:0,z:0}],walls:[],shadow:()=>new T.Object3D()})
  kit.update(15,room)
  const [cot,chest]=room.children[0].children
  furnishings={cot,chest}
 }
 const root=(locker?furnishings.chest:furnishings.cot).clone()
 root.position.set(0,0,0)
 root.rotation.y=0
 return {root,yaw:locker?.52:1.98}
}

// Rebind clocks on the clones only. A scrub in the viewer must never move
// flags or fires in a suspended run, even if the game shares the material.
function encampment(root,yaw){
 const clock={value:0}
 let moves=false
 root.traverse(o=>{
  const source=o.material
  if(source?.name==='Faded standards'){
   moves=true
   o.material=source.clone()
   o.material.onBeforeCompile=(shader,renderer)=>{
    source.onBeforeCompile(shader,renderer)
    shader.uniforms.airClock=clock
   }
  }else if(source?.name==='Hearth draft'){
   moves=true
   o.visible=true
   o.material=source.clone()
   o.material.uniforms={...source.uniforms,clock}
  }
 })
 if(!moves)return {root,yaw}
 return {root,yaw,clips:{Wind:10},pose(clip,t){clock.value=t}}
}

function post(team,id,name){
 return world(id,name,'Standard & brazier',async()=>{
  const {patrolPost}=await import('./patrol.js')
  return encampment(patrolPost(team),.32)
 })
}

// Reuse the settlement builder already sampled for residents. Positions are
// baked in sector coordinates except for the plateau height on the radio site.
function settlement(site,detail,yaw=.59){
 return world(site.id,site.name,detail,async()=>{
  const {settlements}=await import('./inspect-cast.js')
  const scene=(await settlements()).get(site.name).clone()
  scene.position.set(-site.x,0,-site.z)
  scene.visible=true
  const root=new T.Group()
  root.add(scene)
  return encampment(root,yaw)
 })
}
function cutawayFloor(assembly,floor){
 // Preserve the actual boards and shadow beneath the furniture when
 // peeling off the exterior. Never edit geometry in the settlement bank.
 for(const obj of assembly.children){
  if(!obj.isMesh||!obj.geometry.index)continue
  const source=obj.geometry,indices=source.index.array,y=source.attributes.position
  const kept=[]
  for(let i=0;i<indices.length;i+=3){
   const a=indices[i],b=indices[i+1],c=indices[i+2],h=y.getY(a)
   if(h>.049&&h<.061&&h===y.getY(b)&&h===y.getY(c))kept.push(a,b,c)
  }
  if(!kept.length)continue
  const g=new T.BufferGeometry()
  for(const [key,value] of Object.entries(source.attributes))g.setAttribute(key,value)
  g.setIndex(kept)
  floor.add(new T.Mesh(g.toNonIndexed(),obj.material))
 }
}
function village(id,name,detail,yaw=.48,pitch=.2){
 return world(id,name,detail,async()=>{
  const {settlements}=await import('./inspect-cast.js')
  const sites=await settlements(),assembly=sites.get(id).clone()
  const root=new T.Group()
  root.add(assembly)
  if(id==='home-0'){
   const [{dinner,simmer},{sentry}]=await Promise.all([import('./feast-hall.js'),import('./vesna-crew.js')])
   const shell=sites.get('hall-shell').clone(),inside=sites.get('hall-inside').clone()
   root.add(shell,inside)
   cutawayFloor(shell,inside)
   const feed=dinner(inside,(x,y,z)=>new T.Vector3(-14.7+z,y,21-x),Math.PI/2)
   const clerk=sentry(0,true)
   clerk.root.position.set(-15.38,.055,20.3)
   clerk.root.rotation.y=Math.PI/2
   inside.add(clerk.root)
   const fire=encampment(inside,yaw),cook=simmer(inside.getObjectByName('Hunter’s stew'))
   return {root,yaw:1.23,pitch:.7,clips:{Interior:12,Diners:12,Counter:12,Larder:12,Kitchen:12,Exterior:0},
    views:{
     Interior:{yaw:1.21,pitch:.74},
     Diners:{at:[-12.35,1.02,16.69],distance:4.9,aspect:.5,yaw:1.2,pitch:.25},
     Counter:{at:[-15.02,1.44,20.13],distance:4.6,aspect:.5,yaw:1.48,pitch:.07},
     Larder:{at:[-18.27,1.71,23.06],distance:4.68,aspect:.72,yaw:1.91,pitch:.032},
     Kitchen:{at:[-18.72,1.23,19.24],distance:3.95,aspect:.5,yaw:2.54,pitch:.33},
     Exterior:{yaw:1.16,pitch:.24}
    },
    pose(clip,t){
     assembly.visible=shell.visible=clip==='Exterior'
     inside.visible=!assembly.visible
     if(inside.visible){feed(t);cook(t);clerk.animate(t);fire.pose?.('Wind',t)}
    }
   }
  }
  if(id==='home-8'){
   const {shelter}=await import('./shelter.js')
   const [x,z,,d,,,,,,name]=dwellings[8]
   const room=shelter(root,{rooms:[{name,doorX:x+d*.5,z}],walls:[],shadow:()=>new T.Object3D()})
   room.update(18,{position:new T.Vector3(x,1,z)})
   return {root,yaw,pitch,clips:{Exterior:0,Room:0},views:{
    Room:{at:[x-1.98,.703,z+2.17],distance:4.97,aspect:.65,yaw:2.12,pitch:.233}
   }}
  }
  if(id==='home-1'){
   const [{tavern},{barkeep}]=await Promise.all([import('./tavern.js'),import('./barkeep.js')])
   const bar=tavern(root,[]),emil=barkeep(),floor=new T.Group()
   emil.root.position.set(12.45,.06,17.45)
   root.add(emil.root,floor)
   cutawayFloor(assembly,floor)
   return {root,yaw:-.41,pitch:.38,groundY:0,clips:{Interior:10,Exterior:10,Gazebo:25,Patrons:25},
   views:{
    Gazebo:{at:[4.76,1.63,18.36],distance:10.6,aspect:1.45,yaw:-.25,pitch:.106},
    Patrons:{at:[4.76,1.064,18.35],distance:4.47,aspect:1.5,yaw:-.74,pitch:.096}
   },pose(clip,t){
    assembly.visible=clip!=='Interior'
    floor.visible=!assembly.visible
    bar.update(t+7,null,false)
    emil.pose('Idle',t)
   }}
  }
  return {...encampment(root,yaw),pitch,headroom:id==='barrel'?.81:0}
 })
}
function settlements(ruins){
 const byID=id=>places.find(o=>o.id===id)
 const homes=['Metzger’s counter, dining room and kitchen','The Tor · Building 2','The Tor’s pharmacy and sickroom','Where the barrels are made','A roof for the forest patrol','Lodging for the water crew','The village woodworker’s home','Fresh linen for the village','Personal cot and footlocker','Where the maps come together','Bread for the morning shift','Quarters by the south gate']
 return [
  ...dwellings.map(([x,,,,,,,,,name],i)=>village('home-'+i,name,homes[i],x<0?1.12:-1.12)),
  village('tower','Water tower','The Tor · Reservoir'),
  village('barrel','Watch fire','The night watch warms its hands here.'),
  village('gate','South gate','The Tor · Perimeter wall',.21),
  village('lines','Power lines','The Tor · Utilities',1.26,.36),
  village('fences','Yard fence','The Tor · Wooden pickets',1.17),
  settlement(byID('vesna'),'Quartermaster stall',-1.1),
  settlement(byID('train'),'Sawmill and bunkhouses',-.45),
  settlement(byID('quarry'),'Timber mine hoist',-.69),
  settlement(byID('radio'),'Relay mast',.61),
  settlement(byID('depot'),'Timber market',-.5),
  settlement(byID('hall'),'Remnant sawmill'),
  settlement(byID('pump'),'Pumping station'),
  settlement(byID('green'),'Greenhouse'),
  settlement(byID('spire'),'The laboratory where Dr. Lis works',-1.1),
  settlement(byID('haven'),'Trossmen base',1.08),
  ...['camp-1','camp-2','camp-3'].map(id=>{
   const site=byID(id)
   return settlement(site,publicFaction(site.faction)+' camp',-.51)
  }),
  ...ruins.slice(0,2).map(r=>settlement({...r,id:'ruin-'+r.style},['Plaster ruin','Brick ruin'][r.style]))
 ]
}

let forestBank
async function vegetation(){
 const [{forest},{villageFootprint}]=await Promise.all([import('./forest.js'),import('./inspect-cast.js')])
 const {walls,rooms}=await villageFootprint()
 return forest(new T.Group(),walls.slice(),rooms,false,true)
}
function plant(index,id,name,grass=false){
 return world(id,name,grass?'Ground cover':'Woodland tree',async()=>{
  const bank=await (forestBank??=vegetation()),parts=bank[index]
  const root=new T.Group(),wind={value:new T.Vector3()}
  function bundle(list){
   const group=new T.Group()
   for(const [geo,source] of list){
    // Exclude only the flat ambient shadow from the model bounds.
    if(source.transparent&&source.depthWrite===false)continue
    const material=source.clone()
    material.onBeforeCompile=(shader,renderer)=>{
     source.onBeforeCompile(shader,renderer)
     shader.uniforms.vesnaWind=wind
    }
    // The canopy shading and branch bend depend on the instance matrix.
    group.add(new T.InstancedMesh(geo,material,1))
   }
   root.add(group)
   return group
  }
  const near=bundle(grass?[[bank.plants.shapes[index],bank.plants.material]]:parts.near)
  const far=grass?null:bundle(parts.far)
  const clips=grass?{Breeze:8,Gust:8}:{Near:8,Distant:8,Gust:8}
  function pose(clip,t){
   near.visible=clip!=='Distant'
   if(far)far.visible=!near.visible
   wind.value.set(t,clip==='Gust'?.318:.068,clip==='Gust'?.64:0)
  }
  pose('',0)
  return {root,yaw:.44,clips,pose}
 })
}

// The landscape shader expects vertices baked into world coordinates. Keep
// the original quartz UVs and pulse phases, and move only the point used
// for projection and camera distance into the viewer's frame.
let faultBank
async function formations(){
 const {monoliths,faultNoise}=await import('./land.js')
 const group=new T.Group(),tex=faultNoise()
 monoliths(group,[],{},regions().fields)
 const shader=group.children[0].material
 const varying='varying vec3 displayPoint;\n'
 shader.vertexShader=varying+shader.vertexShader.replace(
  'gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);',
  'displayPoint=(modelMatrix*vec4(pt,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(displayPoint,1.);')
 shader.fragmentShader=varying+shader.fragmentShader.replace('delta=pt-cameraPosition','delta=displayPoint-cameraPosition')
 return {group,tex}
}
function formation(site){
 return world(site.name.toLowerCase().replaceAll(' ','-'),site.name,'Dornwald · Fault formation',async()=>{
  const {group,tex}=await (faultBank??=formations())
  const mesh=group.getObjectByName(site.name).clone()
  mesh.position.set(-site.x,0,-site.z)
  mesh.material=mesh.material.clone()
  const uniforms=mesh.material.uniforms={
   t:{value:0},day:{value:1},flash:{value:0},fog:{value:0},tex:{value:tex},
   lamp:{value:new T.Vector3()},solar:{value:new T.Vector3(.51,.75,.42).normalize()},
   haze:{value:new T.Color(0x85949b)}
  }
  const root=new T.Group()
  root.add(mesh)
  return {root,yaw:.53,pitch:.36,clips:{Day:tau/.61,Night:tau/.61},pose(clip,t){
   uniforms.t.value=t
   uniforms.day.value=clip==='Night'?.09:1
  }}
 })
}

let effects
function crystal(id,name,detail){
 return artifact(id,name,detail,async()=>{
  const {crystals}=await import('./detector.js')
  const group=new T.Group()
  const model=crystals(group,(effects??=materialKit()).glow).find(item=>item.root.name===id)
  const root=new T.Group(),anchor={x:0,z:0}
  root.add(model.root)
  // Skip the broad floor projection. Keep the crystal, orbiting motes and
  // glow centered so that framing is driven by the solid parts.
  const projection=model.root.children.find(child=>child.isMesh)
  projection?.removeFromParent()
  // Prime the reveal before the start of the clip for absolute-time seeks.
  model.show(anchor,-1,1)
  function pose(clip,t){model.show(anchor,t,1)}
  pose('Float',0)
  return {root,yaw:.35,clips:{Float:tau*5},pose}
 })
}

// Survey independent field records once. The first occurrence of each
// phenomenon supplies the game's real profile, phase, colors and speed.
function anomalies(fields){
 survey({fields})
 const examples=new Map()
 for(const f of fields)if(!examples.has(f.core.kind))examples.set(f.core.kind,f)
 return [...examples].sort(([a],[b])=>a-b).map(([kind,sample])=>{
  const name=sample.phenomenon,id=name.toLowerCase().replaceAll(' ','-')
  const detail=kind>=6?'Roaming Wunder · pulse':'Roaming Wunder'
  return {group:'Wunders',id:'artifact-'+id,name,detail,create:async()=>{
   // Use the same closed orbit and velocity as the field on flat ground.
   const field={...sample,x:0,z:0,core:{...sample.core,x:0,z:0}}
   const root=new T.Group(),fx=disturbance(root,effects??=materialKit())
   const pulsing=kind>=6
   if(pulsing)field.phase=.72
   // The threat pulse and the patrol run on independent clocks. Preserve
   // elapsed travel when the timeline wraps, resetting on a manual seek.
   let last=0,offset=0,previous
   function pose(clip,t,dt){
    if(previous!==clip||(!dt&&last!==t))offset=0
    else if(t<last)offset+=clips[clip]
    previous=clip;last=t;t+=offset
    advance(field,t)
    fx.draw(field,t,5,skies[clip])
    fx.group.position.set(0,0,0)
   }
   const active=pulsing?'Pulse':'Active',length=2*Math.PI/field.stride
   const skies={Night:{light:0,aurora:.86},Blodrain:{light:.18,storm:.95,blod:1},[active]:{light:.63}}
   const clips={[active]:pulsing?1/(field.speed*.51):length,Night:length,Blodrain:length}
   const H=field.core.height
   // Keep the full patrol and airborne effects in frame on wide
   // displays. Reserve horizontal space for both passes on narrow ones.
   const span=field.drift+field.core.peak+1
   const distance=Math.max(H*2.6,span*2.03)
   const view={at:[0,H*.38,0],distance,aspect:span*4.18/distance,yaw:field.phase+.27,pitch:.19}
   pose(active,0)
   return {root,clips,pose,yaw:view.yaw,groundY:0,hidePlatform:true,views:{[active]:view,Night:view,Blodrain:view}}
  }}
 })
}

function geography(){
 const {fields,ruins}=regions()
 return {structures:settlements(ruins),phenomena:anomalies(fields)}
}
const {structures,phenomena}=geography()
import {relicPreviews} from './relics27.js'
import {expeditionProp} from './expedition-kit.js'
import {scoutDrone} from './survey-flight.js'
export const props=[
 ...relicPreviews,
 ...[
  ['bunker','Mimir bunker','A field laboratory shipped through Messel.'],
  ['tent','Insulated shelter','A warm bunk behind a layer of canvas.'],
  ['zipped','Sealed shelter','Someone zipped the tent from inside.'],
  ['supplies','Rations and water filter','Sealed food from the other side.'],
  ['desk','Relay and medical station','A mesh radio and a pack of wound foam.'],
  ['charger','Folding array','Solar panels for the camp’s power packs.'],
  ['generator','Field generator','Three kilowatts to keep the lights on.'],
  ['cargo','Transit cargo','Packed in Berlau for the Messel crossing.'],
  ['coffee','Coffee urn','Two mugs left half full.'],
  ['drone','Luchs retrieval drone','Altland sends these to collect artifacts.']
 ].map(([id,name,detail])=>({
  id:'messel-'+id,name,group:'World',detail,create(){
   if(id==='drone'){
    const {root,spin,deploy}=scoutDrone()
    return {root,yaw:.54,clips:{Hover:5,Retrieve:5,Defend:5},pose(clip,t){
     spin(t)
     const reach=clip==='Retrieve'?Math.max(0,Math.sin(Math.PI*t/5)):0
     deploy(reach,reach?Math.max(0,Math.sin(Math.PI*(t-1.5)/3.5)):0,clip==='Defend'?Math.min(1,t*2,(5-t)*2):0)
    }}
   }
   return {root:expeditionProp(id,'Scientist'),yaw:.54}
  }
 })),
 world('ward-resonator','The Ward','Its pulse keeps Wunders out of The Tor.',async()=>{
  const {wardModel}=await import('./ward.js')
  const {root,pulse}=wardModel()
  return {root,yaw:-.35,clips:{Pulse:2.8},pose(clip,t){pulse(t)}}
 }),
 world('obelisk','Messel Obelisk','Walk into the Obelisk in The Tor to travel to Messel Pit.',async()=>{
  const {obelisk}=await import('./obelisk.js')
  const {root,update}=obelisk(null,0,0)
  return {root,yaw:.31,pitch:.06,clips:{Day:12,Night:12},pose(clip,t){update(t,1,clip==='Night'?0:1)}}
 }),
 ...myths.map(site=>world(site.id,site.name,site.detail,()=>mythModel(site))),
 landmark('crash','Rook Down','Wrecked field buggy',-.56),
 cache('truck','Abandoned pickup','Road salvage',2.2),
 cache('burnt','Burned-out pickup','Road salvage',-2.16),
 landmark('dish','Thrush Receiver','Radio dish',.56),
 landmark('ward','Mercy Point','Field hospital',.48),
 landmark('bell','Wayside Bell','Warning bell · Open frame',-.52),
 landmark('stack','Kiln Nine','Industrial chimney',.58),
 landmark('mill','Salt Wind','Windmill',.42),
 cache('air','Mule Drop','Sent through the Obelisk. First crew takes it.'),
 world('camera','F–42 field recorder','Pull the amber tab on the left side of the recorder to release the Field Tape.',async()=>(await import('./field-hardware.js')).camStudy()),
 cache('archive','Field recorder case','A record of the last crew to pass this way.'),
 cache('locker','Supply footlocker','Field Operative supplies',.48,0x59734c),
 world('case','Field case','Ruins cache',fieldCase),
 world('footlocker','Personal footlocker','Draugr lodging',()=>furniture(true)),
 world('cot','Iron cot','Draugr lodging',()=>furniture(false)),
 cache('stash','Field stash','Canvas satchel',.56,0x466c6a),
 cache('patrol','Patrol cache','Service culvert',-.38),
 cache('trader','Chalk-marked parcel','Trader delivery',.39),
 cache('casualty','Lost surveyor','The survey ended here.',1.06),
 cache('nest','Crow nest','What the crows carried home',.52),
 post(7,'hounds-post','Wolfshead post'),
 post(0,'rogues-post','Rogues post'),
 post(1,'cinders-post','Black Toll post'),
 post(2,'zealots-shrine','Sun Choir shrine'),
 ...structures,
 ...seams.map(formation),
 plant(0,'spruce','Wind-bent spruce'),
 plant(1,'pine','Scots pine'),
 plant(2,'fir','Broken fir'),
 plant(3,'birch','Silver birch'),
 plant(4,'autumn','Copper beech'),
 plant(5,'bare','Bare birch'),
 ...[['thorn','scrub','Briar and hips'],['grass','grasses','Wild grasses'],['bent','bent','Dry bentgrass'],
  ['fern','fern','Wood fern'],['bracken','bracken','Copper bracken'],['dock','dock','Broadleaf dock'],
  ['rye','rye','Winter rye'],['yarrow','yarrow','Yarrow'],['poppy','poppy','Field poppy'],
  ['cornflower','cornflower','Cornflower'],['sedge','sedge','Sedge'],['reed','reed','Cattails'],
  ['lily','lily','Water lily']].map(([type,id,name])=>plant(type,id,name,true)),
 crystal('spark','Arc spark','A spark that never quite goes out.'),
 crystal('heart','Ember heart','Still warm long after the fire dies.'),
 crystal('lens','Gravity lens','A tiny horizon tilts inside the glass.'),
 crystal('relic','Black sun','Light bends inward at its rim.'),
 ...phenomena
]
