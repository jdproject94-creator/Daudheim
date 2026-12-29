import * as T from './lib/three.module.min.js'
import {hostMargin} from './biomes.js'
import {rng} from './sector.js'

// One nearest-sampled plate for the whole lake. Two rows of 96×56 cells
// describe the shallow and deeper ranks. Their poses share a bank of
// sixty 36×44 block prints. No per-body draw, actors or collision volumes.
const side=384
let texture
export function hostTexture(){
 if(texture)return texture
 const data=new Uint8Array(side*side*4),random=rng(713195)
 const {floor,sin,cos,hypot,round,PI}=Math
 const at=(x,y)=>4*(x+y*side)
 const dye=(x,y,ink)=>{
  const k=at(x,y)
  data[k]=ink;data[k+1]=round(ink*(.63+.34*random()))
 }
 for(let id=0;id<60;id++){
  const X=36*(id%10)+18,Y=118+floor(id/10)*44+22
  // Taper each segment rather than rotating a solid block of pixels.
  function limb(x,y,u,v,r,s,ink){
   const dx=u-x,dy=v-y,len=dx*dx+dy*dy||1
   const reach=Math.max(r,s)
   for(let j=floor(Math.min(y,v)-reach);j<=Math.max(y,v)+reach;j++)
    for(let i=floor(Math.min(x,u)-reach);i<=Math.max(x,u)+reach;i++){
     const f=Math.min(1,Math.max(0,((i-x)*dx+(j-y)*dy)/len))
     const d=hypot(i-x-f*dx,j-y-f*dy),radius=r+(s-r)*f
     if(d>radius+.28)continue
     const tone=d>radius-.38?.74:.98
     dye(X+i,Y+j,ink*tone*(.90+.10*random()))
    }
  }
  const bent=id>=36,kit=id%4,coat=kit<2
  const lean=(random()-.5)*2.1
  for(const sign of [-1,1]){
   const advance=sign*(id%2?1:-1)
   const k=sign*(bent?3+random()*4:1+random()*2.6)
   const foot=k+(random()-.5)*(bent?9:3),heel=13+advance*(bent?3:1.6)
   limb(sign*1.65,1,k,7,1.85,1.42,208)
   limb(k,7,foot,heel,1.42,1.05,181)
   limb(foot,heel,foot+1.06*sign,heel+1,1.19,1.07,222)
   const elbow=sign*(bent?5+random()*6:4.5+random()*1.9)
   const handX=sign*(bent?6+random()*6:4+random()*2.9)
   const handY=bent?-12+random()*16:2.4*advance-.84
   limb(3*sign+lean,-8,elbow,-3,1.52,1.15,223)
   limb(elbow,-3,handX,handY,1.23,.85,191)
   limb(handX,handY,handX,handY+.69,.9,.9,208)
   // A long shaft and an oval shield among the old coats. In the next
   // line a rectangular pack and a shorter object slung crosswise.
   if(!bent&&kit===0&&sign<0){
    limb(handX+2,-18,handX-1,12,.53,.47,194)
    limb(handX+2,-19,handX+2,-16,.53,1.1,209)
   }
   if(kit===1&&sign>0)limb(elbow,-5,elbow-.1,-2,4.1,4.36,184)
  }
  limb(lean,-7,0,0,4.02,3.12,240)
  if(coat)limb(0,-1,0,3,3.05,4.5,206)
  if(kit===2){
   for(let i=-3;i<=3;i++)limb(i,-9,i,-2,.81,.91,222)
   limb(-6,-13,4,4,.67,.92,232)
  }
  limb(lean,-8,lean,-12,1.72,1.28,186)
  const head=lean+(random()-.5)*(bent?4:1.1)
  limb(lean,-12,head,-14,2.22,2.03,238)
  if(kit>=2)limb(head-1,-14,head+1,-14,1.87,1.88,227)
  if(kit===3)limb(head-3,-13,head+3,-13,.57,.57,210)
 }
 // A torn column crosses the basin. The formations drift apart at the
 // southern edge. Most stragglers lie at different angles to the ranks.
 const counts=[0,0]
 for(let z=0;z<56;z++)for(let x=0;x<96;x++){
  const u=x*4-276,v=z*4-1430
  if(hostMargin(u,v)<6)continue
  const rank=x-48,track=rank-5*sin(z*.123)-.25*(z-27)
  const line=(Math.abs(track)<5||Math.abs(track+16)<3||Math.abs(track-20)<2.8)
  const column=line&&z<44&&z>6&&z%8!==5&&random()<.78
  if(!column&&random()>.078)continue
  const layer=random()<(column?.34:.54)?1:0
  const k=at(x,z+56*layer)
  const posture=column?floor(random()*36):36+floor(random()*24)
  const angle=column?-.31-.46*cos(z*.123)+.37*(random()-.5):random()*PI*2
  data[k]=posture+1
  data[k+1]=round(128+(random()-.5)*(column?112:228))
  data[k+2]=round(128+(random()-.5)*(column?91:222))
  data[k+3]=round(255*(1+angle/(2*PI))%255)
  counts[layer]++
 }
 texture=new T.DataTexture(data,side,side)
 texture.name='Frozen Host • survey plate'
 texture.magFilter=texture.minFilter=T.NearestFilter
 texture.generateMipmaps=false;texture.needsUpdate=true
 texture.userData.ranks=counts
 return texture
}

// Injected after the ice pigment, before ground shadows, wetness, ash and
// the hand lamp. Refract the eye ray through each layer separately. Wind
// moves only the veil of powder, never the cracks or shapes beneath it.
export const hostGLSL=`
 if(host>.001&&dist<41.){
  vec2 slope=.76*d.xz*inversesqrt(max(.01,dot(d,d)-.58*dot(d.xz,d.xz)));
  vec2 shifts=vec2(c-.5,grain.g-.5);
  float trapped=0.;
  for(int plane=0;plane<2;plane++){
   float bottom=float(plane);
   vec2 lake=p+vec2(278.,1432.)+slope*(.32+.54*bottom)+shifts*(.072+.058*bottom);
   // Bend the lines gradually and shear the deeper band along the fault.
   lake+=vec2(sin(lake.y*.052)*.87+bottom*1.3,.66*cos(.063*lake.x)-.82*bottom);
   vec2 indexHost=floor(lake*.25);
   if(any(lessThan(indexHost,vec2(0.)))||any(greaterThanEqual(indexHost,vec2(96.,56.))))continue;
   vec2 address=(indexHost+vec2(.5,56.*bottom+.5))/384.;
   vec4 body=floor(textureLod(hostPrint,address,0.).rgba*255.+.5);
   if(body.r<.5)continue;
   vec2 delta=lake-indexHost*4.-2.-(body.gb-128.)*.005;
   float bearing=body.a*.02463994;
   float ct=cos(bearing),st=sin(bearing);
   vec2 pos=mat2(ct,-st,st,ct)*delta;
   vec2 block=floor(pos*17.+vec2(18.5,22.5));
   if(any(lessThan(block,vec2(0.)))||any(greaterThanEqual(block,vec2(36.,44.))))continue;
   float pose=body.r-1.;
   vec2 tile=vec2(36.*mod(pose,10.),118.+44.*floor(pose*.1));
   vec2 fig=textureLod(hostPrint,(tile+block+.5)/384.,0.).rg;
   trapped=max(trapped,mix(fig.r,fig.g,.63)*(.96-.36*bottom));
  }
  float airPits=smoothstep(.68,.85,grit.g)*smoothstep(.52,.69,b);
  float dustRoll=textureLod(tex,p*vec2(.024,.006)-vec2(.0007,.008)*t,0.).r;
  float sweep=smoothstep(.36,.74,.59*dustRoll+.33*furrowIce+.28*grain.r);
  float opening=1.-smoothstep(.42,.71,furrowIce+.15*(b-.5)-.17*sweep);
  float mask=host*(1.-smoothstep(15.,41.,dist));
  float clearIce=(.17+.83*opening)*smoothstep(.02,.38,nd);
  float shadow=trapped*clearIce*(.71+.26*stipple);
  vec3 buried=mix(arctic,vec3(.006,.017,.026),min(.94,shadow));
  buried+=vec3(.11,.16,.18)*(airPits+.31*veinIce)*(.34+.66*opening);
  buried+=vec3(.061,.078,.09)*(1.-sweep)*(.26+.74*grain.r);
  // A dark parting with a thin crushed lip remains attached to the
  // surface while the silhouettes beneath it shift with view angle.
  vec2 joint=mat2(.83,-.56,.56,.83)*p;
  float hair=abs(fract((joint.x+.17*abs(mod(joint.y,2.3)-1.15)+.13*c)/4.9)-.5)*4.9;
  float rift=(1.-smoothstep(.003,.018,hair))*(.35+.65*opening);
  float rim=(1.-smoothstep(.014,.05,hair))*(.24+.76*opening);
  buried+=vec3(.081,.108,.12)*rim*(.4+grain.g);
  buried*=1.-.72*rift;
  arctic=mix(arctic,buried,mask);
 }
`
