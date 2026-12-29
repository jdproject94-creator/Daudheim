import {finish} from './stag-finish.mjs'
// Bake the supplied Rothirsch four-view plate into a single PS1 albedo atlas.
// node art/red-deer.mjs path/to/turnaround.webp
import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
const src=process.argv[2],rgb=execFileSync('magick',[src,'-depth','8','rgb:-'],{maxBuffer:4<<20})
if(rgb.length!==1344*756*3)throw Error('Expected 1344 × 756 source sheet')
const atlas=Buffer.alloc(512*256*3,255)
const panels={
 side:[312,246,372,416,0,0,219,245],
 front:[99,261,152,400,224,0,90,236],
 back:[740,258,140,398,318,0,79,224],
 face:[312,274,108,88,400,0,108,88]
}
for(const [x,y,w,h,tx,ty,W,H] of Object.values(panels)){
 const tile=Buffer.alloc(w*h*3),valid=new Uint8Array(w*h)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=i+j*w,off=3*(x+i+(y+j)*1344)
  // Keep the painted blacks. Extrapolate fur at the blue studio edges.
  if((rgb[off+2]>rgb[off]+3&&rgb[off+1]>rgb[off]+2)||(y+j>505&&rgb[off+2]>=rgb[off]))continue
  valid[k]=1
  for(let c=0;c<3;c++)tile[3*k+c]=Math.min(255,Math.round(rgb[off+c]*1.09))
 }
 for(let pass=1;pass<96;pass++)for(let k=0;k<valid.length;k++){
  if(valid[k])continue
  for(const d of [w,-w,-1,1]){
   if(!valid[k+d]||valid[k+d]>pass)continue
   valid[k]=pass+1
   for(let c=0;c<3;c++)tile[3*k+c]=tile[3*(k+d)+c]
   break
  }
 }
 const out=execFileSync('magick',['-size',w+'x'+h,'-depth','8','rgb:-','-resize',W+'x'+H+'!','-unsharp','0x.71+.75+.009','-depth','8','rgb:-'],{input:tile})
 for(let j=0;j<H;j++)for(let i=0;i<W;i++)for(let c=0;c<3;c++)
  atlas[3*(tx+i+(ty+j)*512)+c]=Math.min(255,Math.round(out[3*(i+j*W)+c]/5)*5)
}
finish(atlas)
execFileSync('magick',['-size','512x256','-depth','8','rgb:-','-define','webp:lossless=true','dist/red-deer.webp'],{input:atlas})
writeFileSync('dist/deer-panels.js','// Source rectangles and packed UV extents. Baked by art/red-deer.mjs.\nexport const panels='+JSON.stringify(panels)+'\n')
