import {torsoCut} from './m01-tailor.js'
import {sheet} from './operative-torso.js'

// Wrap the two cloth panels around the same hip, ribs and shoulders as
// the underlayer. The collar folds in around the neck without a rigid bib.
export function workShirt(kit,torso){
 const cloth=sheet('Work shirt')
 // height, half-width, front and back depths, atlas scanline
 const rows=torsoCut([
  [-27,189,142,144,125],[40,188,138,137,118],[83,180,132,129,112],
  [107,178,130,127,109],[131,181,136,131,105],[168,176,132,127,101],
  [207,173,128,125,96],[252,177,131,129,91],[331,191,142,135,82],
  [395,205,146,139,74],[461,212,136,131,65],[509,205,117,117,59],
  [552,182,103,106,55],[577,108,91,96,51],[603,88,82,83,46],
  [612,83,80,80,44],[610,59,62,61,42]
 ],[null,null,24,22,21,17,15,11,10,13,10,6,null,null,null,null,null])
 const rings=rows.map(([y,w,f,d],j)=>Array.from({length:16},(_,i)=>{
  const a=i*Math.PI/8,x=Math.sin(a),z=Math.cos(a)
  const slope=j===12?11:j===11?9:j===13?8:0
  const pleat=j>3&&j<9?3*Math.sin(i*9+j*2):0
  return [Math.round(w*x),Math.round(y-x*x*slope+pleat),Math.round((z>0?f:d)*z)]
 }))
 for(let j=1;j<rows.length;j++)for(let i=-4;i<12;i++){
  const a=(i+16)%16,b=(a+1)%16
  const x=i<4?4+(i+4)*7:66+(i-4)*7
  cloth.face(rings[j-1][a],rings[j-1][b],rings[j][b],rings[j][a],
   x,rows[j][4],x+7,rows[j-1][4],j===16?.48:i<4?1:.87)
 }
 cloth.sew(kit,torso)
}

// The clerk's ID, breast pockets, rolled seams and belt live on the
// textile atlas so the badge follows the chest during every lean.
export function paintWorkShirt({pixel,rect,line},cloth,team,tone){
 const office=team===9
 const base=office?0x435860:cloth
 const c=n=>tone(base,n),black=c(.24),ink=c(.43),lit=c(1.55),edge=c(1.96)
 const grain=(x,y)=>((x*373+y*97+((x>>1)*(y>>1)*13))%19)/19
 function clothPanel(u,v,w,h){
  for(let y=v;y<v+h;y++)for(let x=u;x<u+w;x++){
   const rough=grain(x>>1,y>>1)*.29+grain(x,y)*.17
   const fold=Math.sin((x-u)*.4+Math.sin(y*.25)*.85)*.106
   pixel(x,y,c(.75+rough+fold))
  }
 }
 clothPanel(2,40,123,87)
 clothPanel(144,200,64,56)
 for(const left of [145,177]){
  line(left+2,201,left+2,254,ink);line(left+3,204,left+3,247,lit)
  for(const [x,y,d] of [[7,220,3],[14,224,-2],[4,233,-4],[8,241,2]]){
   line(left+x,y,left+x+11,y+d,ink)
   line(left+x,y-1,left+x+9,y+d-1,lit)
  }
 }
 rect(177,244,31,11,ink);rect(177,245,31,8,c(.84))
 line(177,245,207,245,lit);line(177,251,207,251,black)
 rect(187,247,3,3,black);pixel(188,247,0x9d8b66)
 for(const x of [4,60,66,122])rect(x-1,46,2,70,ink)
 for(const cx of [32,94]){
  for(const s of [-1,1]){
   const stroke=(x,y,u,v,k)=>line(cx+s*x,y,cx+s*u,v,k)
   for(const [x,y,a,b] of [[26,60,17,68],[26,67,20,71],[27,84,16,90],[25,94,10,99],[6,102,18,99]]){
    stroke(x,y,a,b,ink);stroke(x,y-1,a,b-1,lit)
   }
   stroke(8,51,21,58,black);stroke(8,52,21,59,lit)
  }
  rect(cx-28,42,57,9,ink)
  rect(cx-27,45,55,4,c(.9))
  line(cx-23,45,cx+23,45,lit)
  rect(cx-28,105,57,9,black)
  rect(cx-28,106,57,6,0x3e3027)
  line(cx-28,106,cx+28,106,0x745d47)
  for(const x of [-18,-10,9,17]){
   rect(cx+x,104,3,11,ink);rect(cx+x,105,2,8,lit)
  }
 }
 rect(28,105,8,8,0x897758);rect(29,106,6,6,0x292423);rect(31,108,4,2,0xb1a07c)
 rect(30,54,4,51,ink);rect(31,56,2,49,c(.86))
 for(let y=63;y<105;y+=8){
  rect(31,y,2,2,black);pixel(31,y,0xb6a283)
 }
 for(const s of [-1,1]){
  for(let j=0;j<14;j++){
   const u=32+s*(3+Math.round(j*.51))
   line(u,51+j,u-s*(10-Math.floor(j*.73)),51+j,j===13?ink:c(.58+j*.04))
   pixel(u,51+j,lit)
  }
  const x=s<0?15:37
  rect(x,70,12,16,ink);rect(x+1,71,10,13,c(.88))
  rect(x,70,12,5,c(1.21));rect(x,75,12,1,black)
  line(x+1,70,x+10,70,edge);pixel(x+5,73,black)
 }
 if(office){
  rect(34,68,11,15,0x182227);rect(35,69,9,12,0xc7bfa9)
  rect(35,69,9,3,0x477078);rect(36,73,3,5,0x354651)
  rect(37,74,1,2,0xbc9d82)
  for(let y=73;y<80;y+=2)rect(40,y,3,1,0x534638)
 }
}
