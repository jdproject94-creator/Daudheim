// One field display for all loadouts. Only the pose index, never the player's
// loadout, selects a frame of the pre-rendered Watch Marks stencil.
import {plateInfo} from './stance-plate.js'
import {exposureLimit,foodRate,waterRate,sleepRate} from './thermal.js'

const {tops,feet,columns,h}=plateInfo
const bound=(x,cap=1)=>Math.min(cap,Math.max(0,x||0))
const last=tops.length-1
export const stanceFrame=p=>p.afloat>.55?0:Math.round(last*bound(p.stance))
export const fillLine=(i,hp,cap)=>tops[i]+(feet[i]-tops[i])*bound(hp/Math.max(1,cap))
// Critical damping follows the actual stance through interrupted toggles. The
// exact time solution gives the same settling time at 30 and 144 Hz.
export function followStance(state,p,now,reduced=false){
 const target=p.afloat>.55?0:bound(p.stance),dt=(now-state.time)*.001
 state.time=now
 if(reduced||!Number.isFinite(dt)||dt>.25||dt<0){
  state.value=target;state.rate=0
 }else{
  const err=state.value-target,u=state.rate+24*err,k=Math.exp(-24*dt)
  state.value=target+(err+dt*u)*k
  state.rate=(state.rate-24*dt*u)*k
 }
 return Math.round(last*bound(state.value))
}
export function thermalTitle(t){
 if(t?.frostbite)return 'FROSTBITE'
 if(t?.exhausted)return 'HEAT EXHAUSTION'
 const v=t?.value||0,a=Math.abs(v)
 if(a>=1)return v<0?'FROSTBITE RISK':'EXHAUSTION RISK'
 if(a>=.75)return v<0?'FREEZING':'OVERHEATING'
 if(a>=.25)return v<0?'COLD':'HOT'
 if(a>=.03)return v<0?'COOL':'WARM'
 return 'TEMPERATE'
}
const type={
 A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',F:'1f10101e101010',G:'0f10101311110f',H:'1111111f111111',I:'0e04040404040e',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',M:'111b1515111111',N:'11191915131311',O:'0e11111111110e',P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'11111111110a04',W:'1111111515150a',X:'11110a040a1111',Y:'11110a04040404',Z:'1f01020408101f',
 0:'0e11111319110e',1:'040c040404040e',2:'0e11010204081f',3:'1e01010e01011e',4:'02060a121f0202',5:'1f10101e01011e',6:'0e10101e11110e',7:'1f010102040808',8:'0e11110e11110e',9:'0e11110f01010e'
}
const icons={
 food:['#..#..#','#..#..#','#..#..#','#######','.#####.','..###..','...#...','..###..','..###..'],
 water:['...#...','..###..','..###..','.#####.','.#####.','#######','##.####','.##.##.','..###..'],
 rest:['..###....','.###...#.','###...###','###....#.','###......','####.....','.#####..#','..######.','...####..'],
 fire:['....#....','...##....','...###.#.','.#.#####.','####.####','###..####','##....###','.##.#.##.','..#####..'],
 snow:['.#..#..#.','..#.#.#..','#..###..#','.#######.','...###...','.#######.','#..###..#','..#.#.#..','.#..#..#.'],
 wind:['.....##.','......#.','#######.','........','########','........','######..','.....#..','....##..'],
 wet:['..#...#..','.###.###.','.###.###.','..#...#..','....#....','...###...','...###...','....#....'],
 shade:['....#....','...###...','..##.##..','.##...##.','##.....##','..#...#..','..#...#..','..#####..'],
 rise:['..#..','.###.','#...#'],fall:['#...#','.###.','..#..'],double:['#...#','##.##','.###.','..#..','.....','#...#','##.##','.###.','..#..'],
 pin:['..#..','.###.','#####','.###.','..#..'],
}
const D='#080b0b',G='#ccac6b',I='#fff0cc',L='#c3d998',B='#91d4ea',Y='#e6c27d',V='#cfbfdf',O='#ff9b57',R='#ff6241',E='#44453e'
// Each need has two bits. Only sustained changes in exposure affect the
// indicator. Baseline exertion and Fieldcraft already factor into all rates.
export const drainTier=(amount,rate)=>amount<=0?0:rate>=1.75?2:rate>=1.25?1:0
export function drainTracker(){
 const levels=[0,0,0],pending=[0,0,0],since=[0,0,0]
 let owner
 function step(i,value,rate,now){
  const next=drainTier(value,rate)
  if(next!==pending[i]){pending[i]=next;since[i]=now}
  if(value<=0||now-since[i]>=700)levels[i]=next
  return levels[i]
 }
 return (p,now)=>{
  if(owner!==p){owner=p;levels.fill(0);pending.fill(0)}
  const smoking=p.smokeUntil>p.elapsed
  return step(0,p.hunger,foodRate(p)*(smoking?.75:1),now) |
   step(1,p.thirst,waterRate(p),now)<<2 | (smoking&&!p.chainSmoke?3:step(2,p.sleep,sleepRate(p),now))<<4
 }
}
const needLabel=(key,n,tier)=>', '+key+' '+n+'%'+['',', draining faster',', draining rapidly',', smoking · rest recovery · slower hunger loss'][tier&3]

// Compile pixel runs once, including the dark keyline for bright terrain.
function stencil(rows,Path){
 const mask=new Path(),outline=new Path()
 rows.forEach((row,y)=>{
  for(const run of row.matchAll(/#+/g)){
   mask.rect(run.index,y,run[0].length,1)
   outline.rect(run.index-1,y-1,run[0].length+2,3)
  }
 })
 return {mask,outline}
}
export function paintVitals(c,plate,Path=Path2D){
 const glyphs={}
 for(const [k,rows] of Object.entries(icons))glyphs[k]=stencil(rows,Path)
 for(const [ch,bits] of Object.entries(type)){
  const rows=bits.match(/../g).map(pair=>parseInt(pair,16).toString(2).padStart(5,'0').replaceAll('1','#'))
  glyphs[ch]=stencil(rows,Path)
 }
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 function icon(key,x,y,color){
  const g=glyphs[key]
  c.setTransform(1,0,0,1,x,y)
  c.fillStyle=D;c.fill(g.outline)
  c.fillStyle=color;c.fill(g.mask)
  c.resetTransform()
 }
 function text(s,x,y,color){
  for(const ch of String(s)){
   if(ch!==' ')icon(ch,x,y,color)
   x+=6
  }
 }
 function actor(frame,p){
  const size=47,col=frame%columns*size,row=Math.floor(frame/columns)*size
  const stride=Math.ceil(tops.length/columns)*size
  const limit=hp=>Math.round(size*fillLine(frame,hp,p.baseHP||p.maxHP)/h)
  const split=limit(p.hp),held=limit(p.hp+(p.thermal?.locked||0))
  function slice(k,from,to){
   if(to>from)c.drawImage(plate,col,row+k*stride+from,size,to-from,3,13+from,size,to-from)
  }
  slice(0,0,split);slice(1,split,held);slice(2,held,size)
 }
 function thermal(t){
  const v=t?.value||0,cold=v<0,neutral=Math.abs(v)<.03
  const label=thermalTitle(t),color=neutral?I:cold?B:O
  const wet=t?.wet>.03,wind=t?.against>.025,shade=t?.shaded
  const count=Number(wet)+Number(!!shade)+Number(wind),severe=Math.abs(v)>=.75
  if(severe){
   for(let y=0;y<13;y++){
    const inset=Math.max(0,3-y,y-9)
    rect(inset,y,100-2*inset,1,'#080c0eef')
   }
   const long=label.length>=14
   if(!long)icon(cold?'snow':'fire',3,2,color)
   text(label,long?4:15,3,color)
   if(Math.abs(v)>=1&&!t.frostbite&&!t.exhausted){
    rect(3,11,94,1,E);rect(3,11,Math.round(94*bound(t.seconds/exposureLimit)),1,I)
   }
  }else{
   if(!neutral)icon(cold?'snow':'fire',45,18,color)
   text(label,neutral?45:57,19,color)
  }
  let x=severe?46:98-11*count
  const y=severe?18:6
  if(wet){icon('wet',x,y,B);x+=11}
  if(shade){icon('shade',x,y,L);x+=11}
  if(wind)icon('wind',x,y,I)
  if(severe&&count===1)text(wet?'WET':shade?'SHADE':'WIND',58,19,wet?B:shade?L:I)
  for(let i=0;i<11;i++){
   const x=46+i*4
   rect(x-1,30,5,4,D);rect(x,31,3,2,i<5?'#527285':i===5?G:'#9c5a3a')
  }
  icon('pin',65+Math.round(20*v),29,I)
 }
 function need(key,x,n,color,tier){
  const amount=bound(Math.ceil(n),100)
  icon(key,key==='rest'?x-1:x,38,amount<=20?R:color)
  if(amount<=20)text(amount,x+(amount<10?1:-2),50,R)
  else{
   rect(x-3,50,13,6,D)
   for(let i=0;i<4;i++){
    const width=Math.round(2*bound(amount/25-i))
    rect(x-2+3*i,51,2,4,E)
    if(width)rect(x-2+3*i,51,width,4,color)
   }
  }
  if((tier&3)===3)icon('rise',x+9,40,'#84e881')
  else if((tier&3)===2)icon('double',x+9,38,'#ff503d')
  else if(tier&1)icon('fall',x+9,40,'#ff913d')
 }
 return function paint(p,ready=true,frame=stanceFrame(p),drain=0){
  c.clearRect(0,0,100,63)
  const energy=bound(p.st/p.maxSt),color=p.drained||energy<.15?R:L
  const filled=energy?Math.max(1,Math.round(10*energy)):0
  for(let i=0;i<10;i++){
   const x=1+Math.max(0,2-i,i-7),y=55-i*4
   rect(x-1,y-1,7,5,D);rect(x,y,5,3,i<filled?color:E)
  }
  if(ready)actor(frame,p)
  thermal(p.thermal)
  need('food',47,p.hunger,Y,drain)
  need('water',65,p.thirst,B,drain>>2)
  need('rest',83,p.sleep,V,drain>>4)
 }
}

export function fieldVitals(canvas,portraitName,xpNext,invalidate=()=>{}){
 const plate=new Image(),paint=paintVitals(canvas.getContext('2d'),plate)
 const updateDrain=drainTracker()
 const stance={},reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)')
 let ready=false,dirty=true,owner,name,team,lastFrame,hp,limit,base,st,total,food,drink,sleep,level,xp,tired,swimming,temperature,marks,locked,progress,lastDrain
 const refresh=()=>{dirty=true;invalidate()}
 plate.onload=()=>{ready=true;refresh()}
 plate.src=new URL('watch-stance.png',import.meta.url).href
 return function update(p){
  const t=p.thermal,s=Math.ceil(p.st),f=Math.ceil(p.hunger),d=Math.ceil(p.thirst),r=Math.ceil(p.sleep)
  const now=performance.now()
  if(owner!==p.identity)stance.time=undefined
  const drain=updateDrain(p,now)
  const frame=followStance(stance,p,now,reduce?.matches)
  const v=t?.value||0,temp=Math.trunc(100*v),risk=Math.floor(t?.seconds||0)
  const bits=(t?.wet>.03?1:0)|(t?.shaded?2:0)|(t?.against>.025?4:0)|(t?.frostbite?8:0)|(t?.exhausted?16:0)
  if(!dirty&&lastDrain===drain&&swimming===(p.afloat>.55)&&frame===lastFrame&&hp===p.hp&&limit===p.maxHP&&base===p.baseHP&&
     st===s&&total===p.maxSt&&food===f&&drink===d&&sleep===r&&level===p.level&&xp===p.xp&&tired===p.drained&&
     owner===p.identity&&team===p.identity?.faction&&temperature===temp&&bits===marks&&progress===risk&&locked===t?.locked)return false
  if(owner!==p.identity||!name){owner=p.identity;name=portraitName(owner)}
  swimming=p.afloat>.55;lastFrame=frame;hp=p.hp;limit=p.maxHP;base=p.baseHP;st=s;total=p.maxSt;food=f;drink=d;sleep=r
  temperature=temp;progress=risk;marks=bits;locked=t?.locked
  level=p.level;xp=p.xp;tired=p.drained;team=p.identity?.faction
  dirty=false;lastDrain=drain
  const cap=xpNext(p)
  canvas.setAttribute('aria-label',name+', '+(team==='Draugr'?'Draugr':'Field Operative')+', level '+level+
   ', '+xp+' of '+cap+' XP, '+(swimming?'swimming':frame>=last/2?'crouching':'standing')+
   ', health '+Math.ceil(hp)+' of '+limit+', stamina '+s+' of '+total+
   needLabel('food',f,drain)+needLabel('water',d,drain>>2)+needLabel('rest',r,drain>>4)+', '+
   thermalTitle(t).toLowerCase()+(bits&1?', wet clothing':'')+(bits&2?', shaded':'')+(bits&4?', headwind':''))
  paint(p,ready,frame,drain)
  return true
 }
}
