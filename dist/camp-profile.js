import {paths} from './routes.js'
import {dist,places,verge} from './sector.js'
import {localityAt,biome} from './biomes.js'
export const roles=['Hunting camp','Checkpoint','Supply depot','Lookout','Research post','Aid station','Outpost','Salvage yard']
const stops=new Set(places.map(p=>p.id))
const roads=paths.filter(([a,b])=>stops.has(a)&&stops.has(b))
function freightGap(x,z){
 let best=Infinity
 for(const [,,p] of roads)for(let i=2;i<p.length;i+=2){
  const a=p[i-2],b=p[i-1],u=p[i]-a,v=p[i+1]-b
  const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))
  best=Math.min(best,(x-a-u*t)**2+(z-b-v*t)**2)
 }
 return Math.sqrt(best)
}
const profiles=new WeakMap()
export function profile(h){
 if(profiles.has(h))return profiles.get(h)
 const i=Number(h.id.slice(5)),{x,z}=h,b=biome(x,z)
 const region=b.r<640?'mid':b.n+b.s>b.w+b.e?z<0?'n':'s':x<0?'w':'e'
 const pool={n:[4,3,5,2,6],s:[7,5,4,3,6],w:[0,2,7,0,5],e:[3,4,6,7,2],mid:[0,6,5,2,7,3,1,4]}[region]
 const gap=freightGap(x,z)
 const role=verge(x,z)<19?(gap<105?1:gap>205?3:6):pool[(i+Math.abs(x+z*3))%pool.length]
 const hub=places.reduce((a,q)=>dist(h,a)<dist(h,q)?a:q)
 const pr={roadside:verge(x,z)<19,role,gap,region,locality:localityAt(x,z),hub:hub.id,number:i+1}
 profiles.set(h,pr)
 return pr
}
