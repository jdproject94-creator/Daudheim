// +Z is south; Three's positive yaw turns the frontage east.
export const lodgeSite={x:34,z:-136,yaw:-Math.PI/4}
export const oldLodgeSite={x:39,z:-140}
export function lodgePoint(room,x,z){
 const c=Math.cos(room.yaw||0),s=Math.sin(room.yaw||0)
 return {x:room.x+c*x+s*z,z:room.z+c*z-s*x}
}
export function lodgeLocal(room,x,z){
 const c=Math.cos(room.yaw||0),s=Math.sin(room.yaw||0),u=x-room.x,v=z-room.z
 return {x:c*u-s*v,z:s*u+c*v}
}
export function lodgeMark(room,p){
 return {...p,...lodgePoint(room,p.x,p.z),yaw:p.yaw===undefined?undefined:p.yaw+(room.yaw||0)}
}
const p=lodgePoint(lodgeSite,0,3.55),q=lodgePoint(lodgeSite,0,7.5)
export const lodgePath=[p,q,{x:22,z:-130.6},{x:16,z:-130.9},{x:9,z:-130.8},{x:2,z:-129.8}]
export function lodgePathDistance(x,z){
 if(x<0||x>36||z< -138||z> -127)return Infinity
 let d=Infinity
 for(let i=1;i<lodgePath.length;i++){
  const a=lodgePath[i-1],b=lodgePath[i],u=b.x-a.x,v=b.z-a.z
  const t=Math.max(0,Math.min(1,((x-a.x)*u+(z-a.z)*v)/(u*u+v*v)))
  d=Math.min(d,Math.hypot(x-a.x-t*u,z-a.z-t*v))
 }
 return d
}
export function lodgeClearing(x,z,pad=0){
 if(x< -2-pad||x>49+pad||z< -151-pad||z> -121+pad)return false
 const p=lodgeLocal(lodgeSite,x,z)
 return Math.abs(p.x)<9.5+pad&&p.z> -5.6-pad&&p.z<8.9+pad||lodgePathDistance(x,z)<1.2+pad
}
