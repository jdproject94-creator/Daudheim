import {skirt} from './route-skirt.mjs'
// Rebuild the freight and ambush links after editing the watershed.
// Preserve stop keys, including the independent set of outlaw junctions.
import {writeFileSync} from 'node:fs'
import {paths} from '../dist/routes.js'
import {ground,water} from '../dist/terrain.js'
import {places,verge,safe,regions} from '../dist/sector.js'
import {bridges,bridgeAt} from '../dist/hydrology.js'
import {hideouts} from '../dist/camp-sites.js'
import {crossings} from '../dist/field-command.js'
const {hypot,abs,round,max,min}=Math
const nodes=new Map()
for(const [a,b,l] of paths){nodes.set(a,l.slice(0,2));nodes.set(b,l.slice(-2))}
for(const [id,x,z]of [['pump',607,54],['radio',266,-792],['train',-877,377],['green',-820,-256],['camp-5',-561,329],['camp-4',570,196]])nodes.set(id,[x,z])
const gate=(j,sign=1)=>{
 const {x,z,ew,half}=bridges[j],d=sign*(half+3),u=d*ew,v=d*(1-ew)
 return [[x-u,z-v],[x,z],[x+u,z+v]]
}
const c=i=>[crossings[i].x,crossings[i].z]
const via={
 'camp-3/green':[...gate(5,-1),c(4)],'green/camp-11':[],
 'camp-11/camp-5':[c(0)],'train/haven':[c(5),...gate(6)],
 'haven/camp-5':[...gate(6,-1)],'camp-3/camp-7':[...gate(0,-1)],
 'camp-7/rim-7':[c(10),...gate(11,-1)],'camp-5/camp-10':[c(11)],
 'spire/radio':[c(1),c(9),...gate(1,-1)],'radio/camp-2':[...gate(1),c(12)],
 'depot/pump':[c(6),c(3),...gate(2)],'camp-4/depot':[...gate(2,-1),c(6)],
 'pump/spire':[...gate(2,-1)],'camp-4/camp-12':[c(7)],'depot/camp-6':[...gate(3)],
 'northrise/hoist':[c(13),...gate(5,-1),c(4)],'hoist/west':[c(0),c(11)],
 'west/ford':[c(5),[-409,474],...gate(4,-1)],'burn/void':[c(9),...gate(1,-1)],
 'void/north':[...gate(10,-1),c(10)],'key/claw':[c(7),...gate(2,-1)],
 'claw/cleft':[c(3)],'cleft/sinker':[c(6)],'cross/burn':[c(12),c(1)],
 'camp-11/rim-3':[[ -851,-210 ],...gate(8,-1)],
 'rim-3/rim-1':[], 'rim-3/rim-5':[...gate(18)],
 'camp-12/quarry':[...gate(9)], 'quarry/rim-4':[], 'camp-12/rim-2':[], 'quarry/rim-2':[...gate(12,-1)],
 'camp-5/rim-3':[...gate(15,-1)], 'camp-10/rim-3':[...gate(7,-1)],
 'rim-7/rim-8':[...gate(17)], 'pump/camp-12':[...gate(14)],'camp-9/quarry':[...gate(19,-1)],
 'camp-5/green':[...gate(13,-1)],'green/rim-1':[],'green/rim-3':[...gate(16)]
}
const stops=[...places,...hideouts,...regions().ruins]
const side=1501,N=side*side,index=(x,z)=>round(x/2)+750+side*(round(z/2)+750)
const block=new Uint8Array(N),cache=new Float32Array(N),penalty=new Float32Array(N)
for(const q of stops){
 const r=q.kind==='settlement'?12:8
 for(let x=q.x-r;x<=q.x+r;x+=2)for(let z=q.z-r;z<=q.z+r;z+=2)block[index(x,z)]=1
}
function cost(x,z,i){
 if(cache[i])return cache[i]
 const b=bridgeAt(x,z,2)
 if(b){
  if(abs(b.ew?z-b.z:x-b.x)>1.1)return cache[i]=Infinity
  return cache[i]=1
 }
 if(water(x,z)>.015||water(x+1,z)>.02||water(x-1,z)>.02||water(x,z+1)>.02||water(x,z-1)>.02)return cache[i]=Infinity
 const slope=hypot(ground(x-1,z)-ground(x+1,z),ground(x,z-1)-ground(x,z+1))
 penalty[i]=safe(x,z)?14:0
 return cache[i]=1+min(.63,.11*verge(x,z))+slope*slope*2.2+(block[i]?18:0)
}
const seen=new Int32Array(N),scores=new Float64Array(N),prev=new Int32Array(N)
let stamp=0
function link(a,b,foe){
 const [x,z]=a,[u,v]=b
 const start=index(x,z),end=index(u,v),heap=[]
 if(start===end)return [b]
 function put(i,p){
  let k=heap.length
  while(k&&heap[(k-1)>>1].p>p){heap[k]=heap[(k-1)>>1];k=(k-1)>>1}
  heap[k]={i,p}
 }
 ++stamp
 put(start,0);scores[start]=0;seen[start]=stamp
 while(heap.length){
  const i=heap[0].i,tail=heap.pop()
  if(heap.length){
   let k=0
   while(2*k+1<heap.length){
    let j=k*2+1;if(j+1<heap.length&&heap[j+1].p<heap[j].p)j++
    if(heap[j].p>=tail.p)break
    heap[k]=heap[j];k=j
   }
   heap[k]=tail
  }
  if(i===end){
   let l=[b],p=i,d=0,n=0
   while(p!==start){
    const q=prev[p]
    if(p!==end&&(p-q!==d||n>=13)){l.push([p%side*2-1500,Math.floor(p/side)*2-1500]);n=0}
    d=p-q;p=q;n++
   }
   return l.reverse()
  }
  if(seen[i]===-stamp)continue
  seen[i]=-stamp
  const X=i%side*2-1500,Z=Math.floor(i/side)*2-1500
  for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
   const q=i+j+k*side,xx=X+j*2,zz=Z+k*2
   if(seen[q]===-stamp||max(abs(xx),abs(zz))>=1496)continue
   const g=scores[i]+(j*k?2.828:2)*(q===end?1:cost(xx,zz,q)+(foe?penalty[q]:0))
   if(!Number.isFinite(g)||seen[q]===stamp&&scores[q]<=g)continue
   prev[q]=i;scores[q]=g;seen[q]=stamp
   put(q,g+1.17*hypot(xx-u,zz-v))
  }
 }
 throw Error('Unreachable '+a+' '+b)
}
const edges=paths.slice()
for(const key of Object.keys(via)){
 const [a,b]=key.split('/')
 if(!edges.some(([p,q])=>p===a&&q===b||p===b&&q===a))edges.push([a,b,[]])
}
const staged=edges.map(([a,b,l])=>{
 const key=a+'/'+b
 const ok=l.length&&l.every((x,i)=>i<2||i%2||Array.from({length:32},(_,k)=>water(x+(l[i-2]-x)*k/32,l[i+1]+(l[i-1]-l[i+1])*k/32)).every(d=>d<=.012))
 if(ok&&!via[key]&&l[0]===nodes.get(a)[0]&&l.at(-2)===nodes.get(b)[0])return [a,b,l]
 const pts=[nodes.get(a)],foe=!places.some(q=>q.id===a)
 for(const p of [...(via[key]||[]),nodes.get(b)]){
  const q=pts.at(-1)
  if(q[0]===p[0]&&q[1]===p[1])continue
  if(bridgeAt(...p)||bridgeAt(...q))pts.push(p)
  else pts.push(...link(q,p,foe))
 }
 return [a,b,pts.flat()]
})
const out=staged.map(([a,b,line])=>{
 const path=skirt(Array.from({length:line.length/2},(_,i)=>({x:line[i*2],z:line[i*2+1]})))
 if(!path)throw Error('No clear approach between '+a+' and '+b)
 return [a,b,path.flatMap(p=>[p.x,p.z])]
})
writeFileSync('dist/routes.js','// Baked walkable links. Run node tools/reach-roads.mjs and then tools/camp-routes.mjs.\nexport const paths=[\n'+out.map(x=>JSON.stringify(x)).join(',\n')+'\n]\n')
