// Unit-mass spring, or equivalently a torsional spring with unit inertia.
// Integrate once on the scene clock, so frame drops, replay, and seeking
// to a pose all produce the same load transfer and settling response.
// omega is the natural frequency (rad/s), damping is a fraction of critical.
export function springTrack(duration,omega,damping,drive){
 const hz=Math.max(300,Math.ceil(omega*8)),dt=1/hz
 const n=Math.ceil(duration*hz),samples=new Float64Array(n+1)
 let x=drive(0),v=0
 samples[0]=x
 for(let i=1;i<=n;i++){
  const force=omega*omega*(drive(i*dt)-x)-2*damping*omega*v
  v+=dt*force
  x+=v*dt
  samples[i]=x
 }
 return t=>{
  const u=Math.max(0,Math.min(n,t*hz)),j=Math.floor(u)
  return samples[j]+(u-j)*(samples[Math.min(j+1,n)]-samples[j])
 }
}
