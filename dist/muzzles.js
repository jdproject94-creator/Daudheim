import * as T from './lib/three.module.min.js'
const {sin,cos,PI,abs}=Math
const bone=0xd5c7ad,sable=0x291f27,mouth=0x1a0e18,sinew=0x6a2527,clay=0x89735a
const glow=new T.Color(4,.42,.04),frost=new T.Color(4,4,.5)
// One uninterrupted skull per animal. Stations are ordered from the
// nape towards the muzzle. Leave room under the cheek for the jaw hinge.
const forms={
 brute:['skull',.49,.16,.44,
 [[-.21,0,.052,.121,.107],[-.04,0,.07,.171,.191],[.116,0,.074,.165,.172],[.217,0,.054,.126,.117],[.393,0,-.024,.084,.085],[.506,0,-.059,.057,.052]]],
 static:['coil',.303,.179,.61,
 [[-.201,0,.039,.089,.107],[-.079,0,.053,.183,.181],[.066,0,.029,.19,.175],[.163,0,.006,.16,.138],[.264,0,.01,.147,.108],[.317,0,-.021,.112,.069]]],
 behemoth:['moss',.422,.36,.893,
 [[-.234,0,.012,.235,.164],[-.078,0,.052,.416,.252],[.071,0,.044,.387,.227],[.23,0,.026,.344,.182],[.364,0,-.018,.338,.113],[.445,0,-.032,.273,.092]]],
 lurker:['veil',.268,.127,.38,
 [[-.171,0,.07,.105,.142],[-.04,0,.078,.175,.208],[.101,0,.064,.177,.211],[.184,0,.039,.144,.167],[.238,0,.015,.091,.097],[.271,0,.007,.046,.047]]]
}
export function muzzle(r,art,type,body,head,jaw){
 const {loft,horn,fold,dress}=art,{shell,shape,tip}=r
 const [paint,L,W,ratio,rows]=forms[type]
 const stag=type==='brute',mud=type==='behemoth',veil=type==='lurker',arc=type==='static'
 const tipWidth=W*ratio,low=mud?-.117:veil?-.058:-.098
 loft(head,0,rows,8,paint)
 // Continuous dark palate. Lower teeth belong to the animated jaw.
 loft(head,mouth,[[.018,0,-.057,W*.72,.062],[.16,0,low+.017,W*.86,.059],[L,0,low+.004,tipWidth,.02]],6)
 const j=L-.105+(mud?.048:-.008)
 loft(jaw,0,[[-.096,0,.008,W*.484,.064],[-.01,0,-.012,W*.81,mud?.103:.065],[j*.495,0,-.045,W*(mud?.98:.686),mud?.079:.045],[j,0,arc?.002:-.039,tipWidth*.93,mud?.092:.033]],7,mud?'bog':stag?'bone':arc?'coil':veil?'veil':'wound')
 loft(jaw,sinew,[[0,0,.014,W*.619,.045],[j*.49,0,-.012,W*.65,.025],[j*.94,0,-.013,tipWidth*.93,.018]],5)
 if(stag||arc){
  shape(head,mouth,0,low+.054,L+.008,tipWidth*1.13,.062,.049)
  for(const s of [-1,1])shape(head,0x080710,s*tipWidth*.44,low+.054,L+.038,tipWidth*.288,.022,.015)
 }
 if(mud){
  loft(head,0,[[.361,0,.049,.215,.044],[.421,0,.056,.245,.079],[.476,0,.058,.163,.048]],8,'bog')
  for(const s of [-1,1]){
   shape(head,mouth,s*.109,.082,.468,.063,.042,.03,0,s*.19,.37*s)
   horn(head,clay,[[s*.035,.087,.463,.016],[s*.128,.125,.454,.021],[s*.19,.076,.448,.007]])
  }
 }
 if(veil){
  // Porcelain mask with a long split and folded shroud. No animal muzzle.
  dress(head,'boneface',[[.26,.041,.025,.121],[.17,.163,.059,.168],[.063,.143,.065,.204],[-.029,.088,.064,.218],[-.104,.034,.03,.237]],8)
  horn(head,mouth,[[0,.21,.202,.006],[0,.123,.259,.018],[-.009,.057,.274,.016],[.007,-.06,.278,.004]])
  shape(head,frost,-.004,.06,.284,.006,.021,.008)
 }
 for(const s of [-1,1]){
  const w=s*W
  if(!veil){
   // The long black socket follows the same two stations as the cheek.
   const A=rows[2],B=rows[3],Z=.47*A[0]+.53*B[0]
   const Y=(A[2]+B[2])*.5+(mud?.103:.043)
   const X=s*(A[3]+B[3])*.473
   const q=mud?.105:.055
   shell(head,mouth,[[s*A[3]*.82,Y+q*.67,A[0]-.046],[s*B[3]*.886,Y+q*.19,B[0]+.041],
    [s*B[3]*1.03,Y-q*.71,B[0]],[s*A[3]*1.05,Y-q*.52,A[0]-.042],[X*1.1,Y,Z]],[0,1,4,1,2,4,2,3,4,3,0,4])
   const eyeColor=arc?frost:glow
   const xx=X*1.085
   shape(head,eyeColor,xx,Y,Z+.008,mud?.029:.016,mud?.019:.012,mud?.04:.022,0,s*.36,s*.14)
   if(arc)shape(head,eyeColor,s*A[3]*1.011,Y+.007,A[0]+.006,mud?.019:.009,.009,.011)
   horn(head,stag?bone:mud?0x635b41:arc?0x657c85:0x945c46,[[s*A[3]*.49,Y+q,-.061,.034],[s*A[3]*.93,Y+q*.84,A[0],mud?.06:.028],[s*B[3]*.93,Y+q*.41,B[0]+.064,.005]])
  }
  // Slanted fangs, with a continuous root in the gums.
  const count=mud?5:stag?3:veil?3:5
  for(let i=0;i<count;i++){
   const a=i/(count-1),z=.145+(L-.167)*a,x=w*(.763+(ratio*.8-.763)*a),deep= i===count-2
   tip(head,bone,x,low+.024,z,x*.85,low-(deep?.115:.039+.024*abs(sin(8*i+s))),z-.018,deep?.017:.011)
   if(i%2===0&&!stag)tip(jaw,clay,x*.866,-.021,z-.108,x*.873,.045+.024*sin(i*5),z-.101,.014)
  }
  if(stag){
   const antler=0x9d8060
   horn(head,antler,[[w*.52,.132,.005,.072],[w*1.47,.24,.003,.054],[w*2.34,.369,-.089,.039],[w*3.33,.452,-.149,.03],[w*4.39,.739,-.172,.02],[w*4.07,s<0?1.02:.812,-.21,.002]],5)
   for(let i=0;i<4;i++){
    const a=1.48+.64*i,q=.245+i*.075,z=-i*.044
    const h=q+.316+.18*sin(s*5+i*1.7)+(i===1?.205:0)
    horn(head,i===2?antler:bone,[[w*a,q,z,.039],[w*(a+.17),q+.193,z+.072,.021],[w*(a-.22),h,z-.014,.002]])
    if(i%2===0)horn(head,antler,[[w*(a+.15),q+.147,z+.051,.019],[w*(a+.53),q+.213,z+.107,.013],[w*(a+.66),q+.361,z+.075,.001]])
    if(i!==1)fold(head,sinew,[w*a,q,z],[w*(a+.21),q+.014,z+.01],[w*(a+.19),q-.19-.064*i,z-.042])
   }
   fold(head,sable,[w*.3,.13,-.054],[w,.01,-.036],[w*2.29,.147,-.136],.06)
   horn(head,clay,[[w*.73,.002,.128,.039],[w*1.18,-.106,.225,.025],[w*1.03,-.263,.321,.003]])
   for(let i=0;i<4;i++)fold(body,i%2?0x532a24:sable,[s*.071,.52-i*.097,.585-i*.028],[s*.174,.44-i*.097,.471-i*.035],[s*.143,.178-i*.107,.712-i*.056],.047)
  }else if(mud){
   // The lower lip is wider than the snout. The tusks move with it.
   horn(jaw,clay,[[w*.58,-.049,.194,.098],[w*.971,-.043,.405,.067],[w*1.181,.053,.376,.042],[w*1.233,.273,.297,.025],[w*1.07,.386,.246,.002]],5)
   for(let i=0;i<4;i++){
    const x=w*(.121+.161*i)
    horn(jaw,i%2?0x716446:0x393e2c,[[x,-.037,.329,.027],[x*1.15,-.151,.364,.016],[x-.024,-.266-.111*abs(cos(6*i+s)),.288,.002]])
   }
   for(let i=0;i<3;i++)fold(head,0x6b6c49,[w*.76,.203,.14-i*.075],[w,.037,.121-i*.084],[w*(1.26+.09*i),-.09,-.18-i*.075],.08)
  }else if(veil){
   for(let i=0;i<5;i++){
    const a=i*.53,x=w*(1.16+.64*sin(a)),y=.196-i*.052
    fold(head,i%2?0x918380:0xbeb7ab,[w*.31,y+.043,.196],[x,y-.007,.079],[x*1.34,y-.363-.156*sin(a),-.26+i*.043],.04)
    horn(head,0x514040,[[x*.65,y,.134,.011],[x*.91,y-.277,.193,.009],[x*.83,y-.487-.139*sin(i*3),.104,.001]])
   }
   for(let i=0;i<6;i++){
    const z=.39-i*.126,y=.255-.018*i
    fold(body,i%2?0xd0cdb9:0x838d89,[s*.03,y,z+.057],[s*.22,y-.128,z],[s*(.36-.015*i),-.391-.161*sin(i*.85),z-.442],.064)
   }
  }else if(arc){
   fold(head,0x273445,[w*.23,.137,.047],[w*1.13,.022,.033],[w*1.31,.384,-.161],.056)
   fold(head,0x89b3c8,[w*.54,.132,.067],[w,.081,.061],[w*1.32,.322,-.087],.033)
   for(let i=0;i<2;i++)horn(head,i?0x869ca5:frost,[[w*.51,.009,.309,.009],[w*.93,-.011,.212,.01],[w*1.09,.007,.091,.007],[w*1.153,.03-i*.083,-.099,.002]])
  }
 }
 if(arc)for(let i=0;i<6;i++){
   const z=.413-.126*i,y=.271-.018*i
   const s=i%2?1:-1,h=y+.196+.129*sin(i*.81)
   horn(body,0x4a5d72,[[0,y-.113,z,.054],[s*.052,y+.031,z-.018,.028],[s*.089,h,z-.141,.004]])
   shape(body,frost,s*.089,h,z-.141,.011,.017,.011)

 }
}
