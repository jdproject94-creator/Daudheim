import * as T from './lib/three.module.min.js'
import {rimPhysics} from './messel-route.js'

// Looking down the bridge is looking south. Local +X is west.
// The visitor centre and works bracket the road. The coach uses the
// parking apron on the far side of the old museum entrance.
export function rimYard(k,rand){
 const {box:b,pipe,blocker,notice,direct,fence,panel}=k
 const {plate,concrete,tread,asphalt,glass:pane,light}=k.surfaces||{}
 const shadow=(x,z,w,d)=>k.floorPanel?.(x,z,w,d,0x080a09,k.occlusion,.041)
 const glow=(x,z,w,d,c)=>k.floorPanel?.(x,z,w,d,c,light,.044)
 const dark=0x192123,steel=0x495454,glass=0x819699,cream=0xdacba6,rust=0x89422c,gold=0xe0a441
 const V=(...v)=>new T.Vector3(...v),R=Math.PI/2
 function solid(x,z,w,d,h,c,m=plate){b(x,h/2,z,w,h,d,c,m);blocker(x,z,w,d,h)}
 function rail(x,z,w,d){
  for(const y of [.46,1.09])b(x,y,z,w,.09,d,steel)
  const n=Math.ceil(Math.max(w,d)/3)
  for(let i=0;i<=n;i++)b(x+w*(i/n-.5),.55,z+d*(i/n-.5),.116,1.16,.116,i%3?steel:gold)
 }
 // The elbow clears the mast posts before meeting the existing footbridge.
 b(12.5,-.16,-17.94,5.1,.318,2.14,steel,tread)
 rail(10,-15.09,.1,7.8);rail(10.85,-11.2,1.7,.1);rail(10.84,-18.96,1.68,.1)
 rail(15.08,-18,.09,2)
 b(11.25,2.95,-14.3,.17,.93,3.7,dark)
 notice(11.14,2.95,-14.3,3.4,.79,-R,'PIT    ↓','ALTLAND    /    280 m')
 for(const side of [-1,1])b(11,1.27,-14.3+side*1.47,.19,.42,.28,gold)
 // Returnees turn into an enclosed staff passage beside the span.
 b(17.1,-.17,-25,5,.32,12,steel,tread)
 for(const z of [-28,-24])b(17.4,1.6,z,4.7,3.2,.18,steel)
 b(19.7,1.6,-26,.2,3.2,4,steel);b(17.4,3.22,-26,4.9,.24,4.45,rust)
 b(17.7,1.5,-26,.18,3,4,dark)
 notice(15,2.83,-26,3.9,.65,-R,'EXIT   →','RÜCKKEHR   /   ALTLAND')
 // Visitor terrace, overlook and service roads. All walking surfaces flush.
 b(3,-2.05,-201,110,4.1,92,0x565952,asphalt)
 b(3,-6,-258,330,11,211,0x333c31)
 rail(-25.5,-155,53,.12);rail(9.35,-155,4.7,.12)
 b(4,-.29,-140.5,6,.58,29,0x736f62,concrete)
 rail(1,-140.5,.1,29);rail(7,-140.5,.1,29);rail(4,-126,6,.12)
 for(let z=-154;z< -126;z+=2)b(4,.006,z,6,.012,.035,dark)
 rail(36.55,-155,42.9,.12)
 rail(-52,-200,.1,90);rail(58,-200,.1,90);rail(3,-245,110,.1)
 const strip=(x,z,w,d,c,y=.012)=>b(x,y,z,w,.012,d,c,y===.012?asphalt:plate)
 strip(13.5,-201,9,87,0x545a5c)
 strip(35,-219,34,32,0x464e51)
 b(-.5,.012,-176,19,.012,34,0x6b6962,concrete)
 for(let i=0;i<18;i++)strip(13.5,-162-4.6*i,.14,2.24,cream,.023)
 for(let i=0;i<11;i++)strip(21+i*2.83,-225,.086,9,0x948c70,.026)
 for(let i=0;i<10;i++)strip(9.6+i*.89,-188,.46,3,0xb5ab8a,.028)
 for(let i=0;i<400;i++)strip(-51+rand()*108,-156-rand()*88,.15+rand()*2,.08+rand()*.41,i%2?0x434644:0x393e3c,.036)
 // Wayfinding along the former museum approach.
 for(const x of [3,24]){
  for(const z of [-172,-183]){
   solid(x,z,.66,2.8,.43,0x49382a)
   for(let j=-1;j<=1;j++)b(x+j*.23,.46,z,.2,.086,2.96,0x895b3a)
   for(const s of [-1,1])b(x,.53,z+s*1.36,.81,.13,.083,steel)
  }
 }
 b(10.48,2.52,-18.81,1.62,.82,.14,dark)
 notice(10.48,2.52,-18.71,1.54,.74,0,'RIM   →','MESSEL   /   140 m')
 b(13.45,2.44,-16.89,2.6,.83,.1,dark)
 notice(13.45,2.44,-16.96,2.53,.79,Math.PI,'LIFT   →','PIT FLOOR   /   280 m')
 // The long offset concrete blades echo the strata in the excavation.
 for(let i=0;i<5;i++){
  const x=-4-4.8*i,z=-181-i*2.6,h=5.4+.69*i,d=34+4*i
  solid(x,z,4.8,d,h,[0x87796a,0x655e57,0x786a5b,0x64574c,0x504a45][i],concrete)
  b(x-2.15,h*.5,z,.52,h+.82,d+3,0x98836a,concrete)
  b(x,h+.13,z,4.81,.29,d+.45,steel)
  b(x,2.18,z+d*.5+.05,4.35,3.63,.12,glass,pane)
  for(let j=0;j<4;j++)b(x-1.98+j*1.25,2.2,z+d*.5+.14,.085,3.75,.09,steel)
  for(let j=0;j<6;j++)b(x,h-j*.22,z+d*.5+.08,4.32,.076,.11,dark)
 }
 for(let i=0;i<17;i++){
  b(-1.56,2.04,-165-i*2,.13,3.39,1.93,i%5===1?0xffb463:glass,pane)
  b(-1.44,2,-164-i*2,.28,4,.18,dark)
 }
 for(let j=0;j<8;j++){
  const z=-166-4*j
  shadow(-1,z,12,15)
  b(-1.39,.37,z,.21,.16,4,steel,plate)
  b(-1.42,2.9,z,.12,.087,4,dark)
  b(.23,3.73,z,.27,.09,1.67,0xffcb83,direct)
  glow(.34,z,4,7,0xe19957)
 }
 b(-.42,3.96,-180,3.96,.35,32,0x423c33,plate)
 notice(-1.38,4.75,-177,16,1.22,R,'GRUBE MESSEL','WELTNATURERBE   /   BESUCHERZENTRUM')
 notice(-3.97,4.57,-163.79,4.19,.89,0,'MESSEL','FOSSILIEN   /   ARCHIV')
 for(let i=0;i<6;i++)solid(.96,-166-5.9*i,.23,.23,3.9,steel)
 // Plaque at the sightline between the observation rail and museum.
 for(const x of [5.82,8.18])solid(x,-165,.14,.18,2.06,steel)
 b(7,1.47,-165,3.13,1.51,.22,0x392e22);blocker(7,-165,3.13,.3)
 plaque(k)
 b(7,2.29,-165,3.44,.12,.72,rust,plate)
 b(7,2.22,-164.83,2.67,.032,.08,0xffcc82,direct)
 for(const x of [5.82,8.18]){
  b(x,.12,-165,.28,.23,.32,dark,plate)
  b(x,.57,-165,.19,.09,.23,rust,plate)
 }
 for(const x of [5,20,31,44]){
  for(const z of [-161,-189,-233]){
   glow(x-1,z,9,12,0xcc9458)
   solid(x,z,.21,.21,5.5,steel)
   b(x-.59,5.5,z,1.46,.14,.23,steel)
   b(x-1,5.39,z,.77,.14,.26,0xffcf80,direct)
   b(x,.56,z,.32,.22,.32,gold)
  }
 }
 // Works beyond the western access road.
 for(let i=0;i<3;i++){
  const x=40+i*6
  solid(x,-175,5.92,27,7+i*1.41,i%2?rust:steel)
  for(let j=0;j<13;j++)b(x-2.36+j*.39,3.4,-161.4,.09,6.8,.14,dark)
  pipe(V(x,6,-172),V(x,14+i*3,-172),1.12,0x524d40)
  b(x,14.1+i*3,-172,.46,.25,.46,0xff3920,direct)
 }
 for(let i=0;i<2;i++){
  const x=-38+i*9
  pipe(V(x,0,-220),V(x,3,-220),4.2,steel)
  pipe(V(x,3,-220),V(x,3.05,-220),3.72,glass)
  blocker(x,-220,8.3,8.3)
 }
 // The personnel stop is fenced off from the public car park.
 for(const x of [8.2,22.2]){
  for(let z=-214;z<=-194;z+=4){
   solid(x,z,.115,.115,2.32,steel)
   if(z< -194)panel(x,1.13,z+2,4,2.21,0x847c67,fence,R,13,8)
  }
  blocker(x,-204,.1,20)
 }
 for(const z of [-193,-191]){
  for(const x of [9,11,16,18]){
   solid(x,z,.23,.23,.98,gold)
   b(x,.71,z,.25,.15,.25,dark)
  }
 }
 notice(8.21,2.7,-195.8,3.6,.92,R,'FELDDIENST','ALTLAND    /    07')
 for(let i=0;i<5;i++){
  const x=-25-i*4
  solid(x,-173,3.2,6,2.5,i%2?rust:steel)
  for(let j=0;j<12;j++)b(x-1.47+j*.26,1.28,-169.96,.084,2.38,.1,0x46423a)
 }
 for(const x of [9,18]){
  solid(x,-240,.39,.39,4.77,steel)
  b(x,4.7,-240,.55,.27,.55,gold,direct)
 }
 b(13.5,4.33,-240,9.1,.63,.35,dark)
 notice(13.5,4.33,-239.78,7.7,.62,0,'AUSFAHRT     /     MESSEL','ALTLAND   •   KONTROLLE')
 panel(13.5,2,-240,9,4,0x91846a,fence,0,27,13)
 blocker(13.5,-240,9,.24)
 // The spruce instances in cut() continue beyond the car park.
 for(const s of [-1,1]){
  glow(18+s*.92,-197.8,2.3,9,0xffd698)
  glow(18+s*.92,-199.7,1,4,0xffdc95)
 }
 for(const x of [5.82,8.18])shadow(x,-165,3,3)
 for(let z=-212;z<=-202;z+=2)shadow(18,z,11,10)
 coach(k)
 k.finish()
 return rimPhysics(k.walls)
}

// A section drawing can still be recognised before the F prompt appears.
function plaque(k){
 if(typeof document==='undefined')return
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=224
 const g=canvas.getContext('2d')
 g.fillStyle='#222b2a';g.fillRect(0,0,512,224)
 for(let x=0;x<512;x++){
  g.fillStyle=x%7?'#96784312':'#0d141655'
  g.fillRect(x,0,1,12+(x*83%129))
 }
 for(let i=0;i<3200;i++){
  g.fillStyle=i%3?'#070b0e42':'#dbb47730'
  g.fillRect((i*73)%512,(i*i*17+i*67)%223,1+i%4,1)
 }
 g.strokeStyle='#af9162';g.lineWidth=3;g.strokeRect(4,4,504,216)
 const line=(x,y,size,str,c='#ead5a1')=>{
  g.fillStyle=c;g.font='bold '+size+'px monospace';g.fillText(str,x,y)
 }
 line(17,27,14,'ALTLAND     /     NATURDENKMAL      07','#c09656')
 line(15,63,35,'GRUBE MESSEL')
 line(17,88,15,'FOSSIL SITE   ·   WORLD HERITAGE 1995')
 line(17,113,14,'48 million years ago, a crater lake')
 line(17,132,14,'formed here. Its mud became oil shale.')
 line(17,163,16,'2042    /    THE OBELISK','#f29a50')
 line(17,184,14,'Drilling struck stone at 229 m.')
 line(17,203,14,'Three weeks later the full 51 m stood exposed.')
 for(let i=0;i<16;i++){
  g.fillStyle=['#927456','#72614b','#b29066','#4a5350'][i%4]
  for(const s of [-1,1])g.fillRect(432+s*65,28+i*9,-s*(14+i*2.8),8)
 }
 g.fillStyle='#e8af65';g.fillRect(425,136,14,35)
 line(406,127,12,'229 m')
 for(const x of [11,501])for(const y of [11,213]){g.fillStyle='#968468';g.fillRect(x-2,y-2,5,5)}
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter
 k.panel(7,1.47,-164.87,2.96,1.31,0xffffff,new T.MeshBasicMaterial({map}))
}

function coach(k){
 const {box:b,pipe,notice,blocker,direct}=k
 const {plate,glass}=k.surfaces||{}
 const green=0x506653,ink=0x161d1f,trim=0xa39875,ochre=0xbb6c23
 const V=(...v)=>new T.Vector3(...v),R=Math.PI/2
 // Front faces the bridge. Open nearside door is centred at z=-202.
 blocker(18,-207,2.74,12.16)
 b(18,.53,-207,2.47,.48,11.92,ink)
 b(18,1.73,-207.95,2.62,2.31,10.08,green,plate)
 b(18,1.65,-201.34,2.62,2.25,.66,green,plate)
 b(18,3.01,-207,2.68,.29,12.12,trim,plate)
 b(18,3.25,-207.8,2.18,.33,4.2,green)
 b(18,1.6,-202,1.28,2.46,1.85,ink)
 b(18,.76,-200.94,2.72,.37,.23,ink)
 b(18,1.94,-200.97,2.46,1.39,.1,0x8a9da0,glass)
 b(18,1.93,-200.88,.09,1.36,.09,ink)
 notice(18,2.79,-200.89,2.36,.4,0,'MESSEL  07','SONDERFAHRT')
 notice(16.655,1.27,-207,3.7,.62,-R,'ALTLAND','FELDDIENST   /   07')
 for(const s of [-1,1]){
  const x=18+s*1.333
  k.beam(V(18+s*.56,1.38,-200.866),V(18+s*.99,2.05,-200.866),.034,.033,ink)
  for(let j=0;j<7;j++){
   b(x,.94,-203.7-j*1.42,.05,.72,.03,ink)
   b(x,.99,-203.98-j*1.42,.08,.053,.22,trim)
  }
  b(x,1.5,-207.98,.05,.13,10,ochre)
  b(x,.69,-207.98,.05,.08,10,trim)
  for(let j=0;j<7;j++){
   const z=-203.68-j*1.42
   b(x,2.26,z,.06,1.19,1.32,ink)
   b(x+.04*s,2.24,z,.04,1.04,1.21,j%3?0x90a1a5:0xc4b9a4,glass)
   b(x+.07*s,2.53,z,.04,.043,1.22,trim)
   b(x+.07*s,2.96,z,.04,.08,.24,ochre)
  }
  for(const z of [-204.12,-210.62]){
   for(const [r,c,offset] of [[.588,ink,0],[.363,0x737367,.06],[.19,green,.1]]){
    pipe(V(x-s*.26,.61,z),V(x+s*(.17+offset),.61,z),r,c)
   }
  }
  b(18+s*.59,1.21,-200.884,1.19,.047,.047,trim)
  b(18+s*1.26,1.94,-200.903,.071,1.42,.064,trim)
  for(const z of [-204.12,-210.62])for(let j=0;j<6;j++){
   const a=j*Math.PI/3
   b(x+s*.255,.61+.25*Math.sin(a),z+.25*Math.cos(a),.054,.075,.075,ink)
  }
  for(let i=0;i<6;i++)b(x+s*.09,1.05+i*.079,-212.2,.035,.045,1.1,ink)
  b(x+s*.026,2.85,-207.95,.11,.06,10.06,trim)
  b(18+s*1.19,.8,-200.78,.16,.09,.06,ochre,direct)
  b(18+s*.91,1.08,-200.92,.63,.31,.13,ink)
  k.flare(18+s*.92,1.08,-200.77,1.7,0xffdb9c)
  b(18+s*.92,1.08,-200.91,.48,.19,.15,0xffda91,direct)
  b(x+s*.16,2.4,-201.16,.24,.47,.19,ink)
  b(x,2.64,-201.4,.5,.07,.09,trim)
  b(x,1.13,-212.98,.12,.43,.14,0xdc452b,direct)
 }
 b(18,1.04,-200.916,1.2,.42,.11,ink)
 for(let i=0;i<5;i++)b(18,.91+.072*i,-200.845,1.15,.029,.04,trim)
 b(18,.72,-200.8,.54,.16,.05,trim,plate)
 for(let i=0;i<3;i++)b(16.97+i*.17,.2+i*.19,-202.27,.36,.086,1.14,trim,plate)
 b(17,2.74,-202.26,.34,.065,1.09,0xffbf78,direct)
}
