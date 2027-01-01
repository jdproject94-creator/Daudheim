// One valley clock for the light inside the cloud, its ground channel
// and the arrival of thunder. A return stroke reuses its leader's path.
const {sin,cos,exp,floor,max}=Math
const bursts=[
 [0,.38,.94,2.17,2.63,3.01,3.74],
 [0,.55,1.02,1.42,2.65,3.16,4.24],
 [0,.41,1.47,1.99,2.38,3.55,4.03]
]
export const period=5.16
export function strike(c,t,out){
 const clock=t+c.key*.47+1e-9,cycle=floor(clock/period),phase=clock-cycle*period
 const stops=bursts[((cycle+c.key)%3+3)%3]
 let j=stops.length-1
 while(j&&phase<stops[j])j--
 const id=cycle*stops.length+j,age=max(0,phase-stops[j])
 const seed=Math.imul(id+1,137)+c.key*79
 const echo=.116+.029*sin(seed)
 const power=j===0||j===3?1:j===1||j===5?.62:.84
 const peak=exp(-max(0,age-.048)*21)
 const follow=age<echo?0:exp(-max(0,age-echo-.026)*25)
 out.time=t;out.id=id;out.age=age;out.seed=seed;out.power=power
 out.flash=power*(peak+follow*(.44+.21*cos(seed)))
 out.heat=power*exp(-age*6.2)
 const az=seed*2.39996
 const reach=c.radius*(.29+.47*(.5+.5*sin(seed*13.21)))
 out.dx=cos(az)*reach
 out.dz=sin(az)*reach
 const next=(stops[j+1]??period)-phase
 out.sheet=max(out.heat,1-next/.145)
 return out
}
