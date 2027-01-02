import {paintMitts} from './mitt-leather.js'
import {makeAtlas} from './psx-paint.js'
import {paintTorso,paintRadioPack} from './operative-torso.js'
import {paintLegs} from './operative-legs.js'
import {paintArms} from './operative-arms.js'
import {paintHead} from './operative-head.js'
import * as T from './lib/three.module.min.js'
import {weathered} from './oilskin.js'

// A 64 px cloth repeat and a boot painting share one material. Left half
// of the atlas carries two intact repeats with margin around every UV island.
// The right half unwraps the shaft and instep as a single continuous panel.
const tileSize=64,size=tileSize*4,mid=192,leatherGain=5
function paintTongue(texels){
 const {min,max,abs,floor,hypot}=Math
 const rows=[28,43,58,73,88,104,121,138,155]
 const span=i=>24+max(0,i-3)*1.2
 // Work in linear texture values. Keep the waxed cords close to the
 // brown-black tongue, with one muted ridge and a dark contact shadow.
 let n=0
 for(let y=0;y<176;y++){
  if(n<rows.length-2&&y>rows[n+1])n++
  const a=rows[n],b=rows[n+1],t=(y-a)/(b-a),u=span(n),v=span(n+1)
  const w=u+(v-u)*min(1,max(0,t))
  const l2=(u+v)**2+(b-a)**2
  for(let x=-48;x<48;x++){
   const h=abs(x),edge=h-w
   const grain=((x*17+y*29+(x*y>>2))&7)-3
   let tone=36,cord=false
   if(y>=20&&y<=163&&edge<8){
    // Narrow stitched strips on either side of a darker leather tongue.
    tone=edge>6?17:edge>5?46:edge>3&&y%6<3?53:edge>=-4?36:edge>=-6?11:21+floor(h*.3)
    if(y<22||y>161)tone=13
    const d=min(hypot(h-u,y-a),hypot(h-v,y-b))
    if(d<5.3)tone=d<2.5?6:d<4.3?(y<(t<.5?a:b)?64:39):14
    // Alternate the overpass. The one-pixel highlight lies above each
    // cord and a wider shadow under it breaks the crossing at its centre.
    for(let k=0;k<2;k++){
     const q=x*((n+k)%2?1:-1)
     const s=min(1,max(0,((q+u)*(u+v)+(y-a)*(b-a))/l2))
     const dx=q+u-s*(u+v),dy=y-a-s*(b-a),r=hypot(dx,dy)
     if(r<1.9){tone=dy<-.5?49:k?35:29;cord=true}
     else if(r<3.2&&d>4.3){tone=dy>0?8:16;cord=false}
    }
    if(h<v&&n===rows.length-2&&y>=b&&y<=b+3){
     tone=y===b?46:y<=b+2?32:11
     cord=y<=b+2
    }
   }
   tone+=grain
   const i=4*(y*size+x+mid)
   texels[i]=tone
   texels[i+1]=cord?floor(tone*.94):tone
   texels[i+2]=cord?floor(tone*.86):tone
   texels[i+3]=255
  }
 }
}

// Discontinuous stepped dye fields. A woven block is about 15 mm across.
// UVs bind to the rest geometry so a planted boot or bent knee can't swim.
let undyed
function paintBase(texels){
 const n=tileSize
 let seed=52341
 function roll(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296 }
 const grid=step=>{
  const cols=n/step,noise=Array.from({length:cols*cols},roll)
  return (x,y)=>noise[Math.floor(x/step)+cols*Math.floor(y/step)]
 }
 // The larger dye patches carry across the fabric. Reserve individual
 // pixels for breaking up edges, keeping adjacent values close.
 const patch=grid(4),tile=grid(2)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const tone=.47*patch(x,y)+.39*tile((x+1)%n,(y+1)%n)+.14*roll()
  const value=(tone<.26?119:tone<.42?151:tone<.61?182:tone<.77?213:241)+Math.floor(roll()*4)
  for(let j=y;j<size/2;j+=n)for(let i=x;i<size/2;i+=n)texels.set([value,value,value,255],4*(j*size+i))
 }
 paintTongue(texels)
}
export function operativeFabric(paint=null,finish=null){
 const atlas=makeAtlas(size),texels=atlas.data
 // Keep a private snapshot. Each painter gets its own writable texels.
 if(undyed)texels.set(undyed)
 else{paintBase(texels);undyed=texels.slice()}
 if(paint)paint(atlas)
 else{paintLegs(atlas,true);paintTorso(atlas,true);paintHead(atlas,true);paintArms(atlas,true);paintRadioPack(atlas);fieldWear(texels)}
 paintMitts(atlas)
 const map=(finish?finish(atlas):atlas).texture()
 const m=weathered(map,paint?1.38:1.52)
 m.alphaTest=.5
 m.defines={...m.defines,DYED_CLOTH:1}
 if(paint)return m
 const base=m.onBeforeCompile
 m.onBeforeCompile=s=>{
  base(s)
  // A low powered display and the inner goggle glass stay legible at dusk.
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float lum = smoothstep(.32,.63,diffuseColor.g) * smoothstep(.14,.37,diffuseColor.b-diffuseColor.r);
   outgoingLight = mix(outgoingLight, diffuseColor.rgb * .52 + vec3(.011,.18,.16),lum);
   #include <opaque_fragment>`)
 }
 m.customProgramCacheKey=()=> 'operative-textile-3'
 return m
}

// Project each triangle along its dominant normal in bind space. Only
// duplicate vertices at seams. Keep the duplicates next to their source
// so cloth and magazine span offsets are still simple half-open ranges.
export function panelUV(data,joint){
 // A hand already has a continuous unwrap. Keep a single copy of each
 // vertex so the moving edges of the mitt cannot split when it curls.
 if(data.fingerSpans&&data.panelUV){
  data.uv=data.panelUV.map(x=>(x+.5)/size)
  return
 }
 const ankle=joint?.name?.startsWith('ankle'),boot=ankle||joint?.name?.startsWith('knee')
 const {verts:p,colors:c,index,loft,ranges}=data
 const n=p.length/3,uses=new Uint8Array(n),axes=new Uint8Array(index.length/3)
 const a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3()
 for(let j=0;j<index.length;j+=3){
  a.fromArray(p,index[j]*3)
  b.fromArray(p,index[j+1]*3).sub(a)
  d.fromArray(p,index[j+2]*3).sub(a)
  b.cross(d)
  const x=Math.abs(b.x),y=Math.abs(b.y),z=Math.abs(b.z)
  // Only front and upper leather faces take the diagonal projection.
  // Duplicate at its boundary as for the other panel seams. The shoe last,
  // rubber tread, trouser cuff and all vertex positions stay unchanged.
  let axis=x>y&&x>z?0:y>z?1:2
  if(boot&&b.z+b.y>0){
   const i=index[j+1]*3,k=index[j+2]*3
   if(Math.min(a.y,p[i+1],p[k+1])<=(ankle?.167:-.2)&&Math.max(a.y,p[i+1],p[k+1])>(ankle?-.063:-.43)&&
      Math.max(a.z,p[i+2],p[k+2])>.025)axis=3
  }
  axes[j/3]=axis
  const mask=1<<axis
  for(let i=j;i<j+3;i++)uses[index[i]]|=mask
 }
 const offsets=new Uint32Array(n+1),mapping=new Uint32Array(n*4)
 const uv=[],v=[],colors=[]
 for(let i=0;i<n;i++){
  const j=i*3,x=p[j],y=p[j+1],z=p[j+2]
  offsets[i]=v.length/3
  for(let k=0;k<4;k++){
   if(!(uses[i] & (1<<k)))continue
   mapping[i*4+k]=v.length/3
   v.push(x,y,z)
   if(data.panelUV?.[2*i]!=null){
    colors.push(c[j],c[j+1],c[j+2])
    uv.push((data.panelUV[2*i]+.5)/size,(data.panelUV[2*i+1]+.5)/size)
   }else if(k===3){
    colors.push(c[j]*leatherGain,c[j+1]*leatherGain,c[j+2]*leatherGain)
    // Project along the bisector of the shaft and toe, across their seam.
    const row=600*(z-y-.226+(ankle?.367:0))
    uv.push((mid+.5+Math.max(-47,Math.min(47,840*x)))/size,(.5+Math.max(0,Math.min(175,row)))/size)
   }else{
    colors.push(c[j],c[j+1],c[j+2])
    const pivot=joint?.name==='weapon'?.52:joint?.name==='torso'?.26:joint?.name==='mask'?.04:-.145
    uv.push((64+Math.max(-63,Math.min(63,(k===0?-z:x)*85)))/size,
     (64+Math.max(-63,Math.min(63,(k===1?-z:y-pivot)*85)))/size)
   }
  }
 }
 offsets[n]=v.length/3
 for(let i=0;i<index.length;i++)index[i]=mapping[index[i]*4+axes[Math.floor(i/3)]]
 if(loft)data.loft=loft.map(i=>offsets[i])
 if(ranges)data.ranges=ranges.map(i=>offsets[i])
 if(data.fingerSpans)data.fingerSpans=data.fingerSpans.map(i=>offsets[i])
 data.verts=v;data.colors=colors;data.uv=uv
}

// Fixed clusters of worn dye, baked once. Spare optics and the recorder.
export function fieldWear(data){
 for(let y=128;y<256;y++)for(let x=0;x<256;x++){
  const cloth=y>=201&&(x>=144||x<128&&y>=208)
  const vest=x>=64&&x<144&&y<201&&(x>=96||y<170)
  if(!cloth&&!vest)continue
  const i=4*(256*y+x),block=Math.sin((x>>2)*47+(y>>2)*61)
  const grain=Math.cos((x>>1)*83+(y>>1)*39)
  const value=(cloth ? .81 : .92)+.071*block+.042*grain
  for(let c=0;c<3;c++)data[i+c]=Math.min(255,Math.round(data[i+c]*value))
 }
}
