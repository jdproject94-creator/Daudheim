// No canvas decoding during play. 6-bit indices keep the texture synchronous
// even on the initial render of a saved body or a paused viewer pose.
const fs=require('node:fs'),sharp=require('sharp')
module.exports=async function bake(panels,out,recipe){
 const {data,info}=await sharp(process.argv[2]).removeAlpha().raw().toBuffer({resolveWithObject:true})
 if(info.width!==1344||info.height!==756)throw Error('Expected the original 1344x756 turnaround')
 const atlas=Buffer.alloc(256*256*3,37),chart={}
 for(const [name,[x,y,u,v,tx,ty,s]] of Object.entries(panels)){
  const w=Math.ceil((u-x)*s),h=Math.ceil((v-y)*s)
  const tile=await sharp(data,{raw:info}).extract({left:x,top:y,width:u-x,height:v-y}).resize(w,h,{fit:'fill'}).sharpen({sigma:.55}).raw().toBuffer()
  chart[name]=[x,y,tx,ty,w/(u-x),h/(v-y)]
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=(j*w+i)*3,base=((ty+j)*256+tx+i)*3
   const r=tile[k],g=tile[k+1],b=tile[k+2]
   const fringe=b-r>8&&g>r+4
   for(let c=0;c<3;c++)atlas[base+c]=fringe?[64,60,54][c]:Math.max(7,Math.min(245,Math.round((tile[k+c]-63)*.98+66)))
  }
 }
 // Quantise the complete layout to 64 ink colours. Patch a few swatches
 // for the unlit cavities, enamel and pale eyes in the free bottom corner.
 const palette=[],alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
 // Keep narrow red and pink values distinct from the greys of the hide.
 const quant=atlas,groups=new Map()
 for(let i=0;i<atlas.length;i+=3){
  const r=atlas[i],g=atlas[i+1],b=atlas[i+2]
  const neutral=Math.round((r+2*g+b)/16)
  const key=neutral+(r-g>=21?128:r-g>=14?64:0)
  const bin=groups.get(key)||{n:0,r:0,g:0,b:0}
  bin.n++;bin.r+=r;bin.g+=g;bin.b+=b
  groups.set(key,bin)
 }
 const centers=[...groups.values()].sort((a,b)=>b.n-a.n).slice(0,64).map(q=>[q.r,q.g,q.b].map(x=>Math.round(x/q.n)))
 let codes=''
 for(let i=0;i<65536;i++){
  const r=quant[i*3],g=quant[i*3+1],b=quant[i*3+2]
  let best=Infinity,n=0
  for(const [R,G,B] of centers){
   const d=(R-r)**2+(G-g)**2+(B-b)**2+1.7*(R-G-r+g)**2
   if(d<best){best=d;n=R*65536+G*256+B}
  }
  if(!palette.includes(n))palette.push(n)
  codes+=alphabet[palette.indexOf(n)]
 }
 if(palette.length>64||codes.length!==65536)throw Error("Bad palette "+palette.length+" "+quant.length+" "+codes.length)
 fs.writeFileSync(out,'// Baked by art/'+recipe+'. One palette index per texel.\nexport const panels='+JSON.stringify(chart)+'\nexport const palette=['+palette.map(n=>'0x'+n.toString(16).padStart(6,'0')).join(',')+']\nexport const coat=\n'+codes.match(/.{256}/g).map(row=>"'"+row+"'").join('+\n')+'\n')
}
