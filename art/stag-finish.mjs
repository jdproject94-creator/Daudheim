// Applied to the orthographic coat bake before lossless encoding.
export function finish(atlas){
 let seed=471
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const {sin,cos,exp,round,max,min}=Math
 const put=(x,y,r,g,b)=>{let i=3*(x+y*512);for(const v of [r,g,b])atlas[i++]=max(6,min(249,round(v/5)*5))}
 const get=(x,y)=>3*(x+y*512)
 const flecks=new Float32Array(512*256)
 for(const [l,t,w,h] of [[0,0,219,245],[224,0,90,236],[318,0,79,224],[400,0,108,88]]){
  const face=l===400
  // Guard hairs follow the shoulder and rake back over the saddle.
  for(let k=0;k<w*h*.52;k++){
   const x=rand()*w,y=rand()*h
   let a=face?-.38+.6*sin(.05*x):l===0&&y<153?(x<96?1.15:x<160?.48:1.04):1.53
   a+=.26*sin(x*.14+y*.08)+.47*(rand()-.5)
   let shade=(rand()-.5)*(face?23:36),length=1+rand()*(face?3:5)
   for(let i=0;i<length;i++){
    const X=round(x+i*cos(a)),Y=round(y+i*sin(a))
    if(X>=0&&X<w&&Y>=0&&Y<h)flecks[l+X+512*(t+Y)]+=shade*(1-i/length)
   }
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=get(l+x,t+y),r=atlas[i],g=atlas[i+1],b=atlas[i+2],v=r*.29+g*.59+b*.12
   const bib=l===0?exp(-(((x-68)/35)**2+((y-94)/46)**2)):l===224?exp(-(((y-74)/43)**2)):0
   const saddle=l===0?exp(-(((x-139)/57)**2+((y-98)/38)**2)):0
   let m=.89-.19*bib+.052*sin(x*.14+y*.16)*cos(y*.21)+.035*sin(y*.39-x*.16)
   if(face)m=.92-.23*exp(-(((x-71)/15)**2+((y-35)/9)**2))
   let f=flecks[i/3]*min(1,v/76)+(rand()-.5)*6
   const col=c=>(.70*c+.30*v)*m+f
   put(l+x,t+y,col(r)+saddle*10,col(g)-saddle*3,col(b)+3-saddle*5)
  }
 }
 // Umber iris under the lid, dark horizontal pupil, pinprick of sky.
 for(let y=-4;y<=4;y++)for(let x=-7;x<=7;x++){
  let r=(x/6.6)**2+((y+x*.11)/4.1)**2
  if(r>1)continue
  let a=y>0?1:.63
  if(r>.77||Math.abs(y+x*.08)<1.15)put(471+x,35+y,15,12,11)
  else put(471+x,35+y,85*a,52*a,26*a)
 }
 put(469,33,194,195,179);put(470,33,108,116,116);put(469,34,93,96,88)
 // Unused atlas space holds longitudinal antler grooves, hoof horn and nose.
 for(let y=0;y<128;y++)for(let x=0;x<100;x++){
  let u=x+.72*sin(y*.13+x*.06),base=165+21*sin(u*1.72)+12*sin(u*3.1)+14*cos(u*.39+y*.13)+28*rand()
  if(y<21)base+=25*sin(y*1.4+x*.24)+45*(rand()-.5)
  base+=min(60,max(0,y-86)*1.62)
  put(400+x,92+y,base,base*.97,base*.92)
 }
 for(let y=0;y<26;y++)for(let x=0;x<100;x++){
  let a=38+12*sin(.9*x)+19*rand()+.88*y
  if(x<42){
   a=30+rand()*22+12*cos(x*.5+y)
   if(((Math.abs(x-20)-11)/5)**2+((y-12)/5)**2<1)a=10+rand()*5
  }
  put(400+x,224+y,a,a*.92,a*.87)
 }
}
