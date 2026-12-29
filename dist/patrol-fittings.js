// Permanent working gear. A change of guard leaves the tools in place.
// Each piece is part of the canvas batch, with no use prompt or light.
const tar=0x292c2b,iron=0x555853,zinc=0xaaa999,leather=0x684b35,brass=0xc49753,
      chalk=0xddd0aa,red=0xa34f38,ink=0x202323
const canvas={n:0x838983,e:0x8a7a60,s:0x68554a,w:0x626649,mid:0x7b7455}

export function patrolFittings(k,{team,region,hand,reserve,task,eave}){
 const {at,box,quad,front,run}=k
 const cloth=canvas[region],freight=task==='freight',ledger=task==='ledger'
 const bunk=reserve||task==='rest'
 // Local Z is the distance out from the wall. Both frames turn with the
 // shelter. Keep all hardware above knee level and clear of the flap.
 const jamb=draw=>at(.99*hand,Math.min(1.16,eave-.67),1.574,0,draw)
 const side=draw=>at(1.24*hand,Math.min(1.26,eave-.53),.79,hand*Math.PI/2,draw)
 const strip=(c,a,b,r=.011)=>run(c,a,b,r,r,4)
 if(team===0){
  // An old tool roll held shut by two different lengths of webbing.
  // The chafed lower strap is kept taut by threading it back on itself.
  jamb(()=>{
   const length=bunk?.48:freight?.88:ledger?.65:.76
   const y=.33-length,x=-hand*.055
   box(leather,x,y+length*.5,.011,.29,length+.079,.026,'web')
   run(cloth,[x,y,.075],[x,.33,.075],.063,.067,7,true)
   front(x+.03*hand,y+length*.5,.141,.041,length-.021,leather,'web')
   for(const j of [-1,1]){
    const v=y+length*(j<0?.19:.81)
    run(j<0?tar:leather,[x,v-.033,.075],[x,v+.033,.075],.073,.073,7)
    front(x,v,.15,.095,.058,zinc)
    front(x,v,.152,.061,.032,tar)
    if(j<0)quad(leather,[[x,v-.023,.151],[x+.042,v-.023,.151],
     [x+.097,v-.173,.112],[x+.061,v-.188,.106]],'web')
   }
   if(!bunk){
    // The exposed ends identify a cable strap, pencil sleeve or ties.
    const u=hand*.122
    box(tar,u,-.055,.046,.133,.41,.065,'web')
    front(u,.105,.081,.137,.05,cloth,'web')
    for(let j=-1;j<=1;j++){
     const h=.22+(j+1)*.042,a=u+.035*j
     strip(j?zinc:brass,[a,.135,.059],[a,h,.059],ledger?.013:.019)
     if(freight)strip(iron,[a,h,.059],[a+.019,h+.044,.041],.014)
    }
   }
  })
  if(!bunk)side(()=>{
   // A torn seam pulled together under an irregular second skin.
   quad(tar,[[-.44,-.27,.004],[.31,-.33,.004],[.44,.14,.004],[-.38,.26,.004]],'web')
   quad(freight?leather:cloth,[[-.42,-.23,.008],[.29,-.3,.008],[.41,.12,.008],[-.37,.23,.008]],'web')
   for(let j=0;j<7;j++){
    const x=-.29+j*.091,y=.188-.13*(x+.29)
    quad(chalk,[[x,y,.013],[x+.014,y,.013],[x+.038,y+.072,.013],[x+.024,y+.072,.013]])
   }
   strip(ink,[-.332,-.18,.02],[.23,.041,.02],.018)
   for(let j=0;j<4;j++){
    const x=-.25+j*.118,y=-.15+j*.047
    strip(leather,[x,y+.053,.029],[x+.065,y-.032,.029],.017)
   }
  })
 }else if(team===1){
  jamb(()=>{
   // A split tally rack at the bunks. At the gate, the same two rails
   // carry receipts, a lever press or an unloaded spring balance.
   const h=bunk?.42:.87
   box(0x674937,0,0,.015,.41,h,.035,'cedar')
   for(const d of [-1,1])box(iron,d*.192,0,.042,.039,h+.014,.039)
   if(bunk||task==='stores'){
    const n=bunk?2:4
    for(let j=0;j<n;j++){
     const y=(j-(n-1)*.5)*.18
     box(tar,0,y,.063,.344,.056,.075)
     for(let l=-1;l<=1;l++){
      if(j===1&&l===hand)continue
      const x=l*.1,H=l===0?.109:.082
      front(x,y+.02+H/2,.083,.081,H,(l+j)%3?chalk:brass)
      front(x,y+.06,.085,.048,.01,ink)
     }
    }
   }else if(ledger){
    box(iron,0,-.23,.085,.386,.073,.132)
    box(tar,-.122*hand,-.05,.079,.071,.38,.088)
    box(iron,0,.15,.091,.316,.082,.099)
    box(zinc,.029*hand,.027,.086,.055,.26,.061)
    box(iron,.029*hand,-.111,.093,.157,.062,.091)
    strip(brass,[-.115*hand,.13,.106],[.124*hand,.385,.109],.026)
    strip(tar,[.087*hand,.35,.109],[.191*hand,.45,.11],.043)
    front(0,-.177,.115,.28,.035,chalk)
    front(0,-.34,.035,.29,.087,brass)
    for(let j=-2;j<=2;j++)front(j*.049,-.34,.037,.011,.049,ink)
   }else{
    box(iron,0,.045,.074,.29,.673,.08)
    front(0,.06,.116,.171,.51,chalk)
    for(let j=-5;j<=5;j++)front(-.043,.06+.044*j,.118,j%2?.048:.085,.01,ink)
    front(.055,.05,.12,.028,.475,tar)
    quad(red,[[.072,.124,.125],[-.062,.077,.125],[.072,.048,.125]])
    box(zinc,0,-.336,.077,.057,.167,.062)
    k.hose(iron,.022,[0,-.392,.088],[0,-.516,.087],[-.044,-.567,.092],
     [.02,-.614,.103],[.093,-.574,.12],[.093,-.52,.12])
   }
  })
  if(!bunk)side(()=>{
   // Scored sticks are kept in a shallow pocket on the dry side.
   const n=freight?5:ledger?3:4
   for(let j=0;j<n;j++){
    const x=.098*(j-(n-1)/2),y=.148+(j%3)*.057
    box(j%2?brass:chalk,x,y/2-.097,.031,.068,.21+y,.044,'cedar')
    front(x,y-.036,.056,.071,.019,ink)
   }
   box(cloth,0,-.16,.061,.54,.226,.085,'web')
   front(0,-.084,.106,.54,.039,leather,'web')
  })
 }else if(team===7){
  // Matched range tags and a darkened spare. The viewer on the flank
  // points along the wall toward the approach, under a projecting hood.
  jamb(()=>{
   box(tar,0,.244,.022,.431,.095,.05,'web')
   const n=bunk?2:freight?4:3
   for(let j=0;j<n;j++){
    const x=(j-(n-1)/2)*.108,y=.032-((j+hand+2)%3)*.083
    strip(leather,[x,.26,.055],[x,y,.093],.012)
    box(j===0?iron:j===n-1?brass:chalk,x,y-.074,.095,.083,.18,.019)
    front(x,y-.01,.107,.032,.026,tar)
    front(x,y-.097,.108,.086,.026,j===0?zinc:tar)
   }
  })
  if(!bunk)side(()=>{
   const length=ledger?.61:freight?.79:.72
   const along=u=>[u*hand,0,.079]
   box(iron,0,-.064,.03,.27,.234,.056)
   box(tar,0,-.073,.093,.176,.074,.088)
   run(cloth,along(-.17),along(.36*length),.055,.043,8)
   run(iron,along(.36*length),along(.5*length),.039,.032,6,true)
   run(tar,along(-.16),along(-.5*length),.057,.069,6)
   run(0x426366,along(-.39*length),along(-.4*length),.062,.062,6,true)
   for(const u of [-.121,.122])run(leather,along(u-.021),along(u+.021),.063,.063,6)
   strip(zinc,[-.13,-.15,.079],[.132,-.15,.079],.018)
  })
 }
}
