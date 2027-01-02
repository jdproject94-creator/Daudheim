import {drawRaven} from './raven-mark.js'
import {drawMimir} from './mimir-mark.js'
import * as T from './lib/three.module.min.js'
import {inkAt,hostileTeams,rogueInk,rogueTrim,friendly as isFriendly} from './allegiances.js'
const {sin,cos,PI}=Math
const time={value:0}
export function flutter(t){time.value=t}

// One clock for all standards. Lock the top seam and let the free edges
// lag behind the wind. A light second harmonic ripples the torn tips.
function textile(map,colors){
 map.anisotropy=4;map.colorSpace=T.SRGBColorSpace
 const m=new T.MeshLambertMaterial({map,alphaTest:.43,side:T.DoubleSide,vertexColors:colors})
 m.name='Faded standards'
 m.onBeforeCompile=shader=>{
  shader.uniforms.airClock=time
  shader.vertexShader='uniform float airClock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float edge = 1.0-uv.y;
   float phase = dot(position.xz,vec2(4.27,2.36))+5.4*edge-2.82*airClock;
   float wave = edge*(0.048*sin(phase)+0.014*sin(phase*2.73)+0.069*sin(0.73*airClock+3.0*edge));
   transformed.xz += vec2(0.71,0.87)*wave;
   transformed.y  += 0.021*edge*edge*(cos(phase)+1.0);
  `)
 }
 return m
}
// Print on the first standard once at atlas load. Continue the folds from
// the unprinted strip below the old stamp, leaving the hem and repairs intact.
function fieldStandard(g,w,h){
 const panel=g.getImageData(0,0,Math.floor(w),h),d=panel.data
 const stride=panel.width*4,band=Math.floor(.13*h)
 for(let y=Math.floor(.21*h);y<.61*h;y++){
  const row=Math.floor(.59*h)+Math.abs(y%(2*band)-band)
  for(let x=0;x<panel.width;x++){
   const i=y*stride+x*4
   const margin=Math.min(y-.21*h,.61*h-y,.97*w-x,x-.07*w)
   if(margin<=0)continue
   // Mirror the undamaged center weave around the side stitches.
   const u=x/w,lane=u<.41 ? .82-u : u>.68 ? 1.36-u : u
   const src=row*stride+Math.floor(lane*w)*4,blend=Math.min(1,margin/18)
   const yarn=d[src+3]?d[src+1]:42
   for(let c=0;c<3;c++)d[i+c]+=(yarn+(c===0?5:c===1?0:-7)-d[i+c])*blend
  }
 }
 g.putImageData(panel,0,0)
 g.save()
 g.globalCompositeOperation='source-atop'
 drawRaven(g,'#e6dfce',w*.115,h*.205,w*.80)
 g.restore()
 const print=g.getImageData(0,0,panel.width,h)
 for(let i=0;i<d.length;i+=4){
  if(print.data[i]<=d[i])continue
  const opacity=Math.min(.95,.33+d[i+1]*.009)
  for(let j=i;j<i+3;j++)print.data[j]=d[j]+(print.data[j]-d[j])*opacity
 }
 g.putImageData(print,0,0)
}
let friendly
export function standards(){
 if(!friendly){
  const map=new T.Texture()
  if(typeof Image!=='undefined'){
   const img=new Image()
   img.onload=()=>{
    // Reprint only the Field Operative and Mimir columns.
    const cloth=document.createElement('canvas')
    cloth.width=img.width;cloth.height=img.height
    const g=cloth.getContext('2d'),w=img.width/4
    g.drawImage(img,0,0)
    fieldStandard(g,w,img.height)
    freightStandard(g,w,img.height)
    g.globalCompositeOperation='source-atop'
    g.translate(2*w,0);g.scale(w/100,img.height/200)
    g.fillStyle='#26394c';g.fillRect(0,0,100,200)
    g.fillStyle='#93a4b4'
    for(const x of [6,92])g.fillRect(x,0,2,200)
    g.translate(10,40);g.scale(.8,.8)
    drawMimir(g,'#f1f4f5','#eca754')
    map.image=cloth;map.needsUpdate=true
   }
   img.src='faction-flags.webp'
  }
  friendly=textile(map,true)
 }
 return friendly
}

// Hostile patrols use raider colours and blazons, never a friendly emblem.
// Cut the masks from an irregular edge, overprint a rubbed field stencil.
let enemy
const columns=hostileTeams.length
function raiderTextile(){
 const W=96,H=192,pixels=new Uint8Array(W*H*columns*4)
 const rgb=c=>[c>>16,c>>8&255,c&255],trim=rgb(rogueTrim)
 const dyes=[[29,34,38],[30,29,28],[44,35,55],[43,53,61]],marks=[rgb(rogueInk),[240,174,52],[222,240,220],[221,228,226]]
 // Preserve the old wear pattern on each cloth, independently of its neighbours.
 const yarn=[14471,254022826,4004523381,3019241480]
 let seed
 function rand(){seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296}
 for(let k=0;k<columns;k++)for(let x=0;x<W;x++){
  if(!x)seed=yarn[k]
  const u=x/W-.5
  const fringe=.85+.043*cos(56*u)+.045*sin(37*u)+.054*rand()
  for(let y=0;y<H;y++){
   const v=y/H,t=(v-.55)*2
   if(v<1-fringe+rand()*.013||Math.abs(u)>.477+.007*sin(54*v)+rand()*.009)continue
   const mark=Math.abs(t)<.42&&inkAt(hostileTeams[k],50+u*120,50-t*120)
   const border=(Math.abs(u)>.395&&Math.abs(u)<.414||v>.911&&v<.923||v>.235&&v<.249)
   let c=(mark||border)&&rand()>.06?marks[k]:dyes[k]
   if(k===0){
    // A cut-down coat, double-stitched to the pole. Twin oxblood folds
    // frame the split coin with a ragged fork beneath the charcoal ground.
    const seam=v-.296*Math.abs(u)
    const tally=(u+.36)*37
    if(seam<.112+.007*sin(52*u))continue
    const chevron=(seam>.157&&seam<.204)||(seam>.138&&seam<.145)
    const stitch=Math.abs(Math.abs(u)-.437)<.006&&y%5<3||v>.937&&v<.943&&x%6<4
    const lacings=v>.88&&v<.91&&tally>0&&tally<4&&Math.abs(tally%1-.5)<.23
    c=mark&&rand()>.02||stitch||lacings?marks[0]:chevron||v>.961||Math.abs(u)>.455?trim:dyes[0]
   }
   const seam=Math.abs(u)>.426||v>.938
   const f=(seam?.64:1)*(.76+rand()*.34+.087*sin(u*72)+.07*cos(v*89)+(x%3===0?.09:0))
   const off=(y*W*columns+k*W+x)*4
   for(let j=0;j<3;j++)pixels[off+j]=Math.min(255,c[j]*f)
   pixels[off+3]=rand()<.002?0:255
  }
 }
 const tex=new T.DataTexture(pixels,W*columns,H)
 tex.magFilter=T.NearestFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return textile(tex,false)
}
// Patrol posts are cloned and pooled. Swap the whole cloth on one instance
// so changing its atlas slot never repaints another camp's shared geometry.
const cloths=new Map()
function cloth(k){
 if(cloths.has(k))return cloths.get(k)
 const allied=isFriendly(k),slot=allied?k-3:hostileTeams.indexOf(k)
 const geometry=new T.PlaneGeometry(.88,1.76,14,12)
 const {position:p,uv}=geometry.attributes
 const color=allied?new T.BufferAttribute(new Float32Array(p.count*3),3):null
 for(let i=0;i<p.count;i++){
  const u=uv.getX(i),v=uv.getY(i)
  p.setZ(i,.041*sin(4*PI*u+v)*(.75-.47*v)+.036*cos(11*u-1.66*v))
  uv.setX(i,(slot+u)/(allied?4:columns))
  if(color){
   const c=1-.082*Math.abs(sin(15*u+2*(1-v)))
   color.setXYZ(i,c,c,c)
  }
 }
 if(color)geometry.setAttribute('color',color)
 geometry.computeVertexNormals()
 const material=allied?standards():(enemy??=raiderTextile())
 const cut={geometry,material}
 cloths.set(k,cut)
 return cut
}
export function hoist(mesh,k){
 if(mesh.userData.team===k)return
 Object.assign(mesh,cloth(k))
 mesh.userData.team=k
}
export function raiderFlag(k){
 const {geometry,material}=cloth(k)
 const mesh=new T.Mesh(geometry,material)
 mesh.name='Camp standard'
 mesh.userData.team=k
 mesh.position.set(.53,1.613,.014)
 return mesh
}

// Sample undamaged cloth from below the former compass, preserving alpha.
function freightStandard(g,w,h){
 const left=Math.ceil(w),width=Math.floor(w)
 const panel=g.getImageData(left,0,width,h),d=panel.data
 let seed=44
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 for(let y=0;y<h*.686;y++)for(let x=0;x<width;x++){
  const v=y*887/h,u=x*443/width
  const f=Math.min(1,(v-134)/23,(608-v)/19,(u-47)/11,(409-u)/10)
  if(f<=0)continue
  const j=(y*width+x)*4
  const lane=u<150?300-u:u>299?598-u:u
  const src=(Math.floor((610+rand()*32)*h/887)*width+Math.floor(lane*width/443))*4
  const light=(Math.cos(u*.071+v*.008)+Math.cos(u*.023-v*.012))*4
  for(let k=0;k<3;k++)d[j+k]+=(d[src+k]+light-d[j+k])*f
  if(u>45&&u<409&&v>172&&v<536&&inkAt(4,(u-45)/3.64,(v-172)/3.64)){
   const l=Math.min(1.05,.39+d[j+1]*.007+rand()*.18)
   if(rand()>.046)d.set([228*l,214*l,182*l],j)
  }
 }
 g.putImageData(panel,left,0)
}
