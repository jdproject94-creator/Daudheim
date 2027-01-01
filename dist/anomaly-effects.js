import {stormHead,thundercloud,fragments} from './wunder-motion.js'
import * as T from './lib/three.module.min.js'
import {rng,ease} from './sector.js'
import {crown} from './undr-crowns.js'
import {surface,position} from './anomaly-fields.js'
const {sin,cos,PI,max,min,abs,floor,hypot}=Math
const tau=2*PI,fract=a=>a-floor(a),mix=(a,b,f)=>a+(b-a)*f
const smokeCount=43,ashCount=352,stoneCount=23

// Two independent noise fields make up the hanging veils of smoke.
// No per-frame canvas or GPU noise loops.
function cloudTexture(seed,soot=false){
 const random=rng(seed),noise=Float32Array.from({length:65536},()=>random())
 const at=(x,y)=>noise[(x&255)+((y&255)<<8)]
 function smooth(x,y){
  const i=floor(x),j=floor(y),u=ease(0,1,x-i),v=ease(0,1,y-j)
  return mix(mix(at(i,j),at(i+1,j),u),mix(at(i,j+1),at(i+1,j+1),u),v)
 }
 const n=64,data=new Uint8Array(n*n*4)
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){
  const u=2*i/n-1,v=2*j/n-1
  const w=smooth(u*2.3,v*2.3),s=smooth(5*u+w,5*v-w)
  const m=.34*w+.32*s+.17*smooth(u*13+s,v*13+w)+.11*smooth(u*38,v*38)+.06*random()
  const r=hypot(u,v),edge=1-ease(.27,1.02,r+.57*(.5-m))
  const tone=soot?.15+.85*ease(.29,.71,m+.09*(s-w)):.17+.83*ease(.27,.68,m)
  const alpha=edge*ease(.065,.62,m)*.94*(1-ease(.91,1,max(abs(u),abs(v))))
  if(soot){
   // Eroded edges with a denser heart. Keep four visible bands in the folds.
   const density=(1-ease(.45,.98,r+.77*(.5-m)))*ease(.18,.57,m)
   const value=45+42*floor(5*tone)
   data[k++]=value;data[k++]=value;data[k++]=value
   data[k++]=255*density*(1-ease(.88,1,max(abs(u),abs(v))))
   continue
  }
  data[k++]=255*tone;data[k++]=255*tone;data[k++]=255*tone;data[k++]=255*alpha
 }
 const map=new T.DataTexture(data,n,n)
 map.generateMipmaps=true;map.minFilter=T.NearestMipmapNearestFilter
 map.magFilter=T.NearestFilter;map.needsUpdate=true
 return map
}
function geometry(n,colors=true){
 const mesh=new T.BufferGeometry()
 const attribute=(name,size)=>mesh.setAttribute(name,new T.BufferAttribute(new Float32Array(size*n),size).setUsage(T.DynamicDrawUsage))
 attribute('position',3)
 if(colors)attribute('color',4)
 return mesh
}
const faded={transparent:true,depthWrite:false,vertexColors:true}

// Render all overlapping smoke veils in one batch. Offset in eye space
// before projection so each plume always faces the camera, including lean.
function plumes(map){
 const geo=geometry(4*smokeCount),uv=[],index=[]
 for(let i=0;i<smokeCount*4;i+=4){
  const u=(i>>2)&1,v=(i>>3)&1
  uv.push(u,v,1-u,v,1-u,1-v,u,1-v)
  index.push(i,i+1,i+2,i,i+2,i+3)
 }
 geo.setIndex(index)
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('spread',new T.BufferAttribute(new Float32Array(8*smokeCount),2).setUsage(T.DynamicDrawUsage))
 const mat=new T.MeshBasicMaterial({...faded,map})
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec2 spread;\n'+shader.vertexShader.replace('#include <project_vertex>',
   'vec4 mvPosition=modelViewMatrix*vec4(transformed,1.0);mvPosition.xy+=spread;gl_Position=projectionMatrix*mvPosition;')
 }
 return new T.Mesh(geo,mat)
}
// Eight chipped corners give each tumbling clod a broken silhouette.
function rubble(){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([
  -.11,-.06,.08, .07,-.09,.11, .12,-.04,-.06, -.05,-.08,-.08,
  -.08,.06,.10, .06,.07,.07, .09,.08,-.04, -.12,.04,-.03
 ],3))
 g.setIndex([0,2,1,0,3,2, 4,5,7,5,6,7, 0,1,4,1,5,4, 1,2,5,2,6,5, 2,3,6,3,7,6, 3,0,7,0,4,7])
 g.computeVertexNormals()
 return g
}
export function materialKit(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=128
 const g=canvas.getContext('2d'),d=g.createRadialGradient(64,64,0,64,64,64)
 for(const [radius,tone] of [[0,'#fff'],[.085,'#ffffffcf'],[.25,'#ffffff4c'],[.53,'#ffffff1f'],[1,'#ffffff00']])d.addColorStop(radius,tone)
 g.fillStyle=d;g.fillRect(0,0,128,128)
 const random=rng(73198)
 return {glow:new T.CanvasTexture(canvas),dust:cloudTexture(7865),soot:cloudTexture(23198,true),
  pebble:rubble(),seeds:Float32Array.from({length:768},()=>random())}
}
export function disturbance(scene,kit){
 const {glow,dust,pebble,seeds:r}=kit
 const group=new T.Group(),body=new T.Group()
 const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 const smoke=plumes(dust)
 const strands=new T.LineSegments(geometry(672),new T.LineBasicMaterial({...faded,blending:T.AdditiveBlending}))
 const ash=new T.Points(geometry(ashCount),new T.PointsMaterial({...faded,size:.11,map:glow,blending:T.AdditiveBlending}))
 // One point batch, with a few larger flecks among the fine dust.
 ash.geometry.setAttribute('grain',new T.BufferAttribute(Float32Array.from({length:ashCount},(_,j)=>.57+1.17*r[j+358]**3),1))
 ash.material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float grain;\n'+shader.vertexShader.replace('gl_PointSize = size;','gl_PointSize = size * grain;')
 }
 const stones=new T.InstancedMesh(pebble,new T.MeshLambertMaterial({color:0x6e6458,flatShading:true}),stoneCount)
 stones.instanceMatrix.setUsage(T.DynamicDrawUsage)
 group.name='Wunder'
 group.visible=false;group.add(body);scene.add(group)
 const shape=crown(body,glow)
 body.add(smoke,sprite,strands,ash,stones)
 for(const o of [smoke,sprite,strands,ash,stones])o.frustumCulled=false
 // Keep glow, discharge filaments and cinders legible through the smoke.
 smoke.renderOrder=0;strands.renderOrder=sprite.renderOrder=ash.renderOrder=1
 const {position:lines,color:light}=strands.geometry.attributes
 const {position:motes,color:fire}=ash.geometry.attributes
 const {position:clouds,color:fog,spread}=smoke.geometry.attributes
 const tint=new T.Color(),veil=new T.Color(),obj=new T.Object3D()
 let n=0,X=0,Y=0,Z=0
 function vertex(x,y,z,a){
  lines.setXYZ(n,x,y,z);light.setXYZW(n++,tint.r,tint.g,tint.b,a)
 }
 function to(x,y,z,a){
  vertex(X,Y,Z,a);vertex(x,y,z,a)
  X=x;Y=y;Z=z
 }
 const history={},head={},scatter=fragments(stones,obj,r)
 let plume=0,attenuation=1
 function put(x,y,z,width,height,angle,red,green,blue,alpha){
  const C=cos(angle),S=sin(angle)
  const opacity=alpha*attenuation
  for(let m=0;m<4;m++){
   const i=4*plume+m,A=m===0||m===3?-width:width,B=m<2?-height:height
   clouds.setXYZ(i,x,y,z);spread.setXY(i,A*C-B*S,A*S+B*C)
   fog.setXYZW(i,red,green,blue,opacity)
  }
  plume++
 }
 let lastField,lastMist=-1
 function draw(f,t,distance,weather,world){
  const {core:c}=f,{kind:k,pulse:p,x,y,z}=c
  smoke.material.map=k===0?kit.soot:dust
  const y0=surface(f.x,f.z),near=distance<38
  const electric=k===0||k===6,heat=k===1,wind=k===5,gas=k===4,orb=k===2,web=k===3,shock=k===7
  const s=t+f.phase*11,b=sin(s*3.28),spin=s*(wind?-1.22:1.84)
  // Use the same prevailing direction as chimney smoke, with local gusts.
  const gust=(.42+1.2*(weather?.wind??.34))*(.93+.18*sin(.82*s)+.096*sin(1.47*s))
  const height=[1.14+.18*b,.38,1.65+.23*b,1.05+.41*b,.39,1.21,2.41+.18*b,1.21+.18*b][k]
  const size=[1.61,2.68,1.75,1.78,2.36,2.18,2.13,2.42][k]
  tint.set(c.color);veil.set(c.haze)
  group.visible=true;group.position.set(f.x,y0,f.z);body.position.set(x-f.x,y-y0,z-f.z)
  shape(c,t,distance,weather,world)
  const close=distance<76
  ash.visible=close
  sprite.visible=close&&(electric||heat||orb)
  if(!close){strands.visible=stones.visible=false}
  sprite.material.color.copy(tint)
  const swell=(.82+.13*b+.05*sin(s*9.7))*(.46+.54*p)
  sprite.material.opacity=.69*swell
  sprite.scale.setScalar(size*(.87+.26*swell))
  sprite.position.set(0,height,0)
  // Reuse distant smoke attributes between beats. Collision, the moving
  // core and material uniforms have already advanced.
  if(k!==0&&f===lastField&&t>=lastMist&&distance>87&&t-lastMist<.06)return
  lastField=f;lastMist=t
  const count=near?smokeCount:distance<86?28:15
  const hazeFade=1-ease(100,148,distance),nearFade=1-ease(28,38,distance),midFade=1-ease(72,86,distance)
  plume=0
  smoke.geometry.setDrawRange(0,6*count)
  if(k===0){
   stormHead(c,t,head)
   sprite.position.set(head.dx,head.yGround-y+.14,head.dz)
   sprite.scale.setScalar(1.9+2.4*head.heat)
   sprite.material.opacity=.98*head.flash+.31*head.heat
  }
  const rate=gas?.096:web?.126:heat?.38:wind?.31:.21
  const dustLift=shock?ease(.42,.61,c.beat)*(1-ease(.76,1,c.beat)):0
  for(let j=0;j<count;j++){
   attenuation=hazeFade*(j>=28?nearFade:j>=15?midFade:1)
   if(k===0&&j%5!==4){thundercloud(head,j-floor(j/5),s,gust,r,put);continue}
   const speed=rate*(.63+.82*r[j+63]),u=fract(s*speed+r[j]),age=u/speed
   const phase=r[j+111]*tau,soil=j%5===1,drifting=j%4===3&&!soil
   const roll=sin(phase+3.81*u+.67*s),eddy=cos(s*.49-4.32*u+phase)
   const lag=min(age,u*(drifting?1.83:soil?.96:.54))
   position(f,t-lag,history,false)
   const radius=soil?(.49+2.32*r[j+148])*(shock?.5+.78*dustLift:1):
    wind?.22+u*u*(1.42+1.36*r[j+35]):gas?(.29+2.15*r[j+12])*(.69+u*.48):
    heat?.35+1.23*(1-u)*r[j+9]:.22+1.42*r[j+3]
   const a=phase+.34*roll+(wind?11.41*u-1.22*s:heat?5.9*u+.76*s:web?1.57*u:.56*u)
   const breeze=gust*u*u*(soil?.85:wind?.49:drifting?2.37:1.38)
   const X=history.x-x+cos(a)*radius+breeze+.36*eddy*u
   const Z=history.z-z+sin(a)*radius-.334*breeze+.41*roll*u
   const bed=soil||gas||shock?surface(x+X,z+Z)-y:0
   const lift=soil?.19+.32*u:gas?.28+u*(.39+.86*r[j+20]):
    shock?.24+u*(1.33+4.24*dustLift+.64*c.warn):
    wind?u*c.height*.92:orb?(1-u)*height:heat?.28+c.height*(.39+.63*r[j+20])*u:
    web?.24+c.height*(.25+.69*r[j+21])*u:k===6?height+.59-u*2.07:u*3.54
   const Y=bed+lift+.14*roll*(soil?.29:1)
   const width=(.62+.71*r[j+8])*(.53+1.44*u**.76)*(soil?.73:wind?.66+u*.61:gas?1.66:heat?1.03:1.18)
   const tall=width*(soil?.32:gas?.57:heat?1.39:web?1.63:drifting?1.19:.91)
   const density=soil?.29:wind?.4:gas?.39:web?.33:shock?.21+.3*dustLift:orb||k===0?.17:.29
   const alpha=density*ease(0,.21,u)*(1-ease(.39,1,u))*(.8+.32*r[j+28])
   const shine=heat?(1-u)**4*1.39:gas?.17:web?.18:shock?.04+.19*c.warn:.02
   const dim=(drifting?.34:soil?.65:1)*(.71+.41*r[j+22])
   put(X,Y,Z,width,tall,(roll*.38+(.5-r[j+66])*1.1*u)*(soil?.26:1),
    dim*(veil.r+tint.r*shine),dim*(veil.g+tint.g*shine),dim*(veil.b+tint.b*shine),alpha)
  }
  clouds.needsUpdate=spread.needsUpdate=fog.needsUpdate=true

  if(!close)return
  n=0
  if(k===6){
   // Short falling sparks shed from the falling steel.
   for(let j=0;j<9;j++){
    const seed=(floor(s*6.32+r[j]*3)*19+j*37)&255
    const a=tau*r[seed],reach=(.49+2.73*r[seed+2])*(.43+.57*p)
    const dx=cos(a)*reach,dz=sin(a)*reach,final=surface(x+dx,z+dz)-y+.079
    X=dx*.87;Y=height;Z=dz*.87
    for(let m=1;m<=15;m++){
     const u=m/15,q=seed+m,jag=.44*sin(PI*u)
     to(dx*(.87+.13*u)+(r[q]-.5)*jag,mix(height,final,u)+(r[q+32]-.5)*jag,
      dz*(.87+.13*u)+(r[q+64]-.5)*jag,(.26+.64*r[seed+1])*(.32+.68*p)*(1-u*.48))
    }
   }
  }else if(wind||orb){
   for(let j=0;j<6;j++)for(let m=0;m<=48;m++){
    const u=m/48,a=j*2.4+spin+u*(wind?7.4:3.78)
    const rad=orb?1.47*(1-u)+.12:.28+1.32*u*u+.11*sin(a)
    const vx=cos(a)*rad+(wind?u*.56:0),vz=sin(a)*rad
    const vy=orb?height*u+.27*sin(PI*u):u*4.43
    if(!m){X=vx;Y=vy;Z=vz}
    else to(vx,vy,vz,sin(u*PI)*(wind?.091:.32))
   }
  }
  strands.visible=n>0
  if(n){strands.geometry.setDrawRange(0,n);lines.needsUpdate=light.needsUpdate=true}
  const countAsh=near?ashCount:147
  ash.material.size=heat?.236:electric?.185:web?.173:.148
  ash.geometry.setDrawRange(0,countAsh)
  const rateAsh=gas?.22:wind?.41:heat?.69:k===6?1.19:web?.27:.44
  const span=shock?.76+2.34*dustLift:gas?3.32:web?1.97:heat?1.81:2.86
  const visibility=1-ease(62,76,distance)
  const strength=k===0?.14+.38*head.heat:wind?.24:shock?.39+.48*dustLift+.39*c.warn:.36+.64*p
  for(let j=0;j<countAsh;j++){
   const seed=r[j+160],speed=rateAsh*(.55+.96*seed),u=fract(s*speed+r[j])
   const phase=tau*r[j+94],rise=j%3===0
   const wobble=sin(phase+u*8+1.27*s)
   const turn=wind?u*(12.7+3.1*seed)-s*1.22:orb?u*u*6.2:heat?u*(3.7+2.1*seed)+s*.49:web?u*2.1:.4*u
   const a=phase+turn+.23*wobble
   const radius=span*(.06+.94*r[j+290])*(.9+.13*wobble)
   const rad=orb?radius*(1-u):heat?radius*(1-.67*u):wind?.17+.57*seed+2.24*u*u:radius
   const drift=u*(rise?.41:j%5===1?.67:.11)
   const flow=gust*u*u*(wind||orb?.28:gas||web?1.59:.78)
   const px=cos(a)*rad+flow-c.vx*drift,pz=sin(a)*rad-flow*.33-c.vz*drift
   const bed=rise&&!gas&&!shock?0:surface(x+px,z+pz)-y
   const h=orb?u*u*c.height*.56:wind?u*c.height*(.51+.46*seed):
    heat?(1-(1-u)**1.57)*(1.18+seed*3.32+(rise?2.67:0)):
    k===6?(1-u*u)*(rise?c.height*.76:height):
    gas?.14+u*(.56+1.18*seed):web?u*(1.22+seed*5.71):
    shock?.13+4*u*(1-u)*(.38+(.91+seed*2.16)*dustLift+.39*c.warn):
    rise?u*c.height*.61:u*1.42
   motes.setXYZ(j,px,bed+h+.066+.046*wobble,pz)
   const fade=visibility*(j>=147?nearFade:1)
   const light=fade*strength*ease(0,.091,u)*(1-ease(.53,1,u))*(.5+.5*r[j+221]+.16*wobble)
   if(heat)fire.setXYZW(j,1,.11+.68*(1-u)**3,.014+.19*(1-u)**4,light)
   else fire.setXYZW(j,tint.r+.13,tint.g+.11,tint.b+.11,light)
  }
  motes.needsUpdate=fire.needsUpdate=true
  stones.visible=(near||shock&&close)&&(orb||wind||shock||heat)
  if(stones.visible)scatter(f,t,gust,shock?visibility:nearFade)
 }
 return {group,draw}
}
