// Local +Z is the snout. Surface landmarks below are pixels in the supplied
// four-view sheet. Each joint carries its own UVs through the physical fall.
import * as T from './lib/three.module.min.js'
import {panels,palette,coat} from './boar-coat.js'
import {boarMotion} from './boar-motion.js'
const {cos,sin,PI,abs,max,min}=Math,white=0xffffff
function hide(){
 const data=new Uint8Array(256*256*4),code='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
 for(let i=0;i<coat.length;i++){
  const hex=palette[code.indexOf(coat[i])]
  data.set([hex>>16,hex>>8,hex,255],i*4)
 }
 data.fill(255,data.length-4)
 // Keep a few rust-red texels inside the dark eye crease. Both eyes
 // are painted into the same surface as the brow, with no detached mesh.
 const [left,top,u,v,du,dv]=panels.face
 for(const side of [-1,1]){
  for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
   const r=(i/3)**2+((j+.5*i*side)/2)**2
   if(r>1.1)continue
   const x=Math.floor(u+(914+side*32-left+.5)*du)+i,y=Math.floor(v+(394-top+.5)*dv)+j
   data.set(r<.13?[245,187,155]:r<.87?[127,43,36]:[62,22,20],4*(y*256+x))
  }
 }
 const map=new T.DataTexture(data,256,256)
 map.colorSpace=T.SRGBColorSpace
 map.magFilter=map.minFilter=T.NearestFilter
 map.generateMipmaps=false;map.needsUpdate=true
 return new T.MeshLambertMaterial({name:'Boar hide',map,vertexColors:true,flatShading:true,side:T.DoubleSide})
}
function tex(x,y,z,key,u,v,f=1){
 if(!key)return [x,y,z,f,null,.998,.998]
 const [left,top,a,b,s,t]=panels[key]
 return [x,y,z,f*(key==='ivory'?1:.80),null,(a+(u-left+.5)*s)/256,(b+(v-top+.5)*t)/256]
}
function flank(s,u,v){
 return s<0?['right',max(443,min(659,817-u)),min(v,570)]:['side',u,v]
}
// Cross sections can be split on the spine so a wound never mirrors.
function rows(shell,part,n,stations,sample,color=white,closed=true){
 const p=[],ix=[],step=closed?n:n+1
 for(let i=0;i<stations.length;i++)for(let j=0;j<step;j++){
  const a=PI*j*(closed?2:1)/n,k=i*step+j,l=i*step+(j+1)%step
  p.push(sample(stations[i],cos(a),sin(a),i,j))
  if(i&&j<n)ix.push(k-step,l-step,k,k,l-step,l)
 }
 if(closed)for(let i=2,b=p.length-n;i<n;i++)ix.push(0,i,i-1,b,b+i-1,b+i)
 shell(part,color,p,ix)
}
function patch(shell,part,plate,points,c=white){
 shell(part,c,points.map(([x,y,z,u,v,k])=>tex(x,y,z,plate,u,v,k)),[0,1,2,0,2,3,0,3,1,1,3,2])
}
function ellipsoid(shell,part,c,x,y,z,w,h,d,tilt=0){
 rows(shell,part,8,[-.99,-.62,0,.62,.99],(a,u,v)=>{
  const r=Math.sqrt(1-a*a),dx=r*w*u,dy=r*h*v
  return tex(x+dx*cos(tilt)-dy*sin(tilt),y+dy*cos(tilt)+dx*sin(tilt),z+d*a,null,0,0,1+.12*v)
 },c)
}
function trunk(back,tail,shell){
 const profile=[
 // depth, centre, width, height, side U, top and bottom V
  [-.745,.048,.112,.168,359,391,464],[-.675,.068,.255,.287,351,385,476],
  [-.53,.069,.324,.329,329,373,476],[-.365,.068,.31,.343,308,369,473],
  [-.223,.029,.298,.338,290,370,484],[-.046,.014,.361,.378,265,369,487],
  [.136,.025,.394,.418,240,357,489],[.308,.043,.401,.458,212,339,485],
  [.429,.072,.364,.438,188,338,481],[.548,.101,.327,.381,165,344,474],
  [.648,.098,.277,.311,151,363,458],[.72,.102,.194,.226,140,382,447]
 ]
 for(const s of [-1,1]){
  for(const strip of [profile.slice(0,9),profile.slice(8)])rows(shell,back,7,strip,([z,y,w,h,u,t,b],v,x)=>{
   const right=s<0&&strip[0]===profile[0]
   return tex(s*x*w*(1+.084*v),y+v*h,z,right?'right':'side',right?min(643,817-u):u,
    (right?max(361,t):t)+(.5-.5*v)*(b-(right?max(361,t):t))-x*1.5,1.1-.16*abs(v)-.09*max(0,-v))
  },white,false)
 }
 // Rump and tail, with a dark split brush at the end.
 rows(shell,back,12,[[-.772,.045,.075,.145],[-.725,.063,.213,.235],[-.613,.079,.294,.305]],
  ([z,y,w,h],x,v)=>tex(x*w,y+v*h,z,'rear',1174-x*w*176,417-v*h*173))
 rows(shell,tail,6,[[0,.022,.04],[-.084,-.033,.039],[-.146,-.13,.028],[-.167,-.248,.02],[-.177,-.307,.015],[-.211,-.393,.034],[-.198,-.473,.003]],
  ([z,y,r],x,v)=>tex(x*r,y+v*r*.47,z+v*r,'side',200+v*9+x*6,354+abs(y)*55,.41+.09*x))
 for(const s of [-1,1])patch(shell,tail,'side',[[0,-.31,-.175,192,348],[.029*s,-.378,-.21,198,342],[0,-.39,-.183,224,350],[.036*s,-.457,-.252,230,355]])
 // Hand laid, staggered locks. The mane runs back from the poll and
 // thins out over the waist instead of forming a continuous saw edge.
 let seed=563
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 for(let i=0;i<14;i++){
  const z=.758-i*.066,a=1-min(1,abs(z-.398)*1.39),h=.384+.16*a-(z>.47?(z-.47)*.31:0)
  for(const lane of [0,-1,1,-2,2]){
   const s=lane<0?-1:1,j=abs(lane),x=lane*(.066+random()*.026)+.06*(random()-.5)
   const top=h-.023*j*j-.06*random(),length=.098+.094*a+.035*random(),width=.059+.04*random()
   const u=149+random()*47
   patch(shell,back,'side',[
    [x-width,top-.103,z,u+6,381,.77],[x+width,top-.096,z+.016,u-2,381,.73],
    [x+s*.016,top+.058*a,z-.06,u+20,353,1.26],
    [x+s*.026,top+(.058+.072*random())*a+.045-.041*j,z-length*(.72+random()*.42),u+40,349,.79]])
  }
 }
 for(const s of [-1,1])for(let i=0;i<8;i++){
  const z=.41-i*.105,y=-.303-.043*sin(.6+i*.49),x=s*(.068+.052*random())
  patch(shell,back,'side',[[x-.052,y+.11,z,213,456],[x+.052,y+.1,z,221,457],[x,y+.05,z-.12,235,463],[x,y-.05*random(),z-.104,233,468,.67]])
 }
}
function leg(shell,hip,knee,s,f){
 const front=f>0
 // The bellies of the shoulder and ham carry the painted scars.
 function limb(part,sections){
  rows(shell,part,10,sections,([y,w,d,z,u,r,v],a,b)=>{
   const q=flank(s,u-a*r,v)
   return tex(w*b,y,z+d*a,...q,.93+.18*b*s)
  })
 }
 limb(hip,front?[
  [.312,.066,.103,.03,204,17,388],[.221,.154,.186,.018,207,26,401],
  [.081,.195,.203,0,208,31,425],[-.047,.188,.183,-.018,212,28,444],
  [-.174,.141,.134,-.039,211,22,468],[-.264,.093,.094,-.055,211,14,485],
  [-.342,.076,.078,-.079,211,10,501],[-.38,.046,.052,-.077,211,7,511]
 ]:[
  [.28,.072,.105,-.01,329,14,389],[.18,.122,.175,-.034,337,23,401],
  [.052,.142,.199,-.023,338,26,423],[-.096,.129,.171,.013,334,24,451],
  [-.19,.094,.139,.066,337,19,474],[-.302,.078,.096,.085,345,11,493],[-.381,.05,.067,.082,349,9,503]
 ])
 const dz=f*.092+.032,u=front?206:354
 limb(knee,[
  [.053,.062,.074,0,u,10,490],[.001,.078,.079,.005,u,11,508],
  [-.098,.062,.071,dz*.28,u,9,522],[-.188,.05,.055,dz*.72,u,8,538],
  [-.24,.058,.064,dz*.93,u,9,546],[-.294,.054,.052,dz,u,7,551]
 ])
 for(const side of [-1,1]){
  rows(shell,knee,7,[[-.247,.021,.031,-.017],[-.274,.03,.062,.001],[-.321,.036,.079,.018],[-.346,.036,.083,.027]],
   ([y,w,d,z],a,b,i)=>tex(side*(.031+.004*i)+b*w,y,dz+z+a*d,'side',202-a*9,551+i*4,.73+.36*a))
  patch(shell,knee,null,[[side*.033,-.232,dz-.026],[side*.049,-.248,dz-.04],[side*.024,-.265,dz-.043],[side*.043,-.285,dz-.085]],0x372d27)
 }
}
// Transport a polygonal cross section around the bend in each tusk.
// Ring brightness varies along the ivory, from stained root to worn tip.
function tusk(shell,part,s,path){
 rows(shell,part,8,path,([x,y,z,r],a,b,i)=>{
  const l=path[max(0,i-1)],h=path[min(i+1,path.length-1)]
  const angle=Math.atan2(h[1]-l[1],h[0]-l[0])
  return tex((x-r*a*sin(angle))*s,y+r*a*cos(angle),z+r*b,'ivory',975+5*b+2*a,461-2*a+1.8*b,(.79+.46*i/(path.length-1))*(1+.17*a))
 })
}
// A single continuous surface from poll through both sockets to the nose.
// The rows follow the folds of the face in the frontal painting. Entries
// are horizontal distance from the midline, height on sheet and depth in mm.
// The dark crease, iris and reflected light all sit inside the cheek profile.
function skull(head,shell,s){
 const mask=[
  [[0,328,60],[12,333,71],[22,337,71],[28,339,72],[35,342,69],[40,344,63],[46,346,40],[50,352,18]],
  [[0,355,183],[13,353,176],[23,351,168],[29,352,158],[35,352,147],[40,354,132],[47,359,107],[53,363,66]],
  [[0,376,263],[13,375,258],[23,369,253],[28,366,244],[34,364,229],[40,365,212],[49,371,155],[55,377,90]],
  [[0,386,306],[14,384,307],[23,383,304],[28,381,292],[34,377,276],[40,375,253],[47,381,198],[55,390,118]],
  [[0,392,337],[15,394,327],[23,399,308],[28,392,291],[34,385,262],[39,383,244],[47,387,201],[56,394,117]],
  [[0,397,365],[14,398,337],[23,401,306],[29,396,278],[33,391,261],[38,387,242],[47,391,203],[56,398,116]],
  [[0,401,389],[14,402,359],[23,403,301],[29,399,277],[33,394,259],[38,390,238],[47,395,201],[56,402,115]],
  [[0,408,425],[14,409,379],[24,406,309],[29,403,284],[34,397,264],[39,393,240],[48,400,205],[56,405,118]],
  [[0,417,466],[15,416,435],[24,412,345],[31,411,303],[38,407,269],[42,401,246],[49,404,211],[57,413,109]],
  [[0,426,508],[15,425,484],[26,423,396],[34,422,348],[42,418,300],[48,414,253],[54,410,211],[61,418,107]],
  [[0,434,559],[16,435,546],[25,440,501],[33,435,416],[38,432,373],[43,428,316],[49,426,249],[59,433,141]],
  [[0,443,587],[13,447,582],[23,451,558],[28,452,524],[32,451,471],[38,446,378],[43,442,275],[53,448,122]],
  [[0,466,588],[12,467,580],[20,468,554],[24,467,508],[29,466,457],[34,463,388],[38,460,276],[45,458,117]],
  [[0,478,501],[7,478,496],[14,478,486],[19,478,453],[23,476,393],[27,474,348],[30,472,274],[32,471,115]]
 ]
 const v=[],ix=[]
 for(let i=0;i<mask.length;i++){
  for(let j=0;j<8;j++){
   const [u,y,z]=mask[i][j],k=v.length
   const light=(i===6||i===5)&&j===4?1.44:i<10?.99:.79
   v.push(tex(s*u/210,.088-(y-394)/213,z*.001,'face',914+s*u,y,light))
   if(i&&j)ix.push(k-9,k-1,k,k-9,k,k-8)
  }
 }
 shell(head,white,v,ix)
 // Wrap onto the cheek with a separate grain direction behind the eyes.
 rows(shell,head,3,mask,(row,a,b,i,j)=>{
  const [u,y,z]=row[7],q=j/3
  return tex(s*(u/210+q*(.251-u/210)+.022*b),.088-(y-394)/213,
   z*.001*(1-q)-q*.095,'side',124+q*33,370+i*7.7,.87+.13*b)
 },white,false)
 // Fill the muzzle underside and the occiput.
 const base=v.slice(-8)
 const inside=base.map(([,y,z])=>tex(0,y,z,'face',914,481,.67))
 const f=[]
 for(let i=1;i<8;i++)f.push(i-1,i,i+8,i-1,i+8,i+7)
 shell(head,white,base.concat(inside),f)
}
function face(head,jaw,ears,shell){
 rows(shell,head,12,[[-.19,.018,.148,.192],[-.085,.019,.252,.283],[.012,.016,.263,.298],[.126,.007,.208,.254]],
  ([z,y,w,h],x,v)=>tex(x*w,y+h*v,z,'side',142-z*91,407-v*37+x*11,.91))
 for(let i=-3;i<=3;i++){
  const x=i*.048,h=.38-.024*abs(i)
  patch(shell,head,'side',[[x-.065,h-.169,.106,147,387],[x+.067,h-.133,.102,159,379],
   [x,h-.095,.143,178,360,1.1],[x*1.12,h+.024*cos(i*7),.044,203,347]])
 }
 for(const s of [-1,1]){
  skull(head,shell,s)
  // Folded cartilage, cupped inner ear and cheek ruff.
  const ear=ears[s<0?0:1]
  const outline=[[-.068,-.017,.013,936,372],[-.075,.077,.011,939,353],[-.008,.16,.026,952,341],[.161,.24,.011,990,324],
   [.139,.14,.022,984,348],[.107,.045,.025,979,362],[.047,-.023,.033,968,372]]
  const rim=[],ix=[]
  for(const scale of [1,.77])for(const [x,y,z,u,v] of outline){
   const outer=scale===1
   rim.push(tex(s*(.033+(x-.033)*scale),.078+(y-.078)*scale,z+(outer?-.035:.011)+x*.35,'face',960+(u-960)*scale,354+(v-354)*scale,outer?1.32:1.12))
  }
  rim.push(tex(s*.033,.08,-.016,'face',969,350,.62))
  const outer=rim.slice(0,7).map(([x,y,z])=>tex(x,y,z,'side',138-s*x*104,404-y*156,.79))
  outer.push(tex(s*.025,.09,-.069,'side',138,383,.94))
  const back=[]
  for(let i=0;i<7;i++){
   const j=(i+1)%7
   ix.push(i,j,7+i,7+i,j,7+j,7+i,7+j,14)
   back.push(j,i,7)
  }
  shell(ear,white,rim,ix)
  shell(ear,white,outer,back)
  for(let i=0;i<5;i++){
   const x=.236+.05*sin(i*.79),y=.058-i*.061,z=.095+.027*i
   patch(shell,head,'side',[
    [s*(x-.078),y+.065,z+.106,114,406+6*i],[s*(x-.02),y-.039,z+.054,122,418+6*i],
    [s*(x+.027),y+.01,z-.004,131,410+7*i,1.29],[s*(x+.034),y-.133,z-.086,140,428+7*i,.82]])
  }
  tusk(shell,head,s,[
   [.104,-.226,.359,.059],[.179,-.237,.415,.076],[.29,-.219,.461,.069],
   [.384,-.164,.488,.059],[.447,-.047,.521,.047],[.466,.056,.479,.034],
   [.459,.143,.455,.021],[.427,.231,.432,.002]
  ])
  tusk(shell,head,s,[[.151,-.201,.384,.031],[.183,-.152,.423,.033],[.207,-.077,.454,.002]])
  tusk(shell,jaw,s,[[.071,-.108,.219,.032],[.135,-.086,.249,.031],[.187,-.017,.278,.002]])
 }
 // The sides of the muzzle unwrap along its length. Only the tip
 // projects front-on, keeping the nostrils off the side walls.
 for(const side of [-1,1]){
  rows(shell,head,7,[[.516,.117,.089],[.566,.124,.085],[.604,.129,.098],[.634,.13,.096]],
   ([z,w,h],y,x,i)=>tex(side*w*x,-.207+y*h,z+.028*y,'face',916+side*(12+i*2),462-y*12,.71+.09*i),white,false)
 }
 const cap=[tex(0,-.207,.648,'face',914,461,.89)],indices=[]
 for(let j=0;j<14;j++){
  const u=cos(PI*j/7),v=sin(PI*j/7)
  cap.push(tex(v*.13,-.207+u*.096,.634+.028*u,'face',914+v*26,462-u*18,1.09+u*.09))
  indices.push(0,j+1,(j+1)%14+1)
 }
 shell(head,white,cap,indices)
 for(const s of [-1,1]){
  ellipsoid(shell,head,0x643737,.058*s,-.209,.641,.043,.04,.007,.45*s)
  ellipsoid(shell,head,0x1d1012,.058*s,-.207,.647,.033,.034,.008,.46*s)
 }
 // Deep throat under a hinged lower lip. Teeth remain part of the jaw.
 ellipsoid(shell,head,0x36191c,0,-.209,.268,.128,.104,.139)
 rows(shell,jaw,10,[[-.092,-.018,.122,.077],[.006,-.057,.179,.089],[.121,-.114,.143,.077],
  [.198,-.126,.133,.065],[.288,-.127,.098,.049],[.33,-.119,.074,.032]],
  ([z,y,w,h],a,b)=>tex(a*w,y+b*h,z,'side',123-z*150,469-b*6,.93+.14*b))
 ellipsoid(shell,jaw,0x39171a,0,-.078,.159,.123,.037,.153)
 ellipsoid(shell,jaw,0x8a4141,0,-.055,.173,.084,.027,.125)
 for(let i=-2;i<=2;i++)ellipsoid(shell,jaw,0xb99a73,.029*i,-.08,.306-.009*abs(i),.016,.023,.017)
}
function sculpt({root,joint,shell,finish}){
 const part=(name,parent,...xyz)=>{const j=joint(parent,...xyz);j.name=name;return j}
 const back=part('body',root,0,.72,0),head=part('head',back,0,.10,.56)
 const jaw=part('jaw',head,0,-.19,.19)
 const ears=[-1,1].map(s=>part('ear'+s,head,s*.204,.152,.049))
 for(const s of [-1,1])for(const f of [-1,1]){
  const hip=part('leg'+s+'/'+f,back,s*.218,-.033,f===1?.371:-.478)
  const knee=part('knee'+s+'/'+f,hip,0,-.341,-f*.079)
  knee.userData.to=[0,-.303,.092*f+.032]
  leg(shell,hip,knee,s,f)
 }
 const tail=part('tail',back,0,.16,-.689)
 trunk(back,tail,shell)
 face(head,jaw,ears,shell)
 finish()
 return root
}
let template
export function wildBoar(rig){
 template??=sculpt(rig(hide()))
 const root=template.clone(),get=n=>root.getObjectByName(n)
 const back=get('body'),head=get('head'),jaw=get('jaw'),tail=get('tail'),ears=[get('ear-1'),get('ear1')],limbs=[]
 for(const s of [-1,1])for(const f of [-1,1])limbs.push([get('leg'+s+'/'+f),get('knee'+s+'/'+f),s,f])
 const pose=boarMotion({back,head,tail,jaw,ears,limbs})
 pose({})
 return {root,pose,head,body:back,limbs}
}
