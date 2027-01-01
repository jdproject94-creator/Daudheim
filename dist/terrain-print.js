import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'

// Four relief prints, wrapped at the edges. One sample per terrain fragment.
export function terrainPrint(){
 const n=512, p=new Uint8Array(n*n*4).fill(128), random=rng(90351)
 const int=k=>Math.floor(random()*k)
 const dab=(x,y,c,v)=>{p[4*((Math.round(x)&511)+512*(Math.round(y)&511))+c]=v}
 // RGBA store aggregate, plant litter, exposed stone and wind-scoured deposits.
 // Chipped clasts and fractured ledges. Light catches the shorter edge.
 function chip(x,y,c,w,h,albedo){
  const skew=random()-.5
  for(let j=-h;j<=h;j++){
   const edge=Math.abs(j)/h
   const start=Math.round(j*skew-w*(1-edge*.38)+random())
   const end=Math.round(j*skew+w*(1-edge*.55)-random())
   for(let i=start;i<=end;i++){
    const val=j===h||i===end?47:j===-h&&i<end-1?226:j>h*.25?albedo-33:albedo
    dab(x+i,y+j,c,val)
   }
  }
 }
 for(let k=0;k<805;k++){
  const x=int(n),y=int(n)
  for(let j=0;j<6;j++)chip(x+int(28),y+int(19),0,1+int(3),1+int(2),106+int(92))
  if(k%2===0)for(let j=0;j<6;j++)chip(x+int(44),y+int(27),2,3+int(11),1+int(5),96+int(80))
 }
 // Flattened sedge, bent needles and lone copper leaves among the tufts.
 for(let k=0;k<2270;k++){
  const x=int(n),y=int(n),wind=random()*2-1
  for(let j=0;j<11;j++){
   const u=x+int(14),v=y+int(9),s=wind+random()-.5,l=2+int(6)
   for(let a=0;a<l;a++){
    const b=u+s*a
    dab(b+1,v-a+1,1,66)
    dab(b,v-a,1,a===l-1?219:a<2?91:159+int(29))
   }
  }
  if(k%4===0)chip(x,y,1,2,1,240)
 }
 // Broken shoots, forked twigs and torn edges in the litter.
 for(let k=0;k<300;k++){
  let u=int(n),v=int(n),a=random()*6.283
  const length=7+int(19)
  for(let j=0;j<length;j++){
   a+=(random()-.5)*.39;u+=Math.cos(a);v+=Math.sin(a)
   dab(u,v+1,1,36);dab(u,v,1,j%7?208:111)
   if(j===6)for(let m=1;m<7;m++)dab(u+Math.cos(a+.83)*m,v+Math.sin(a+.83)*m,1,192)
  }
 }
 // Ragged wind lips. Also reads as pooled sediment in damp hollows.
 for(let k=0;k<670;k++){
  const x=int(n),y=int(n),w=5+int(43),h=1+int(4)
  for(let i=0;i<w;i++){
   const v=y+Math.sin(i*.2+k)*1.2-i*.22
   const d=Math.round(h*Math.sin(Math.PI*i/w))
   for(let j=0;j<d;j++)dab(x+i,v+j,3,j===0?195:145)
   if(d)dab(x+i,v+d,3,76)
  }
 }
 const tex=new T.DataTexture(p,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.magFilter=T.NearestFilter;tex.minFilter=T.NearestMipmapLinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}

export const terrainPigment=`
 // Dissolve the fine print before the horizon and preserve the old ice engravings.
 vec4 cut=texture2D(screePrint,p*(38./512.))-.502;
 float closeInk=(1.-smoothstep(9.,31.,dist))*(1.-host);
 float roots=max(-topo.z,0.);
 float turf=soil*(1.-crop)*(1.-exposed)*(1.-wash);
 float green=turf*(1.-total+.89*belts.a+.23*belts.g);
 float frost=belts.r*snow;
 float pumice=belts.b*(1.-wash);
 float wetBank=max(wash,water*.78);
 float chips=mix(cut.r,cut.b,max(exposed,belts.g*.9));
 float relief=mix(chips,mix(cut.g,cut.r,.15),green);
 relief=mix(relief,.75*cut.a+.69*cut.r,max(wetBank,pumice));
 relief=mix(relief,.47*cut.a+.08*cut.b,frost);
 vec3 roadInk=mix(vec3(.056,.043,.033),vec3(.131,.101,.073),smoothstep(.28,.69,.62*b+.38*a));
 roadInk*=1.-.43*tire-.24*wetBank;
 vec3 duff=mix(vec3(.034,.030,.021),vec3(.076,.082,.039),smoothstep(.26,.69,.6*b+.4*c-.18*roots));
 vec3 baseInk=mix(roadInk,duff,soil);
 vec3 regional=arctic*belts.r+mix(heath,flint,.58)*belts.g+ash*belts.b+fen*belts.a;
 baseInk=mix(baseInk,baseInk*(1.-total)+regional,soil*.85);
 vec3 washInk=mix(ground,baseInk,.64*(1.-crop)*(1.-.8*frost));
 washInk*=vec3(1.-.15*pumice,.93+.07*frost,.91+.09*frost+.14*pumice);
 washInk*=1.-.17*roots-.08*green;
 washInk*=1.+relief*1.97+.27*(b-.5);
 washInk+=vec3(.106,.066,.023)*green*max(0.,cut.g-.19)*(.42+litter);
 washInk+=vec3(.052,.053,.048)*max(0.,chips)*(1.-green)*(1.-frost);
 // A few worn edges carry the local colour of the aggregate.
 washInk+=vec3(.078,.067,.052)*max(0.,cut.r-.06)*(1.-green)*(1.-frost);
 washInk+=vec3(.09,.058,.018)*max(0.,cut.g-.09)*green;
 ground=mix(ground,washInk,closeInk);
`
