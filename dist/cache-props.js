import {salvageAtlas} from './patina.js'
import {rookDown,roadSalvage,caseShell} from './wreck.js'
import {brush} from './pigment.js'
import {siteArt} from './site-art.js'
import {fieldCamera} from './field-hardware.js'
import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'
const {PI,sin,cos,max,min}=Math
const black=0x161719,iron=0x393a38,steel=0x81847c,canvas=0x615335,rust=0x793e25,brass=0xbf944a,chalk=0xe4d9b8
const cube=new T.BoxGeometry(),egg=new T.SphereGeometry(1,7,4),rod=new T.CylinderGeometry(1,1,1,8),ring=new T.TorusGeometry(1,.13,4,9)
const prototypes=new Map()
// Bake the interactive parts together. Unmoving vehicle panels use a shared atlas.
const mat=brush(new T.MeshLambertMaterial({vertexColors:true,map:salvageAtlas()}),'prop')
// One continuous hide shell. A fuller shoulder and a tucked base keep the
// flap and bedroll seated even on the half-empty search pose.
const canvasBag=new T.LatheGeometry([[0,0],[.81,0],[.94,.11],[1,.69],[.91,.92],[.72,1],[0,1]].map(([x,y])=>new T.Vector2(x,y)),8,Math.PI/8)
const stoneTints=new Set([0x787667,0x675744,0x686459,0x928268,0x7c4a36])
const timberTints=new Set([0x68503a,0x58402e,0x583f24,0x63452a])
let archiveMaterial
export function cacheModel(kind,status='full',wired=false,paint=0){
 const id=kind+status+wired+paint
 if(prototypes.has(id))return prototypes.get(id)
 const opened=status!=='full',empty=status==='empty',r=rng(221117)
 // The viewer swaps only geometry when the lid opens. Keep every archive
 // state on the same atlas, with plain vertex colours outside the recorder.
 const recorder=kind==='archive'?fieldCamera():null
 if(recorder&&!archiveMaterial){
  archiveMaterial=brush(new T.MeshLambertMaterial({vertexColors:true,map:recorder.material.map}),'prop')
 }
 const vs=[],cs=[],ix=[],uv=[],p=new T.Vector3(),col=new T.Color(),mx=new T.Matrix4(),q=new T.Quaternion(),ang=new T.Euler(),s=new T.Vector3()
 function shape(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,panel=false){
  const start=vs.length/3,{position:a}=g.attributes
  mx.compose(p.set(x,y,z),q.setFromEuler(ang.set(rx,ry,rz)),s.set(w,h,d))
  col.setHex(c)
  const tile=g===canvasBag||c===canvas||c===0x747265||c===0x857040||c===0x53543c?1:stoneTints.has(c)?3:timberTints.has(c)?2:0
  const baseU=.5*(tile&1),baseV=.5*(tile>>1)
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).applyMatrix4(mx);vs.push(p.x,p.y,p.z)
   const shade=(.77+.22*r())*(.64+.36*min(1,max(0,p.y)*5))
   if(panel)cs.push(shade,shade,shade)
   else cs.push(col.r*shade,col.g*shade,col.b*shade)
   if(!recorder){
    const coords=g.attributes.uv
    const U=coords?.getX(i)??.5,V=coords?.getY(i)??.5
    if(panel)uv.push((236.5+19*U)/256,(.5+15*V)/256)
    else uv.push(baseU+.003+(tile===1?.414:.494)*U,baseV+.003+.494*V)
   }
   else if(g===recorder.geometry)uv.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i))
   else uv.push(63.5/64,63.5/64)
  }
  for(const j of g.index.array)ix.push(start+j)
 }
 const box=(...args)=>shape(cube,...args),orb=(...args)=>shape(egg,...args)
 const pipe=(c,x,y,z,w,h,a,b,f)=>shape(rod,c,x,y,z,w,h,w,a,b,f)
 const sides=[-1,1]
 function satchel(x,y,z,k,dye){
  const height=empty?.205:.43
  shape(canvasBag,dye,x,y,z,.274*k,height*k,.188*k)
  for(const f of sides){
   shape(canvasBag,0x564230,x+.216*k*f,y+.045*k,z,.087*k,height*.71*k,.115*k)
   shape(canvasBag,0x72563e,x+.216*k*f,y+height*.65*k,z,.097*k,.054*k,.122*k)
  }
  if(!opened){
   shape(canvasBag,dye,x,y+.297*k,z+.02*k,.286*k,.12*k,.208*k,-.103)
   pipe(dye,x,y+.478*k,z-.061*k,.098*k,.594*k,0,0,PI/2)
   for(const f of sides)pipe(black,x+.181*f*k,y+.478*k,z-.061*k,.103*k,.037*k,0,0,PI/2)
  }else{
   orb(black,x,y+height*k,z,.18*k,.031*k,.111*k)
   box(dye,x,y+height*k,z-.15*k,.4*k,.21*k,.068*k,.65)
  }
  if(!empty){
   for(const f of sides){
    box(0x573c29,x+.123*k*f,y+.196*k,z+.164*k,.044*k,.306*k,.03*k,.054)
    box(brass,x+.123*k*f,y+.215*k,z+.184*k,.054*k,.059*k,.024*k)
   }
  }
 }
 function wound(x,z){
  for(let i=0;i<19;i++){
   const u=r(),b=.019+(1-u)*.16*r()
   orb(0x581510,x+.8*u+r()*.36,.013,z-1.5*u+r()*.34,b,.009,b*1.4)
  }
 }
 if(kind.startsWith('site-')){
  siteArt(kind.slice(5),{box,orb,pipe,shape,ring,r,panel:(...args)=>box(...args,0,0,0,true)})
 }else if(kind==='truck'||kind==='burnt'){
  const burned=kind==='burnt',paint=burned?0x402d25:0x567162
  box(black,0,.383,0,1.64,.216,3.92)
  box(paint,0,.688,-.554,1.71,.514,3.01)
  box(iron,0,.581,1.193,1.835,.24,1.794)
  box(black,0,.84,-2.084,1.194,.291,.055)
  box(burned?rust:steel,0,.49,-2.133,1.911,.155,.129,0,.043)
  box(iron,0,.47,2.176,1.91,.127,.193)
  box(iron,0,1.287,.396,1.761,.587,.142)
  box(0x263433,0,1.45,.475,1.432,.33,.028)
  for(const f of sides){
   box(burned?iron:chalk,f*.728,.822,-2.086,.299,.19,.072)
   box(steel,f*.901,.871,.18,.046,.043,.192)
   box(black,f*.883,.964,-.839,.091,.049,1.726)
   box(paint,f*.851,.859,1.32,.136,.442,1.669)
   box(0x7a291a,f*.851,.889,2.142,.122,.195,.061)
   box(black,f*.45,1.136,.207,.527,.697,.201)
   for(const j of sides){
    const z=1.349*j,x=.839*f
    pipe(black,x,.346,z,.386,.275,0,0,PI/2)
    pipe(rust,x,.346,z,.236,.295,0,0,PI/2)
    pipe(iron,x,.346,z,.144,.322,0,0,PI/2)
   }
  }
  shape(ring,black,-.429,1.177,-.566,.192,.192,.192,-.6)
  pipe(iron,-.429,1.035,-.774,.034,.539,PI/2-.6)
  box(iron,-.429,1.177,-.566,.368,.035,.046,-.6)
  pipe(black,-.429,1.177,-.566,.064,.062,PI/2-.6)
  const drop=opened?PI*.54:0
  box(paint,0,.62+.223*cos(drop),2.1+.223*sin(drop),1.66,.446,.078,drop)
  box(iron,0,1.027,.518,1.62,.061,.137)
  satchel(.141,.702,1.637,.86,burned?iron:canvas)
  for(let j=0;j<7;j++)box(rust,r()-.5,.726,.724+r()*.496,.14,.063,.284,0,r()*3)
 }else if(kind==='casualty'){
  wound(-.23,.17)
  // A collapsed surveyor, sample tubes and a deflected line of probe bolts.
  const cloth=0x747265,coat=0x857040
  orb(coat,0,.169,.037,.284,.181,.401,.01,-.17)
  box(iron,-.039,.251,.022,.466,.231,.352,0,-.136)
  for(const f of sides){
   orb(cloth,.119*f,.116,-.566,.123,.116,.349,0,.11*f)
   orb(cloth,.26*f,.105,-.949,.097,.099,.288,0,.53*f)
   box(black,.364*f,.105,-1.139,.207,.189,.289,0,.53*f)
   box(canvas,f*.121,.393,.049,.158,.087,.184,0,-.143)
   orb(coat,.346*f,.114,.238,.208,.104,.128,0,.437*f)
   orb(cloth,.546*f,.101,f>0?.247:.017,.093,.087,.209,0,f>0?.39:-.59)
   orb(black,.671*f,.083,f>0?.41:-.127,.069,.062,.093)
  }
  orb(cloth,-.061,.144,.539,.167,.157,.194)
  orb(black,-.1,.241,.549,.122,.124,.141)
  for(const f of sides)pipe(steel,-.1+.051*f,.359,.572,.041,.019)
  pipe(black,-.169,.331,.451,.077,.114,0,0,.82)
  satchel(.611,0,-.453,.686,canvas)
  for(let i=0;i<7;i++){
   const x=.16+r()*.39,z=.744+i*.165
   pipe(steel,x,.024,z,.014,.11,1.57,.69)
   pipe(brass,x+.03,.027,z+.039,.026,.019,1.57,.69)
  }
 }else if(kind==='den'||kind==='nest'){
  wound(-.461,.254)
  for(let i=0;i<49;i++){
   const a=i*2.39,d=.267+r()*.247
   box(i%3?canvas:rust,sin(a)*d,.045+r()*.043,cos(a)*d,.067,.093,.292+r()*.335,.18-r()*.35,a+1.57)
  }
  for(let i=0;i<7;i++){
   const a=i*2.39,x=sin(a)*.365,z=cos(a)*.374
   pipe(chalk,x,.139,z,.025,.296,1.57,a)
   for(const f of sides)orb(chalk,x+.14*f*sin(a),.139,z+.14*f*cos(a),.044,.038,.033)
  }
  orb(chalk,.242,.171,.187,.115,.109,.146)
  for(const f of sides)orb(black,.242+f*.061,.184,.294,.042,.04,.027)
  if(!empty){
   pipe(brass,-.093,.106,.096,.073,.061)
   box(steel,.104,.084,-.097,.108,.083,.208,.23,.47)
  }
 }else if(kind==='patrol'||kind==='trader'){
  // An old service culvert. The chalk chevron is the delivery mark.
  for(let i=0;i<14;i++){
   const a=PI*i/7
   box(i%4?0x787667:0x675744,.446*sin(a),.402+.446*cos(a),0,.22,.078,1.33,0,0,-a)
  }
  for(const z of [-.624,.596])shape(ring,rust,0,.402,z,.472,.472,.448)
  if(kind==='trader')for(const f of sides)box(chalk,.081*f,.887,.014,.033,.013,.292,0,.585*f)
  satchel(0,.038,.564,.76,kind==='patrol'?0x5b5d3e:0x8a6042)
 }else if(kind==='locker'||kind==='archive'){
  const hue=kind==='archive'?0xe58527:paint||0x6d7651
  box(iron,0,.074,0,.968,.11,.614)
  box(black,0,.129,0,.893,.024,.565)
  for(const s of sides){
   box(canvas,s*.453,.248,0,.063,.297,.592)
   box(canvas,0,.248,s*.278,.849,.297,.046)
   // Reinforced metal corners, web latches and folding handles.
   box(iron,s*.327,.251,0,.054,.315,.621)
   box(steel,s*.327,.311,.319,.067,.122,.033)
   box(black,s*.327,.31,.342,.043,.053,.013)
   box(iron,s*.5,.231,0,.032,.046,.175)
   for(const t of sides){
    box(iron,s*.448,.267,t*.285,.071,.292,.048)
    box(steel,s*.486,.229,t*.089,.047,.064,.026)
   }
  }
  box(hue,0,.256,.305,.292,.153,.018)
  if(kind==='archive'){
   // Docked F–42, fold-out display and shock-isolated tape magazine.
   box(black,0,.256,.318,.263,.124,.009)
   box(0x345051,-.027,.259,.325,.169,.086,.006)
   for(let j=0;j<6;j++)box(j<4?0x94d8c8:iron,-.09+.025*j,.24,.329,.019,.031,.003)
   box(chalk,-.05,.28,.329,.114,.009,.004)
   box(empty?iron:0xa9e497,.093,.258,.325,.036,.055,.008)
   if(!opened){
    box(hue,0,.48,0,.472,.022,.29)
    box(iron,0,.495,0,.441,.017,.251)
    shape(recorder.geometry,0xffffff,-.095,.549,0,1.69,1.69,1.69,-PI*.5)
    box(black,.11,.506,0,.173,.023,.208)
    for(let j=0;j<4;j++){
     const z=-.069+.046*j
     box(steel,.116,.521,z,.142,.017,.034)
     box(hue,.058,.529,z,.027,.009,.034)
     box(chalk,.116,.53,z,.054,.003,.018)
    }
   }
  }else{
   box(chalk,0,.253,.318,.121,.026,.009)
   box(chalk,0,.253,.318,.025,.113,.01)
  }
  if(!empty){
   for(const s of sides){
    box(s===1?hue:0x515840,s*.255,.236,.028,.271,.194,.38)
    box(black,s*.255,.237,.028,.054,.213,.403)
    pipe(0x917759,s*.055,.227,.05,.049,.189)
    pipe(steel,s*.055,.332,.05,.051,.022)
   }
  }
  const theta=opened?1.76:0,y=.432+.315*sin(theta),z=-.315+.315*cos(theta)
  box(0x6c7050,0,y,z,.996,.081,.635,-theta)
  for(const s of sides){
   box(hue,s*.327,y,z,.061,.092,.651,-theta)
   box(steel,s*.327,.39,-.327,.142,.068,.034)
  }
 }else if(kind==='air'){
  box(iron,0,.121,0,1.341,.193,1.01)
  for(const f of sides){
   box(canvas,f*.574,.462,0,.105,.616,.943)
   box(canvas,0,.462,.443*f,1.074,.616,.081)
   for(const j of sides){
    box(iron,.374*f,.471,.481*j,.096,.639,.04)
    box(steel,.374*f,.673,.509*j,.121,.149,.036)
    box(black,.481*f,.087,.472*j,.166,.154,.132)
   }
  }
  box(black,0,.236,0,1.04,.041,.786)
  if(!empty)for(let i=0;i<4;i++)box(i%2?iron:canvas,-.399+i*.255,.476,.04,.222,.459,.633)
  // Rotate around the rear edge, just like the footlocker. A positive
  // pitch at the old centre sent the lower edge through the back wall.
  const lift=opened?1.93:0
  box(paint,0,.84+.506*sin(lift),-.506+.506*cos(lift),1.29,.144,1.012,-lift)
  for(const f of sides)pipe(iron,f*.374,.803,-.509,.061,.138,0,0,PI/2)
  for(const f of sides)box(paint,0,.481,.497*f,.542,.267,.034)
  for(let i=0;i<13;i++)orb(0x858474,.711+sin(i*2.3)*.31,.129,cos(i)*.67,.31,.076+r()*.139,.227)
 }else satchel(0,0,0,1,paint||canvas)
 if(wired){
  pipe(0xff8457,.626,.138,.71,.009,1.37,0,0,PI/2)
  pipe(0x776457,1.301,.092,.71,.027,.282,0,0,.24)
  orb(0x676544,-.125,.093,.71,.071,.097,.071)
  shape(ring,steel,-.057,.151,.71,.042,.042,.042)
 }
 if(opened){
  const z=kind==='burnt'||kind==='truck'?2.71:1.21
  for(let j=0;j<5;j++)box(j%2?chalk:0x9b8667,.71-r()*.48,.018+j*.003,z-.366*r(),.133,.005,.093+r()*.142,0,r()*5)
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(vs,3))
 geom.setAttribute('color',new T.Float32BufferAttribute(cs,3))
 geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geom.setIndex(ix);geom.computeVertexNormals();geom.computeBoundingSphere()
 const mesh=new T.Mesh(geom,recorder?archiveMaterial:mat)
 if(kind==='site-crash')mesh.add(rookDown())
 if(kind==='air'){
  const canvas=document.createElement('canvas');canvas.width=84;canvas.height=40
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#c57137';ctx.fillRect(0,0,84,40)
  ctx.fillStyle='#191c1a';ctx.fillRect(2,2,80,36)
  ctx.fillStyle='#f4cd8a';ctx.font='bold 19px monospace';ctx.fillText('MULE',5,20)
  ctx.fillStyle='#ef7944';ctx.font='bold 10px monospace';ctx.fillText('MESSEL   M-07',5,33)
  ctx.fillRect(64,6,5,9);ctx.fillRect(58,13,17,3);ctx.fillRect(61,16,11,3);ctx.fillRect(64,19,5,3)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter
  for(const s of sides){
   const tag=new T.Mesh(new T.PlaneGeometry(.51,.24),new T.MeshBasicMaterial({map}))
   tag.position.set(0,.48,s*.516);tag.rotation.y=s===1?0:PI;mesh.add(tag)
  }
 }
 if(kind==='burnt'||kind==='truck')mesh.add(roadSalvage(kind==='burnt'))
 if(kind==='archive'||kind==='locker'||kind==='air')mesh.add(caseShell(kind==='air'))
 prototypes.set(id,mesh)
 return mesh
}
