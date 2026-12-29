import * as T from './lib/three.module.min.js'

// Reduce only the painted surfaces. Keep signs, instruments, reticles and masks
// in their own atlases. Filter the distant mip levels, never blur nearby texels.
function pixels(map){
 map.magFilter=T.NearestFilter
 if(map.generateMipmaps)map.minFilter=T.NearestMipmapLinearFilter
 map.anisotropy=1
 map.needsUpdate=true
}
export function blockMap(map,w,h=w,pivot=140,contrast=1.25){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d')
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(map.image,0,0,w,h)
 const image=ctx.getImageData(0,0,w,h),p=image.data
 // Quantise luminance with a common rounding error to keep old greys neutral.
 for(let i=0;i<p.length;i+=4){
  const l=(p[i]+p[i+1]*2+p[i+2])*.25
  const shift=10*Math.round((pivot+(l-pivot)*contrast)/10)-l
  p[i]+=shift;p[i+1]+=shift;p[i+2]+=shift
 }
 ctx.putImageData(image,0,0)
 map.image=canvas;pixels(map)
 return map
}

// Multi-scale stains and paired light/dark pixels for chipped edges.
// This tile is sampled in mesh space, independent of the camera and the clock.
function paint(kind){
 let seed=4964
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const n=32,data=new Uint8Array(4*n*n)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x*Math.PI/16,v=y*Math.PI/16
  const patch=Math.sin(u*3+Math.cos(v*2)*2)+Math.cos(v*4+u)+.65*Math.sin(v*8-u*2)
  const mark=Math.round(patch+.76*(random()-.5)),i=4*(y*n+x)
  data[i]=128+mark*25+Math.floor(random()*5-2)*9
  data[i+1]=patch<-.82?164:0
  data[i+2]=0;data[i+3]=255
 }
 for(let j=0;j<30;j++){
  const x=Math.floor(random()*n),y=Math.floor(random()*n),length=1+Math.floor(random()**3*5)
  for(let i=0;i<length;i++){
   const k=4*(((x+i)%n)+n*((y+(i>>2))%n))
   data[k]=26;data[(k+4*n)%data.length]=239
   if(i%3===0)data[(k+4*n)%data.length+2]=225
  }
 }
 // Small, individually placed pixel motifs. The three channels encode
 // brightness, oxidisation and the bright catch on a lifted edge.
 function stroke(x,y,w,l,iron=0,catchlight=0){
  for(let j=0;j<w;j++){
   const i=4*(((y&31)*32)+((x+j)&31))
   data[i]=l;data[i+1]=iron;data[i+2]=catchlight
  }
 }
 function mark(x,y,steps,oxide=34){
  for(const [dx,length] of steps){
   stroke(x+dx,y+1,length,223,oxide,103)
   stroke(x+dx,y,length,32,oxide)
   y--
  }
 }
 if(kind==='fur'||kind==='hide'){
  for(const [x,y] of [[2,9],[19,26],[9,18],[27,9]]){
   mark(x,y,[[0,2],[1,3],[2,2],[2,3],[4,1],[5,1]],205)
   mark(x+5,y-2,[[0,1],[0,2],[1,2],[2,1]],167)
  }
  for(const [x,y] of [[20,2],[3,22],[14,12],[23,15],[11,30]]){
   stroke(x,y,4,65,181);stroke(x-1,y+1,3,58,242)
   stroke(x,y+2,3,215);stroke(x+1,y+3,1,249)
   stroke(x+3,y+4,2,58,239)
  }
 }else if(kind==='gear'){
  mark(2,5,[[0,6],[5,4],[6,7],[11,4]],213)
  mark(24,25,[[0,3],[1,2],[2,5],[5,1]],195)
  for(let i=0;i<4;i++)mark(14+i*3,17,[[0,1],[0,1],[1,1]])
  for(let i=0;i<2;i++){
   stroke(3,22+i*2,7-i*3,43,233)
   stroke(2,23+i*2,7-i*3,252,84,219)
  }
 }else if(kind==='glove'||kind==='cloth'){
  for(let y=0;y<n;y+=4)for(let x=(y/4)%2;x<n;x+=4)stroke(x,y,2,180,94)
  mark(11,28,[[0,6],[4,6],[9,6],[13,6]],51)
  for(let j=0;j<7;j++){
   stroke(j*5,9,4,52);stroke(j*5,10,3,241,134);stroke(j*5,11,3,89)
  }
  mark(3,23,[[0,1],[0,2],[1,3],[2,1],[3,1]])
 }else{
  mark(2,7,[[2,4],[5,7],[11,1],[11,4],[13,5]],224)
  mark(19,26,[[0,5],[4,5],[3,2],[5,4],[3,3],[2,3],[0,3]])
 }
 const map=new T.DataTexture(data,n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;pixels(map)
 return map
}
const paints=new Map(),coated=new WeakSet()
export function brush(mat,kind='wall'){
 if(coated.has(mat))return mat
 coated.add(mat)
 if(kind==='wall'||kind==='prop')mat.userData.valleySurface='stone'
 mat.flatShading=true
 if(mat.map)pixels(mat.map)
 const glove=kind==='glove',gear=kind==='gear',cloth=kind==='cloth'
 if(!paints.has(kind))paints.set(kind,paint(kind))
 const flecks=paints.get(kind)
 const rate={wall:.55,prop:1.13,fur:1.18,hide:.013,gear:.061,cloth:.061,glove:.061}[kind]
 const before=mat.onBeforeCompile,baseKey=mat.customProgramCacheKey()
 mat.customProgramCacheKey=()=>baseKey+'/pigment/'+kind
 mat.onBeforeCompile=(sh,r)=>{
  before.call(mat,sh,r)
  sh.uniforms.fleckMap={value:flecks}
  const vary='varying vec2 vPaint;\n'
  // Gloves interpolate between many different grip meshes. Keep wear on their
  // authored UVs. The rest use a diagonal projection to avoid stretched sides.
  const uv=glove?'vMapUv*.47':'vec2(position.z+position.x*.74+.18*position.y,position.y+.43*position.x-.31*position.z)*'+rate
  sh.vertexShader=vary+sh.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nvPaint='+uv+';')
  sh.fragmentShader=vary+'uniform sampler2D fleckMap;\n'+sh.fragmentShader
  sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 stain=texture2D(fleckMap,vPaint).rgb;
   diffuseColor.rgb*=1.+(stain.r-.5)*${gear?'1.04':cloth||glove?'1.15':kind==='fur'||kind==='hide'?'1.39':'.84'};
   diffuseColor.rgb*=1.+stain.g*vec3(.27,-.048,-.213);
   vec3 ink=sqrt(max(diffuseColor.rgb,vec3(0.)));
   ink=floor(ink*29.+.50)/29.;
   diffuseColor.rgb=mix(diffuseColor.rgb,ink*ink,.61);
   ${glove?'diffuseColor.rgb*=vec3(1.32,1.29,1.17);':''}
  `)
  sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
   ${glove||cloth?`
    float facingPanel=clamp(.18+normal.y*.7-normal.x*.35,0.,1.);
    float seam=1.-max(0.,dot(normal,normalize(vViewPosition)));
    float fabricEdge=floor((.54*facingPanel+.72*seam*seam)*5.)*.2;
    float localLight=clamp(.18+15.*outgoingLight.g,0.,1.);
    outgoingLight+=vec3(.052,.067,.079)*fabricEdge*localLight*(.71+stain.r)*${glove?'1.32':'.52'};
   `:''}
   ${gear?`
    outgoingLight+=vec3(.13,.156,.167)*stain.b*clamp(outgoingLight.g*8.,.07,1.);
   `:''}
   ${kind==='fur'?`
    // Eyes have an over-range red channel. A cold iris uses the green
    // channel as a flag. The fall mesh clears the glint on impact.
    if(vColor.r>1.7)outgoingLight=vColor.g>1.5?vec3(.29,1.53,2.21):vec3(2.63,.39,.041);
   `:''}
   // Broad colour bands on lit planes. Keep the original black point,
   // fog, muzzle flashes and the soft falloff from the player's torch.
   vec3 litPlane=sqrt(max(outgoingLight,vec3(0.)));
   litPlane=floor(litPlane*38.+.5)/38.;
   outgoingLight=mix(outgoingLight,litPlane*litPlane,.33);
   #include <opaque_fragment>`)
 }
 mat.needsUpdate=true
 return mat
}
