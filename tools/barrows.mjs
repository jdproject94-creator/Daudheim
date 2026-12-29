// Bake the shared UV plates in source coordinates. A limited range of
// tarnished iron, old bone and umber keeps the two costumes related.
import sharp from 'sharp'
import {paintSockets} from '../dist/barrow-sockets.js'
const pages=[]
const byte=x=>Math.min(255,Math.max(0,Math.round(x/6)*6))
for(const id of ['sword','spear']){
 const input=await sharp('art/barrows/'+id+'.webp').extract({left:0,top:16,width:960,height:720}).removeAlpha().raw().toBuffer()
 for(let y=0;y<720;y++)for(let x=0;x<960;x++){
  const i=(960*y+x)*3
  const lum=.28*input[i]+.58*input[i+1]+.14*input[i+2]
  const age=Math.sin(.18*x+.13*y)+Math.sin(.27*y-.09*x)+Math.sin(.31*x-.53*y)
  const pits=((Math.imul(x,73856093)^Math.imul(y,19349663))>>>0)%101
  const wear=(pits<6?-12:pits>97?8:0)+age*2.3
  const value=lum*.98+Math.min(0,(lum-96)*.14)+wear
  const rust=Math.max(0,age-1.1)*Math.min(1,lum/88)
  const shade=Math.max(0,1-lum/125)
  input[i]=byte(value+.83*(input[i]-lum)+rust*9+3)
  input[i+1]=byte(value+.82*(input[i+1]-lum)+shade*4)
  input[i+2]=byte(value+.78*(input[i+2]-lum)+shade*6-rust*7-(id==='sword'?4:0))
 }
 if(id==='sword')paintSockets((x,y,color,weight)=>{
  for(let c=0;c<3;c++){
   const i=(960*y+x)*3+c
   input[i]=Math.round(input[i]*(1-weight)+((color>>(16-8*c))&255)*weight)
  }
 })
 // A 40 x 36 patch in the unused upper left margin. Charred palate,
 // a thin gum line and irregular chipped enamel at the outer arc.
 if(id==='sword')for(let y=0;y<36;y++)for(let x=1;x<=40;x++){
  const a=(x-20.5)/16,b=(y-17.5)/15,d=Math.hypot(a,b)
  const grain=((x*31^y*93)%9)-4
  const rim=d>.82&&b>.43
  const tooth=rim&&Math.abs(a)<.81&&((x+Math.floor(b*1.3))%4)!==0
  const base=tooth?[115,98,73]:rim?[49,33,25]:[13+9*d,9+5*d,10+4*d]
  for(let k=0;k<3;k++)input[3*(960*y+x)+k]=Math.round(base[k]+grain)
 }
 pages.push({input,raw:{width:960,height:720,channels:3},left:0,top:pages.length*720})
}
await sharp({create:{width:960,height:1440,channels:3,background:'#000'}}).composite(pages).webp({quality:97,smartSubsample:true,effort:6}).toFile('dist/barrow70.webp')
