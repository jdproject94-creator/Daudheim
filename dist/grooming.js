import * as T from './lib/three.module.min.js'
import {colors} from './lineage.js'
import {dome} from './anatomy.js'
const {sin,cos,PI,abs,max,min,floor}=Math
const map=new T.Texture()
let pending
export function prepareHair(){
 if(typeof Image==='undefined')return
 return pending??=new Promise((resolve,reject)=>{
  const im=new Image()
  im.onload=()=>{
   const tex=new T.Texture(im)
   tex.magFilter=tex.minFilter=T.NearestFilter;tex.generateMipmaps=false;tex.needsUpdate=true
   for(const m of materials)m.map=tex
   resolve()
  }
  im.onerror=()=>{pending=null;reject(Error('Missing hair atlas'))}
  im.src='locks69.webp'
 })
}
const materials=colors.map(color=>new T.MeshLambertMaterial({map,alphaTest:.5,color:new T.Color(color).multiplyScalar(1.41),side:T.DoubleSide,flatShading:true,vertexColors:true}))
const bank=new Map()
export function groom(p){
 const f=p.gender,h=p.hat&&p.hat!=='radio'?10:p.hair
 if(h===10)return null
 const key=f*11+h
 if(!bank.has(key))bank.set(key,cut(f,h))
 const o=new T.Mesh(bank.get(key),materials[p.color]);o.name='Grooming';return o
}
function cut(f,h){
 const xyz=[],rgb=[],idx=[],uv=[],w=f?.965:1
 function surface(n,m,point,tile=0,seed=0,repeat=1){
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
   const [x,y,z,k]=point(i,j),v=xyz.length/3
   xyz.push(x*w*.001,y*.001,z*.001);rgb.push(k,k,k)
   const u=i/(n-1)*repeat
   uv.push((768+tile*32+.5+31*(1-abs(1-u%2)))/1024,1-(384+(seed&3)*32+.5+31*j/(m-1))/512)
   if(i&&j)idx.push(v-n-1,v-n,v-1,v-1,v-n,v)
  }
 }
 // Two facets across each strip, a different painted edge at each tip.
 // Rows are centre, half-span along the tangent and relief on the ridge.
 function strand(path,angle,tile,seed,tone=1){
  const s=sin(angle),c=cos(angle)
  surface(3,path.length,(i,j)=>{
   const [x,y,z,r,d]=path[j],u=i-1,v=u?0:d
   return [x+c*u*r+s*v,y+v*.36,z-s*u*r+c*v,tone*(u?.76:1.24)]
  },tile,seed)
 }
 function knot(x,y,z,r,angle){
  surface(8,5,(i,j)=>{
   const a=i*2*PI/7+angle+j*.3,q=r*[.07,.83,1,.81,.07][j]
   return [x+sin(a)*q,y+r*(1-j*.5),z+cos(a)*q,.88+.17*sin(i*9)]
  },0,2,2)
 }
 const sides=[-1,1]
 // Fit the crown directly around the parietal and occipital sections.
 // Front UV follows the sheets' silhouette, with a fitted fringe.
 // The silhouette carries the locks and their contact shading.
 if(h!==10){
  const style=h+f*10,buzz=!f&&h===6
  const length=f?[116,12,4,8,223,7,179,147,3,99][h]:[8,1,29,57,0,101,0,1,83,19][h]
  const width=f?[18,7,5,11,19,11,9,15,5,23][h]:[7,5,7,17,5,18,0,3,17,11][h]
  const lift=f?[17,19,14,20,20,13,16,17,12,20][h]:[20,12,18,23,31,25,3,14,20,18][h]
  const top=134+lift,part=f?[-28,23,2,-5,0,-2,5,-14,0,-6][h]:[32,-18,0,30,-27,22,0,4,0,0][h]
  const page=(slot,u,v)=>[(128*(slot%8)+.5+127*min(1,max(0,u)))/1024,1-(128*floor(slot/8)+.5+127*min(1,max(0,v)))/512]
  function patch(n,m,fn,pole=false){
   const start=xyz.length/3
   for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const [x,y,z,k,slot,u,v]=fn(i,j),l=start+j*n+i
    xyz.push(x*w*.001,y*.001,z*.001);rgb.push(k,k,k);uv.push(...page(slot,u,v))
    if(i&&j){if(j>1||!pole)idx.push(l-n-1,l-n,l-1);idx.push(l-1,l-n,l)}
   }
  }
  // One closed hairline from the part to the nape. Both UV islands
  // evaluate the same vertex at each temple, even on a cropped cut.
  const loose=f?[1,7,9].includes(h):[1,3,5,9].includes(h)
  const line=f?[66,47,71,66,69,69,70,52,71,63][h]:[68,54,70,39,71,43,68,69,66,56][h]
  function hairline(a){
   const q=abs(a),u=sin(a)
   if(q<=.84){
    const split=(u-part/98)
    const points=loose?5*sin(14*a+h)+4*sin(9*a-1):2.3*sin(9*a+h)
    return line+points-10*u*u+(h===9||h===5||f&&h===7?23:6)*max(0,1-abs(split)*4)
   }
   if(q<1.14)return 57-(q-.84)*141
   if(q<1.65)return 14-3*cos(9*a)
   return 10+max(-1,cos(a)*1.7)*(buzz?60:77+min(32,length*.58))+4*sin(a*19)
  }
  // Fit a section to the measured cranial profile, then add crown
  // volume. The final loop turns inward into the skin.
  function scalp(a,y,extra=0){
   let j=1
   while(j<dome.length-1&&dome[j][0]<y)j++
   const lo=dome[j-1],hi=dome[j],t=max(0,min(1,(y-lo[0])/(hi[0]-lo[0])))
   const val=k=>lo[k]+(hi[k]-lo[k])*t
   const shrink=max(0,-y)
   const rx=val(1)-shrink*.25,rz=val(2)-shrink*.175
   return [(rx+extra)*sin(a),y,val(3)+shrink*.082+(rz+extra)*cos(a)]
  }
  function shell(a,j){
   const end=hairline(a),front=max(0,cos(a)),swirl=sin(7*a+h)
   const y=[134,130,119,100,82,82+(end-82)*.4,82+(end-82)*.79,end,end-4][j]
   const gain=[1,.97,.89,.66,.36,.2,.07,0,0][j]
   const volume=buzz?4:5+width*.66+front*5+swirl*1.9
   const extra=volume*[0,.32,.62,.87,1,.94,.74,.32,0][j]+(j===8?-6:0)
   const [x,,z]=scalp(a,y,extra)
   const dx=part*gain*.25
   return [x+dx,y+gain*(lift+(buzz?0:swirl*3*sin(j*.77))),z,dx]
  }
  function crown(i,j,back){
   const n=back?12:24,a=back?PI/2+i*PI/n:(i-n/2)*PI/n
   // Bend the projection boundary backwards with the grain.
   const flow=.36*sin(j*.41)*cos(a-PI/2)
   const [x,y,z,dx]=shell(a+flow>PI?a+flow-2*PI:a+flow,j)
   const edge=[.9,1,1.06,1,.99,.96,.88,.68,.46][j]
   const value=edge*(.95+.095*cos(8*(a+flow)+h))
   if(back)return [x,y,z,value,20+h,i/n,j/8]
   const u=.488+.461*(x-dx)/(106+width)
   const fixed=u+(i<12?-u:1-u)*max(0,1-min(i,24-i)/3)**2
   return [x,y,z,value,style,fixed,(top-y)/(top+(loose?12:45))]
  }
  patch(25,9,(i,j)=>crown(i,j,false),true)
  patch(13,9,(i,j)=>crown(i,j,true),true)
  // Lay a tapered blade across the surface. Feet at both ends are
  // buried in the adjacent rings so there is no floating root or lip.
  function blade(path,tone,seed){
   surface(3,path.length,(i,j)=>{
    const [a,y,r,d]=path[j],u=i-1
    const [x,Y,z]=scalp(a+r*u,y,d-(u?3:0))
    return [x,Y+u*1.6,z,tone*(u?.81:1.19)]
   },2,seed)
  }
  for(const s of sides){
   blade([[1.02*s,64,.14,3],[1.17*s,38,.164,9],[1.24*s,9,.109,6],[1.24*s,-14,.092,4],[1.25*s,buzz?-21:-32,.03,1]],.8,h)
   if(buzz)continue
   blade([[1.25*s,126,.23,5],[1.48*s,102,.19,9+width*.42],[1.74*s,73,.18,8+width*.48],[1.91*s,45,.13,7+width*.34],[2.16*s,27,.02,3]],.61,h+1)
   blade([[1.06*s,75,.19,6],[1.32*s,53,.19,13],[1.56*s,28,.13,9],[1.76*s,5,.017,1]],.96,h+2)
   if(!loose&&length<40)blade([[.67*s,79,.14,6],[.91*s,61,.145,12],[1.04*s,36,.079,8],[1.12*s,14,.012,1]],.86,h+1)
   if(length<45)for(let i=0;i<5;i++){
    const a=s*(1.85+i*.286),y=hairline(a),v=sin(26*i+h)
    blade([[a-.38*s,70+v*16,.124,3],[a-.13*s,19+v*21,.21,10+width*.6],[a,y+12,.144,6+width*.22],[a-.08*s,y-13-6*cos(i*9),.012,0]],.75+.1*v,i)
   }
  }
  if(loose||(!f&&[0,4,8].includes(h))||f&&[0,4].includes(h)){
   const sweep=!f&&[0,1,3,4].includes(h)
   const count=loose?6:3
   for(let i=0;i<count;i++){
    const a=(sweep&&!loose?-.8+.32*i:.84*(2*i/(count-1)-1)+.09*cos(i*7+h)),sign=sweep?-1:Math.sign(a-part*.01)||1
    const y=hairline(a)-(loose?10:3)-9*cos(i*11+h)
    const l=loose?.34+.13*cos(i*3):.59
    blade([[a-sign*l,109,.12,6],[a-.78*sign*l,93+7*cos(i*21),.17,13+width*.63],[a-.36*sign*l,(y+99)*.5,.125,13+width*.55],[a,y+6,.047,6],[a+.033*sign,y,.01,0]],.81+i%2*.12,i)
   }
  }
  if(length>39){
   const bob=f&&h===0
   const wave=(f&&[4,9].includes(h))||!f&&h===8
   patch(21,6,(i,j)=>{
    const a=1.18+i*(2*PI-2.36)/20+.06*sin(j*1.6+i*2),c=cos(a),v=sin(17*i+h)
    const k=j/5,r=[91,111,119,122,121,109][j]+(wave?16*sin(2.73*j+v)+6:0)+(bob?4:7*v)
    return [r*sin(a),68-(length+68)*k+v*k*(bob?4:24),r*c-7,.9+.23*v,20+h,abs(1-i%10*.2),k]
   })
   for(const s of sides)for(let i=0;i<(bob?2:5);i++){
    const a=1.18+i*.43,x=s*sin(a),z=cos(a),v=sin(5*i+h),l=length*(bob?1:1.11+.12*v)
    strand([[96*x,61,101*z,20,8],[112*x,6,120*z,26,9],[x*(115+12*v),-l*.47,129*z+14,24,7],[x*(121-9*v),-l*.79,118*z-3,20,5],[x*(bob?96:142),-l,136*z+14*v,10,2]],s*a,1,i)
   }
  }
  if(f&&h===2||!f&&h===7)knot(0,f?136:127,-103,f?51:42,.1)
  if(f&&h===2)for(const s of sides)strand([[60*s,81,76,11,8],[89*s,21,69,8,5],[84*s,-76,82,5,4]],s*.6,1,3)
  // Weave the crown across the temples, following the parietal
  // contour. All three ribbons share the same draw and palette.
  if(f&&h===3)for(let i=0;i<3;i++){
   const path=[]
   for(let j=0;j<=28;j++){
    const a=i*2*PI/3+j*1.31,t=(j-14)*.143
    const y=85+21*cos(t)-31*(1-cos(t))**2+7*cos(a)
    const [x,Y,z]=scalp(t,y,22+7*sin(a)-15*max(0,(abs(t)-1.68)*3))
    path.push([x,Y,z,10,3.4])
   }
   surface(3,path.length,(u,j)=>{
    const [x,y,z,r]=path[j],t=(j-14)*.143,d=(u-1)*r
    return [x+sin(t)*(d*.58+3),y-d,z+cos(t)*(d*.72+3),u===1?1.24:.63]
   },0,i)
  }
  if(f&&h===5)for(let i=0;i<3;i++){
   const path=[]
   for(let j=0;j<=14;j++){
    const a=i*2.094+j*1.4
    path.push([85+27*sin(j*.2)+15*cos(a),14-20*j,-81+12*j+13*sin(a),19-j*.78,10])
   }
   strand(path,.6,1,i)
  }
  if(f&&(h===6||h===8))for(let i=-2;i<=2;i++){
   const y=h===8?108:36,x=i*16
   strand([[0,y,-74,20,7],[x*.33,y+5,-116,25,10],[x*.46,y+12,-140,27,10],[x,y-39,-173+i*7,26,12],[x+13,-105,-171+i*9,24,12],[x+2,-180,-158+i*5,19,6],[x+21,-247+15*sin(i*8),-181,9,5]],PI+i*.57,1,i)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals()
 g.userData.shared=true
 return g
}
