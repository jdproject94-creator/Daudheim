// Painted directly on a small pixel grid. The mural uses its own pigment
// grain and never advances any of the settlement's random streams.
export function hornMural(g,w,h,x0=0,y0=0){
 const image=g.createImageData?.(w,h)
 if(!image?.data)return
 const W=320,H=144,paint=new Uint8ClampedArray(W*H*3)
 let seed=80477
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const {floor,round,sin,cos,sqrt,abs,min,max,exp}=Math
 function dab(x,y,c,a=1){
  x=round(x);y=round(y)
  if(x<0||y<0||x>=W||y>=H)return
  const k=3*(x+W*y)
  for(let j=0;j<3;j++)paint[k+j]+=(c[j]-paint[k+j])*a
 }
 function line(x,y,u,v,c,a=1){
  const n=max(1,abs(u-x),abs(v-y))
  for(let i=0;i<=n;i++)dab(x+(u-x)*i/n,y+(v-y)*i/n,c,a)
 }
 function shape(c,p,a=1){
  let top=H,bottom=0
  for(let i=1;i<p.length;i+=2){top=min(top,p[i]);bottom=max(bottom,p[i])}
  for(let y=top;y<bottom;y++){
   const edges=[]
   for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    if((p[i+1]>y)===(p[j+1]>y))continue
    edges.push(p[i]+(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1]))
   }
   edges.sort((a,b)=>a-b)
   for(let i=0;i<edges.length;i+=2)
    for(let x=round(edges[i]);x<round(edges[i+1]);x++)dab(x,y,c,a)
  }
 }
 const gold=[255,217,139],ochre=[219,150,84],soot=[24,24,23],ink=[13,16,17]
 const sx=111,sy=42,r=18
 // Iron oxide ground, fading to yellow clay near the horizon.
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const t=min(1,y/88),dx=x-sx,dy=y-sy,d=sqrt(dx*dx+dy*dy)
  const q=exp(-d*d/4000),stain=4*sin(x*.06+y*.18)+3*cos(y*.47+x*.035)
  dab(x,y,[104+101*t+48*q+stain,56+91*t+33*q+stain,48+47*t+13*q+stain])
 }
 // Scrubbed horizontal strokes and interrupted, hand-ruled rays.
 for(let i=0;i<520;i++){
  const x=rand()*360-40,y=rand()*83,u=x+3+rand()**2*59
  line(x,y,u,y+round((rand()-.5)*3),rand()<.52?soot:gold,.025+rand()*.11)
 }
 for(let i=0;i<136;i++){
  const theta=(i+rand()*.6)*6.283185/136,dx=cos(theta),dy=sin(theta)
  const len=r+5+rand()**2*(i%4?23:56),strength=.14+.44*rand()
  for(let d=r;d<len;d++)if(rand()>.09)
   dab(sx+d*dx,sy+d*dy,gold,strength*(len-d)/(len-r))
 }
 for(let y=0;y<sy+42;y++)for(let x=sx-42;x<=sx+42;x++){
  const dx=x-sx,dy=y-sy,d=sqrt(dx*dx+dy*dy)
  if(d<r)dab(x,y,[25,24,24])
  else dab(x,y,gold,min(1,1.7*exp((r-d)*.35)))
 }
 // Broken cloud shelves crossing the valley.
 for(const [x,y,width] of [[5,24,62],[44,51,49],[148,28,40],[245,38,83],[217,63,52],[78,69,81]]){
  for(let i=0;i<48;i++){
   const u=x+rand()*width,v=y+round(rand()**2*7)
   line(u,v,u+rand()*(x+width-u)+8,v-1,soot,.04+rand()*.13)
  }
 }
 // A succession of ridges. The short slanted cuts catch the low light.
 function ridge(knots,c,edge,rough){
  let j=0
  for(let x=0;x<W;x++){
   while(knots[j+2]<x)j+=2
   const slope=(knots[j+3]-knots[j+1])/(knots[j+2]-knots[j])
   const y=round(knots[j+1]+slope*(x-knots[j])+(rand()-.5)*rough)
   for(let v=y;v<H;v++)dab(x,v,c)
   if((x<sx?slope>0:slope<0)&&rand()<.69)
    line(x,y,x+(x<sx?-1:1)*round(rand()*4),y+round(rand()*5),edge,.12+rand()*.32)
  }
 }
 ridge([0,47,31,52,47,60,70,55,91,72,99,71,114,77,138,66,145,69,161,59,169,65,186,69,207,77,234,62,252,66,272,48,305,38,320,43],[141,91,70],gold,3)
 ridge([0,44,24,57,36,54,44,63,59,70,77,69,98,83,134,86,158,79,176,82,195,87,231,77,249,68,257,72,286,55,299,56,320,40],[94,69,59],ochre,3)
 for(let i=0;i<115;i++){
  const x=rand()*W,y=74+rand()*16
  line(x,y,x+rand()*58,y,ochre,.05+rand()*.22)
 }
 // Warm mist behind the stone and the road beneath it.
 for(let y=75;y<=119;y++)for(let x=50;x<282;x++){
  const u=(x-167)/100,v=(y-91)/10
  const a=max(0,1-u*u-v*v)
  dab(x,y,[229,170,105],.87*a)
 }
 // The actual Messel Blade silhouette: flared foot and shoulder, then a
 // long taper into its narrow crown. Retain the painted landscape and pigments.
 // Widths are based on the monument mesh's section profile, viewed from the
 // gateway face. The arched threshold is small compared to the 51 m blade.
 const cx=197,foot=93,tip=9,scale=(foot-tip)/51
 const profile=[[0,3.18],[5.55,3.67],[7.45,4.06],[8.74,4.02],[16,3.73],
  [26,3.27],[36,2.75],[41,2.41],[44.5,2.13],[46,1.83],[47.7,1.44],
  [48.9,1.06],[50,.62],[50.75,.21],[51,0]]
 const side=(hand,fraction=1)=>profile.map(([y,r])=>[round(cx+hand*r*scale*fraction),round(foot-y*scale)])
 const rimL=side(-1),rimR=side(1),midL=side(-1,.7),midR=side(1,.7)
 const face=(a,b,c)=>shape(c,[...a,...b.slice().reverse()].flat())
 face(rimL,rimR,[27,28,28])
 face(rimL,midL,[83,65,51]);face(midR,rimR,[19,20,21])
 face(midL,midR,[35,34,33])
 for(let i=1;i<rimL.length;i++){
  line(...rimL[i-1],...rimL[i],ochre,.62)
  line(...midR[i-1],...midR[i],[100,78,58],.31)
 }
 // The shallow central fuller and carved side banks catch muted reflected light.
 for(let y=34;y<82;y++){
  const f=(y-34)/48
  dab(cx,y,ink,.45)
  if(y%4===0){
   dab(cx-2-round(f),y,ochre,.32)
   dab(cx+2+round(f),y-1,[99,80,64],.42)
  }
 }
 // Recessed doorway, concentric arch, dark interior, and horizontal foot courses.
 shape([109,83,61],[193,92,193,87,194,84,196,82,198,82,200,84,201,87,201,92])
 shape(ink,[195,92,195,87,196,85,198,85,199,87,199,92])
 line(193,91,193,87,ochre,.65);line(194,85,196,83,ochre,.65)
 for(const y of [90,92])line(192,y,202,y,ochre,.26)
 shape(soot,[165,94,174,88,179,88,182,82,190,86,204,83,212,87,216,85,227,94])
 shape([48,43,37],[0,95,76,96,118,91,158,93,188,90,247,91,320,85,320,144,0,144])
 shape([174,121,79],[186,92,160,96,169,98,148,103,133,104,103,121,128,124,148,109,159,105,178,99,167,96])
 for(let i=0;i<270;i++){
  const x=rand()*W,y=91+rand()*30
  line(x,y,x+rand()*12,y,rand()<.45?ochre:ink,.22)
 }
 ridge([0,50,14,65,28,67,42,78,70,83,89,96,116,100,127,107,138,113,155,121,171,112,197,106,221,89,250,83,265,67,281,71,290,60,320,48],[36,36,33],[174,115,74],4)
 // A low veil of dust separates the travellers from the scree.
 for(let y=85;y<113;y++)for(let x=34;x<152;x++){
  const u=(x-92)/58,v=(y-100)/15
  dab(x,y,[215,149,89],max(0,.61*(1-u*u-v*v)))
 }
 // Broken spruce silhouettes on the descending ridge.
 function spruce(x,y,height){
  line(x,y-height,x,y+4,ink)
  for(let j=2;j<height;j++){
   const span=(.4+rand())*j*.21
   line(x,y-height+j,x+(rand()<.5?-span:span),y-height+j+1,ink)
  }
 }
 for(let i=0;i<50;i++){
  const x=218+rand()*103
  spruce(x,98-(x-218)*.37,3+rand()*((x-218)*.16+4))
 }
 ridge([0,98,23,102,59,100,74,104,92,103,108,108,122,111,134,121,153,124,171,118,196,122,213,115,237,98,258,96,280,87,300,73,320,78],ink,[128,87,57],3)
 // Small figures with field packs, helmet rims and low-carried rifles.
 function scout(x,y,scale){
  const poly=(c,...p)=>shape(c,p.map((v,i)=>round((i%2?y:x)+v*scale)))
  poly(ink,-4,-16,-2,-19,-2,-22,0,-24,3,-23,4,-20,3,-18,5,-14,3,-10,4,1,2,1,0,-7,-3,1,-5,1,-3,-10)
  poly(ink,-6,-17,-3,-18,0,-15,-3,-9,-7,-10)
  poly(ink,2,-16,7,-13,8,-10,1,-12)
  line(x+2*scale,y-14*scale,x+12*scale,y-9*scale,ink)
  line(x+3*scale,y-21*scale,x+5*scale,y-21*scale,ink)
  line(x-6*scale,y-16*scale,x-7*scale,y-11*scale,ochre,.42)
  line(x-2*scale,y-23*scale,x+scale,y-24*scale,ochre,.87)
  line(x-6*scale,y-17*scale,x-4*scale,y-18*scale,ochre,.66)
  line(x+3*scale,y-17*scale,x+5*scale,y-14*scale,gold,.43)
 }
 scout(73,105,.83);scout(93,105,1.05);scout(111,111,.7)
 for(let i=0;i<260;i++){
  const x=rand()*W,y=106+rand()*38
  if(paint[3*(floor(x)+floor(y)*W)]<40)line(x,y,x+rand()*8,y-rand()*3,ochre,.04+rand()*.12)
 }
 // Plaster seams, exposed granules and lamp-black along the edges.
 for(let i=0;i<18;i++){
  let x=rand()*W,y=rand()*H
  for(let j=0;j<2+rand()*9;j++){
   const u=x+round(rand()*5)-2,v=y+rand()*6
   line(x,y,u,v,ink,.32);line(x+1,y,u+1,v,gold,.09)
   x=u;y=v
  }
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=floor(x*W/w),v=floor(y*H/h),k=3*(u+v*W),n=4*(x+y*w)
  const d=(u/160-1)**2+(v/72-1)**2
  const shade=1-.25*d-.08*d*d
  const grit=(rand()-.5)*13+(rand()<.022?rand()*60:0)
  for(let j=0;j<3;j++)image.data[n+j]=max(6,round((paint[k+j]*shade+grit)/4)*4)
  image.data[n+3]=255
 }
 g.putImageData?.(image,x0,y0)
}
