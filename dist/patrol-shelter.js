// The same regulation groundsheet and pair of bedrolls survive inside
// very different field repairs. +Z faces the fire. +U faces the open yard.
import {rng} from './sector.js'
import {watchPattern} from './watch-works.js'
import {patrolFittings} from './patrol-fittings.js'

const sides=[-1,1],tar=0x292827,iron=0x555759,wood=0x946f4b,rope=0xb09a71,
      brass=0xd0a158,bone=0xd5cfb5,rust=0x964534,coal=0x383330,ice=0xe4eff0
// Interior cross section of the fly, from the far rail to the yard rail.
// The raised strip at a collection desk admits light through a louvre.
// Hunters can strike their ridge without dismantling the end trestles.
function profile({reserve,wolf,toll,ledger,north,west,east,south,depth,wear,signal}){
 const lift=north?.14+depth*.07:west?.14:east?-.04:south?.05:0
 const H=.51+lift+.14*wear
 if(reserve){
  if(toll)return [[-1.24,0],[-.82,H*.62],[.82,H*.62],[1.24,0]]
  return [[-1.24,0],[-.86,H*.51],[0,H*.78],[.86,H*.51],[1.24,0]]
 }
 if(wolf){
  const x=east?-.41:west?.24:(wear-.5)*.68
  return [[-1.24,0],[x,H+(east?.19:.24)+.214*wear+.119*signal],[1.24,0]]
 }
 if(toll){
  if(ledger)return [[-1.24,0],[-.5+.55*wear,H*.38],[-.5+.55*wear,H+.18],[1.24,.11]]
  return [[-1.24,0],[-1.24,H*.69],[1.24,.09]]
 }
 // A cut-down freight fly. One side is a full sheet. A shorter piece
 // reaches from the high pole down to the nearest rail.
 if(ledger)return [[-1.24,.08],[-.35-wear*.64,H+.31],[.83,H*.48],[1.24,0]]
 return [[-1.24,0],[.38+wear*.56,H+.17],[1.24,.045]]
}

export function patrolShelter(kind,k){
 const [,region,crew,post,task,band]=kind.split('/')
 const team=+crew,depth=+band,reserve=task==='rest',ledger=task==='ledger'
 const wolf=team===7,toll=team===1
 const north=region==='n',west=region==='w',east=region==='e',south=region==='s'
 const roll=rng(19427*(+post+11)+(reserve?30479:0))
 const hand=reserve||+post%2===0?1:-1
 const wear=roll(),eave=2.025+roll()*.092
 const {run,box,quad,front}=k
 const trim=wolf?bone:toll?brass:rust
 const wall=wolf?(north?0xadb6ae:west?0x7e8568:0x948566):toll?0x9a886e:0x6d6e70
 const fly=west?0x75835c:east?0x9f9175:north?0xa3afb9:south?0xa47650:0x837952
 const base=toll?0x584539:wolf?0x504e3e:0x373739
 const frame=toll?wood:wolf?0x6b543d:iron
 const mark=toll?'planks':'web'
 const point=(u,y,z)=>[hand*u,y,z]
 const rod=(a,b,r,c=frame)=>run(c,a,b,r,r,4,true)
 const bar=(u,y,z,w,h,d,c=frame,skin='cedar')=>box(c,u*hand,y,z,w,h,d,skin)
 const signal=wolf&&region!=='mid'?watchPattern(post).v:0
 const cut=profile({reserve,wolf,toll,ledger,north,west,east,south,depth,wear,signal})
 const face=1.574,over=reserve?.12:west?.62:toll?.51:wolf?.31:.22+.18*wear
 const tip=face+over,tail=-face-(north?.19:.11)
 const hood=west?.19:reserve?.04:.08
 const edge=([u,v],z)=>point(u,eave+v-Math.max(0,z-face)*hood,z)
 const hem=([u,v],z)=>point(u,eave-.024,z)
 const side=(s,y,z)=>point(1.24*s,y,z)
 const course=south?.66:west?.79:.51
 // Sewn ends, timber corner posts, a reinforced skirt and a rolled door.
 front(0,eave/2,-face,2.48,eave,wall,mark)
 for(const s of sides){
  const x=s*hand
  front(.962*x,eave/2,face,.556,eave,wall,mark)
  front(.961*x,course/2,face+.003,.551,course,base,mark)
  for(const z of [-face,face]){
   bar(1.241*s,eave/2,z,.108,eave+.14,.106,frame)
   bar(1.241*s,.29,z,.137,.27,.139,iron,'case')
   bar(1.241*s,eave-.27,z,.119,.072,.121,trim,'web')
  }
  for(const [lo,hi,c,skin] of [[0,course,base,west?'lichen':mark],[course,eave,wall,mark]])
   quad(c,[side(s,lo,-face),side(s,lo,face),side(s,hi,face),side(s,hi,-face)],skin)
  // A low kick rail, and ballast only where the wind can reach the fly.
  bar(1.274*s,.19,0,.089,.205,3.13,base,'cedar')
  bar(1.257*s,eave-.043,0,.091,.098,3.21)
  if(toll){
   bar(.696*s,1,face+.012,.082,2.015,.081)
   bar(1.262*s,.78,-.42,.082,1.45,.14)
  }else{
   rod(point(.709*s,.073,face+.037),point(.705*s,eave-.06,face+.037),.056,base)
   for(const y of [.41,1.65])bar(.714*s,y,face+.037,.124,.062,.127,trim,'web')
   // The field seam runs behind the pocket on the front panel.
   bar(1.246*s,1.18,-.22,.023,1.48,.104,base,'web')
  }
  if(!reserve){
   // Vent hatch in the lee of the eave.
   quad(tar,[side(s,.91,-1.27),side(s,.91,-.52),side(s,1.33,-.52),side(s,1.33,-1.27)].map(([a,b,c])=>[a+x*.011,b,c]),'vent')
   const lip=(u,y,z)=>point(u*s,y,z)
   quad(trim,[lip(1.25,1.35,-1.302),lip(1.25,1.35,-.474),lip(1.397,1.27,-.474),lip(1.397,1.27,-1.302)],'web')
  }
 }
 bar(0,eave-.017,face,2.54,.096,.12)
 run(base,[-.77,eave-.06,1.64],[.77,eave-.06,1.64],.071,.071,7,true)
 for(const s of sides)run(trim,[s*.48,eave-.06,1.64],[s*.55,eave-.06,1.64],.076,.076,7)

 // Close the two gables against the same sections used for the outer
 // skin. The lower line of the hood stays clear of the open door.
 const span=[tail,-face,-.82,0,.82,face,tip]
 let support=eave,peak=cut[0]
 for(let j=1;j<cut.length;j++){
  const a=cut[j-1],b=cut[j],upright=a[0]===b[0]
  if(b[1]>peak[1])peak=b
  if(a[0]<=0&&b[0]>=0)support+=a[1]+(b[1]-a[1])*(-a[0])/(b[0]-a[0])
  for(const z of [-face,face]){
   if(!upright)quad(toll?base:wall,[hem(a,z),hem(b,z),edge(b,z),edge(a,z)],mark)
   rod(edge(a,z),edge(b,z),.053)
  }
  const sag=toll||upright?0:.064+.046*wear
  const p=(a,i)=>{
   const q=edge(a,span[i])
   if(i===2||i===4)q[1]-=sag
   return q
  }
  for(let i=0;i<6;i++){
   const patch=!toll&&!wolf&&j===1&&(i===2||i===3)
   const c=upright?iron:patch?0x965645:toll?0x6c6557:j===1?fly:wall
   quad(c,[p(a,i),p(a,i+1),p(b,i+1),p(b,i)],upright?'vent':toll?'slates':'web')
  }
  for(const z of [tail,tip])rod(edge(a,z),edge(b,z),.056,base)
  if(j===1)rod(edge(a,tail),edge(a,tip),.042)
  rod(edge(b,tail),edge(b,tip),.047)
 }
 const [u,h]=peak,top=eave+h
 const peakAt=z=>edge(peak,z)
 if(!reserve&&wolf){
  for(const z of [-face,face]){
   for(const s of sides){
    // A crossed trestle overhangs the gable. Lash the projecting tips.
    const foot=point(s*1.38,eave-.105,z+.091)
    const end=point(u+.22*(u-s*1.24),top+h*.22,z+.091)
    rod(foot,end,.067,wood)
    rod(end,point(u+.15*(u-s*1.24),top+h*.15,z+.091),.07,bone)
   }
   bar(u,top,z+.087,.192,.15,.175,tar,'web')
  }
 }else if(!reserve&&toll){
  // End-grain braces under the extended counter roof.
  for(const s of sides){
   rod(point(s*1.23,1.63,face),point(s*1.23,eave,tip-.056),.048)
   bar(s*1.23,eave,face+over/2,.09,.09,over+.12)
  }
  bar(0,eave+.012,tip,2.55,.177,.086,base)
  for(const s of sides)bar(s*.94,eave+.01,tip+.046,.47,.139,.009,brass,'hazard')
  if(ledger)bar(.14,eave+.266,face+.01,.53,.166,.028,iron,'vent')
 }else if(!reserve){
  for(const z of [-face,face]){
   rod(point(u,eave,z+.04),point(u,top+.19,z+.04),.051,iron)
   bar(u,top+.145,z+.04,.129,.064,.13,rust,'web')
  }
  // A second salvaged panel is laced to a high extension pole.
  for(const z of [-1.33,0,1.33]){
   const start=peakAt(z)
   rod([start[0],start[1]+.018,z],point(-1.238,eave+cut[0][1]+.034,z),.024,rope)
  }
 }
 // Read the same instrument choice as the adjacent watch screen.
 // A plain spotting post has a low glare hood. A powered receiver has
 // an insulated cable leading from the gable to a short folded dipole.
 if(wolf&&!reserve){
  if(!signal){
   const high=top-.14
   bar(u,high-.085,face+.022,.47,.168,.077,tar,'vent')
   const visor=(x,z)=>point(u+x,high-(z-face)*.23,z)
   quad(base,[visor(-.31,face),visor(.31,face),visor(.39,tip+.2),visor(-.39,tip+.2)],'web')
   for(const s of sides)rod(visor(.31*s,face),visor(.39*s,tip+.2),.027)
  }else{
   const x=-1.24,z=-face,high=top+(signal===1?.39:.71)
   rod(point(x,eave,z),point(x,high,z),.04,iron)
   for(const v of [eave+.08,high-.27])bar(x,v,z,.12,.116,.115,bone,'case')
   rod(point(x,high-.25,z),point(u,top,-face),.015,tar)
   if(signal===2){
    rod(point(x,high,z-.41),point(x,high,z+.43),.031,iron)
    for(const c of [-.39,.41])rod(point(x-.22,high,z+c),point(x+.22,high,z+c),.023,bone)
   }else rod(point(x,high,z),point(x+.16,high+.41,z+.12),.018,bone)
  }
 }
 if(toll&&!ledger&&!reserve){
  // The scale's folding arm carries the load back to the corner post.
  const arm=eave+.44+wear*.28
  const a=point(1.24,arm,face),b=point(1.24,arm,tip+.314)
  rod(point(1.24,eave,face),a,.062,iron)
  rod(a,b,.065,wood)
  rod(point(1.24,eave+.09,face),point(1.24,arm,tip+.065),.043,iron)
  bar(1.24,arm,tip+.258,.16,.181,.15,brass,'case')
  k.hose(iron,.024,b,point(1.24,arm-.21,tip+.314),point(1.24,arm-.29,tip+.37),point(1.24,arm-.23,tip+.443))
 }
 if(north&&depth>2){
  // A broken crust follows the actual slope. The leeward rail carries
  // more snow, with the last melt hanging clear of the opening.
  const load=.032+depth*.03
  const crust=(a,z)=>{
   const p=edge(a,z)
   p[0]*=1.037
   p[1]+=.046+load*(1.05+.36*a[0]+.24*Math.cos(3*z+wear*6))
   return p
  }
  const breaks=[tail,-.83,.46,tip]
  for(let j=1;j<cut.length;j++){
   const a=cut[j-1],b=cut[j]
   if(a[0]===b[0])continue
   for(let t=1;t<breaks.length;t++){
    const l=breaks[t-1],r=breaks[t]
    quad(ice,[crust(a,l),crust(a,r),crust(b,r),crust(b,l)],'ice-crust')
    for(const end of [a,b])if(Math.abs(end[0])===1.24||end===peak&&end===a)
     quad(ice,[edge(end,l),edge(end,r),crust(end,r),crust(end,l)],'ice-crust')
   }
   for(const z of [tail,tip])quad(ice,[edge(a,z),edge(b,z),crust(b,z),crust(a,z)],'ice-crust')
  }
  for(const s of sides){
   const h=eave+cut[s<0?0:cut.length-1][1]
   for(let i=0;i<6;i++){
    const z=-1.41+(.45+roll()*.13)*i
    run(ice,point(s*1.276,h+.05,z),point(s*1.28,h-.055-roll()*.23,z+.016),.041,.002,4)
   }
   // A continuous bank catches in the skirt, tapering towards one end.
   // The roots of the faces disappear into the ground along the full run.
   let last
   for(let j=0;j<8;j++){
    const z=(j-3.5)*.49,drift=(.41+roll()*.56)*(1.12+(j-4)*s*.12)
    const end=Math.min(1,j*.59,(7-j)*.56)
    const y=end*(.023+load*2.91*drift)-.04
    const bank=[point(s*1.21,y,z),point(s*(1.351+.092*drift*end),y*.59,z+.045),
     point(s*(1.46+.44*drift*end),-.093,z+.107)]
    if(j)for(let l=0;l<2;l++)quad(0xcad2d2,[last[l],bank[l],bank[l+1],last[l+1]],'web')
    last=bank
   }
  }
 }
 if(west||region==='mid'||north&&depth<=2){
  // A split lean-to shelters the kit on the side wall. In the marsh,
  // the gutter falls towards the rear stake, away from the bunks.
  const wide=west?.55+.075*depth:.38+.16*wear
  for(const s of sides){
   const w=1.23+(s===1?wide:wide*.57)
   const a=cut[s<0?0:cut.length-1]
   const lip=z=>point(s*w,eave+.055+.038*z,z)
   const root=z=>point(1.176*s,eave+a[1]+.18,z)
   const ends=[tail,-.77,.03,.81,tip]
   for(let j=1;j<ends.length;j++){
    const l=ends[j-1],r=ends[j]
    quad(west?j%2?0x78805e:0x596442:j%2?0x796b4c:0x59493a,
     [root(l),root(r),lip(r),lip(l)],west?'web':'cedar')
   }
   quad(base,[edge(a,tail),edge(a,tip),root(tip),root(tail)],'web')
   rod(lip(tail),lip(tip),west?.075:.057,west?iron:wood)
   for(const z of [-face,face]){
    rod(root(z),lip(z),.055)
    rod(point(1.24*s,1.65,z),lip(z),.042)
   }
   if(west){
    const x=w*s
    rod(lip(tail),point(1.37*s,eave-.34,-face),.066,iron)
    rod(point(1.37*s,eave-.34,-face),point(1.37*s,.26,-face),.06,iron)
    for(const y of [1.51,.46])bar(1.304*s,y,-face,.278,.077,.157,rope,'web')
    for(let j=0;j<10;j++){
     const z=-1.5+roll()*3
     run(j%2?0x6d773f:0x464b2e,lip(z),point(x+.04*s,eave-.02-.125*roll(),z+.05),.051,.004,4)
    }
   }else{
    // The edge of the woodland blind is cut into strips over the rail.
    for(let i=0;i<11;i++){
     const z=-1.61+i*.3
     const drop=.052+.11*roll()
     quad(i%3?0x746c4a:0x505538,[lip(z),lip(z+.295),
      point(s*w,eave-drop*.72,z+.23),point(s*w,eave-drop,z-.013)],'web')
    }
   }
  }
 }
 if(south){
  // Ash hoods take air from below the rim. Put the cleanout on the
  // outside of the back corner, clear of the bedding and the doorway.
  const x=1.274,z=-1.32,y=eave+(reserve?.54:wolf?.82:toll?1.14:.71)+wear*.45
  const duct=(c,lo,hi,r,R=r)=>run(c,point(x,lo,z),point(x,hi,z),r,R,7,true)
  duct(iron,.19,y,.135)
  for(const h of [.295,1.58,eave,y-.33])duct(rust,h,h+.096,.158)
  duct(coal,y-.13,y+.06,.183,.17)
  duct(iron,y+.06,y+.17,.12)
  duct(base,y+.17,y+.32,.309,.105)
  if(!reserve){
   rod(point(x,y-.25,z),point(1.249,eave,-.38),.034,iron)
   for(let j=0;j<4;j++){
    const y=1.22+j*.115
    bar(1.265,y,-.902,.11,.098,.769,coal,'slates')
   }
  }
  // A corrugated apron turns the drifting cinders at the lower seam.
  for(const s of sides){
   bar(s*1.302,.413,0,.051,.81,3.06,0x755549,'slates')
   for(const j of [-1,0,1])bar(s*1.33,.41,j*1.29,.055,.83,.064,iron,'case')
  }
 }
 if(east){
  // The scree will not take a peg. Webbing runs over the roof and
  // passes through reclaimed iron dogs buried in the ballast courses.
  const ties=reserve?[-.85,.85]:[-1.361,-.21,1.39]
  for(const s of sides){
   for(let i=0;i<5;i++){
    const z=(i-2)*.609,h=.24+roll()*.21
    const rock=(x,y,u)=>point(s*x,y,z+u)
    const a=rock(1.367,h,-.306),b=rock(1.441,h-.057,.29)
    quad(i%2?0x988f7b:0x877e70,[rock(1.563,-.13,-.34),rock(1.52,-.12,.33),b,a],'masonry')
    quad(0xb2aa9c,[a,b,rock(1.19,h+.03,.32),rock(1.18,h+.07,-.308)],'masonry')
    for(const u of [-1,1])quad(0x797367,[rock(1.54,-.14,u*.319),rock(1.17,-.14,u*.319),
      rock(1.17,h+.067,u*.32),u>0?b:a],'masonry')
   }
   for(const z of ties){
    // Drop the webbing into slotted clips on the rail.
    const l=(y,u)=>point(s*1.309,y,z+u)
    const b=(y,u)=>point(s*1.445,y,z+u)
    const h=eave+cut[s<0?0:cut.length-1][1]+.035
    const w=toll?.051:.038
    quad(base,[l(1.72,-w),l(1.72,w),l(h,w),l(h,-w)],'web')
    // Keep the straps against the skin so the tools can sit over them.
    const m=u=>point(s*1.261,.54,z+u)
    quad(base,[m(-w),m(w),l(1.72,w),l(1.72,-w)],'web')
    quad(base,[b(.18,-w),b(.18,w),m(w),m(-w)],'web')
    bar(s*1.322,1.73,z,.064,.119,.153,trim,'case')
   }
  }
  for(const z of ties)for(let j=1;j<cut.length;j++){
   const tie=(a,t)=>point(a[0]*1.055,eave+a[1]+.045,z+t)
   const a=cut[j-1],b=cut[j]
   quad(base,[tie(a,-.056),tie(b,-.056),tie(b,.056),tie(a,.056)],'web')
  }
 }
 patrolFittings(k,{team,region,hand,reserve,task,eave})
 return support
}

// The eye and the shoulder lens share the measured fly and overhangs.
// Quarter-turn pitches swap the axes of the ground footprint.
export function shelterBounds(mesh,x,y,z,c,s=0){
 const geo=mesh.children[0].geometry
 if(!geo.boundingBox)geo.computeBoundingBox()
 const {min,max}=geo.boundingBox
 const u=(max.x+min.x)*.5,v=(max.z+min.z)*.5
 const w=(max.x-min.x)*.5,d=(max.z-min.z)*.5
 return {x:x+c*u+s*v,z:z+c*v-s*u,w:c?w:d,d:c?d:w,y:y+1.77,h:max.y-1.77}
}

// A standing jump can lift the view to 2.46 m. Duck the eye under the
// lowest binding and pendant without changing the jump or the room box.
// Index the real span, including hoods outside the room and reversed bunks.
export function patrolCover(){
 const buckets=new Map(),cell=v=>Math.floor(v/8),key=(x,z)=>x+z*1024
 function add(mesh,x,y,z,dir){
  const b=shelterBounds(mesh,x,y,z,dir),{w,d}=b
  for(let i=cell(b.x-w-1);i<=cell(b.x+w+1);i++)for(let j=cell(b.z-d-1);j<=cell(b.z+d+1);j++){
   const k=key(i,j)
   if(!buckets.has(k))buckets.set(k,[])
   buckets.get(k).push(b)
  }
  return b
 }
 function limitEye(eye){
  const list=buckets.get(key(cell(eye.x),cell(eye.z)))
  if(!list)return
  for(const b of list){
   // Release over a stride as the near plane clears the edge.
   const gap=Math.max(Math.abs(eye.x-b.x)-b.w,Math.abs(eye.z-b.z)-b.d)
   if(gap<.84)eye.y=Math.min(eye.y,b.y+Math.max(0,gap-.09))
  }
 }
 return {add,limitEye}
}
