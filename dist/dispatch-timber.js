import {rng} from './sector.js'

// Four lengths of stock per tile. The same grain phase meets at both ends.
export function timberStock(canvas,rough){
 const r=rng(rough?172:751)
 const map=canvas(128,128,g=>{
  const image=g.createImageData(128,128),data=image.data
  for(let b=0;b<4;b++){
   const phase=r()*6,tone=174+r()*20,kx=7+r()*18,ky=24+r()*80
   for(let y=0;y<128;y++)for(let x=0;x<32;x++){
    const a=y*Math.PI/64,dx=x-kx,dy=(y-ky)*.47
    const radius=Math.hypot(dx,dy)
    const bend=Math.sin(a+phase)+.38*Math.sin(3*a+phase)+dx*.58*Math.exp(-radius/6)
    const u=x+bend*(rough?1.4:.78)
    const line=Math.cos(u*1.5+Math.sin(u*.6)+phase)
    const grain=13*Math.sin(u*.61)+9*line-38*Math.max(0,line)**8
    const knot=b%2?0:radius<3?-67:radius<9?17*Math.sin(radius*2):0
    const edge=x===0||x===31?-96:x===30?-33:x===1?24+r()*45:0
    const t=tone+edge+grain+knot+(r()-.5)*(rough?41:27)
    const p=4*(b*32+x+128*y)
    data[p]=t;data[p+1]=t*(rough ? .79 : .86);data[p+2]=t*(rough ? .68 : .76);data[p+3]=255
   }
  }
  g.putImageData(image,0,0)
  for(let j=0;j<420;j++){
   const x=Math.floor(r()*128),y=Math.floor(r()*128),len=2+Math.floor(r()*32)
   g.fillStyle=j%3?'#180f0d44':'#ffe1aa40'
   g.fillRect(x,y,1,len);g.fillRect(x,y-128,1,len)
  }
 })
 return {map}
}
