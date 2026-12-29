import * as T from './lib/three.module.min.js'
import {grid,reduce} from './texels.js'
const {min,max,abs,sin,cos,floor,hypot,round}=Math
const cells=['wash','hide','haunch','rift','bone','boneface','flank','pelage',
 'brindle','frost','voltaic','bog','gill','mane','velvet','reed',
 'pit','cowl','pants','leather','lamp','grate','bandage','glove',
 'eel','skull','coil','moss','veil','wound','bib','dial']
export function inkUV(name,u,v){
 const id=cells.indexOf(name)
 if(id<0)throw Error('Unknown monster pattern '+name)
 return [((id%8)*64+1.5+61*max(0,min(1,u)))/512,((id>>3)*64+1.5+61*max(0,min(1,v)))/256]
}
const black=0x120f19,shade=0x241e27,rust=0x90442e,scar=0xb56850,blood=0x521122,
 ivory=0xe8daad,bone=0xbba480,pale=0xdce7db,cold=0x91a7aa,salt=0x7b7470,
 ochre=0xe59238,blue=0x97ebfb,tar=0x14202b
// Restrict each UV island to a little indexed texture. Narrow panels
// spend fewer texels around the limb than along its length. The shared
// upload expands these cells on the CPU so no sampler can bleed outside.
function indexTile(data,id){
 const x0=id%8*64,y0=(id>>3)*64
 const [w,h]=['hide','haunch','glove','bandage','wound'].includes(cells[id])?[20,44]:
  ['boneface','dial','cowl','pit','bib','rift','grate'].includes(cells[id])?[48,48]:[44,32]
 const at=(x,y)=>4*(x0+x+(y0+y)*512),samples=[]
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=at(floor((x+.5)*64/w),floor((y+.5)*64/h))
  samples.push([data[k],data[k+1],data[k+2]])
 }
 // Split on the channel with the widest range, reserving palette
 // entries for deep cavities and the brightest flecks on the ridges.
 let groups=[samples.slice()]
 const limit=id===0?8:16
 while(groups.length<limit){
  let best=-1,axis=0,weight=0
  groups.forEach((g,i)=>{
   if(g.length<2)return
   for(let k=0;k<3;k++){
    let a=255,b=0
    for(const c of g){a=min(a,c[k]);b=max(b,c[k])}
    const score=(b-a)*g.length**.29
    if(score>weight){axis=k;weight=score;best=i}
   }
  })
  if(best<0)break
  const g=groups[best].sort((a,b)=>a[axis]-b[axis])
  groups.push(g.splice(g.length>>1))
 }
 for(const g of groups){
  const c=[0,1,2].map(k=>round(g.reduce((p,v)=>p+v[k],0)/g.length))
  for(const pix of g)pix.splice(0,3,...c)
 }
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const k=at(x,y),c=samples[floor(y*h/64)*w+floor(x*w/64)]
  data[k]=c[0];data[k+1]=c[1];data[k+2]=c[2]
 }
}
let sheet
function drawSheet(){
 if(sheet)return sheet
 const pixels=new Uint8Array(512*256*4)
 let seed=7486,id=0
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function dot(x,y,c,a=1){
  x=round(x);y=round(y)
  if(x<0||x>63||y<0||y>63)return
  const i=4*((id%8)*64+x+((id>>3)*64+y)*512)
  for(let k=0;k<3;k++)pixels[i+k]=round(pixels[i+k]*(1-a)+((c>>(16-8*k))&255)*a)
  pixels[i+3]=255
 }
 function spot(x,y,w,h,c,a=1){
  for(let j=-floor(h);j<=h;j++){
   const t=floor(w*Math.sqrt(max(0,1-(j/h)**2)))
   for(let i=-t;i<=t;i++)dot(x+i,y+j,c,a)
  }
 }
 function mark(c,a,...xy){
  for(let k=0;k<xy.length-2;k+=2){
   const [x,y,X,Y]=xy.slice(k,k+4),n=max(1,abs(x-X),abs(y-Y))
   for(let i=0;i<=n;i++)dot(x+(X-x)*i/n,y+(Y-y)*i/n,c,a)
  }
 }
 function stroke(c,w,a,...xy){
  for(let k=0;k<xy.length-2;k+=2){
   const [x,y,X,Y]=xy.slice(k,k+4),n=max(1,abs(x-X),abs(y-Y))
   for(let i=0;i<=n;i++)spot(x+(X-x)*i/n,y+(Y-y)*i/n,w,w,c,a)
  }
 }
 const box=(x,y,w,h,c,a=1)=>{for(let j=0;j<h;j++)for(let k=0;k<w;k++)dot(x+k,y+j,c,a)}
 const tint=[0xf7f7ee,0x938077,0x897669,0x9d8676,0xc9b996,0xd5c7a5,0x655351,0x674739,
 0x75513a,0xb6bcb1,0x40556b,0x5d654b,0x536b61,0x795442,0x955744,0x837452,
 0x526063,0x913f30,0x485054,0x594536,0x9a703e,0x454444,0xb6a188,0x856a5a,
 0x687966,0xc0b099,0x5e7788,0x6b704c,0xe0decd,0x913b2e,0x564244,0x636463]
 for(;id<cells.length;id++){
  const name=cells[id],C=tint[id]
  const side=(a,b,f)=>a.map((c,j)=>round(c+(b[j]-c)*f))
  const tone=(col,other,f)=>side([col>>16,col>>8&255,col&255],[other>>16,other>>8&255,other&255],f).reduce((x,y)=>x*256+y)
  const umbra=tone(C,0x171425,.74),dark=tone(C,0x181522,.47),lit=tone(C,0xc4baa8,.24),rim=tone(C,0xf6dfbb,.46)
  // Pixel clusters and negative space. Draw large planes before placing
  // short highlights at a few deliberate changes in direction.
  function cut(c,...xy){
   for(let y=0;y<64;y++){
    const xs=[]
    for(let i=0,j=xy.length-2;i<xy.length;j=i,i+=2){
     const x=xy[i],v=xy[i+1],X=xy[j],Y=xy[j+1]
     if((y>=v)!==(y>=Y))xs.push(round(x+(y-v)*(X-x)/(Y-v)))
    }
    xs.sort((a,b)=>a-b)
    for(let i=0;i<xs.length-1;i+=2)for(let x=xs[i];x<xs[i+1];x++)dot(x,y,c)
   }
  }
  box(0,0,64,64,C)
  if(!id)continue
  cut(dark,0,0,11,0,17,17,12,24,20,40,36,51,50,47,65,33,65,65,0,65)
  cut(umbra,0,43,19,55,33,54,28,58,56,54,64,49,64,65,0,65)
  cut(lit,7,8,26,3,38,8,61,5,39,14,34,17,35,13,23,13,17,17)
  if(['hide','haunch','glove','wound'].includes(name)){
   const torn=name==='wound'||name==='hide'
   cut(umbra,4,2,23,2,14,13,19,30,31,41,14,35,15,42,9,32)
   cut(lit,19,14,29,4,43,8,33,14,27,26,32,36,24,31)
   cut(dark,47,3,56,7,52,29,42,40,39,51,34,41,44,27)
   cut(umbra,30,20,40,13,33,23,30,32,26,27)
   cut(rim,18,15,22,8,32,5,24,11,22,18,20,25)
   cut(lit,30,43,43,31,34,49,35,57)
   if(torn){
    cut(blood,16,20,31,26,51,19,38,28,48,25,36,32,35,38,29,42,30,35,12,27,25,29)
    mark(scar,.9,14,28,29,36,29,43)
    mark(bone,.9,17,19,30,24,43,20)
    mark(black,1,23,27,33,31,45,24)
   }else{
    cut(dark,28,2,34,7,44,6,25,18,28,11,16,10)
    mark(rim,.89,17,29,23,34,36,40)
   }
  }
  if(name==='rift'){
   // Thorax, including the sternum groove and broken ribs.
   for(let s of [-1,1]){
    stroke(shade,3,.94,32,10,32+s*4,24,32+s,36,32+s*3,57)
    for(let i=0;i<7;i++){
     const y=13+i*4.5,x=32+s*(25-i*1.9)
     stroke(blood,3,.87,32+s*3,y+2,32+s*9,y,x,y+5)
     stroke(bone,1,.87,32+s*4,y,32+s*9,y-1,x,y+3)
     mark(ivory,.94,32+s*6,y-1,32+s*10,y-2,x-s*2,y+1)
    }
    mark(rust,1,32+s*3,33,32+s*5,46,32+s*3,51,32+s*6,57)
    mark(black,.85,32+s*12,40,32+s*9,47,32+s*12,57)
   }
  }
  if(['bone','boneface','skull','veil'].includes(name)){
   for(let s of [-1,1]){
    const x=32+s*14
    if(name==='boneface'){
     spot(x,30,13,9,0x56413e,.7)
     stroke(shade,4,.83,32+s*6,32,x,29,x+s*7,25)
     stroke(black,3,1,32+s*7,32,x,30,x+s*6,27)
     stroke(bone,1,1,32+s*6,25,x,23,x+s*9,20)
     mark(pale,.91,32+s*7,24,x,22,x+s*9,19)
     for(let i=0;i<3;i++){
      const j=x+i*3*s
      mark(i===1?blood:shade,.82,j,32,j-2*s,39+i,j-1,43,j-4*s,49+rand()*8)
     }
     stroke(shade,1,.89,32+s*3,38,32+s*6,45,32+s*3,46)
     for(let i=0;i<6;i++){
      const X=32+s*(2+i*3)
      mark(black,.85,X,53-i*.6,X+s,60-i*.45)
      mark(ivory,.95,X+s,53-i*.6,X+s*2,60-i*.45)
     }
    }
    mark(black,.75,x,1,x-s*2,7,x+s*4,11,x+s,15,x+s*5,18)
    mark(ivory,1,x+s,1,x,7,x+s*6,11,x+s*3,14)
    mark(shade,.83,x+s*4,11,x+s*8,10,x+s*10,7)
    for(let i=0;i<5;i++)mark(rust,.39,x+s*i,39,x+s*(i+4),43,x+s*(i+1),47+rand()*10)
   }
   if(name==='veil'||name==='boneface'){
    stroke(shade,2,.91,32,4,30,17,33,26,31,43,33,58)
    mark(black,1,32,4,30,17,33,26,31,43,33,58)
    mark(ivory,1,35,5,33,15,36,26,34,43)
   }
  }
  if(['flank','pelage','brindle','frost','voltaic','bog','mane','velvet','reed','coil','moss','eel','gill'].includes(name)){
   const arc=name==='voltaic'||name==='coil',ice=name==='frost',swamp=['bog','moss','reed'].includes(name),fish=['eel','gill'].includes(name)
   // The light and dark shapes flow from the shoulder to the tail.
   cut(lit,0,11,9,6,23,12,29,9,36,14,46,5,64,16,61,24,45,14,31,20,9,13,3,19)
   cut(dark,0,16,7,12,16,17,21,27,28,30,37,21,49,27,39,37,31,44,24,50,12,39,0,41)
   cut(umbra,26,47,33,45,44,27,40,20,47,24,49,34,44,43,40,52,47,49,42,62,20,64)
   cut(lit,32,25,45,13,56,19,49,20,41,19)
   cut(rim,9,6,17,9,25,14,19,13,17,13)
   cut(rim,34,18,43,10,51,11,44,12)
   if(name==='pelage'||name==='brindle'||name==='mane'){
    cut(0x322932,0,2,64,0,53,10,47,22,43,17,38,33,34,27,23,30,26,25,11,22)
    cut(0x554144,0,3,27,0,48,3,33,6,38,8,30,14,17,9,20,14)
    cut(0x946447,7,21,14,25,9,27,21,28,18,34,34,33,12,38)
    cut(0xb19171,6,47,15,51,17,44,29,47,25,43,39,47,44,43,56,44,50,38,55,32,64,38,64,54,46,57,6,62)
    cut(0x71503b,42,50,48,40,39,41,51,32,47,31,57,16,51,21,58,8,64,5,64,25,57,35,61,36)
    mark(0xd0b492,.88,26,42,34,46,40,44,45,42)
    if(name==='pelage')for(let i=0;i<3;i++){
     const x=24+4*i
     mark(umbra,.87,x,29,x+1,34,x+4,38)
     mark(lit,.76,x+2,29,x+3,34,x+5,37)
    }
   }else if(name==='flank'||name==='velvet'){
    cut(0x491f26,14,23,25,19,36,22,40,29,32,44,24,48,15,38)
    for(let i=0;i<5;i++){
     const x=14+i*4.4,y=26-i*.87
     cut(0xa18271,x,y,x+3,y-2,x+4,34,x+8,43-i*.66,x+3,39,x+1,33)
     mark(0xd7b491,.83,x,y,x+2,33,x+5,39)
     mark(black,.88,x+3,y,x+5,31)
    }
   }else if(swamp||fish){
    for(let j=0;j<3;j++)for(let i=0;i<5;i++){
     const x=7+i*12+4*(j%2),y=7+j*11+i%2*4
     cut(dark,x-6,y,x,y-4,x+5,y-2,x+5,y+4,x-1,y+9,x-5,y+5)
     cut(lit,x-6,y,x-1,y-3,x+4,y-2,x+1,y+3,x-4,y+5)
     mark(rim,.9,x-5,y,x-1,y-3,x+2,y-3)
    }
    for(let i=0;i<7;i++){
     const x=4+i*9,y=41+round(sin(i*2)*5)
     spot(x,y,3,3,umbra)
     spot(x-1,y-1,1,1,fish?cold:ochre)
    }
   }else if(arc){
    cut(0x223142,4,10,22,19,24,24,32,26,51,8,43,24,32,31,36,37,26,48,22,57,21,45,27,35,21,28)
    stroke(0x50869e,1,.92,7,11,23,26,32,28,49,13)
    mark(blue,.96,9,12,23,25,32,28,45,17)
    mark(blue,.87,31,28,35,36,26,44,26,49)
    mark(cold,.91,42,19,51,17,57,23)
   }else if(ice){
    cut(0x4b4a5b,30,16,38,20,32,24,39,34,30,44,28,52,27,42,33,33,29,27)
    mark(pale,.95,39,21,35,24,41,34,32,43)
   }else{
    cut(lit,54,14,61,29,53,25,55,32,43,21,42,28,36,23,39,18)
    cut(umbra,10,32,12,24,19,30,26,25,31,25,22,34,16,32,21,43)
    mark(rim,.89,46,27,44,22,53,30)
   }
  }
  if(['pit','cowl','pants','leather','lamp','bib','grate','bandage'].includes(name)){
   cut(umbra,2,10,26,24,45,27,25,29,12,23,25,34,9,29)
   cut(lit,10,16,24,21,34,22,17,23)
   cut(dark,26,43,54,24,42,41,51,37,40,47,52,53)
   cut(lit,18,48,41,36,31,46,36,47)
   mark(rim,.76,25,45,35,41,39,38)
   if(name==='bandage'){
    for(let i=0;i<4;i++){
     const y=11+i*11
     cut(dark,0,y,41,y+4,64,y-2,64,y+2,39,y+9,0,y+3)
     mark(ivory,.88,0,y-2,34,y+2,60,y-3)
    }
    cut(0x702e28,19,17,31,24,43,20,35,26,40,35,32,30,29,41,25,28,21,29)
   }
   if(name==='bib'||name==='pit'||name==='cowl'){
    for(const x of [12,42]){
     box(x-2,0,10,54,umbra)
     box(x,0,5,49,dark)
     box(x,9,6,1,rim)
     box(x-2,24,10,8,salt);box(x,25,6,5,black);box(x-2,24,10,1,rim)
     for(let j=2;j<23;j+=5)dot(x+1,j,bone)
    }
    box(30,0,4,64,black,.83)
    for(let j=3;j<62;j+=2)box(31+j%4*.5,j,2,1,salt)
    box(0,47,64,8,umbra);box(0,47,64,1,lit)
    box(25,47,13,8,salt);box(27,48,9,6,black);box(25,47,13,1,ivory)
    if(name==='pit'){box(38,33,17,5,shade);box(39,33,15,3,ochre);box(39,33,12,1,ivory)}
   }
   if(name==='pants'){
    box(10,46,44,8,umbra);box(10,46,44,1,lit)
    box(17,45,7,9,salt);box(18,46,5,7,black)
   }
   if(name==='grate'){
    for(let i=4;i<63;i+=7){box(i,6,5,49,black);box(i-1,6,1,46,salt);box(i,38,2,21,blood,.79)}
   }
   if(name==='lamp')for(let i=0;i<2;i++){box(0,23+i*10,64,6,ochre,.9);box(0,23+i*10,64,2,ivory,.76)}
  }
  if(name==='dial'){
   for(const [r,c] of [[30,black],[27,bone],[24,salt],[22,black],[19,tar],[15,0x5c342a],[11,0x311620],[8,0x0c0c11]])
    spot(32,32,r,r,c)
   for(let i=0;i<8;i++)spot(32+25*cos(i*.7854),32+25*sin(i*.7854),1,1,black)
   mark(pale,1,14,29,16,22,23,17,28,16)
   stroke(ivory,1,.9,21,24,25,21,28,21)
   mark(cold,.86,17,56,25,42,24,32,38,28,44,16,51,14)
   mark(cold,.9,39,28,42,35,47,38)
  }
  for(let i=0;i<19;i++){
   const x=rand()*64,y=rand()*64
   dot(x,y,i%5===0?ivory:black,.38)
   if(i%7===0)dot(x+1,y,salt,.57)
  }
 }
 reduce(pixels,512)
 for(let i=0;i<cells.length;i++)indexTile(pixels,i)
 sheet=new T.DataTexture(pixels,512,256)
 sheet.colorSpace=T.SRGBColorSpace
 sheet.magFilter=sheet.minFilter=T.NearestFilter
 sheet.generateMipmaps=false;sheet.needsUpdate=true
 return sheet
}
export function bindSkin(m){
 m.map=drawSheet()
 m.userData.patterns=true
 const last=m.onBeforeCompile
 m.customProgramCacheKey=()=>m.isMeshPhongMaterial?'ash-split':'ash-hide'
 m.onBeforeCompile=shader=>{
  last.call(m,shader)
  grid(shader)
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 wn=normal*mat3(viewMatrix);
   float sideLight=clamp(dot(wn,vec3(-.61,.52,.57)),0.,1.);
   float grazing=1.-max(0.,dot(normal,normalize(vViewPosition)));
   outgoingLight+=diffuseColor.rgb*(vec3(.19,.195,.22)+vec3(.34,.43,.54)*sideLight);
   outgoingLight+=vec3(.076,.115,.156)*grazing*grazing*clamp(.4+.64*wn.y-.24*wn.x,0.,1.);
   #ifndef PHONG
   if(vColor.r>1.7)outgoingLight=vColor.g>1.5?vec3(.29,1.53,2.21):vec3(2.63,.39,.041);
   #endif
   vec3 tone=sqrt(max(outgoingLight,vec3(0.)));
   tone=floor(tone*34.+.48)/34.;
   outgoingLight=mix(outgoingLight,tone*tone,.66);
   #include <opaque_fragment>`)
 }
 return m
}
export const pelts=bindSkin(new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}))

