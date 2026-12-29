import {binary} from './life-binary.js'

// Synchronous, private scratch space. No world objects or pointers in saves.
// If WASM compilation is unavailable the original JS solvers remain usable.
let wasm,passable,actor,leg,goalX,goalZ
if(typeof WebAssembly!=='undefined'){
 try{
  const code=Uint8Array.from(atob(binary),ch=>ch.charCodeAt(0))
  const module=new WebAssembly.Module(code)
  wasm=new WebAssembly.Instance(module,{env:{
   distance:Math.hypot,
   probe(x,z,a,b){
    if(!passable(actor,x,z))return -2
    if(!passable(actor,(a+x)/2,(b+z)/2))return -1
    return Math.hypot(goalX-x,goalZ-z)
   },
   openCell:(x,z)=>passable(actor,x,z)?1:0,
   clearLeg:(x,z,u,v)=>leg(x,z,u,v)?1:0
  }}).exports
 }catch(error){console.warn('Using JavaScript navigation and A-Life',error)}
}
export const accelerated=!!wasm
export const resolveScore=wasm?.resolve,chooseIntent=wasm?.intent
const buffer=wasm?.memory.buffer
const capacity=wasm?.limit()||0
const units=wasm&&new Float64Array(buffer,wasm.units(),2*capacity)
const sites=wasm&&new Float64Array(buffer,wasm.sites(),2*capacity)
const ranges=wasm&&{
 start:new Uint32Array(buffer,wasm.starts(),capacity+1),
 index:new Uint16Array(buffer,wasm.matches(),capacity*capacity)
}
function pack(array,rows){
 for(let i=0;i<rows.length;i++){
  array[2*i]=rows[i].x;array[2*i+1]=rows[i].z
 }
}
// Consume before the next spatial query. Records are always in original order.
export function neighbors(squads,camps,box,radius){
 if(!wasm||squads.length>capacity||camps&&(camps.length>capacity||!camps.length))return
 pack(units,squads)
 if(camps)pack(sites,camps)
 wasm.neighbors(squads.length,camps?.length||0,box,radius)
 return ranges
}

const local=wasm&&new Float64Array(buffer,wasm.localPoints())
const field=wasm&&new Float64Array(buffer,wasm.fieldPoints())
export function planNearby(m,tx,tz,open){
 if(!wasm||passable)return
 passable=open;actor=m;goalX=tx;goalZ=tz
 try{
  const length=wasm.planLocal(m.x,m.z,tx,tz,m.dir<0?-1:1),path=[]
  for(let i=0;i<length;i+=2)path.push({x:local[i],z:local[i+1]})
  return path
 }finally{passable=actor=null}
}
export function planBranch(from,to,pitch,clear){
 if(!wasm||leg)return
 leg=clear
 try{
  const length=wasm.search(from.x,from.z,to.x,to.z,pitch)
  if(length<0)return
  const path=[]
  for(let i=length-2;i>=0;i-=2)path.push({x:field[i],z:field[i+1]})
  return path
 }finally{leg=null}
}
