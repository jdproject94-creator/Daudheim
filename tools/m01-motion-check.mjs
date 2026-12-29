import {fitting,clips} from '../dist/m01-motion.mjs'
import {kitFor} from '../dist/wardrobe.js'
import * as T from '../dist/lib/three.module.min.js'
const n=Number(process.argv[2]||8),max=Number(process.argv[3]||11),wide=process.argv.includes('--full')
const limits={},stats={},worst={},v=new T.Vector3(),w=v.clone()
let samples=0,items=0
function issue(k,x,detail){
 if(!Number.isFinite(x))throw Error(k)
 if(x<=0)return
 stats[k]=(stats[k]||0)+1
 if(!worst[k]||x>worst[k][0])worst[k]=[+x.toFixed(5),detail]
}
const sets=new WeakMap()
function edges(g){
 let l=sets.get(g)
 if(l)return l
 l=[]
 const seen=new Set()
 const a=g.attributes.position,p=a.array,I=g.index.array
 for(let i=0;i<I.length;i++){
  const j=I[i]*3,k=I[i%3===2?i-2:i+1]*3
  const key=Math.min(j,k)*p.length+Math.max(j,k)
  if(seen.has(key))continue
  seen.add(key)
  const d=(p[j]-p[k])**2+(p[j+1]-p[k+1])**2+(p[j+2]-p[k+2])**2
  if(d>.00012)l.push(j,k,1/d)
 }
 sets.set(g,l);return l
}
function strain(mesh,label,id){
 const g=mesh.geometry
 if(!g.bindShape)return
 const e=edges(g.bindShape),p=g.attributes.position.array
 let high=1,low=1
 for(let i=0;i<e.length;i+=3){
  const j=e[i],k=e[i+1],d=((p[j]-p[k])**2+(p[j+1]-p[k+1])**2+(p[j+2]-p[k+2])**2)*e[i+2]
  high=Math.max(high,d);low=Math.min(low,d)
 }
 const range=limits[label]??=[1,1]
 range[0]=Math.min(range[0],Math.sqrt(low))
 range[1]=Math.max(range[1],Math.sqrt(high))
 if(low<.25)issue(label+' compressed',1-Math.sqrt(low),id)
 if(high>2.25)issue(label+' stretched',Math.sqrt(high),id)
}
function extent(part,relative){
 const b=new T.Box3(),inv=new T.Matrix4().copy(relative.matrixWorld).invert(),tx=new T.Matrix4()
 part.traverseVisible(o=>{
 if(!o.isMesh)return
 tx.multiplyMatrices(inv,o.matrixWorld)
 const a=o.geometry.attributes.position
 for(let i=0;i<a.count;i++){
  v.fromBufferAttribute(a,i).applyMatrix4(tx)
  if(v.y>.21&&v.y<.50)b.expandByPoint(v)
 }
 })
 return b
}
for(let k=Number(process.env.START||0);k<max;k++){
 const a=fitting(k,process.env.GUN)
 const get=id=>a.root.getObjectByName(id),shell=j=>j.children.find(o=>o.isMesh&&!o.name)
 const joints=['torso',...['arm','fore','thigh','knee'].flatMap(s=>[s+-1,s+1])].map(get)
 for(let gender=0;gender<2;gender++)for(let b=1;b<=3;b++){
  for(let r=1;r<=3;r++){
   const kit=kitFor(k,b,0,r)
   a.wear(kit,gender)
   a.pose('Idle',0)
   const torso=get('torso')
   const gap=extent(get('Backpack'),torso).max.z-extent(shell(torso),torso).min.z
   issue('pack gap',-gap,[k,b,r,gender]);issue('pack over 25mm',gap-.025,[k,b,r,gender])
  }
  for(const h of (wide?[0,1,2,3]:[b]))for(const r of (wide?[0,1,2,3]:[(b+h)%3+1])){
   const kit=kitFor(k,b,h,r);a.wear(kit,gender);items++
   const neck=get('Neck'),head=a.model.head
   for(const clip of clips)for(let i=0;i<=n;i++){
    a.pose(clip,i/n);samples++
    const id=[k,b,h,r,gender,clip,i]
    for(const j of joints){
     if(!j.matrixWorld.elements.every(Number.isFinite))throw Error('bad pose '+id)
     strain(shell(j),j.name.replace(/-?1/,''),id)
    }
    if(neck){
     const p=neck.geometry.attributes.position,mat=new T.Matrix4().copy(head.matrixWorld).invert().multiply(neck.matrixWorld)
     w.set(0,0,0);let count=0
     for(let i=0;i<p.count;i++)if(p.getY(i)>.668){v.fromBufferAttribute(p,i).applyMatrix4(mat);w.add(v);count++}
     if(count){
      w.divideScalar(count)
      issue('neck offset over 40mm',Math.hypot(w.x,w.z+.018)-.04,id)
     }
    }
   }
  }
 }
 a.dispose()
}
console.log(JSON.stringify({samples,items,stats,worst,limits},null,1))
if(Object.keys(stats).length)process.exitCode=1
