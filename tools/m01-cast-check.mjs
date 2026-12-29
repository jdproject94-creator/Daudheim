import {cast} from '../dist/inspect-cast.js'
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.Path2D=class {}
const checks={},bad=[],steps=20
let poses=0,tracks=0
for(const e of cast){
 let a
 try{
  a=await e.create()
  for(const [clip,sec] of Object.entries(a.clips)){
   checks[clip]=(checks[clip]||0)+1
   tracks++
   for(let i=0;i<=steps;i++){
    a.pose(clip,sec*i/steps);a.root.updateMatrixWorld(true)
    a.root.traverseVisible(o=>{
     if(!o.matrixWorld.elements.every(Number.isFinite)||Math.abs(o.matrixWorld.determinant())<1e-13&&o.geometry?.userData.pattern)throw Error(clip+' '+i+' bad transform '+o.name)
     if(o.isMesh&&!o.geometry.attributes.position.array.every(Number.isFinite))throw Error(clip+' '+i+' bad mesh '+o.name)
    })
    poses++
   }
  }
 }catch(err){bad.push([e.name,err.message]);if(bad.length<4)console.error(e.name,err.stack)}
 finally{a?.dispose?.()}
}
console.log(JSON.stringify({actors:cast.length,tracks,poses,checks,bad}))
if(bad.length)process.exitCode=1
