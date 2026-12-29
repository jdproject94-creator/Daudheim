import {pattern} from './m01-patterns.mjs'
import {trouserCut} from './m01-tailor.js'
import * as T from './lib/three.module.min.js'

// The left half of this 64 x 48 panel is a half-wrap, mirrored at the
// inseam. Buckles, raised stitching, folds and the welt are painted once.
export function paintLegs({rect,line,pixel},field=false){
 const palette=field?[0x28344b,0x303d54,0x34425b,0x34425b,0x3a4962,0x43516a]:[0x28384d,0x304156,0x35465b,0x35465b,0x3b4e65,0x44566c]
 let seed=6097
 const draw=n=>Math.floor((seed=(Math.imul(seed,1664525)+1013904223)>>>0)*n/4294967296)
 rect(0,208,64,48,0x1a2330)
 for(let y=208;y<256;y+=2)for(let x=0;x<32;x+=2){
  const dye=palette[field?Math.max(1,Math.min(4,draw(6))):draw(palette.length)]
  rect(x,y,2,2,dye)
  if(draw(4)===1&&!field)pixel(x+draw(2),y+draw(2),palette[draw(6)])
 }
 // Short diagonal creases follow the outside leg. The two dark bands
 // either side of the knee continue behind the shell when it bends.
 if(field){
  // Soft compression at hip and knee, without contrasting stair-step edges.
  for(let y=208;y<237;y++)for(let x=0;x<32;x++){
   const fold=(cy,slope,width)=>Math.exp(-(((y-cy-slope*x)/width)**2))
   const value=2+.53*Math.cos(.36*x+.065*y)+.26*Math.sin(3*x+5*y)
    -1.4*fold(213,.24,1.5)+.7*fold(211,.24,1.8)
    -1.6*fold(236,-.23,1.65)+.75*fold(233,-.23,1.9)
   pixel(x,y,[0x29354a,0x303c53,0x344159,0x39475f,0x40506a][Math.max(0,Math.min(4,Math.round(value)))])
  }
  line(16,210,16,235,0x303c53)
 }else{
 line(16,209,16,250,0x28374b)
 line(15,210,15,236,0x475b72)
 for(const [x,y,u,d] of [[0,214,10,2],[1,216,7,1],[20,216,30,3],[17,230,29,-2],
  [0,231,9,2],[4,235,14,-2],[19,236,30,-2],[0,249,12,-2],[22,248,31,2]]){
  line(x,y,u,y+d,0x202e40)
  line(x,y-1,u,y+d-1,0x4b6077)
 }
 }
 for(const y of [237,242]){
  rect(0,y,32,4,0x111820)
  rect(0,y+1,32,2,0x29333b)
  line(1,y+1,30,y+1,0x38424b)
  rect(15,y,3,4,0x171d22)
  pixel(16,y+1,0x555f63)
 }
 rect(0,251,32,5,0x1e2b3d)
 rect(0,252,32,2,0x435972)
 line(0,252,11,252,0x566980)
 line(20,253,29,253,0x36485e)
 // Cargo flap and narrow webbing keeper.
 rect(32,208,16,21,0x273649)
 rect(33,211,14,16,0x35485e)
 for(let i=0;i<28;i++)rect(33+draw(13),217+draw(9),2,2,palette[draw(6)])
 rect(32,209,16,7,0x232827)
 rect(32,209,16,5,0x53584f)
 rect(33,209,14,1,0x73786b)
 rect(38,212,4,6,0x141a1d)
 rect(39,213,2,4,0x394040)
 rect(39,215,2,1,0x6e736c)
 // Sole, welt and tread grooves.
 rect(48,208,16,21,0x18191a)
 rect(48,209,16,2,0x45433e)
 rect(48,212,16,1,0x0c0e10)
 rect(48,215,16,2,0x222323)
 for(let x=49;x<64;x+=3)rect(x,219,1,7,0x0d1012)
 if(field){
  // Shared drop-leg bands woven into both trouser wraps. Binding
  // them to cloth instead of overlay cylinders keeps crouch folds intact.
  for(let y=229;y<256;y+=2)for(let x=56;x<64;x+=2)
   rect(x,y,2,Math.min(2,256-y),palette[draw(6)])
  line(60,229,60,255,0x293347)
  line(56,233,59,235,0x202938)
  line(61,246,63,245,0x202938)
  for(const y of [237,242,248]){
   rect(56,y,8,3,0x17191b)
   rect(56,y+1,8,1,0x41423b)
   rect(57,y,1,2,0x5d5a4d)
  }
  for(const y of [237,242]){
   rect(0,y,32,4,0x15191d)
   rect(0,y+1,32,2,0x363832)
   rect(15,y,3,4,0x272921)
   line(15,y,17,y,0x565648)
  }
  // Rubber surround and worn olive knee shell.
  rect(32,229,24,27,0x18191a)
  rect(34,231,20,23,0x2b2c28)
  rect(35,232,18,20,0x424338)
  rect(38,233,12,5,0x4e4e40)
  line(35,238,40,232,0x626254)
  line(40,232,48,232,0x707062)
  line(48,232,52,236,0x59594d)
  for(let i=0;i<42;i++)pixel(37+draw(14),236+draw(13),draw(2)?0x4e4d41:0x393a32)
  for(const x of [37,49])for(const y of [237,246]){
   rect(x,y,2,2,0x1b1d1b)
   pixel(x,y+2,0x646257)
  }
  return
 }
 // Beveled knee plate. The thin highlight faces the upper left.
 rect(32,229,24,27,0x10161b)
 rect(34,231,20,23,0x424d55)
 rect(35,232,18,21,0x262f38)
 line(34,237,39,231,0x69767b)
 line(39,231,48,231,0x667078)
 line(48,231,53,237,0x475159)
 rect(36,236,16,11,0x303b43)
 rect(39,233,9,5,0x3c4851)
 line(38,239,50,239,0x3e4951)
 line(37,248,41,251,0x151b21)
 line(41,251,47,251,0x151b21)
 line(47,251,51,248,0x151b21)
 pixel(36,238,0x737d82)
 pixel(51,244,0x626d74)
}

function surface(vertices,indices,uv){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setIndex(indices);g.computeVertexNormals()
 if(uv)g.userData.panelUV=uv
 return g
}

// The rubber and leather meet at a single open edge with identical
// stations. No hidden top on the sole or bottom on the vamp. Units mm.
const last=[
 [-86,23,3,-388],[-60,53,0,-347],[-25,56,0,-335],[25,52,6,-313],
 [59,54,2,-314],[94,62,0,-350],[135,65,0,-375],[166,60,2,-384],
 [192,46,6,-396],[205,27,8,-409],[209,11,9,-419]
]
function shoe(sole){
 const p=[],ix=[],uv=[]
 for(const [z,w,lift,top] of last){
  const y=lift-436,bottom=lift-474,h=top-.16*(top-y)
  const row=sole?[[-w,y],[-w,bottom],[w,bottom],[w,y]]:
   [[w,y],[w*.84,h],[0,top],[-w*.84,h],[-w,y]]
  const n=row.length,k=p.length/3
  for(let i=0;i<n;i++){
   const [x,v]=row[i],a=k+i
   p.push(x*.001,v*.001,z*.001)
   if(sole)uv.push(48+(z+86)*15/295,v===y?208:226)
   if(k&&i>0)ix.push(a-n-1,a-n,a-1,a-1,a-n,a)
   if(i>0&&i<n-1){
    if(!k)ix.push(k,a+1,a)
    if(z===last.at(-1)[0])ix.push(k,a,a+1)
   }
  }
 }
 return surface(p,ix,sole?uv:null)
}
const outsole=shoe(true),vamp=shoe(false)

function plate(){
 const p=[],ix=[],uv=[]
 const rim=[[-.4,1],[-1,.39],[-.94,-.49],[-.38,-.94],[.38,-.94],[.94,-.49],[1,.39],[.4,1]]
 for(const [scale,z,r] of [[.45,.028,1],[1,.083,.96],[.79,.096,.75]]){
  const k=p.length/3
  for(let i=0;i<8;i++){
   const [x,y]=rim[i],a=k+i,b=k+(i+1)%8
   p.push(x*scale*.056,y*scale*.076+.004,z-.014*Math.abs(x))
   uv.push(43.5+11.5*x*r,242-13*y*r)
   if(k)ix.push(a-8,b-8,a,a,b-8,b)
  }
 }
 p.push(0,.014,.125);uv.push(43.5,240)
 for(let i=0;i<8;i++)ix.push(16+i,16+(i+1)%8,24)
 return surface(p,ix,uv)
}
const shield=plate()

// Fold one front panel around the outseam. Omit the rear face inside
// the trousers. Mirroring changes the winding, not the buckle artwork.
function pocket(s,field=false){
 const p=[],ix=[],uv=[]
 const rim=[[-.87,1],[-1,.8],[-.91,-.81],[-.68,-1],[.68,-1],[.91,-.81],[1,.8],[.87,1]]
 for(const [x,r] of [[.054,1],[.103,.81]]){
  const k=p.length/3
  for(let i=0;i<8;i++){
   const [u,v]=rim[i],a=k+i,b=k+(i+1)%8
   if(field){
    // Mirror the outseam placement and keep the flap artwork upright.
    p.push(s*((k?.119:.052)+.006*v-.006*Math.abs(u)),
     -.199+.076*v*r+.005*u,.001-.079*u*r)
    uv.push(224+14*u,193-6*v)
   }else{
    p.push(s*(x+.006*v-.008*Math.abs(u)),-.187+.064*v*r+.008*u,.005-.056*u*r)
    uv.push(39.5+7.5*u*r,218-10*v*r)
   }
   if(k){
    ix.push(a-8,b-8,a,a,b-8,b)
    if(i>0&&i<7)ix.push(k,a,b)
   }
  }
 }
 if(s<0)ix.reverse()
 return surface(p,ix,uv)
}
const pockets=[pocket(-1),pocket(1)],fieldPockets=[pocket(-1,true),pocket(1,true)]

function uniform(offset){
 return {caps:'none',uv:(row,i,x,y)=>[
  Math.min(i,8-i)*7.75,208+Math.min(47,Math.max(0,(.054-y+offset)*47/.663))
 ]}
}
const upper={...uniform(0),tailor:g=>pattern(g,'thigh')},lower=uniform(.42)
const strapped={...upper,uv:(row,i)=>[56+Math.min(i,8-i)*1.75,[255,252,249,247,242,236,233,229][row]]}
const white=0xffffff
export function operativeLegs({part,drape,shape,tagShapes},pelvis,{field=false,yoke=null,shaft=field?0x202329:0x232320,toe=field?0x282a2d:0x302f2b,split=false}={}){
 drape(pelvis,yoke??white,[
  [-.083,.035,.043,0,-.002,0,.65],[-.045,.088,.095,0,-.008,.006],
  [.012,.171,.115,0,-.005,.012],[.066,.157,.108,0,-.004,.008]
 ],.94,8,null,null,{caps:'bottom',uv:yoke==null?(j,i)=>[2+i*3.5,227-4*j]:null})
 for(const s of [-1,1]){
  const thigh=part(pelvis,'thigh'+s,.106*s,.018,0)
  const knee=part(thigh,'knee'+s,0,-.42,0)
  // The first loft on each part is still the deforming cloth.
  drape(thigh,white,trouserCut([
   [-.464,.052,.056,0,.009,.006,.63],[-.414,.074,.078,0,.005,.012],
   [-.358,.078,.083,0,.003,.014],[-.331,.073,.082,0,0,.024],
   [-.224,.087,.099,-.003*s,-.003,.015],[-.106,.096,.116,-.006*s,-.006,.016],
   [-.042,.101,.123,-.017*s,-.007,.01],[.045,.088,.102,-.022*s,-.003,.006]
  ],[null,[239,.008,.009],[231,.012,.011],[223,.011,.012],[215,.004,.004],[207,.008,.005],[199,.011,.010],null]),.98,8,null,null,field?strapped:upper)
  drape(knee,white,trouserCut([
   [-.189,.055,.062,0,-.006,.007,.72],[-.162,.075,.08,0,-.012,.014],
   [-.138,.073,.079,0,-.014,.017],[-.099,.079,.085,0,-.014,.018],
   [-.047,.074,.078,0,-.002,.01],[.005,.078,.081,0,.001,.01],
   [.056,.05,.055,0,.003,.007,.75]
  ],[null,[263,.011,.012],[255,.006,.006],[255,.008,.008],[247,.009,.011],[239,.011,.011],null]),.78,8,null,null,lower)
  shape(thigh,white,0,0,0,1,1,1,0,0,0,(field?fieldPockets:pockets)[s>0?1:0])
  shape(knee,white,0,0,0,1,1,1,0,0,0,shield)
  // The shaft and instep share the projected lace painting. The bottom
  // ring is tucked into the shoe, with ankle rotation below the gaiter.
  drape(knee,shaft,[
   [-.417,.036,.041,0,-.003,0],[-.343,.054,.066,0,-.005,0],
   [-.304,.053,.063,0,-.002,0],[-.194,.059,.065,0,-.006,0],
   [-.158,.054,.061,0,-.006,0]
  ],.74,8,null,null,{caps:'none'})
  const foot=split?part(knee,'ankle'+s,0,-.367,0):knee
  if(!split)tagShapes(knee,()=>true)
  shape(foot,0xc8c9c9,0,split?.367:0,0,1,1,1,0,0,0,outsole)
  shape(foot,toe,0,split?.367:0,0,1,1,1,0,0,0,vamp)
 }
}
