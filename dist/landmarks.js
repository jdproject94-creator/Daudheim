import * as T from './lib/three.module.min.js'
import {cacheModel} from './cache-props.js'
import {ground,levelSite} from './terrain.js'
import {guns} from './arsenal.js'
import {xp} from './orders.js'

import {records,trails,recordingNote} from './recordings.js'

for(const [x,z] of records)levelSite(x,z,7)
const stock={crash:['m43',21,'brake'],ward:['kit',1,'ration'],dish:['battery',1,'wire'],stack:['rounds',8,'scrap'],mill:['m43',23,'coffee'],bell:['ammo',17,'watch']}
const bonuses=[['locket',1],['sample',1],['kit',1],['ammo',16]]
const solids={
 crash:[[0,0,3.21,.98,1.773],[.011,0,1.461,1.762,1.27],[2.302,.245,.851,.493,.591]],
 bell:[[-1.45,0,.5,3.24,2.43],[1.45,0,.5,3.24,2.43]],
 dish:[[0,0,2.34,2.66,2.34],[-2.4,.62,1.4,1.18,.97]],
 stack:[[0,0,2.72,12.1,2.72],[2.43,0,1.62,1.84,2.48],[-2.33,0,1.5,3.15,1.68]],
 ward:[[-2.52,0,.13,2.1,4.31],[2.52,0,.13,2.1,4.31],[0,-2.1,5,2.15,.12],[-1.63,-.16,.9,.57,2.1],[1.63,-.16,.9,.57,2.1]],
 mill:[[-1.34,-1.34,.26,2,.26],[1.34,-1.34,.26,2,.26],[-1.34,1.34,.26,2,.26],[1.34,1.34,.26,2,.26],[0,0,1.77,1.37,1.77]]
}
function clearGlade(trees,x,z,w,d){
 if(!trees?.get)return
 for(let a=Math.floor((x-w)/32);a<=Math.floor((x+w)/32);a++)for(let b=Math.floor((z-d)/32);b<=Math.floor((z+d)/32);b++){
  const key=a+b*2048,src=trees.get(key)
  if(!src)continue
  const keep=[]
  for(let j=0;j<src.length;j+=6)if(Math.abs(src[j]-x)>w||Math.abs(src[j+1]-z)>d)keep.push(...src.subarray(j,j+6))
  if(keep.length!==src.length)trees.set(key,new Float32Array(keep))
 }
}
function bearing(i){return ((i+Math.floor(i/4))%4)*Math.PI/2}
export function buildLandmarks(land){
 land.landmarks=records.map(([x,z,name,art],i)=>{
  const a=bearing(i),s=Math.round(Math.sin(a)),c=Math.round(Math.cos(a))
  const site={x,z,name,i,art,a,id:'signal'+i,kind:'landmark',openX:x+s*3,openZ:z+c*3}
  clearGlade(land.walls.trees,x,z,5,5)
  for(const [dx,dz,w,h,d] of solids[art])land.walls.push({x:x+c*dx+s*dz,z:z+c*dz-s*dx,y:0,w:c?w:d,h,d:c?d:w})
  land.features.push(site)
  return site
 })
}
function live(p,i){
 const c=p.climate
 return !!c&&[c.light<.2,c.rain>.24,c.light>.78,c.fog>.033][i%4]
}
export function hasBonus(p,o,rec){
 return o.kind==='archive'&&!rec?.bonus&&live(p,o.i)
}
export function readArchive(p,o,ui,sound){
 const state=p.cacheState,logs=state.recordings??={},routes=state.trails??={}
 const i=o.i,group=Math.floor(i/4),id='tape'+group,[title,prize]=trails[group]
 const [,,,art]=records[i],[item,count,extra]=stock[art]
 const result=[['tape',1],[item,count],[extra,1]]
 if(logs[i])return result
 logs[i]=true
 const todo=[0,1,2,3].map(n=>group*4+n).filter(n=>!logs[n])
 const label=title+'  ·  '+(4-todo.length)+'/4'
 p.lore.push(recordingNote(i,!todo.length))
 if(todo.length){
  const [x,z,next]=records[todo[0]],a=bearing(todo[0])
  routes[id]={x:x+3*Math.round(Math.sin(a)),z:z+3*Math.round(Math.cos(a)),name:label,desc:'Search the amber case at '+next+'. Four recordings reveal the combination to the squad locker.'}
  ui.notify(label+'   /   Lead filed in Journal')
 }else{
  if(p.chosen===id)p.chosen=''
  delete routes[id]
  const gun=guns[prize]
  result.push([prize,1])
  if(gun)result.push([gun.ammo,Math.min(gun.cap||12,22)])
  ui.notify(title+'   /   Squad locker unlocked')
 }
 xp(p,todo.length?25:90,ui,sound)
 return result
}
export function unlockReserve(p,o,rec,ui){
 if(!hasBonus(p,o,rec))return
 rec.bonus=true
 const [id,n]=bonuses[o.i%4],stack=rec.list.find(a=>a[0]===id)
 if(stack)stack[1]+=n
 else rec.list.push([id,n])
 ui.notify(records[o.i][2]+'   /   Reserve compartment open')
}
export function streamLandmarks(scene,land){
 const amber=new T.MeshBasicMaterial({color:0xff9d38}),green=new T.MeshBasicMaterial({color:0x95ffc1})
 const bulb=new T.SphereGeometry(.071,7,5),nearby=new Map()
 return function update(p,t){
  const range=p.opticZoom?445:177
  for(const o of land.landmarks||[]){
   const d=Math.hypot(o.x-p.x,o.z-p.z)
   let art=nearby.get(o)
   if(d>range+10){
    if(art){scene.remove(art.root);art.shadow.visible=false;nearby.delete(o)}
    continue
   }
   if(!art){
    if(d>range)continue
    const root=cacheModel('site-'+o.art).clone()
    root.position.set(o.x,ground(o.x,o.z),o.z);root.rotation.y=o.a
    const lamp=new T.Mesh(bulb,amber)
    lamp.position.set(-.82,1.29,3)
    root.add(lamp);scene.add(root)
    const shadow=o.shadow??=land.shadow(o.x,o.z,o.art==='crash'?5.9:7,o.art==='crash'?3.65:6)
    shadow.rotation.set(-Math.PI/2,o.a,0,'YXZ')
    let rotor
    if(o.art==='mill'){
     rotor=cacheModel('site-rotor').clone();rotor.position.set(0,7.31,1.01);root.add(rotor)
    }
    art={root,shadow,lamp,rotor,last:t,phase:t*.21+o.i};nearby.set(o,art)
   }
   const {shadow,lamp,rotor}=art,rec=p.cacheState.ledger[o.caseId]
   shadow.visible=d<85
   lamp.visible=d<70&&(!rec||!rec.bonus||!!rec.list.length)
   if(lamp.visible){
    const on=live(p,o.i)&&!rec?.bonus
    lamp.material=on?green:amber
    lamp.scale.setScalar((!rec||on) ? .92+.12*Math.sin(t*3):.56)
   }
   if(rotor){
    art.phase+=Math.max(0,Math.min(.2,t-art.last))*(.21+.23*(p.climate?.rain||0))
    rotor.rotation.z=art.phase;art.last=t
   }
  }
 }
}
