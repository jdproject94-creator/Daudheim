// Remnant side by side. The fore-end, two barrels, bead and live hulls
// all rotate around a common hinge, even when a reload is interrupted.
import * as T from './lib/three.module.min.js'
const {PI,sin,cos,max,min}=Math
const steel=0x535558,blue=0x34393d,ink=0x1c2124,gilt=0xc4995c,umber=0x5a2918,walnut=0x955234
const two=[-1,1],H=3.595,bore=.619
const clamp=t=>max(0,min(1,t))
const curve=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const swing=.578
export function norn(root,mats,{kit,group,stencil}){
 const frame=kit(root,mats),{box,pin,rod,hose,put}=frame
 const action=group(root,'Barrel hinge'),mag=group(action,'Extractor')
 const barrel=kit(action,mats),lever=group(root,'Barrel release'),latch=kit(lever,mats)
 // Tang and pistol grip, flared walnut stock with a leather cheek rest.
 box(0,-1.874,6.71,3.51,4.87,9.68,walnut,.835,4,[.134,0,0])
 box(0,-2.913,16.97,4.29,6.89,13.21,walnut,1.16,4,[.135,0,0])
 box(0,-3.9,23.778,4.63,9.19,1.551,ink,.516,1,[.12,0,0])
 box(0,-3.9,23.053,4.53,8.9,.23,gilt,.074,0,[.12,0,0])
 box(0,-8.41,1.469,3.38,11.023,4.863,walnut,.76,4,[-.25,0,0])
 box(0,-12.78,2.59,3.48,1.28,4.696,umber,.45,4,[-.25,0,0])
 box(0,-13.31,2.751,3.341,.314,4.495,gilt,.115,0,[-.25,0,0])
 for(let i=0;i<9;i++)box(0,-.111-i*.089,10.81+i*1.13,4.523,2.336,1.673,i%3===0?0x50291e:0x613727,.594,1,[.096,0,0])
 for(const side of two){
  for(let i=0;i<7;i++)pin([side*1.64,-5.9-i*.868,-.2+i*.17],[side*1.64,-6.89-i*.868,1.61+i*.17],.088,umber,4,5)
  for(let j=0;j<6;j++){
   const z=11.36+j
   pin([2.211*side,-.261-.09*j,z],[2.211*side,-.159-.09*j,z+.636],.045,0xd6c297,2,5)
  }
 }
 // Sculpted breech face and sliding crossbolt.
 box(0,-.462,.031,5.34,5.662,5.989,blue,.56)
 box(0,-2.121,-7.021,5.213,2.452,9.866,steel,.484)
 box(0,-3.189,-7.032,4.063,.987,8.954,blue,.227)
 box(0,2.108,.08,4.315,.672,5.51,steel,.221)
 box(0,1.718,2.99,3.883,1.12,.218,ink,.108)
 lever.position.set(0,2.46,-.41)
 latch.pin([0,0,0],[0,.312,0],.844,blue,0,18)
 latch.box(0,.157,1.926,.598,.282,4.414,blue,.101)
 latch.box(0,.167,4.118,1.452,.466,1.997,steel,.157)
 for(let j=0;j<5;j++)latch.box(0,.414,3.463+.339*j,1.267,.062,.107,gilt)
 latch.finish()
 pin([-2.84,-1.718,-11.274],[2.84,-1.718,-11.274],.874,ink,0,18)
 for(const s of two){
  const x=s*2.681
  pin([x,-1.718,-11.274],[x*1.072,-1.718,-11.274],.748,gilt)
  pin([x*1.072,-1.718,-11.274],[x*1.081,-1.718,-11.274],.413,blue,0,6)
  box(x,-.461,.064,.163,3.267,4.203,gilt,.072)
  box(x*1.033,-.461,.064,.042,2.953,3.951,ink,.02)
  // Inlaid stave and flanking branches. Visible when the gun rolls to reload.
  const mark=(a,b,c,d)=>pin([x*1.044,a,b],[x*1.044,c,d],.071,0xe0be83,0,6)
  mark(.754,0,-1.657,0)
  for(const k of two){mark(.122,0,.66,1.044*k);mark(-.252,0,-1.312,.901*k)}
  for(const z of [-1.491,1.491])pin([x*1.04,-.477,z],[x*1.061,-.477,z],.102,gilt)
  rod(s*1.872,1.731,3.031,.43,.258,gilt)
  rod(s*1.872,1.731,3.168,.237,.017,blue,0,6)
  // Two low hammers, each indexed to its own breech.
  box(s*1.73,2.42,.097,.531,1.039,2.793,ink,.127,0,[-.288,0,0])
  for(let j=0;j<4;j++)box(s*1.73,2.998+.065*j,.407+j*.231,.775,.132,.132,steel,.045)
 }
 // Two gold triggers inside a continuous bowed steel guard.
 hose([[0,-3.33,-7.31],[0,-5.276,-7.08],[0,-6.669,-5.91],[0,-6.949,-2.531],[0,-6.42,-1.52],[0,-4.72,-1.06]],[.338,.316,.292,.312,.331,.293],blue,0)
 for(const s of two)hose([[s*.278,-3.22,-4+s*.687],[s*.278,-4.745,-4.26+s*.687],[s*.278,-5.33,-4.85+s*.687]],[.262,.197,.139],gilt,0)
 // Build about the hinge origin, subtract it locally to keep all dimensions
 // in the same space as the hands. A flat rib runs to a single luminous bead.
 action.position.set(0,-1.718,-11.274)
 const y=bore+1.718,z=11.274
 for(const s of two){
  const x=s*1.292
  barrel.rod(x,y,z-35.6,1.267,65.08,blue,0,24)
  barrel.rod(x,y,z-7.689,1.388,9.226,steel,0,24)
  barrel.rod(x,y,z-3.273,1.439,.376,ink,0,22)
  barrel.rod(x,y,z-3.048,1.149,.11,ink,1,22)
  for(const off of [-4.76,-6.282,-11.303,-32.8,-64.344,-66.12,-67.262]){
   const r=off>-12?1.401:1.301
   barrel.rod(x,y,z+off,r,.416,off===-6.282||off===-66.12?gilt:blue,0,22)
  }
  barrel.rod(x,y,z-68.09,1.367,.462,steel)
  barrel.rod(x,y,z-68.35,1.019,.098,ink)
  for(let j=0;j<4;j++)barrel.box(x,y+1.25,z-62+j*.825,.739,.054,.433,ink,.021)
  // Side engraving, animated with barrel rotation.
  for(let j=0;j<4;j++)barrel.box(s*2.664,y+.267,z-7.08-.829*j,.093,.565,.164,gilt,.034,0,[.491,0,0])
 }
 barrel.box(0,y+1.912,z-35.513,.995,.327,64.76,steel,.097)
 for(let j=0;j<19;j++)barrel.box(0,y+1.067,z-4.139-j*3.414,.855,1.494,1.754,blue,.065)
 barrel.box(0,y+2.127,z-35.513,.281,.126,63.955,gilt,.041)
 barrel.box(0,y+2.404,z-66.31,.407,.471,1.115,blue,.061)
 barrel.rod(0,H+1.718-.168,z-66.033,.148,.685,0xffc25e,3)
 barrel.box(0,y-2.259,z-22.125,4.651,3.12,20.293,walnut,.79,4)
 for(let j=0;j<14;j++)barrel.box(0,y-2.179,z-13.627-1.266*j,4.801,2.917,.431,j===0||j===13?gilt:umber,.211,4)
 // Brass heads, crimped red hulls, then the two fired primers.
 mag.position.set(0,y,z-3.007)
 const hulls=two.map(s=>{
  const hull=group(mag,'12 gauge shell'),h=kit(hull,mats)
  hull.position.x=s*1.292
  h.rod(0,0,-3.163,1.067,5.945,0x983827,1,20)
  h.rod(0,0,-.493,1.117,1.308,gilt)
  h.rod(0,0,.194,1.181,.164,gilt)
  h.rod(0,0,.291,.433,.067,ink)
  h.rod(0,0,.349,.378,.063,steel)
  for(let j=0;j<6;j++)h.rod(.794*cos(PI*j/3),.794*sin(PI*j/3),.286,.075,.037,ink,0,5)
  h.finish()
  return hull
 })
 frame.finish();barrel.finish()
 const home=mag.position.clone(),temp=new T.Vector3(),axis=new T.Vector3(1,0,0)
 function breakAction(r,rounds,hand,grip){
  const open=curve(r,.084,.28)*(1-curve(r,.763,.928))
  lever.rotation.y=.739*curve(r,.017,.113)*(1-curve(r,.789,.894))
  action.position.set(0,-1.718,-11.274);action.rotation.x=-open*swing
  mag.position.copy(home);mag.rotation.set(0,0,0)
  for(let j=0;j<2;j++){
   const hull=hulls[j],spent=!Number.isFinite(rounds)||rounds<=j
   const eject=spent?curve(r,.222,.416):0,load=spent?1-curve(r,.532,.705):0
   const entering=r>.427
   hull.visible=!spent||r<.401||r>.456
   hull.position.z=entering?load*10:eject*19
   hull.position.x=two[j]*(1.292+(entering?load*.112:eject*eject*5))
   hull.position.y=entering?load*1.335:4*eject
   hull.rotation.x=entering?load*.179:eject*eject*3.15
  }
  const reach=curve(r,.234,.519)*(1-curve(r,.667,.788))
  hand.position.copy(grip.base).sub(action.position).applyAxisAngle(axis,-open*swing).add(action.position)
  temp.copy(home);temp.z+=2.98+(1-curve(r,.532,.705))*10
  temp.applyAxisAngle(axis,-open*swing).add(action.position)
  temp.x-=4.281;temp.y-=1.346
  hand.position.lerp(temp,reach)
  hand.position.x-=sin(reach*PI)*7.84
  hand.rotation.set(-open*swing+.177*reach,.259*reach,-.46*reach)
 }
 return {H,action,mag,base:home,bore,tip:-68.36,relief:23,breakAction}
}
