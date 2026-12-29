import * as T from './lib/three.module.min.js'
import {pawSteps} from './paw-steps.js'
import {animateStray} from './stray-motion.js'
import {panels,palette,coat} from './stray-coat.js'

function hideMaterial(){
 const pixels=new Uint8Array(256*256*4),alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
 for(let i=0;i<coat.length;i++){
  const n=palette[alphabet.indexOf(coat[i])],j=4*i
  pixels[j]=n>>16;pixels[j+1]=n>>8;pixels[j+2]=n;pixels[j+3]=255
 }
 // Repaint the two existing sockets in the face panel. Outer corners
 // slope up, but both catchlights face the same light source.
 const socket=[
  '.....1110',
  '...112221',
  '..1245542',
  '.12466531',
  '11234421.',
  '.0211120.',
  '..030....'
 ]
 const tones=[0x382a25,0x150f0e,0x291a18,0x513932,0x5d5751,0x85837a,0xaba99b]
 for(const side of [-1,1]){
  const cx=side<0?19:46,cy=209
  for(const [row,line] of socket.entries())for(let i=0;i<line.length;i++){
   if(line[i]==='.')continue
   const x=cx+side*(i-5),y=cy+row-3
   const color=x===cx-1&&y===cy-1?0xdad9c9:tones[line[i]]
   pixels.set([color>>16,color>>8,color,255],4*(256*y+x))
  }
 }
 pixels.fill(255,pixels.length-4)
 const map=new T.DataTexture(pixels,256,256)
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false
 map.magFilter=map.minFilter=T.NearestFilter;map.needsUpdate=true
 return new T.MeshLambertMaterial({name:'strayHide',map,vertexColors:true,flatShading:true,side:T.DoubleSide})
}
// UV landmarks are in the original model-sheet coordinates. The flank
// is mirrored at the ridge, the muzzle and ears use the frontal study.
const chalk=0xffffff
function point(x,y,z,plate,u,v,g=1){
 if(!plate)return [x,y,z,g,null,.998,.998]
 const [x0,y0,l,t,dx,dy]=panels[plate]
 return [x,y,z,g,null,(l+(u-x0+.5)*dx)/256,(t+(v-y0+.5)*dy)/256]
}
function rings(shell,part,rows,n,sample,c=chalk,caps=3){
 const points=[],faces=[]
 for(let i=0;i<rows.length;i++)for(let j=0;j<n;j++){
  const a=2*Math.PI*j/n,k=i*n+j,l=i*n+(j+1)%n
  points.push(sample(rows[i],Math.cos(a),Math.sin(a),j))
  if(i)faces.push(k-n,l-n,k,k,l-n,l)
 }
 const m=(rows.length-1)*n
 for(let i=2;i<n;i++){
  if(caps&1)faces.push(0,i,i-1)
  if(caps&2)faces.push(m,m+i-1,m+i)
 }
 shell(part,c,points,faces)
}
function sculpt({root,joint,shell,finish}){
 const body=joint(root,0,.433,0),head=joint(body,0,.136,.278)
 const jaw=joint(head,0,-.032,.048),tail=joint(body,0,.015,-.257)
 body.name='body';head.name='head';jaw.name='jaw';tail.name='tail'
 const loft=(part,rows,plate='flank',n=8,c=chalk,caps=3)=>rings(shell,part,rows,n,
  ([z,y,w,h,u,t,b],x,v)=>point(w*x,y+h*v,z,plate,u,(t+b-(b-t)*v)/2,.96+.09*v),c,caps)
 const fold=(part,plate,a,b,edge,tip,c=chalk)=>{
  shell(part,c,[a,b,edge,tip].map(([x,y,z,u,v,g])=>point(x,y,z,plate,u,v,g)),[0,1,2,2,1,3,0,2,3,0,3,1])
 }
 loft(body,[
  [-.285,.018,.035,.045,663,405,441],[-.249,.022,.075,.094,641,375,437],
  [-.183,.032,.085,.105,607,361,438],[-.11,.044,.063,.086,583,357,431],
  [-.06,.017,.072,.105,559,357,461],[.004,0,.091,.137,532,353,479],
  [.067,-.008,.104,.151,493,343,485],[.133,0,.107,.164,460,331,487],
  [.181,.033,.102,.158,437,311,466],[.221,.085,.092,.13,416,292,417],
  [.265,.12,.082,.093,392,277,373],[.3,.132,.055,.061,377,285,352]
 ],'flank',8,chalk,1)
 // Low, irregular hackles follow the shoulder line as the spine bends.
 for(const [z,y,l] of [[.235,.21,.071],[.188,.183,.08],[.141,.153,.064],[.094,.139,.06],[.03,.127,.047],[-.118,.119,.048]]){
  fold(body,'back',[-.031,y-.039,z,817,309],[.025,y-.038,z+.008,857,304],
   [.004,y+.009,z-.01,841,289,1.18],[-.012,y-.016,z-l,834,324])
 }
 for(const s of [-1,1]){
  for(const [z,y,x,l] of [[.254,.158,.07,.09],[.224,.111,.087,.08],[.186,.064,.091,.075],[.178,.149,.071,.081],[.135,.104,.084,.087]]){
   fold(body,'back',[s*(x-.024),y+.032,z,837,268],[s*(x-.012),y-.036,z,864,318],
    [s*(x+.014),y-.002,z-.031,850,304,1.06],[s*(x+.022),y-.042,z-l,870,335,.75])
  }
  fold(body,'chest',[s*.084,.016,.18,242,411],[s*.041,.091,.273,206,344],
   [s*.046,.012,.24,203,403],[s*.029,-.086,.204,193,448,.79])
 }
 fold(body,'chest',[-.056,.091,.257,144,349],[.056,.091,.257,214,349],
  [0,.086,.29,180,351],[0,-.053,.221,180,432,.8])
 // Tail sections turn around their local tangent, preserving thickness
 // through the nearly vertical part of the curve.
 rings(shell,tail,[[.018,0,.023,655,414,.44],[-.024,-.017,.027,676,429,1.02],
  [-.053,-.082,.024,688,463,1.19],[-.091,-.139,.022,705,491,.81],
  [-.146,-.178,.018,722,508,.4],[-.201,-.191,.004,736,514,.12]],6,
  ([z,y,w,u,v,r],x,q)=>point(x*w,y+w*q*Math.cos(r),z-w*q*Math.sin(r),'flank',u+w*q*300*Math.sin(r),v-w*q*300*Math.cos(r)),chalk,2)
 fold(tail,'flank',[0,-.116,-.055,702,493],[.015,-.147,-.112,709,503],[-.01,-.143,-.109,709,497],[.012,-.205,-.119,716,513])
 muzzle(head,jaw,shell,loft,fold)
 for(const s of [-1,1])for(const f of [-1,1]){
  const front=f>0,k=front?.211:.193
  const thigh=joint(body,s*(front?.085:.081),0,front?.128:-.18),shin=joint(thigh,0,-k,front?-.051:.062)
  thigh.name='leg'+s+'/'+f;shin.name='knee'+s+'/'+f
  const z=front?.047:-.088,b=.407-k
  shin.userData.to=[0,-b,z+.016]
  const limb=(part,rows)=>rings(shell,part,rows,8,([y,w,d,dz,u,r,v],q,x)=>
   point(x*w,y,dz+d*q,'flank',u-q*r,v,.92+.18*s*x),chalk,3)
  limb(thigh,front?
   [[.088,.022,.037,.026,468,15,370],[.029,.045,.068,.01,480,30,403],[-.05,.048,.075,-.002,482,31,438],
    [-.128,.039,.06,-.019,491,25,467],[-.186,.031,.041,-.047,502,16,492],[-k-.021,.022,.024,-.051,504,11,516]]:
   [[.084,.025,.046,-.025,636,16,381],[.018,.049,.081,-.016,639,26,414],[-.064,.048,.073,.011,634,22,450],
    [-.126,.041,.06,.04,630,20,476],[-.174,.032,.042,.059,635,14,502],[-k-.019,.025,.029,.061,639,10,516]])
  limb(shin,front?
   [[.018,.023,.033,0,502,12,496],[-.017,.028,.034,.005,505,13,522],[-.063,.023,.025,.025,501,11,552],
    [-b+.046,.017,.018,.044,497,9,609],[-b+.012,.021,.022,z,496,10,635],[-b,.019,.019,z,491,12,644]]:
   [[.021,.023,.035,.006,638,12,495],[-.013,.028,.044,-.009,646,18,526],[-.066,.025,.037,-.052,666,14,555],
    [-.119,.019,.024,-.103,677,10,576],[-.143,.018,.02,-.104,675,9,591],[-b+.015,.017,.018,z,665,9,622],[-b,.02,.02,z,660,10,631]])
  // Toes stay last. The gait and stair solver pivot this range together.
  rings(shell,shin,[[-.021,.002,.016,.016,664],[.003,.003,.025,.028,672],[.033,-.004,.034,.022,683],[.058,-.009,.033,.017,691],[.068,-.016,.028,.01,699]],8,
   ([dz,y,w,h,v],x,q)=>point(w*x,-b+y+h*q,z+dz,'front',110+x*w*565,v-4*q,.83+.16*q))
  shin.userData.toes=40
 }
 finish()
 return root
}

function muzzle(head,jaw,shell,loft,fold){
 // Each row runs from the nose bridge through the brow and temple
 // to the occiput. The outer cheek drops behind the lip at the hinge.
 const sections=[
  [207,15,.004,.003,.0,-.011,-.026,-.037],
  [217,38,.047,.044,.039,.025,-.035,-.066],
  [237,49,.077,.074,.069,.051,-.023,-.079],
  [252,52,.082,.072,.064,.051,-.011,-.074],
  [265,53,.111,.098,.074,.049,-.006,-.069],
  [280,51,.139,.134,.099,.049,.001,-.059],
  [292,46,.147,.134,.112,.062,.008,-.047],
  [302,39,.137,.133,.114,.075,.017,-.032],
 ]
 const n=7
 for(const s of [-1,1]){
  const p=[],indices=[],rear=[],side=[]
  for(const [v,w,z0,z1,z2,z3,z4,z5] of sections){
   const y=(295-v)/705
   for(const [f,z,g] of [[0,z0,1],[.36,z1,1.07],[.6,z2,1.02],[.87,z3,.97],[1,z4,.95],[.73,z5,.91],[0,z5-.012,.95]]){
    const k=p.length
    p.push(point(s*f*w/705,y,z,'face',179.5+s*f*w,v,g))
    if(k>=n&&k%n&&k%n<5)indices.push(k-n-1,k-1,k,k-n-1,k,k-n)
    if(k%n>=4){
     const j=rear.length
     rear.push(point(s*f*w/705,y,z,'back',841+s*f*w*.67,249+(v-207)*.73,g))
     if(j>=3&&j%3)side.push(j-4,j-1,j,j-4,j,j-3)
    }
   }
  }
  for(let i=2;i<n;i++)indices.push(0,i-1,i)
  shell(head,chalk,p,indices)
  shell(head,chalk,rear,side)
  // Black lip, palate and the recessed tissue at the back of the mouth.
  const a=p.slice(-n)
  shell(head,0x27171b,[...a.map(([x,y,z])=>point(x,y,z)),point(0,-.035,.055),
   point(.047*s,-.038,.042),point(.043*s,-.045,-.008),point(0,-.051,-.033)],
   [0,1,7,1,2,7,2,3,7,3,8,7,3,4,8,4,9,8,4,5,9,5,6,10,5,10,9,6,7,10,8,9,10,8,10,7])
  // Notched pinnae with a hollow concha. The two margins have different tears.
  const ear=[[.029,.112,.002],[.058,.147,-.022],[.091,.182,-.043],[.093,.15,-.035],
   [s>0?.084:.095,.142,-.027],[.096,.127,-.023],[.09,.104,-.012],[.073,.071,.008],[.048,.091,.026]]
  const q=ear.concat([[.066,.119,-.029],[.064,.116,-.056]]).map(([x,y,z],i)=>point(s*x,y,z,'face',179.5+s*x*681,295-y*683,i===9?.55:i===10?.92:1.23))
  const t=[]
  for(let j=0;j<ear.length;j++)t.push(j,(j+1)%ear.length,9,j,10,(j+1)%ear.length)
  shell(head,chalk,q,t)
  // Cheek ruff. Fur colour is continuous with the face.
  for(const [y,x,z] of [[.051,.094,-.016],[.025,.095,-.012],[.004,.083,-.023]]){
   fold(head,'skull',[s*.058,y+.024,.04,382,291],[s*.054,y-.02,.026,390,312],
    [s*.078,y,.005,402,304,1.11],[s*x,y-.031,z,405,334,.8])
  }

 }
 // Front of the leather nose and both nostrils share the same projection.
 rings(shell,head,[[.13,.018,.022,.015],[.148,.02,.024,.016],[.157,.02,.018,.011]],8,
  ([z,y,w,h],x,q)=>point(w*x,y+h*q,z,'face',179.5+x*w*671,281-q*h*695,.96+.16*q),chalk,2)
 loft(jaw,[[-.049,-.002,.034,.022,385,323,352],[.002,-.002,.044,.023,359,334,359],
  [.041,-.012,.036,.017,337,345,362],[.08,-.011,.029,.016,315,353,367],[.095,-.011,.021,.012,311,354,365]],'skull')
 loft(jaw,[[-.007,.012,.036,.014],[.042,.004,.027,.008],[.08,.001,.021,.005]],null,6,0x512024)
 function tooth(part,x,y,z,h,w){
  const ps=[point(x-w,y,z),point(x,y,z+w),point(x+w,y,z),point(x,y,z-w),point(x*.94,y+h,z-w*.75,null,0,0,.74)]
  shell(part,0xd6c6ab,ps,[0,1,4,1,2,4,2,3,4,3,0,4])
 }
 for(const s of [-1,1]){
  tooth(head,s*.023,-.008,.125,-.028,.006)
  tooth(jaw,s*.017,.001,.083,.014,.0045)
  for(const x of [.004,.012]){
   tooth(head,s*x,-.008,.135-x*.17,-.011,.004)
   tooth(jaw,s*x,-.002,.088,.009,.004)
  }
  for(let i=0;i<3;i++)tooth(head,s*(.03+i*.004),-.009,.109-i*.013,-.013+i*.001,.005)
 }
}
let template
export function stray(rig){
 template??=sculpt(rig(hideMaterial()))
 const root=template.clone(),body=root.getObjectByName('body'),head=root.getObjectByName('head')
 const jaw=root.getObjectByName('jaw'),tail=root.getObjectByName('tail'),legs=[]
 for(const s of [-1,1])for(const f of [-1,1]){
  const thigh=root.getObjectByName('leg'+s+'/'+f),shin=thigh.children[0]
  legs.push({thigh,shin,s,f,b:-shin.userData.to[1],z:shin.userData.to[2]-.016,toes:shin.userData.toes})
 }
 const gait=animateStray(body,head,jaw,tail,legs),stairs=pawSteps(body,legs)
 function pose(m){
  stairs.restore();gait(m);stairs.apply(m)
 }
 pose()
 return {root,pose,head,body}
}
