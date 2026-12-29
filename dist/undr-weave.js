// Curved bands share the existing mantle and discharge batches. Coordinates
// are in sculpt units until the crown writer converts them to metres.
const {sin,cos,PI}=Math,turn=2*PI
export function bands(rock,strip){
 const corners=new Float32Array(4*6)
 function emit(i){
  rock(corners[i],corners[i+1],corners[i+2],corners[i+3],.21,corners[i+4],corners[i+5])
 }
 function pair(j,u,x,y,z,X,Y,Z,v=0,V=1,tone=1){
  const k=(j&1)*12,l=12-k
  const left=96.5,base=.5
  corners[k]=x;corners[k+1]=y;corners[k+2]=z;corners[k+3]=tone
  corners[k+4]=(left+95*u)/192;corners[k+5]=(base+95*v)/96
  corners[k+6]=X;corners[k+7]=Y;corners[k+8]=Z;corners[k+9]=tone
  corners[k+10]=(left+95*u)/192;corners[k+11]=(base+95*V)/96
  if(j){
   emit(l);emit(l+6);emit(k)
   emit(k);emit(l+6);emit(k+6)
  }
 }
 // Stagger the broken ends and roll the whole circlet. A bright inner
 // edge gathers above the dropping needles in the warning phase.
 function circlet(c,t,near){
  const n=near?8:4,fall=5.31*c.pulse
  for(let i=0;i<5;i++){
   const start=c.angle-.32*t+turn*i/5
   const lift=20.1-fall+1.06*sin(1.73*t+i*2.4)
   const r=6.33+.87*c.warn+.48*sin(i*3.7+t*.82)
   const span=turn/5*(.88+.064*cos(i*11))
   for(let side=0;side<4;side++){
    for(let j=0;j<=n;j++){
     const u=j/n,b=start+span*u,C=cos(b),S=sin(b)
     const y=lift+1.52*sin(b+t*.37)
     const top=y+1.64+1.76*(1-Math.abs(2*u-1)),low=y-1.42-.41*cos(PI*u)
     const inner=r-.76,lip=r+.38
     if(side===0)pair(j,u,lip*C,top,lip*S,r*C,low,r*S)
     if(side===1)pair(j,u,inner*C,top,inner*S,(inner-.32)*C,low,(inner-.32)*S,0,1,.44)
     if(side===2)pair(j,u,inner*C,top,inner*S,lip*C,top,lip*S,.01,.09,1.45)
     if(side===3)pair(j,u,(inner-.32)*C,low,(inner-.32)*S,r*C,low,r*S,.92,.99,.7)
     if(side===0){
      strip(!j,r*C,low,r*S,(r-.46)*C,low-.56-.86*c.warn,(r-.46)*S,.29+.41*c.warn,.002)
     }
    }
   }
  }
 }
 return {circlet}
}
