// Work surfaces are built in local coordinates, with the operator at +Z.
// The one metre central turning lane stays clear, including the head lamp.
const tar=0x292927,steel=0xa5a496,bone=0xe1d6b8,oak=0x966d46,iron=0x4b504b,brass=0xc08c46,red=0x893c29
export function furnish(k,{role:r,cut,skirt,trim,fly},high){
 const {at,run,pot,box,slab,flat,front,tag,wall,hose,led,lamp}=k
 const both=[-1,1],lab=r===4,clinic=r===5,radio=r===3||r===6
 const pole=(a,b,d=.025,c=iron)=>run(c,a,b,d,d,5)
 function caseBox(x,y,z,w,h,d,col,mark){
  slab(col,x,y+h/2,z,w,h,d,.039)
  box(tar,x,y+.84*h,z,w+.01,.027,d+.014)
  if(mark)tag(mark,x,y+h*.49,z+d/2+.005,w*.49,h*.54)
  for(const s of both)box(steel,x+s*w*.351,y+h*.743,z+d/2+.012,.049,.072,.014)
 }
 function tank(x,y,z,c,h){
  pot(c,x,y,z,h,.103);pot(steel,x,y+h,z,.053,.103,.04)
  pot(tar,x,y+h+.053,z,.057,.033);box(red,x,y+h+.112,z,.105,.025,.03)
  for(const f of [.17,.82])pot(iron,x,y+h*f,z,.029,.107)
 }
 function worktop(w,y,d){
  for(const s of both){
   for(const edge of both)pole([s*(w/2-.09),.04,edge*d*.41],[s*(w/2-.09),y,-edge*d*.41],.037)
   box(iron,0,y-.096,s*d*.42,w,.107,.036)
  }
  box(lab||clinic?steel:oak,0,y-.034,0,w,.068,d,lab||clinic?'case':'planks')
  wall(0,0,0,w,y,d)
 }
 function instruments(x,y,z,screen){
  slab(iron,x,y+.197,z,.616,.389,.388,.044)
  tag(screen,x,y+.197,z+.199,.552,.291)
  for(const s of both)box(tar,x+.291*s,y+.206,z,.028,.379,.409)
  led(x+.182,y+.335,z+.205,.025,.012,0xff9941)
  hose(tar,.015,[x+.222,y+.09,z+.199],[x+.29,y+.012,z+.29],[x+.437,y+.009,z+.25],[x+.446,y+.018,z-.112])
 }
 function bottles(x,y,z,count){
  for(let i=0;i<count;i++){
   const u=x+.116*i,h=.143+.052*((cut+i)%3)
   pot(i%2?0x9f6233:0x708f85,u,y,z,h,.046)
   pot(bone,u,y+.046,z,.072,.047);pot(i%3?tar:red,u,y+h,z,.027,.04)
  }
 }
 function book(x,y,z,mark){
  box(0x59412f,x,y+.014,z,.387,.028,.289)
  flat(x,y+.03,z,.362,.26,0xffffff,mark)
  pole([x-.074,y+.041,z+.069],[x+.108,y+.041,z-.047],.009,tar)
 }
 function mapBoard(x,y,z,w,h,skin){
  box(oak,x,y,z,w+.08,h+.08,.053,'cedar')
  tag(skin,x,y,z+.035,w,h)
  for(const s of both)for(const u of both)box(u===1?red:brass,x+s*(w*.5-.04),y+u*(h*.5-.036),z+.046,.03,.035,.019)
 }
 function bunk(s,highBed){
  const x=s*1.403,y=highBed?.62:.253
  for(const z of [-1.37,.69])for(const u of [1.04,1.77])pole([u*s,.04,z],[u*s,y,z],.035)
  for(const a of both)pole([x+.373*a,y-.05,-1.62],[x+.373*a,y-.05,.93],.034,steel)
  slab(highBed?0xbebbaa:0x817659,x,y,-.35,.758,.137,2.31,.052,'fly')
  slab(highBed?bone:0x948566,x,y+.119,-1.158,.653,.128,.413,.044,'fly')
  const spread=highBed?.63:1.37
  slab(fly,x,y+.097,.807-spread/2,.786,.083,spread,.025,'web')
  flat(x,y+.144,.807-spread/2,.759,spread,0xffffff,highBed?'fly':r===0?'fur':'clothroll')
  box(skirt,x-.35*s,y-.019,.724,.159,.291,.161,'web')
  wall(x,0,-.35,.792,y+.145,2.31)
  if(!highBed)caseBox(x,.04,1.254,.65,.32,.482,skirt,'straps')
  if(!highBed)wall(x,0,1.254,.65,.36,.48)
 }
 const light=lab?0xa7e8e5:clinic?0xffebb9:0xffc16c
 if(lab||clinic){
  for(const v of [-.82,.96]){
   for(const u of [-.7,.7])pole([u,high(u)-.076,v],[u,2.105,v],.014)
   box(iron,0,2.071,v,1.54,.096,.17)
   box(light,0,2.021,v,1.389,.036,.102,'@')
  }
 }else{
  pole([0,high(0),.216],[0,2.04,.216],.014,tar)
  pot(tar,0,1.97,.216,.09,.134,.051)
  pot(light,0,1.864,.216,.116,.055,.055,7)
  for(const s of both)pole([s*.058,1.847,.216],[s*.058,2,.216],.009)
  box(iron,0,1.854,.216,.135,.018,.132)
  led(0,1.923,.273,.081,.075,light)
 }
 lamp(0,1.726,.192,light)
 // A folded sleeping mat goes on the shelf under the left-hand
 // bench in working tents. It unrolls down the aisle after shift.
 if([1,2,4,7].includes(r)){
  const z=r===4?1.22:1.326
  run(0x807459,[-1.77,.213,z],[-.995,.213,z],.159,.159,9,true)
  for(const x of [-1.62,-1.16])run(tar,[x,.213,z],[x+.052,.213,z],.167,.167,9)
  wall(-1.381,0,z,.775,.37,.319)
 }
 // Mud, a dry duckboard runner or disinfectant mat, flush with the floor.
 flat(0,.043,.252,1.53,3.43,lab?0x879390:clinic?0xb1a88e:0x8d7d64,lab||clinic?'groundsheet':'planks')
 if(r===0||r===8){
  bunk(-1,false)
  if(r===8)bunk(1,false)
  // Pelts over a work stool, or an occupied drying line and folded blankets.
  pole([-.93,2.16,-1.68],[.93,2.107,-1.68],.014,0xad8c5b)
  for(let i=0;i<3;i++){
   const x=(i-1)*.543,h=.59+((i+cut)%3)*.171,y=2.12-x*.028
   front(x,y-h*.5,-1.68,.481,h,i===1?0xbea888:0x9a8c74,r===0?'fur':'clothroll')
   for(const s of both)box(0xd6b586,x+s*.171,y,-1.69,.031,.123,.055)
  }
  caseBox(-.21,.04,-1.674,1.12,.43,.58,oak,'straps')
  wall(-.21,0,-1.674,1.12,.47,.58)
  if(r===0){
   at(1.421,0,-.39,-Math.PI/2,()=>{
    worktop(1.97,.73,.65)
    flat(.05,.738,0,.923,.53,0xffffff,'fur')
    box(steel,.252,.762,.12,.293,.019,.079)
    box(oak,.483,.762,.12,.174,.048,.055)
    for(let i=0;i<3;i++)pot(i===1?brass:tar,-.79+.136*i,.74,.12,.13,.05)
    caseBox(-.55,.04,0,.74,.38,.42,0x755a41,'meal')
   })
   for(const s of both)pole([1.6+s*.108,.04,1.15],[1.74+s*.08,1.31,1.33],.036,oak)
  }
 }else if(lab){
  at(0,0,-1.66,0,()=>{
   worktop(2.85,.814,.68)
   for(const x of [-.85,0,.85])instruments(x,.82,-.103,x===0?'oscilloscope':'relay')
   for(const s of both){
    box(iron,s*.879,1.597,-.292,.812,.578,.115)
    tag(s<0?'vials':'locker',s*.879,1.597,-.229,.755,.522)
   }
   for(const s of both)pole([s*.19,1.285,-.14],[s*.19,1.83,-.14],.023,steel)
   for(let i=0;i<5;i++)pole([-.19,1.32+.116*i,-.14],[.19,1.32+.116*i,-.14],.026,i===2?brass:0x6eaba8)
   wall(0,.81,-.081,2.56,1.07,.43)
  })
  at(1.472,0,-.007,-Math.PI/2,()=>{
   worktop(2.28,.84,.732)
   for(const y of [0,.31])caseBox(.46,y+.045,0,.825,.304,.572,0x486369,'bio')
   for(let n=0;n<3;n++)bottles(-.97,.84,n*.137-.13,4)
   book(.42,.84,.074,'chart')
   // Bench microscope with coarse focus, stage and angled eyepiece.
   box(tar,-.035,.877,0,.353,.071,.323)
   pole([-.132,.891,-.1],[-.132,1.204,-.1],.045)
   pole([-.132,1.204,-.1],[-.02,1.204,.049],.047)
   pole([-.02,1.138,.047],[.092,1.379,.104],.041,steel)
   pot(tar,-.02,1.002,.047,.023,.123)
   wall(-.246,.84,0,1.61,.53,.35)
  })
  at(-1.493,0,-.295,Math.PI/2,()=>{
   caseBox(0,.042,0,1.694,.683,.683,0x506671,'sample')
   wall(0,0,0,1.694,.744,.683)
   for(let i=0;i<6;i++)pole([-.72,.796,-.231+.09*i],[.706,.796,-.231+.09*i],.043,i%2?0xad9876:steel)
   for(const x of [-.663,.652])box(tar,x,.818,0,.061,.094,.601)
   tank(-1.144,.041,0,0x46646b,.99)
  })
 }else if(clinic){
  bunk(-1,true)
  mapBoard(-.91,1.47,-2.008,.759,.736,'chart')
  pole([-.972,.04,-1.29],[-.972,1.96,-1.29],.024,steel)
  pole([-.981,1.944,-1.29],[-1.356,1.944,-1.29],.022)
  slab(bone,-1.24,1.706,-1.29,.216,.385,.073,.037,'fly')
  front(-1.24,1.638,-1.246,.167,.139,0x7c2924)
  hose(0xbcae89,.01,[-1.24,1.53,-1.29],[-1.24,1.309,-1.29],[-1.28,.96,-.51],[-1.39,.714,-.31])
  tank(-.393,.04,-1.77,0x617065,.836)
  at(.662,0,-1.724,0,()=>{
   worktop(1.446,.89,.622)
   for(let i=0;i<3;i++){
    const y=1.12+.296*i
    box(steel,0,y,-.173,1.47,.05,.23)
    tag('vials',0,y+.133,-.138,1.42,.237)
   }
   for(const s of both)pole([s*.706,.89,-.18],[s*.706,1.962,-.18],.022)
   caseBox(.147,.04,0,.85,.611,.47,0x774635,'pack')
   bottles(-.598,.89,.136,5)
   pot(steel,.343,.89,.08,.144,.155,.222)
   pot(tar,.343,1.032,.08,.006,.193)
   wall(0,.89,-.129,1.45,1.066,.31)
  })
  // Folding screen on the dirty side and a portable dressing trolley.
  for(const z of [-.93,1.32])pole([1.721,.039,z],[1.721,1.857,z],.018)
  pole([1.721,1.854,-.93],[1.721,1.854,1.32],.019)
  for(let i=0;i<9;i++){
   const z=-.93+i*.25
   box(i%2?0x818c77:0x94a08d,1.72-.04*(i%2),1.097,z+.125,.059,1.46,.25,'fly')
  }
  at(1.26,0,.316,-Math.PI/2,()=>{
   worktop(1.04,.697,.476)
   book(-.24,.7,0,'chart');bottles(.04,.7,0,4)
   box(steel,0,.26,0,.9,.034,.429)
   for(let i=0;i<4;i++)pole([-.32+.19*i,.362,-.16],[-.32+.19*i,.362,.161],.083,bone)
  })
  wall(1.716,0,.18,.095,1.85,2.25)
 }else{
  const workshop=r===7,store=r===2
  const benchHeight=workshop?.831:.774
  at(0,0,-1.68,0,()=>{
   worktop(2.75,benchHeight,.688)
   if(radio){
    mapBoard(.422,1.66,-.31,1.577,.876,'terrain')
    instruments(-.73,.783,-.096,'relay')
    instruments(-.73,1.179,-.096,'local')
    book(.623,.775,.107,'ledger')
    for(let j=0;j<3;j++)pot(j===1?steel:brass,.071+.118*j,.777,-.051,.176,.047)
   }else if(workshop){
    mapBoard(-.396,1.48,-.31,1.693,.811,'tools')
    for(let i=0;i<4;i++)box(i%2?iron:steel,-1+i*.277,.879,.124,.212,.088,.166)
    box(tar,.835,.839,.054,.64,.015,.46)
    box(tar,.835,1.23,-.054,.194,.764,.216)
    box(iron,.835,1.636,.061,.342,.212,.528)
    pole([.835,1.53,.241],[.835,1.141,.241],.035,steel)
    box(red,.835,.937,.141,.526,.156,.356)
   }else{
    mapBoard(-.559,1.498,-.294,1.321,.836,store?'locker':'terrain')
    caseBox(.723,.782,0,.77,.537,.523,skirt,store?'tally':'relay')
    book(-.61,.775,.14,'ledger')
   }
   for(const x of [-.616,.616])caseBox(x,.045,0,1.076,.54,.533,skirt,workshop?(x<0?'straps':'locker'):radio?'straps':'locker')
   wall(.027,.77,-.093,2.54,.92,.448)
  })
  if(r===6||r===3)bunk(-1,false)
  else at(-1.426,0,-.102,Math.PI/2,()=>{
   worktop(2.12,.725,.694)
   caseBox(.54,.728,0,.88,.39,.527,skirt,workshop?'tally':store?'tally':'straps')
   if(workshop)tank(-.616,.732,0,0x9c5434,.459)
   else book(-.52,.736,0,'ledger')
  })
  at(1.463,0,-.064,-Math.PI/2,()=>{
   if(r===3||r===1){
    worktop(1.765,.765,.651)
    instruments(.364,.779,-.064,r===1?'relay':'oscilloscope')
    book(-.428,.776,0,'terrain')
   }else{
    for(let i=0;i<3;i++)caseBox(0,.042+.438*i,0,1.833,.421,.618,i%2?skirt:fly,r===6?'straps':store?'tally':i%2?'locker':'straps')
    wall(0,0,0,1.844,1.363,.627)
   }
  })
 }
}
