const {abs,max,min,cos,sin,PI,sqrt}=Math
const mix=(a,b,x)=>a+x*(b-a)
export function sculpt(p,groom,v,strip){
 const {face,hair:h,gender:f}=p
 const eye=[38,38,38,38,33,33,33,33,36,36,36,36,33,33,33,33][face+8*f]
 const breadth=[.995,1.02,.95,.99,.975,1,.97,1][face]*(1-.047*f)
 const jaw=[.94,1,.85,.96,.91,.9,.93,.97][face]*(1-.087*f)
 const nose=[17,19,18,20,18,16,14,17][face]-f*2
 // Millimetres relative to the eye line. Half width, temple, face, nose, occiput, atlas row.
 const rings=[
 [-122,0,66,66,0,66,94],[-117,33,43,86,0,23,91],
 [-103,53,14,91,0,-10,86],[-87,65,-9,91,0,-35,81],
 [-77,67,-13,94,0,-57,77],[-70,68,-15,97,0,-68,74],
 [-63,69,-16,95,1,-77,69],[-51,70,-16,95,9,-88,63],[-45,71,-16,95,nose*.88,-93,60],
 [-40,72,-16,94,nose,-97,58],[-32,75,-15,94,nose*.80,-103,51],
 [-17,78,-14,96,11,-108,eye+9],[0,77,-13,92,7,-110,eye],
 [12,77,-13,99,1,-110,eye-6],[29,79,-13,97,0,-108,eye-13],
 [52,80,-14,93,0,-103,10],[74,76,-15,85,0,-95,5],
 [92,67,-15,72,0,-82,3],[109,50,-14,51,0,-63,2],
 [119,29,-13,25,0,-42,2],[123,0,-12,-12,0,-12,2]]
 for(let r of rings)r[1]*=breadth*mix(jaw,1,min(1,max(0,(r[0]+110)/80)))
 const point=(x,y,z,u,t,l)=>v(.001*x,1.661+y*.001,.012+.001*z,u,t,l,'head')
 const angles=[0,.105,.215,.406,.626,.865,1.145,1.39,PI/2,1.96,2.35,2.75,PI]
 function surface(r,a){
  const [y,w,z,d,n,back]=r,b=cos(a),q=abs(sin(a))
  let depth=b<0?z+b*(z-back):z+(d-z)*b**.81+n*max(0,1-q*(y< -36?4.1:5.2))
  // A shallow socket under each brow. The cheek and brow turn away
  // from the frontal plane before reaching the temple.
  if(b>0){
   const outer=min(1,max(0,(q-.43)*2.5))*b
   if(y===0)depth-=5*max(0,1-abs(q-.4)*4)
   if(y===12)depth-=8*outer
   if(y===29)depth-=4*outer
   if(y===-17)depth+=1.5*outer
   if(y===-40||y===-45)depth-=2.5*outer
  }
  if(y===-45&&q>.09&&q<.22)depth+=2
  // Displace the actual jaw surface. Preserve the cheek and lower lip landmarks.
  const size=groom&&!f?[0,0,3,14,6,9,19,28][p.beard]:0
  const taper=[4,5].includes(p.beard)?max(0,1-q*q*2.3):1
  const fall=min(1,max(0,(-y-74+q*21)/45))*taper
  let bulk=size*fall*(.96+.055*cos(31*a))
  // Carry the mandibular angle back under the ear rather than
  // letting the chin run diagonally up into the cheek.
  const angle=max(0,1-abs(y+84)/33)*max(0,1-abs(b-.12)*1.9)
  const cheek=max(0,1-abs(y+26)/25)*max(0,1-abs(b-.53)*2.1)
  return [(w+bulk*.32+angle*1.2)*sin(a),y-bulk-8*angle+4*cheek,depth+max(0,b)*bulk*.48]
 }
 // Side UVs terminate before the ears in the portrait sheet.
 for(let sign of [-1,1]){
  strip(rings,8,(r,a,b,fraction,i,j)=>{
   let [x,y,z]=surface(r,angles[j]*sign),q=abs(sin(angles[j]))
   let span=[10,21,28,32,33,34,34,35,35,35,36,37,37,37,37,37,36,33,27,17,1][i]
   let u=span*(q*.72+min(1,q*1.49)*.28)
   if(j>5&&i>=2&&i<=10)u=mix(min(27,u),38,(j-5)/3)
   point(x,y,z,47.5+sign*u,r[6],1-.035*q)
  },false)
  strip(rings,4,(r,a,b,u,i,j)=>{
   point(...surface(r,angles[j+8]*sign),98+26*u,4+4*i,.98)
  },false)
  // Pinna anchored just behind the jaw hinge.
  strip([[-49,70,3,5],[-39,76,7,12],[-14,82,9,16],[8,81,7,14],[13,76,3,7]],7,([y,x,w,d],a,b,u,i)=>{
   point(sign*(x*breadth+a*w),y,-10+b*d+y*.125,(sign<0?6:89)+b*4,eye+4-y*.395,.86+.14*a)
  },false)
 }
 if(!groom)return
 const style=f?[5,1,7,11,8,12,13,9,14,4,10][h]:h
 function lock(x,y,z,rows){
  strip(rows,8,([dy,w,d,dx=0,dz=0],a,b,u,i)=>point(x+dx+w*a,y+dy,z+dz+d*b,197+56*u,194+57*(1-i/(rows.length-1)),.87+.13*b))
 }
 if(style!==10&&!p.covered){
  const length=[0,0,0,10,0,75,0,0,135,60,0,0,0,111,0][style]
  const volume=[8,4,6,9,13,11,1,4,11,9,0,7,5,8,3][style]
  // Sample the skull for every root. The close crop underneath fills between locks.
  function scalp(a,t,tuft=0,tip=0){
   let b=cos(a),side=abs(sin(a)),wave=sin(a*7+style)+.43*sin(13*a)
   let line=b>.49?65-20*side:b>.1?26-10*side:b>-.34?14:-12+35*b
   if(b>.49)line+=[14*sin(a),-14,9,-18+wave*6,-2,-10,5,8,8,13-36*side,0,-24,7,6,5][style]
   if(b<.49)line-=length*(b>.12?.68:1)
   line+=wave*(length?6:3)
   if(style===11)line=min(line,31)
   let y=mix(line,123,t)-tip,k=0
   while(k<rings.length-2&&rings[k+1][0]<y)k++
   if(y<0&&length)k=max(k,7)
   const r=rings[k].map((n,j)=>mix(n,rings[k+1][j],max(0,(y-rings[k][0])/(rings[k+1][0]-rings[k][0]))))
   const [x,,z]=surface(r,a)
   let pad=(3+volume*(.36+.11*wave)+max(0,-y)*.068+tuft)*sqrt(max(0,1-t*t))
   let lift=(1.25+volume*.62+tuft)*t+(style===4?16:style===0?7:0)*max(0,b)*sin(PI*t)
   return [x+sin(a)*pad+(style===0?8:0)*sin(PI*t),y+lift,z+b*pad-(style===2?8:0)*sin(PI*t)]
  }
  strip([0,.15,.36,.56,.74,.88,.96,1],32,(t,a,b,u)=>point(...scalp(2*PI*(u-.5),t),197+56*u,195+56*(1-t),.63+.16*t),false)
  if(style!==6&&style!==11){
   for(let j=0;j<32;j++){
    let theta=2*PI*(j+.26*sin(7*j))/32,phase=sin(j*171+style),fringe=cos(theta)>.5
    let sweep=style===0?.93:style===9?-.37*Math.sign(sin(theta)):.19*sin(j*.3)+.11
    let drop=(fringe?[15,7,4,19,8,15,0,3,6,16,0,0,4,5,4][style]:length?22:9)*(.68+.51*phase)
    if(!fringe&&abs(cos(theta))<.28&&!length)drop*=.16
    strip([0,.16,.4,.68,.86,1],2,(t,a,b,u)=>{
     const across=u*2-1,arc=theta+across*(.015+.15*sin(t*PI)**.59)+sweep*t+.07*phase*sin(PI*t)
     const rise=(.45+.52*sin(t*PI))*(volume+1+phase*4)*(1-.51*abs(across))
     point(...scalp(arc,t,rise,drop*(1-t)**4),198+j%4*11+u*13,249-t*52,.77+.15*sin(PI*t)+.11*phase-.085*across)
    },false)
   }
  }
  if([0,3,4,5,8,9].includes(style))for(let j=0;j<14;j++){
   let side=j%2?1:-1,theta=side*(.43+.19*(j>>1)),wave=cos(j*31.8+style)
   strip([0,.23,.53,.8,1],2,(t,a,b,u)=>{
    const flow=style===0?-.83:style===4?.51*side:side*(.47+wave*.22)
    const arc=theta+flow*(1-t)+(u-.5)*.42*sin(PI*t)**.7
    const q=.15+.8*t,bulk=(6+volume+wave*5)*sin(t*PI)**.7
    point(...scalp(arc,q,bulk,12*(1-t)),198+u*14+j%4*10,245-t*45,.83+.19*wave+.12*t)
   },false)
  }
  // Narrow tapered locks at the temple, each attached inside the cap.
  if(![6,11].includes(style))for(const side of [-1,1]){
   let fall=length?length*.8+10:style===1?12:25
   let x=side*80*breadth
   lock(x,18,17,[[-fall,2,3,side*(length?9:0),length?-7:0],[-.52*fall,5,length?15:7,side*(length?7:1),0],[3,6,13,side*1,1],[26,5,15,-side*3,3]])
   if(length)lock(side*85*breadth,7,-18,[[-length-19,3,6,side*11,-13],[-length*.61,8,19,side*9,-10],[0,9,24,side*3,0],[32,6,18,-side*1,0]])
  }
  if(style===7)lock(0,82,-79,[[-26,15,17],[0,36,34],[23,30,27],[30,10,10]])
  if(style===11)strip([0,1,2,3],20,(i,a,b,u,j)=>point(a*(91+[0,6,4,-3][i]),43+12*i-10*b+4*cos(u*60),-9+b*(105+[0,6,4,-3][i]),197+56*u,198+i*16,.93))
  if([12,13,14].includes(style)){
   let n=style===12?7:1
   for(let j=0;j<n;j++){
    let w=n>1?22-j*1.6:26
    lock(n>1?5*cos(PI*j):0,(style===14?46:0)-j*26,-104-min(19,j*4),[[-(n>1?23:173),w*.48,w*.52,3,n>1?-5:-26],[-10,w,w,0,-3],[8,w*.85,w*.8],[21,w*.46,w*.43,0,9]])
   }
  }
 }
}
