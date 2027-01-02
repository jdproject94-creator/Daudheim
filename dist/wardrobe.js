import {expeditionHelmet,jacket,surveyLayers,seatMimirPatch} from './mimir-gear.js'
import {researchCloth} from './mimir-atlas.js'
import {hood as wolfHood,snowLayers} from './wolfshead.js'
import {snowSuit} from './wolfshead-print.js'
import * as T from './lib/three.module.min.js'
import {fitRadioPack} from './field-pack.js'
import {fieldWeave} from './field-cut.js'
import {factionCut,chestWidth} from './faction-cut.js'
import {mantle} from './shroud.js'
import {packCloth} from './packcloth.js'
import {dyed,uniformChest,serviceHelmet,respiratorFabric,fieldPack,fabric} from './uniforms.js'
import {batch} from './body-mesh.js'
import {panelUV} from './operative-textile.js'
import {operativeLegs} from './operative-legs.js'
import {operativeSleeves,printSleeve} from './operative-arms.js'
import {trossFabric,trossTorso,leathers} from './tross-uniform.js'
import {trossHead} from './tross-head.js'
import {trossPack} from './tross-pack.js'
import {canvasWeave} from './oilskin.js'
// Rows follow the eight patrol teams. Non-patrol wardrobes are appended.
import {fitLayer,pattern} from './m01-patterns.mjs'
export const houses=[
 ['Rogues','rogue',0x655441,0xbe5d46,'Outlaw jerkin|Ghost webbing|Scout harness','Raider helmet|Thorn wrap|Marten watch cap','Smuggler rig|Bracken ghillie mantle|Ranger pack'],
 ['Black Toll','toll',0x393e40,0xd49636,'Toll carrier|Rampart IV|Bastion armor','Breach helmet|Warden composite helm|Toll watch cap','Toll radio|Ranger pack|Smuggler rig'],
 ['Sun Choir','choir',0x524154,0xc69d52,'Cantor cuirass|Eclipse cuirass|Choir webbing','Halo crown|Nightfall hood|Cantor helm','Reliquary|Pilgrim’s cloak|Procession frame'],
 ['Field Operatives','vest',0x46555b,0xcf7942,'Field Operative uniform|Scout harness|Bastion armor','Field Operative helmet|Warden composite helm|Marten watch cap','Field Operative backpack|Ranger pack|Smuggler rig'],
 ['Trossmen','tross',0x67674d,0x9f8052,'Trossman jacket|Marsh cloak|Trail harness','Trossman respirator|Trossman cap|Skarn scrim hood','Trossman expedition pack|Bracken ghillie mantle|Trail sling'],
 ['Mimir Institute','lab',0x526a81,0xdadbd1,'Expedition jacket|Survey jacket|Field jacket','M01-EXP helmet|M01-EXP helmet|M01-EXP helmet','Research pack|Sample pack|Instrument pack'],
 ['Daudfolk','winter',0x76533f,0xc7a879,'Wolfskin hauberk|Hearth guard|Marsh cloak','Oathkeeper helm|Thorn wrap|Winter watch cap','Saga frame|Pilgrim’s cloak|Trapper sling'],
 ['Wulfshead','hounds',0xc2cbcc,0xe3e5de,'Snow smock|Tracker smock|Winter field coat','Wulfshead respirator|Wulfshead respirator|Wulfshead respirator','Winter pack|Supply pack|Day pack'],
 ['Draugr','watch',0x515740,0xad8859,'Tor watch coat|Ghost webbing|Gate plate','Watch helmet|Marten watch cap|Nightfall hood','Watch radio|Gate sling|Ranger pack'],
 ['Altland','heavy',0x45525f,0xa6b9bc,'Crossing guard|Clerk jacket|Bastion armor','Warden composite helm|Transit cap|Breach helmet','Gate radio|Clerk sling|Ranger pack'],
 ['Ninth Horn','shirt',0x59534c,0xaa9169,'Work shirt|Trapper coat|Scout harness','Marten watch cap|Work cap|Thorn wrap','Market sling|Saga frame|Pilgrim’s cloak']
]
const bodies=[['rogue','ghost','scout'],['toll','bastion','heavy'],['choir','eclipse','ghost'],['vest','scout','heavy'],['tross','reeds','scout'],['lab','ion','scout'],['winter','watch','reeds'],['hounds','ghost','heavy'],['watch','ghost','bastion'],['heavy','shirt','bastion'],['shirt','winter','scout']]
const helmets=[['steel','hood','knit'],['sealed','steel','knit'],['crown','hood','steel'],['optic','steel','knit'],['tross','cap','hood'],['sealed','steel','cap'],['steel','hood','knit'],['wolf','wolf','wolf'],['steel','knit','hood'],['steel','cap','sealed'],['knit','cap','hood']]
const packs=[['sling','bracken','cache'],['pack','cache','sling'],['reliquary','loden','saga'],['pack','cache','sling'],['tross','bracken','sling'],['pack','saga','sling'],['saga','loden','sling'],['saga','bracken','sling'],['pack','sling','cache'],['pack','sling','cache'],['sling','saga','loden']]
export function faction(row){
 if(Number.isInteger(row.team)&&houses[row.team])return row.team
 if(row.player||['Crossings','Relief pool','Bastions','Feast Hall','Barracks','Watch'].includes(row.group))return 3
 if(row.group==='Ninth Horn')return 10
 if(row.group==='Messel')return 9
 const name=row.detail.split(' · ')[0]
 const k=houses.findIndex(([title])=>name===title)
 if(k>=0)return k
 if(name.startsWith('Mimir'))return 5
 if(name.includes('Field Operative'))return 3
 throw new Error('Missing equipment assignment for '+row.name)
}
// Body, helmet, pack. Zero is an empty slot.
// The appearance hash survives rest, streaming, pooling and save restoration.
// Keep the zero-based study IDs for Longhouse, Freight Porter and Night Relay.
export const trossStyle=p=>[0,2,6][(p?.seed??0)%3]
export function issue(row){
 const k=faction(row),d=row.detail
 if(row.player||row.group==='Templates')return [1,1,1]
 if(row.group==='Barracks')return [0,0,0]
 if(row.group==='Bastions')return [3,2,0]
 if(row.group==='Feast Hall'||row.group==='Ninth Horn'&&k===3)return [1,0,0]
 if(k===10)return [/Trapper|Tracker|Forager/.test(d)?2:1,0,0]
 if(k===9)return [2,0,0]
 if(k===8&&/Barkeep|Feast Hall/.test(d))return [1,0,0]
 if(row.group==='Watch'||/On watch|Guard|Sentry|Lookout|Overwatch/.test(d))
  return [[1,1,0],[2,1,0],[1,1,0],[1,1,0],[1,1,0],[2,1,0],[2,1,0],[1,1,0],[3,1,0]][k]
 if(/Quartermaster|Supplier|Provisions|Armorer|Munitions|Dispatcher|Mechanic|Gardener|Grower|Technician|Radio operator/.test(d))
  return [1,k===4?2:0,0]
 if(/trader/i.test(d))return [1,k===4?2:3,2]
 if(k===4&&row.group==='Road crews')return [1,1,1]
 if(/Scout|Hunter/.test(d))return [2,2,3]
 if(/Hydrologist|Research lead|Angler/.test(d))return [2,1,2]
 if(row.group==='Raids'||row.group==='Hideouts'||row.group==='Road crews'){
  const variant=[...row.name].reduce((a,c)=>a+c.codePointAt(0),0)%5
  if(variant===1)return [2,k===7?1:2,2]
  if(variant===2)return [3,k===7||k===3||k===4?1:3,3]
 }
 return [1,1,1]
}
export function kitFor(k,b,h,r){
 if(k===5)return {k,body:b?'lab':null,helmet:h?'mimir':null,pack:r?'research':null}
 return {k,body:b?bodies[k][b-1]:null,helmet:h?helmets[k][h-1]:null,pack:r?packs[k][r-1]:null}
}
export const sealed=h=>['tross','optic','respirator','sealed','wolf'].includes(h)
const cache=new Map()
function built(name,mat,fn){
 if(!cache.has(name)){
  const kit=batch(mat,8),part=kit.part(kit.root,name)
  fn(kit,part);kit.finish(panelUV);cache.set(name,part)
 }
 return cache.get(name).clone()
}
// Fold the side returns under the face of a pouch or strap.
function foldedPanel(){
 const points=[],uv=[],indices=[]
 for(const [j,z,w,r] of [[0,-.5,.79,.17],[1,-.26,1,.21],[2,.23,.98,.24],[3,.5,.79,.33]]){
  const row=[[-1+r,-1],[1-r,-1],[1,-1+r],[1,1-r],[1-r,1],[-1+r,1],[-1,1-r],[-1,-1+r]]
  row.forEach(([x,y],i)=>{
   let a=j*8+i,b=j*8+(i+1)%8
   points.push(x*w*.5,y*w*.5,z);uv.push(.5+x*.45,.5+y*.45)
   if(j)indices.push(a-8,b-8,a,a,b-8,b)
  })
 }
 for(let i=1;i<7;i++)indices.push(0,i+1,i,24,24+i,25+i)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals()
 return g
}
const curved=new WeakMap()
function tailorBag(bag,type){
 bag.traverse(o=>{
  if(!o.isMesh)return
  if(!curved.has(o.geometry)){
   const g=o.geometry.clone(),v=g.attributes.position
   for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
    const edge=Math.min(1,Math.abs(x)/.18),height=Math.max(-1,Math.min(1,(y-.35)/.19))
    const round=type==='tross'?.6:1
    v.setXYZ(i,x*(1-.125*height**2*round)*(type==="bracken"||type==="loden"?.79:.95),y-.018*edge**2*round,z+(.014*edge**2+.006*height**2)*round)
   }
   g.computeVertexNormals();curved.set(o.geometry,g)
  }
  o.geometry=curved.get(o.geometry)
 })
}
const cube=foldedPanel(),weave=new Map()
function cloth(color){
 if(!weave.has(color)){
  const m=new T.MeshLambertMaterial({color,map:canvasWeave(),side:T.DoubleSide,flatShading:true})
  m.userData.woven=true
  weave.set(color,m)
 }
 return weave.get(color)
}
function block(root,c,x,y,z,w,h,d,rz=0,rx=0){
 const m=new T.Mesh(cube,cloth(c));m.position.set(x,y,z);m.rotation.set(rx,0,rz);m.scale.set(w,h,d);root.add(m);return m
}
function loft(root,c,rows,n=12){
 const P=[],uv=[],ix=[]
 rows.forEach(([y,w,d,z=0,tilt=0],i)=>{
  for(let j=0;j<=n;j++){
   let a=j*Math.PI*2/n,l=P.length/3
   P.push(Math.sin(a)*w,y+tilt*Math.cos(a),Math.cos(a)*d+z);uv.push(j/n,i/(rows.length-1))
   if(i&&j)ix.push(l-n-2,l-n-1,l,l-n-2,l,l-1)
  }
 })
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals()
 const obj=new T.Mesh(g,cloth(c));obj.userData.local=true;root.add(obj);return obj
}
function headgear(h,k,style){
 const [,key,dye,trim]=houses[k],hat=new T.Group(),ink=0x282728
 if(h==='wolf')return wolfHood()
 if(h==='tross'){
  const mask=built('tross mask/'+style,trossFabric(style),(kit,part)=>trossHead(kit,part,style))
  mask.name='tross mask';return mask
 }
 if(sealed(h))return serviceHelmet(key,h==='respirator'?h:h==='optic')
 let knit=h==='knit',hood=h==='hood',cap=h==='cap',w=cap||knit?.091:.111
 const tilt=hood?.058:cap?.016:.028
 loft(hat,dye,[[.005,w,.128,-.009,tilt],[.041,w+.003,.129,-.009,.013],[.086,w*.92,.108,-.009],[.122,w*.65,.075,-.011],[.143,.029,.036,-.011],[.146,0,0,-.011]])
 loft(hat,knit?dye:ink,[[0,w+.004,.129,-.009,tilt],[.006,w+.007,.132,-.009,tilt],[knit?.042:.018,w+.006,.132,-.009,tilt]])
 if(cap)loft(hat,dye,[[.01,.079,.046,.125,-.01],[.021,.078,.048,.125,-.01],[.024,0,0,.125]],12)
 if(hood){
  loft(hat,dye,[[-.163,.123,.118,-.024],[-.102,.113,.139,-.012],[-.065,.106,.143,-.005],[-.039,.098,.141,-.005]])
  for(let s of [-1,1])block(hat,dye,.088*s,-.049,-.022,.037,.139,.146,s*-.05)
  block(hat,dye,0,-.07,-.088,.151,.131,.074)
 }
 if(!cap&&!knit&&!hood){
  for(let s of [-1,1]){
   block(hat,dye,s*.091,-.036,.011,.025,.102,.076,-s*.14)
   block(hat,ink,s*.084,-.079,.034,.016,.086,.023,-s*.36)
  }
  block(hat,trim,0,.075,.113,.027,.04,.008,0,-.28)
 }
 if(h==='crown')loft(hat,trim,[[.039,.117,.138,-.009,.013],[.061,.116,.135,-.009,.011],[.066,.111,.133,-.009,.01]])
 return hat
}
import {posts} from './cast-issue.js'
import {person} from './appearance.js'
import {breadth,sleeveFit} from './human-frame.js'
import {castHead,neckSocket,headLimits} from './cast-face.js'
const roster=new Map()
for(const [group,rows] of Object.entries(posts))for(const [name,team,b,h,r,gender] of rows){
 const list=roster.get(name)??[]
 list.push({group,team,kit:kitFor(team,b,h,r),gender})
 roster.set(name,list)
}
function post(row){
 const rows=roster.get(row.name)
 return rows?.find(a=>(row.team==null||a.team===row.team)&&(!row.group||row.group===a.group))
}
export function issued(row){
 if(row.kit)return row.kit
 const entry=post(row)
 if(entry)return entry.kit
 const team=row.team??roster.get(row.name)?.[0]?.team
 const spec={detail:'',group:'Road crews',name:'',...row,team}
 if(team==null&&!spec.detail&&!spec.player&&!['Messel','Barracks','Ninth Horn','Feast Hall','Watch','Bastions','Crossings','Relief pool'].includes(spec.group))spec.team=3
 return kitFor(faction(spec),...issue(spec))
}
export function profile(row){
 const fixed=post(row)?.gender
 return person(fixed!=null&&row.gender==null?{...row,gender:fixed}:row)
}
export {breadth}
const headCache=new Map(),patrolFits=new WeakMap()
function fitPatrol(hat,p){
 const source=hat.geometry,key=p.gender+'/'+p.face
 if(!patrolFits.has(source))patrolFits.set(source,new Map())
 const fits=patrolFits.get(source)
 if(!fits.has(key)){
  const g=source.clone(),a=g.attributes.position,{crown,chin}=headLimits(p)
  g.computeBoundingBox()
  const top=g.boundingBox.max.y,scale=hat.scale.y
  // Leave 39 mm above the skull for padding and shell. Keep the eye
  // joint fixed and ease the cloth down around the actual chin.
  for(let i=0;i<a.count;i++){
   const y=a.getY(i),z=a.getZ(i)
   const jaw=T.MathUtils.smoothstep(z,.01,.065)*Math.max(0,1-Math.abs(y+.142)/.082)
   a.setY(i,y+((crown+.039)/scale-top)*T.MathUtils.smoothstep(y,.058,top)
    +((chin-.004)/scale+.142)*jaw)
  }
  // Lower only the Patrol dome's rear courses. Leave the visor, fittings,
  // crown allowance and jaw socket on their existing landmarks.
  const uv=g.attributes.uv
  for(let i=0;i<a.count;i++){
   const col=uv.getX(i)*256-.5,row=Math.round(uv.getY(i)*256-.5)
   if(col>32||row<136||row>151)continue
   const x=a.getX(i),y=a.getY(i),z=a.getZ(i)
   const nape=1-T.MathUtils.smoothstep(z,-.138,.060)
   const low=({136:.04,141:.26,147:.89,149:1,150:1,151:1})[row]||0
   const flare=({141:.12,147:.54,149:1,150:1,151:.92})[row]||0
   a.setXYZ(i,x*(1+nape*flare*.14),y-low*nape*.067,z-.023*nape*flare)
  }
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
  fits.set(key,g)
 }
 hat.geometry=fits.get(key)
}
export function dressFace(head,row,kit=issued(row)){
 const p=profile(row),{k}=kit
 if(!row.player&&k===3&&!row.sample&&row.name&&['Road crews','Watch','Relief pool','Raids','Hideouts'].includes(row.group))p.coat=[0,1,2,1][p.seed%4]
 const alternate=row.player?row.helmetStyle===1:!row.sample&&row.group!=='Tor staff'&&k===3&&!!row.name&&
  Array.from(row.name).reduce((a,c)=>(a*31+c.codePointAt(0))>>>0,0)%3===0
 const helmet=k===5&&kit.helmet?'mimir':k===7&&kit.helmet?'wolf':kit.helmet==='optic'&&alternate?'respirator':kit.helmet
 const masked=sealed(helmet)
 p.hat=helmet||''
 head.clear();head.scale.setScalar(1)
 Object.assign(head.userData,{appearance:p,gender:p.gender,printName:p.name,kit})
 if(!masked)head.add(castHead(p,{covered:!!helmet,asleep:!!row.asleep,neck:row.neck!==false}))
 if(helmet==='mimir')head.add(expeditionHelmet(p))
 else if(helmet){
  const key=k+'/'+helmet+(helmet==='tross'?'/'+trossStyle(p):'')
  if(!headCache.has(key)){
   const hat=headgear(helmet,k,trossStyle(p))
   hat.userData.slot='helmet'
   if(masked){
    hat.scale.set(1,.89,.93);hat.position.z=.014
    const field=helmet==='optic'||helmet==='respirator'
    const bib=loft(hat,field?0x232a39:0x302f2a,field?
     [[-.254,.081,.108,.012],[-.206,.078,.096,.007],[-.148,.073,.078],[-.095,.068,.071],[-.04,.061,.061]]:k===4?[[-.25,.107,.108],[-.15,.085,.083],[-.095,.077,.084],[-.04,.064,.065]]:[[-.25,.071,.071],[-.15,.07,.069],[-.095,.077,.084],[-.04,.064,.065]])
    bib.position.z=-.026;bib.name='Mask lining'
   }
   fitLayer(hat,masked?"shell":"hat",0)
   hat.traverse(o=>{if(o.isMesh)o.geometry.userData.shared=true})
   headCache.set(key,hat)
  }
  const hat=headCache.get(key).clone()
  if(helmet==='optic')fitPatrol(hat,p)
  hat.scale.x=(p.gender?.97:1)*(helmet==='optic'?.945:1)
  if(helmet==='optic'&&(row.player||p.coat!==1))hat.material=fabric(p.helmet?p.helmet-1:p.coat)
  if(helmet==='respirator'&&(row.player||p.coat!==1))hat.material=respiratorFabric(p.helmet?p.helmet-1:p.coat)
  head.add(hat)
 }
 return p
}
// Pack backing panels measured from the torso origin, after tailoring.
// The inside face should bed just into the shirt, coat or padded jacket.
const packFit={pack:.041,sling:.031,bracken:.028,loden:.028,tross:-.031,cache:.025,saga:.027,reliquary:.025}
const garments=new Map()
export function clothFor({body,k},p){
 if(k===5&&body)return researchCloth()
 if(k===7&&body)return snowSuit()
 if(body==='tross')return trossFabric(trossStyle(p))
 if(body==='vest')return fabric(p?.coat??'vest')
 const [,,dye,trim]=houses[k]
 return dyed(body,k,dye,trim)
}
function layer(o,slot){
 o.userData.slot=slot
 o.traverse(child=>{if(child.isMesh)child.geometry.userData.shared=true})
 return o
}
// Make one reusable pattern per garment. In game each named joint is
// already animated by the IK, stair or service solver.
export function layers(kit,service=false,p={gender:0}){
 // Only the issued research rig owns the expedition backpack. A player
 // wearing Ion can still carry any of the ordinary inventory packs.
 const survey=kit.k===5
 if(survey&&(!kit.pack||kit.pack==='research'))return surveyLayers(kit,p)
 const {body,pack,k}=kit,[,,dye,trim]=houses[k]
 const key=[body,pack,k,service,p.gender,k===3?p.coat:k===4||pack==='tross'?trossStyle(p):0,!!kit.loaded].join('/')
 if(garments.has(key))return garments.get(key).clone()
 if(k===7){
  const snow=snowLayers(kit,p.gender)
  garments.set(key,snow)
  return snow.clone()
 }
 const group=survey?surveyLayers({...kit,pack:null},p):new T.Group(),tr=body==='tross'
 if(body&&!survey&&!tr&&body!=='shirt'){
  if(k!==4){
   for(const piece of factionCut(k,body,dye,trim,!!pack)){
    if(k===3)piece.material=fieldWeave(p.coat)
    group.add(layer(piece,piece.userData.joint==='torso'?'collar':k===3?'mantle':'guard'))
   }
  }else for(const [name,obj] of mantle(k,body,dye,trim)){
   const collar=name==='torso'
   obj.name=collar?'Collar':'Mantle'
   obj.userData.joint=name
   if(collar){obj.position.y=.496;obj.scale.y=.85}
   else obj.scale.x=.93
   group.add(layer(obj,collar?'collar':'mantle'))
  }
 }
 if(['heavy','bastion','eclipse'].includes(body)){
  const plates=layer(new T.Group(),'body')
  plates.name='Carrier plates'
  for(let i=0;i<3;i++){
   const y=.17+.042*i,w=.164+.004*i,d=.192+.007*i
   const g=loft(plates,dye,[[y,w*.89,d-.006,.003,-.012],[y+.008,w,d,.003,-.012],[y+.046,w*.98,d-.004,.003,-.012],[y+.05,w*.95,d-.012,.003,-.012]],16).geometry
   const pos=g.attributes.position
   for(let n=0;n<pos.count;n++){
    const z=pos.getZ(n)
    pos.setZ(n,z<0?z*.71:z+.02*Math.sin(n%17*Math.PI/8)**2)
   }
   g.computeVertexNormals()
  }
  group.add(layer(plates,'body'))
 }
 if(pack){
  const bag=pack==='tross'?built('Tross pack/'+trossStyle(p)+'/'+!!kit.loaded,trossFabric(trossStyle(p)),(b,r)=>trossPack(b,r,trossStyle(p),kit.loaded)):fieldPack(pack,k===3)
  bag.name='Backpack'
  tailorBag(bag,pack)
  if(k===3&&body==='vest'&&pack==='pack')fitRadioPack(bag,fieldWeave(p.coat))
  if(!['tross','pack'].includes(pack))bag.children[0].material=packCloth(pack,k,dye,trim)
  const coatInset=tr?(pack==='tross'?.036:.041):body==='shirt'?.013:body?0:.028
  // Raise the complete frame including the cargo socket. The tall stays
  // already reach the base of the neck on the expedition rig.
  bag.position.y+=pack==='tross'?.034:pack==='sling'?.055:.046
  bag.position.z+=(packFit[pack]??.025)+coatInset
  bag.scale.set(.96,.953,.96)
  group.add(layer(bag,'pack'))
 }
 for(const item of group.children){
  if(item.userData.patch)continue // Bound directly to the posed sleeve.
  const slot=item.userData.slot
  fitLayer(item,slot==='body'?'plate':slot==='mantle'?'guard':slot,p.gender)
 }
 garments.set(key,group)
 return group.clone()
}
export function chestFor(kit,service=false,p={gender:0}){
 if(kit.k===5&&kit.body)return jacket(p)
 const tr=kit.body==='tross'
 const core=tr?built('tross coat/'+trossStyle(p),trossFabric(trossStyle(p)),(b,r)=>trossTorso(b,r,trossStyle(p))):uniformChest(kit.k===7?"hounds":kit.body,service&&kit.body==='vest',chestWidth(kit.k))
 const shell=core.children.find(o=>o.isMesh&&!o.name)
 shell.geometry=pattern(shell.geometry,'coat',p.gender)
 return core
}
// A service pose can turn the head far enough to look over a shoulder.
// Keep the neck planted inside the collar while the jaw turns above it.
export function seatNeck(torso,head){
 const face=head.getObjectByName('Visage')
 let neck=torso.getObjectByName('Neck')
 if(!face){neck?.removeFromParent();return}
 const geometry=neckSocket(head.userData.appearance)
 if(!neck){
  neck=new T.Mesh(geometry,face.material)
  neck.name='Neck'
  torso.add(neck)
 }
 neck.geometry=geometry
 neck.material=face.material
}
// A patrol may exchange its entire kit without replacing its skeleton.
// Swap the thigh UVs and pouch together on both sides of that exchange.
export function thighCut(field,name){
 const hips=built('Patrol trousers '+field,fabric(),(batch,root)=>operativeLegs(batch,root,{field}))
 return hips.getObjectByName(name).children.find(o=>o.isMesh).geometry
}
// The field camera can look straight down the sleeve. Cache the capped
// upper cut separately so distant patrol meshes keep their original budget.
export function playerSleeveCut(side){
 const arm=built('Player upper '+side,fabric(),(kit,root)=>operativeSleeves(kit,root,null,side,false,true))
 return arm.children.find(o=>o.isMesh).geometry
}
export function uniformParts(row,kit=issued(row)){
 const head=new T.Group(),p=dressFace(head,{...row,neck:false},kit),width=breadth(p)
 const torso=new T.Group(),arms={},fore={}
 const mat=clothFor(kit,p),tr=kit.body==='tross'
 const core=chestFor(kit,true,p)
 core.name='Jacket'
 if(kit.k!==5||!kit.body)core.children.find(o=>o.isMesh&&!o.name).material=mat
 core.scale.set(width,.953,.96)
 torso.add(layer(core,'body'))
 seatNeck(torso,head)
 const cut=kit.body+kit.k+(kit.body==='vest'?'/'+p.coat:tr?'/'+trossStyle(p):'')
 const hips=built('Service hips '+cut,mat,(batch,root)=>operativeLegs(batch,root,{...tr?leathers:{},field:kit.k===3&&!!kit.body&&kit.body!=='shirt',split:true}))
 hips.name='hips'
 fitLayer(hips,'legs',p.gender)
 for(const s of [-1,1]){
  const arm=arms[s]=built('Sleeve '+cut+'/'+s,mat,(kit,root)=>operativeSleeves(kit,root,kit.part(root,'cuff'),s,true))
  const cuff=fore[s]=arm.getObjectByName('cuff')
  cuff.removeFromParent()
  fitLayer(arm,'arm',p.gender);fitLayer(cuff,'fore',p.gender)
  if(kit.k===3&&kit.body&&kit.body!=='shirt'){
   const sleeve=arm.children.find(o=>o.isMesh)
   sleeve.geometry=printSleeve(sleeve.geometry,s)
  }
  arm.name='arm'+s;cuff.name='fore'+s
  const taper=sleeveFit(p)
  arm.scale.x=arm.scale.z=cuff.scale.x=cuff.scale.z=taper
  if(kit.body!=='shirt'){
   const band=built('wrist band',cloth(0x362e26),(kit,root)=>loft(root,0x362e26,[[-.31,.039,.047],[-.289,.05,.052],[-.275,.051,.053]],8))
   cuff.add(band)
  }
 }
 for(const obj of [...layers(kit,true,p).children]){
  const joint=obj.userData.joint
  if(joint?.startsWith('arm')){
   const s=Number(joint.slice(3)),arm=arms[s]
   seatMimirPatch(obj,arm.children.find(o=>o.isMesh),s)
   arm.add(obj)
  }
  else {obj.scale.x*=width;torso.add(obj)}
 }
 return {p,kit,width,torso,hips,head,arms,fore}
}
