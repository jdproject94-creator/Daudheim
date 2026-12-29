import {muzzleJet,ignite} from './discharge.js'
// Firing bays share the Tor gate axes. The northern firing bay
// sits on the west extension of the landing, clear of the stair flight.
import * as T from './lib/three.module.min.js'
import {batch} from './body-mesh.js'
import {brush} from './pigment.js'
import {ground} from './terrain.js'
import {patrolModel} from './patrol.js'
import {solveArm} from './limb-ik.js'
import {weatheredIron} from './patina.js'
import {weathered} from './oilskin.js'
const {PI,sin,cos,max,min}=Math,H=PI/2,V=(...a)=>new T.Vector3(...a)
const gates=[[0,52,0],[0,-98,2]]
const iron=0x353b3b,edge=0x78807c,cedar=0x886344,rust=0x934928
const ink=0x161b21,brass=0xc59a51,amber=0xed9a33,sides=[-1,1]
const stations=gates.map(([u,v,i])=>{
 const angle=i*H,s=Math.round(sin(angle)),c=Math.round(cos(angle))
 const x=u+(i?8:6.35)*c,z=v+3.86*c
 return {x,z,angle,s,c,i,level:ground(u,v)+.023}
})
export const bastionClearings=stations.map(({x,z,s,c})=>({x:x-s,z:z-c,w:5,d:5}))
const burlap=[0x8f8169,0x837c60,0x726e56,0x8e7450,0x66644d]
// Broad form-board grain, rust bleed and chipped aggregate. One tile
// spans roughly two metres, including the marks of the temporary mould.
function castMix(){
 const n=96,p=new Uint8Array(4*n*n)
 let seed=9878
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
 for(let j=0;j<n;j++)for(let k=0;k<n;k++){
  const x=k*PI/48,y=j*PI/48,joint=j%13
  const stain=cos(x*5+.21*sin(y*3))+sin(x*3-y*2)+.43*cos(x*14+y)
  const run=stain>1.56?34:0
  const pit=rand()<.024?64:rand()<.08?24:0
  const h=206+16*sin(x+y*3)+11*sin(x*2+y*4)+6*cos(y*25+x)+39*(rand()-.5)-pit-run
  const fault=Math.abs(sin(x*2+cos(y*4)*.32+.08*sin(y*16)))<.045&&stain<-.5
  const v=max(18,Math.floor(h+(joint===0?-38:joint===1?16:0)-(fault?61:0)))
  const index=4*(k+n*j)
  p[index]=min(255,v+run);p[index+1]=min(255,v);p[index+2]=min(255,v-run*.45);p[index+3]=255
 }
 const tex=new T.DataTexture(p,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.NearestFilter
 tex.minFilter=T.NearestFilter;tex.generateMipmaps=false;tex.needsUpdate=true
 return tex
}
// Clipped corners throughout the pour, with a pronounced rake at the eaves.
function castForm(rows){
 const verts=[],index=[]
 for(const [y,w,d,cut] of rows){
  const start=verts.length/3
  for(const [x,z] of [[-w+cut,d],[w-cut,d],[w,d-cut],[w,-d+cut],[w-cut,-d],[-w+cut,-d],[-w,-d+cut],[-w,d-cut]])verts.push(x,y,z)
  if(start)for(let j=0;j<6;j++){
   const a=start+j,b=start+(j+1)%8
   index.push(a-8,b-8,a,a,b-8,b)
  }
 }
 const l=verts.length/3-8
 for(let j=1;j<7;j++)index.push(0,j+1,j,l,l+j,l+j+1)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 g.setIndex(index);g.computeVertexNormals()
 return g
}
function emplacement(scene,walls,{x,z,angle,s,c,level},i,material){
 const {root,part,rect,tube,shape,drape,finish}=batch(material)
 root.position.set(x,level,z);root.rotation.y=angle
 root.name='The Tor • Bastion / '+['Südweg','Ostwald','Nordweg','Westwald'][i]
 const bay=part(root,'Bastion'),north=i===2
 const box=(...a)=>rect(bay,...a)
 function block(u,b,v,w,h,d,roof=false){
  const X=x+c*u+s*v,Z=z-s*u+c*v
  walls.push({x:X,z:Z,y:level+b-ground(X,Z),w:c?w:d,d:c?d:w,h,roof})
 }
 const slab=(tint,rows,u=0,v=-1.12)=>shape(bay,tint,u,0,v,1,1,1,0,0,0,castForm(rows))
 const concrete=north?0x979689:0xa5a699,soot=0x484b49,steel=0x4d5856
 // Only the wearing surface crosses the room. Separate the parapets,
 // piers and lintel in both the concrete pour and the collision grid.
 slab(soot,[[-.72,2.08,1.58,.32],[0,2.08,1.58,.32]])
 slab(ink,[[2.19,2.11,1.63,.35],[2.27,2.2,1.72,.37]])
 slab(concrete,[[2.26,2.22,1.74,.38],[2.5,2.22,1.74,.38],[2.68,2.04,1.56,.31]])
 slab(steel,[[2.68,2.04,1.56,.31],[2.72,2.04,1.56,.31]])
 block(0,2.19,-1.12,4.36,.53,3.38,true)
 function panel(u,v,w,d,h){
  block(u,0,v,w,h,d)
  box(concrete,u,h*.47,v,w,h*.94,d)
  box(steel,u,h*.97,v,w+.028,h*.06,d+.025)
 }
 panel(0,.254,3.66,.366,.945)
 // The bearing runs down to the floor, behind the forward armour.
 tube(bay,ink,0,.53,0,.121,1.06)
 tube(bay,steel,0,1.018,0,.196,.16)
 block(0,0,-.04,.36,1.09,.3)
 for(const a of sides){
  panel(a*1.87,-1.14,.38,2.96,1.2)
  panel(a*1.48,-2.49,.86,.38,2.19)
  panel(a*1.808,.146,.46,.55,2.19)
  panel(a*1.89,-2.38,.374,.46,2.19)
  // Recessed firing port, spall liners and a chipped recognition stripe.
  const u=a*1.81
  box(steel,u,1.617,.438,.281,1.17,.065)
  box(amber,u,1.885,.474,.284,.132,.015)
  for(const y of [1.16,2.09])tube(bay,edge,u,y,.48,.037,.056,H)
  for(const k of [.46,1.31]){
   const x=a*k
   box(iron,x,.462,.47,.118,.914,.07)
   box(rust,x+.035,.42,.508,.029,.79,.012)
   for(const y of [.14,.79])tube(bay,edge,x,y,.531,.038,.052,H)
  }
  for(let j=0;j<3;j++){
   box(iron,2.066*a,.57,-.3-j*.89,.048,1.14,.102)
   box(ink,(.57+j*.41)*a,2.394,.628,.081,.074,.018)
   box(j%2?0x686249:0x57493c,1.622*a,.61,-.43-j*.26,.095,1.171,.24)
  }
  // Splinter lining on the inner side and brackets under the canopy.
  box(ink,1.612*a,1.15,-.69,.147,.094,.85)
  box(steel,1.593*a,2.058,-1.18,.123,.263,2.39)
  for(const v of [-.27,-2.04])box(steel,1.69*a,1.864,v,.146,.82,.12,0,0,a*.76)
  box(edge,1.079*a,1.105,-2.694,.067,2.154,.078)
  for(let j=0;j<4;j++)box(amber,a*1.257,.84+j*.153,-2.69,.18,.064,.038,0,0,a*.41)
  // Sandbag courses lie flat on the roof. Offset the seams.
  for(let j=0;j<4;j++){
   const u=a*1.71,v=-2.12+j*.66
   drape(bay,burlap[(i+j)%5],[[2.72,.192,.278,u,v,.036,.5],[2.823,.245,.34,u,v,.05],[2.907,.184,.3,u,v,.04]],.42)
  }
  box(iron,a*.71,2.134,-1.04,.09,.12,3.034)
 }
 // Keep the operator's sweep clear without filling the room behind him.
 block(0,0,-1.53,2.38,.68,.064)
 // Reserve the gunner's footwork for walking actors only. The open sides
 // and air above the rail must not stop a ray through the bay.
 block(0,0,-.84,2.38,.12,1.38)
 box(iron,0,.65,-1.53,2.38,.059,.064)
 for(const a of sides){
  box(steel,a*1.156,.324,-1.53,.064,.65,.064)
  box(amber,a*1.156,.48,-1.53,.07,.096,.07)
 }
 box(ink,0,2.137,-1.805,.66,.097,.245)
 box(0xf3d49c,0,2.066,-1.805,.51,.061,.178)
 tube(bay,iron,-1.18,2.82,-2.11,.103,.26)
 tube(bay,edge,-1.132,3.51,-2.11,.014,1.22,0,0,-.078)
 box(amber,-1.084,4.11,-2.11,.035,.096,.036)
 tube(bay,iron,1.19,2.794,-.41,.158,.15)
 const lamp=new T.Mesh(new T.CylinderGeometry(.084,.122,.14,6),new T.MeshBasicMaterial({color:0xff943f}))
 lamp.position.set(1.19,2.939,-.41);root.add(lamp)
 tube(bay,iron,1.19,3.03,-.41,.134,.042)
 // Crossed steel hedgehogs on the shoulder opposite the gun. Leave
 // the whole six-metre gate throat and both patrol lanes unobstructed.
 for(let j=0;j<3;j++){
  const u=-(north?8:6.35)-4.66-j*1.82,v=-.78+j*.69
  const base=ground(x+c*u+s*v,z-s*u+c*v)-level
  block(u,base-.14,v,1.35,1.43,1.19)
  for(const t of sides){
   box(iron,u,base+.61,v,.155,1.96,.154,0,0,t*.753)
   box(rust,u,base+.61,v+.08,.184,1.96,.023,0,0,t*.753)
   box(amber,u-t*.51,base+1.15,v+.105,.194,.14,.031,0,0,t*.753)
  }
  box(iron,u,base+.62,v,.16,.16,1.69,.41)
  box(edge,u,base+.61,v+.123,.33,.3,.068)
  tube(bay,iron,u,base+.61,v+.173,.083,.06,H)
 }
 finish()
 const {position,uv}=bay.children[0].geometry.attributes
 for(let j=0;j<position.count;j++)uv.setXY(j,(position.getX(j)-.87*position.getZ(j))*.51,position.getY(j)*.51)
 scene.add(root)
 return root
}
function mount(parent,{x,z,angle,level},paint,i){
 const {root,part,rect,tube,drape,finish}=batch(paint,8)
 const stand=part(root,'Pintle'),slew=part(root,'Traverse'),gun=part(slew,'MG-50',0,1.56)
 const grips=part(gun,'Spade grips')
 const b=(...a)=>rect(gun,...a),bore=(color,v,r,l)=>tube(gun,color,0,0,v,r,l,H)
 tube(stand,iron,0,1.232,0,.079,.54)
 tube(stand,edge,0,1.137,0,.202,.076)
 tube(stand,ink,0,1.394,0,.149,.057)
 for(const t of sides){
  rect(slew,iron,.089*t,1.488,0,.04,.211,.137)
  tube(slew,edge,.108*t,1.56,0,.042,.035,0,0,H)
 }
 // Deep blued receiver, slotted cooling jacket and tapered booster.
 // Chamfered stamped receiver with rolled seams and a raised feed cover.
 drape(gun,0x465056,[[-.068,.054,.289,0,-.236,0,.52],[-.043,.076,.305,0,-.236,0,.83],[.047,.076,.305,0,-.236,0,1],[.072,.063,.285,0,-.236,0,1.21]],.32,8)
 for(const t of sides){
  b(0x92948a,t*.076,.038,-.287,.007,.008,.422)
  b(ink,t*.077,-.011,-.328,.009,.041,.197)
  b(0x636766,t*.082,-.012,-.346,.009,.022,.138)
  b(0xada48b,t*.08,.015,-.474,.008,.019,.045)
 }
 b(iron,.107,-.011,-.386,.069,.018,.026)
 b(cedar,.148,-.011,-.386,.033,.036,.042)
 b(0x705336,0,-.006,-.55,.124,.11,.034)
 b(ink,0,.061,-.203,.162,.043,.476)
 b(edge,0,.086,-.184,.123,.013,.402)
 b(iron,0,.108,-.22,.091,.047,.196)
 b(ink,0,.16,-.22,.061,.066,.132)
 b(0x618694,0,.161,-.151,.042,.045,.009)
 // Faceted barrel shroud, darker port recesses, heat-stained collar.
 bore(0x41494c,.352,.066,.601)
 for(const v of [.106,.58,.638]){
  bore(ink,v,.073,.032);bore(0x838780,v+.016,.072,.006)
 }
 bore(0x25292c,.725,.032,.158)
 bore(0x735137,.674,.046,.032)
 for(const t of sides){
  b(edge,.049*t,.034,.354,.008,.008,.573)
  for(let j=0;j<6;j++){
   b(0x090d10,.058*t,0,.16+j*.074,.006,.037,.045)
   b(ink,.018*t,.06,.16+j*.074,.023,.005,.046)
  }
  b(ink,.071*t,-.027,-.24,.011,.027,.482)
  for(let j=0;j<4;j++)tube(gun,edge,.078*t,.016,-.114-j*.112,.011,.016,0,0,H)
  b(iron,.043*t,.092,.661,.017,.114,.044)
  b(iron,.097*t,-.018,-.511,.152,.049,.052)
  rect(gun,cedar,.15*t,-.045,-.511,.044,.189,.052)
  // The palm closes around the cedar handle and folds back toward
  // the wrist at z=-.563. The upper bevel forms the inside thumb.
  drape(grips,0x30302c,[
   [-.105,.028,.035,.158*t,-.524,0,.54],[-.092,.046,.05,.156*t,-.525,0,.81],
   [-.054,.051,.055,.154*t,-.525,0,1.04],[-.017,.047,.048,.146*t,-.522,0,.88],
   [-.004,.025,.028,.137*t,-.527,0,.65]
  ],.68,7)
 }
 b(iron,0,.144,.661,.097,.016,.034)
 bore(ink,.796,.039,.084);bore(edge,.751,.043,.013)
 bore(iron,.866,.057,.104);bore(edge,.922,.065,.021);bore(0x0a0b0d,.934,.047,.012)
 // Linked rounds drape from the open feed into a battered ammunition tin.
 for(const t of sides){
  b(iron,-.335+.07*t,-.123,-.161,.021,.251,.307)
  b(edge,-.335+.07*t,-.024,-.005,.024,.041,.012)
  b(0x77765c,-.335,-.127,-.161+.082*t,.214,.208,.02)
 }
 b(0x686847,-.335,-.104,-.161,.205,.269,.293)
 b(ink,-.335,.019,-.161,.213,.039,.299)
 b(brass,-.34,-.097,-.009,.115,.051,.009)
 b(iron,-.197,-.078,-.16,.283,.029,.071)
 for(let j=0;j<10;j++){
  const u=-.092-j*.029,v=.056+.052*sin(j*.349)
  tube(gun,brass,u,v,-.17,.013,.141,H);tube(gun,0xe4b86c,u,v,-.235,.014,.009,H);tube(gun,ink,u,v,-.177,.015,.051,H)
  tube(gun,0xb47646,u,v,-.084,.009,.04,H)
 }
 const muzzle=new T.Group()
 gun.add(muzzle);muzzle.position.z=.94
 const plume=muzzleJet(muzzle)
 const operator=patrolModel(3),body=operator.root
 operator.dress({name:['Südweg','Ostwald','Nordweg','Westwald'][i],team:3,group:'Bastions'})
 body.getObjectByName('weapon').visible=false
 const torso=body.getObjectByName('torso'),hips=body.getObjectByName('hips')
 // The lower shoulder pivot needs a 20 mm step in at full depression.
 body.position.z=-1.065;hips.position.y=.876
 operator.head.position.x=-.041
 slew.add(body)
 const sleeves=sides.map(t=>({
  t,upper:torso.getObjectByName('arm'+t),fore:torso.getObjectByName('fore'+t)
 }))
 finish();parent.add(root)
 const intoTorso=new T.Quaternion(),wrist=V(),pole=V()
 function aim(yaw=0,pitch=0,flash=0,alive=true){
  slew.rotation.y=yaw
  gun.rotation.x=-pitch
  gun.position.z=-.036*flash
  muzzle.visible=alive&&ignite(plume,(1-flash)/14,flash,1.68,true)
  operator.head.rotation.x=.083-pitch*.73
  body.visible=grips.visible=alive
  if(!alive)return
  // At the lower traverse limit the grips rise toward the gunner's face.
  // Lean over the pintle with both boots planted, keeping the stock and
  // muzzle transforms entirely under the fire controller's authority.
  torso.rotation.x=.186+.26*max(0,-pitch)
  intoTorso.copy(torso.quaternion).invert()
  for(const {t,upper,fore} of sleeves){
   wrist.set(.15*t,-.053,-.563).applyQuaternion(gun.quaternion).add(gun.position)
    .sub(body.position).sub(hips.position).applyQuaternion(intoTorso)
   solveArm(upper,fore,wrist,pole.set(t*.71,-1,-.21))
  }
 }
 aim()
 return {x,y:level+1.56,z,angle,aim,muzzle,root:parent}
}
export function bastions(scene,walls){
 const shell=brush(new T.MeshLambertMaterial({map:castMix(),flatShading:true,vertexColors:true}),'wall')
 const paint=weathered(weatheredIron(),1.32)
 return stations.map(st=>mount(emplacement(scene,walls,st,st.i,shell),st,paint,st.i))
}
