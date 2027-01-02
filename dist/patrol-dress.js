import {seatMimirPatch} from './mimir-gear.js'
import {printSleeve} from './operative-arms.js'
import {releaseBatches} from './patrol-batches.js'
import {pattern} from './m01-patterns.mjs'
import {Group,Vector3} from './lib/three.module.min.js'
import {sleeveFit} from './human-frame.js'
import {convoyLoad} from './convoy-pack.js'
import {sit} from './likeness.js'
import {houses,trossStyle,issued,thighCut,playerSleeveCut,dressFace,breadth,seatNeck,chestFor,clothFor,layers,kitFor} from './wardrobe.js'

// Combat, the inventory turntable and the player shadow use the same
// joints. Keep the arm, hand and ankle sockets alive across wardrobe swaps.
const shell=joint=>joint.children.find(o=>o.isMesh&&!o.name)
// Cargo is unloaded in place on arrival. Include the current load in
// the wardrobe key so a delivery removes the bundle before the next leg.
function convoyKit(m){
 const s=m.s
 if(m.guard||s?.team!==4||s.origin!=null||s.members?.length!==4)return null
 if(m.index<2)return 'escort'
 if(s.missingPack?.includes(m.index===2?'tross-grain':'tross-crate'))return 'tross'
 for(const item in s.cargo)if(s.cargo[item]>0)return m.index===2?'tross-grain':'tross-crate'
 return 'tross'
}
// Torso-local allowance in metres, after the shared garment fit. The
// survey shell is shallower than a plated jacket. The diagonal sling
// contacts a smaller patch of the back than the other rounded packs.
function playerPackInset({body,pack},gender){
 // The integrated Mimir expedition case is a deeper authored pattern.
 // Seat its back against the player's fitted survey shell (NPC rig unchanged).
 if(pack==='research')return -.012+(gender?.002:0)
 const shell=body==='ion'?.022:body==='shirt'?.004:0
 const backing=pack==='pack'?0:pack==='sling'?.009:.006
 return shell+backing+(gender?.002:0)
}
export function patrolDress(k,head,torso,resetCloth){
 const hips=torso.parent,root=hips.parent
 const arms=[],suits=[shell(hips)]
 for(const s of [-1,1]){
  const arm=torso.getObjectByName('arm'+s)
  arms.push({s,arm,upper:shell(arm),fore:shell(torso.getObjectByName('fore'+s))})
  for(const id of ['thigh','knee','hand'])suits.push(shell(hips.getObjectByName(id+s)))
 }
 const cuts=[...suits,...arms.flatMap(a=>[a.upper,a.fore])].map(o=>[o,o.geometry,o.parent.name.replace(/-?1$/,'')])
 let current,last,seated,lastConvoy,raidName
 const fittings=[]
 const base=new Group(),axis=new Vector3(0,1,0),aim=new Vector3()
 base.name='Collar socket';base.position.y=.523
 function bendNeck(){
  if(!base.parent)return
  aim.set(0,-.04,-.018).applyQuaternion(head.quaternion).add(head.position).sub(base.position)
  base.scale.y=aim.length()/.181
  base.quaternion.setFromUnitVectors(axis,aim.normalize())
 }
 function dress(row,kit=issued(row)){
  releaseBatches(root)
  const before=head.userData.printName
  const fitted=!!kit.body&&kit.body!=='shirt'
  const p=dressFace(head,fitted?{...row,neck:false}:row,kit)
  base.removeFromParent();base.clear()
  if(fitted){
   // The stock moves the jaw sideways. The collar stays with the coat.
   const lining=head.getObjectByName('Mask lining')
   if(lining){
    lining.position.set(0,.235,0)
    base.add(lining)
   }else{
    seatNeck(base,head)
    base.children[0].position.y=-base.position.y
   }
   torso.add(base)
   bendNeck()
  }
  if(!row.player&&!row.sample){
   head.userData.printName=before
   sit(row.name,head)
  }
  const width=breadth(p)
  const key=[kit.k,kit.body,kit.pack,width,p.gender,p.coat,kit.k===4?trossStyle(p):0,!!row.player].join('/')
  root.userData.kit=kit
  root.userData.character=row.name
  if(key!==current){
   current=key;resetCloth()
   const mat=clothFor(kit,p)
   for(const [o,g,id] of cuts)if(id!=='hand'){
    const field=fitted&&kit.k===3
    const source=id==='arm'&&row.player?playerSleeveCut(Number(o.parent.name.slice(3))):
     id==='thigh'&&field!==(k===3)?thighCut(field,o.parent.name):g
    o.geometry=pattern(source,id,p.gender)
   }
   const core=chestFor(kit,false,p)
   const mesh=core.children.find(o=>o.isMesh&&!o.name)
   const chest=shell(torso)
   chest.geometry=mesh.geometry
   chest.material=kit.k===5&&kit.body?mesh.material:mat
   chest.scale.set(width,.953,.96)
   chest.position.y=.014
   for(const piece of suits)piece.material=mat
   for(const {arm,s,upper,fore} of arms){
    arm.position.x=s*.201*width
    if(kit.k===3&&fitted)upper.geometry=printSleeve(upper.geometry,s)
    const taper=sleeveFit(p)
    for(const part of [upper,fore]){
     part.material=mat
     part.scale.set(taper,1,taper)
    }
   }
   for(const old of fittings)old.removeFromParent()
   fittings.length=0
   // Keep a separate pack key for each load in the fall/save cache, but
   // fit both to the existing Trossman expedition pack and its shoulder straps.
   const cargo=kit.pack==='tross-grain'||kit.pack==='tross-crate'
   const gear=layers(cargo?{...kit,pack:'tross',loaded:true}:kit,false,p)
   if(cargo)gear.getObjectByName('Backpack').add(convoyLoad(kit.pack))
   for(const obj of [...gear.children]){
    const joint=obj.userData.joint
    if(joint?.startsWith('arm')){
     if(kit.k!==4)obj.scale.x=obj.scale.z=sleeveFit(p)
     const s=Number(joint.slice(3))
     seatMimirPatch(obj,arms.find(a=>a.s===s)?.upper,s)
     torso.getObjectByName(joint).add(obj)
    }
    else{
     if(row.player&&obj.userData.slot==='pack')obj.position.z+=playerPackInset(kit,p.gender)
     obj.scale.x*=width;obj.position.y+=.012
     torso.add(obj)
    }
    fittings.push(obj)
   }
  }
  return p
 }
 function wear(m){
  const who=m.info
  if(!who?.name||head.userData.operative||m.arrival)return
  const atRest=!!m.seat&&m.rest>.5
  const stolen=k===7&&!m.guard?m.s?.stolenFreight?.find(q=>q.carrier===m.index):null
  const convoy=k===4?convoyKit(m):stolen?(stolen.item==='ration'?'tross-grain':'tross-crate'):null
  if(last===who&&seated===atRest&&lastConvoy===convoy&&who.name===head.userData.printName)return
  // A staged raider owns its complete outfit. Only a live assignment
  // registers the portrait, including after a second deployment.
  if(raidName&&raidName===who.name&&m.home?.raid&&!atRest&&!convoy&&head.userData.printName===raidName){
   sit(raidName,head)
   last=who
   if(Object.isExtensible(who))who.gender=head.userData.gender
   return
  }
  raidName=m.staging?who.name:undefined
  last=who;seated=atRest;lastConvoy=convoy
  const group=who.group??(m.guard||m.wire||m.post||m.sentry?'Watch':m.home?m.home.raid?'Raids':'Hideouts':
   m.road?m.s?.shift&&k===3?'Relief pool':'Road crews':undefined)
  const row={...who,team:k,detail:who.detail??who.role??'',group}
  if(m.staging)row.sample=true
  const kit=!convoy?issued(row):stolen?{...issued(row),pack:convoy}:convoy==='escort'?kitFor(4,1,1,0):{...kitFor(4,1,1,1),pack:convoy}
  const p=dress(row,seated?{...kit,helmet:null,pack:null}:kit)
  if(Object.isExtensible(who))who.gender=p.gender
 }
 dress({name:houses[k][0],team:k,sample:true},kitFor(k,1,1,1))
 return {wear,dress,bendNeck}
}
