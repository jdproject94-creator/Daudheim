import {muzzle} from './muzzles.js'
import * as T from './lib/three.module.min.js'
const {sin,cos,PI,max,abs}=Math
const ivory=0xd8cead,old=0x998364,ash=0x444043,carbon=0x19191b,ink=0x09090c
const rust=0x833e2b,red=0x822820,tissue=0x50252a
const ember=new T.Color(4,.42,.04),blue=new T.Color(4,4,.5)
const v=(x,y,z)=>new T.Vector3(x,y,z)
// Rings define a silhouette from the back to the tip of the snout.
// The lower plane is darker, with a narrow stripe along the ridgeline.
export function sculpt({shell}){
 function loft(part,c,rows,n=7,art){
  if(art){
   // The dorsal and ventral seams are shared while the texture
   // runs uninterrupted from rump to neck.
   const p=[],f=[],a=rows[0][0],span=rows.at(-1)[0]-a
   for(const [z,x,y,w,h] of rows){
    const j=p.length
    for(let i=0;i<8;i++){
     const t=i*PI/4,sy=sin(t)
     p.push([x+w*cos(t),y+h*sy,z,.85+.21*sy,art,(z-a)/span,Math.min(abs(i-2),8-abs(i-2))/4])
     if(j){
      const k=j+i,l=j+(i+1)%8
      f.push(k-8,l-8,k,k,l-8,l)
     }
    }
   }
   // The end caps get their own planar UVs. Reusing the side UVs
   // here smears one vertical row all the way across the snout.
   for(const end of [0,p.length-8]){
    const b=p.length
    for(let i=0;i<8;i++)p.push([...p[end+i].slice(0,5),.5+.42*cos(i*PI/4),.5-.46*sin(i*PI/4)])
    for(let i=1;i<7;i++)if(end)f.push(b,b+i,b+i+1);else f.push(b,b+i+1,b+i)
   }
   shell(part,0xffffff,p,f)
   return
  }
  n=Math.min(n,rows[0][3]<.086?5:7)
  const p=[],f=[]
  for(const [z,x,y,w,h] of rows){
   const j=p.length
   for(let i=0;i<n;i++){
    const a=2*PI*i/n
    p.push([x+w*cos(a),y+h*sin(a),z,.81+.21*sin(a)+.09*cos(3*a)])
    if(j){
     const k=j+i,l=j+(i+1)%n
     f.push(k-n,l-n,k,k,l-n,l)
    }
   }
  }
  const k=p.length-n
  for(let i=1;i<n-1;i++)f.push(0,i+1,i,k,k+i,k+i+1)
  shell(part,c,p,f)
 }
 // A continuous taper with a parallel-transported cross section. All
 // widths are in metres. Reuse vertices at each bend of the horn.
 function horn(part,c,path,n=4){
  n=Math.min(n,path[0][3]>.044?5:3)
  let ref=v(0,0,1)
  const pts=path.map(a=>v(...a)),p=[],faces=[]
  for(let i=0;i<pts.length;i++){
   const d=pts[Math.min(pts.length-1,i+1)].clone().sub(pts[max(0,i-1)]).normalize()
   if(abs(ref.dot(d))>.98)ref=abs(d.y)>.92?v(1,0,0):v(0,1,0)
   const a=ref.clone().cross(d).normalize(),b=d.clone().cross(a)
   ref=b
   for(let k=0;k<n;k++){
    const angle=k*2*PI/n,r=path[i][3]||.001
    const q=pts[i].clone().addScaledVector(a,r*cos(angle)).addScaledVector(b,r*sin(angle))
    const j=p.length,l=j-k+(k+1)%n
    p.push([q.x,q.y,q.z,(.7+.38*i/(pts.length-1))*(k%2?.8:1)])
    if(i)faces.push(j-n,l-n,j,j,l-n,l)
   }
  }
  shell(part,c,p,faces)
 }
 function fold(part,c,a,b,t,depth=.012){
  const crease=[(a[0]+b[0]+t[0])/3,(a[1]+b[1]+t[1])/3,(a[2]+b[2]+t[2])/3+depth]
  shell(part,c,[[...a,.78],[...b,.56],[...t,1.05],[...crease,1.22]],[0,1,3,1,2,3,2,0,3,2,1,0])
 }
 // Vertical profiles for a coat or bent limb. Rows are
 // [height, half width, half depth, forward, lateral, local occlusion].
 function dress(part,art,rows,n=8){
  const roundLeg=part.name.startsWith('leg')||part.name.startsWith('knee')
  const slim=n===6
  if(slim)n=5
  const p=[],f=[],start=rows[0][0],span=rows.at(-1)[0]-start
  for(const [y,w,d,z=0,x=0,light=1] of rows){
   const k=p.length
   for(let i=0;i<n;i++){
    const a=(i+(slim?.137:0))*2*PI/n,g=light*(.8+.19*cos(a))
    p.push([x+w*sin(a),y,z+d*cos(a),g,art,.5+.5*sin(a+(roundLeg?.63:0)),(y-start)/span])
    if(k){
     const j=k+i,l=k+(i+1)%n
     f.push(j-n,j,l-n,l-n,j,l)
    }
   }
  }
  const k=p.length-n
  for(const e of [0,k]){
   const j=p.length
   for(let i=0;i<n;i++)p.push([...p[e+i].slice(0,5),.5+.42*sin(2*PI*i/n),.5+.43*cos(2*PI*i/n)])
   for(let i=1;i<n-1;i++)if(e)f.push(j,j+i+1,j+i);else f.push(j,j+i,j+i+1)
  }
  shell(part,0xffffff,p,f)
 }
 return {horn,loft,fold,dress}
}

export function skull(r,...args){muzzle(r,sculpt(r),...args)}

export function lake(r,spine,head,tail,jaw){
 const {loft,horn,fold,dress}=sculpt(r)
 const {shape,tip}=r
 const river=0x3a4845
 // Lantern lure and opposing jaws. The jaw hinge is the same one the
 // swimming attack and the falling body use.
 loft(head,river,[[-.259,0,.023,.131,.141],[-.07,0,.025,.24,.176],[.131,0,.071,.221,.136],[.273,0,.077,.151,.082],[.342,0,.066,.103,.039]],8,'gill')
 loft(head,ink,[[0,0,-.034,.224,.085],[.187,0,-.021,.191,.068],[.34,0,.019,.099,.028]],8)
 loft(jaw,0x907b5e,[[-.065,0,-.018,.184,.055],[.146,0,-.046,.213,.059],[.301,0,-.013,.141,.036],[.357,0,.005,.076,.033]],8,'bone')
 loft(jaw,tissue,[[-.018,0,.012,.176,.04],[.151,0,-.026,.18,.061],[.333,0,.022,.073,.019]],7)
 horn(head,0x70827b,[[0,.142,.068,.031],[0,.358,.093,.019],[0,.477,.206,.012],[.019,.473,.369,.011],[.044,.328,.457,.007]])
 shape(head,blue,.044,.315,.457,.037,.049,.036)
 for(const s of [-1,1]){
  horn(head,old,[[s*.17,.036,-.044,.052],[s*.217,.137,.067,.048],[s*.119,.141,.242,.021],[s*.043,.097,.316,.007]])
  for(let i=0;i<4;i++){
   const x=s*(.196+.013*i),a=.091-i*.014,z=.147-.055*i
   shape(head,ink,x,a,z,.034,.039,.041)
   shape(head,i===0?blue:0x86aaaa,x*1.108,a+.003,z+.019,.013,.017,.019)
  }
  for(let j=0;j<9;j++){
   const a=j/8,X=s*(.019+.17*Math.sqrt(a)),Z=.319-.20*a
   tip(head,ivory,X,.048-.081*a,Z,X*.92,-.082-.058*sin(j*7+s),Z-.026,.011)
   tip(jaw,old,X,-.026,Z+.006,X*.91,.061+.039*cos(5*j),Z-.013,.009)
  }
  for(let j=0;j<4;j++){
   const z=.346-j*.115
   fold(spine,j%2?0x667466:river,[s*.063,.162,z],[s*.123,.041,z-.155],[s*.298,.345-.024*j,z-.411],.043)
   fold(tail,river,[0,0,-.326],[0,s*.167,-.526],[.043,s*(.339-j*.068),-.796+.04*j])
  }
 }
}
