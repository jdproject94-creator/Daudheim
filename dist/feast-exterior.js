// The long axis of the Hall follows the ridge. Twelve standing seams land
// on the actual metal folds. Run-off continues across the transverse laps.
import {rng} from './sector.js'

export function hallRoof(g,w,h){
 const r=rng(45613),pick=n=>Math.floor(r()*n),pitch=w/12
 const fill=(c,x,y,a,b)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),a,b)}
 const grey=['#535450','#55534d','#484c49','#4c504c','#514f48','#46504d']
 for(let j=0;j<12;j++){
  const x=Math.round(j*pitch),end=Math.round((j+1)*pitch),span=end-x
  fill(grey[pick(grey.length)],x,0,span,h)
  for(let i=0;i<190;i++){
   const xx=x+pick(span),y=pick(h),n=3+pick(50)
   fill(i%3?'#211c1d1b':'#ceaa7b15',xx,y,1+pick(3),n)
   if(i%8===0)fill('#7960453b',xx,y,2,pick(15))
  }
  // Overlap the upper sheet over the lower one. Leave the valleys
  // largely bare, with isolated scale under a few failing folds.
  for(let y=53+13*(j%2);y<h;y+=69){
   fill('#1c1c1ec0',x,y,span,2);fill('#c49769a2',x,y-1,span,1)
   fill('#17141a33',x,y+2,span,3)
   for(let k=0;k<6;k++){
    const xx=x+2+pick(span-4)
    fill('#4e291fcc',xx,y-1,1+pick(4),2);fill('#ae61303f',xx,y+1,1,pick(26))
   }
  }
  fill('#20191bb0',x,0,3,h);fill('#1f1e1b55',x+3,0,2,h)
  fill('#9f8972a6',end-2,0,1,h)
  for(let k=0;k<28;k++){
   const xx=r()<.5?x+1:end-3,y=pick(h)
   fill('#823e29a8',xx,y,1+pick(3),2+pick(8))
   fill('#cd845c68',xx+1,y,1,pick(17))
  }
 }
 for(let i=0;i<6200;i++)fill(i%4?'#1716184c':'#e8c18f40',pick(w),pick(h),1,1+pick(2))
 for(let i=0;i<16;i++){
  fill('rgba(24,19,20,'+.48*(1-i/16)**2+')',0,h-1-i,w,1)
  fill('rgba(19,17,15,'+.39*(1-i/16)**2+')',0,i,w,1)
 }
}

// Double-sided trade board. Repeat the split brow on the existing door die
// in a different cut, with flaring tusks and ears inside a red iron octagon.
export function hallMark(g){
 const ink='#191a19',ivory='#ebce96',brass='#b17c46',red='#783326'
 const poly=(c,...pts)=>{
  g.fillStyle=c;g.beginPath();g.moveTo(pts[0],pts[1])
  for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1])
  g.closePath();g.fill()
 }
 const oct=(c,i,k)=>poly(c,i+k,i,128-i-k,i,128-i,i+k,128-i,128-i-k,128-i-k,128-i,i+k,128-i,i,128-i-k,i,i+k)
 g.save();g.scale(1,125/128)
 for(const [c,i,k] of [[brass,3,5],[ink,5,5],['#233734',7,6],['#ad7947',10,26],[ink,12,25],[red,14,24],['#53261f',19,21]])oct(c,i,k)
 for(const side of [-1,1]){
  g.save()
  if(side<0){g.translate(128,0);g.scale(-1,1)}
  poly(ink,65,17,59,21,56,18,45,28,41,26,36,35,13,27,20,50,31,55,22,69,28,69,24,79,40,91,49,102,65,113)
  poly(brass,60,24,48,35,43,33,45,40,20,32,26,48,40,53,31,65,39,62,38,72,52,77,59,69)
  poly(ivory,59,29,46,42,22,34,36,46,42,50,55,54)
  poly(ink,30,47,25,38,42,48,45,51,55,55,58,64,39,55)
  poly('#f1aa55',40,54,53,58,51,61,46,60)
  poly(ivory,61,39,55,59,61,74)
  poly(ink,53,93,39,89,25,80,18,67,18,51,30,64,42,75,55,76)
  poly('#f7e3ae',53,88,40,85,27,76,22,66,21,57,32,70,44,78,54,76)
  poly(brass,52,87,40,84,30,77,42,81,51,80)
  poly(ink,65,70,55,70,49,80,52,92,65,98)
  poly(ivory,65,74,55,75,52,83,56,90,65,91)
  poly(ink,60,79,55,80,58,87,61,86)
  poly(brass,64,97,51,93,63,105)
  for(const y of [11,117]){
   g.fillStyle=ink;g.fillRect(8,y-2,6,6)
   g.fillStyle=brass;g.fillRect(9,y-2,4,4)
   g.fillStyle=ivory;g.fillRect(9,y-2,3,1)
  }
  g.restore()
 }
 const r=rng(182)
 for(let k=0;k<1400;k++){
  g.fillStyle=k%4?'#2015124d':'#edc08e59'
  g.fillRect(r()*128|0,r()*128|0,k%23?1:5,1)
 }
 for(let y of [42,85]){
  g.fillStyle='#1515188f';g.fillRect(0,y,128,1)
  g.fillStyle='#ffdfac64';g.fillRect(1,y+1,126,1)
 }
 g.restore()
}
