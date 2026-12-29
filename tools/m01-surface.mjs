// Skin geometry safety checks. Weld only for the measurement, retaining all split normals in the GLB.
// Excludes coplanar overlaps and edge/vertex contacts.
export function auditFactory(T, bind, faces) {
 const pts=[], geom=[], pool=new Map(),edges=new Map(),indices=new Map()
 const prec=1000000
 const weld=(p,mesh,i)=>{
   const id=p.toArray().map(v=>Math.round(v*prec)).join(',')
   if(!pool.has(id)){pool.set(id,pts.length); pts.push([mesh,i])}
   return pool.get(id)
 }
 const refs=bind.map((ps,k)=>ps.map((p,i)=>weld(p,k,i)))
 const parent=pts.map((_,i)=>i)
 const root=i=>i===parent[i]?i:parent[i]=root(parent[i])
 faces.forEach((triangles,mesh)=>{
   for(const tri of triangles){
     const t=tri.map(i=>refs[mesh][i])
     for(let j=0;j<3;j++){
       const a=t[j],b=t[(j+1)%3]
       const key=Math.min(a,b)*pts.length+Math.max(a,b)
       if(!edges.has(key))edges.set(key,{count:0,orientation:0})
       const edge=edges.get(key)
       edge.count++;edge.orientation+=a>b?1:-1
       parent[root(a)]=root(b)
     }
     geom.push({t,mesh,tri,id:geom.length})
   }
 })
 const edgeList=[...edges.values()]
 const counts={vertices:pts.length,edges:edges.size,triangles:geom.length,
  euler:pts.length-edges.size+geom.length,components:new Set(pts.map((_,i)=>root(i))).size,
  boundaries:edgeList.filter(e=>e.count===1).length,nonManifold:edgeList.filter(e=>e.count>2).length,
  flipped:edgeList.filter(e=>e.count===2&&e.orientation!==0).length}
 const v=new T.Vector3(),hit=new T.Vector3(),ray=new T.Ray(),area=new T.Triangle()
 const edgeHit=(a,b,q)=>{
   v.subVectors(b,a)
   const d=v.length()
   if(d<1e-7)return false
   ray.set(a,v.multiplyScalar(1/d))
   if(!ray.intersectTriangle(...q,false,hit))return false
   const length=hit.distanceTo(a)
   return length>1e-6&&length<d-1e-6
 }
 const piercing=(p,q)=>{
   for(let i=0;i<3;i++)if(edgeHit(p[i],p[(i+1)%3],q))return true
   return false
 }
 const sample=points=>{
   let split=0
   for(let m=0;m<points.length;m++)for(let i=0;i<points[m].length;i++){
     const [k,n]=pts[refs[m][i]]
     split=Math.max(split,points[m][i].distanceTo(points[k][n]))
   }
   let zero=0
   for(const g of geom){
     const p=g.verts=g.tri.map(i=>points[g.mesh][i])
     if(area.set(...p).getArea()<1e-11)zero++
     g.box=new T.Box3().setFromPoints(p)
   }
   const sorted=[...geom].sort((a,b)=>a.box.min.y-b.box.min.y)
   const hits=[]
   for(let i=0;i<sorted.length;i++){
     const a=sorted[i]
     for(let j=i+1;j<sorted.length;j++){
       const b=sorted[j]
       if(b.box.min.y>a.box.max.y)break
       if(!a.box.intersectsBox(b.box)||a.t.some(x=>b.t.includes(x)))continue
       if(piercing(a.verts,b.verts)||piercing(b.verts,a.verts)){
         hits.push({a:a.id,b:b.id,point:hit.toArray().map(n=>Math.round(n*1000))})
       }
     }
   }
   return {zero,maxSeamGap:Math.round(split*1e7)/1e7,crossings:hits.length,samples:hits}
 }
 return {counts,sample}
}
