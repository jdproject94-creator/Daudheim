// Vocal tract model. Pitch, breath pressure, mouth opening and the fraction
// of turbulent air all evolve independently over each phrase.
const pi=Math.PI,sr=24000,rand=()=>2*Math.random()-1
const voices={
 // duration, register, vocal tract resonances [closed, open, width, energy],
 // then phrases [onset, length, pitch, lift, fall, breath, weight, attack].
 dog:[1.24,.18,[[411,775,137,1],[983,1420,192,.89],[2210,2840,390,.47],[3500,3940,480,.14]],
  [[0,.245,217,.43,.47,.24,1,.023],[.374,.328,192,.48,.41,.32,.94,.028],[.675,.49,65,.15,.26,.55,.23,.13]]],
 boar:[1.51,.24,[[254,417,153,1],[657,906,172,1.1],[1290,1660,289,.47],[2340,2870,396,.36]],
  [[.015,.369,79,.19,.3,.74,.89,.049],[.505,.244,99,.13,.42,.69,1,.035],[.823,.63,69,.16,.14,.97,.48,.055]]],
 crow:[1.88,.057,[[621,885,188,.81],[1190,1460,170,1.12],[1740,2110,223,.69],[2920,3340,372,.55]],
  [[0,.4,462,.12,.23,.21,1,.065],[.572,.356,513,.1,.22,.26,.86,.043],[1.259,.406,416,.14,.22,.28,.52,.057]]],
 creature:[1.71,.225,[[243,595,116,1],[516,950,154,.9],[1280,1610,215,.66],[1950,2760,490,.42]],
  [[.005,1.46,66,.4,.31,.5,1,.086],[.08,.76,109,.57,.56,.45,.54,.034],[.88,.74,43,.11,.23,.7,.31,.095]]],
 groan:[1.38,.114,[[320,619,102,1],[833,1105,136,.86],[2050,2420,222,.44],[2840,3100,405,.18]],
  [[.002,1.29,99,.24,.36,.34,.91,.165]]],
}
export function call(ctx,key,render){
 const spec=voices[key]
 if(!spec)return
 const [length,jitter,bands,phrases]=spec
 return render(ctx,length,(_tone,noise,_steel,out)=>{
  for(const [at,dur,f,lift,drop,air,amp,attack] of phrases){
   let phase=.84,drift=0,force=.86,width=.34,wind=0,prev=0
   const n=Math.floor(dur*sr),off=Math.floor(at*sr)
   const filters=bands.map(([lo,hi,bw,g])=>({lo,range:hi-lo,g,r:Math.exp(-pi*bw/sr),x:0,y:0,k:0}))
   for(let i=0;i<n;i++){
    const t=i/sr,u=i/n,rise=Math.min(1,t/attack)
    const jaw=rise*(1-u**1.88)*(.95+.05*Math.sin(23*t))
    const env=rise*(1-u**1.28)**.82*Math.min(1,(1-u)*8)
    phase+=f*(1+drift+lift*Math.sin(pi*u**.53)-u*drop+.027*Math.sin(29*t))/sr
    if(phase>=1){
     phase-=1;drift=rand()*jitter
     force=.76+rand()*(.21+jitter);width=.36+.14*rand()
     if(Math.random()<jitter*.71)force*=.12
    }
    wind+=.39*(rand()-wind)
    const open=phase<width?Math.sin(pi*phase/width)**2:0
    const glottis=open*force
    const breath=(air+.38*u)*wind*(.41+open)
    const input=(glottis-prev)*6+glottis*.31+breath
    prev=glottis
    let value=0
    for(let j=0;j<filters.length;j++){
     const b=filters[j]
     if(!(i%24))b.k=2*b.r*Math.cos(2*pi*(b.lo+b.range*jaw)/sr)
     const next=input+b.k*b.x-b.r*b.r*b.y
     value+=b.g*(next-b.y)
     b.y=b.x;b.x=next
    }
    out[off+i]+=amp*env*(.165*value+.43*glottis+.61*breath)
   }
   noise(at,dur,211,1580,amp*.94,attack)
   noise(at+.39*dur,dur*.61,447,3270,amp*.45,dur*.17)
  }
  // Early, decorrelated reflections, followed by a short breath tail.
  for(let i=out.length-1;i>=0;i--){
   const v=out[i]+(out[i-831]||0)*.17+(out[i-1317]||0)*.123+(out[i-2177]||0)*.096
   out[i]=Math.tanh(v*.74)*Math.min(1,(out.length-1-i)/640)
  }
 })
}
