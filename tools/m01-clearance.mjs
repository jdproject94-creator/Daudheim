// Sample head-space volumes at the mouth, nose and eyes. Use actual worn
// triangle corners and edge midpoints, with the head held on the stock.
import * as T from '../dist/lib/three.module.min.js'
import {kitFor,houses} from '../dist/wardrobe.js'
import {fitting,clips} from '../dist/m01-motion.mjs'
const local=new T.Matrix4(),tx=new T.Matrix4(),v=new T.Vector3(),m=new T.Vector3()
let count=0,checks=0
const results={}
for(const k of houses.keys()){
 const a=fitting(k)
 for(let g=0;g<=1;g++)for(let b=1;b<=3;b++){
  a.wear(kitFor(k,b,0,b),g)
  const chest=a.root.getObjectByName('torso')
  const list=[]
  chest.traverse(o=>{
   if(!o.isMesh)return
   const p=o.geometry.userData.pattern
   if(['coat','plate','collar','guard','pack'].includes(p))list.push([o,p])
  })
  for(const clip of clips)for(let step=0;step<=12;step++){
   a.pose(clip,step/12);count++
   local.copy(a.model.head.matrixWorld).invert()
   for(const [o,kind] of list){
    tx.multiplyMatrices(local,o.matrixWorld)
    const p=o.geometry.attributes.position,index=o.geometry.index.array
    let intrusion=0
    function test({x,y,z}){
     if(y<-.098||y>.014||Math.abs(x)>.055||z<.052||z>.105)return
     const ellipse=(cx,cy,cz,w,h,d)=>1-((Math.abs(x)-cx)/w)**2-((y-cy)/h)**2-((z-cz)/d)**2
     intrusion=Math.max(intrusion,ellipse(.03,0,.069,.019,.012,.012),ellipse(0,-.077,.088,.029,.013,.014),ellipse(0,-.044,.095,.015,.023,.012))
    }
    for(let i=0;i<p.count;i++)test(v.fromBufferAttribute(p,i).applyMatrix4(tx))
    for(let i=0;i<index.length;i++){
     const j=index[i],l=index[i%3===2?i-2:i+1]
     if(j>=l)continue
     test(v.fromBufferAttribute(p,j).lerp(m.fromBufferAttribute(p,l),.5).applyMatrix4(tx))
    }
    checks++
    if(intrusion>0){
     const item=results[k+' '+kind]??={bad:0,deep:0}
     item.bad++
     if(intrusion>item.deep){item.deep=intrusion;item.pose=[b,g,clip,step]}
    }
   }
  }
 }
 a.dispose()
}
console.log(JSON.stringify({count,checks,results}))
