// Run node art/hare-coat.mjs to bake the 64-ink hide. All brushwork
// happens offline. Each tile has its own grain direction and edge padding.
import {writeFileSync} from 'node:fs'
import {rng} from '../dist/sector.js'
const {abs,exp,floor,min,max,hypot,sin,cos,round}=Math
const roll=rng(70804),clamp=t=>min(1,max(0,t))
const code='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const inks=[
 // Charcoal, stone grey, umber, tawny guard hairs, buff and ear leather.
 '100f10 191819 212022 29292a 323133 393839 424040 4a4847 524f4c 5c5957 666360 706d6a 7a7874 86837f 92908b a29e97',
 '251f1c 302a26 3b342e 453e37 4e4740 575048 605850 6b6359 756c61 80776a 8b8173 968c7d a09887 aca393 b8afa0 c5bcae',
 '382b22 443428 503e2f 5c4938 695542 75604c 836d55 90785e 9e856a ab9275 baa182 c6b093 d2bda1 ddceb5 e9ddc6 fff5db',
 '3b2b29 4d3935 60453f 73544a 876457 9b7567 b48c79 c8a38a 231913 392218 513422 745032 976c40 b68b58 dac9ab ffffff'
].join(' ').split(' ').map(s=>parseInt(s,16))
const rgb=hex=>[hex>>16,hex>>8&255,hex&255]
const palette=inks.map(rgb),atlas=new Uint8Array(65536).fill(21)
const oval=(x,y,w,h)=>exp(-((x/w)**2+(y/h)**2))
const mix=(a,b,t)=>a.map((c,i)=>c+(b[i]-c)*clamp(t))
const shade=(a,k)=>a.map(c=>c+k)
function ink([r,g,b]){
 let pick=0,d=Infinity
 for(let i=0;i<64;i++){
  const [u,v,w]=palette[i],delta=(r-u)**2+2*(g-v)**2+(b-w)**2+1.5*(r-b-u+w)**2
  if(delta<d){pick=i;d=delta}
 }
 return pick
}
// Broad underpainting first. Break its edges into overlapping tapered
// locks with occasional pale tips and short, dark hairs underneath.
function panel(x0,y0,w,h,coordinates,base,flow,strength,finish){
 const pixels=[],stipple=Array.from({length:w*h},()=>roll()-.5)
 const index=(x,y)=>min(w-1,max(0,round(x)))+min(h-1,max(0,round(y)))*w
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=stipple[index(x,y)],v=stipple[index(y,x*.5)]
  pixels.push(base(...coordinates(x+.6*u,y+.6*v)))
 }
 for(const [length,width,count,contrast] of [[13,2.9,.044,38],[7,1.5,.12,28],[4,.72,.22,27]]){
  for(let k=0;k<w*h*count;k++){
   const x=roll()*w,y=roll()*h,xy=coordinates(x,y)
   const angle=flow(...xy)+(roll()-.5)*.55,dx=cos(angle),dy=sin(angle)
   const n=length*(.42+roll()*.85),r=width*(.6+.65*roll())
   const sign=roll()>.51?1:-1
   const value=sign*contrast*(.44+.88*roll())*strength(...xy)
   const root=pixels[index(x,y)],curve=(roll()-.5)*r*1.9
   for(let j=0;j<n;j++){
    const t=j/n,radius=r*(1-t*.95),bend=curve*t*t
    for(let l=-floor(radius);l<=floor(radius);l++){
     const i=index(x+j*dx-(l+bend)*dy,y+j*dy+(l+bend)*dx)
     const light=value*(.55+t)+(sign>0&&l===0?5:0)
     pixels[i]=mix(pixels[i],shade(root,light),.62-.18*abs(l)/radius)
    }
   }
  }
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=index(x,y),coords=coordinates(x,y),k=stipple[i]
  const col=shade(pixels[i],k*16+((x^y)&1?1.2:-1.2))
  atlas[(x+x0)+256*(y+y0)]=ink(finish?finish(col,...coords,k):col)
 }
}
// From rump to nape. The V coordinate follows the arc around the ribs.
panel(0,0,184,110,(i,j)=>[(i-83)/3.23,(j-55)/3.25],(x,y)=>{
 let c=mix(rgb(0x93795f),rgb(0x595550),.43+.08*y)
 c=shade(c,18*oval(x+14,y-4,6,6)-23*oval(x+7,y-1,5,5)+14*oval(x-4,y-3,6,8))
 c=mix(c,rgb(0x383532),.83*oval(x+5,y-14,20,4))
 c=mix(c,rgb(0xa38d73),.8*oval(x-12,y-4,5,7))
 c=mix(c,rgb(0x49433b),.83*oval(x-16,y-1,4,6))
 c=mix(c,rgb(0x4d463e),.74*oval(x-8,y+3,3,5))
 c=mix(c,rgb(0xbeb19b),clamp((-y-4.9-.6*sin(.37*x))/4.2))
 c=mix(c,rgb(0x51473b),.63*oval(x-21,y+1,4.6,8))
 return shade(c,-25*oval(x-19,y+8,6,5)-20*oval(x+17,y+7,6,6))
},(x,y)=>Math.PI+.28+.16*sin(x*.43)+.46*oval(x-11,y,6,9)-.36*oval(x+9,y-7,9,6),
 (x,y)=>(.41+.41*clamp((y+9)/14))*(1-.42*clamp((x-12)/7))*(1-.66*clamp((-x-14)/7)))
// Curved hindquarters, forelegs and hocks have their own shorter coat.
panel(184,0,72,88,(i,j)=>[(i-36)/4,(j-59)/3.7],(x,y)=>{
 let c=mix(rgb(0x6a6156),rgb(0x9c8c76),oval(x-.8,y+3,4,6))
 c=shade(c,13*oval(x+3,y+7,2,4)-23*oval(x+1,y+10,5,2)-21*oval(x-5,y+1,2,6))
 return mix(c,rgb(0x69594a),clamp((-y-8)/6))
},(x,y)=>-1.75+.16*x-.04*y,()=>.56)
panel(184,88,36,64,(i,j)=>[(i-18)/4,(j-53)/3.4],(x,y)=>
 shade(rgb(0x79634d),21*oval(x-1,y+8,1.25,6)-19*oval(x+2,y+6,1.5,6)-9*cos(y*.5)-16*oval(x,y+13,4,1.6)),
 ()=>-1.5,()=>.34)
// Head unwrapped from chin to brow. Fur flows away from the eye socket.
panel(0,110,138,138,(i,j)=>[(i-55)/6.25,(j-70)/6.4],(x,y)=>{
 const u=x-3.55,v=y-1.58-.23*u
 let c=mix(rgb(0x7d7162),rgb(0x433e39),.65*oval(x+4,y-5,7,7)+.5*oval(x-4,y-8,6,3))
 c=mix(c,rgb(0x917b63),.92*oval(x-9,y-3,4.2,5))
 c=mix(c,rgb(0xccbea7),.95*oval(x+.65,y+1.89-.26*x,3.75,1.73))
 c=mix(c,rgb(0x514941),.93*oval(x+2,y+4-.22*x,6,1.35))
 c=mix(c,rgb(0xe0d3b9),clamp((-y-4.7+.61*x)/2))
 c=mix(c,rgb(0x38332e),.9*oval(u,v,3.25,2.35))
 c=mix(c,rgb(0xe0d2b5),.98*oval(u+.2,v-1.94+.13*u,3.2,.91))
 c=mix(c,rgb(0x443832),.98*oval(u-1.88,v+1.44+.59*(u-2),.6,2.1))
 c=mix(c,rgb(0x393532),.72*oval(x-3,y-9,6,1.8))
 c=mix(c,rgb(0xb9ac97),.86*oval(x-7,y+1,2,.95))
 c=mix(c,rgb(0x443d36),.68*oval(x-3.8,y+1.22-.25*x,2.3,.8))
 c=mix(c,rgb(0xd0bfa0),.68*oval(x-3.3,y+2.35-.27*x,2.9,.86))
 return c
},(x,y)=>Math.PI+.32-.14*y-.51*oval(x-2,y-4,5,2), (x,y)=>.31+.39*clamp((6-x)/6),
 (c,x,y,k)=>{
  const u=x-3.55,v=y-1.58-.23*u
  const r=hypot(u*.90,v*.99)
  if(r>2.1)return c
  c=mix(c,rgb(0x231f1a),clamp((2.2-r)*1.6))
  if(r<1.86&&v<0)c=mix(c,rgb(0xb19773),.77)
  if(r<1.59||abs(v-.1)<.18&&abs(u)<2.04)c=rgb(0x181514)
  if(r<1.33&&v<.94)c=mix(rgb(0x322119),rgb(0x9e7448),clamp(.35-v*.57))
  if(hypot(u,v*1.11)<1.09)c=rgb(0x120f0d)
  if(hypot(u-.43,v-.48)<.32)c=rgb(0xfff5db)
  if(hypot(u+.6,v+.65)<.115)c=rgb(0x947652)
  return shade(c,k*7)
 })
// Ears, upper lip, nose, feet, tail.
panel(138,110,46,110,(i,j)=>[i-11,j/5.5],(u,y)=>{
 const x=abs(u>11?u-23:u)
 let c=u>11?rgb(0x61584d):mix(rgb(0x644338),rgb(0xa87564),.84*oval(x-3,y-11,2,7))
 c=mix(c,rgb(0xddcca7),.96*oval(x-6.6,y-10,1.8,9))
 c=mix(c,rgb(0x504537),clamp((x-7.5)/2))
 c=mix(c,rgb(0x52483d),clamp((5-y)/4))
 return mix(c,rgb(0x252426),clamp((y+.21*x-15.3)/1.5))
},()=>1.57,()=>.30)
panel(184,152,72,36,(i,j)=>[abs(i-36)/7,(j-18)/6],(x,y)=>
 mix(rgb(0xcabd9f),rgb(0x9e876d),clamp(y+.3)),()=>.12,()=>.2,
 (c,x,y,k)=>y< -1.35+.116*x||x<.15&&y<1.3?rgb(0x534237):y>-.75&&y<.91&&x>1&&k>.434?rgb(0x6d5a48):c)
panel(184,188,72,36,(i,j)=>[abs(i-36)/7,(j-18)/6],(x,y)=>
 mix(rgb(0x302320),rgb(0x765849),clamp(y+.32)),()=>0,()=>0,
 (c,x,y)=>hypot((x-1.08)*.73,y-.11-.31*(x-1.1))<.36?rgb(0x120f0c):c)
panel(138,220,46,36,(i,j)=>[(i-23)/5,(j-18)/3.6],(x,y)=>
 mix(rgb(0xc9bda4),rgb(0x393532),clamp(.67+y*.52)),()=>2.86,()=>.59)
panel(184,224,72,32,(i,j)=>[(i-9)/4.4,(j-16)/4.5],(x,y)=>
 mix(rgb(0x9c866b),rgb(0xb5a38b),clamp(x*.1)),()=>0,()=>.31,
 (c,x,y)=>shade(c,-54*clamp((x-10.5)*.6)-24*clamp(-y)-46*oval(x-11.5,abs(y)-1.15,2.3,.23)-32*oval(x-12,0,2.2,.25)))
atlas[65535]=63
const rows=Array.from({length:256},(_,y)=>"'"+Array.from(atlas.subarray(256*y,256*y+256),i=>code[i]).join('')+"'")
writeFileSync(new URL('../dist/hare-coat.js',import.meta.url),'// Baked by art/hare-coat.mjs. One palette index per texel.\nexport const palette=['+inks.map(n=>'0x'+n.toString(16)).join(',')+']\nexport const coat=\n'+rows.join('+\n')+'\n')
