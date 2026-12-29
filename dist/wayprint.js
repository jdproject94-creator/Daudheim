// Rasterize metre distances to the actual freight track and its landings.
// The green channel holds the exposed silt mask from the physical dry cuts.
import {paths} from './routes.js'
import {places} from './sector.js'
import {dryBed} from './terrain.js'
import {bridges,bridgeApron} from './hydrology.js'
const {min,max,round,floor,sqrt}=Math,size=1728
// The outer surveyed corner (88, −160) is 182.6 m from the origin.
// Leave the approach and its surface calls on the old survey up to here.
export const gateRadius=184
let data,map
export const freightLines=paths.filter(([id])=>places.some(p=>p.id===id)).map(([,,l])=>l)
for(const {x,z,ew,half}of bridges){
 const a=ew*(half+bridgeApron),b=(1-ew)*(half+bridgeApron)
 freightLines.push([x-a,z-b,x+a,z+b])
}
function bake(){
 data=new Uint8Array(size*size*2)
 for(let j=880;j<size;j++)for(let i=0;i<size;i++)data[2*(i+j*size)+1]=round(255*dryBed(i*2-1728,j*2-1728))
 for(const line of freightLines)for(let k=2;k<line.length;k+=2){
  const x=line[k-2],z=line[k-1],u=line[k],v=line[k+1],a=u-x,b=v-z,m=1/max(.001,a*a+b*b)
  for(let j=floor(min(z,v)/2)-4;j<max(z,v)/2+5;j++)for(let i=floor(min(x,u)/2)-4;i<max(x,u)/2+5;i++){
   const p=i*2-x,q=j*2-z,t=min(1,max(0,(p*a+q*b)*m))
   const key=2*(864+i+(864+j)*size)
   data[key]=max(data[key],255-round(32*sqrt((p-t*a)**2+(q-t*b)**2)))
  }
 }
}
export function wayTexture(T){
 if(!data)bake()
 if(map)return map
 map=new T.DataTexture(data,size,size,T.RGFormat)
 map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true
 return map
}
export function roadDistance(x,z){
 if(!data)bake()
 const a=864+x*.5,b=864+z*.5,i=floor(a),j=floor(b),k=(i+j*size)*2,u=a-i,v=b-j
 const d=(1-v)*(data[k]*(1-u)+data[k+2]*u)+v*(data[k+2*size]*(1-u)+data[k+2*size+2]*u)
 return (255-d)/32
}
