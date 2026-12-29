import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'

// Approximate equatorial coordinates (RA hours, declination degrees,
// visual magnitude, warmth). These anchor the wandering procedural field.
const beacons=[
 // Local asterisms — raven, longship and hammer
 [4,53,1],[4.4,51,1.8],[4.8,47,1.3],[5.25,49,1.6],[5.7,52,1],[4.9,49,.7],[4.7,44,2],
 [8,30,1],[8.25,26,1.7],[8.65,25,1.4],[9,25,2],[9.5,27,1.2],[9.69,31,.7],[8.85,30,1.5],[8.85,35,.65],[9.22,34,2],
 // Polaris, the Dipper and Cassiopeia
 [2.53,89.26,2,.56],[11.06,61.75,1.8,.84],[11.03,56.38,2.37],[11.9,53.69,2.44],
 [12.26,57.03,3.3],[12.9,55.96,1.76],[13.4,54.93,2.23],[13.42,54.99,4],[13.79,49.31,1.85],
 [.15,59.15,2.3],[.68,56.54,2.2,.78],[.95,60.72,2.45],[1.43,60.24,2.68],[1.91,63.67,3.36],
 // Cygnus, Vega, Altair, Hercules, Arcturus and the northern crown
 [20.69,45.28,1.25],[20.37,40.26,2.2,.52],[19.75,45.13,2.87],[20.77,33.97,2.5,.88],
 [19.51,27.96,3.1,.83],[18.62,38.78,.03],[19.85,8.87,.77,.44],[19.77,10.61,2.7,.87],
 [19.92,6.41,3.7],[16.5,21.49,2.8,.65],[17.24,14.39,2.78,.92],[14.26,19.18,-.05,.91],[15.58,26.71,2.22],
 // Pegasus, Andromeda, Perseus, Aries, Auriga and Taurus
 [23.08,15.21,2.5],[23.06,28.08,2.44,.8],[.22,15.18,2.83],[.14,29.09,2.06],
 [1.16,35.62,2.06,.88],[2.06,42.33,2.1,.73],[3.41,49.86,1.79,.55],[3.14,40.95,2.1],
 [2.12,23.46,2,.83],[5.28,46,0,.61],[5.99,44.95,1.9],[5.44,28.61,1.65],
 [4.6,16.51,.87,.95],[3.79,24.1,2.87],[3.75,24.47,3.8],[3.77,23.95,4.1],[3.82,24.05,3.65],
 // Orion, Sirius, Procyon, Gemini, Leo
 [5.92,7.41,.5,1],[5.42,6.35,1.64],[5.53,-.30,2.22],[5.60,-1.20,1.69],
 [5.68,-1.94,1.8],[5.59,-5.45,3.8],[5.80,-9.67,2.06],[5.24,-8.20,.13],
 [6.75,-16.72,-1.46,.29],[7.66,5.23,.34,.53],[7.58,31.89,1.58],[7.76,28.02,1.14,.79],
 [10.14,11.97,1.36],[11.82,14.57,2.14],[10.33,19.84,2.28,.86],[22.96,-29.62,1.16]
]

// Bake a seam-free northern sky onto an octahedral map. The maps encode
// luminance and premultiplied temperature together. No sprite draw calls.
export function starAtlas(soft){
 const size=soft?1024:2048,rand=rng(20421017),bytes=new Uint8Array(size*size*2)
 const {abs,exp,floor,min,max,cos,sin,sqrt,PI}=Math
 function place(x,y,z,mag,warm){
  const w=1/(abs(x)+abs(y)+abs(z))
  const u=z<0?(1-abs(y)*w)*(x<0?-1:1):x*w
  const v=z<0?(1-abs(x)*w)*(y<0?-1:1):y*w
  const cx=(.5+.5*u)*size-.5,cy=(.5+.5*v)*size-.5
  const glow=max(0,1-mag*.21),r=glow>.12?soft?3:6:1
  const sigma=(soft?.32:.42)+glow*(soft?.29:.42)
  const power=min(264,217*exp(-mag*.61))*(soft?.65:1)
  // Transform the point-spread function by the local projection, keeping
  // even the brighter stars round as the sky turns across the octants.
  const sx=x<0?-1:1,sy=y<0?-1:1
  const du=(z<0?-sx*sy*y:x)-sx*z,dv=(z<0?-sx*sy*x:y)-sy*z
  const scale=w/(sigma*sigma),uu=(2-du*du)*scale,vv=(2-dv*dv)*scale,uv=2*(sx*sy-du*dv)*scale
  for(let j=max(0,floor(cy)-r);j<=min(size-1,floor(cy)+r+1);j++){
   for(let i=max(0,floor(cx)-r);i<=min(size-1,floor(cx)+r+1);i++){
    const a1=cx-i,a2=cy-j,d=uu*a1*a1+uv*a1*a2+vv*a2*a2,k=(j*size+i)*2
    const a=power*(exp(-.5*d)+(r>1?.043*glow*exp(-.046*d):0))
    bytes[k]=min(255,bytes[k]+a+.5)
    bytes[k+1]=min(255,bytes[k+1]+a*warm+.5)
   }
  }
 }
 for(const [ra,dec,m,w=.16] of beacons){
  const a=ra*PI/12,d=dec*PI/180
  place(cos(a)*cos(d),sin(a)*cos(d),sin(d),m,w)
 }
 // Mjölnir as a suspended pendant. Lay it out on a tangent plane so the
 // eye and flared hammer face retain their proportions near the pole.
 const a=18.6*PI/12,d=55*PI/180
 function pin(e,n,m){
  const u=e*PI/180,v=n*PI/180,l=1/sqrt(1+u*u+v*v),h=cos(d)-v*sin(d)
  place((cos(a)*h-sin(a)*u)*l,(sin(a)*h+cos(a)*u)*l,(sin(d)+v*cos(d))*l,m,.22)
 }
 const profile=[[0,8,.04],[1.95,6.25,1],[1.14,4.3,1.1],[1.24,-1.4,.32],[6,-2.62,.63],[7,-6.55,.05],[3.39,-5.92,1],[0,-7,.1]]
 const outline=[...profile,...profile.slice(1,-1).reverse().map(([x,y,m])=>[-x,y,m])]
 for(let i=0;i<outline.length;i++){
  const [x,y,m]=outline[i],[X,Y]=outline[(i+1)%outline.length]
  pin(x,y,m)
  const count=Math.ceil(Math.hypot(X-x,Y-y)*(soft?5:10))
  for(let j=1;j<count;j++)pin(x+(X-x)*j/count,y+(Y-y)*j/count,4.66)
 }
 pin(0,6.1,1.5);pin(0,-3.98,.45)
 // Bias faint stars toward the Galactic plane. The shader masks the Rift.
 for(let i=0;i<21800;i++){
  const z=rand()*1.67-.67,r=sqrt(1-z*z),theta=2*PI*rand()
  const x=r*cos(theta),y=r*sin(theta),b=abs(-.86767*x-.19808*y+.45598*z)
  if(i>=4900&&b>.17*rand())continue
  place(x,y,z,2.6+3.35*sqrt(rand()),rand()**2)
 }
 const stars=new T.DataTexture(bytes,size,size,T.RGFormat)
 stars.minFilter=T.LinearMipMapLinearFilter
 stars.magFilter=T.LinearFilter
 stars.generateMipmaps=true
 stars.needsUpdate=true
 return stars
}

// World east, up, south -> equatorial frame at ~51° N in mid-October.
export function orientChart(frame,a){
 const phi=a+1.99,s=Math.sin(phi),c=Math.cos(phi)
 frame.set(-s,c*.62932,c*.77715, c,s*.62932,s*.77715, 0,.77715,-.62932)
}
