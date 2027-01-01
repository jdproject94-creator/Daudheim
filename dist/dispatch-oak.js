import {rng} from './sector.js'

// Lay out the hardware in the same coordinates as the planks.
// The freight rails carry short working straps rather than full iron bands.
export function dispatchOak(g,seed,cargo=false){
 const r=rng(seed),dark='#140f10',iron='#202325'
 function fill(c,x,y,w,h){g.fillStyle=c;g.fillRect(x|0,y|0,w|0,h|0)}
 // A shallow iron head and its recessed seat. Compensate for the
 // different texel widths of the dispatch and freight leaves.
 function rivet(x,y){
  const rx=cargo?3:4,ry=3
  fill('#111112',x-rx,y-ry+1,rx*2,ry*2-2)
  fill('#111112',x-rx+1,y-ry,rx*2-2,ry*2+1)
  fill('#534940',x-rx+1,y-ry+1,rx*2-2,ry*2-2)
  fill('#84715a',x-rx+2,y-ry+1,rx*2-4,ry*2-3)
  fill('#b09a78',x-rx+2,y-ry+1,rx*2-4,1)
 }
 function board(x,y,w,h,angle,tone){
  g.save();g.translate(x,y);g.rotate(angle)
  fill('#100d0bbd',-2,-2,w+5,h+5)
  fill(tone,1,0,w-2,h)
  fill('#b47d50',2,0,1,h)
  fill('#291813',w-3,0,2,h)
  for(let j=0;j<h*.63;j++){
   const u=2+r()*(w-5),v=r()*h
   fill(j%3?'#100d0d42':'#dbb48136',u,v,1,Math.min(h-v,4+58*r()))
  }
  for(let j=0;j<7;j++){
   const u=4+r()*(w-8),v=r()*(h-65)
   fill('#1a100fa0',u,v,1,12+r()*52)
   fill('#dea66f52',u+1,v+6,1,10+r()*16)
  }
  g.restore()
 }
 fill(dark,0,0,192,384)
 const oak=['#633624','#70412c','#583123','#78482f','#603526','#693c2a']
 const count=cargo?8:6,width=192/count
 const centre=i=>(i+.5)*width
 for(let i=0;i<count;i++)board(i*width,0,width,384,0,oak[(i+seed)%6])
 board(176,54,20,322,.596,'#49291f')
 if(cargo){
  // Broad track wear and a scuffed kick plate on the loading leaves.
  fill(dark,0,345,192,39);fill(iron,0,347,192,37)
  fill('#796552',0,347,192,2)
  for(let i=0;i<count;i++)rivet(centre(i),365)
  for(let i=0;i<120;i++)fill('#bc997844',r()*192,350+r()*34,1+r()*16,1)
 }
 const fasteners=cargo?6:5,strap=centre(fasteners-1)+12
 for(const y of [24,307]){
  fill('#100d0b99',0,y+29,192,10)
  board(192,y,32,192,Math.PI/2,'#583222')
  fill('#100d0bd9',0,y+6,strap+2,24)
  fill(iron,0,y+5,strap,20)
  fill('#978673',0,y+5,strap,2)
  fill('#583f30',0,y+22,strap,2)
  for(let i=0;i<fasteners;i++)rivet(centre(i),y+15)
 }
 for(const x of [0,182]){
  fill(dark,x,0,10,384);fill(iron,x+1,0,8,384);fill('#716558',x+2,0,1,384)
 }
 // Recessed pull plate, return shadows and polished grip.
 fill(dark,147,156,32,98);fill('#655346',148,157,29,92);fill(iron,150,159,25,88)
 for(const y of [167,239])rivet(162,y)
 fill('#0d0b0b',158,179,13,54)
 for(const y of [175,220])fill('#654936',154,y,17,9)
 fill('#302623',157,176,10,51);fill('#80634b',158,176,6,50);fill('#b28c65',158,176,2,50)
 const shade=g.createLinearGradient(0,0,0,384)
 for(const [t,a] of [[0,.68],[.07,.24],[.16,0],[.77,0],[.9,.29],[1,.72]])
  shade.addColorStop(t,'rgba(17,14,13,'+a+')')
 fill(shade,0,0,192,384)
 for(let i=0;i<2350;i++)fill(i%3?'#0d0e1144':'#f4cf8a28',r()*192,r()*384,1+r()*3,1)
}
