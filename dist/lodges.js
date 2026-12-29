import {marketWorks} from './field-works.js'
import {slateHand} from './civilian-hands.js'
import {mimirResident} from './mimir-suit.js'
import {fitCarrier} from './carry.js'
import {campRange} from './ranging.js'
import {campLight,fireBed} from './hearth.js'
import {residentAppearance,carrierMount} from './service-kit.js'
import * as T from './lib/three.module.min.js'
import {places,rng} from './sector.js'
const {sin,cos,abs,PI,atan2,floor,max,min}=Math, half=PI/2, both=[-1,1]
const V=(...v)=>new T.Vector3(...v)
const boot=0x242522,iron=0x555951,bone=0xd9ccad,ash=0x997458,bark=0x685241,brass=0xc39147,tar=0x302d29,green=0x526050,blood=0x943d28,steel=0xabb3b2,blue=0x296477,gold=0xffc76b
// All buildings and their contents share material batches per site. The hand-painted
// panels, scraps of paper and cloth patches live on one atlas across all four sites.
export function lodges(scene,kit){
 const {local,world,wall,box,beam,pipe,rect,surface,face,flat,flush,wood,metal,tin,shade,spill,fire,lit,lampTex,plaster,glass,brick,canvas,rooms}=kit
 const random=rng(561512),rand=(a,b)=>a+random()*(b-a),pick=a=>a[floor(a.length*random())]
 let page=0,site
 const sites=[],sheets=new Map()
 const atlas=canvas(2048,2048,()=>{},false),ink=new T.MeshBasicMaterial({map:atlas,side:T.DoubleSide,vertexColors:true,alphaTest:.42})
 const g=atlas.image.getContext('2d')
 function line(c,w,...points){
  g.beginPath();g.moveTo(points[0],points[1])
  for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
  g.lineWidth=w;g.strokeStyle=c;g.stroke()
 }
 function print(txt,py,size,c='#e5cf9e',type='bold',limit=458){
  g.textAlign='center';g.textBaseline='middle';g.font=type+' '+size+'px sans-serif';g.fillStyle=c
  g.fillText(txt,256,py,limit)
 }
 function stamp(id,x,y,z,w,h,bg,paint,scratches=300){
  if(!sheets.has(id)){
   const a=page%4*512,b=floor(page++/4)*256
   sheets.set(id,[(a+4)/2048,1-(b+252)/2048,504/2048,248/2048])
   g.save();g.translate(a,b);g.beginPath();g.rect(0,0,512,256);g.clip()
   if(bg){g.fillStyle=bg;g.fillRect(0,0,512,256)}
   paint()
   for(let i=0;i<scratches;i++){
    g.fillStyle=pick(['#1c0e0850','#d9c49a33','#301b1575'])
    g.fillRect(rand(0,510),rand(0,255),rand(2,24),rand(.5,4))
   }
   const fade=g.createRadialGradient(275,90,15,272,115,300)
   fade.addColorStop(0,'#4c311700');fade.addColorStop(1,'#190e07aa')
   g.globalCompositeOperation='source-atop';g.fillStyle=fade;g.fillRect(0,0,512,256)
   g.restore()
  }
  rect(V(x,y,z),V(w,0,0),V(0,h,0),0xffffff,ink,...sheets.get(id))
 }
 function sign(name,sub,x,y,z,w,h,bg='#39281c',fg='#dacba8'){
  const type={AMMO:'ammo',REPAIRS:'repair',FOOD:'Seeker','SKADI’S MILL':'Remnant','LINDENMARKT':'Seeker'}[name]
  kit.plaque(name,x,y,z+.03,w,h,bg,sub,fg,type)
 }
 function strut(x,y,z,u,v,w,r,c,m=metal){beam(V(x,y,z),V(u,v,w),r,r,c,m)}
 function riser(x,y,z,h,r,c,m,n=8,R=r){pipe(V(x,y,z),V(x,y+h,z),r,c,m,n,R)}
 function round(x,y,z,r,c,m,n=8){
  for(let j=0;j<n;j++){
   const a=j*PI*2/n,b=(j+1)*PI*2/n
   surface([V(x,y,z),V(x+r*cos(b),y,z+r*sin(b)),V(x+r*cos(a),y,z+r*sin(a))],c,m)
  }
 }
 function solid(x,y,z,w,h,d,c,m){
  box(x,y+h*.5,z,w,h,d,c,m);wall(x,y,z,w,h,d)
 }
 function room(x,z,w,d,surface='stone',cameraCeiling=true){
  const p=world(x,0,z),door=world(x,0,z+d/2),corner=world(x+w/2,0,z+d/2)
  rooms.push({surface,cameraCeiling,x:p.x,z:p.z,w:2*abs(p.x-corner.x),d:2*abs(p.z-corner.z),name:site.a.name,doorX:door.x,doorZ:door.z})
  wall(x,3.44,z,w,.15,d)
 }
 function shadow(x,z,w,d,y=.064){flat(x,y,z,w,d,0x160f0b,shade)}
 function shine(x,y,z,color=gold,scale=1){
  face(x,y,z,1.4*scale,1.4*scale,color,spill)
  rect(V(x,y,z),V(0,0,1.4*scale),V(0,1.4*scale,0),color,spill)
  flat(x,.076,z,6*scale,5.7*scale,color,spill)
 }
 function jar(x,y,z,ceiling,c=gold){
  riser(x,y,z,ceiling-y,.009,boot)
  riser(x,y-.18,z,.2,.082,c,lit)
  for(const h of [y-.19,y-.085,y+.018])riser(x,h,z,.019,.09,iron,metal)
  for(const s of both)riser(x+.08*s,y-.2,z,.24,.007,tar)
  shine(x,y-.08,z,c)
  kit.lights.push({...world(x,y-.14,z),color:c})
 }
 function tinCup(x,y,z,c=bone,h=.115){
  riser(x,y,z,h,.047,c,metal)
  riser(x,y+h-.01,z,.011,.049,steel)
  round(x,y+h,z,.045,boot)
  box(x+.062,y+h*.6,z,.037,.047,.015,c,metal)
 }
 function lanternPost(x,z){
  solid(x,0,z,.15,3.2,.15,bark,wood)
  box(x,3.03,z+.34,.1,.12,.89,ash,wood)
  strut(x,2.49,z,x,3.02,z+.53,.07,ash,wood)
  jar(x,2.47,z+.64,3)
 }
 function hearth(x,z,barrel=false){
  const h=barrel?.69:.23
  kit.lights.push({...world(x,h+.68,z),heat:true,color:0xff9435})
  shadow(x,z,3.2,3.2)
  if(barrel){
   riser(x,0,z,h,.355,0x97512c,metal,14)
   for(const y of [.08,.32,h-.02])riser(x,y,z,.032,.367,iron,metal,14)
   for(let j=0;j<16;j++)local(x,z,j*PI/8,()=>face(0,.42,.359,.087,.029,gold,lit))
   wall(x,0,z,.67,h,.67)
  }
  local(x,z,0,()=>fireBed(kit,barrel))
  if(!barrel){
   // A chained kettle, empty tins and a rolled bivvy flank the hot coals.
   for(let j=0;j<3;j++){
    const a=j*(PI*2/3)+.19
    pipe(V(x+.64*cos(a),.0,z+.64*sin(a)),V(x,1.314,z),.024,iron,metal)
   }
   riser(x,.81,z,.161,.135,0x363731,metal,10,.187)
   round(x,.977,z,.189,tar,metal,10)
   riser(x,.978,z,.052,.039,bark)
   for(const s of both)pipe(V(x+.182*s,.939,z),V(x,1.131,z),.011,iron)
   riser(x,1.121,z,.217,.012,tar)
   wall(x,0,z,.473,1.171,.477)
   tinCup(x+1.117,.001,z+.726,steel)
   tinCup(x+1.158,.001,z+.947,bone)
   local(x+.96,z-.927,-.48,()=>{
    satchel(0,.007,0,.561,.36,.397,0x787354)
    pipe(V(-.346,.495,0),V(.346,.495,0),.125,green,wood,9)
    for(const s of both){
     box(.163*s,.501,0,.039,.252,.252,tar)
     pipe(V(s*.345,.495,0),V(s*.347,.495,0),.122,green,wood,9,0)
    }
    shadow(0,0,1.063,.773)
   })
  }
  const flame=campLight(site.a,lampTex,barrel?1:0)
  flame.position.copy(world(x,0,z))
  site.flame=flame;site.group.add(flame)
 }
 function drum(x,z,c=blue,water=false){
  riser(x,0,z,.88,.32,c,metal,12)
  for(const y of [.06,.33,.61,.87])riser(x,y,z,.029,.333,iron,metal,12)
  round(x,.88,z,.32,water?0x50686d:c,water?glass:metal,12)
  wall(x,0,z,.64,.87,.64);shadow(x,z,1,1)
 }
 function cot(x,z){
  shadow(x,z,1.55,2.3)
  solid(x,.029,z,.89,.331,2,iron,metal)
  for(const s of both)box(x+s*.465,.374,z,.036,.087,2.12,steel,metal)
  box(x,.417,z,.89,.165,2,0xb5a787,plaster)
  box(x,.563,z-.681,.639,.148,.422,bone,plaster)
  for(let i=0;i<8;i++)box(x,.533+random()*.027,z+.89-i*.135,.911,.105,.138,green,wood)
 }
 function satchel(x,y,z,w,h,d,c){
  box(x,y+h*.5,z,w,h,d,c,wood)
  for(const n of both){
   box(x+n*w*.32,y+h*.5,z,.046,h+.014,d+.015,tar)
   box(x+n*w*.32,y+h*.56,z+d*.5+.012,.057,.061,.017,brass)
  }
  box(x,y+h+.025,z,.179,.056,.031,bark,metal)
 }

 // Characters are built around the neck and belt pivots. Two subtle opposing
 // translations simulate breathing without sliding the soles across the floor.
 const residents={
  axe:['Yrsa','Oathkeeper'],rifle:['Kjell','Rifleman'],shotgun:['Bjørn','Hunter'],
  food:['Pasha','Provisions'],ammo:['Kiril','Munitions'],repair:['Anton','Armorer'],
  operator:['Dr. Marek','Hydrologist'],angler:['Filin','Angler'],grower:['Olena','Grower'],gardener:['Toma','Gardener']
 }
 // Preserve the closed fist around the diagonal axe haft.
 function axeGrip(s,x,y,dye){
  const outline=[[-.58,-1],[.58,-1],[1,0],[.61,.97],[-.61,.97],[-1,0]]
  const rings=[[.289,0,0,.035,.033],[.323,0,-.005,.05,.046],[.372,-.004,-.01,.046,.044],[.394,-.009,-.012,.031,.027]]
  let last
  for(const [z,dx,dy,w,h] of rings){
   const next=outline.map(([u,v])=>V(s*(x+dx)+u*w,y+dy+v*h,z))
   for(let i=0;i<6;i++){
    const j=(i+1)%6
    if(last)surface([last[i],last[j],next[j],next[i]],dye)
    else if(i>0&&i<5)surface([next[0],next[j],next[i]],dye)
   }
   last=next
  }
  for(let i=1;i<5;i++)surface([last[0],last[i],last[i+1]],dye)
 }
 function person(x,z,angle,coat,accent,role,merchant=false){
  if(site.a.faction==='Scientist'){
   const actor=mimirResident(true),top=actor.children[1],head=top.children.at(-1)
   const [name,title]=residents[role]
   actor.name=role;actor.position.set(site.a.x+x,.042,site.a.z+z);actor.rotation.y=angle
   actor.userData.contact={name,role:title,faction:site.a.faction,place:site.a.id}
   residentAppearance(actor)
   site.group.add(actor)
   site.people.push({actor,head,top,angle,phase:random()*8})
   return
  }
  const tross=site.a.faction==='Seeker'
  if(tross){coat=0x595c49;accent=0xd7a640}
  const norse=role==='axe'||role==='rifle'||role==='shotgun'
  const actor=new T.Group(),top=new T.Group(),head=new T.Group()
  actor.userData.legProfile='lodge'
  actor.name=role;actor.position.set(site.a.x+x,.042,site.a.z+z)
  actor.rotation.y=angle
  site.group.add(actor)
  const shaft=(a,b,r,c,R=r,n=8)=>pipe(V(...a),V(...b),r,c,undefined,n,R)
  const hand=0x2e2b25,blued=0x232528,steel=0x5e6465
  actor.add(new T.Group())
  const key=norse?'winter':site.a.faction==='Merc'?'vest':'watch'
  const axe=role==='axe',armed=norse||role==='ammo',grip=armed?.177:.099
  const firearm=armed&&!axe
  if(!firearm)for(const s of both){
   const lift=(axe?-.127:armed?.065:.026)*s
   if(axe)axeGrip(s,grip,1.161+lift,hand)
   else{
    const {vertices,faces}=slateHand(s,.0975,.014)
    const points=vertices.map(([u,v,w])=>V(u,1.153+v,.342+w))
    for(let i=0;i<faces.length;i+=3)surface([points[faces[i]],points[faces[i+1]],points[faces[i+2]]],hand)
   }
  }
  if(axe){
   shaft([.318,.923,.345],[-.429,1.463,.345],.025,ash,.032)
   beam(V(-.423,1.404,.345),V(-.326,1.557,.345),.084,.071,steel)
   const edge=[[-.457,1.519],[-.408,1.559],[-.342,1.556],[-.27,1.496],[-.212,1.481],[-.235,1.566],[-.308,1.639],[-.391,1.673]]
   const side=(i,z)=>V(...edge[i],z)
   for(let i=0;i<8;i++){
    const j=(i+1)%8
    surface([side(i,.325),side(i,.364),side(j,.364),side(j,.325)],i>3?bone:steel)
    for(const z of [.325,.364])surface([V(-.334,1.553,z),side(i,z),side(j,z)],i>3?0xb7afa2:steel)
   }
   for(let i=0;i<6;i++){
    const u=-.399+i*.019
    beam(V(u,1.435-i*.014,.322),V(u+.019,1.457-i*.014,.322),.01,.016,i%2?brass:tar)
   }
  }else if(firearm){
   fitCarrier(top,{key,rifle:role==='shotgun'?'val':'stk47',team:norse?6:3},carrierMount,role==='shotgun'?4:2,'resident')
  }else{
   box(0,1.153,.342,.195,.032,.13,boot)
   box(0,1.172,.342,.162,.009,.106,accent)
  }
  flush(top)
  actor.add(top);top.add(head);head.position.y=1.624
  const [name,title]=residents[role]
  actor.userData.contact={name,role:title,faction:site.a.faction,place:role==='ammo'||role==='repair'?'depot-'+role:site.a.id}
  residentAppearance(actor)
  site.people.push({actor,head,top,angle,phase:random()*8})
 }
 function resident(x,z,angle,coat,accent,role,merchant=false){
  const p=world(x,0,z)
  shadow(x,z,1.7,1.2)
  site.queue.push([p.x-site.a.x,p.z-site.a.z,angle,coat,accent,role,merchant])
 }

 function antlers(x,y,z,size){
  for(const s of both){
   const p=(a,b,c=0)=>V(x+a*size*s,y+b*size,z+size*c)
   const prong=(a,b,r,R)=>pipe(p(...a),p(...b),size*r,bone,undefined,6,size*R)
   prong([.08,0],[.49,.274,.07],.054,.038)
   prong([.49,.274,.07],[.77,.671],.043,.023)
   prong([.77,.671],[.73,.954,.04],.025,0)
   prong([.54,.36],[.532,.704,-.045],.029,0)
   prong([.32,.146],[.26,.454,.06],.033,0)
   prong([.63,.49],[.88,.57,.17],.026,0)
   prong([.74,.632],[.972,.837],.026,0)
  }
 }
 function skull(x,y,z,k,rack){
  if(rack)antlers(x,y+.098*k,z,k)
  riser(x,y-.078*k,z,.256*k,.151*k,bone,undefined,8,.116*k)
  riser(x,y+.175*k,z,.039*k,.115*k,bone,undefined,8,0)
  pipe(V(x,y-.008*k,z+.054*k),V(x,y-.247*k,z+.225*k),.117*k,bone,undefined,7,.066*k)
  for(const s of both){
   const q=x+.089*s*k
   riser(q,y-.047*k,z+.109*k,.089*k,.049*k,boot)
   pipe(V(q,y-.205*k,z+.19*k),V(x+.164*s*k,y-.11*k,z+.293*k),.026*k,bone,undefined,5,0)
   box(x+.034*s*k,y-.238*k,z+.253*k,.02*k,.043*k,.038*k,boot)
   for(let i=0;i<5;i++)box(q,y-(.088+i*.035)*k,z+(.095+i*.026)*k,.032*k,.039*k,.03*k,bone)
  }
 }
 function runes(x,y,z,w,h){
  stamp('runes',x,y,z,w,h,null,()=>{
   const c='#e6bf87'
   line(c,20,245,239,252,23);line(c,16,149,27,251,115,348,33)
   line(c,14,43,212,104,145,40,59,40,219)
   line(c,14,432,222,431,53,385,110,471,167)
   line('#9c3824',9,18,206,486,150)
  },0)
 }
 function oathPole(x,z,rack){
  local(x,z,0,()=>{
   solid(0,0,0,.168,2.56,.171,ash,wood)
   for(const y of [.35,1.11,1.69,2.31])riser(0,y,0,.066,.128,tar)
   box(0,2.01,0,1.015,.097,.087,bark,wood)
   skull(0,2.49,.091,1.22,rack)
   face(0,1.562,.102,.663,1.021,blood,wood)
   runes(0,1.703,.108,.573,.403)
   for(let i=0;i<5;i++){
    const u=(i-2)*.135
    surface([V(u-.064,1.079,.102),V(u+.063,1.079,.102),V(u,.78+random()*.22,.143)],blood,wood)
   }
  })
 }
 function logpile(x,z,n){
  for(let j=0;j<n;j++)for(let i=0;i<n-j;i++){
   const u=x+.421*(i-(n-j-1)*.5),y=.216+.353*j,b=z+rand(2.12,2.4)
   pipe(V(u,y,z-2.14),V(u,y,b),.21,pick([bark,tar,0x574235]),wood,9,.19)
   pipe(V(u,y,b),V(u,y,b+.014),.183,0xc59461,wood,9,0)
   pipe(V(u,y,b+.012),V(u,y,b+.016),.103,0xac7846,undefined,9,0)
  }
  wall(x,0,z,.427*n,n*.34,4.48);shadow(x,z,n*.49+.9,5.6)
 }
 function timberTable(x,z,len,food=false){
  shadow(x,z,1.62,len+.88)
  for(const s of both){
   const v=z+s*(len*.5-.326)
   for(const t of both)strut(x+t*.495,.036,v,x-t*.277,.834,v,.091,ash,wood)
   box(x,.719,v,1.074,.105,.13,tar,wood)
  }
  for(let i=-1;i<=1;i++)box(x+i*.333,.821,z,.326,.087,len,ash,wood)
  wall(x,0,z,.96,.865,len)
  for(let i=0;i<4;i++){
   const u=x+rand(-.327,.327),v=z+rand(-len*.43,len*.43)
   shadow(u,v,.373,.293,.866)
   tinCup(u,.868,v,pick([bone,iron,blue]))
  }
  for(const s of both){
   const v=z+len*.26*s,u=x-.242*s
   riser(u,.868,v,.021,.151,iron,metal,10,.17);round(u,.894,v,.166,food?0xab6c36:iron)
   if(food)for(let j=0;j<4;j++)riser(u+rand(-.091,.091),.892,v+rand(-.063,.063),.061,.051,0x9b4b28,undefined,6,.021)
   else {
    box(u+.249*s,.885,v,.029,.028,.168,bark)
    box(u+.249*s,.881,v+.138,.047,.013,.146,steel)
   }
  }
 }
 function toolrack(x,y,z){
  // Timber battens span all four planks and seat against the wall.
  for(const s of both)box(x+s*1.31,y,z-.094,.086,.821,.184,bark)
  for(let i=0;i<4;i++)box(x,y+i*.228-.349,z,3.14,.21,.061,ash,wood)
  for(let i=-2;i<=2;i++){
   const u=x+i*.527,length=rand(.361,.848)
   box(u,y+.265,z+.09,.088,.056,.156,tar)
   strut(u-.076,y+.391,z+.136,u+.079,y-length,z+.085,.057,0xc79259,wood)
   if(i%2){
    box(u,y+.176,z+.149,.468,.094,.078,boot,metal)
    box(u+.179,y+.119,z+.152,.136,.178,.107,iron,metal)
   }else{
    beam(V(u-.153,y+.34,z+.142),V(u+.126,y+.311,z+.142),.122,.079,iron)
    beam(V(u+.079,y+.419,z+.15),V(u+.095,y+.209,z+.15),.069,.037,steel)
   }
  }
 }
 function gabledHall(hall){
  const w=hall?6:5,d=hall?7:4,h=hall?4.23:3.48,rise=hall?4.07:3.3,c=hall?0x886d58:0xab4831
  flat(0,.031,0,w*2,d*2,0xbda183,hall?wood:plaster)
  shadow(0,0,w*2+1,d*2+1,.04)
  shadow(0,0,3,d*2,.045)
  room(0,0,w*2,d*2,hall?'wood':'stone')
  for(const s of both){
   const f=s*d,u=w*s
   // Translucent breaks between upper planks leave narrow shafts of daylight.
   solid(u,0,0,.17,1.24,d*2,c,wood)
   solid(u,2.51,0,.17,h-2.51,d*2,c,wood)
   for(let i=-d;i<d;i++){
    if((i+d)%3!==1)solid(u,1.24,i+.502,.17,1.27,.998,c,wood)
    else kit.cameraPanel(u,1.848,i+.5,.052,1.22,.948,0x8b9794,glass)
    if(i%2===0)box(u,1.913,i,.252,3.837,.11,bark,wood)
   }
   for(const y of [.233,1.238,2.523,h-.122])box(u,y,0,.32,.127,2*d+.18,tar,wood)
   for(const t of both){
    const q=t*(w+1.72)/2
    solid(q,0,f,w-1.72,h,.173,c,wood)
    for(const level of [.298,2.321,h-.074])box(q,level,f,w-1.64,.122,.249,bark,wood)
    strut(t*1.829,.369,f+.112,t*(w-.105),2.3,f+.112,.147,ash,wood)
    solid(1.69*t,0,f,.291,h,.33,bark,wood)
   }
   kit.cameraPanel(0,(2.735+h)/2,f,3.451,h-2.735,.216,c,wood)
   surface([V(-w,h,f),V(w,h,f),V(0,h+rise,f)],hall?c:0xe8d8bb,hall?wood:plaster)
   kit.isolate(()=>{
    for(const t of both){
     box(t*(w+1.72)/2,.337,f+.071*s,w-1.72,.652,.14,0x7f7966,brick)
     strut(t*(w-.29),h-.95,f+.153*s,t*(w-1.26),h-.083,f+.153*s,.206,tar,wood)
    }
   })
   // Carved roof-finials at Skadi’s gate. The farm has crossed oak beams.
   const e=f+.17*s
   box(0,h+rise*.49,e,.218,rise,.228,tar,wood)
   box(0,h,e,w*2+.26,.193,.217,tar,wood)
   for(const a of both){
    strut(a*w*1.07,h-.213,e,0,h+rise,e,.183,tar,wood)
    strut(a*w*.64,h,e,0,h+rise*.655,e,.147,bark,wood)
    strut(a*w*.352,h,e,a*w*.352,h+rise*.603,e,.157,tar,wood)
    if(hall){
     const y=h+rise
     strut(a*2.33,y-1.54,e+.136*s,-a*1.093,y+.764,e+.136*s,.21,ash,wood)
     strut(-a*.79,y+.54,e+.136*s,-a*1.09,y+1.138,e+.136*s,.28,bark,wood)
     strut(-a*.963,y+1.046,e+.136*s,-a*1.721,y+.976,e+.136*s,.238,brass)
     strut(-a*1.09,y+.899,e+.136*s,-a*1.548,y+.712,e+.136*s,.115,ash,wood)
     strut(-a*1.017,y+1.02,e+.136*s,-a*.875,y+1.46,e+.136*s,.123,bark,wood)
     box(-a*1.132,y+1.056,e+.277*s,.127,.095,.061,gold,lit)
    }
   }
   for(let k=0;k<4;k++){
    const width=(d*2+.94)/4
    rect(V(u*.532,h+rise*.47,(k-1.5)*width),V(0,0,width+.003),V(u*1.07,-rise*1.072,0),hall?0x62737c:0xbf6448,kit.shingles)
   }
   for(const k of [-1,-.5,0,.5,1]){
    const v=k*d
    strut(u*1.065,h-.181,v,0,h+rise,v,.187,tar,wood)
    strut(u,h-.197,v,0,h-.197,v,.17,ash,wood)
    strut(u*.6,h-.19,v,0,h+rise-.105,v,.133,bark,wood)
    if(s===1)strut(0,h-.22,v,0,h+rise,v,.106,bark,wood)
   }
  }
  box(0,h+rise,0,.303,.203,d*2+1,iron,metal)
  for(const x of [-2.36,2.36])jar(x,2.53,0,h-.208)
 }
 function sawmill(){
  local(0,-1.6,0,()=>{
   gabledHall(true)
   for(const s of both){
    solid(2.3*s,0,-.248,.47,4.14,.32,ash,wood)
    box(2.3*s,.238,-.248,.513,.42,.402,iron,metal)
    runes(2.3*s,2.934,-.083,.43,.57)
    for(const z of [-3.62,3.285]){
     timberTable(3.6*s,z,4.297)
     box(4.45*s,.416,z,.389,.144,3.07,bark,wood)
     for(const i of both)box(4.45*s,.228,z+1.254*i,.22,.41,.233,bark,wood)
     wall(4.45*s,0,z,.388,.53,3.047)
    }
    runes(1.69*s,1.507,7.174,.271,.652)
    skull(1.69*s,2.629,7.24,.974,false)
    local(5.76*s,0,-s*half,()=>toolrack(0,1.51,0))
    cot(s*1.065,-5.496)
   }
   // A split down the oak post runs through the notches of the fallen.
   const names=['VIGGO','TYR','YRSA','SOREN','ULF','FREY','HELGE','JARL','UNA','KATLA','KARI','TOR','ASK','FINN','ASTRID','TOVE','EIVOR','HEIDI','OTTAR','LEIF','SIV','BRYN','HARALD','VARG','EINAR','ARVID']
   for(let j=0;j<4;j++)stamp('oaths'+j,2.3,2.162-j*.334,-.082,.439,.339,'#624431',()=>{
    for(let i=0;i<7;i++){
     const n=j*7+i,y=29+i*32
     if(!names[n])break
     g.font='bold 27px serif';g.fillStyle='#ffc87c';g.textAlign='left';g.textBaseline='middle'
     g.fillText(names[n],66,y,258)
     if(n!==25)line('#1a0f0a',12,360+n%3*14,y+11,378+n%3*14,y-11)
    }
   },85)
   sign('SKADI’S MILL','THE REMNANT',0,3.23,7.109,2.26,.51,'#572418')
   for(const x of [-4.81,3.42]){
    for(const dx of [.075,1.137])box(x+dx,3.785,7.216,.055,.062,.337,iron)
    kit.pennant('Remnant',x,3.33,7.356,1.53,.91)
   }
   skull(0,4.121,7.202,1.848,true)
   skull(0,3.676,-6.784,1.727,true)
   runes(0,1.878,-6.877,1.075,1.097)
   // Hang the lamp from a short iron hook beneath the lettering.
   box(0,2.885,7.277,.044,.044,.478,iron)
   jar(0,2.685,7.461,2.886)
   hearth(0,1.6,true)
  })
  for(const s of both){
   oathPole(s*3.182,11.829,true);oathPole(s*9.766,-12.021,false)
   logpile(s*8.34,-3,5)
   logpile(-9+s*1.31,6.974,4)
  }
  // A sagging lean-to, dismantled crosscut carriage, timber blade and sawdust.
  local(10,5.37,0,()=>{
   for(const s of both){
    solid(-2.812,0,s*3,.19,3.573,.195,ash,wood)
    solid(2.812,0,s*3,.19,s<0?2.708:.856,.195,ash,wood)
   }
   // Carry the partly collapsed roof on two exposed purlins.
   box(-2.812,3.513,.026,.121,.113,6.238,bark)
   for(let i=0;i<5;i++){
    const v=i*1.513-3,y=2.68-.117*i*i
    if(i)beam(V(2.812,2.712-.117*(i-1)**2,v-1.513),V(2.812,y+.032,v),.123,.125,bark)
    strut(-2.9,3.52,v,3,y,v,.169,bark,wood)
    if(i!==3)rect(V(0,(3.52+y)*.5,v),V(0,0,1.514),V(6.398,y-3.55,0),iron,tin)
   }
   solid(-.461,0,-.614,1.57,.865,2.815,0x6d736c,metal)
   box(-.461,.882,-.614,1.824,.095,3.507,iron,metal)
   pipe(V(-.573,.822,-.637),V(-.526,.822,-.637),.491,steel,metal,18,.001)
   for(let i=-7;i<=7;i++){
    const a=i*.173
    box(-.547,.822+.48*cos(a),-.637+.48*sin(a),.039,.082,.086,steel)
   }
   for(let j=0;j<9;j++){
    const x=rand(-2.121,1.949),z=rand(.992,2.785)
    riser(x,0,z,rand(.094,.31),rand(.367,.92),0xc59553,wood,9,.019)
   }
  })
  solid(-2.94,0,7.577,1.631,.633,1.209,iron,plaster)
  box(-2.94,.66,7.577,1.969,.192,1.421,steel,plaster)
  runes(-2.94,.433,8.199,.88,.228)
  strut(-3.12,.753,7.59,-2.887,1.029,7.552,.05,ash,wood)
  box(-3.104,.787,7.59,.25,.121,.062,iron,metal)
  resident(0,-4,0,green,0xf3a048,'axe',true)
  resident(-4.391,8.09,.704,0x65615a,blood,'rifle')
  resident(5.063,6.584,-.946,0x455349,brass,'shotgun')
 }

 function bench(x,z,angle=0){
  local(x,z,angle,()=>{
   box(0,.318,0,1.741,.069,.341,iron,metal)
   for(const x of [-.576,0,.576]){
    box(x,.41,.072,.544,.132,.459,0x643e28,wood)
    box(x,.71,-.17,.522,.71,.136,0x815238,wood)
    for(const s of both)strut(x+s*.219,.218,-.255,x+s*.219,1.055,-.247,.03,iron)
    box(x,1.076,-.258,.483,.031,.026,steel)
   }
   for(const s of both)box(s*.707,.178,0,.107,.363,.405,iron,metal)
   wall(0,0,0,1.732,.974,.507);shadow(0,0,2.323,.973)
  })
 }
 function stall(c,title,price,role){
  // Lapped plank sheds with a stone plinth, oak trusses and a striped
  // canvas fly. The coloured shutters identify each trade from outside.
  local(0,-2.104,0,()=>{
   shadow(0,0,9.28,4.31)
   solid(0,0,0,7.72,.37,2.43,0x716961,brick)
   solid(0,.37,0,7.54,2.18,2.32,0x63462f,wood)
   box(0,.41,0,7.84,.16,2.52,bark,wood)
   box(0,2.56,0,7.93,.19,2.58,tar,wood)
   for(const s of both){
    const x=s*3.78
    surface([V(x,2.55,-1.18),V(x,2.55,1.18),V(x,3.74,0)],0x967149,wood)
    for(let i=-2;i<=2;i++)box(1.858*i,1.5,s*1.17,.134,2.29,.134,tar,wood)
    rect(V(0,3.127,s*.769),V(8.26,0,0),V(0,-1.312,s*1.559),0x56453b,wood)
    for(let j=0;j<4;j++){
     const f=(j+.5)*.389
     box(0,3.797-f*.832,s*f,8.278,.073,.077,j===3?c:bark,wood)
    }
    for(const t of both){
     strut(x,3.791,0,x,2.426,t*1.59,.14,bark,wood)
     strut(t*3.62,.51,s*1.195,t*1.914,2.49,s*1.195,.135,tar,wood)
    }
    box(s*2.79,1.557,1.267,1.439,1.33,.11,tar,wood)
    for(let j=0;j<7;j++)box(s*2.79+.185*(j-3),1.556,1.336,.172,1.196,.083,j%3?c:ash,wood)
    for(const y of [1.106,2.013])box(s*2.79,y,1.394,1.268,.082,.068,iron,metal)
    strut(s*2.253,1.111,1.391,s*3.32,2.008,1.391,.083,tar,wood)
    solid(s*1.87,0,3.26,.099,2.269,.099,bark,wood)
    strut(s*1.87,2.194,3.31,s*1.87,2.861,1.195,.086,ash,wood)
    jar(s*1.491,1.97,2.851,2.343)
    box(.942*s,2.394,3.36,.042,.49,.125,iron,metal)
   }
   box(0,3.782,0,8.579,.15,.139,bark,wood)
   box(0,1.614,1.177,3.597,1.815,.104,tar,wood)
   box(0,1.474,1.287,3.553,.117,.39,bark,wood)
   sign(title,price,0,2.505,3.432,2.073,.587,'#20231f','#e5aa4f')
   for(let i=0;i<8;i++){
    const x=(i-3.5)*.469
    rect(V(x,2.529,2.29),V(.471,0,0),V(0,-.617,2.087),i%2?bone:c,wood)
    face(x,2.143,3.335,.469,.157,i%2?bone:c,wood)
   }
   box(0,2.213,3.328,3.819,.066,.049,iron,metal)
   // A child's drawing of the three stalls is tied to a pack left behind.
   if(role==='food'){
    satchel(2.616,.007,2.501,.796,.484,.446,0x664838)
    satchel(2.616,.504,2.429,.621,.424,.398,0x966743)
    wall(2.616,0,2.471,.795,.953,.476)
    stamp('crayon',2.608,.762,2.641,.405,.323,'#d2be94',()=>{
     // The dark sun hangs above the three painted roofs.
     for(let i=0;i<16;i++){
      const a=i*PI/8
      line('#b4851e',8,258+52*cos(a),79+45*sin(a),258+68*cos(a),79+61*sin(a))
     }
     g.fillStyle='#282625';g.beginPath();g.arc(258,80,42,0,PI*2);g.fill();g.strokeStyle='#dcaa29';g.lineWidth=6;g.stroke()
     line('#536537',7,31,188,166,181,395,187,479,172)
     for(let i=0;i<3;i++){
      const x=61+i*151,y=i===1?114:80
      g.fillStyle=['#b57627','#447770','#a34020'][i]
      g.fillRect(x,y,93,62)
      line('#462e25',9,x-6,y,x+45,y-21,x+99,y)
      for(const j of [0,1]){
       const u=x+12+j*49
       g.fillStyle='#d8c7b7';g.fillRect(u,y+5,23,23)
       g.fillStyle='#262225';g.fillRect(u+6,y+16,6,6)
       g.fillRect(u,y+59,4,16)
      }
      if(i!==2)line('#3d2e2b',6,x+19,y+34,x+46,y+48,x+74,y+34)
     }
     print('Papa sits here when he comes back.',219,27,'#362d26','italic')
    },64)
   }
   if(role==='repair')toolrack(0,1.737,1.293)
   if(role==='food')for(let i=-4;i<=4;i++){
    riser(i*.318,1.539,1.132,.235,.102,i%2?bone:green,metal)
    round(i*.318,1.774,1.132,.102,steel)
   }
   if(role==='ammo')for(const y of [1.6,1.909]){
    box(0,y,1.211,2.973,.076,.279,ash,wood)
    for(let j=-3;j<=3;j++)box(.359*j,y+.139,1.24,.317,.199,.259,j%2?green:ash,metal)
   }
  })
  // Three suitcase stacks replace a counter, low enough for line-of-sight.
  for(let i=-1;i<=1;i++){
   const x=i*.791
   for(let j=0;j<3;j++)satchel(x,.041+j*.271,.793,.734,.248,.496,pick([green,bark,0x743f2f]))
  }
  box(0,.891,.784,2.427,.079,.622,ash,wood)
  wall(0,0,.791,2.415,.927,.61)
  if(role==='food'){
   tinCup(-.63,.931,.772,green)
   for(let i=0;i<4;i++){
    const x=.391+i*.146
    riser(x,.932,.783,.214,.061,0x567976,glass)
    riser(x,1.145,.783,.061,.061,0x567976,glass,8,.024)
    riser(x,1.201,.783,.036,.026,bone)
   }
  }else if(role==='ammo'){
   box(.71,1.002,.786,.633,.139,.278,green,metal)
   for(let i=0;i<12;i++)riser(-.734+i*.041,.941,.844,.096,.014,brass)
  }else{
   box(.764,.998,.817,.357,.123,.224,iron,metal)
   box(.833,1.149,.718,.153,.225,.051,boot)
   for(let i=0;i<3;i++)box(-.681+i*.117,.946,.738,.047,.026,.213,steel)
  }
 }
 function depot(){
  flat(0,.022,0,21.479,21.201,0x827e74,plaster)
  for(let i=-4;i<=4;i++)flat(i*.338,.029,4.85,.323,5.97,0x806248,wood)
  row(0,-6,0,0xd58b3c,'FOOD','WATER   /   Orum 24','food',0xe59437)
  row(-6,0,half,0x467f81,'AMMO','16 RDS   /   Orum 32','ammo',0x63cddb)
  row(6,0,-half,0x985944,'REPAIRS','PARTS   /   Orum 19','repair',0xe57046)
  function row(x,z,a,c,t,p,r,accent){
   local(x,z,a,()=>stall(c,t,p,r))
   resident(x,z,a,c,accent,r,true)
  }
  for(const s of both){
   bench(s*2.52,2.469,-s*half)
   drum(s*4.223,5.671,green)
   lanternPost(s*3.34,7.013)
   strut(s*7.29,3.079,-4.86,s*7.29,3.08,5.047,.08,iron)
   solid(4.012*s,0,4.398,.105,3.415,.105,iron,metal)
   rect(V(2.109*s,3.698,-.109),V(0,0,9.02),V(4.212*s,-.816,0),s<0?0x6b725f:0x8f603a,wood)
   for(const z of [-4.514,4.375])strut(4.11*s,3.308,z,0,4.079,z,.037,boot)
  }
  strut(0,4.079,-4.5,0,4.079,4.5,.056,iron)
  for(const z of [-3,0,3])jar(0,3.216,z,4.107)
  for(const s of both)strut(4.021*s,3.374,4.382,3.333*s,3.086,7.125,.042,iron)
  box(0,3.108,7.096,6.967,.177,.179,ash,wood)
  sign('LINDENMARKT','NIGHT MARKET',0,3.127,7.19,2.54,.57,'#22454a')
  // The sign of the eclipse, in yellow enamel on an iron disk.
  const x=3.34,y=2.482
  pipe(V(x,y,7.144),V(x,y,7.232),.389,tar,metal,10)
  pipe(V(x,y,7.23),V(x,y,7.246),.389,tar,undefined,10,0)
  pipe(V(x,y,7.248),V(x,y,7.252),.331,0xe8c560,undefined,12,0)
  pipe(V(x,y,7.253),V(x,y,7.255),.265,boot,undefined,12,0)
  for(let j=0;j<16;j++){
   const u=(j-7.5)*.409
   surface([V(u-.166,3.05,7.117),V(u+.166,3.05,7.117),V(u-.06,2.75-(j%3)*.062,7.095)],[blood,bone,green,brass][j%4],wood)
  }
  sign('NO WEAPONS','PAST THE LINE',-3.34,1.549,7.089,1.13,.465,'#7f2f1e')
  for(let j=-5;j<=5;j++)flat(j*.528,.043,7.269,.434,.143,0xf6bc5a)
  hearth(0,2)
 }

 function conduit(x,z,len,c){
  pipe(V(x,.59,z),V(x,.59,z+len),.269,c,metal,10)
  for(let i=0;i<=len;i+=2){
   pipe(V(x,.59,z+i-.041),V(x,.59,z+i+.046),.31,iron,metal,10)
   box(x,.164,z+i,.575,.326,.244,iron,plaster)
  }
  wall(x,0,z+len/2,.612,.932,len)
 }
 function valve(x,y,z){
  pipe(V(x,y-.36,z),V(x,y,z),.094,iron,metal)
  pipe(V(x,y,z),V(x,y,z+.227),.064,blood)
  for(let j=0;j<12;j++){
   const p=i=>V(x+.227*cos(i*PI/6),y+.227*sin(i*PI/6),z+.219)
   pipe(p(j),p(j+1),.029,blood,metal)
   if(j%3===0)pipe(p(j),V(x,y,z+.219),.019,blood)
  }
 }
 function controls(){
  solid(0,.031,0,4.137,1.933,.521,0x4c6663,metal)
  solid(0,.03,.424,4.237,.834,.593,0x444f4b,metal)
  box(0,.892,.477,4.243,.124,.577,tar,metal)
  for(let i=-3;i<=3;i++){
   const x=i*.556
   box(x,1.42,.282,.477,.893,.047,0x7b867e,metal)
   box(x,1.57,.323,.36,.271,.061,boot)
   face(x,1.567,.354,.303,.189,bone)
   beam(V(x,1.483,.362),V(x+rand(-.134,.095),1.634,.363),.012,.01,blood)
   for(let j=0;j<4;j++){
    const q=x-.157+j*.105
    box(q,1.18,.312,.061,.122,.055,boot)
    box(q,1.175,.345,.035,.038,.039,steel)
    riser(q,.961,.611,.033,.031,j===1?0xff7435:j===3?0x8ed9d2:iron,j%2?lit:metal)
   }
  }
  box(-.281,1.482,.362,1.131,.708,.047,iron)
  stamp('floodmap',-.281,1.482,.388,1.107,.692,'#c1b38c',()=>{
   for(let i=0;i<15;i++)line('#918165',2,31+i*32,18,27+i*32,237)
   for(let i=0;i<7;i++)line('#918165',2,19,27+i*32,479,27+i*32)
   line('#385968',21,261,16,362,84,347,122,389,156,434,227)
   line('#521c11',4,45,199,166,115,218,143,317,148,387,117)
   line('#732c1b',9,372,94,407,138);line('#732c1b',9,366,143,414,92)
   print('HOCHWASSER 2042',44,35,'#472112','bold',262)
  },130)
  for(const x of [-.634,.176])box(x,1.817,.399,.065,.031,.014,blood)
  tinCup(1.268,.96,.471,0x834d32)
 }
 function dinghy(){
  // A caulked hull built cross-section by cross-section. It is still moored.
  const ends=[[-1.871,.21,.386],[-1.024,.526,.276],[.524,.571,.258],[1.409,.392,.31],[1.886,.015,.536]]
  for(const s of both)for(let i=1;i<ends.length;i++){
   const [a,b,c]=ends[i-1],[d,e,f]=ends[i]
   surface([V(b*s,c,a),V(e*s,f,d),V(e*.67*s,-.21,d),V(b*.67*s,-.21,a)],0x4d6d67,wood)
   strut(b*s,c,a,e*s,f,d,.065,bone,wood)
   strut(b*.887*s,c*.496,a,e*.887*s,f*.496,d,.045,ash,wood)
  }
  for(let i=-1;i<=1;i++)box(0,.146,.91*i,.857,.062,.215,bark,wood)
  box(0,.081,-1.869,.404,.616,.05,green,wood)
  strut(-.489,.18,-1.449,.295,.213,1.514,.036,ash,wood)
  strut(-.297,.225,1.338,.392,.204,-1.449,.036,bark,wood)
  // The two oarlocks have been chained shut. A damp ledger lies on a thwart.
  for(const s of both){
   riser(.553*s,.263,.442,.135,.029,iron,metal)
   for(let i=0;i<8;i++){
    const x=s*(.548-i*.026),y=.367-sin(i*.48)*.109
    box(x,y,.438,.053,.037,i%2?.027:.069,i%2?steel:iron)
   }
  }
  flat(0,.183,.921,.427,.209,bone)
  for(let j=-1;j<=1;j+=2)for(let i=0;i<6;i++){
   flat(.091*j,.185,.844+i*.031,.131,.009,bark)
  }
  wall(0,-.238,0,1.037,.617,3.482)
 }
 function pump(){
  local(-4,-5.18,0,()=>{
   room(0,0,10,8)
   flat(0,.031,0,10,8,0x7d827c,plaster)
   box(0,3.626,0,10.63,.274,8.43,0x727976,tin)
   solid(0,0,-4,10.154,3.517,.238,steel,plaster)
   for(const s of both){
    solid(5*s,0,0,.194,3.485,8.209,0x9c785e,brick)
    solid(3.089*s,0,4,3.931,1.16,.214,steel,plaster)
    solid(3.089*s,2.555,4,3.931,.957,.214,steel,plaster)
    for(let j=0;j<4;j++){
     const x=(1.624+j*.943)*s
     kit.cameraPanel(x,1.869,4,.913,1.325,.066,0x637a7e,glass)
     box(x+s*.457,1.854,4,.064,1.427,.14,iron,metal)
    }
    solid(1.147*s,0,4,.193,3.497,.323,green,metal)
    box(3.08*s,.625,4.122,3.987,.221,.071,0x1b787a)
    box(0,3.53,s*4.244,10.683,.183,.109,0x394f4e,metal)
    for(let i=0;i<11;i++)box(5*s,3.932,-3.839+i*.767,.044,.882,.044,iron)
    box(s*5,4.327,0,.041,.053,7.827,iron)
    cot(3.92*s,-1.601)
    cot(3.92*s,1.178)
    jar(2.252*s,2.756,-1.626,3.477,0x89cec1)
   }
   local(0,-3.564,0,controls)
   local(5.159,0,half,()=>{
    // A flood gauge, pressure header and intake grille face the causeway.
    sign('BRUNNENWERK','DEEP WATER',-.226,2.661,.117,1.43,.524,'#7c3326')
    for(const y of [.654,1.248]){
     pipe(V(-3.654,y,.144),V(3.775,y,.144),.136,0x39575a,metal,9)
     for(const i of [-3,-1,1,3])pipe(V(i-.058,y,.144),V(i+.058,y,.144),.186,iron,metal,10)
    }
    valve(1.381,1.664,.24)
    for(const x of [-3.633,3.757])riser(x,0,.131,2.03,.133,green,metal)
    box(2.784,1.489,-.026,.304,2.597,.159,tar)
    for(const dx of [-.524,.524])box(-.226+dx,2.661,.038,.091,.356,.219,iron)
    for(let i=0;i<16;i++)box(2.784,i*.159+.293,.068,i%5===0?.261:.122,.056,.037,i<10?bone:brass)
    box(-2.662,2.497,.047,1.57,.925,.196,tar)
    for(let i=0;i<7;i++)box(-2.662,2.135+i*.123,.164,1.539,.058,.068,steel,metal)
    box(0,1.858,.029,7.778,.162,.049,0x557f77)
   })
   kit.cameraPanel(0,3.065,4,2.316,.886,.198,iron,metal)
   jar(0,2.544,4.282,3.534)
   // Sheet metal vent stack and aerial above the sleeping quarters.
   box(-1.229,4.231,-1.183,3.671,1.029,1.653,0x71827d,tin)
   for(let i=0;i<7;i++)box(-1.229,3.859+i*.118,-.329,3.099,.059,.085,tar)
   riser(3.688,3.671,-2.022,6.719,.057,steel)
   for(let i=0;i<6;i++)box(3.688,8.839+i*.266,-2.022,1.717-.21*i,.031,.047,steel)
   riser(3.688,10.39,-2.022,.19,.075,0xf03619,lit)
  })
  for(const s of both){
   conduit(-11.999+s*.401,-8,14,0x416965)
   valve(-11.999+s*.401,1.219,.611)
   riser(-11.999+s*.401,.581,6,1.14,.263,green,metal)
   drum(-8+s*.375,.496,blue)
  }
  // Intake tanks. Wide safety lip, guard rails, pressure lines and catwalks.
  for(const z of [-5.486,5.486]){
   riser(16,-1.429,z,2.194,2.43,steel,plaster,20)
   riser(16,.724,z,.205,2.543,iron,metal,20)
   round(16,.694,z,2.384,0x3f5550,glass,20)
   for(let i=0;i<20;i++)local(16,z,i*PI/10,()=>{
    box(0,1.789,2.347,.773,.053,.052,0xaf7129,metal)
    if(i%2===0)box(0,1.32,2.337,.061,.884,.061,iron,metal)
   })
   box(16,1.021,z,.433,.133,5.158,iron,tin)
   valve(16,1.371,z)
   wall(16,0,z,4.681,1.773,4.83)
  }
  for(let i=0;i<32;i++)box(2.243+i*.269,-.008,0,.261,.087,2.412,pick([ash,bark,0x7d6857]),wood)
  for(let i=0;i<60;i++)box(12,-.012,-7.865+i*.267,2.406,.089,.255,pick([ash,0x87715f]),wood)
  box(13.589,-.011,0,.802,.079,2.431,ash,wood)
  for(const s of both){
   box(6.33,-.056,s*.891,8.876,.141,.143,bark,wood)
   box(12+s*.894,-.056,0,.142,.139,15.985,iron,metal)
   for(let i=0;i<4;i++){
    const x=2.358+i*2.718,z=s*1.193
    riser(x,-1.233,z,2.32,.056,iron,metal)
    if(i>0)pipe(V(x-2.719,1.038,z),V(x,1.038,z),.039,0xd49d44,metal)
    if(i>1)pipe(V(x,-.367,z*1.153),V(x+.792,-.367,z*1.153),.303,blue,metal,12)
   }
   wall(6.43,0,s*1.194,8.226,1.039,.072)
   riser(10.764,-.804,4+s*.341,1.831,.036,steel)
   strut(12+s*.671,.054,-6.962,11+s*.501,1.596,-9.064,.026,ash,wood)
   strut(11+s*.501,1.596,-9.064,11+s*.504,-.095,-9.067,.006,iron)
   for(const v of [-7,-3,3,7]){
    riser(13.055,-1.144,v,2.236,.079,iron,metal)
    if(abs(v)===7)jar(13.056,1.248,v,1.317)
   }
  }
  for(let i=-3;i<=3;i++)box(10.766,.107+i*.268,4,.068,.042,.744,steel,metal)
  for(let i=0;i<20;i++){
   const a=3.149+i*.216,b=a+.4
   strut(a,1.047,-1.209,b,.083,-1.299,.009,bone)
   strut(b,1.047,-1.211,a,.083,-1.292,.009,ash)
   if(i%2===0)box(a,.973,-1.219,.095,.104,.085,brass)
  }
  local(9.997,4,0,dinghy)
  strut(10.073,.488,5.746,10.765,.232,4.342,.017,bone,wood)
  strut(10.072,.333,2.24,10.765,.313,3.653,.017,bone,wood)
  lanternPost(1.908,1.563)
  hearth(-4,3)
  bench(-6.293,3.068,half)
  resident(-4,-4,0,0xb0b6ac,0x6fc9ee,'operator',true)
  resident(11.915,-4.634,2.976,green,0x53bed3,'angler')
 }

 const film=glass.clone()
 film.transparent=true;film.opacity=.32;film.depthWrite=false;film.forceSinglePass=true
 function planter(x,z,plant){
  // Spent tyres with soil packed inside, small ribs and a curled leaf silhouette.
  riser(x,0,z,.216,.386,boot,undefined,10,.383)
  riser(x,.212,z,.062,.383,0x343734,undefined,10,.302)
  round(x,.249,z,.301,0x492f1a,wood)
  const leaf=plant===0?0x78a044:plant===1?0x6f8246:0x91a651
  for(let j=0;j<7;j++){
   const a=j*PI*2/7+rand(-.15,.15),h=rand(.238,.547)
   const p=(u,v,y)=>V(x+u*cos(a)-v*sin(a),.245+y,z+v*cos(a)+u*sin(a))
   surface([p(0,0,0),p(.112,-.075,h*.54),p(.31,0,h),p(.184,.082,h*.61)],j%2?leaf:0x556432)
  }
  if(plant===1){
   riser(x,.219,z,.893,.011,bark)
   for(let i=0;i<3;i++)riser(x+.074*sin(i*2),.516+i*.127,z+.064*cos(i*2),.111,.072,blood,undefined,7,.029)
  }
 }
 function greenhouse(crop){
  const w=2.688,h=2.934,d=5.418,n=10
  function p(i,z){return V(w*cos(PI*i/n),.377+h*sin(PI*i/n),z)}
  for(let i=0;i<n;i++){
   if(i!==3+crop)surface([p(i,-d),p(i+1,-d),p(i+1,d),p(i,d)],0xc9e5d2,film)
   for(let j=-3;j<=3;j++)pipe(p(i,d*j/3),p(i+1,d*j/3),.044,iron,metal,5)
  }
  // The curved film dips below the flat collision slab near both sides.
  room(0,0,5.283,10.728,'dirt',false)
  for(const s of both){
   solid(w*s,0,0,.093,.396,2*d,bark,wood)
   wall(w*s,.31,0,.073,1.47,d*2)
   for(let i=1;i<=3;i++)pipe(p(i*s+(s<0?n:0),-d),p(i*s+(s<0?n:0),d),.03,steel)
   solid(s*1.369,0,0,1.01,.106,d*2-.821,bark,wood)
   for(let i=-4;i<=4;i++)planter(s*1.369,i*1.024,(crop+(s>0?1:0))%3)
   for(let i=0;i<3;i++){
    const v=s*d
    for(const j of both){
     const a=(j===1?i:n-i),b=a+j
     surface([p(a,v),p(b,v),V(p(b,v).x,0,v),V(p(a,v).x,0,v)],0xc5d9c2,film)
    }
   }
   for(const v of [d,-d]){
    solid(1.073*s,0,v,.095,3.042,.105,green,metal)
    wall(s*1.879,0,v,1.56,1.641,.076)
   }
   box(0,2.739,s*d,2.313,.128,.156,iron,metal)
   jar(0,2.578,s*d,3.239,0xe2be67)
   box(s*1.44,.465,d-.246,.051,.927,.056,ash,wood)
   sign(['BEETS','TOMATO','SAGE'][(crop+(s>0?1:0))%3],'',s*1.44,.864,d-.208,.454,.149,'#9c885e','#2e3022')
  }
  shadow(0,0,1.4,10.457,.032)
 }
 function silo(){
  const r=2.058
  riser(0,0,0,10.345,r,0x9b9c85,tin,20)
  riser(0,10.342,0,1.443,2.183,0x63392c,metal,20,.243)
  wall(0,0,0,3.848,11.676,3.849)
  for(let y=1;y<=10;y+=1.5)riser(0,y,0,.107,r+.042,iron,metal,20)
  for(let i=0;i<20;i++)local(0,0,i*PI/10,()=>{
   box(0,8.953,2.473,.792,.094,.936,iron,tin)
   box(0,9.911,2.865,.942,.047,.046,steel)
   box(0,9.52,2.868,.063,1.07,.069,iron)
   if(i>4&&i<17)box(0,9.432,2.795,.901,.862,.145,green,wood)
  })
  for(const s of both){
   box(s*.304,4.57,2.336,.077,9.187,.076,iron,metal)
   box(s*1.084,10.176,2.09,.105,2.413,.105,ash,wood)
  }
  for(let i=0;i<29;i++)box(0,.265+i*.308,2.336,.694,.046,.056,steel,metal)
  box(0,11.303,2.281,2.917,.186,1.96,0x704236,tin)
  jar(.493,10.874,2.849,11.239)
  riser(0,11.649,0,3.139,.066,iron)
  surface([V(0,14.755,0),V(1.072,14.517,.195),V(2.823,14.689,-.165),V(0,13.526,0)],0x7c9e47,wood)
 }
 function scarecrow(x,z){
  solid(x,0,z,.118,2.176,.118,ash,wood)
  strut(x-.922,1.67,z,x+.922,1.592,z,.082,bark,wood)
  riser(x,.973,z,.727,.311,0x6a5635,wood,9,.206)
  riser(x,1.697,z,.362,.137,boot,undefined,10,.169)
  riser(x,1.957,z,.163,.187,green,metal,10,.019)
  pipe(V(x,1.815,z+.137),V(x,1.734,z+.254),.114,iron,metal)
  for(const s of both){
   pipe(V(x+s*.19,1.608,z),V(x+s*.773,1.555,z),.141,green,wood,7,.106)
   box(x+.073*s,1.898,z+.138,.122,.084,.047,0x987542,glass)
   strut(x+s*.193,1.545,z+.047,x+s*.83,1.394,z+.076,.032,ash,wood)
   for(let j=0;j<5;j++)strut(x+s*.739,1.579,z,x+s*rand(.821,1.076),rand(1.422,1.717),z+rand(-.113,.163),.014,brass,wood)
  }
  for(let i=0;i<4;i++)box(x,1.173+i*.117,z+.27-i*.021,.053,.044,.032,tar)
 }
 function notice(){
  box(3,1.479,-1.898,1.958,1.027,.108,bark,wood)
  for(const [i,[title,text]] of [['TWO CUPS OF BEANS','for lamp oil.'],['WHO TOOK','the spade again?'],['NIGHT SHIFT','Meet at the silo.'],['SOUP’S HOT.','Bring a cup.'],['KATYA, I’M SORRY.','I thought we’d only have to dig one.'],['NEED A TARP','The roof’s leaking.']].entries()){
   const x=2.398+(i%3)*.596,y=1.708-floor(i/3)*.462
   stamp('note'+i,x,y,-1.839,.516,.392,i%2?'#b69f79':'#d1c39e',()=>{
    print(title,75,77,'#54281b')
    line('#5f4b36',5,71,121,442,117)
    print(text,178,59,'#31291f','italic')
   },45)
   box(x,y+.163,-1.836,.026,.032,.031,blood)
  }
 }
 function farm(){
  local(0,-6.086,0,()=>{
   gabledHall(false)
   sign('IDUNN’S GARDEN','APFELHOF',0,3.113,4.17,2.61,.47,'#384d33')
   for(const s of both){
    timberTable(s*2.374,-.165,4.723,true)
    solid(s*3.592,0,-.165,.455,.452,4.287,bark,wood)
    // The drying line is bolted to the rafters above the two long tables.
    box(2.23*s,3.239,-.461,3.395,.061,.063,bark)
    for(const x of [1.02,3.593])box(s*x,3.269,-.234,.059,.056,.487,iron)
    for(let i=0;i<7;i++){
     const x=(.806+i*.493)*s,y=rand(2.296,2.513)
     riser(x,y,-.461,3.241-y,.013,bone)
     riser(x,y-.209,-.461,.294,.117,i%3===0?blood:green,wood,7,.043)
     riser(x,y+.039,-.461,.055,.055,brass)
    }
   }
   // Stove and kettle, discoloured chimney and drying line.
   solid(-3.07,0,-3.164,2.131,.836,1.113,0x423f34,brick)
   box(-3.09,.856,-3.173,2.298,.077,1.181,iron,metal)
   box(-3.139,.432,-2.588,.674,.409,.077,boot)
   face(-3.137,.431,-2.541,.539,.242,gold,fire)
   shine(-3.13,.43,-2.534,0xff8034,.61)
   riser(-3.607,.886,-3.498,5.342,.192,boot,metal)
   riser(-3.607,6.214,-3.498,.156,.287,bark,metal)
   riser(-2.719,.897,-3.005,.452,.245,iron,metal,10,.322)
   round(-2.719,1.312,-3.005,.306,0x784830)
   for(const s of both)box(-2.719+.339*s,1.274,-3.005,.148,.067,.082,tar)
  })
  notice()
  for(const s of both){
   wall(9.642*s,0,8.713,5.52,1.238,.108)
   local(9.68*s,-2.314,0,()=>greenhouse(s===1?0:1))
   drum(6.883*s,3.534,blue,true);drum(6.109*s,3.457,green,true)
   scarecrow(s*5.774,8.376)
   for(let i=0;i<5;i++){
    box(s*(6.92+i*1.361),.774,8.761,.113,1.637,.129,ash,wood)
    if(i<4)for(const y of [.44,1.129])box(s*(7.601+i*1.361),y,8.715,1.359,.118,.093,bark,wood)
   }
  }
  local(-8.314,-12.243,0,silo)
  local(6.314,-12.613,half,()=>greenhouse(2))
  hearth(0,2)
  bench(-2.365,2.934,half)
  lanternPost(2.747,5.068)
  resident(0,-4,0,0xb38947,0xa9d763,'grower',true)
  resident(-9.674,2.399,.754,green,0xe5d987,'gardener')
 }
 const build={hall:sawmill,depot,pump,green:farm}
 for(const a of places){
  if(!Object.hasOwn(build,a.id))continue
  site={group:new T.Group(),a,people:[],queue:[]}
  site.group.name=a.name
  kit.historic(a.id!=='depot')
  local(a.x,a.z,0,()=>{build[a.id]();marketWorks(kit,a)})
  kit.historic(true)
  flush(site.group)
  kit.staticWorld(false)
  for(const p of site.queue)person(...p)
  kit.staticWorld(true)
  scene.add(site.group);sites.push(site)
 }
 return (t,cam,indoors)=>{
  if(!cam)return
  const staffRange=campRange(cam.opticZoom||0,scene.fog?.density)
  const range=max(min(196,2.65/(scene.fog?.density||.012)+18),staffRange)
  for(const {a,group,people,flame} of sites){
   const d2=(cam.x-a.x)**2+(cam.z-a.z)**2
   group.visible=!indoors&&d2<range*range
   if(!group.visible)continue
   flame.visible=d2<6400
   for(const {actor,head,top,angle,phase} of people){
    actor.visible=d2<staffRange*staffRange
    if(!actor.visible)continue
    const dx=cam.x-actor.position.x,dz=cam.z-actor.position.z,u=t+phase
    const yaw=atan2(dx,dz)-angle,delta=atan2(sin(yaw),cos(yaw))
    const near=dx*dx+dz*dz<24&&abs(delta)<1.98
    top.position.y=.0065*sin(u*2.3);top.rotation.y=.046*sin(u*.973)
    head.rotation.x=.032*sin(1.824*u)+.017*cos(.62*u)+(near?.047:0)
    head.rotation.y=near?min(1,max(-1,delta)):.265*sin(u*.629)+.091*cos(u*1.346)
    head.rotation.z=.031*sin(u*1.586)
   }
  }
 }
}
