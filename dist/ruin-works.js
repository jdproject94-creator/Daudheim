// A camp occupies what remains of an older workplace. Preserve the salvage
// and approaches in its yard. Everything below belongs to its former use.
import {ruinFabric} from './ruin-fabric.js'
import {district} from './field-works.js'
import {biome} from './biomes.js'
import {rng} from './sector.js'
const {floor,cos,sin,PI,max,min}=Math
const tar=0x302f2d,iron=0x64696a,rust=0xa56947,oak=0x977053,
 bone=0xe3d5af,brass=0xc99545,slate=0x596167,coal=0x211f22
const colours={
 n:[0xa3a8ab,0x704f45,0x686461,0xbccfd4],
 e:[0xb7ada0,0x955944,0x816044,0xc1ac7d],
 s:[0x8d817c,0x875449,0x483a35,0x635a55],
 w:[0x969378,0x805948,0x5f5241,0x839250]
}
const sides=[-1,1]
export function ruinWorks(site,i){
 const districtKey=district(site)
 if(!site.outfit||districtKey==='mid')return null
 const [stone,brick,wood,tint]=colours[districtKey]
 const {n,s,w,e}=biome(site.x,site.z)
 const R=rng(Math.imul(i+391,1597334677)^site.x^site.z<<16)
 const {align,block,solid,beam,face,wall,finish}=ruinFabric()
 const variant=(i+floor(i/4)+site.style)%3
 const torn=site.outfit==='burnout'||site.outfit==='strike'||s>.65
 const trim=torn?tar:wood
 const height=.9+R()*.32,fracture=R()
 const survey=site.outfit==='survey',hand=i%2?-1:1
 const side=i===63?-1:hand*(variant===1?-1:1)
 const near=-side*hand
 let shoulder
 const rod=(x,y,z,u,v,q,l=.09,c=iron)=>beam(4,c,[x,y,z],[u,v,q],l)
 const tie=(x,y,z,u,v,q,l=.16,c=trim)=>beam(2,c,[x,y,z],[u,v,q],l)
 function cable(x,y,z,u,v,q,sag){
  let a=[x,y,z]
  for(let j=1;j<=6;j++){
   const f=j/6,b=[x+(u-x)*f,y+(v-y)*f-4*sag*f*(1-f),z+(q-z)*f]
   beam(7,coal,a,b,.045);a=b
  }
 }
 // Rupture the top course, then catch the local weather on the exposed
 // edges. Keep damage on the architecture, clear of the travel surface.
 function crown(x,y,z,width,d){
  const pieces=max(2,Math.ceil(width/.46))
  for(let j=0;j<pieces;j++){
   const u=x+width*((j+.5)/pieces-.5),h=.13+.23*R()
   block(1,j%3?stone:brick,u,y-.03,z,width/pieces-.009,h,d,.88+.16*R())
   if(n>.25)block(7,0xe1edf0,u,y+h-.045,z,width/pieces+.02,n*(.08+.1*R()),d+.064,.84)
   if(w>.25&&R()<.74){
    const t=z+d/2+.025
    face(7,tint,[[u-.15,y+.08,t],[u+.15,y+.14,t],[u+.12,y-.37,t+.054],[u-.036,y-.21-w*R(),t+.08]])
   }
  }
 }
 function ledge(x,y,z,width){
  block(1,stone,x,y,z,width,.18,.71)
  if(n>.22)for(let j=0;j<7;j++){
   const u=x+(R()-.5)*width
   beam(7,0xc6d9df,[u,y+.081,z+.35],[u+.032,y-.11-n*R()*.61,z+.41],.072+.065*R(),.012)
  }
  if(s>.22)block(7,tint,x,y+.15,z,width,.05+s*.07,.67,.93)
 }
 function pier(x,h,d=.71,width=.78){
  solid(1,stone,x,0,width,h,d)
  block(1,slate,x,-.18,0,width+.125,.64,d+.092)
  ledge(x,h-.25,0,width+.18)
  if(e>.25)for(let j=0;j<3;j++)block(1,j%2?stone:slate,x,.41+.32*j,d/2,.66-.13*j,.33,.31-.054*j,.91)
 }
 // A complete load path on the intact side of the arch. The arcade has
 // no floor or threshold, and the minimum spring is above jumping heads.
 function arch(cx,y,r,broken=false){
  const pt=(j,rad,z)=>[cx-rad*cos(j*PI/11),y+rad*sin(j*PI/11),z]
  for(let j=0;j<11;j++){
   if(broken&&j>=3&&j<10)continue
   const a=j===5?.45:.33,ink=j%4?stone:brick
   for(const z of [-.29,.29])face(1,ink,[pt(j,r,z),pt(j+1,r,z),pt(j+1,r+a,z),pt(j,r+a,z)])
   for(const q of [r,r+a])face(1,q===r?slate:ink,[pt(j,q,-.29),pt(j+1,q,-.29),pt(j+1,q,.29),pt(j,q,.29)])
   if(broken&&(j===2||j===10)){
    const k=j===2?3:10
    face(1,ink,[pt(k,r,-.29),pt(k,r+a,-.29),pt(k,r+a,.29),pt(k,r,.29)])
   }
   if(!broken||j<2){
    const u=pt(j,r,0),v=pt(j+1,r,0)
    wall((u[0]+v[0])/2,0,v[0]-u[0],.57,max(u[1],v[1])+a,min(u[1],v[1]))
   }
  }
 }
 function casement(x,base,z,width,h,bars){
  for(const d of sides){
   const a=d*z
   block(5,0xc9c3a9,x,base,a,width,h,.056)
   for(const k of sides)block(2,trim,x+k*width/2,base-.09,a,.12,h+.18,.18)
   block(1,stone,x,base-.13,a,width+.43,.14,.28)
   if(bars)for(let j=-1;j<=1;j++)block(4,iron,x+j*width*.24,base,a+.087*d,.054,h,.055)
   else tie(x-width*.55,base+.11,a+.133*d,x+width*.55,base+h*.73,a+.133*d,.152)
  }
 }
 function stack(x,y,bore){
  const h=y*.66
  solid(0,brick,x,0,bore,h,bore)
  block(0,brick,x,h,0,bore,y-h,bore,.69)
  wall(x,0,bore*.86,bore*.86,y,h)
  for(const t of [.21,.59,.88])block(4,tar,x,t*y,0,bore*(t>.8?.91:1.08),.12,bore*(t>.8?.91:1.08))
  block(0,torn?tar:0x59443e,x,y-.15,0,bore*.81,.25,bore*.81)
  block(7,coal,x,y+.105,0,bore*.55,.01,bore*.55)
  for(let j=-1;j<2;j++)block(0,brick,x+.22*j,y+.09,-bore*.31,.21,.13+.27*R(),.22)
 }
 function ceramic(x,y,z){
  rod(x,y,z,x,y+.56,z,.065)
  for(let i=0;i<3;i++)block(7,i===1?0x789d8f:bone,x,y+.1+.129*i,z,.21,.08,.21,.71)
 }
 function shedWall(x,width,h){
  solid(0,brick,x,0,width,h,.56)
  casement(x,.96,.30,width*.57,h-1.43,variant===1)
  ledge(x,h-.06,0,width+.22)
  crown(x,h+.12,0,width,.58)
 }
 function radio(){
  const h=height*(variant===2?6.5:8.9),x=-1.59
  solid(1,stone,x,0,1.67,1.16,1.28)
  wall(x,0,1.33,.87,h,1.16)
  const profile=y=>.77-.49*y/h
  const lean=y=>y*y*.006*(torn?-2:1)
  for(const z of [-.39,.39]){
   for(const d of sides)rod(x+d*profile(1),1,z,x+d*profile(h)+lean(h),h,z,.135,iron)
   for(let j=0;j<6;j++){
    const y=1+(h-1)*j/6,b=1+(h-1)*(j+1)/6,d=j%2?1:-1
    rod(x+d*profile(y)+lean(y),y,z,x-d*profile(b)+lean(b),b,z,.099,j%2?rust:iron)
    rod(x+d*profile(y)+lean(y),y,z,x+d*profile(y)+lean(y),y,-z,.11)
   }
  }
  const u=x+lean(h)
  rod(u,h-.41,0,u,h+1.71,0,.105,tar)
  // Exposed folded aerials, or a listing reflector whose feed has torn
  // away from its lower arm. Keep the boom attached to the upper saddle.
  if(variant===2){
   const y=h+.56
   const edge=j=>[u+1.15*cos(j*PI/6),y+sin(j*PI/6),.87-.31*sin(j*PI/6)]
   for(let j=0;j<12;j++){
    if(j!==8&&j!==9)face(4,j%4?0xa5a89b:iron,[[u,y,.06],edge(j),edge(j+1)])
    if(!(j%3))rod(...edge(j),u,y+.24,1.32,.054,tar)
   }
   block(4,rust,u,y+.11,1.39,.23,.26,.31)
  }else for(let j=0;j<variant+2;j++){
   const y=h+.23+.42*j,t=1.21-.18*j
   rod(u-t,y,0,u+t,y,0,.086)
   if(j===0)for(const d of sides)rod(u+t*d,y-.31,0,u+t*d,y+.33,0,.069,rust)
  }
  shedWall(1.35,2.95,2.8*height)
  rod(1.85,2.52,0,1.85,4.11,0,.11)
  ceramic(1.85,4.03,0)
  cable(u,h-.53,.39,1.85,4.44,0,variant===2?1.37:1.03)
  shoulder=near<0?[x,h*.6]:[1.85,4.31]
 }
 function works(){
  const h=height*(variant===1?5.63:7.46)
  stack(-1.79,h,1.46)
  const a=2.84+R()*.59
  pier(-.76,a,.91,.58);pier(2.18,a,.91,.69)
  arch(.71,a,1.15,torn&&variant===1)
  const t=a+1.36
  if(!torn||variant!==1)rod(-1.79,t,.12,2.33,t,.12,.24,rust)
  for(let j=0;j<2;j++){
   const x=2.07+.21*j
   rod(x,.09,.47,x,t-j*.64,.47,.16,j?iron:rust)
   rod(x,t-j*.64,.47,x-.55,t-j*.64,.47,.16,rust)
  }
  if(variant!==1){
   for(let j=0;j<6;j++)rod(-2.31,1.5+j*.63,.78,-1.34,1.5+j*.63,.78,.07)
   for(const u of [-2.21,-1.44])rod(u,1.07,.77,u,4.88,.77,.075)
  }
  if(variant===0){
   block(4,iron,-1.79,h-.9,0,1.73,.18,1.71)
   for(const k of sides)rod(-1.79+k*.76,h-.88,.76,-1.79+k*.76,h+.02,.76)
   rod(-2.56,h,.76,-1.01,h,.76)
  }else if(variant===2){
   // An elbow still joins the truncated second flue to the stack.
   rod(-2.82,.2,0,-2.82,3.76,0,.47,rust)
   rod(-2.82,3.61,0,-1.92,3.61,0,.47,rust)
   solid(1,stone,-2.79,0,.62,1.16,.76)
   wall(-2.82,0,.47,.47,3.76,1.16)
  }
  shoulder=near<0?[-1.79,3.47]:[2.18,a]
 }
 function warehouse(){
  const h=3.63*height,a=1.78*height
  for(const k of sides){
   const x=k*2.29
   solid(2,wood,x,0,.36,h,.52)
   block(4,iron,x,.17,0,.41,.76,.55)
   tie(x,h-1.42,0,x-k*1.24,h,0,.22)
   for(const d of sides)tie(0,h+a,d*.56,x*1.21,h-.21,d*.56,.22)
   for(let j=0;j<6;j++){
    const u=j/6,b=(j+1)/6
    if(k>0&&j===variant+1)continue
    const p=(t,z)=>[t*x*1.21,h+a+.11-(a+.21)*t,z]
    const l=k<0?.86:.77-R()*.65
    face(3,slate,[p(u,-.85),p(b,-.85),p(b,l),p(u,l)])
   }
  }
  tie(-2.62,h,0,2.62,h,0,.28)
  wall(0,0,5.24,.29,h+.14,h-.14)
  tie(0,h-.27,0,0,h+a,0,.22)
  for(const k of sides)tie(k*1.21,h,0,0,h+a,0,.146)
  for(let j=0;j<6;j++){
   const x=-2.08+j*.36,l=h-(j>2?R()*1.43:0)
   solid(2,j%2?oak:wood,x,0,.35,l,.21)
  }
  tie(-2.32,.36,.18,-.35,h-.82,.18,.16)
  const x=1.13
  // The hoist cleat and the remains of the high loading shutters.
  block(4,iron,x,h-.32,0,.33,.45,.43)
  cable(x,h-.19,0,x+.19,h-.19,0,.23)
  for(let j=-4;j<=4;j++){
   if(torn&&j<0||j===2&&variant===2)continue
   block(2,j%3?wood:oak,j*.445,h+.13,-.16,.44,max(.16,(1-Math.abs(j)/5)*a-.17),.12)
  }
  if(variant===1){
   tie(-1.45,h+a+.6,0,1.49,h+a+.6,0,.13)
   for(const d of sides)tie(d,h+a*.54,0,d,h+a+.66,0,.12)
   block(2,wood,0,h+a-.13,0,2.11,.65,.32)
   for(let j=-2;j<=2;j++)block(7,coal,.37*j,h+a+.02,.175,.26,.33,.05)
  }
  shoulder=[near*2.29,h]
 }
 function yards(){
  const h=height*5.26,x=-1.82
  solid(1,slate,x,0,1.12,1.1,1.02)
  for(const d of sides)rod(x+d*.33,.6,0,x+d*.21,h+.94,0,.14,iron)
  wall(x,0,.76,.26,h+.94,1.1)
  for(let j=0;j<12;j++)rod(x-.28,1.06+j*.33,0,x+.28,1.06+j*.33,0,.081,rust)
  const slope=[-.85,.1,1.44][variant]
  for(let j=0;j<6;j++)rod(x+.48*j,h+slope*j/6,.235,x+.48*(j+1),h+slope*(j+1)/6,.235,.309,j===4?bone:0xa14938)
  block(4,tar,x,h-.45,.21,.68,.9,.36)
  for(const d of sides)block(7,d<0?0xb57a37:0x586b56,x,h-.13+d*.19,.41,.215,.223,.05)
  shedWall(1.67,2.05,2.91*height)
  block(6,brass,1.67,.37,.31,1.65,.28,.07)
  rod(x,h-1.16,0,1.68,3.06,0,.22)
  if(variant!==0){
   rod(x,h-.91,.08,x-1.05,h-.52,.08,.23,rust)
   block(4,tar,x-.97,h-.7,.08,.27,.45,.32)
   rod(x-.9,h-.67,.22,x,h-1.53,.22,.065)
  }
  const roof=2.91*height+.26
  for(const d of sides){
   tie(1.67,roof+.73,0,1.67+d*1.29,roof-.14,0,.16)
   face(3,slate,[[1.67,roof+.78,-.68],[1.67,roof+.78,.68],[1.67+d*1.29,roof-.09,.68],[1.67+d*1.29,roof-.09,-.68]])
  }
  shoulder=near<0?[x,h-.91]:[1.67,roof]
 }
 function inn(){
  const y=2.83*height,h=y+2.41+R()*.76
  // The old roadside inns were built around a hearth. In the blast
  // belt the flue, attic and room below failed separately. Keep the
  // ground plan, so the relief crew's camp can occupy the same court.
  const damage=site.z>1000&&districtKey==='s'?i%4:-1
  const flue=damage===1?y+.86:damage===2?h+.82:h-.36
  stack(-2.05,flue,.89)
  if(damage===0||damage===2){
   // Close-set remnants of a two-storey fireback, soot black in the
   // throat. Irregular upper courses show where the chimney separated.
   solid(0,brick,.77,0,2.83,y,.56)
   const centre=damage===0?.42:.83
   block(7,coal,centre,.08,.292,1.17,1.04,.05)
   for(const d of sides)block(1,stone,centre+d*.67,.06,.321,.21,1.2,.19)
   for(let j=0;j<7;j++){
    const a=j*PI/7,b=(j+1)*PI/7
    const pt=(t,r)=>[centre+cos(t)*r,1.04+sin(t)*r,.403]
    face(1,j===3?stone:tar,[pt(a,.53),pt(b,.53),pt(b,.77),pt(a,.77)])
    face(7,coal,[[centre,1.02,.33],pt(a,.534),pt(b,.534)])
   }
   ledge(.77,1.83,0,2.91)
   for(let j=0;j<6;j++){
    const u=j*.46-.38,v=(damage===2?j:5-j)/5
    block(0,j===1?tar:brick,u,y-.02,0,.45,.16+v*v*1.55,.57)
   }
  }else shedWall(.77,2.83,y)
  shoulder=near<0?[-2.05,y+.66]:[2.1,y+.12]
  if(damage===2){
   // A single aisle of rafters has slid down against the intact flue.
   for(const d of sides){
    beam(2,trim,[-2.05,h-.78,d*.43],[2.13,y-.21,d*.4],.23,.14)
    beam(2,tar,[-1.9,y+.13,d*.38],[.52,y+1.06,d*.37],.21,.092)
   }
   for(let j=0;j<4;j++)tie(-1.93+.77*j,h-.82-.425*j,-.67,-1.93+.77*j,h-.82-.425*j,.67,.14)
   return
  }
  if(damage===3){
   // Part of the dormer remains above the shuttered room. A buckled
   // section of slate hangs from the high wall rather than spanning it.
   block(2,trim,.51,y+.25,0,1.83,1.78,.54)
   casement(.51,y+.61,.29,1.12,1.16,true)
   tie(-1.79,y+.21,0,2.46,y+.21,0,.25)
   for(const d of sides){
    tie(.51,y+2.92,0,.51+d*1.2,y+1.84,0,.23)
    face(3,slate,[[.51,y+3,-.58],[.51,y+3,.62],[.51+d*1.2,y+1.96,.62],[.51+d*1.2,y+1.96,-.58]])
   }
   beam(2,tar,[-2.11,h-.81,.018],[-.06,h-1.67,.018],.19,.081)
   return
  }
  if(damage===0){
   // Burned-out inn. Only the wall plate, king post and two snapped
   // roof purlins remain. The broken ends have different grain lengths.
   tie(-2.31,y+.08,0,2.3,y+.08,0,.26)
   beam(2,tar,[.22,y-.23,0],[.48,h+.12,0],.24,.11)
   beam(2,trim,[.42,h-.4,0],[-1.77,y+.14,0],.19,.12)
   for(const d of sides)beam(2,tar,[.26,y+.42,d*.13],[1.18,y+1.34+d*.18,d*.18],.19,.054)
   return
  }
  for(const side of sides){
   const lo=side>0&&torn?.58:1
   for(const z of [-.42,.42])tie(.57,h,z,.57+side*2.34*lo,h-(h-y+.14)*lo,z,.22)
   const pt=(f,z)=>[.57+side*2.34*f,h+.13-(h-y+.14)*f,z]
   for(let j=0;j<5;j++){
    const u=j/5,b=(j+1)/5
    if(u>=lo||j===variant&&side<0)continue
    face(3,torn?tar:slate,[pt(u,-.61),pt(b,-.61),pt(b,.67),pt(u,.67)])
   }
  }
  tie(.58,y,0,.58,h,0,.24)
  tie(-2.11,y+.12,0,2.73,y+.12,0,.28)
  for(const d of sides)tie(.58,y+.1,0,.58+d*1.32,y+1.23,0,.16)
  rod(-1.91,y+.95,.32,-.28,y+.95,.32,.113)
  for(const x of [-1.27,-.59])rod(x,y+.96,.32,x,y+.56,.32,.049)
  block(2,wood,-.93,y+.05,.32,1.05,.61,.143)
  block(7,brass,-.93,y+.25,.4,.64,.17,.02)
  if(variant===0||damage===1){
   face(7,stone,[[-1.67,y+.1,-.21],[2.77,y+.1,-.21],[.57,h-.04,-.21]])
   casement(.57,y+.45,.22,.85,.99,false)
   for(const k of sides)tie(.57+k*1.11,y+.15,.27,.57+k*1.11,(y+h)*.5,.27,.12)
  }else if(variant===2){
   for(const d of sides)block(2,wood,.77+1.11*d,.76,.36,.34,y-1.11,.11)
   tie(-2.33,y+.39,.19,.61,h-.12,.19,.15)
  }
 }
 function relay(){
  const h=4.62*height
  for(const d of sides){
   solid(2,trim,d*1.89,0,.37,h+.51,.45)
   block(4,rust,d*1.89,.19,0,.42,.47,.48)
   tie(d*1.89,h-1.24,0,d*1.07,h,0,.175)
   const y=h-.83
   block(2,wood,d*1.91,y,0,1.72,.16,.29)
   for(const k of sides)ceramic(d*1.91+k*.56,y+.13,0)
   if(d<0||variant===2){
    block(4,iron,d*1.92,y-1.27,.34,.88,1.28,.67)
    for(let j=0;j<6;j++)block(4,j%2?tar:slate,d*1.92,y-1.08+j*.153,.38,.98,.086,.72)
    wall(d*1.92,.34,.94,.7,y,y-1.27)
   }
  }
  tie(-2.53,h,0,2.53,h,0,.23)
  wall(0,0,5,.26,h+.12,h-.12)
  for(const x of [-.77,.08,.93])ceramic(x,h+.1,0)
  cable(-2.45,h-.4,.05,2.45,h-.4,.05,variant===1?1.61:.72)
  if(variant!==1)cable(-.77,h+.44,0,1.36,h-.44,0,1.42)
  solid(4,slate,-1.73,.16,1.19,1.71,.78)
  block(6,brass,-1.76,1.22,.568,.97,.23,.058)
  if(variant===2){
   solid(4,iron,1.84,.14,1.11,1.72,.82)
   for(let j=0;j<6;j++)block(7,coal,1.83,.81+j*.105,.56,.77,.052,.05)
  }
  if(site.outfit==='lookout'||site.outfit==='relay'){
   rod(.34,h,0,.34,h+2.43,.13,.124)
   for(const k of sides)rod(.34,h+1.96,.1,.34+k*1.39,h+1.61,.22,.112)
   cable(-1.89,h,0,.34,h+1.71,.11,.45)
  }
  shoulder=[near*1.89,h]
 }
 function clinic(){
  const h=2.93+.53*R()
  for(const x of [-2.43,0,2.43])pier(x,h,.89,.69)
  for(const d of sides){
   const broken=d===1&&variant!==1
   arch(d*1.215,h,.87,broken)
   if(!broken){
    ledge(d*1.21,h+1.16,0,2.44)
    crown(d*1.21,h+1.33,0,2.44,.59)
   }
  }
  if(variant!==2){
   // The upper room ends at a single surviving lancet.
   const v=h+1.34
   for(const x of [-1.98,-.56])block(1,stone,x,v-.04,0,.49,1.19,.57)
   arch(-1.27,v+1.12,.48,torn)
   if(!torn)block(5,0x867f75,-1.27,v,-.036,.85,1.05,.15)
  }
  shoulder=[near*2.43,h]
  block(7,bone,0,h-.37,.467,.62,.79,.067)
  for(const d of [0,1])block(7,0x8e423b,0,h+(d?-.211:-.029),.505,d?.13:.46,d?.49:.13,.024)
 }
 // The survey lab fills the rear of its clearing. Face it across the
 // loading court instead. At Aschenau the diagonal freight track skirts
 // the east end of the old store, leaving only its west bay.
 const x=side*(1.33+1.67*R()),z=-6.72-.34*R()
 if(survey)align(5.33*hand,4.34,side,-hand)
 else align(x,z,hand)
 const kind=site.name.split(' ')[1]
 const work={Funkstelle:radio,Werke:works,Lager:warehouse,Rangierhof:yards,Rasthaus:inn,Relais:relay,Heilstätte:clinic}
 if(!work[kind])return null
 work[kind]()
 // The lower matching return lies on the far side of the former doorway.
 if(survey)align(-hand*5.16,5.39,hand)
 else if(i===63)align(5.38,5.31)
 else align(-side*4.83,-6.67,side)
 const top=1.27+1.21*R(),width=1.02+.6*R()
 solid(1,stone,-.84,0,width,top,.64)
 crown(-.84,top,0,width,.67)
 if(variant===0){
  pier(.69,top+.43,.74,.72)
  tie(-1.34,top-.37,.27,.89,top+.13,.27,.16)
 }else{
  solid(0,brick,.52,0,1.33,1.12,.54)
  crown(.52,1.12,0,1.33,.55)
  if(variant===1)beam(2,trim,[-1.11,top-.74,.11],[-.61,top+1.5,.13],.24,.08)
 }
 // The surviving return may carry a broken tie, a sagging service
 // line or the end of a loading canopy. Keep the opening above a
 // jumping player. The survey camp and the freight bend have no span.
 if(!survey&&i!==63){
  const [sx,sy]=shoulder
  const left=x+hand*sx,right=-side*5.67,cap=3.33+fracture*.92
  const power=kind==='Funkstelle'||kind==='Relais'
  align(0,0)
  block(2,trim,right,top-.32,-6.67,.33,cap-top+.51,.34)
  wall(right,-6.67,.33,.34,cap+.16,top-.32)
  if(power){
   tie(right-.84,cap,-6.67,right+.84,cap,-6.67,.21)
   for(const d of sides){
    ceramic(right+.57*d,cap+.09,-6.67)
    cable(left,sy,z+d*.17,right+.57*d,cap+.52,-6.67,.43+.29*(d+1))
   }
  }else if(!torn&&sy>2.94){
   tie(left,sy,z,right,cap,-6.67,.25)
   const bays=5
   for(let j=0;j<bays;j++){
    const t=j/bays,u=(j+1)/bays
    const pt=(v,d)=>[left+(right-left)*v,sy+(cap-sy)*v+.13-.19*d,z+(-6.67-z)*v+d]
    if(j!==variant&&j%2===0)face(3,slate,[pt(t,-.54),pt(u,-.54),pt(u,.67),pt(t,.67)])
    if(j)beam(2,wood,pt(t,-.61),pt(t,.79),.15)
    const a=pt(t,0),b=pt(u,0)
    wall((a[0]+b[0])/2,(a[2]+b[2])/2,Math.abs(b[0]-a[0]),.28,max(a[1],b[1])+.13,min(a[1],b[1])-.26)
   }
  }else if(i%4===0){
   // Paired timbers remain on the hinge pins of the loading door.
   for(const d of sides)beam(2,trim,[right,cap-.37,-6.67+d*.125],[right-side*1.45,cap-1.12,-6.64+d*.16],.22,.106)
   for(let j=0;j<4;j++)block(2,j%2?tar:wood,right-side*(.1+.31*j),cap-1.08+.08*j,-6.66,.29,.72-.14*j,.124)
  }else if(i%4===1){
   beam(2,tar,[right,cap-.88,-6.67],[right+.21,cap+.82,-6.61],.17,.06)
   beam(2,trim,[right,cap-.43,-6.67],[right-.85*side,cap+.49,-6.71],.15,.065)
  }else if(i%4===2){
   beam(2,trim,[right+.57*side,cap+.43,-6.67],[right-1.41*side,cap-.49,-6.68],.29,.16)
   tie(right,cap-1,-6.67,right-1.13*side,cap-.31,-6.68,.17)
  }else{
   const end=right-side*.94
   tie(right+side*.37,cap-.71,-6.67,end,cap-.16,-6.67,.18)
   face(3,slate,[[right+side*.37,cap-.63,-7.24],[end,cap-.08,-7.24],
    [end,cap-.08,-6.11],[right+side*.37,cap-.63,-6.11]])
   beam(2,tar,[right,cap-1.34,-6.67],[end,cap-.26,-6.7],.12)
  }
 }
 return finish(site.name)
}
