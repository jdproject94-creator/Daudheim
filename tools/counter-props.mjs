// Small still-life models for ledger entries that have no standalone equipment rig.
import * as T from './lib/three.module.min.js'
export function counterProp(id){
 const root=new T.Group()
 const iron=0x4e5555,dark=0x202022,brass=0xb6823e,bone=0xc5ad83,red=0x913521,green=0x58614b
 function mesh(shape,color,x,y,z){
  const m=new T.Mesh(shape,new T.MeshStandardMaterial({color,roughness:.78,metalness:.12,flatShading:true}))
  root.add(m);m.position.set(x,y,z);return m
 }
 const box=(c,x,y,z,w,h,d)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z)
 const tube=(c,x,y,z,r,h,top=r)=>mesh(new T.CylinderGeometry(top,r,h,12),c,x,y,z)
 const disc=(c,x,y,z,r,h)=>tube(c,x,y,z,r,h).rotateX(Math.PI/2)
 const ring=(c,x,y,z,r,t)=>mesh(new T.TorusGeometry(r,t,6,16),c,x,y,z)
 const oval=(c,x,y,z,w,h,d)=>mesh(new T.IcosahedronGeometry(1,1),c,x,y,z).scale.set(w,h,d)
 function tine(c,x,y,X,Y,r,t=r){
  tube(c,(x+X)/2,(y+Y)/2,0,r,Math.hypot(X-x,Y-y),t).rotateZ(Math.atan2(x-X,Y-y))
 }
 const ammo={ammo:[3.6,brass],rounds:[2.3,brass],nato:[4.6,0x8c9390],long:[5.3,brass],warsaw:[4.1,0x758460],shells:[3.6,red],m43:[4.4,0xb06a34]}
 if(id in ammo){
  const [h,color]=ammo[id],r=id==='shells'?.62:.43
  for(let n=-1;n<=1;n++){
   const x=n*(2*r+.08),y=n?0:.5,z=n?0:.28
   tube(color,x,y,z,r,h)
   tube(brass,x,y-h/2+.22,z,r+.03,.44)
   tube(dark,x,y-h/2+.12,z,r+.05,.055)
   if(id==='shells')tube(0x702318,x,y+h/2,z,r,.09)
   else{
    tube(color,x,y+h/2,z,r,.34,.27)
    tube(0xb2754d,x,y+h/2+.25,z,.27,.5)
    tube(0xca8453,x,y+h/2+.65,z,.27,.5,id==='rounds'?.18:.04)
   }
  }
 }else if(id==='watch'){
  box(0x483426,0,0,0,1.6,6,.25)
  for(let i=0;i<4;i++)box(dark,0,-1.8-i*.32,.15,.18,.17,.1)
  disc(iron,0,0,.22,1.52,.68);disc(dark,0,0,.6,1.34,.1)
  ring(brass,0,0,.72,1.33,.09)
  for(let i=0;i<12;i++)box(bone,Math.sin(i*.524)*1.1,Math.cos(i*.524)*1.1,.69,.08,.18,.05).rotateZ(-i*.524)
  box(bone,.35,.37,.7,.09,1.16,.08).rotateZ(-.77);box(red,-.39,0,.73,.85,.11,.05)
 }else if(id==='wire'){
  for(let i=0;i<14;i++)ring(i%3?0xba662c:0x874021,0,0,.17*i,1.5,.105)
  for(const z of [-.18,2.4])ring(iron,0,0,z,1.45,.26)
  box(bone,0,1.55,1.1,.6,.26,2.55)
 }else if(id==='battery'||id==='sample'){
  tube(id==='battery'?green:0x756375,0,0,0,1,4)
  tube(bone,0,.4,0,1.02,1.5);tube(red,0,.95,0,1.04,.26)
  for(const y of [-2,2])tube(iron,0,y,0,1.03,.24)
  tube(dark,0,2.18,0,id==='sample'?.92:.35,.36)
  box(dark,0,.25,1,.66,.14,.1);box(dark,0,.25,1,.14,.66,.1)
 }else if(id==='tape'){
  box(dark,0,0,0,5,3.1,.6);box(bone,0,.22,.31,4.6,1.98,.04);box(red,0,.93,.36,4.6,.33,.03)
  box(iron,0,.04,.37,3.8,1,.03)
  for(const x of [-1.2,1.2]){disc(dark,x,0,.4,.52,.12);ring(bone,x,0,.5,.29,.07)}
  box(iron,0,-1.16,.38,3.3,.52,.12)
 }else if(id==='locket'){
  for(let i=0;i<10;i++)ring(i%2?iron:bone,(i%2?1:-1)*(.3+.18*Math.floor(i/2)),1.4+.39*Math.floor(i/2),0,.24,.055)
  disc(iron,0,0,0,1.35,.58);ring(bone,0,0,.31,1.17,.09);box(red,0,0,.33,.86,.86,.08).rotateZ(.785)
 }else if(id==='scrap'||id==='bolts'){
  for(let n=-1;n<=1;n++){
   const x=n*1.3,y=n*.6
   tube(iron,x,y,0,.3,3);tube(n?0x785239:iron,x,y+1.36,0,.58,.42)
   for(let i=0;i<6;i++)tube(n?0x56483a:brass,x,y-1.4+.17*i,0,.36,.1)
  }
  if(id==='scrap')ring(brass,-.26,-.5,.75,1,.24)
 }else if(id==='surveyCartridge'){
  box(dark,0,0,0,3,4,.6);box(iron,0,.2,.28,2.8,2.3,.17)
  box(bone,0,.38,.38,2.32,1.48,.12);box(red,0,-1.52,.36,2.98,.53,.13)
  for(let i=-2;i<=2;i++)box(brass,i*.49,1.7,.35,.24,.54,.18)
  for(const k of [-1,1]){
   box(dark,k*.57,.4,.46,.14,1,.06);box(dark,k*.27,.4,.46,.12,1.14,.06).rotateZ(k*.58)
  }
 }else if(id==='arrows'){
  for(let n=-1;n<=1;n++){
   const x=n*.75,y=n*.35
   tube(iron,x,y,0,.085,5);tube(0x969994,x,y+2.8,0,.34,.85,.02)
   box(n?bone:red,x,y-1.97,0,.5,1,.1)
  }
 }else if(id==='tobacco'){
  box(0x866841,0,0,0,3,4,1);box(bone,0,.6,.51,2.7,1.78,.1)
  box(0x742c16,0,1,.6,2,.21,.08);box(green,0,-1,0,3.1,.48,1.1)
  for(let n=-1;n<=1;n++)box(dark,0,.34+n*.17,.6,1.25,.08,.1)
 }else if(['hareHide','dogHide','pelt','deerHide'].includes(id)){
  const leather={hareHide:0x92877d,dogHide:0x514238,pelt:0xb4a790,deerHide:0x995337}[id]
  const shape=new T.Shape()
  const points=[[0,2],[1,2.7],[1.6,2.2],[1,1],[1.45,-.8],[2,-1.9],[1.5,-2.3],[.48,-1.8],[0,-2.4]]
  for(const [x,y] of [...points,...points.slice(1,-1).reverse().map(([x,y])=>[-x,y])])shape.lineTo(x,y)
  mesh(new T.ExtrudeGeometry(shape,{depth:.15,bevelSize:.09,bevelThickness:.08,bevelSegments:1}),leather,0,0,0)
  for(let n=-3;n<=3;n++)oval(n?leather:0x593d30,n*.26,0,.22,.19,1.3+Math.sin(n*7)*.39,.16)
  if(id==='hareHide')for(const k of [-1,1])oval(leather,k*.35,2.3,0,.26,1.2,.2)
 }else if(id==='tusk'||id==='fins'){
  const c=id==='tusk'?bone:0x5699a3
  for(let n=0;n<(id==='tusk'?1:3);n++){
   const x=n*1.1,y=-n*.23
   tine(c,x,0,x+.73,.94,.65,.52);tine(c,x+.73,.94,x+1.1,2,.54,.32)
   tine(c,x+1.1,2,x+1.15,3+y,.32,.01)
   tine(n?iron:0x69483a,x-.2,-.29,x,.02,.63,.67)
  }
 }else if(id==='deerAntlers'||id==='antler'){
  const c=id==='deerAntlers'?0x9d7658:bone
  for(const n of [-1,1]){
   tine(c,0,-2,1.45*n,-.6,.24,.18);tine(c,n*1.45,-.6,1.9*n,2,.2,.025)
   tine(c,n*1.45,-.5,n*.78,.8,.15,.02);tine(c,n*1.64,.58,n*2.42,1.55,.15,.01)
   if(id==='deerAntlers')tine(c,n*.8,-1.3,n*.5,1.68,.16,.02)
  }
 }else if(id==='frog'){
  oval(0x728342,0,0,0,1,1.5,.6);oval(green,0,1,.1,1.13,.74,.58)
  for(const n of [-1,1]){
   oval(0x655f31,n*1.1,-.72,.12,.49,.91,.52)
   tine(green,n*1.4,-.3,n*1.87,-1.7,.2,.12);tine(green,n*.88,.56,n*1.53,.06,.19,.09)
   disc(brass,n*.65,1.4,.52,.25,.26);disc(dark,n*.65,1.42,.69,.14,.1)
  }
 }else if(['gland','mist','eye','coil'].includes(id)){
  const c={gland:0x963956,mist:0xad7933,eye:0x228778,coil:0x3f8095}[id]
  oval(c,0,0,0,1.5,1.62,1.2)
  if(id==='eye'){disc(dark,0,0,1,.91,.35);ring(0x8dffe5,0,0,1.2,.81,.1);disc(bone,.3,.3,1.26,.17,.09)}
  else for(let n=0;n<7;n++){
   const a=n*.898
   oval(c,Math.cos(a)*1.2,Math.sin(a)*1.24,.33,.39,.51,.58)
   if(id==='coil')tine(0x78cbd0,Math.cos(a),Math.sin(a),Math.cos(a)*2.4,Math.sin(a)*2.4,.37,.03)
  }
 }else if(['smallGameMeat','gameMeat','damagedMeat'].includes(id)){
  const c=id==='damagedMeat'?0x59312d:0x903732
  if(id==='smallGameMeat'){tine(bone,0,0,1.5,2.3,.19);oval(bone,1.5,2.25,0,.41,.3,.27)}
  oval(0xb57d64,0,0,0,1.3,1.65,.67);oval(c,0,0,.23,1.2,1.5,.6)
  oval(0xce8a70,.21,.12,.82,.18,.71,.04)
 }else if(id==='journal'||id==='wallet'||id==='contracts'){
  const book=id==='journal',h=book?5:id==='contracts'?4.7:3.2
  box(book?0x6b3524:0x4b3829,0,0,0,4,h,.8)
  box(bone,.12,0,.38,3.74,h-.22,.34)
  if(id==='contracts'){
   box(iron,0,2,.68,1.8,.7,.3)
   for(let i=0;i<3;i++)box(dark,-.1,1-i*.6,.58,2.6,.2,.08)
   disc(red,.65,-1,.66,.66,.15)
  }else{
   box(book?0x783126:0x785338,0,0,.65,4,h,.15)
   box(brass,book?-1.45:0,0,.75,book?.27:4,book?h:.26,.12)
   if(book)box(bone,.23,.31,.78,1.46,1.46,.11).rotateZ(.785)
   else disc(brass,.63,0,.94,.64,.32)
  }
 }else if(id==='radio'){
  box(iron,0,0,0,3.2,3.8,1);tube(dark,-1.1,2.6,0,.13,2)
  box(0x89c6ab,0,.95,.55,2.5,.85,.11)
  for(let i=0;i<4;i++)box(dark,-.4,-i*.38,.56,1.69,.18,.11)
  disc(red,.91,-.6,.66,.36,.25)
 }else if(id==='map'){
  for(let k=-1;k<=1;k++){
   box(k?bone:0x958c70,1.4*k,k*.1,0,1.53,3.8,.1).rotateY(k*.37)
   box(green,k*1.4,k*.59,.22,.94,.71,.08)
  }
  for(const a of [-1,1])box(red,.22,-.65,.48,.3,1.6,.1).rotateZ(.78*a)
 }else if(id==='factions'){
  tube(brass,-1.5,0,0,.14,5)
  box(red,.22,.66,0,3.4,3,.24)
  box(bone,.22,.66,.15,1.23,1.23,.12).rotateZ(.785)
 }else if(id==='skills'||id==='settings'){
  ring(iron,0,0,0,1.5,.52)
  for(let n=0;n<8;n++){
   const a=n*Math.PI/4
   box(brass,Math.sin(a)*2,Math.cos(a)*2,0,.58,.7,.8).rotateZ(-a)
  }
  if(id==='skills'){disc(red,0,0,0,1.24,.5);box(bone,0,0,.37,1.3,1.3,.25).rotateZ(.785)}
 }else return
 return root
}
