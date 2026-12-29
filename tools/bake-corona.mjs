// Bake the eclipse streamers in linear light. R: broad plumes, G: thinner
// curved threads, B: diffuse light along their roots. No disc in the plate.
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const size=384,data=Buffer.alloc(size*size*3)
const {sin,cos,exp,atan2,hypot,PI}=Math
let seed=2074
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const fans=[[-.30,1],[-.66,.53],[-1.64,.3],[-2.22,.65],[-2.94,.38],[2.68,.97],[2.30,.57],[1.52,.42],[.95,.53],[.22,.36]]
const threads=[]
for(const [angle,power] of fans){
 for(let j=0;j<21;j++){
  const a=angle+(rand()+rand()-1)*.43
  threads.push([a,.009+rand()**2*.043,(rand()-.5)*.036,.27+rand()*.84,power*(.3+rand()*.7)])
 }
}
for(let y=0,i=0;y<size;y++)for(let x=0;x<size;x++,i+=3){
 const u=(x+.5)*10/size-5,v=5-(y+.5)*10/size
 const radius=hypot(u,v),d=Math.max(0,radius-1),a=atan2(v,u)
 if(radius>5||radius<.72)continue
 const b=a+.055*d*sin(2*a+.8)+.022*d*cos(7*a)
 let fan=0,silk=0
 for(const [angle,p] of fans)fan+=p*exp(45*(cos(b-angle)-1)-d/(.32+1.52*p))
 for(const [angle,w,bend,len,p] of threads){
  let q=b-angle+d*bend
  if(q>PI)q-=2*PI
  if(q<-PI)q+=2*PI
  if(Math.abs(q)<w*3)silk+=p*exp(-.5*(q/w)**2-d/(len*1.55))
 }
 const edge=Math.min(1,5-radius)
 data[i]=255*edge*Math.min(1,fan)
 data[i+1]=255*edge*(1-exp(-silk))
 data[i+2]=255*edge*exp(-2.7*d)*(.65+.25*cos(2*a+.9)+.1*sin(9*a))
}
execFileSync('convert',['-size',size+'x'+size,'-depth','8','rgb:-','-strip','PNG24:'+fileURLToPath(new URL('../dist/corona.png',import.meta.url))],{input:data})
