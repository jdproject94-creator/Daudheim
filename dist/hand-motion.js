// Equipment paths in camera centimetres. Interpolate with monotone
// slopes so the fingers stop at contact without overshooting the prop.
const {min,max}=Math
const s=(a,b,p)=>{const t=max(0,min(1,(p-a)/(b-a)));return t*t*(3-2*t)}
const mix=(a,b,u)=>a+(b-a)*u
const pulse=(a,b,c,d,x)=>s(a,b,x)*(1-s(c,d,x))
function place(g,x,y,z,a=0,b=0,c=0){
 g.position.set(x,y,z)
 g.rotation.set(a,b,c,'YXZ')
 return g
}
function motionTrack(keys){
 const slopes=keys.map((k,i)=>k.map((v,j)=>{
  if(!i||i===keys.length-1||!j)return 0
  const a=keys[i-1],b=keys[i+1],u=(v-a[j])/(k[0]-a[0]),w=(b[j]-v)/(b[0]-k[0])
  return u*w>0?2*u*w/(u+w):0
 }))
 return (g,time)=>{
  const t=min(keys.at(-1)[0],max(0,time))
  let i=0
  while(i<keys.length-2&&keys[i+1][0]<t)i++
  const a=keys[i],b=keys[i+1],dt=b[0]-a[0],u=(t-a[0])/dt
  function sample(j){
   return mix(a[j],b[j],u*u*(3-2*u))+u*(1-u)*dt*((1-u)*slopes[i][j]-u*slopes[i+1][j])
  }
  place(g,sample(1),sample(2),sample(3),sample(4),sample(5),sample(6))
 }
}
export {s,mix,pulse,place,motionTrack}
