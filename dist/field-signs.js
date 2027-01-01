import * as T from './lib/three.module.min.js'
import {batch} from './body-mesh.js'
import {rng} from './sector.js'
import {cacheModel} from './cache-props.js'
const mat=new T.MeshLambertMaterial({flatShading:true,vertexColors:true})
const {PI}=Math,cache=new Map(),paper=new T.PlaneGeometry(1,1)
function print(title,w,h){
 if(!cache.has(title)){
  const c=document.createElement('canvas'),g=c.getContext('2d')
  const r=rng(7451),recruit=title==='MESSEL',tag=!recruit&&title!=='TAG 9'
  c.width=160;c.height=224
  g.fillStyle=tag?'#ffa833':'#decc97';g.fillRect(0,0,160,224)
  g.strokeStyle='#3d4233';g.lineWidth=3;g.strokeRect(5,5,150,214)
  function line(words,y,size=13,color='#343a2a'){
   g.fillStyle=color;g.font='900 '+size+'px sans-serif';g.textAlign='center';g.fillText(words,80,y,140)
  }
  if(title==='NETZ'||title==='BELEG'){
   const wire=title==='NETZ'
   g.fillStyle=wire?'#344748':'#c3ab79';g.fillRect(0,0,160,224)
   const ink=wire?'#d9d5aa':'#493729'
   line(wire?'NETZ  /  04':'BELEG',29,21,ink)
   for(let i=0;i<8;i++){
    const y=44+i*20
    g.fillStyle=ink;g.fillRect(15,y,130,1)
    if(wire){
     const x=29+i%3*45
     g.fillRect(x,y,2,17);g.fillRect(x-4,y+7,10,6)
     g.fillRect(23,y+13,29,1)
    }else{
     g.fillRect(104,y,1,20);g.fillRect(21,y+8,22+r()*49,3);g.fillRect(113,y+8,16,4)
    }
   }
   g.strokeStyle='#962d20';g.strokeRect(67,158,73,30)
  }else if(tag){
   line('MESSEL 42',58,25);line(title,127,63)
   for(let i=0;i<48;i++)g.fillRect(19+2.53*i,151,r()*2,33)
  }else if(recruit){
   line('KOMM MIT!',31,23)
   g.fillStyle='#817f67';g.fillRect(11,39,138,101)
   g.fillStyle='#db8a48';g.beginPath();g.arc(84,91,43,0,7);g.fill()
   g.fillStyle='#384443';g.fillRect(73,62,18,79)
   for(let j=0;j<8;j++)g.fillRect(65-5*j,107+4*j,35+j*10,4)
   line('MESSEL',169,27,'#9b4429');line('ÜBER DIE SCHWELLE',188);line('DEINE ZUKUNFT',205)
  }else{
   line('BESCHLAGNAHME',28,15);line('TAG 9',68,38,'#9a3829')
   line('Eigentum Altlands',86)
   g.fillRect(17,94,126,1)
   line('Wer nach acht',111,12)
   line('Tagen noch fehlt,',127,12)
   line('gilt als tot.',143,12)
   g.fillRect(17,155,126,1)
   g.lineWidth=4;g.strokeStyle='#a4492f';g.strokeRect(15,167,129,40)
   line('SICHERGESTELLT',192,15,'#a4492f')
  }
  for(let i=0;i<680;i++){
   g.fillStyle=r()>.33?'#61331923':'#f0e9c235'
   g.fillRect(r()*160,r()*224,1+r()*4,1+r()*5)
  }
  const map=new T.CanvasTexture(c);map.magFilter=T.NearestFilter;map.colorSpace=T.SRGBColorSpace
  cache.set(title,new T.MeshLambertMaterial({map}))
 }
 const o=new T.Mesh(paper,cache.get(title));o.scale.set(w,h,1)
 return o
}
const boards=new Map()
export function notices(tally=false,name=''){
 const slip=name.includes('Relais')?'NETZ':name.includes('Rasthaus')?'BELEG':'TAG 9'
 const key=slip+tally
 if(boards.has(key))return boards.get(key).clone()
 const {part,root,rect,tube,finish}=batch(mat),j=part(root,'Messel • registry')
 for(const x of [-.596,.596]){
  rect(j,0x573824,x,.995,0,.098,2.086,.093)
  for(const y of [.19,.29])rect(j,0x947356,x,y,0,.103,.048,.101)
 }
 for(let i=0;i<5;i++)rect(j,i%2?0x77523a:0x6a472d,0,.995+i*.216,.059,1.51,.214,.072)
 rect(j,0x434944,0,1.999,.059,1.632,.065,.237,.11)
 const a=print('MESSEL',.606,.862),b=print(slip,slip==='BELEG'?.31:.458,slip==='BELEG'?.54:.649)
 a.position.set(-.319,1.42,.098);b.position.set(.293,1.515,.102);b.rotation.z=-.066
 if(slip==='BELEG'){a.rotation.z=.12;a.position.y-=.065;b.rotation.z=.19;b.position.x=.35}
 if(slip==='NETZ'){b.position.x=.175;b.rotation.z=-.18}
 root.add(a,b)
 for(const x of [-.534,-.111,.123,.436])tube(j,0xb1aea0,x,1.807,.104,.013,.018,PI/2)
 if(tally){
  for(let i=0;i<7;i++)rect(j,0xf3d89b,.122+i*.057+(i>3?.06:0),1.041,.103,.014,.183,.016,0,0,.06*i)
  rect(j,0xf3d89b,.21,1.051,.109,.015,.305,.014,0,0,-1.033)
 }
 boards.set(key,finish())
 return root.clone()
}
export function impound(code){
 const {part,root,tube,rect,finish}=batch(mat),j=part(root,'Impound • '+code)
 root.add(cacheModel('truck').clone())
 // A return tag wired to the mirror, an actual cut blade and two teeth.
 rect(j,0x363636,.989,1.212,-.817,.237,.132,.075)
 rect(j,0x989f92,1.012,1.214,-.775,.162,.098,.014)
 tube(j,0xd1b478,1.074,1.073,-.817,.008,.223)
 rect(j,0x242824,1.074,.959,-.816,.037,.074,.088)
 rect(j,0xc1b9a4,1.074,.884,-.816,.014,.125,.021)
 for(let i=0;i<2;i++)rect(j,0xe2c996,1.073,.834+.034*i,-.831,.012,.016,.021)
 const label=print(code,.126,.177)
 label.position.set(1.089,1.003,-.93);label.rotation.y=PI/2;label.rotation.z=-.18;root.add(label)
 const warning=print('TAG 9',.289,.405)
 warning.position.set(.945,1.152,-.505);warning.rotation.y=PI/2;warning.rotation.z=.13;root.add(warning)
 return finish()
}
export function forecourt(scene,walls){
 for(const [x,z,code] of [[-13.5,10.4,'061'],[-10,11.3,'062']]){
  const car=impound(code);scene.add(car);car.position.set(x,0,z)
  walls.push({impactKind:"metal",x,z,y:0,w:1.91,d:4.32,h:1.55})
 }
 const n=notices();n.position.set(-6.89,0,11)
 n.rotation.y=.68;scene.add(n)
 walls.push({x:-6.89,z:11,w:1.3,d:1,y:0,h:2.02})
}
