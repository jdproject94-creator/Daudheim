// Short takes are rendered once, with a different scatter pattern on each.
// The initial contact, material resonance and release have independent timing.
const random=(a,b)=>a+(b-a)*Math.random(),sr=24000,tau=2*Math.PI
function scatter(noise,t,n,span,amp,low=670,high=6900){
 for(let i=0;i<n;i++){
  const u=Math.random()**1.48
  noise(t+span*u,random(.002,.031),low*random(.5,1.4),high*random(.43,1.2),amp*random(.29,1)*(1-.62*u))
 }
}
function boots(ctx,ground,render){
 const board=ground==='wood',stone=ground==='stone',leaf=ground==='pine',mud=ground==='mud'
 const heel=random(.008,.019),toe=heel+random(.047,.079),roll=random(.144,.21)
 return render(ctx,.48,(tone,noise)=>{
  // Weighted heel followed by the flatter, softer front of the sole.
  noise(0,.112,220,1730,.42,.025)
  noise(heel,.216,38,board?285:190,5.4,.009)
  tone(heel,.153,board?114:91,board?94:79,.36,.09,.007)
  noise(heel,.098,140,stone?2130:780,stone?1.1:.79,.004)
  noise(toe,.153,50,391,2.81,.007)
  noise(toe,.124,325,stone?2010:1630,.45,.011)
  noise(roll,.223,160,1320,.32,.048)
  if(board){
   const size=random(.89,1.06)
   for(const [hz,amp] of [[92,.45],[169,.33],[246,.22],[415,.087],[728,.039]]){
    const f=hz*size
    tone(heel,.36,f,f,amp,.08,.003);tone(toe,.24,f,f,.38*amp)
   }
   scatter(noise,toe,10,.13,.24,280,2400)
  }else if(stone){
   noise(heel,.029,950,5400,.61)
   noise(roll,.169,1230,4600,.29,.024)
   scatter(noise,heel,19,.201,.19)
  }else if(mud){
   noise(heel,.228,85,660,1.88,.026)
   noise(toe,.185,370,3400,.54,.012)
   scatter(noise,heel,48,.141,.22,330,6200)
   scatter(noise,roll,23,.136,.18,520,2910)
  }else{
   if(leaf)noise(.001,.374,490,4100,.39,.043)
   scatter(noise,heel,leaf?43:21,.219,leaf?.28:.44,leaf?1010:540,leaf?7600:4240)
   scatter(noise,roll-.03,leaf?24:13,.149,.16,720,4600)
   for(let i=0;i<9;i++)noise(random(.005,.158),random(.01,.068),171,random(620,2020),random(.39,.72))
  }
 })
}
// Low liquid turbulence, a short rush of air through the bottle neck and
// a muffled swallow. Short-lived cavities ring when the seal breaks. They
// vary in size and spacing as the bottle empties, without a tonal glissando.
function draught(ctx,index,render){
 const gap=[.058,.076,.043,.093][index]
 return render(ctx,.492,(_,noise,steel,out)=>{
  noise(.001,.203,137,917,.83,.067)
  noise(.038,.208,451,4268,.16,.062)
  noise(.15,.199,65,488,2.39,.047)
  noise(.19,.094,191,1289,.87,.016)
  noise(.23,.193,84,517,1.03,.026)
  noise(.305,.167,223,2048,.192,.033)
  scatter(noise,.113,13,.098,.083,571,3490)
  for(let i=0;i<22;i++){
   const at=(i<9?.012:gap+.04)+random(0,.041)
   const freq=random(310,1260)/(1+.096*index)
   const size=Math.floor(sr*random(.021,.049)),k=Math.floor(sr*at)
   const amp=.032*random(.51,1.32)*(i<9?1:.7)
   const drag=random(.05,.33),omega=tau*freq/sr
   for(let j=0;j<size;j++){
    const u=j/size
    out[k+j]+=amp*Math.sin(j*omega*(1+drag*u))*Math.min(1,j/23)*(1-u)**4
   }
  }
 })
}
export function foley(ctx,key,render){
 if(key.startsWith('draught'))return draught(ctx,Number(key.at(-1)),render)
 if(key==='exhale')return render(ctx,.74,(_,noise)=>{
  noise(0,.721,156,714,1.32,.17)
  noise(.087,.626,334,1778,1.04,.147)
  noise(.04,.5,780,3190,.23,.08)
 })
 // Nylon hinge, a short rasp against spring contacts, and the subdued
 // double detent of a latched F–42 cartridge.
 if(key==='tapeHinge')return render(ctx,.246,(tone,noise)=>{
  noise(.004,.179,280,2410,.65,.04)
  scatter(noise,.023,9,.138,.16,810,3600)
  noise(.16,.049,185,1280,1.34,.003)
  tone(.16,.072,244,236,.096,.16)
 })
 if(key==='tapeFeed')return render(ctx,.401,(_,noise)=>{
  noise(.003,.364,373,2530,.61,.073)
  noise(.047,.281,980,4207,.29,.068)
  scatter(noise,.071,12,.223,.14,670,5900)
 })
 if(key==='tapeLock')return render(ctx,.201,(tone,noise)=>{
  noise(.002,.019,739,5644,.79)
  noise(.004,.083,143,830,1.62)
  noise(.032,.017,486,3360,.62)
  tone(.004,.109,287,279,.18,.074)
  tone(.039,.082,526,515,.087,.05)
 })
 if(key==='bottleGrip')return render(ctx,.303,(_,noise)=>{
  noise(.012,.188,131,1360,1.36,.024)
  scatter(noise,.043,16,.159,.131,525,2720)
 })
 if(key==='bottleSlide')return render(ctx,1.08,(tone,noise)=>{
  // A hard glass heel on wood, muffled as it slides onto the coaster.
  noise(.022,.852,142,1070,.973,.169)
  noise(.044,.813,681,2730,.49,.143)
  for(let i=0;i<62;i++){
   const at=random(.052,.783)
   noise(at,.047,217,random(1070,3460),random(.06,.42)*(1-at),.006)
  }
  noise(.601,.296,125,668,.966,.056)
  tone(.055,.073,434,434,.063)
  tone(.665,.1,281,281,.072)
 })
 if(key.startsWith('boot:'))return boots(ctx,key.slice(5,-1),render)
 if(key==='click'||key==='empty')return render(ctx,.162,(tone,noise,steel)=>{
  const hammer=key==='empty'
  noise(0,.016,510,3650,.76);noise(.003,.056,121,1120,1.82)
  noise(.019,.013,800,3100,.41)
  if(hammer){
   steel(.011,1.65,.88);noise(.014,.097,90,852,2.3)
   steel(.041,.28,1.24)
  }else{
   tone(.001,.044,533,533,.18)
   noise(.032,.039,180,1450,.59)
  }
 })
 if(key==='tumbler')return render(ctx,.56,(tone,noise)=>{
  noise(.001,.125,58,528,2.6);noise(0,.043,532,4970,.95)
  tone(.002,.25,169,168,.38,.15)
  for(const f of [1457,2816,4113])tone(.005,.38,f,f,161/f,.06)
  noise(.022,.065,201,2140,.61);noise(.102,.352,205,951,.82,.05)
 })
 if(key==='transfer')return render(ctx,.57,(tone,noise,steel)=>{
  // Physical relay and a brief splutter from the receiver.
  steel(0,.71,.71);noise(.004,.084,133,1370,1.48)
  noise(.021,.328,430,2410,.72,.015)
  scatter(noise,.025,51,.221,.21,1050,3260)
  noise(.232,.09,630,3450,.67);noise(.247,.09,125,1180,1.38)
  steel(.257,.41,.91)
 })
 if(key==='pickup'||key==='reward'||key==='strap')return render(ctx,.585,(tone,noise,steel)=>{
  const bills=key==='reward',small=key==='strap'
  noise(0,.37,143,1220,1.37,.055);noise(.028,.28,435,3120,.45,.068)
  if(bills){
   for(const t of [.013,.091,.158,.213]){
    noise(t,.135,740,5480,.54,.026);scatter(noise,t,15,.078,.19)
   }
  }else{
   noise(.076,.235,42,514,2.42,.029)
   scatter(noise,.048,12,.09,.27,240,2180)
  }
  const t=bills?.307:small?.127:.182
  noise(t,.116,80,862,1.38);steel(t+.008,small?.34:.87,.73)
  tone(t+.009,.074,691,688,.19);tone(t+.009,.118,1721,1721,.121,.18)
  noise(t+.012,.188,260,2430,.5,.041)
  if(!small)steel(t+.05,.36,1.12)
 })
 if(key==='win'||key==='level')return render(ctx,1.32,(tone,noise,steel)=>{
  // Flip a paper leaf, stamp the record, then lift the brass stamp.
  noise(0,.385,265,2050,1.4,.076);noise(.078,.233,1260,6720,.46,.07)
  scatter(noise,.135,41,.147,.32)
  noise(.335,.235,56,480,4.14);noise(.337,.077,340,2960,1.51)
  tone(.335,.295,132,132,.57,.18);steel(.368,.42,.79)
  noise(.532,.21,300,2270,.8,.037)
  for(const t of [.71,.778,.87,.986])noise(t,.098,930,5250,.52,.019)
 })
 if(key==='fall'||key==='spill'||key==='stab'||key==='hurt'||key==='death'){
  const down=key==='fall'||key==='spill',end=key==='death'
  const at=down?.252:end?.184:0
  return render(ctx,end?3.65:down?1.02:.57,(tone,noise,steel)=>{
   if(down||end)noise(0,.55,149,1617,1.16,.183)
   noise(at,.276,36,211,4.8,.004);noise(at+.009,.14,111,1050,2.31)
   noise(at,.076,477,3880,1.24)
   noise(at+.087,.33,121,710,1.36,.04)
   scatter(noise,at+.017,32,.173,.44,339,2770)
   if(key==='stab'||key==='hurt')noise(.016,.212,158,832,1.86,.036)
   if(down||end){
    noise(at+.125,.283,37,609,2.4);noise(at+.19,.474,233,2005,.84,.093)
    if(key!=='fall')for(const t of [.017,.089,.14,.256,.312])steel(at+t,.72-t*1.51,random(.58,1.08))
   }
   if(end){
    for(const [t,a] of [[.47,1],[1.37,.84],[2.64,.43]]){
     noise(t,.194,26,140,4.8*a,.014);noise(t+.151,.148,47,193,2.9*a,.014)
    }
    noise(.551,2.97,97,710,1.57,.37);noise(.51,2.61,524,2675,.83,.37)
   }
  })
 }
 if(key==='gateRoll')return render(ctx,2.96,(tone,noise,steel)=>{
  steel(.05,.38,.6)
  for(let i=0;i<17;i++)noise(.22+i*.13,.15,120,1350,.78,.036)
  noise(.19,2.23,75,430,.75,.12)
  steel(2.38,.5,.98);steel(2.47,.3,.58)
 })
 if(key==='ward')return render(ctx,1.87,(tone,noise,steel)=>{
  steel(0,.47,.61);noise(0,.29,78,916,1.9,.014)
  noise(.058,.54,40,380,3.1,.009);noise(.082,.78,420,2310,.36,.114)
  for(const [hz,a] of [[39,.96],[58,.65],[78,.43],[117,.18],[195,.08]])tone(.069,1.8,hz,hz*.993,a,.04,.08)
  for(let i=0;i<19;i++)noise(.09+i*.046,.053,110,1310,.63-i*.029)
  steel(.617,.33,.52)
 })
 if(key==='threshold'||key==='rift'){
  const wall=key==='threshold',t=wall?.465:.182
  return render(ctx,wall?3.18:1.69,(tone,noise,steel,out)=>{
   noise(0,t*3.4,49,1320,1.86,t);noise(.017,t*3,640,5710,.67,t)
   for(let i=0;i<t*sr;i++)out[i]*=(i/(t*sr))**2
   noise(t,.125,561,7610,1.01);noise(t,.64,33,182,6.3)
   noise(t+.049,wall?2.54:1.12,27,412,2.35,.064)
   tone(t,.92,53,49,.74,.1,.022)
   scatter(noise,t,83,wall?1.74:.84,.48,410,5470)
   for(let i=0;i<12;i++)noise(t+random(.07,wall?1.8:.83),.624,28,394,random(.25,.83),.109)
  })
 }
 if(key==='horn')return render(ctx,4.14,(tone,noise,steel,out)=>{
  // A breath-driven warning from the ridge. A softer return off the valley.
  noise(0,3.3,151,1260,.86,.31)
  let phase=0,breath=0
  for(let i=0;i<3.47*sr;i++){
   const t=i/sr,b=Math.min(1,t/.36)*Math.min(1,(3.47-t)/.89)
   breath=.982*breath+random(-.018,.018)
   phase+=(93.4-7*(1-b)+.71*Math.sin(9*t)+.43*Math.sin(32*t)+5*breath)*tau/sr
   const p=phase+breath*.18
   const value=(b**1.38)*(.58+.14*breath+.059*Math.sin(5.7*t))*
    Math.tanh(.7*Math.sin(p)+.73*Math.sin(p*2)+.47*Math.sin(3*p)+b*.23*Math.sin(4*p)+b*.12*Math.sin(6*p))
   out[i]+=value;out[i+3960]+=value*.23;out[i+10974]+=value*.118
  }
 })
}
