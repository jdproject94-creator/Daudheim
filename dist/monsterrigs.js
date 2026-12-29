import {pawSteps} from './paw-steps.js'
import {footing} from './footing.js'
import {limb as tube,spike as cone} from './planes.js'
import {barrowRig} from './barrows.js'
import {skull,sculpt,lake} from './bonework.js'
import {pelts,bindSkin} from './bestiary-ink.js'
import * as T from './lib/three.module.min.js'
import {rig,wornMaterial} from './actors.js'
const {sin,cos,PI,max,min,abs}=Math
const marrow=0x8e7557,soot=0x171714,black=0x090905,tallow=0x9e905f,smoke=0x434441
const up=new T.Vector3(0,1,0),v=new T.Vector3(),rot=new T.Quaternion()
function framework(mat=wornMaterial){
 const r=rig(mat,.19)
 function boneLine(j,c,x,y,z,X,Y,Z,radius,geo=tube){
  const h=v.set(X-x,Y-y,Z-z).length()
  rot.setFromUnitVectors(up,v.normalize())
  r.shape(j,c,(x+X)*.5,(y+Y)*.5,(z+Z)*.5,radius,geo===cone?h*.5:h,radius,rot,0,0,geo)
 }
 return {...r,line:boneLine,tip:(...a)=>boneLine(...a,cone)}
}
// Distinct silhouettes share an articulated digitigrade gait. The head, jaw,
// spine, tail, and each pair of leg bones are baked once in local space.
function quadruped(type){
 const elk=type==='brute',huge=type==='behemoth',arc=type==='static',ghost=type==='lurker'
 const mist=ghost?bindSkin(new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})):pelts
 if(ghost)mist.alphaHash=true
 const sculptor=framework(mist),{root,joint,shape,line,tip,finish}=sculptor
 const fur=huge?0x434e3a:elk?0x554033:arc?0x273141:ghost?0xadb2ac:0x423737,tuft=huge?0x282c1f:ghost?0x606c71:0x2a2420
 const chest=huge?.435:elk?.242:.194,hip=huge?.338:elk?.194:.181,leg=elk?.924:huge?.57:.607
 const scale=huge?2.38:elk?1.53:1.18
 root.scale.setScalar(scale)
 const body=joint(root,0,leg,0),head=joint(body,0,elk?.51:huge?.07:.167,elk?.77:.62),jaw=joint(head,0,-.104,.105)
 const tail=joint(body,0,.04,-.499),legs=[]
 body.name='body';head.name='head';jaw.name='jaw';tail.name='tail'
 const {loft,horn,fold,dress}=sculpt(sculptor)
 // The wedge of the chest narrows into the neck with no sphere joints.
 loft(body,fur,[[-.607,0,.02,hip*.63,hip*.57],[-.409,0,.026,hip,hip*1.1],[-.204,0,.047,hip*.81,hip*.82],[.023,0,.031,chest*.919,chest],[.254,0,.051,chest*1.1,chest*1.37],[.42,0,elk?.196:.089,chest*.954,chest*1.13],[.545,0,elk?.352:.142,chest*.8,chest*.934],[elk?.808:.699,0,elk?.532:.147,chest*.58,chest*.61]],8,elk?'pelage':arc?'voltaic':huge?'bog':ghost?'frost':'flank')
 line(tail,tuft,0,.04,0,0,-.136,-.267,.072)
 tip(tail,fur,0,-.088,-.177,0,-.33,elk?-.256:-.565,.087)
 skull(sculptor,type,body,head,jaw)
 for(const s of [-1,1]){
  if(huge){
   // Dead reed beds have taken root in the shell.
   for(let j=0;j<4;j++){
    const z=.42-.202*j,h=.503+.231*sin(j*11+s)
    horn(body,j%2?0x685c3e:0x292d25,[[s*.124,.264,z,.061],[s*.207,.416,z-.036,.04],[s*.29,h+.234,z-.121,.015],[s*.21,h+.36,z-.132,.002]])
    fold(body,0x555336,[s*.21,.44,z],[s*.26,.59,z-.041],[s*.512,.66+.128*sin(j),z-.21])
   }
   for(let j=0;j<4;j++){
    const z=j*.225-.476,y=.198+.172*sin((z+.47)*2.39)
    shape(body,j%2?0x777254:0x534d38,s*.224,y,z,.147,.128,.133)
    tip(body,j%3===0?tallow:smoke,s*.225,y,z,s*(.333+.068*sin(j*5+s)),y+.241+.09*cos(j),z-.16,.087)
    tip(body,tuft,s*.324,y,z,s*(.406+.036*sin(j)),y-.521+.09*cos(j),z-.085,.044)
   }
  }
  for(const f of [-1,1]){
   const thigh=joint(body,s*(f>0?chest*.673:hip*.626),.016,f*.349)
   const shin=joint(thigh,0,-leg*.481,-f*.102)
   thigh.name='leg'+s+'/'+f;shin.name='knee'+s+'/'+f
   shin.userData.to=[0,-leg*.482,f*.114+.02]
   const r=huge?.174:elk?.084:.075
   // Shoulder blade, inner tendon, pastern, paw knuckles or split hoof.
   const side=f>0?1.13:1,art=huge?'moss':arc?'coil':ghost?'frost':elk?'mane':'brindle'
   dress(thigh,art,[[leg*.24,r*.61,r*.88,0,0,.62],[-leg*.037,r*1.23,r*1.45*side,.017,s*r*.12],[-leg*.261,r*.956,r*1.11,-.064*f,s*r*.11],[-leg*.475,r*.67,r*.68,-.106*f],[-leg*.546,r*.42,r*.56,-.111*f,0,.62]],6)
   dress(shin,huge?'bog':arc?'coil':ghost?'frost':elk?'mane':'brindle',[[leg*.064,r*.49,r*.52,-.018*f],[0,r*.69,r*.71],[-leg*.205,r*.57,r*.56,.076*f],[-leg*.284,r*.45,r*.52,.113*f],[-leg*.492,r*.517,r*.626,.116*f,0,.66]],6)
   loft(shin,tuft,[[f*.114-.038,0,-leg*.47,.47*r,.42*r],[f*.114+.024,0,-leg*.462,.86*r,.073*leg],[f*.114+(elk?.083:.102),0,-leg*.483,.87*r,.047*leg],[f*.114+(elk?.11:.145),0,-leg*.493,.581*r,.029*leg]],5)
   if(!elk)for(let j=-1;j<=1;j++)tip(shin,marrow,j*r*.407,-leg*.487,f*.114+.117,j*r*.481,-leg*.524,f*.114+.182,.019)
   legs.push({thigh,shin,s,f})
  }
 }
 if(arc){
  const lines=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x9dedff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  const pos=new T.Float32BufferAttribute(new Float32Array(18*6),3)
  lines.geometry.setAttribute('position',pos);lines.frustumCulled=false;body.add(lines)
  body.arc=(t,rain)=>{
   lines.visible=(rain>.1||sin(t*13)>.34)
   if(!lines.visible)return
   let x=0,y=.34,z=.4
   for(let i=0;i<18;i++){
    pos.setXYZ(i*2,x,y,z)
    x=sin(t*10+i*4)*.089+(i<9?1:-1)*.31*sin((i%9)*PI/8)
    y=.373+.063*sin(t*32+i*7)-abs(x)*.46;z=(i<9?1:-1)*(.4-(i%9)*.103)
    pos.setXYZ(i*2+1,x,y,z)
   }
   pos.needsUpdate=true
  }
 }
 finish()
 const clearance=footing(legs.map(l=>l.shin)),stairs=pawSteps(body,legs)
 function pose(m,t){
  stairs.restore()
  const {walk,stride,hit}=m,leap=m.leap||m.heave||0,lunge=sin(PI*m.attack),wind=m.wind||0
  body.position.y=leg+.154*(m.heave||0)+.024*sin(t*3)+.043*sin(stride*2)*walk-.15*wind
  body.rotation.set(.02*sin(t*2)+wind*.209-.27*lunge-.23*leap,.045*sin(stride),hit*.124)
  // Each species holds a different silhouette before committing to a rush.
  const free=(1-lunge)*(1-wind)*(1-walk)
  const hitch=max(0,cos(t*(arc?3.26:1.93)))**28*sin(33*t)
  const listen=Math.tanh(5*sin(t*(ghost?.83:elk?.92:1.53)))
  head.rotation.set((elk?.167:.04)+(huge?.041:.058)*sin(t*2.6)+.78*wind+.356*m.rush-.291*lunge+hit*.15+free*(elk?.221*max(0,sin(.92*t))**5:ghost?-.14:.085*hitch),
   .056*sin(t*1.45)+free*(huge?.09:elk?.151:.207)*listen,
   .031*sin(t)+free*(ghost?.47*listen:arc?.214*hitch:elk?-.093:.147*listen))
  tail.rotation.y=(huge?.053:.217)*sin(t*3.33)
  jaw.rotation.x=(ghost?.43:.13)+.093*sin(t*(huge?2.11:5.1))+.62*lunge+.246*wind+.21*m.rush+free*(arc?.151*hitch:.184*max(0,sin(1.42*t))**9)
  for(const {thigh,shin,s,f} of legs){
   const phase=stride+(s*f<0?PI:0)+f*.218
   // Fold the front pair under the chest as the animal winds up.
   const bend=wind*(f>0?(elk?.44:.52)+.18*(1-wind):elk?.16:.36)
   thigh.rotation.x=walk*(.416*sin(phase)-f*.198*max(0,cos(phase)))-leap*f*.64+f*bend
   shin.rotation.x=f*(.582*max(0,cos(phase))*walk-1.82*bend)
  }
  const gap=clearance()
  body.position.y-=gap>0?gap*(1-leap):gap
  stairs.apply(m)
  if(ghost)mist.opacity=hit||m.rush?1:min(1,max(.075,1.12-m.distance*.069)+.042*sin(t*4))
  body.arc?.(t,m.rain)
 }
 return {root,head,pose}
}

function fish(){
 const sculptor=framework(pelts),{root,joint,shape,line,tip,finish}=sculptor
 const spine=joint(root,0,.134,0),head=joint(spine,0,.01,.451),tail=joint(spine,0,0,-.313),jaw=joint(head,0,-.044,0)
 spine.name='body';head.name='head';jaw.name='jaw';tail.name='tail'
 const scale=0x485646
 const {loft}=sculpt(sculptor)
 loft(spine,scale,[[-.53,0,0,.047,.093],[-.354,0,.014,.082,.162],[-.12,0,.014,.178,.231],[.191,0,0,.218,.211],[.41,0,.016,.203,.179]],8,'eel')
 lake(sculptor,spine,head,tail,jaw)
 for(let i=0;i<8;i++)tip(spine,soot,0,.11,.296-i*.081,0,.27+.126*sin(i*.471),.208-i*.095,.067)
 line(tail,scale,0,0,.016,0,0,-.509,.136)
 for(const s of [-1,1]){
  // Ragged lateral line and mouth barbels of a bottom feeder.
  for(let k=0;k<4;k++)tip(head,k%2?scale:0x344034,s*.146,.093,.122-k*.036,s*.253,.024-.021*k,.173-k*.03,.021)
  line(head,soot,s*.186,-.013,.182,s*.445,-.104,.21,.014)
  tip(head,soot,s*.445,-.104,.21,s*.528,-.161,.063,.009)
  for(let i=0;i<4;i++){
   tip(spine,smoke,s*.112,.028,.117-i*.031,s*(.406-.022*i),-.083,-.116-i*.047,.048)
   tip(tail,tuftColor(i),0,.012,-.363,0,s*.042*i,-.64-.021*i,.057)
  }
 }
 function tuftColor(i){return i%2?0x303a33:0x46493b}
 finish()
 function pose(m,t){
  const wave=t*(m.chase?13:5),bite=sin(m.attack*PI)
  spine.rotation.set(-.39*bite,.231*sin(wave),0)
  tail.rotation.y=.68*sin(wave-1.5)
  jaw.rotation.x=.31+.138*sin(t*3.73)+.61*bite
  head.rotation.z=.084*sin(t*1.9)
 }
 return {root,head,pose}
}
export function monsterRig(type,variant=0){
 if(type==='shambler')return barrowRig(variant)
 if(type==='pike')return fish()
 return quadruped(type)
}

export {crowRig} from './crow.js'
