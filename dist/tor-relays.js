// The road to the Messel Obelisk. Relay height is the surveyed elevation of
// the landing, not a terrain sample from the slope under the parapet.
import * as T from './lib/three.module.min.js'
import {ascent} from './tor-profile.js'
const {sin,cos,PI,abs,max,min,floor}=Math
const sat=x=>max(0,min(1,x))
const ease=x=>{x=sat(x);return x*x*(3-2*x)}
const centre=2.62

// One timer and a single soft positional hum per landing. The wider release
// boundary allows head bob, leaning and short reversals without retriggering.
export function relaySequence(rows){
 let previous=-Infinity,lastZ=0
 const sequence={strike:null,update(t,eye,night){
  const z=eye?.z??0
  const jump=t<previous||t-previous>1.5||!eye||abs(z-lastZ)>12
  previous=t;lastZ=z
  const near=night&&eye&&abs(eye.x)<5&&z< -21&&z> -76&&abs(eye.y-ascent(z)-1.35)<2.35
  let active=false
  for(const row of rows){
   if(jump)row.live=false
   const d=abs(z-row.z)
   if(!row.live&&near&&z> -74.7&&d<7.9&&abs(eye.x)<3.91){
    row.live=true;row.started=t
    sequence.strike?.(row.emitter,.145,.89+row.y*.009)
   }else if(row.live&&(!near||d>10.8)){
    row.live=false;row.end=t
   }
   if(!row.live&&(!row.active||jump||t-row.end>=1.74)){
    if(row.active)for(const lamp of row.lamps){lamp.power=0;lamp.state.set(0,0,0,0)}
    row.active=false
    continue
   }
   active=row.active=true
   const age=t-row.started,tail=row.live?1:1-ease((t-row.end)/1.74)
   const rise=ease(age/.53),ignite=ease((age-.25)/.24)
   const pulse=ignite*Math.exp(-max(0,age-.49)*5.7)
   const sustain=ignite*(.94+.04*sin(t*2.25+row.y)+.02*sin(t*4.1+row.z))
   for(const lamp of row.lamps){
    lamp.power=tail*(.52*rise+5.8*sustain+2.7*pulse)
    lamp.state.set(rise,tail,sustain,pulse)
   }
  }
  return active
 }}
 return sequence
}

function plate(canvas,w,h,paint,cut=false){
 const map=canvas(w,h,paint,false)
 map.magFilter=T.NearestFilter
 map.minFilter=T.NearestMipmapLinearFilter
 return new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:cut?.46:0})
}

// Fixed pigment noise is independent of the village layout seed.
function patina(g,w,h){
 let seed=2047
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 g.globalCompositeOperation='source-atop'
 for(let i=0;i<w*h*.32;i++){
  g.fillStyle=random()<.48?'#120d10':'#e7c596'
  g.globalAlpha=.05+random()*.22
  g.fillRect(floor(random()*w),floor(random()*h),1,1+floor(random()*3))
 }
 g.globalAlpha=1;g.globalCompositeOperation='source-over'
}
function casting(g,w,h){
 const p=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)}
 p(0,0,w,h,'#423e37')
 for(let x=0;x<w;x++){
  const d=min(x,31-x)
  p(x,0,1,h,d===0?'#191e21':d===1?'#c3955f':d<4?'#766043':d<6?'#2e2c2d':'#484845')
 }
 for(let y of [2,6,53,60]){
  p(1,y,30,2,'#1e2020');p(2,y,28,1,'#b39564')
 }
 for(let x of [5,24])for(let y of [9,48]){
  p(x-1,y-1,4,5,'#222020');p(x,y,2,2,'#c9995d')
 }
 p(10,13,12,32,'#262729');p(11,14,10,28,'#11171c')
 for(let y=15;y<42;y+=4)p(12,y,8,1,'#6a6256')
 for(let i=0;i<6;i++)for(const s of [-1,1]){
  p(15+(6-i)*s,43+i,2,2,'#cba769');p(15+(6-i)*s,13-i,2,1,'#907545')
 }
 p(14,49,4,3,'#cfa658')
 patina(g,w,h)
}
function pennon(g,w,h){
 // Oxblood wool, a bone eclipse on black stone, a split and frayed hem.
 const p=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)}
 const brass='#c69452',bone='#f0d89e',black='#15171c'
 for(let x=0;x<w;x++){
  const d=abs(x-31.5),hem=126-floor((31.5-d)*.97)-((x*31%13===4)?6:x%3)
  p(x,0,1,hem,['#5a1d20','#7d2725','#8e3328','#792325','#521d20','#641e23'][floor(x/5)%6])
  if(d===28.5||d===26.5)p(x,2,1,hem-5,brass)
  p(x,hem-6,1,2,brass);p(x,hem-3,1,1,black)
 }
 p(0,0,w,4,black);p(1,5,w-2,2,brass)
 for(let x=4;x<w;x+=9)p(x,1,2,2,bone)
 for(let y=10;y<85;y++)for(let x=6;x<58;x++){
  const dx=abs(x-31.5),dy=y-40,r=Math.hypot(dx,dy)
  if(r<21)p(x,y,1,1,r<14?bone:r<17?black:r<19?bone:brass)
  if(r>22&&r<25&&abs(dx-abs(dy))<2)p(x,y,1,1,bone)
  if(dy>0&&dx<1.5||abs(dy)<1.4&&dx>18)p(x,y,1,1,bone)
 }
 for(let y=13;y<77;y++){
  const d=min(floor((y-13)*.6),floor(4+(y-13)/19))
  p(30-d,y,4+2*d,1,black)
  p(31-d,y,1+d,1,y>25&&y<56?'#251e21':bone);p(32,y,1+d,1,y>25&&y<56?black:'#ad7c47')
 }
 for(let i=0;i<3;i++)p(22-i*4,77+i*4,20+i*8,2,bone)
 for(let s of [-1,1])for(let j=0;j<11;j++){
  p(31+s*j,94-j,2,2,brass);p(31+s*(21-j),63+j,2,3,brass)
 }
 for(let i=0;i<9;i++)p(31,49+i*2,2,1,black)
 patina(g,w,h)
}
function batch(){
 const xyz=[],uv=[],index=[],color=[],signal=[]
 function quad(points,tint,channel=0,kind=0,start=0,end=1,left=0,right=1){
  const n=xyz.length/3
  for(const p of points){
   xyz.push(...p);color.push(tint.r,tint.g,tint.b);signal.push(channel,kind)
  }
  uv.push(left,start,right,start,right,end,left,end)
  index.push(n,n+1,n+2,n,n+2,n+3)
 }
 function mesh(name,mat,root){
  const geo=new T.BufferGeometry()
  for(const [key,data,size] of [['position',xyz,3],['color',color,3],['uv',uv,2],['relay',signal,2]])
   geo.setAttribute(key,new T.Float32BufferAttribute(data,size))
  geo.setIndex(index);geo.computeVertexNormals()
  const m=new T.Mesh(geo,mat);m.name=name;root.add(m)
  return m
 }
 return {quad,mesh}
}

// One additive batch. Light travels up the porcelain, around the two
// contacts, then strikes the central tube. The black gap stays open.
function discharge(states){
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,vertexColors:true,
  blending:T.AdditiveBlending,
  uniforms:{power:{value:states}},
  vertexShader:`
  attribute vec2 relay;
  uniform vec4 power[${states.length}];
  varying vec3 dye;
  varying vec4 energy;
  varying vec3 st;
  void main(){
   energy=power[int(relay.x)];
   dye=color;
   st=vec3(uv,relay.y);
   vec4 pos=modelViewMatrix*vec4(position,1.);
   if(relay.y>2.5){
    pos.xyz+=vec3((uv-.5)*3.85,.29);
   }
   gl_Position=projectionMatrix*pos;
   if(energy.y<=.001||energy.x<=.001)gl_Position=vec4(2.,2.,2.,1.);
  }`,
  fragmentShader:`
  
  varying vec3 dye;
  varying vec4 energy;
  varying vec3 st;
  void main(){
   vec2 p=st.xy*2.-1.;
   float r=length(p),burn=energy.z,surge=energy.w;
   vec3 c;
   if(st.z<.5){
    float arc=1.-smoothstep(energy.x-.07,energy.x+.03,.90*st.y);
    c=dye*arc*(.83+burn+.74*surge);
   }else if(st.z<1.5){
    float filament=1.-smoothstep(.18,.98,abs(p.y));
    float strike=exp(-14.*abs(st.y-energy.x))*(1.-energy.x);
    c=(dye*(1.+filament)+vec3(.72,.65,.52)*filament)*(burn+1.3*surge+strike*.68);
   }else{
    float halo=exp(-4.7*r)*(1.-smoothstep(.61,1.,r));
    float glint=exp(-abs(p.y)*93.-abs(p.x)*4.5);
    float mote=exp(-abs(r-.84*energy.x)*52.)*surge;
    c=dye*(halo*(.82*burn+1.9*surge)+glint*(burn+.97*surge)+.17*mote);
   }
   gl_FragColor=vec4(c*energy.y,1.);
  }`
 })
 material.forceSinglePass=true
 return material
}

export function roadRelays({root,V,canvas,surface,lights,wall,range}){
 const flags=batch(),glow=batch(),rows=[],states=[],clock={value:0},breeze={value:0}
 const plateMetal=plate(canvas,32,64,casting)
 const wool=plate(canvas,64,128,pennon,true)
 wool.emissiveMap=wool.map;wool.emissive.setHex(0x817461)
 wool.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{relayTime:clock,relayWind:breeze})
  shader.vertexShader='uniform float relayTime,relayWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   vec3 transformed=position;
   float slack=(1.-uv.y)*(1.-uv.y);
   float phase=relayTime*1.73+position.x*1.95+position.z*.27+uv.y*4.;
   float gust=.69+.31*sin(.62*relayTime+position.z*.18);
   transformed.z+=slack*gust*(.075+.11*relayWind)*(sin(phase)+.35*sin(phase*2.1));
   transformed.y+=slack*.024*sin(phase*1.2);
  `)
 }
 wool.customProgramCacheKey=()=>'tor-pennant-1'
 // Keep the village's seeded downstream placement stable across the change
 // in UVs. These are the old cloth's random pigment samples.
 const skip=n=>{for(let i=0;i<n;i++)range(0,1)}
 skip(44+2*38)
 function fixture(x,y,z){
  const point=(u,v,w)=>[x+u,y+v,z+w]
  const panel=(a,b,c,d,col)=>surface([V(...a),V(...b),V(...c),V(...d)],col,plateMetal,0,0,1,1)
  function sleeve(h,H,r,R,col,n=8,dx=0,dz=0){
   const at=(j,v,r)=>point(dx+r*sin((j+.5)*2*PI/n),v,dz+r*cos((j+.5)*2*PI/n))
   for(let j=0;j<n;j++)panel(at(j,h,r),at(j+1,h,r),at(j+1,H,R),at(j,H,R),col)
  }
  return {point,panel,sleeve}
 }
 function add(x,z,y,s,rank){
  standard(x,z,y,s,rank)
  let row=rows.find(o=>o.z===z)
  if(!row){row={z,y,lamps:[],active:false,emitter:{x:0,y:y+centre,z}};rows.push(row)}
  const id=states.length,state=new T.Vector4(0,0,0,0)
  states.push(state)
  const tint=new T.Color(0xff9a42).lerp(new T.Color(0x9edaff),ease((y-9)/7))
  const lamp={x:x-.34*s,y:y+centre,z,side:s,state,color:tint,power:0,radius:8.7,private:true}
  row.lamps.push(lamp);lights.push(lamp)
  wall(x,-.55,z,1.34,3.79,1.31)
  const {point,panel,sleeve}=fixture(x,y,z)
  sleeve(-.72,.48,.80,.68,0x91887a)
  sleeve(.48,.61,.70,.64,0xe0b574)
  sleeve(.61,1.66,.58,.39,0xe2ded5)
  sleeve(1.66,1.84,.43,.51,0xffd291)
  sleeve(1.84,1.99,.51,.19,0xaea086)
  sleeve(1.99,2.43,.19,.12,0xceab77)
  sleeve(2.27,2.63,.095,.226,0xc4af92)
  sleeve(2.63,2.99,.226,.077,0x928575)
  sleeve(2.99,3.48,.085,.008,0xf4c482,5)
  // A broken bronze torc with blackened inner cheeks and twin recessed coils.
  for(const side of [-1,1]){
   const arc=(j,r,d)=>point(side*sin(j*.338)*r,centre-cos(j*.338)*r,d)
   for(let j=0;j<8;j++){
    const n=j+1,tip=j===7?.554:.64
    for(const f of [-1,1]){
     const d=f*.115
     panel(arc(j,.465,d),arc(n,.465,d),arc(n,tip,d),arc(j,.64,d),0xffdba1)
     glow.quad([arc(j,.525,d*1.08),arc(j,.569,d*1.08),arc(n,min(.569,tip),d*1.08),arc(n,.525,d*1.08)],tint,id,0,j/8,n/8)
    }
    for(const r of [.465,.64]){
     const R=r===.64?tip:r
     panel(arc(j,r,-.115),arc(j,r,.115),arc(n,R,.115),arc(n,R,-.115),r===.64?0xd8ceb5:0x938472)
    }
    if(j===7)panel(arc(n,.465,-.115),arc(n,tip,-.115),arc(n,tip,.115),arc(n,.465,.115),0xf5d38b)
   }
  }
  for(let j=0;j<8;j++){
   const a=(j+1)*PI/4,b=j*PI/4
   const pt=(u,r,h)=>point(sin(u)*r,h,cos(u)*r)
   for(const [h,H,r,R] of [[2.285,2.63,.107,.235],[2.63,2.975,.235,.091]])
    glow.quad([pt(a,r,h),pt(b,r,h),pt(b,R,H),pt(a,R,H)],tint,id,1,(h-2.28)/.70,(H-2.28)/.70)
   const seam=(m,r,h)=>pt(a+m*.042,r,h)
   glow.quad([seam(-1,.55,.66),seam(1,.55,.66),seam(1,.38,1.64),seam(-1,.38,1.64)],tint.clone().multiplyScalar(.31),id,0,0,.32)
  }
  glow.quad(Array(4).fill(point(0,centre,0)),tint,id,3)
  // Only the existing diffuse light solver lights the masonry.
 }
 function standard(x,z,y,s,rank){
  // Reserve the previous metal/stone UV offsets for both approaches.
  skip(2*(10*8+6*6+(rank===2?0:6+5+6+18)))
  const {point,panel,sleeve}=fixture(x,y,z)
  const great=rank===0||rank===4
  const height=great?5.46:4.46,W=great?1.40:.91,H=great?3.12:2.22
  const post=s*.92
  sleeve(-.87,height+.14,.098,.060,0xd8be8c,6,post,-.21)
  sleeve(height+.14,height+.69,.116,0,0xffd398,5,post,-.21)
  const rim=(u,v,w)=>point(post+s*u,height+v,w-.21)
  for(let i=0;i<4;i++){
   const end=(u,j)=>rim(u,.065*sin(j*PI/2),.065*cos(j*PI/2))
   panel(end(-.16,i),end(W+.23,i),end(W+.23,i+1),end(-.16,i+1),0xffddab)
  }
  const cloth=(u,v)=>rim(.12+W*u+.11*(1-v),-.01-H*(1-v),(.038+.073*(1-v))*sin(u*11+.42)+.06*(1-v))
  for(let j=0;j<6;j++)for(let i=0;i<6;i++){
   const u=i/6,v=j/6,U=u+1/6,B=v+1/6
   const dye=new T.Color([0xffffff,0xe0c7b3,0xc2b9af,0xd3c0a2,0xfff8ea,0xbcacaa][i])
   flags.quad([cloth(u,v),cloth(U,v),cloth(U,B),cloth(u,B)],dye,0,0,v,B,u,U)
  }
 }
 function finish(){
  const cloth=flags.mesh('Obelisk standards',wool,root)
  const light=glow.mesh('Induction crowns',discharge(states),root)
  const control=relaySequence(rows)
  light.visible=false;light.renderOrder=2
  return {control,update(t,eye,inside,wind,night){
   clock.value=t;breeze.value=sat(wind||0)
   cloth.visible=!inside&&(!eye||abs(eye.x)<130&&abs(eye.z+76)<175)
   light.visible=control.update(t,inside?null:eye,night)
  }}
 }
 return {add,standard,finish}
}
