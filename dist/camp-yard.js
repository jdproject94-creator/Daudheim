// The approach from the trail, the entrance, and both ends of the
// seating logs are kept clear. Local +Z faces the open part of the yard.
export function yardPosition(role,s){
 const turn=s*Math.PI/2
 return [[-s*3.6,-3.7,0],[-s*4.25,0,turn],[-s*3.5,-5.28,0],[-s*4.45,-2.45,turn],
  [-s*3.5,-4.2,0],[-s*4.12,-1,turn],[-s*4.67,-3.23,turn],[-s*3.95,-4.92,0]][role]
}
export function workYard(kind,k){
 const {box,slab,quad,tag,wall,pot,run,hose,front,led}=k
 const [,name,j]=kind.split('/'),r=+name
 const steel=0x928e7c,iron=0x464b47,tar=0x262925,oak=0x816344,ore=0x98482d,cloth=0x9b916c,bone=0xdbd5b9,amber=0xd39b3e
 const bar=(a,b,w=.044,c=iron)=>run(c,a,b,w,w,6,true)
 const both=[-1,1],green=0x58604b
 if(name==='store'){
  const y=.139+(j-1)*.238
  slab(j==='2'?oak:green,1.25,y,-.6,.635,.223,.46,.03,'web')
  tag(['','meal','cargo','pack'][j],1.25,y,-.363,.311,.153)
  for(const s of both)box(tar,1.25+.227*s,y,-.6,.038,.228,.468)
  return
 }
 if(r===0||r===7){
  const hide=r===0,h=hide?1.964:2.432,c=hide?oak:amber
  for(const s of both){
   for(const z of [-.52,.52])bar([s*1.25,-.1,z],[s*1.11,h+.13,-z*.06],.079,c)
   bar([s*1.15,1.44,.11],[s*.73,h,0],.037,iron)
   for(let i=0;i<3;i++)box(iron,s*1.11,h-.05*i,0,.217,.026,.197)
   wall(1.19*s,0,0,.225,h,1.08)
  }
  bar([-1.48,h,0],[1.48,h,0],.089,c)
  if(hide){
   for(const x of [-.739,.085]){
    const p=(a,b)=>[x+a,b,.052]
    quad(bone,[p(-.27,.562),p(.248,.613),p(.321,1.801),p(-.294,1.798)],'fur')
    for(const s of both)bar(p(.286*s,1.782),p(.308*s,h+.02),.011,cloth)
   }
   for(let i=0;i<3;i++){
    const x=.51+i*.197
    bar([x,h,0],[x,1.614,0],.019,steel)
    pot(i===1?0x642821:ore,x,.92+i*.1,0,.74-i*.096,.047,.105)
   }
   wall(0,.58,0,2.27,h-.58,.188)
  }else{
   // A chain hoist, pulley and stripped engine block.
   bar([0,h-.24,-.138],[0,h-.24,.138],.174,tar)
   for(const s of both)for(let i=0;i<10;i++)box(i%2?iron:steel,.108*s,2.12-i*.068,.02,.043,.076,.065)
   for(const s of both)bar([s*.414,1.15,0],[0,1.578,0],.026,tar)
   slab(iron,0,.923,0,1.02,.516,.58)
   for(let i=0;i<4;i++)pot(steel,i*.238-.35,1.182,0,.163,.112)
   for(const z of [-.286,.314])bar([-.287,.904,z],[.259,.904,z],.091,ore)
   hose(tar,.04,[.52,1.1,0],[.67,.92,.131],[.589,.513,.201],[.34,.701,.229])
   wall(0,.65,0,1.123,.724,.72)
  }
 }else if(r===1){
  for(const x of [-1.03,1.03]){
   box(iron,x,.575,0,.166,1.195,.211)
   for(const s of both)bar([x,.72,0],[x,.07,.47*s],.057)
   slab(0x746e60,x,.106,0,.401,.228,1.076)
  }
  box(amber,0,.922,0,3.134,.258,.147)
  for(let i=-4;i<5;i++){
   const x=i*.334
   quad(tar,[[x-.126,.792,.08],[x+.023,.792,.08],[x+.124,1.05,.08],[x-.012,1.05,.08]])
  }
  tag('beacon',0,.924,.088,.789,.358)
  pot(ore,-1.03,1.157,0,.26,.091)
  led(-1.03,1.341,.091,.119,.104,0xffae44)
  wall(0,0,0,3.134,1.28,.425)
 }else if(r===2){
  for(const z of [-.505,.505]){
   bar([-1.46,.137,z],[1.184,.137,z],.083,oak)
   bar([-1.46,.137,z],[-1.661,.398,z],.081,oak)
   bar([-1.58,.303,z],[1.29,.303,z],.089,oak)
  }
  for(let i=0;i<10;i++)box(oak,-1.29+i*.249,.382,0,.24,.07,1.283,'planks')
  for(const x of [-.88,-.228]){
   pot(green,x,.411,0,.982,.308)
   for(const y of [.463,.861,1.355])pot(steel,x,y,0,.05,.323)
  }
  slab(cloth,.62,.766,0,.971,.694,1.08,.092,'straps')
  tag('cargo',.62,.749,.551,.362,.21)
  for(const x of [-.868,-.227,.31,.94]){
   const y=x>0?1.126:1.414
   hose(tar,.022,[x,.29,-.578],[x,y,-.31],[x,y,.31],[x,.29,.578])
  }
  wall(-.066,0,0,2.818,1.268,1.18)
 }else if(r===5){
  for(const s of both){
   bar([-1.496,.722,s*.384],[1.496,.722,s*.384],.032,steel)
   for(const t of both)bar([s*.941,0,t*.339],[s*.941,.714,-t*.339])
  }
  slab(green,0,.701,0,2.319,.132,.761,.047,'fly')
  slab(cloth,.228,.835,0,1.71,.202,.712,.09,'web')
  slab(bone,-.814,.854,0,.402,.196,.651,.064,'fly')
  for(const x of [-.291,.692])box(iron,x,.852,0,.075,.199,.744)
  bar([-1.113,.714,-.339],[-1.113,1.943,-.339],.019,steel)
  bar([-1.122,1.914,-.339],[-.868,1.914,-.339],.017,steel)
  slab(bone,-.934,1.764,-.332,.159,.289,.069)
  hose(ore,.01,[-.934,1.65,-.32],[-.782,1.089,-.2],[-.521,.96,.12])
  wall(0,0,0,2.487,.972,.802)
 }else{
  const drill=r===4,h=drill?2.993:1.55
  for(const x of [-1.19,.089])bar([x,.073,.526],[-.57,h,0],.058,drill?amber:steel)
  bar([-.57,.061,-.636],[-.57,h,0],.056)
  if(drill){
   bar([-.57,.036,0],[-.57,h,0],.054)
   for(let i=0;i<9;i++)pot(ore,-.57,.153+i*.108,0,.089,.18,.054)
   slab(0x425d65,-.57,1.647,0,.573,.456,.541)
   tag('sample',-.57,1.632,.276,.452,.218)
   hose(tar,.027,[-.33,1.62,.161],[.021,.48,.339],[.319,.079,.633],[.72,.52,.246])
  }else if(r===3){
   bar([-1.19,h+.244,0],[.22,h+.244,0],.132,green)
   bar([-.57,h,0],[-.57,h+.16,0],.07)
   bar([-1.26,h+.244,0],[-1.12,h+.244,0],.091,tar)
   bar([.133,h+.244,0],[.39,h+.244,0],.166,tar)
  }else{
   quad(0x4c6168,[[-1.36,.991,.42],[.246,.991,.42],[.246,1.643,-.2],[-1.36,1.643,-.2]],'blind')
   for(let i=0;i<=6;i++)bar([-1.36+i*.267,.99,.434],[-1.36+i*.267,1.652,-.19],.018,steel)
  }
  slab(green,.763,.39,0,.916,.784,.562)
  tag(drill?'vials':'relay',.763,.39,.29,.819,.43)
  for(const x of [.544,.921])bar([x,.752,0],[x,drill?1.322:2.013,0],.025)
  wall(-.57,0,0,1.374,h,1.089)
  wall(.763,0,0,.912,.796,.56)
 }
}
