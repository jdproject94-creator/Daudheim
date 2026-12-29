import {marketWorks,tradeShelter} from './field-works.js'
import {installProp} from './expedition-kit.js'
import {mimirResident} from './mimir-suit.js'
import {campRange} from './ranging.js'
import {campLight,fireBed} from './hearth.js'
import {residentAppearance} from './service-kit.js'
import * as T from './lib/three.module.min.js'
import {ground} from './terrain.js'
import {places,rng,rover} from './sector.js'
const {PI,max,min,sin,cos,abs}=Math
const V=(...a)=>new T.Vector3(...a)
const palette={
 Merc:{shell:0x6d704e,band:0xff9032,roof:0x414638,ink:'#544023',light:0xffaa51},
 Scientist:{shell:0xc7d6d1,band:0x6ad8ee,roof:0x28637b,ink:'#174754',light:0x73dafa},
 Seeker:{shell:0x976340,band:0xffcc5e,roof:0x774934,ink:'#703214',light:0xf9bd65}
}
const pitch=0x27261e,iron=0x69706b,slat=0x9d8261,paper=0xe6e1c8
// Settlement pieces share the terrain's worn materials. One batch per
// material, per site. No physics or light updates for distant structures.
export function frontier(scene,kit){
 const {local,world,wall,box,beam,pipe,rect,surface,face,flat,plaque,flush,wood,metal,tin,shade,spill,fire,lit,lampTex}=kit
 const group=new T.Group()
 scene.add(group)
 const sites=[],random=rng(850429)
 const beamTo=(x,y,z,a,b,c,w,col,m)=>beam(V(x,y,z),V(a,b,c),w,w,col,m)
 function solid(x,y,z,w,h,d,col,m){
  box(x,y+h*.5,z,w,h,d,col,m);wall(x,y,z,w,h,d)
 }
 function cases(x,z,n){
  kit.repeat('crates',()=>{
   for(let i=0;i<n;i++){
    const y=.22+i*.441
    box(x,y,z,.95,.42,.61,0x63705a,metal)
    box(x,y+.16,z,1,.08,.66,0x8d946a,wood)
    for(const s of [-1,1]){
     box(x,y-.169,z+s*.306,.956,.023,.019,pitch)
     box(x+s*.323,y+.071,z+.374,.041,.03,.014,0xd19252,metal)
    }
    for(const s of [-1,1]){
     box(x+.331*s,y,z,.038,.44,.68,pitch)
     box(x+.331*s,y+.09,z+.352,.08,.126,.027,iron)
    }
    kit.label(i?'rounds':'gear',x,y,z+.309,.37,.133,i?.021:-.014)
   }
  })
  wall(x,0,z,1,.44*n,.63)
 }
 function bulb(x,y,z,color){
  box(x,y+.09,z,.43,.09,.27,pitch)
  box(x,y,z,.32,.11,.23,color,lit)
  flat(x,.047,z,5.6,5.6,color,spill)
 }
 function tent(pal,scale=1){
  const w=2.12*scale,h=2.54*scale
  flat(0,.018,0,w*2+2,6.5,0x171512,shade)
  flat(0,.043,0,w*2-.12,4,0x373835,wood)
  for(const s of [-1,1]){
   box(w*s,.57,0,.045,1.14,4,pal.shell,wood)
   wall(w*s,0,0,.07,1.72,4)
   rect(V(w*s*.5,(h+1.12)*.5,0),V(0,0,4.4),V(w*s,-h+1.12,0),pal.shell,wood)
   for(const z of [-2.06,0,2.06]){
    beamTo(w*s,0,z,w*s,1.18,z,.067,iron,metal)
    beamTo(w*s,1.14,z,0,h,z,.075,iron,metal)
    if(z)pipe(V(w*s,1.14,z),V((w+.83)*s,.02,z),.016,0x7c705f)
   }
   surface([V(w*s,0,2),V(.85*s,0,2),V(0,h,2),V(w*s,1.14,2)],pal.shell,wood)
   wall((w+.83)*.5*s,0,2,w-.83,1.56,.06)
   for(let i=0;i<6;i++)box(s*(w-.63),.093,i*.39-.63,.84,.107,.385,0x656143,wood)
   pipe(V(s*(w-.99),.157,-.91),V(s*(w-.27),.157,-.91),.152,pal.roof)
  }
  box(0,.57,-2,2*w,1.14,.07,pal.shell,wood)
  wall(0,0,-2,w*2,h,.07)
  surface([V(-w,1.14,-2),V(w,1.14,-2),V(0,h,-2)],pal.shell,wood)
  pipe(V(0,h,2.25),V(0,h,-2.25),.055,iron)
  pipe(V(0,h-.17,1.86),V(0,h,1.86),.016,iron)
  bulb(0,h-.28,1.86,pal.light)
 }
 // Scavenged hardware, bottles, sealed tins and strapped filter boxes.
 // Small items sit on shelf boards and counters, clear of the player route.
 function stock(x,y,z,type,size=1){
  const h=[.211,.219,.141,.25,.27,.252][type]*size,w=.223*size
  if(type===1||type===2){
   const c=type===1?0x47635a:0xb6a574,rad=type===1?.063:.084
   pipe(V(x,y,z),V(x,y+h,z),rad,c,metal,8)
   if(type===1){
    pipe(V(x,y+h,z),V(x,y+h+.035,z),rad,c,metal,8,.034)
    pipe(V(x,y+h+.035,z),V(x,y+h+.082,z),.03,0x583d2d,metal,8)
    pipe(V(x,y+h+.067,z),V(x,y+h+.086,z),.034,0xb77a41,metal,8,0)
   }else{
    for(const k of [.002,h-.011])pipe(V(x,y+k,z),V(x,y+k+.012,z),rad+.003,0x827367,metal,8)
    pipe(V(x,y+h,z),V(x,y+h+.006,z),rad+.006,iron,metal,8,0)
   }
   pipe(V(x,y+.029,z),V(x,y+h*.77,z),rad+.002,type===2?0x924731:0xd9c594,undefined,8)
   kit.label(type===1?'med':'ration',x,y+h*.48,z+rad+.003,.086,.041)
  }else{
   box(x,y+h*.5,z,w,h,.218,[0x767d5f,0,0,0x635f52,0xbc9a70,0x697269][type],metal)
   box(x,y+h-.025,z,w+.006,.033,.226,[0x343a32,0,0,0x42372c,0xa27839,0x42382d][type],wood)
   if(type===5){
    for(const k of [-1,1])box(x+k*.073,y+h+.009,z,.013,.025,.021,iron)
    box(x,y+h+.02,z,.153,.016,.025,slat,wood)
   }
   kit.label(['rounds','','','filter','med','gear'][type],x,y+h*.45,z+.112,w*.78,.074,.027*sin(x*81))
  }
 }
 function awning(x,y,z,w,pal,kind){
  // The split tarp has a real rolled seam, exposed eyelets and a catenary
  // wire with three caged incandescent bulbs. Keep the center high.
  const low=u=>y-.101-.17*(1-u*u)+.056*cos(u*13)
  const near=u=>z+.086*sin(u*12)
  const N=19
  for(let j=0;j<N;j++){
   const a=j*2/N-1,b=(j+1)*2/N-1
   const A=V(x+w*a,low(a),near(a)),B=V(x+w*b,low(b),near(b))
   const topA=V(x+w*a,y,z-.52),topB=V(x+w*b,y,z-.52)
   surface([A,B,topB,topA],j%3?pal.roof:pal.shell,wood)
   const n=j%5===1?.131:j%4===0?.052:.084
   const C=V(A.x,A.y-n,A.z+.018),D=V(B.x,B.y-n*.91,B.z-.007)
   surface([C,D,B,A],j%4===0?pal.shell:pal.roof,wood)
   if(j%4===1)pipe(C,A,.01,iron,metal,4)
  }
  const a=w*.82,cy=y-.286
  kit.wire(V(x-a,cy,z-.047),V(x+a,cy+.021,z-.024),.271,.011,16)
  for(const t of [-.8,-.39,.13,.617,.895]){
   const X=x+t*a,Y=cy-.271*(1-t*t),Z=z-.034,dy=.032+.051*cos(13*t)**2
   pipe(V(X,Y+.022,Z),V(X,Y-dy,Z),.01,pitch)
   pipe(V(X,Y-dy,Z),V(X,Y-dy-.049,Z),.025,pitch,metal,7,.047)
   pipe(V(X,Y-dy-.049,Z),V(X,Y-dy-.104,Z),.041,kind===0?0xbeffff:0xffda8f,lit,8,.028)
   face(X,Y-dy-.063,Z+.02,.51,.51,pal.light,spill)
  }
  for(const s of [-1,1]){
   const c=x+s*w*.833
   beamTo(c,y-.121,z-.472,c,y-.104,z+.042,.052,pitch,metal)
   beamTo(c,y-.474,z-.482,c,y-.139,z,.045,iron,metal)
  }
 }
 function booth(site,pal){
  const ven=site.kind==='vendor',dug=ven?1.11:1.72,lab=site.faction==='Scientist'
  flat(0,.014,0,4.82,dug+3.4,0x1e1a16,shade)
  for(const s of [-1,1])for(const z of [.75,-dug]){
   solid(1.48*s,0,z,.108,2.83,.108,slat,wood)
   beamTo(1.48*s,2.11,z,.86*s,2.79,z,.068,pitch,metal)
   for(const y of [.17,1.93,2.17])box(1.48*s,y,z,.115,.044,.12,iron,metal)
  }
  solid(0,0,-dug,3.07,2.31,.124,slat,wood)
  for(let i=0;i<11;i++)box(0,.218*i+.098,-dug+.07,2.93,.211,.059,i%2?slat:0xb39972,wood)
  for(const s of [-1,1]){
   const x=s*1.481
   // A partial windbreak. The merchant and counter stay visible broadside.
   for(let i=0;i<(ven?4:6);i++)box(x,.143+i*.275,-dug*.5-.073,.062,.264,dug-.082,i===3?pal.shell:slat,wood)
   beamTo(x,2.22,-dug,x,1.16,.731,.083,pitch,wood)
   box(x,1.211,-.107,.095,2.429,.093,slat,wood)
   kit.wire(V(x,2.431,-dug),V(x,2.49,.748),.27,.014)
   if(s===1){
    local(1.532,-.15,PI/2,()=>kit.pennant(site.faction,0,1.638,0,1,.66,pal.ink))
   }
  }
  for(let i=0;i<3;i++){
   const y=.74+.47*i
   box(0,y,-dug+.21,2.66,.052,.361,pitch,wood)
   box(0,y-.032,-dug+.382,2.69,.06,.05,slat,wood)
   for(const s of [-1,1])beamTo(1.195*s,y-.184,-dug+.115,1.195*s,y-.035,-dug+.371,.031,iron)
   for(let j=0;j<10;j++){
    const u=random(),v=random(),n=[0,0,5,2,4,1,1,2,3,5,3,1,1,4,5,3,2,0,5,2][(i*7+j+(lab?7:ven?3:0))%20]
    if(v<.119||(j===4&&i===1))continue
    const x=-1.127+j*.248
    stock(x,y+.026,-dug+.215+v*.046,n,.914+u*.125)
    if(n===2&&u<.64)stock(x,y+.026+.141*(.914+u*.125),-dug+.248,2,.88)
   }
  }
  rect(V(0,3.118,.325-dug*.5),V(3.71,0,0),V(0,.785,dug+1.15),ven?0xc67046:pal.roof,ven?kit.shingles:tin)
  for(const s of [-1,1]){
   beamTo(s*1.471,2.754,-dug,s*1.473,3.496,.901,.079,iron,metal)
   beamTo(s*1.479,2.822,-dug,s*1.473,3.49,.752,.066,pitch,wood)
  }
  for(let k=0;k<4;k++)box(0,2.913+k*.163,.752,3.066,.153,.072,[0x5c4b32,0x584631,0x4a3725,0x433222][k],wood)
  box(0,3.459,.821,3.789,.096,.167,ven?0xd3c395:pal.shell,wood)
  if(ven)for(const s of [-1,1]){
   beamTo(1.42*s,2.84,.842,.826*s,3.424,.845,.113,paper,wood)
   beamTo(1.42*s,3.404,.842,.826*s,2.867,.845,.113,paper,wood)
   box(1.44*s,3.14,.845,.111,.588,.112,pitch,wood)
  }
  box(0,2.57,.896,2.61,.46,.15,pitch)
  plaque(ven?'TOR SUPPLY':lab?'MIMIR EXCHANGE':'BARTER',0,2.58,.996,2.38,.393,pal.ink,'',undefined,site.faction)
  // Two bent signal rods, twined field cord and a side lantern break up
  // the roofline. The marquee is forward of the canopy edge.
  for(const s of [-1,1]){
   cases(s*1.05,.51,s===1?2:1)
   const x=s*1.52
   pipe(V(x,2.391,.749),V(x,3.526,.792),.029,iron,metal)
   beamTo(x,3.491,.79,x,3.52,1.39,.038,iron,metal)
   beamTo(x,2.816,.76,x,3.504,1.26,.027,iron)
  }
  awning(0,3.511,1.419,1.853,pal,lab?0:1)
  // The access lane down the middle stays clear.
  stock(.88,.881,.49,lab?1:5)
  stock(1.159,.881,.526,lab?3:0)
  messKit(-.751,.441,.579,0xa95336)
  local(-1.154,.385,.04,()=>{
   box(0,.602,0,.362,.32,.232,0x363e32,metal)
   face(0,.619,.119,.311,.182,0x23221f)
   for(let i=0;i<5;i++)box(-.079,.558+i*.024,.126,.122,.01,.009,iron)
   for(let i=0;i<2;i++)pipe(V(.041+i*.073,.568,.114),V(.041+i*.073,.568,.155),.025,iron,metal,8,.013)
   face(.086,.661,.124,.118,.042,pal.light,lit)
   pipe(V(-.14,.701,.01),V(-.188,1.36,.066),.008,iron)
  })
  const p=world(.943,2.117,.45)
  kit.lights.push({...p,color:lab?0x9ed5dc:0xffaf63})
  flat(0,.032,.307,3.52,3.82,pal.light,spill)
  pipe(V(-1.44,2.501,-dug),V(-1.48,5.221,-dug),.032,iron)
  kit.wire(V(-1.48,5.13,-dug),V(1.439,2.7,-dug),.45,.017)
  local(-1.469,-dug,.217,()=>kit.pennant(site.faction,0,4.731,0,1.243,.799,pal.ink))
 }
 function messKit(x,y,z,colour){
  pipe(V(x,y,z),V(x,y+.135,z),.061,colour,metal,8)
  pipe(V(x,y+.136,z),V(x,y+.116,z),.055,0x1b130d,undefined,8,0)
  for(const h of [.024,.11])box(x-.072,y+h,z,.051,.011,.016,colour)
  box(x-.095,y+.064,z,.013,.087,.016,colour)
 }
 function fieldGear(){
  // A zipped canvas pack, sleeping rolls, blanket straps and enamel mug.
  flat(0,.022,0,1.49,1.07,0x181615,shade)
  box(0,.295,0,.428,.595,.277,0x706749,wood)
  box(0,.27,.157,.335,.35,.169,0x776a54,wood)
  box(0,.4,.236,.349,.134,.036,0x857458,wood)
  for(const s of [-1,1]){
   box(.231*s,.24,.012,.095,.351,.209,0x444a37)
   box(.116*s,.334,.267,.032,.19,.019,pitch)
   box(.116*s,.295,.281,.047,.047,.012,iron)
  }
  pipe(V(-.348,.655,0),V(.348,.655,0),.117,0x918166,wood,9)
  for(const s of [-1,1])pipe(V(s*.175,.655,0),V(s*.218,.655,0),.122,pitch,undefined,8)
  messKit(.43,.001,.14,0xd1c3a8)
  box(-.44,.122,.08,.202,.24,.208,0x54604f,metal)
  box(-.44,.271,.08,.102,.058,.092,pitch)
 }
 function firepit(){
  flat(0,.029,0,3.62,3.36,0x141411,shade)
  fireBed(kit)
  // Cooking pot and their folding tripod.
  for(let i=0;i<3;i++)pipe(V(.77*sin(i*2.094),0,.77*cos(i*2.094)),V(0,1.57,0),.018,pitch)
  pipe(V(0,1.57,0),V(0,1.119,0),.012,pitch)
  for(const s of [-1,1])pipe(V(0,1.119,0),V(s*.17,.97,0),.01,pitch)
  pipe(V(0,.769,0),V(0,.967,0),.141,0x4c4538,metal,10,.18)
  pipe(V(0,.971,0),V(0,.992,0),.188,iron)
  wall(0,0,0,1.08,.64,1.08)
  for(const s of [-1,1]){
   pipe(V(1.95*s,.181,-1.12),V(1.91*s,.181,1.12),.21,slat,wood,9)
   wall(1.93*s,0,0,.41,.41,2.18)
   for(const end of [-1,1]){
    const z=end*1.12,x=(1.93-end*.02)*s
    pipe(V(x,.181,z),V(x,.181,z+end*.003),.192,0xb08757,wood,9,0)
    pipe(V(x,.181,z+end*.005),V(x,.181,z+end*.007),.085,0x845a37,wood,7,0)
   }
  }
 }
 function hearthKit(){
  // The split kindling is outside the sitting area. Leave both approaches open.
  for(let i=0;i<6;i++){
   const h=i<3?.087:i<5?.218:.35,x=i<3?i-1:i<5?i-3.5:0
   pipe(V(-2.56+x*.146,h,-.42),V(-2.56+x*.146,h,.4+random()*.12),.083,i%2?0xa98251:0x574531,wood,5)
  }
  beamTo(-2.17,.02,-.05,-2.58,.49,.28,.038,slat,wood)
  box(-2.53,.46,.249,.257,.168,.06,pitch,metal)
  box(-2.65,.447,.249,.038,.173,.074,iron)
  local(2.43,.07,-1.39,fieldGear)
  // Low folding stool, marked tin and a stubby candle.
  local(2.45,-1.08,-.19,()=>{
   for(const z of [-.19,.19])for(const s of [-1,1])beamTo(-.22*s,.012,z,.22*s,.426,z,.038,iron)
   box(0,.427,0,.51,.046,.45,slat,wood)
   messKit(-.123,.455,.053,paper)
   box(.115,.52,-.063,.067,.14,.067,paper)
   box(.115,.619,-.063,.025,.06,.025,0xffb759,lit)
   face(.115,.63,-.046,.61,.61,0xff8a2c,spill)
  })
 }
 function lodge(pal,lab){
  const tint=lab?0xd3d8ce:0xe2c6a0,coat=lab?metal:kit.plaster
  flat(0,.022,0,11.6,8.1,0x070606,shade)
  flat(0,.038,0,9.83,5.7,pitch,wood)
  solid(0,0,-2.9,10,3.48,.16,tint,coat)
  for(const s of [-1,1]){
   solid(s*4.92,0,0,.16,3.48,5.8,tint,coat)
   solid(s*2.98,0,2.86,4.05,3.48,.12,tint,coat)
   solid(s*3,0,-2.33,3.53,.79,.8,slat,coat)
   box(s*2.98,2.54,2.97,4.05,.27,.07,pal.roof)
   for(let j=0;j<5;j++){
    const x=(1.65+j*.66)*s
    box(x,1.7,2.94,.654,1.12,.08,pitch)
    face(x,1.71,2.99,.586,1.019,pal.light,fire)
    box(x,1.61,3,.61,.043,.049,pitch)
   }
   for(const z of [-2.94,0,2.94])box(s*5,1.8,z,.21,3.6,.22,pitch,metal)
   beamTo(-5.35,3.51,3*s,5.35,3.51,3*s,.19,pitch,metal)
   cases(s*4.2,3.64,s===1?2:1)
   if(!lab){
    rect(V(0,4.806,s*1.75),V(11,0,0),V(0,3.04,-3.63*s),0xa7523a,kit.shingles)
    surface([V(s*5,3.48,-2.91),V(s*5,3.48,2.91),V(s*5,6.31,0)],0xdbd5bb,kit.plaster)
    box(s*5,3.37,0,.23,.19,6.38,pitch,wood)
    box(s*5.049,4.915,0,.14,2.738,.15,pitch,wood)
    for(const t of [-1,1]){
     beamTo(s*5.053,3.43,t*2.88,s*5.053,5.9,0,.16,pitch,wood)
     beamTo(s*5.049,.489,t*2.801,s*5.049,3.326,t*.15,.165,pitch,wood)
     beamTo(s*5.049,.489,t*.15,s*5.049,3.326,t*2.801,.165,pitch,wood)
     box(s*5,.434,t*1.5,.24,.17,3.119,pitch,wood)
     beamTo(s*5.414,3.265,t*3.53,s*5.414,6.297,0,.18,pitch,wood)
    }
    box(s*.979,1.74,2.938,.173,3.47,.17,pitch,wood)
    box(s*3,1.079,2.955,4.07,.14,.143,pitch,wood)
   }else{
    box(0,3.73,s*1.7,10.42,.25,3.43,0x646963,metal)
    box(s*3.2,3.657,3.436,3.18,.07,.079,pal.band,lit)
    for(let k=0;k<4;k++)box(s*(1.14+k*.121),3.657,3.436,.059,.07,.079,pal.band,lit)
   }
  }
  kit.cameraPanel(0,3.07,2.86,2.12,.85,.17,tint,coat)
  box(0,2.691,3.008,.109,.098,.336,pitch)
  bulb(0,2.54,3.12,pal.light)
  // Hang the lamp from the flat roof or the timber tie beam.
  if(!lab)box(0,3.456,0,10,.146,.143,pitch)
  else pipe(V(0,3.421,0),V(0,3.64,0),.018,iron)
  bulb(0,3.3,0,pal.light)
  wall(0,3.45,0,10,.23,5.8)
  const p=world(0,0,0)
  kit.rooms.push({x:p.x,z:p.z,w:10,d:5.8,cameraCeiling:true,name:lab?'Mimir Station':'Freyja’s Hearth',doorX:p.x,doorZ:p.z+2.9})
 }
 function radar(){
  pipe(V(0,3.84,0),V(0,5.96,0),2.77,0xb7c1bb,tin,16)
  pipe(V(0,5.25,0),V(0,5.65,0),2.82,0x2f8898)
  // The weather station's tessellated radome catches light from the west.
  const v=(i,j)=>V(3.11*cos(i*.224)*cos(j*.31416+i*.15708),5.8+3.11*sin(i*.224),3.11*cos(i*.224)*sin(j*.31416+i*.15708))
  for(let i=0;i<7;i++)for(let j=0;j<20;j++){
   const a=v(i,j),b=v(i,j+1),c=v(i+1,j),d=v(i+1,j+1)
   surface([a,b,c],j%2?0xe9eee8:0xc3d4d6)
   if(i<6)surface([b,c,d],0xa9bec4)
   for(const p of [a,b])pipe(p,c,.023,0x6f8585)
  }
  pipe(V(0,8.86,0),V(0,12.56,0),.059,pitch)
  pipe(V(0,12.56,0),V(0,12.78,0),.114,0xff4027,lit)
 }
 function watch(pal){
  for(const s of [-1,1])for(const t of [-1,1]){
   solid(1.6*s,0,1.6*t,.28,8.65,.28,slat,wood)
   for(let j=0;j<2;j++){
    const y=j*2.68
    beamTo(1.6*s,y,1.6*t,-1.6*s,y+2.68,1.6*t,.136,slat,wood)
    beamTo(1.6*s,y,1.6*t,1.6*s,y+2.68,-1.6*t,.136,slat,wood)
   }
   box(0,5.9,1.6*t,3.38,1,.12,slat,wood)
   box(1.6*t,5.9,0,.12,1,3.38,slat,wood)
  }
  box(0,5.36,0,3.89,.24,3.89,pitch,wood)
  for(const s of [-1,1])rect(V(0,9.04,s*1.13),V(4.76,0,0),V(0,1.28,-2.4*s),pal.roof,tin)
  for(let i=0;i<17;i++)box(.76,i*.312,1.84,.73,.073,.116,slat,wood)
  for(const x of [.4,1.12])box(x,2.82,1.83,.091,5.69,.12,pitch,wood)
  box(0,8.551,1.707,3.466,.223,.174,pitch)
  pipe(V(0,8.355,1.76),V(0,8.588,1.76),.016,iron)
  bulb(0,8.24,1.76,0xffaa31)
  pipe(V(0,8.33,0),V(0,13.12,0),.062,iron)
  surface([V(0,13,0),V(1.23,13.18,0),V(2.81,12.84,-.63),V(0,11.56,0)],0xc5552b)
 }
 function post(site,pal){
  const lab=site.faction==='Scientist'
  local(6.81,-10.12,0,()=>{lodge(pal,lab);if(lab)radar()})
  local(-10,5.58,PI*.5,()=>tent(pal,1.37))
  local(11,4,-PI*.5,()=>tent(pal,1.25))
  if(lab)installProp(kit,'bunker',-4.9,-5,0,'Scientist')
  else local(-4.9,-5,0,()=>watch(pal))
  installProp(kit,'generator',-9.75,-2.9,PI/2,site.faction)
  installProp(kit,'charger',-10.89,-.68,PI/2,site.faction)
  installProp(kit,'supplies',9.1,9.6,PI,site.faction)
  installProp(kit,'desk',5.7,9.6,PI,site.faction)
  local(-10,-10,0,()=>watch(pal))
  // Cross-braced gateway on either side of the open market.
  for(let i=0;i<4;i++)local([0,15,0,-15][i],[15,0,-15,0][i],i*PI/2,()=>{
   for(const side of [-1,1]){
    solid(side*3,0,0,.26,4.07,.26,slat,wood)
    box(side*2.94,3.35,.148,.102,.071,.219,pitch)
    bulb(side*2.94,3.26,.28,pal.light)
    for(let j=0;j<4;j++){
     const x=side*(4.5+j*3)
     if(lab)box(x,1.06,0,2.96,2.13,.11,0xa4b9b7,tin)
     else for(let k=-5;k<=5;k++){
      const h=1.77+random()*.39
      box(x+k*.269,h*.49,0,.249,h,.124,slat,wood)
     }
     for(const h of [.22,1.7])box(x,h,.111,3.02,.17,.121,pal.roof,wood)
     box(side*(j*3+6),1.13,0,.191,2.33,.22,pitch,metal)
    }
    wall(side*9,0,0,12,2.07,.24)
   }
   // Only the approach from the road carries the settlement name.
   const entrance=i===(lab?3:1)
   box(0,3.67,0,6.32,entrance?.54:.273,.28,pitch)
   if(entrance)plaque(site.name.toUpperCase(),0,3.68,.163,2.89,.459,pal.ink,'',undefined,site.faction)
   beamTo(-3,2.42,0,-1.88,3.48,0,.15,iron,metal)
   beamTo(3,2.42,0,1.88,3.48,0,.15,iron,metal)
  })
 }
 for(const a of places){
  if(a.site)continue
  const pal=palette[a.faction],big=a.kind==='settlement',vendor=a.kind==='vendor'
  const root=new T.Group();root.name=a.name;group.add(root)
  const fireX=big?-3.9:0,fireZ=big?5.23:1.94
  local(a.x,a.z,0,()=>{
   if(vendor||big)local(0,0,vendor?-PI/2:0,()=>booth(a,pal))
   if(big){post(a,pal);marketWorks(kit,a)}
   if(a.kind==='camp'){
    tradeShelter(kit,a)
    installProp(kit,a.faction==='Scientist'?'desk':'supplies',-3.9,-2.36,PI/2,a.faction)
    installProp(kit,a.faction==='Merc'?'charger':'generator',3.81,-3.47,-PI/2,a.faction)
    local(-3.88,1,PI*.5,()=>{
     cases(0,0,2)
     // The second footlocker is streamed with its own open/empty state.
     wall(1.17,0,0,.98,.45,.62)
     stock(-.302,.88,.053,a.faction==='Scientist'?4:5,.866)
     stock(-.071,.88,.081,a.faction==='Merc'?0:1,.89)
     messKit(.266,.88,.127,0xb2a487)
     pipe(V(-.374,.969,-.168),V(.346,.969,-.168),.081,0x646549,wood,10)
     for(const x of [-.238,.266])pipe(V(x,.969,-.168),V(x+.038,.969,-.168),.088,pitch)
     // Spare jerrycan with a welded handle and pressed cross, by the mast.
     box(-.773,.232,-.03,.334,.442,.201,0x505439,metal)
     for(const s of [-1,1]){
      beamTo(-.773+s*.136,.392,.077,-.773-s*.136,.071,.077,.019,0x656747,metal)
      box(-.773+s*.073,.479,-.03,.021,.068,.036,iron)
      box(-.773,.24+s*.177,-.03,.346,.014,.215,pitch)
     }
     box(-.773,.506,-.03,.165,.026,.034,iron)
     pipe(V(-.901,.447,-.03),V(-.901,.482,-.03),.036,0x785738)
     flat(.293,.014,0,3.645,1.338,0x171410,shade)
     pipe(V(.48,0,0),V(.48,5.3,0),.031,iron)
     box(.48,4.1,0,.088,.12,.11,pal.light,lit)
     kit.pennant(a.faction,.48,4.836,0,1.493,.806,pal.ink)
    })
    // The shelter's guy line takes the lamp and drying kit. Keep the
    // middle open so a crouching visitor can see the fire and the trader.
    const pole=2.43,signZ=-1
    solid(pole,0,signZ,.094,2.51,.094,slat,wood)
    beamTo(1.506,.024,-1.224,pole,.984,-1,.07,pitch,wood)
    kit.wire(V(-3.867,3.079,.52),V(pole,2.438,signZ),.491,.011)
    for(const k of [0,1,2]){
     const u=.13+.061*k,X=-3.867+6.297*u,Z=.52-1.52*u,Y=3.079-.641*u-1.964*u*(1-u)
     const l=.29+.135*k
     rect(V(X,Y-l*.5,Z),V(.361,.018,-.086),V(.035,l,0),[0x887055,0x454537,0x91876c][k],wood)
     box(X,Y,Z,.034,.079,.037,slat)
    }
    const X=pole-.718
    beamTo(pole+.068,2.481,-1,X-.103,2.386,-1,.052,iron)
    pipe(V(X,2.386,-1),V(X,2.219,-1),.012,pitch)
    pipe(V(X,2.237,-1),V(X,2.189,-1),.05,iron,metal,8,.159)
    pipe(V(X,2.185,-1),V(X,2.068,-1),.058,pal.light,lit,8)
    pipe(V(X,2.068,-1),V(X,2.049,-1),.069,pitch)
    face(X,2.121,-.94,1.691,1.691,pal.light,spill)
    flat(pole,.021,-.77,2.926,2.635,pal.light,spill)
   }
   if(!vendor)local(fireX,fireZ,0,()=>{firepit();hearthKit()})
  })
  flush(root)
  const lights=vendor?null:campLight(a,lampTex)
  if(!vendor){lights.position.set(a.x+fireX,0,a.z+fireZ);root.add(lights)}
  if(lights)kit.lights.push({x:a.x+fireX,y:.65,z:a.z+fireZ,color:0xff8225,heat:true})
  sites.push({root,a,lights,big,vendor,pal})
 }
 // Baked articulated guides: movement costs are independent of site count.
 // Fabric noise is baked once. Shared contact meshes are split at the
 // waist and neck so no vertex or texture data is rebuilt during play.
 kit.staticWorld(false)
 const textile=new T.MeshLambertMaterial({flatShading:true,side:T.DoubleSide,vertexColors:true,map:kit.canvas(256,256,g=>{
  const data=g.createImageData(256,256),b=data.data
  const r=rng(83142)
  for(let i=0;i<b.length;i+=4){
   const u=(i>>2)%256,v=i>>10
   const dirt=sin(.123*u+.05*v)*cos(.111*v)+.62*sin(.084*u-.14*v)+.45*cos(.34*u+.122*v)
   const f=181+18*dirt+47*(r()-.5)+11*(u%2-v%2)
   b[i]=f+5;b[i+1]=f;b[i+2]=f-3;b[i+3]=255
  }
  g.putImageData(data,0,0)
  for(let i=0;i<342;i++){
   g.fillStyle=i%3?'#110f0a35':'#93735056'
   g.fillRect(r()*256,r()*256,1+r()*4,.6+r()*1.62)
  }
 })})
 textile.userData.density=1.39
 function guide(faction){
  const seeker=faction==='Seeker'
  if(faction==='Scientist'){
   const model=mimirResident(true)
   model.add(groundShadow())
   return model
  }
  const base=new T.Group(),torso=new T.Group(),head=new T.Group()
  // Colours deliberately a little muted so the screen and filter bands
  // stay legible under a night torch.
  const dark=0x171b1c,rubber=0x262a29
  const plate=seeker?0x404235:0x313831
  const dim=seeker?0xae7e44:0x998548
  const strap=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,textile)
  base.add(new T.Group())
  base.userData.legProfile='camp'
  // A single sealed profile curves under the tablet then returns over
  // the narrow bezel. Keep the display clear of the inside thumb edge.
  function tabletGrip(s){
   // Height, lateral centre, width and depth radii, forward offset.
   const rows=[
    [1.079,.132,.022,.029,.32],[1.085,.126,.036,.046,.324],
    [1.095,.122,.05,.058,.327],[1.109,.121,.056,.064,.327],
    [1.124,.124,.059,.067,.325],[1.137,.13,.054,.064,.322],
    [1.143,.154,.034,.058,.319],[1.157,.155,.032,.055,.316],
    [1.174,.151,.029,.051,.313],[1.183,.145,.026,.043,.311],
    [1.188,.133,.031,.039,.311],[1.194,.127,.024,.033,.31],
    [1.201,.127,.014,.018,.312]
   ]
   // 152 triangles replace 152 quads. Draw from the same number of
   // seeded textile patches so subsequent camp surfaces retain their UVs.
   let last
   for(const [h,x,w,d,z] of rows){
    const ring=Array.from({length:6},(_,i)=>V(s*x+w*sin(i*PI/3),h,z+d*cos(i*PI/3)))
    for(let i=0;i<6;i++){
     const j=(i+1)%6
     if(last){
      const dye=h<=1.137||h>=1.188?rubber:dark
      surface([last[i],last[j],ring[i]],dye,textile)
      surface([ring[i],last[j],ring[j]],dye,textile)
     }else if(i>0&&i<5)surface([ring[0],ring[j],ring[i]],dark,textile)
    }
    last=ring
   }
   for(let i=1;i<5;i++)surface([last[0],last[i],last[i+1]],rubber,textile)
  }
  for(const s of [-1,1]){
   tabletGrip(s)
  }
  strap(0,1.161,.317,.258,.047,.173,dark)
  box(0,1.187,.317,.212,.009,.146,rubber)
  flat(0,1.193,.317,.189,.113,dim,lit)
  for(let j=0;j<4;j++)flat(-.025+j*.01,1.194,.276+j*.021,.123,.006,plate)
  flush(torso)
  head.position.y=1.599;torso.add(head);base.add(torso)
  base.add(groundShadow())
  return base
 }
 function groundShadow(){
  const shadow=new T.Mesh(new T.PlaneGeometry(1.67,1.25),new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0x101316,map:lampTex,opacity:.91}))
  shadow.rotation.x=-PI/2;shadow.position.y=.013
  return shadow
 }
 const guides={Scientist:guide('Scientist'),Merc:guide('Merc'),Seeker:guide('Seeker')}
 Object.assign(kit,{guides,stock,awning,campLight,firepit,tent,cases,bulb,palette,messKit,hearthKit,fieldGear})
 // Move this crew as one unit when it travels between camps.
 const travel=new T.Group(),flame=campLight(rover,lampTex)
 group.add(travel);flame.position.set(0,0,1.57);travel.add(flame)
 const visitor=guides.Seeker.clone();travel.add(visitor)
 visitor.userData.contact={name:'Switchback',role:'Travelling trader',faction:'Seeker',place:rover.id}
 residentAppearance(visitor)
 const ember={x:5000,y:.65,z:5000,color:0xff8225,heat:true};kit.lights.push(ember)
 const roll=new T.Mesh(new T.BoxGeometry(.73,.085,1.84),new T.MeshLambertMaterial({color:0x635536}))
 roll.position.set(-1.09,.06,.52);travel.add(roll)
 // Travelling supplies are batched in rover coordinates, without leaving
 // collision behind after a camp moves on.
 local(1.02,.57,-1.32,fieldGear)
 pipe(V(-1.44,.166,-.346),V(-.73,.166,-.346),.125,0x847b64,wood,9)
 local(0,1.57,0,()=>fireBed(kit,false,true))
 for(let i=0;i<3;i++)pipe(V(.69*sin(i*2.094),0,1.57+.69*cos(i*2.094)),V(0,1.42,1.57),.018,pitch)
 pipe(V(0,1.41,1.57),V(0,.855,1.57),.018,pitch)
 pipe(V(0,.661,1.57),V(0,.856,1.57),.132,iron,metal,10,.162)
 flush(travel)
 const callSigns=['Birch','Sava','Foma','Bulat','Rook','Yuri','Czech','Pike','Wren','Skif','Stepan','Arsen']
 const rimSigns=['Yasha','Owl','Troika','Nestor','Borya','Valka','Nail','Sasha','Lev','Crow','Lock']
 const staff={vesna:['Gleb'],spire:['Dr. Lis','Vanya','Kolya'],haven:['Klim','Felix','Senya']}
 for(const site of sites){
  const {a,root,big,vendor,pal}=site
  site.people=[]
  for(let i=0;i<(big?3:1);i++){
   const actor=guides[a.faction].clone()
   const name=staff[a.id]?.[i]??(a.id.startsWith('rim-')?rimSigns[Number(a.id.slice(4))]:callSigns[Number(a.id.slice(5))-1])??a.name
   const role=i?(i===1?'Scout':'Sentry'):vendor?'Quartermaster':big?(a.id==='spire'?'Research lead':'Camp leader'):'Camp trader'
   actor.userData.contact={name,role,faction:a.faction,place:a.id}
   residentAppearance(actor)
   actor.rotation.y=vendor?-PI/2:0
   actor.position.set(a.x,.01,a.z)
   root.add(actor)
   site.people.push({actor,torso:actor.children[1],head:actor.children[1].children.at(-1)})
  }
 }
 kit.staticWorld(true)
 return (t,cam,indoor)=>{
  if(!cam)return
  const range=campRange(cam.opticZoom||0,scene.fog?.density)
  travel.visible=!indoor&&abs(cam.x-rover.x)<range&&abs(cam.z-rover.z)<range
  ember.x=rover.x;ember.z=rover.z+1.57
  if(travel.visible){
   const y=ground(rover.x,rover.z)
   travel.position.set(rover.x,y,rover.z)
   visitor.position.y=0;ember.y=y+.65
   visitor.rotation.y=Math.atan2(cam.x-rover.x,cam.z-rover.z)
   visitor.children[1].position.y=.008*sin(t*2)
  }
  for(const {a,big,vendor,lights,root,people} of sites){
   const dx=cam.x-a.x,dz=cam.z-a.z,d2=dx*dx+dz*dz
   root.visible=!indoor&&d2<max(big?30300:18300,range*range)
   if(!root.visible)continue
   if(!vendor){
    lights.visible=d2<7300
   }
   for(let i=0;i<people.length;i++){
    const {actor,torso,head}=people[i]
    actor.visible=d2<range*range
    if(!actor.visible)continue
    if(i===0){
     if(d2<5*5&&d2>.03)actor.rotation.y=Math.atan2(dx,dz)
     else actor.rotation.y=vendor?-PI/2:0
    }else{
     actor.position.set(a.x+(i===1?-5:6),.012,a.z+(i===1?4:-4.5))
     actor.rotation.y=i===1?.74:-.38
    }
    torso.position.y=.0065*sin(t*2.25+i)
    head.rotation.y=.154*sin(t*1.13+i)+.059*cos(t*.51)
    head.rotation.x=.055+.054*sin(.87*t+i)
   }
  }
 }
}

