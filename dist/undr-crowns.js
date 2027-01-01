import {stormHead} from './wunder-motion.js'
// Two batches per visible Wunder. The rock writes depth, the translucent
// discharges and wind sheets can then wind behind it without a post pass.
import * as T from './lib/three.module.min.js'
import {boundary,surface} from './anomaly-fields.js'
import {sculpt} from './undr-sculpt.js'
import {bands} from './undr-weave.js'
import {skin} from './undr-surface.js'
import {ease} from './sector.js'
const {sin,cos,PI,hypot,floor}=Math,TAU=PI*2
const frac=x=>x-floor(x),noise=i=>frac(sin(i*19.74+64.29)*13257.91)
function batch(body,light,capacity,mat){
 const geo=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
 const ink=new T.BufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos);geo.setAttribute('ink',ink)
 const uv=light?null:new T.BufferAttribute(new Float32Array(capacity*2),2).setUsage(T.DynamicDrawUsage)
 if(uv)geo.setAttribute('uv',uv)
 const mesh=new T.Mesh(geo,mat)
 mesh.name=light?'Wunder • discharge':'Wunder • mantle'
 geo.boundingSphere=new T.Sphere()
 mesh.renderOrder=light?1:-3
 body.add(mesh)
 const rgb=new T.Color()
 let i=0,scale=1
 return {
  rgb,mesh,
  begin(color){i=0;scale=1;rgb.set(color)},
  units(metres){scale=metres},
  v(x,y,z,k,a=1,u=0,v=0){if(uv)uv.setXY(i,u,v);pos.setXYZ(i,x*scale,y*scale,z*scale);ink.setXYZW(i++,rgb.r*k,rgb.g*k,rgb.b*k,a)},
  // Transfer a whole strip without boxing five floats per callback.
  strip(ring,order,count){
   const xyz=pos.array,rgba=ink.array,tex=uv.array
   for(let j=0;j<count;j++,i++){
    const k=order[j],shade=ring[k+3]
    xyz[i*3]=ring[k]*scale;xyz[i*3+1]=ring[k+1]*scale;xyz[i*3+2]=ring[k+2]*scale
    rgba[i*4]=rgb.r*shade;rgba[i*4+1]=rgb.g*shade;rgba[i*4+2]=rgb.b*shade;rgba[i*4+3]=ring[k+4]
    tex[i*2]=tex[i*2+1]=0
   }
  },
  end(h,r,fade){
   if(i>capacity)throw Error('Wunder capacity exceeded')
   if(!geo.boundingBox)geo.boundingBox=new T.Box3()
   // Include the moving crown tips, trailing cloth and sloping footing.
   const extent=Math.max(r,8)
   geo.boundingBox.min.set(-extent,-4,-extent);geo.boundingBox.max.set(extent,h+2,extent)
   geo.boundingBox.getBoundingSphere(geo.boundingSphere)
   geo.setDrawRange(0,i);mesh.visible=i>0;mat.opacity=fade
   if(!i)return
   pos.clearUpdateRanges();ink.clearUpdateRanges()
   pos.addUpdateRange(0,3*i);ink.addUpdateRange(0,4*i)
   if(uv){uv.clearUpdateRanges();uv.addUpdateRange(0,2*i);uv.needsUpdate=true}
   pos.needsUpdate=ink.needsUpdate=true
  }
 }
}
export function crown(body,map){
 const skinFX=skin()
 const rock=batch(body,false,5376,skinFX.rock),fire=batch(body,true,4992,skinFX.fire)
 const light=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 light.renderOrder=2;light.frustumCulled=false;body.add(light)
 const model=sculpt(rock.strip),spark=fire.v
 const {start,add,finish}=model
 let ax,ay,az,bx,by,bz,al,bl
 // A pair of independently shaded edges. Width varies along the curve.
 function strip(first,x,y,z,X,Y,Z,a,b){
  if(!first){
   spark(ax,ay,az,al);spark(bx,by,bz,bl);spark(x,y,z,a)
   spark(bx,by,bz,bl);spark(x,y,z,a);spark(X,Y,Z,b)
  }
  ax=x;ay=y;az=z;bx=X;by=Y;bz=Z;al=a;bl=b
 }
 const forms=bands(rock.v,strip)
 function stroke(x,y,z,X,Y,Z,w,a){
  const dx=X-x,dz=Z-z,d=hypot(dx,dz)
  const wx=d?w*dz/d:w,wz=d?-w*dx/d:0
  spark(x-wx,y,z-wz,a*.19);spark(x+wx,y,z+wz,a*.19);spark(X,Y,Z,a)
  spark(x,y,z,a);spark(X+wx,Y,Z+wz,a*.27);spark(X-wx,Y,Z-wz,a*.27)
 }
 // Two shallow, carved faces on each of Galdr’s orbiting stones.
 let C=1,S=0,step=1
 function orient(angle){C=cos(angle);S=sin(angle)}
 // Reuse the same four rows for every orbiting stone. Compute each
 // distinct corner once, then replay the triangle order on both faces.
 const rows=new Float64Array(16),corners=new Float64Array(40*5)
 function carving(x,y,width){
  rows[0]=y+2.19;rows[3]=x
  rows[4]=y+1.37;rows[5]=width;rows[6]=.52;rows[7]=x
  rows[8]=y-1.28;rows[9]=width*.94;rows[10]=.48;rows[11]=x
  rows[12]=y-2.15;rows[15]=x+.22
  const span=rows[0]-rows[12]
  for(let i=0;i<4;i++)for(let s=-1;s<=1;s+=2)for(let j=-2;j<=2;j+=step){
   const k=i*4,m=50*i+(s+1)*12.5+(j+2)*5,u=j*.5,w=rows[k+1]
   const X=rows[k+3]+u*w,Z=s*rows[k+2]*(1-u*u)
   corners[m]=C*X+S*Z;corners[m+1]=rows[k];corners[m+2]=C*Z-S*X
   corners[m+3]=(48+u*w/width*47)/192;corners[m+4]=(.5+(rows[0]-rows[k])/span*95)/96
  }
  for(let i=1;i<4;i++)for(let side=0;side<=25;side+=25)for(let j=0;j<4;j+=step){
   const a=(i-1)*50+side+5*j,b=a+5*step
   if(i>1){corner(a);corner(b);corner(a+50)}
   if(i<3){corner(b);corner(a+50);corner(b+50)}
  }
 }
 function corner(m){
  rock.v(corners[m],corners[m+1],corners[m+2],1,.22,corners[m+3],corners[m+4])
 }
 // Crossed tapered ribbons keep a bright core at grazing camera angles.
 // Coordinates here are in metres. Forks share the parent channel's bend.
 function bolt(x,y,z,X,Y,Z,width,power){
  const dx=X-x,dy=Y-y,dz=Z-z
  const n=Math.max(.001,hypot(dx,dy,dz)),q=Math.max(.001,hypot(dx,dy))
  const vx=-dy/q,vy=dx/q
  function face(a,b,c,w,k){
   const i=a*w,j=b*w,l=c*w
   spark(x-i,y-j,z-l,k);spark(x+i,y+j,z+l,k);spark(X-i*.78,Y-j*.78,Z-l*.78,k*.82)
   spark(X-i*.78,Y-j*.78,Z-l*.78,k*.82);spark(x+i,y+j,z+l,k);spark(X+i*.78,Y+j*.78,Z+l*.78,k*.82)
  }
  face(vx,vy,0,width,power)
  face(-vy*dz/n,vx*dz/n,q/n,width,power)
  face(vx,vy,0,width*4,.054*power)
  face(-vy*dz/n,vx*dz/n,q/n,width*4,.054*power)
 }
 // Midpoint displacement keeps the large bends when distant detail
 // drops out. A fork starts at an actual node on its parent channel.
 const head={},spine=new Float32Array(99),fork=new Float32Array(51),twig=new Float32Array(15)
 function leader(path,n,x,y,z,X,Y,Z,seed,rough){
  path[0]=x;path[1]=y;path[2]=z
  path[3*n]=X;path[3*n+1]=Y;path[3*n+2]=Z
  for(let h=n/2;h>=1;h/=2,rough*=.61){
   const step=3*h
   for(let i=step;i<n*3;i+=2*step){
    for(let a=0;a<3;a++){
     const k=i+a
     path[k]=(path[k-step]+path[k+step])*.5+rough*(noise(seed+k)-.5)*(a===1?.47:1)
    }
   }
  }
 }
 function channel(path,n,stride,width,strength,main=false){
  for(let i=0;i<3*n;i+=3*stride){
   const u=i/(3*n),j=i+stride*3
   const scale=main?.92+.18*cos(i):1-.75*u
   const glow=main?ease(.07,.22,u+stride/n):1-u*.79
   bolt(path[i],path[i+1],path[i+2],path[j],path[j+1],path[j+2],
    width*scale,strength*glow)
  }
 }
 function discharge(c,t,near){
  const {x,y,z,seed,dx,dz,flash,heat,sheet}=stormHead(c,t,head)
  const ground=(head.yGround??surface(c.x+dx,c.z+dz))-c.y
  const stride=near?1:2
  leader(spine,32,x,y,z,dx,ground,dz,seed,2.28)
  const power=flash*3.84+heat*.46
  channel(spine,32,stride,near?.044:.072,power,true)
  for(let j=0;j<6;j++){
   const i=3*(6+4*j),X=spine[i],Y=spine[i+1],Z=spine[i+2]
   const key=seed+j*151+423,a=key*2.4
   const span=(1.78+1.8*noise(key))*(1-.081*j)
   const drop=Math.min((Y-ground)*.84,span*(.54+.89*noise(key+7)))
   leader(fork,16,X,Y,Z,X+span*cos(a),Y-drop,Z+span*sin(a),key,span*.48)
   channel(fork,16,stride,near?.033:.051,flash*1.73+heat*.14)
   if(near)for(let q=0;q<2;q++){
    const k=12+q*15,angle=a+(q?1.28:-1.14)
    leader(twig,4,fork[k],fork[k+1],fork[k+2],
     fork[k]+span*.35*cos(angle),fork[k+1]-.28*drop,fork[k+2]+span*.35*sin(angle),key+q*83,.46)
    channel(twig,4,1,.022,flash*.9)
   }
  }
  // Dim lateral crawlers light the underside even before ground contact.
  for(let side=-1;side<=1;side+=2){
   const a=seed*.31+side*1.38
   leader(fork,16,x,y-.64,z,x+cos(a)*3.86,y-.61+.52*cos(a),z+sin(a)*3.86,seed+side*77,2.38)
   channel(fork,16,stride,.032,sheet*.64+.019)
  }
 }
 function blaze(c,t,near){
  const steps=near?20:11,s=t+c.key
  // Rising sheets spiral inwards. Shorter white-hot tongues overtake
  // the outer flames, with their tips breaking away above the smoke.
  for(let i=0;i<(near?14:9);i++){
   const inner=i>=8,phase=i*2.4+.78*noise(i+11),speed=(inner?3.3:2.24)+.82*(noise(i+21)-.5)
   const length=(inner?.44:.62)+.107*sin(s*3.2+phase)+.28*noise(i)
   for(let j=0;j<=steps;j++){
    const u=j/steps,v=1-u
    const a=phase+speed*s-(4.21+noise(i)*2.84)*u+.31*sin(11*u-4*s+phase)
    const l=(inner?.41:1.23+.64*noise(i+71))*(.32+.68*v)+.32*sin(phase+9*u-3*s)
    const w=(inner?.58:.74)*(.66+sin(PI*u))*(1-u*u)*(.87+.23*sin(19*u+phase-6*s))
    const X=cos(a)*l+.59*u*u*sin(s*1.42),Z=sin(a)*l+.58*u*u*cos(s*1.36),Y=-.18+c.height*length*u
    const power=(inner?1.76:.96)*v*(.84+.16*sin(13*u-7*s+i))
    strip(!j,X,Y,Z,X+cos(a+.53)*w,Y+w*.76,Z+sin(a+.53)*w,power,.009)
   }
  }
 }
 let last=-10,anchor
 return function shape(c,t,d,weather,world){
  const fade=1-ease(112,148,d)
  skinFX.update(c,t,fade,weather,world)
  if(c.kind!==0&&c===anchor&&t>=last&&(d>60?t-last<.061:d>30&&t-last<.031))return
  anchor=c;last=t
  const k=c.kind,unit=c.crownScale,h=c.height/unit,r=c.peak,a=c.angle,p=c.pulse
  rock.begin(k===2?0x494557:0x46535f)
  fire.begin(c.color)
  rock.units(unit)
  if(k!==0&&k!==1)fire.units(unit)
  let focus=.56
  const near=d<56
  step=near?1:2
  model.lod(near)
  orient(a)
  if(k===0){
   focus=.76
   discharge(c,t,near)
  }else if(k===1){
   focus=.25
   blaze(c,t,near)
  }else if(k===2){
   // A black lens with interrupted stone courses folding through its axis.
   focus=.592+.037*sin(t*.95)
   const cy=h*focus
   start(13,1.37,.93)
   for(let j=0;j<=10;j++){
    const v=j*PI/10
    add(0,cy-4.25*cos(v),0,j===10?0:4.25*sin(v),.15,.001)
   }
   finish()
   for(let i=0;i<3;i++){
    const radius=5.75+1.3*i,phi=a+i*1.12+.23*sin(t*.72+i),C=cos(phi),S=sin(phi)
    for(let j=0;j<4;j++){
     const q=j*PI/2+t*(i%2?-.38:.27)+i
     const x=radius*cos(q),y=cy+radius*sin(q),w=1.09+.49*noise(i*7+j)
     // Broad faces travel around three differently inclined planes.
     orient(phi)
     carving(x,y,w)
     orient(a)
    }
    const steps=near?36:22
    for(let j=0;j<=steps;j++){
     const b=j*TAU/steps,x=radius*cos(b)*C,z=radius*cos(b)*S,y=cy+radius*sin(b)
     strip(!j,x*.92,y-.63*sin(b),z*.92,x*.95,y-.34*sin(b),z*.95,.46,.015)
    }
   }
   // Long seams stretch downwards, carrying loose earth to the lens.
   for(let j=0;j<8;j++){
    const u=frac(t*.18+j/8),b=a+j*2.4+u*2.14,L=(1-u)*r*.72
    start(5,b)
    for(let v=0;v<=4;v++)add(cos(b)*L,u*cy+v*.53,sin(b)*L,(v===0||v===4)?0:.65*sin(PI*u),.63,.35)
    finish()
   }
  }else if(k===5){
   // Wind sheets and the debris carried inside them form the funnel.
   const steps=near?22:16
   for(let i=0;i<(near?7:4);i++){
    for(let j=0;j<=steps;j++){
     const u=j/steps,b=i*2.4+u*9-t*1.22+.32*sin(t*1.57+i+u*10)
     const l=(.97+u*1.95+u**3*6.1)*(1+.17*sin(i*5+u*6))
     const x=l*cos(b)-c.vx*u*.43,z=l*sin(b)-c.vz*u*.43
     strip(!j,x,h*u,z,x*.87,h*u+.51+.65*noise(i),z*.87,(.071+.092*noise(i))*sin(PI*u),.002)
    }
   }
  }else if(k===6){
   // Spindles gather inside the rolling circlet. Only the low tips
   // sample the terrain, always within the live edge on impact.
   focus=.74-.33*p
   for(let i=0;i<(near?16:10);i++){
    const b=i*2.4+a,L=(.26+.63*noise(i+31))*boundary(c,b,c.radius+.8*(r-c.radius)*(1-p))
    const x=L*cos(b),z=L*sin(b),H=16.73+1.91*noise(i)-5.31*p
    // Sample the actual impact point on the slope, preserving tip clearance.
    const ground=(surface(c.x+x*unit,c.z+z*unit)-c.y)/unit
    const low=ground+.38/unit+(1-p)*(.31+.21*noise(i))*h
    // Long steel point, swept barbs, dark recessed neck and a bright
    // cutting ridge. The point follows the original impact path.
    const twist=.21*sin(t*.98+i),w=.39+.24*noise(i+5),length=H-low
    start(5,b,.54,true)
    add(x,low,z,0,2.1,1.21)
    add(x,low+length*.39,z,w*.68,1.56,.36)
    add(x,low+length*.49,z,w*1.26,1.23,.14)
    add(x,low+length*.454,z,w*.44,.29,.02)
    add(x*.89+twist,low+length*.85,z*.89,w*.55,.51,.07)
    add(x*.81+twist,H,z*.81,w*.88,1.45,.41)
    add(x*.76+twist,H+.19,z*.76,0,.68,.47)
    finish()
    stroke(x,low,z,x+w*.63*cos(b),low+length*.42,z+w*.63*sin(b),.055,.55+.83*p)
    stroke(x,low,z,x*.96,ground+.08/unit+(low-ground)*.8*(1-p),z*.96,.086,.03+.32*w+1.5*p)
   }
   forms.circlet(c,t,near)
  }
  light.visible=k===0||k===1||k===2||k===6
  skinFX.focusY.value=focus*c.height
  if(k===0)light.position.set(head.x,head.y-.92,head.z)
  else light.position.set(0,skinFX.focusY.value,0)
  light.scale.setScalar(c.height*(k===0?.68:.451))
  light.material.color.copy(fire.rgb);light.material.opacity=fade*(k===0?.045+.83*head.flash+.22*head.sheet:(.09+.12*p+.14*c.warn)*(k===2?.33:1))
  rock.end(c.height,r*1.53,fade);fire.end(c.height,r*1.53,fade)
 }
}
