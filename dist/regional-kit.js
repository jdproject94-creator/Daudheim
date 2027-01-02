import {labPlate} from './mimir-mark.js'
import {watchWorks} from './watch-works.js'
import {tradeDetail} from './trade-detail.js'
import {six,spur} from './survey-wrecks.js'
import {drowned,buried,flue,wallEnd} from './ruined-houses.js'
// Outside the Tor. These panels use the expedition atlas, collision list and
// cached prop batches. The new plates occupy the last ten free atlas tiles.
export function fieldPaint({tile,panel,pixel,word,R}){
 for(const [id,cap,sub,colour] of [
  ['ice-core','MIMIR','KERN / 06',0x314855],['steam','MIMIR','THERM / 03',0x703f30],
  ['lot','TROSS','FREIGHT / 8',0x514431],['pit','GRAT','SEIL / 02',0x394242]
 ])tile(id,colour,()=>{
  panel(6,4,116,1,0xd9cd9e);panel(6,59,116,1,0xd9cd9e)
  if(cap==='MIMIR')labPlate(pixel,word,cap,sub,0xe3dec0,0xcabf9e,0xf6b257)
  else{word(cap,11,0xe3dec0,4);word(sub,40,0xcabf9e)}
 })
 tile('masonry',0xbcbeb1,()=>{
  for(let y=0;y<64;y+=16){
   panel(0,y,128,2,0x737770);panel(0,y+2,128,1,0xe8e9d9)
   for(let x=y%32?0:16;x<128;x+=32){
    panel(x,y+2,2,14,0x747973)
    for(let k=0;k<17;k++){
     const u=x+Math.floor(R()*26),v=y+Math.floor(R()*13)+2
     panel(Math.min(123,u),v,4,1,k%3?0xa1a391:0xd0cdbd)
    }
   }
  }
 })
 tile('lichen',0xb2b3a6,()=>{
  for(let i=0;i<500;i++){
   const x=Math.floor(121*R()),y=Math.floor(R()*61)
   if(y<27+14*Math.sin(x*.08)+14*R())panel(x,y,6,3,[0x788563,0xa1a774,0xb2bb8e][i%3])
  }
 })
 tile('planks',0xc3b59d,()=>{
  for(let j=0;j<8;j++){
   panel(0,j*8,128,1,0x5d5048);panel(0,j*8+1,128,1,0xe6dac3)
   for(let i=0;i<10;i++)panel(Math.floor(108*R()),j*8+2+Math.floor(R()*6),Math.floor(6+R()*14),1,i%4?0x938977:0xd3caa9)
  }
 })
 tile('ice-crust',0xb9c8cb,()=>{
  for(let i=0;i<13;i++){
   let x=Math.floor(83*R())+16
   for(let y=0;y<62;y++){
    if(y%3===0)x+=Math.floor(R()*5)-2
    if(x>0&&x<127){pixel(x,y,0x819a9d);pixel(x+1,y,0xd3e1db)}
   }
  }
 })
 tile('cedar',0x9d8d82,()=>{
  for(let x=0;x<128;x+=8){
   panel(x,0,1,64,0x4d4139)
   for(let i=0;i<8;i++)panel(x+Math.floor(R()*6)+1,Math.floor(R()*50),1,14,i%2?0x65584d:0xbeb3a3)
  }
 })
 tile('slates',0x9d9f9c,()=>{
  for(let y=0;y<64;y+=8){
   panel(0,y,128,2,0x575954)
   for(let x=y%16?3:0;x<128;x+=12)panel(x,y,1,8,0x646765)
   panel(0,y+7,128,1,0xc6c7c3)
  }
 })
}

// Construction axes match the tent and shelter kit. Positive Z faces the
// approach. Small props occupy only the back apron of a playable space.
export function fieldAssembly(kind,kit){
 if(kind.startsWith('watch/'))return watchWorks(kind,kit)
 if(kind.startsWith('trader/'))return tradeDetail(kind.slice(7),kit)
 if(kind==='snowGauge')return six(kit)
 if(kind==='spurHoist')return spur(kit)
 const {at,box,slab,quad,front,tag,wall,pot,run,hose}=kit
 const {PI,sin,cos}=Math,Q=PI/2
 const iron=0x444848,steel=0x93958b,coal=0x292d2c,tar=0x29231f,rope=0x9d8868,copper=0x965331,
  bronze=0x54776b,ochre=0xbe8f47,slate=0x747c7a,bone=0xd5c8a8,stone=0x989888,wood=0x93714d,
  plank=0x665240,ice=0xb5cbd1,rime=0xcbd4d0,blue=0x3e6168,lichen=0x737651,brick=0x9d6044
 const both=[-1,1]
 function pier(x,z,w,h,d,c=stone,m='masonry',y=0){
  box(c,x,y+h/2,z,w,h,d,m);wall(x,y,z,w,h,d,m)
 }
 function sluice(cx){
  // Lifted stop boards leave the drowned orchard channel navigable. Scars
  // in the pilasters show the former waterline on either side of the weir.
  const z=1.36
  for(const s of both){
   const x=cx+s*3.04
   box(tar,x,1.77,z,.28,4.89,.28,'cedar')
   box(iron,x,4.34,z,.41,.62,.48)
   wall(x,-.68,z,.28,5.33,.48)
   for(const y of [.31,1.18,2.14,3.77])box(bronze,x,y,z,.32,.105,.32)
   box(coal,x-s*.2,1.36,z+.16,.13,2.74,.1)
   for(let i=0;i<11;i++)box(i%5?bone:ochre,x-s*.2,.2+.22*i,z+.22,i%5?.08:.15,.049,.025)
   run(iron,[cx+s*2.12,3.58,z],[cx+s*2.12,4.75,z],.05)
   run(tar,[cx+s*2.12,2.39,z+.13],[cx+s*2.12,3.57,z+.13],.084)
  }
  box(wood,cx,4.58,z,6.62,.36,.41,'planks')
  run(iron,[cx-3.51,4.86,z],[cx+3.51,4.86,z],.115,.115,6,true)
  for(const s of both)run(copper,[cx+s*1.87,4.86,z],[cx+s*2.39,4.86,z],.24,.24,8,true)
  for(let i=0;i<4;i++)box(i%2?0x5a5042:0x706045,cx,2.54+i*.29,z,5.84,.283,.22,'planks')
  wall(cx,2.39,z,5.84,1.17,.22)
  wall(cx,4.4,z,6.62,.66,.41)
  run(tar,[cx-2.01,2.58,z+.13],[cx+2.01,3.39,z+.13],.079)
 }
 function arch(count,live){
  // Each voussoir has a tapered intrados. A collapse interrupts the trough
  // at the third span. Preserve the passage between the submerged piers.
  const stride=7.8,r=3.02,R=stride/2,bottom=live?-3.1:-.2,spring=live?4:2.25
  for(let i=0;i<=count;i++){
   const x=(i-count/2)*stride,h=spring-bottom
   pier(x,0,1.76,h,2.16,stone,'masonry',bottom)
   box(0x9b9e8d,x,spring,0,2.15,.48,2.62,'lichen')
   box(0x5d6551,x,live?.16:.27,0,1.92,.56,2.34,'lichen')
   if(live){
    box(0x485249,x,.67,0,1.79,.16,2.19,'lichen')
    box(0x7f8064,x,.781,0,1.8,.055,2.2,'masonry')
    if(i===1)sluice(x+R)
   }
   if(i===count)break
   const cx=x+stride/2,broken=live&&i===2
   const pt=(j,r,z)=>[cx-r*cos(j*PI/11),spring+r*sin(j*PI/11),z]
   for(let j=0;j<11;j++){
    if(broken&&j>=2&&j<10)continue
    const c=[0x8a9083,0x9ea092,0x81877e,0x939789][(j+i)%4]
    for(const s of both){
     const z=s*1.05
     quad(c,[pt(j,r,z),pt(j+1,r,z),pt(j+1,R,z),pt(j,R,z)],'lichen')
     if(!broken){
      quad(0x939785,[pt(j,R,z),pt(j+1,R,z),[pt(j+1,R,z)[0],spring+3.93,z],[pt(j,R,z)[0],spring+3.93,z]],'masonry')
     }
    }
    for(const k of [r,R])quad(k===r?slate:c,[pt(j,k,-1.05),pt(j+1,k,-1.05),pt(j+1,k,1.05),pt(j,k,1.05)],'lichen')
    if(broken)for(const k of [j,j+1])if(k===2||k===10)quad(c,[pt(k,r,-1.05),pt(k,r,1.05),pt(k,R,1.05),pt(k,R,-1.05)])
   }
   if(broken)continue
   for(const side of both){
    if(side<0?i===0||live&&i===3:i===count-1||live&&i===1){
     const end=cx+side*R
     quad(stone,[[end,spring,-1.05],[end,spring,1.05],[end,spring+3.93,1.05],[end,spring+3.93,-1.05]],'masonry')
    }
   }
   const y=spring+4.05
   box(0x676e62,cx,y,0,stride,.32,2.41,'lichen')
   box(0x3e574f,cx,y+.23,0,stride,.15,1.65)
   for(const s of both){
    for(let j=0;j<3;j++)box(stone,cx+(j-1)*2.6,y+.46,s*1.02,2.59,.59,.46,'masonry')
    box(0x889777,cx,y+.77,1.02*s,stride,.15,.57,'lichen')
    for(let k=0;k<8;k++){
     const u=cx-3.2+.86*k,len=.42+1.18*(1+sin(k*2.4+i*4.7))
     quad(k%2?0x5c6b45:0x404f36,[[u-.18,y+.81,1.31*s],[u+.22,y+.81,1.31*s],[u+.11,y-len,1.26*s],[u-.07,y-len*.83,1.25*s]],'lichen')
    }
   }
  }
 }
 function siltShed(){
  const w=2.57,d=2.74,h=.74,rise=1.87,cap=h+rise
  pier(0,0,w*2,h+.23,2*d,0x625952,'masonry',-.23)
  for(const s of both){
   const z=s*d
   quad(0x8b7969,[[-w,h,z],[w,h,z],[0,cap,z]],'cedar')
   box(tar,0,h,z,2*w+.26,.18,.21)
   box(tar,0,cap-.74*rise,z,.21,rise*.52,.25)
   box(coal,0,h+rise*.48,z+.036*s,.82,1.03,.12)
   for(const t of both){
    box(plank,t*.48,h+rise*.48,z+.083*s,.1,1.19,.14)
    run(tar,[0,cap+.02,z],[t*(w+.24),h-.14,z],.139,.115,5,true)
    box(plank,0,h+rise*.48+t*.54,z+.089*s,1.16,.085,.15)
   }
   for(let j=0;j<6;j++){
    const a=(j-3)*(d+.34)/3,b=a+(d+.34)/3+.002,tip=s*(w+.33)
    quad(0x6c6764,[[0,cap+.035,a],[0,cap+.035,b],[tip,h-.185,b],[tip,h-.185,a]],'slates')
    run(tar,[0,cap-.08,a],[tip,h-.31,a],.09,.072,5)
   }
   box(0x655f5b,s*(w+.23),h-.21,0,.21,.25,d*2+.84,'planks')
   box(tar,s*(w-.083),h/2,0,.224,h,.186)
  }
  box(0x413830,0,cap+.087,0,.24,.18,2*d+.93,'planks')
  box(brick,1.65,cap-.09,-1.64,.72,2.71,.69,'masonry')
  box(slate,1.65,cap+1.19,-1.64,.85,.21,.82)
  box(tar,1.65,cap+1.304,-1.64,.52,.028,.54)
  for(const s of both){
   const z=s*(d+.09),bias=s>0?.91:.52
   const edge=i=>bias*(.55+.27*sin(1.38*i)+.23*cos(i*.83))*.79
   for(let j=0;j<6;j++){
    const a=(j/3-1)*w,b=a+w/3
    quad(j%2?0x726359:0x64564f,[[a,-.18,z],[b,-.18,z],[b,edge(j+1),z],[a,edge(j),z]],'masonry')
   }
  }
 }
 function orchard(){
  run(plank,[0,-.4,0],[.12,1.22,-.09],.265,.173,7)
  wall(0,0,0,.49,1.91,.51)
  for(let i=0;i<6;i++){
   const x=1.33*cos(2.39*i),z=1.28*sin(2.39*i),y=1.92+i*.208
   run(wood,[.12,1.15,-.09],[x,y,z],.135,.063,5)
   run(plank,[x*.77,y-.18,z*.77],[x*1.26,y+.25,z*1.24],.074,.032,5)
   // Foliage has a dark skirting and paler top planes.
   run(i%2?0x4e6137:0x5d6a3e,[x,y-.17,z],[x,y+.17,z],.41,1.044,6)
   run(i%2?0x849152:0x77864c,[x,y+.17,z],[x*.85,y+.85,z*.85],1.044,.34,6,true)
   for(const s of both)pot(i%2?0x92512a:0xa87e35,x+s*.327,y-.27,z+.186*s,.153,.092,.059,5)
  }
 }
 function cairn(){
  for(let i=0;i<7;i++){
   const w=1.17-i*.107,x=.13*sin(i*3.52),z=.106*cos(i*2.8)
   run([0x818581,0x737b75,0x676e69][i%3],[x,i*.395-.05,z],[x+.053,i*.395+.37,z-.036],w,w*.88,6,true)
  }
  wall(0,0,0,1.92,1.76,1.84)
  for(const i of both)run(ochre,[.1,2.63,.032],[.1+i*.11,3.38,.07],.036,.024,5)
  hose(0x994b36,.044,[.19,3.31,.07],[.36,3.24,.14],[.72,3.29,.14],[1.03,3.12,.21])
 }
 function corer(hot){
  const colour=hot?copper:blue,metal=hot?0x83593f:steel
  slab(iron,0,.21,0,2.42,.45,1.71,.12);wall(0,0,0,2.44,.49,1.72)
  for(const s of both){
   for(const z of [-.644,.644]){
    run(metal,[s,.397,z],[s*.39,6.2,z*.55],.093,.056,5)
    for(let j=0;j<4;j++){
     const a=j*1.43+.43,b=a+1.43
     if(j%2===0)run(iron,[s*(1.05-.106*a),a,z*(1-.08*a)],[-s*(1.05-.106*b),b,z*(1-.08*b)],.042,.042,5)
    }
   }
   for(let j=0;j<5;j++){
    const y=.58+j*1.37
    box(metal,s*(1.05-.106*y),y,0,.132,.09,1.37-.1*y)
   }
   wall(s*.885,.395,0,.29,2.49,1.34)
  }
  box(iron,0,6.237,0,1.31,.321,.99)
  front(0,6.244,.503,1.15,.19,0xffffff,'hazard')
  pot(coal,0,.37,0,5.72,.157)
  pot(colour,0,3.75,0,1.35,.269)
  for(const y of [.48,2.2,3.79,5.03])pot(iron,0,y,0,.13,.325)
  box(colour,.72,1.13,.609,.78,1.31,.602)
  tag(hot?'steam':'ice-core',.72,1.494,.916,.63,.32)
  tag('vent',.72,.901,.916,.59,.48)
  wall(.72,.445,.59,.78,1.34,.62)
  hose(coal,.077,[.77,1.69,.5],[.644,2.33,.53],[.19,2.66,.19],[0,2.46,.09])
  if(!hot){
   box(rime,0,6.427,0,1.44,.13,1.09,'ice-crust')
   for(let i=0;i<7;i++)run(ice,[-.58+.18*i,6.38,.51],[-.58+.18*i,5.84+.24*sin(i*2.42),.51],.055,.004,4)
  }
 }
 function condenser(){
  // A steam separator with a drain line, pressure guards and two test ports.
  for(const s of both){
   const x=s*.81
   pot(iron,x,-.16,0,.52,.68,.61)
   pot(0x814832,x,.33,0,2.81,.59)
   pot(steel,x,3.14,0,.424,.59,.229)
   for(const y of [.48,1.96,3.09])pot(coal,x,y,0,.087,.628)
   pot(iron,x,3.52,0,1.31,.144)
   pot(tar,x,4.65,0,.09,.223)
   pot(copper,x,4.88,0,.154,.38,.096)
   for(const t of both)run(steel,[x+t*.15,4.72,0],[x+t*.15,4.91,0],.019)
   hose(steel,.083,[x,.94,.41],[x,.94,.77],[x,1.45,.77])
   run(coal,[x,1.45,.73],[x,1.45,.88],.173,.173,7,true)
   run(bone,[x,1.45,.889],[x,1.45,.898],.125,.125,7,true)
   run(tar,[x,1.45,.909],[x+.065,1.53,.909],.013)
   wall(x,0,0,1.27,3.41,1.29)
  }
  hose(copper,.138,[-.81,2.59,.54],[-.81,2.59,.83],[.81,2.59,.83],[.81,2.59,.54])
  box(iron,0,2.84,.673,1.26,.59,.132)
  tag('steam',0,2.84,.744,1.13,.52)
 }
 function frost(){
  slab(0x647e85,0,.48,0,3.2,1.24,1.45,.41,'ice-crust')
  // The ice has advanced over one end of the sampler, past the old snow stake.
  for(let i=0;i<5;i++){
   const x=i*.51-1.13
   run(i%2?rime:ice,[x,.68,0],[x-.27,1.47+.58*cos(i*1.7),.03],.55,.23,5,true)
  }
  box(ochre,-.49,1.63,.47,.146,3.31,.092)
  for(let i=0;i<9;i++)box(i%2?coal:bone,-.49,1.78+i*.154,.523,.153,.151,.008)
  slab(blue,.44,1.29,.515,.95,.58,.384,.052)
  tag('ice-core',.44,1.31,.712,.79,.39)
  wall(0,0,0,3.17,1.41,1.45)
 }
 function winch(){
  for(const s of both){
   pier(s*.86,0,.21,2.4,.24,plank,'cedar')
   run(wood,[s*1.43,-.13,0],[s*.86,1.48,0],.104,.105,5)
   run(steel,[s*.64,.96,0],[s*.76,.96,0],.45,.45,8,true)
  }
  run(iron,[-1.09,.96,0],[1.24,.96,0],.093,.093,7,true)
  run(rope,[-.64,.96,0],[.64,.96,0],.31,.31,10,true)
  for(let i=0;i<12;i++)run(plank,[-.62+.111*i,.96,0],[-.595+.111*i,.96,0],.317,.317,9,true)
  hose(iron,.044,[1.2,.96,0],[1.2,.48,.18],[1.54,.48,.18])
  box(wood,0,2.35,0,2.46,.23,.265,'planks')
  slab(tar,0,2.32,.15,.89,.47,.044,.04)
  tag('pit',0,2.32,.176,.79,.39)
  wall(0,.58,0,1.63,.81,.72)
  hose(rope,.043,[.34,1.05,.3],[.2,.46,1.02],[-.37,.037,1.34],[-.88,.023,1.61])
  for(let i=0;i<4;i++)run(i%2?wood:bone,[-.88,.023,1.61],[-1.04-.16*sin(i),.03+.044*(i%2),1.52+.136*i],.022,.007,4)
 }
 function scale(){
  // A roadside transfer stall. Warped tarpaulin, hanging pan balance and
  // colour-coded boxes of weighed grain. The front counter faces the fire.
  for(const s of both){
   pier(1.46*s,0,.142,2.76,.147,plank,'cedar')
   run(wood,[1.46*s,2.16,0],[.963*s,2.74,0],.071)
   run(wood,[1.46*s,2.6,-.94],[1.46*s,2.78,1.16],.063)
  }
  for(let i=0;i<4;i++){
   const z=-1+i*.55,y=2.68+i*.052
   for(const s of both)quad(i%2?0x807953:0x776d46,[[1.72*s,y,z],[0,y-.136,z],[0,y-.086,z+.55],[1.72*s,y+.052,z+.55]],'web')
  }
  box(wood,0,2.5,0,3.03,.166,.17,'planks')
  slab(tar,0,2.48,.097,1.06,.565,.046,.065)
  tag('lot',0,2.48,.124,.96,.48)
  for(const x of [-1.04,1.04])box(plank,x,.47,0,.18,.94,.797,'cedar')
  box(wood,0,.94,0,2.73,.134,.914,'planks');wall(0,0,0,2.68,1,.89)
  hose(iron,.019,[.74,2.46,.1],[.74,1.62,.092])
  run(steel,[.37,1.66,.09],[1.11,1.58,.09],.017)
  for(const s of both){
   const x=.74+s*.32,y=1.29-.039*s
   pot(copper,x,y,.09,.055,.124,.174)
   for(const k of both)run(iron,[x,1.62-.036*s,.09],[x+.148*k,y+.03,.09],.009)
  }
  for(let i=0;i<4;i++){
   const x=-.97+.277*i
   slab(i%2?ochre:bronze,x,1.143,.146,.243,.266,.331,.035,'web')
   box(coal,x,1.143,.146,.047,.284,.341)
  }
  for(let j=0;j<3;j++)box(j===2?0x957240:wood,-.6,.184+.32*j,0,1.09,.301,.63,'planks')
 }
 function screen(mode){
  const snow=mode==='snow',dry=mode==='dry'
  for(const s of both){
   pier(s*1.41,0,.167,1.91,.176,wood,'cedar')
   run(wood,[s*1.41,.02,-.68],[s*1.41,1.38,-.034],.076)
  }
  for(const i of [0,1,2,3]){
   box(i%2?0x6a5d48:0x70624d,0,.29+.396*i,0,3.42,.311,.107,'planks')
  }
  wall(0,.12,0,3.42,1.53,.142)
  if(snow){
   box(ice,0,1.676,0,3.47,.118,.17,'ice-crust')
   for(let i=0;i<9;i++)run(rime,[-1.16+i*.29,1.64,.082],[-1.16+i*.29,1.44+.093*cos(i*2.57),.096],.034,.003,4)
  }else if(dry){
   front(0,.95,.058,2.61,1.07,0x5c4b3c,'web')
   for(const s of both)box(tar,.98*s,.95,.08,.09,1.34,.059)
  }else{
   for(let i=0;i<3;i++)run(wood,[-1.44,.22+i*.326,.32],[1.26+i*.14,.22+i*.326,.32],.171,.168,7,true)
  }
 }
 function broken(){
  pier(-1.04,0,1.13,2.76,1.13,stone)
  pier(1.37,0,.86,1.21,1,0x8b8879)
  pier(.057,0,1.14,.81,1.02,slate)
  box(lichen,-1.04,2.77,0,1.46,.26,1.36,'lichen')
  box(lichen,1.34,1.16,0,1.06,.196,1.188,'lichen')
  run(0x4c583d,[-1.56,2.85,.631],[-1.43,1.56,.62],.139,.043,5)
 }
 function memorial(){
  for(const s of both){
   pier(1.82*s,0,.57,3.71,.626,0x847769)
   box(0x5c5541,1.82*s,3.72,0,.72,.23,.77,'lichen')
   run(copper,[1.82*s,3.62,0],[1.82*s,4.79,0],.109,.011,5)
  }
  box(wood,0,3.24,0,4.37,.28,.291,'planks')
  for(const s of both)run(iron,[s*.62,3.26,0],[s*.33,2.57,0],.016)
  run(0xa87140,[0,2.31,-.094],[0,2.31,.094],.664,.664,12,true)
  run(coal,[.087,2.38,.098],[.087,2.38,.112],.568,.568,12,true)
 }
 function steamLine(){
  // The return bend takes up expansion in the line between the thermal
  // well and the western pressure vessel. Saddles rest on the lab frame.
  const y=3.83,z=-6.6
  hose(copper,.173,[-6.3,y,z],[-1.72,y,z],[-1.72,4.64,z],
   [-.48,4.64,z],[-.48,y,z],[5.76,y,z],[5.76,2.31,z],[5.76,2.31,-5.65])
  wall(.19,3.64,z,11.48,.38,.38)
  wall(-1.1,3.83,z,1.57,.97,.38)
  wall(5.76,2.13,z,.36,1.6,.36)
  for(const x of [-5.13,-3.5,-2.27,.62,2.27,4.67]){
   run(iron,[x-.099,y,z],[x+.099,y,z],.24,.24,8,true)
   if(Math.abs(x)===2.27){
    for(const t of both)box(iron,x,3.21,z+t*.27,.14,1.11,.12)
    box(steel,x,3.54,z,.28,.12,.68)
    run(iron,[x,3.41,z+.27],[x,2.83,z+1.23],.053)
   }
  }
  for(const x of [-5.78,-3,.11,3.45])run(ochre,[x-.087,y,z],[x+.087,y,z],.183)
  for(const x of [-1.72,-.48])pot(iron,x,4.09,z,.126,.219)
  for(const x of [-1.72,-.48,5.76])box(copper,x,y,z,.301,.301,.301)
  box(iron,1.31,3.23,z+.2,1.25,.61,.106)
  tag('steam',1.31,3.23,z+.261,1.17,.56)
  for(const x of [.82,1.8])run(iron,[x,3.73,z],[x,3.46,z+.18],.031)
 }
 function frostLab(){
  for(const z of [-1.46,0,1.46]){
   slab(rime,0,2.963,z,3.97,.17,1.459,.074,'ice-crust')
   for(const s of both){
    quad(ice,[[s*1.92,3.02,z-.725],[s*1.92,3.02,z+.725],[s*2.78,2.47,z+.725],[s*2.78,2.47,z-.725]],'ice-crust')
    for(let i=0;i<7;i++){
     const u=z-.65+.21*i
     run(ice,[s*2.76,2.49,u],[s*2.79,2.24-.316*cos(i+3*z)**2,u],.065,.003,5)
    }
   }
  }
 }
 function kiln(){
  pier(0,0,1.75,1.74,1.67,0x805443)
  for(let i=0;i<6;i++)box(i%2?brick:0x845038,.043*sin(i),1.9+.49*i,0,1.11-.09*i,.51,1.11-.09*i,'masonry')
  box(coal,0,4.67,0,.78,.18,.82)
  box(tar,0,.69,.831,1.14,1.16,.096)
  for(const s of both)run(coal,[s*.59,.17,.9],[s*.59,1.29,.9],.049)
  box(iron,0,1.3,.91,1.33,.096,.084)
  for(let i=0;i<5;i++)box(coal,-.396+i*.2,.69,.9,.07,1.17,.071)
 }
 const plan={aqueduct:()=>arch(6,true),culvert:()=>arch(2,false),
  floodHouse:()=>drowned(kit,3.1,3.7,2.94,1.56,.46,3),
  floodShed:()=>drowned(kit,2.57,2.74,1.19,.18,-.37,6),
  drownedLoft:()=>drowned(kit,3.1,3.7,2.48,1.88,-.51,5),
  drownedRidge:()=>drowned(kit,2.57,2.74,.41,-.05,.21,2),
  drownedGable:()=>drowned(kit,3.1,3.7,.73,.12,-.14,6),
  siltHouse:()=>buried(kit,3.1,3.7,2.82,.88,3),
  cavedGable:()=>buried(kit,3.1,3.7,2.36,1.49,2),
  ashRoof:()=>buried(kit,2.57,2.74,1.54,.27,4),
  ashSpine:()=>buried(kit,2.57,2.74,.62,1.31,5),
  ashWall:()=>wallEnd(kit,true),ashFooting:()=>wallEnd(kit,false),buriedFlue:()=>flue(kit),
  siltShed,orchard,cairn,iceRig:()=>corer(false),coreRig:()=>corer(true),
  condenser,frost,winch,scale,snowFence:()=>screen('snow'),ashFence:()=>screen('dry'),woodFence:()=>screen('wood'),
  broken,memorial,frostLab,steamLine,kiln}
 if(!plan[kind])throw new Error('Unknown regional assembly '+kind)
 plan[kind]()
}
