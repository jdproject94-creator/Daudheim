// Bake the Watch Marks palette once. The field renderer only crops rows from
// three aligned copies of each pose (healthy, cold-locked and wounded).
import sharp from 'sharp'
import {plateInfo} from '../dist/stance-plate.js'
const {w,h,columns,tops}=plateInfo
const size=47,rows=Math.ceil(tops.length/columns),stride=size*columns
const pixels=Buffer.alloc(stride*size*rows*3*4)
const ink=0x080b0bff
const palettes=[
 [ink,0x766d55ff,0xb8ae8eff,0xfff2cbff],
 [ink,0x4b869bff,0x75afcfff,0x6db9daff],
 [ink,0x93342aff,0xde4934ff,0xff7150ff]
]
for(let frame=0;frame<tops.length;frame++){
 const col=frame%columns,row=Math.floor(frame/columns)
 const data=await sharp('dist/operative-stance.png').extract({left:col*w,top:row*h,width:w,height:h})
  .resize(size,size,{fit:'fill',kernel:'lanczos3'}).ensureAlpha().raw().toBuffer()
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=4*(y*size+x),tone=data[i]
  if(data[i+3]<77)continue
  const shade=tone<78?0:tone<148?1:tone<192?2:3
  for(let k=0;k<3;k++){
   const base=4*((row+k*rows)*size*stride+col*size)
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const a=x+dx,b=y+dy,j=base+4*(b*stride+a)
    if(a>=0&&b>=0&&a<size&&b<size&&!pixels[j+3])pixels.writeUInt32BE(ink,j)
   }
   const color=k===1&&shade===3&&(x+y)%4>=2?0xc1eafaff:palettes[k][shade]
   pixels.writeUInt32BE(color,base+4*(y*stride+x))
  }
 }
}
await sharp(pixels,{raw:{width:stride,height:size*rows*3,channels:4}}).png({palette:true}).toFile('dist/watch-stance.png')
