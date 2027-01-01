// Both crossings use the same stone courses. Distances are measured
// outwards from the centre of the blade, independently of the realm.
import {monument} from './monument.js'
import {stairProfile} from './stair-profile.js'
const {abs,min,max,cos,sin,PI,atan2}=Math
export const steps={edge:monument.apron,width:1.08,count:5,run:.32,rise:.192}
export const gateTime=1.94,clearTime=.72
export function gateStairs(z,base,registry=stairProfile()){
 for(const face of [1,-1])registry.register({...steps,edge:z+face*steps.edge,dir:-face,base})
 return registry
}
const clamp=x=>min(1,max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
export function ascent(d){
 return steps.count*steps.rise*clamp((steps.edge+.12-d)/(steps.count*steps.run))
}
// One pulse per face. The opposite opening should stay asleep.
export function stir(d){
 return smooth((4.1-d)/1.78)
}
// Follow the same centre line in both directions. At the last contact
// even a long gun and the trailing pack are behind the black surface.
export function throughGate(start,elapsed,inbound=false){
 const duration=(start-1.04)/1.31
 const f=clamp(elapsed/duration)
 const u=inbound?1-f:f
 const d=start+(1.04-start)*u
 return {d,lift:ascent(d),travel:(start-1.04)*f,
  walk:smooth(f*9)*(inbound?1-smooth((f-.86)/.14):1),
  wake:stir(d)*smooth((d-1.04)/.87),hidden:d<=1.045}
}
export function passage(p,z){
 const side=p.z>z?1:-1
 return {gate:true,age:0,side,z,x:p.x,start:abs(p.z-z),duration:gateTime,
  yaw:p.yaw,pitch:p.pitch,stance:p.stance||0,lean:p.lean||0}
}
export function walkView(s){
 const t=s.age,turn=smooth(t/.84)
 const yaw=s.side===1?0:PI
 const u=clamp(t/gateTime),d=s.start+(1.97-s.start)*u
 const stride=(steps.edge-d)/steps.run
 const lift=ascent(d)
 const weight=smooth(t/.28)
 const dip=weight*(.024*cos(stride*2*PI)-.065*smooth((u-.48)/.38))
 return {x:(s.x+.47*s.lean*cos(s.yaw))*(1-turn)+.029*weight*sin(stride*PI),
  z:s.z+s.side*d-.47*s.lean*sin(s.yaw)*(1-turn),d,lift,
  eye:1.67+lift+dip-.59*s.stance*(1-turn),
  yaw:s.yaw+turn*atan2(sin(yaw-s.yaw),cos(yaw-s.yaw)),
  pitch:s.pitch*(1-turn)+turn*(.095-.164*u)+.009*weight*cos(stride*2*PI),
  roll:-.197*s.lean*(1-turn)+.012*weight*sin(stride*PI),
  shroud:smooth((u-.51)/.42),wake:stir(d)}
}
export function gateCamera(cam,s,base,fov){
 const v=walkView(s)
 cam.rotation.set(v.pitch,v.yaw,v.roll,'YXZ')
 cam.position.set(v.x,base+v.eye,v.z)
 cam.position.opticZoom=0
 if(cam.view?.enabled)cam.clearViewOffset()
 cam.fov=fov
 cam.updateProjectionMatrix()
}
