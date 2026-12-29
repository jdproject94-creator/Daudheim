import * as T from './lib/three.module.min.js'
import {weathered,ClothUV} from './oilskin.js'

// Sewn panels run from the back of the head over the crown and around a
// peaked opening. The hem folds back into a soot-black lining. +Z is face.
export function stormHood(joint,full=false){
 const pos=[],rgb=[],ix=[],color=new T.Color(),{sin,cos}=Math
 const template=[
  [-58,-150,111],[-104,-123,111],[-138,-75,97],[-140,-7,119],
  [-132,48,148],[-100,93,177],[-57,122,194],[-4,147,202],
  [38,128,188],[94,98,172],[132,50,148],[146,-9,120],
  [132,-60,92],[121,-116,95],[69,-156,106],[0,-164,115]
 ]
 const n=template.length
 const seams=[
  [.03,.04,-180,0,.22],[.72,.78,-138,.02,.4],[1.,1.01,-68,.13,.78],
  [1.15,1.09,-5,.267,.66],[1.105,1.13,0,.589,1.19],
  [1.16,1.085,0,.788,.81],[1.05,1.035,0,1,.96],
  [1.,1.,0,1.03,.54],[.93,.93,0,.981,.17],[.77,.72,0,.54,.075],
  [.68,.68,-32,.15,.06]
 ]
 // A stiff rain peak, with excess canvas bunched behind the brow.
 const crown=[0,42,79,111,104,66,12,2,0,0,0]
 for(let k=0;k<seams.length;k++){
  const [sx,sy,back,reach,shine]=seams[k]
  for(let i=0;i<n;i++){
   const [x,y,z]=template[i],u=sin(6*i+.17*k)+cos(4*i+1.3*k)
   const creased=(k===4||k===5)&&i%3===2
   const flare=k<7?(i<4?-4:i>9?5:0):0
   const fold=full?crown[k]*Math.pow(Math.max(0,y/147),.76):0
   pos.push((x*sx+u*4+flare)*.001,(y*sy+fold+4*u-3)*.001,(z*reach+back+u*3-(creased?9:0)+(full?5:0))*.001)
   const value=shine*(1+.091*u+.16*sin(4.2*i+.3*k))*(creased?.65:1)
   color.setHex(k===6&&i%4===3?0x818b99:full?0x5d6980:0x546984).multiplyScalar(value)
   if(k===7&&i%3!==2)color.lerp(new T.Color(0xa49b7e),.19)
   rgb.push(color.r,color.g,color.b)
   if(k){
    const j=i+k*n,l=(i+1)%n+k*n
    ix.push(j-n,l-n,j,j,l-n,l)
   }
  }
 }
 const g=new T.BufferGeometry(),m=weathered()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('uv',ClothUV(pos));g.setIndex(ix);g.computeVertexNormals()
 m.side=T.DoubleSide
 const hood=new T.Mesh(g,m);hood.name='Folded storm hood';joint.add(hood)
}

const rubber=0x191c22,slate=0x323a43,rim=0x747269,iron=0x454540
export function mask(head,shape,cube,pipe){
 const shell=new T.SphereGeometry(1,9,6),radial=new T.CylinderGeometry(1,1,1,12)
 const dome=(c,x,y,z,w,h,d,a=0,b=0)=>shape(head,c,x,y,z,w,h,d,a,b,0,shell)
 dome(rubber,0,-.009,-.004,.112,.153,.122)
 dome(0x242831,0,-.034,.066,.104,.115,.071)
 dome(slate,0,-.051,.105,.065,.09,.061,.08)
 // Rubber brow bridge, side cheek plates and round glass in nested bezels.
 for(const s of [-1,1]){
  const x=s*.052
  dome(rubber,x,.012,.099,.066,.061,.054,0,s*.34)
  pipe(head,slate,x,.008,.114,x+s*.008,.016,.15,.054)
  pipe(head,0x8b795c,x+s*.008,.016,.149,x+s*.009,.017,.153,.051)
  pipe(head,rubber,x+s*.009,.017,.153,x+s*.01,.018,.158,.0465)
  pipe(head,0x202533,x+s*.01,.018,.158,x+s*.0106,.019,.161,.041)
  for(let i=0;i<8;i++){
   const t=i*.7854
   dome(i<3?rim:iron,x+s*.009+Math.sin(t)*.049,.017+Math.cos(t)*.049,.154-s*.011*Math.sin(t),.003,.003,.002)
  }
  cube(head,0x6c7379,x-.008*s,.083,.117,.052,.013,.009,0,.17*s,.21*s)
  cube(head,slate,.074*s,-.045,.108,.056,.048,.04,.18,.5*s,.43*s)
  const ox=x+s*.011
  // Chipped glass. The reflected line is segmented where the pane cracked.
  pipe(head,0x8d9fa9,ox-.026,.04,.168+s*.006,ox+.006,.026,.166-s*.002,.0013)
  pipe(head,0x70797e,ox+.006,.026,.167,ox-.004,.002,.166,.0011)
  pipe(head,0x999b96,ox-.004,.002,.166,ox+.017,-.012,.164-s*.004,.0011)
  pipe(head,0x666761,ox+.006,.026,.166,ox+.015,.049,.163-s*.004,.0013)
 }
 pipe(head,rubber,0,-.061,.123,0,-.084,.178,.052)
 pipe(head,rim,0,-.084,.177,0,-.086,.181,.047)
 pipe(head,rubber,0,-.086,.181,0,-.09,.186,.044)
 for(let i=-3;i<=3;i++)cube(head,0x4d5151,0,-.088+i*.009,.187+i*.003,.067-.003*Math.abs(i),.003,.005,.31)
 for(let i=0;i<5;i++)cube(head,slate,0,-.024-i*.007,.152+.001*i,.035+i*.004,.004,.005)
 // Asymmetrical ribbed cartridge and perforated cover.
 const axis=new T.Vector3(.76,-.32,.6).normalize(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis)
 const v=new T.Vector3(.068,-.071,.091)
 for(const [distance,r,l,c] of [[.012,.043,.076,rubber],[.053,.054,.022,rim],[.082,.061,.067,0x77624b],[.061,.064,.006,slate],[.092,.061,.009,0x3c4248],[.113,.064,.006,0x948268],[.12,.056,.009,rubber],[.124,.047,.006,iron],[.128,.039,.006,rubber]]){
  const z=v.clone().addScaledVector(axis,distance*.87)
  shape(head,c,z.x,z.y,z.z,r*.89,l*.905,r*.89,q,0,0,radial)
 }
 for(let i=0;i<14;i++){
  const a=i*Math.PI/7,u=new T.Vector3(Math.sin(a)*.045,.109,Math.cos(a)*.045).applyQuaternion(q).add(v)
  dome(i%3===0?0xafa895:0x453728,u.x,u.y,u.z,.004,.004,.004)
 }
 dome(0x242932,0,-.146,0,.145,.054,.123)
}

export function reflections(head){
 // One draw for thin amber streaks reflected in smoked glass, with a
 // broken arc of skylight across each eye.
 const p=[],c=[],col=new T.Color()
 function line(x,y,z,w,h,angle,hue){
  const s=Math.sin(angle),r=Math.cos(angle)
  col.setHex(hue)
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
   const u=a*w*r-b*h*s
   p.push(x+u,y+a*w*s+b*h*r,z+.006-Math.sign(x)*u*.21)
   c.push(col.r,col.g,col.b)
  }
 }
 for(const side of [-1,1]){
  const x=side*.062
  line(x-.013,.041,.170,.015,.0022,.41,0x697f91)
  line(x+.005,.048,.168,.004,.0018,-.15,0xadc2c9)
  line(x+.009,-.002,.163,.014,.002,.3,0x873b14)
  line(x+.013,.004,.166,.0022,.006,-.25,0xe5742c)
  line(x+.019,.001,.163,.004,.0016,.35,0xffaf54)
  line(x-.003,-.005,.168,.0023,.004,.25,0xe57028)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 head.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
}
