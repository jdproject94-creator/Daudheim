// Seconds in the authored clip. An insert is committed at contact, never on exit.
const clamp=x=>Math.max(0,Math.min(1,x))
export function ramp(t,a,b){const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const lead=.48,period=.89,tail=.49
export const loadTime=n=>lead+period*n+tail
export function inserted(t,n){
 return Math.min(n,Math.max(0,1+Math.floor((t-lead-.56+1e-9)/period)))
}
export function wardTrack(r,age,n=3){
 const t=r*loadTime(n),end=lead+n*period
 const phase=Math.max(0,Math.min(t-lead,period*n))
 const u=phase===period*n?period:phase%period
 const up=ramp(t,0,.43)-ramp(t,end+.035,end+tail)
 const away=ramp(t,.075,lead)-ramp(t,end,end+.39)
 const reach=ramp(u,.055,.46)-ramp(u,.59,.865)
 const seat=ramp(u,.41,.56)-ramp(u,.56,.71)
 const pull=ramp(age,.18,.39)-ramp(age,.434,.65)
 const brace=ramp(age,.108,.304)-ramp(age,.49,.775)
 const stroke=10.4*pull
 // Hand, cuff and shell travel as one until the prop passes into shadow.
 const x=5.5*away-5.7*reach,y=-3.9-32*away+29*reach+2.5*seat
 const z=-38.4+stroke+28*away-2.45*reach-.82*seat
 return {phase:u,up,away,reach,seat,brace,stroke,x,y,z,feed:ramp(u,.446,.555),show:t>=lead&&t<end&&u>=.045&&u<.56}
}
export function hull(model,age){
 const t=age-.354,spent=model.spentHull
 spent.visible=t>=0&&t<.38
 if(!spent.visible)return
 spent.position.set(2.72+95*t,-.35+62*t-250*t*t,-15+21*t)
 spent.rotation.set(t*12,t*17,t*5)
}
export function sampleWard(base,model,r,age,n,hip=1){
 const a=wardTrack(r,age,n)
 const brace=a.brace*hip
 hull(model,age)
 base.rotation.z+=-.66*a.up-.102*brace
 base.rotation.x+=.044*a.up+.045*brace
 base.rotation.y+=.258*a.up
 base.position.y+=2.6*a.up-.65*brace
 base.position.x+=2.33*a.up
 base.position.z+=1.8*brace
 // The support wrist leads the lift. The heavier body follows contact
 // and settles before the next reach, including on the final insert.
 const u=a.phase
 const carry=ramp(u,.055,.27)-ramp(u,.27,.442)
 const weight=ramp(u,.455,.578)-ramp(u,.578,.755)
 const settle=ramp(u,.6,.74)-ramp(u,.74,.888)
 base.rotation.z+=.026*carry-.041*weight+.012*settle
 base.rotation.x+=-.011*carry+.011*weight-.006*settle
 base.position.y+=-.24*carry-.28*weight-.12*settle
 base.position.z+=.23*weight-.09*settle
 model.pump.position.z=a.stroke
 model.trigger.userData.press(1-ramp(age,.06,.2))
 model.left.sample(base,model.shell,a)
}
