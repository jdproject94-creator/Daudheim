// Offline material bake. R is strand value and G is coverage on the face.
// Hair and jaw lighting stay in linear colour until the viewport lights them.
import sharp from 'sharp'
const {abs,min,max,round,sin,cos,floor,exp,pow}=Math
const clamp=x=>min(1,max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const sq=x=>x*x
const bell=x=>exp(-x*x)
const noise=(x,y)=>2*((Math.imul(x*743+y*1013,0x9e3779b9)>>>16)/65535)-1
// Long tapering strokes with a dark seam, a light-catching ridge and
// shorter strokes that break up the band of light at lock crossings.
function fibre(u,v,step){
 const seam=u/step+.1*sin(v*.14+sin(u*.17))+.07*cos(u*.43-v*.104)
 const cell=floor(seam),t=seam-cell
 const accent=sin(v*.21+cell*19)
 const shade=.25*cos((t-.45)*4.8)-.23*bell(t*8)+.14*bell((t-.27)*10)
 const tip=.55+.45*cos(v*.125+cell*2)
 return (shade+.08*accent)*(.45+tip*.55)+.11*cos(u*1.67+v*.15)*tip+.09*noise(cell,0)
}
const cuts=await sharp('art/grooming/cuts.webp').ensureAlpha().raw().toBuffer()
for(let y=0;y<512;y++)for(let x=0;x<1024;x++){
 const k=(x>>7)+8*(y>>7),i=x%128,j=y%128,at=4*(x+1024*y)
 const orig=cuts[at],style=k%10
 const edge=clamp(min(i,127-i)/19)
 let lum
 if(k<20){
  const part=[83,45,63,78,39,72,64,63,62,64,45,79,63,59,64,62,66,56,63,61][k]
  const spread=i-part,v=j+2*sin(i*.123)
  const sweep=[0,4].includes(k)?(i-part)*.65:j*.27*sin(k)
  const u=spread/(.76+.007*j)+sweep+4*sin(j*.09+.061*i+k)
  const flow=k===0||k===4?j-.0027*sq(i-part)+1.2*sin(i*.09):u
  const depth=(orig-104)*1.22+110
  const glint=bell((v-23-6*sin(1.3*k+.061*i))/9)
  const shadow=bell((v-48-7*sin(.081*i+k))/9)
  const accent=fibre(flow,k===0||k===4?i:j,8)
  lum=k===6?orig*.8+20+noise(i,j)*18:depth*(1+accent*.73+.12*glint-.12*shadow)
  lum=98+(lum-98)*(.23+.77*edge)
 }else if(k<30){
  const u=i+(2+style%4)*sin(j*.054+i*.062+style)+2*sin(i*.23-.045*j)
  const v=j+5*sin(i*.105+style)
  lum=(orig*.54+48)*(1+fibre(u,v,8)+.16*bell((v-43)/13)-.22*bell((v-85)/9))
  lum=98+(lum-98)*(.26+.74*edge)
 }else{
  const t=(j%32)/31,s=(i%32)/31
  const u=i+4*sin(t*3.1+floor(j/32))+.8*sin(t*6.1)
  lum=(orig*.36+66)*(1+.91*fibre(u,j,7.3))*(.72+.44*sin(s*3.14))*(.76+.48*bell((t-.39)/.23))
 }
 const value=max(22,min(255,round(lum/9)*9))
 cuts[at]=cuts[at+1]=cuts[at+2]=value
}
await sharp(cuts,{raw:{width:1024,height:512,channels:4}}).webp({quality:94,alphaQuality:100}).toFile('dist/locks69.webp')

const width=2048,height=192,mask=Buffer.alloc(width*height*3)
function pixel(x,y,tone,amount){
 const n=(y*width+x)*3
 mask[n]=round(255*clamp(tone))
 mask[n+1]=round(255*clamp(amount))
}
// One unit per millimetre along the lower cheek and down the mandible.
// Curves around the lips are drawn in rest space. The same UVs follow
// the reshaped chin on every face, even when the player changes colour.
function beard(b,x,y){
 const r=abs(x),full=b===3||b===6||b===7,solo=b===4||b===5
 const rough=b===7?1.8:b===3?1:.54
 const ripple=(1.4*sin(x*.62+y*.24)+.9*sin(x*1.93+y*.23)+.6*noise(x,y))*rough
 const arc=r*.86
 const line=(b===6?62:61)+.0035*sq(r)-1.4*bell(r/5)
 const curled=b===6?max(0,r-35):0
 const lip=line-.033*sq(curled)
 const radius=(b===7?10:b===6?9.6:b===3?9:7.5)+1.3*sin(.111*r)-.09*curled
 const mustache=min(radius-abs(y-lip), (b===6?68:b===5?42:45)-r)+ripple*.39
 const cheek=(b===7?67:b===3?71:b===6?78:82)-.43*(r-38)-.0069*sq(max(0,r-59))
 const mouth=88+3.5*bell((r-17)/10)-.009*sq(r+2)-7*bell(r/9)
 const whiskers=solo?(b===4?42:49):118
 const hem=b===5?max(91,100-.16*r):max(mouth,cheek)
 const edge=solo?whiskers-.18*max(0,y-95):115
 const goatee=b===4?max(92-.004*sq(r),mouth):hem
 const bottom=solo?goatee:r<31?mouth:min(cheek,91)
 let coverage=min(edge-r,y-bottom)+ripple
 if(b===4||b===2||full){
  const bridge=min((full?10:6)-abs(r-(36+2*sin(.15*y))),y-60,97-y)
  coverage=max(coverage,bridge+.35*ripple)
 }
 const patch=min(12+.085*(y-86)-r,y-84-.009*sq(r),108-y)
 if(b!==1)coverage=max(coverage,patch+.42*ripple)
 if(!solo){
  const side=min(r-(83-.21*(y-22)),111-r,y-15,71-y)
  coverage=max(coverage,side+ripple*.6)
 }
 // Keep the lips and philtrum readable even on the longest style.
 coverage=min(coverage,max(r-29,y-84+.002*sq(r)))
 const beardArea=coverage
 coverage=max(coverage,mustache)
 const density=smooth((coverage+2.5)/(b===1?12:5))
 const root=clamp((y-71)/48),u=x*(1-.0015*(y-80))+3*sin(y*.077+x*.097)
 const strands=fibre(u,y,9.2)+.13*cos(x*.36+.15*y)
 const highlight=bell((y-99-6*cos(x*.13))/10)
 let light=.47+.14*highlight-.16*bell((y-86)/7)-.19*root**3+.32*strands
 if(mustache>beardArea){
  const grain=fibre(y-.0046*sq(r)+.033*sq(curled),arc,5.8)
  light=.35+.26*bell((y-lip+1)/4)+.31*grain-.13*bell(r/4)
 }
 light*=.67+.33*smooth((coverage+1)/6)
 if(b===1)return [.48,density*(.29+.13*noise(x,y)+.10*cos(.8*x+y*2.1))]
 return [max(.13,round(light*24)/24),density]
}
for(let b=1;b<=7;b++)for(let j=0;j<128;j++)for(let i=0;i<256;i++){
 const [lum,alpha]=beard(b,i-128,14+j)
 pixel(b*256+i,j,lum,j<2?0:alpha)
}
// Brow centres measured on each painting at the inner, mid and outer ridge.
const brows=[
 [105,104,102,105,5],[108,106,102,105,5],[104,104,102,104,5],[106,104,102,105,4],
 [110,107,102,105,5],[101,98,96,100,4],[104,101,97,101,5],
 [102,99,96,101,3],[103,101,99,103,3],[102,99,96,100,3],[102,99,96,101,3],
 [107,104,99,103,4],[103,100,96,99,4],[103,101,96,100,4]
]
for(const [id,[inner,mid,arch,tail,thick]] of brows.entries()){
 for(let j=0;j<64;j++)for(let i=0;i<128;i++){
  const x=i-64,r=abs(x),t=(r-11)/44
  const y=inner+(mid-inner)*smooth(t/.4)+(arch-mid)*smooth((t-.34)/.35)+(tail-arch)*smooth((t-.67)/.34)
  const d=j+74-y,stroke=sin(r*2.35+d*.96)
  const radius=thick*(1-.72*smooth((t-.54)/.51))+.5*stroke
  const shape=min(radius-abs(d),r-10,56-r)
  const opacity=smooth((shape+1.85)/3.5)
  const tint=.44+.072*stroke+.065*cos(x*.63-d*.31)-.13*smooth((d+1)/4)
  pixel(id*128+i,128+j,tint,opacity)
 }
}
await sharp(mask,{raw:{width,height,channels:3}}).png({palette:true,colours:256,dither:0}).toFile('dist/whiskers69.png')
