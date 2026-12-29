import {roadRelays} from './tor-relays.js'
import {torRange} from './tor-range.js'
import {south,north} from './stair-profile.js'
// The Tor's perimeter and the black road. Build these directly into the
// village batches. Only the coils, stone courses and votive cloth add maps.
import * as T from './lib/three.module.min.js'
import {ground} from './terrain.js'
import {ascent} from './tor-profile.js'
const {sin,cos,PI,ceil,floor,abs}=Math,H=PI/2
const dark=0x272929,tar=0x463d37,grey=0x737779,rust=0xa56842,worn=0x9e8569
const sides=[-1,1]
function paint(canvas,w,h,draw,mask=false){
 const map=canvas(w,h,draw)
 map.magFilter=T.NearestFilter
 map.minFilter=T.NearestMipmapLinearFilter
 map.anisotropy=2
 return new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:mask ? .26 : 0})
}
export function torWorks(k,parts){
 defenses(k,parts)
 if(parts)return
 const relays=stairs(k)
 yards(k)
 k.isolate(()=>torRange(k))
 return relays
}
function defenses(k,parts){
 const {V,world,wall,local,box,beam,rect,plaque,wood,metal,shingles,canvas,meshMat,
  lantern,separate,range,pick,planks}=k
 // Two crossing strips give the concertina a curled silhouette even when
 // the player looks down from the crown. Alternate serrated steel blades.
 const razor=paint(canvas,256,64,g=>{
  for(let i=-1;i<9;i++){
   const x=32*i+14
   for(const d of [2,0]){
    g.beginPath();g.ellipse(x,32+d,20,27,.56,0,PI*2)
    g.lineWidth=d?3:1.8;g.strokeStyle=d?'#211e1b':i%3?'#c6c6b8':'#988067';g.stroke()
   }
   for(let j=0;j<6;j++){
    const a=(j+.23*i)*PI/3
    g.save();g.translate(x,32);g.rotate(.56);g.translate(20*cos(a),27*sin(a));g.rotate(a)
    g.fillStyle='#393433';g.fillRect(-5,-1,10,3)
    g.fillStyle='#dbd9c8';g.fillRect(-5,-2,8,2);g.fillRect(-5,-4,2,3);g.fillRect(3,0,2,3)
    g.restore()
   }
  }
 },true)
 for(let side=0;side<(parts?1:4);side++){
  const [gx,gz]=[[0,52],[42,0],[0,-98],[-42,0]][side]
  local(gx,gz,side*H,()=>{
   const level=x=>{const p=world(x,0,0);return ground(p.x,p.z)}
   for(const s of sides){
    const extent=parts?9:side%2?(sin(side*H)*s>0?98:52):42
    const n=ceil((extent-3)/3.3),w=(extent-3)/n
    for(let j=0;j<n;j++){
     const x=s*(3+j*w),next=x+w*s,tx=x+w*s*.5
     const a=level(x),b=level(next),y=(a+b)*.5
     box(x,a+1.14,0,.19,2.73,.22,tar,wood)
     box(x,a+.19,0,.25,.91,.28,grey,metal)
     beam(V(x,a+2.06,0),V(x,a+2.89,.4),.078,.078,rust,metal)
     rect(V(tx,y+1.06,0),V(w*s,b-a,0),V(0,2.23,0),0xb1aa98,meshMat)
     for(const h of [.21,2.14])beam(V(x,a+h,0),V(next,b+h,0),.116,.143,grey,metal)
     for(const t of sides){
      rect(V(tx,y+2.59,.205),V(w*s,b-a,0),V(0,.8,.54*t),0xfefefa,razor,t*.22,0,1,1)
     }
     beam(V(x,a+2.82,.34),V(next,b+2.82,.34),.027,.024,dark)
     if(j%4===1||j%5===3){
      for(let i=0;i<8;i++){
       const f=(i+.5)/8,h=range(1.56,2.13)
       rect(V(x+f*s*w,a+(b-a)*f+h/2-.075,-.061),V(w/8-.012,0,0),V(0,h+.15,0),pick(planks),wood)
      }
      beam(V(x,a+.16,-.12),V(next,b+1.79,-.12),.115,.09,worn,wood)
     }else if(j%3!==1)beam(V(x,a+.1,-.1),V(next,b+2.2,-.1),.103,.096,tar,wood)
     if(j%5===1&&!(j===1&&s>0&&side%2===0)){
      // Splayed buttresses and sharpened outer stakes.
      k.repeat('stakes',()=>{
       for(const d of [-1,1]){
        beam(V(x,a+.15,1.07),V(x+d*.38,a+1.85,-.15),.15,.14,worn,wood)
        beam(V(x+.42*d,a+.09,.19),V(x+.5*d,a+1.12,1.3),.105,.105,tar,wood)
       }
      })
     }
     wall(tx,-1.35,0,w,5.1,.28)
    }
   }
   const y=level(0)
   for(const j of sides){
    lantern(3*j,y+2.7,.18)
    box(3*j,y+1.529,0,.279,3.058,.274,tar,wood)
    for(let i=0;i<3;i++)box(j*3,y+1.09+.276*i,0,.291,.144,.294,0xe9a52b,metal)
    beam(V(3*j,y+2.28,-.04),V(2.15*j,y+3.17,-.04),.165,.152,worn,wood)
    beam(V(3.67*j,y+3.41,.05),V(0,y+4.67,.05),.159,.151,0x53392d,wood)
    rect(V(j*1.88,y+4.13,0),V(0,0,1.38),V(3.85*j,-1.39,0),0xb05d40,shingles,0,0,.4,1.1)
    beam(V(0,y+3.254,.09),V(j*1.77,y+3.99,.09),.14,.11,0x6e4231,wood)
    box(j*3.13,y+3.424,0,.303,.183,1.48,0x645243,wood)
    // A row of filled gabions in the lee of each gate.
    const u=j*5.25
    box(u,y+.53,-.73,3.47,1.24,1.14,0x8c836d,k.plaster)
    box(u,y+.53,-.73,3.5,1.27,1.17,0xbcb2a6,meshMat)
    wall(u,-.09,-.73,3.49,1.26,1.2)
    for(let i=-1;i<2;i++)box(u+i*1.154,y+1.18,-.73,1.12,.06,1.12,0x5d5445,k.plaster)
   }
   box(0,y+3.13,0,6.3,.49,.23,worn,wood)
   box(0,y+3.956,0,.133,1.28,.131,0x413b31,wood)
   box(0,y+3.76,0,4.44,.129,.153,0x735545,wood)
   plaque('THE TOR',0,y+3.14,.135,2.42,.416,'#374943','',undefined,'Merc')
   local(0,0,PI,()=>plaque(['SÜDWEG','OSTWALD','NORDWEG','WESTWALD'][side],0,y+3.14,.135,2.23,.394,'#473e2d','',undefined,'ahead'))
  })
  separate(side===0?'gate':null)
 }
}

// Raking light catches the worn pale rim of each block. Offset the joints on
// successive courses so the staircase reads as masonry at native resolution.
function stairs(k){
 const {V,wall,box,beam,surface,rect,face,flat,canvas,metal,wood,range}=k
 const basalt=paint(canvas,128,64,g=>{
  const px=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  px(0,0,128,64,'#383630')
  for(let j=0;j<4;j++)for(let i=-1;i<4;i++){
   const x=32*i+(j%2)*16,y=16*j
   px(x+1,y+1,31,15,['#938e84','#85877f','#777973','#a19f90'][(i+1+3*j)%4])
   px(x+1,y+1,30,1,'#cdcaba');px(x+1,y+2,1,12,'#c5c4b8')
   px(x+3,y+15,28,1,'#59594d');px(x+31,y+4,1,11,'#484a46')
   for(let n=0;n<57;n++){
    px(x+floor(range(1,29)),y+floor(range(1,15)),floor(range(1,5)),1+n%2,n%3?'#242a2c28':'#eee8c933')
   }
   for(let n=0;n<6;n++)px(x+1+floor(range(0,2.5))+n,y+1+n,2,1,'#3c4039b7')
   if(i===j)for(let n=0;n<14;n++)px(x+floor(range(2,11)),y+floor(range(1,12)),2,n%6,'#4d552d8d')
  }
 })
 basalt.userData.density=.34
 const key=0x796543,stone=0x919ea8,rim=0xd7d5c8
 const relays=roadRelays(k)
 for(let i=0;i<4;i++){
  const z=-32-10*i,y=ascent(z)
  for(let j=0;j<20;j++){
   const h=south.top(i*25+j),v=z-j*south.run,u=(j%2)*.125
   rect(V(0,h,v-.2),V(7.45,0,0),V(0,0,-.4),0xfffcef,basalt,u,j*.25,2,.25)
   rect(V(0,h-.116,v),V(7.45,0,0),V(0,.174,0),0x989da2,basalt,u,j*.25+.06,2,.19)
   rect(V(0,h-.016,v+.002),V(7.45,0,0),V(0,.032,0),rim,basalt,u,j*.25,2,.061)
   for(const s of sides){
    flat(s*2.98,h+.004,v-.20,.095,.397,0xb49a67,metal)
    face(s*2.98,h-.084,v+.004,.095,.201,0x926838,metal)
   }
  }
  const Y=south.top(i*25+20),Z=z-9
  rect(V(0,Y,Z),V(7.56,0,0),V(0,0,-2),0xf8f6e5,basalt,0,0,2,1.25)
  for(const s of sides){
   const x=4.12*s
   // Raking stone parapet, cap, inlay, and a thin break of dark coping.
   for(const [h,w,t,c,m] of [[.075,.88,1.17,stone,basalt],[.62,.96,.11,0x55595e,basalt],[.719,1.017,.159,rim,basalt],[.804,.13,.018,key,metal]]){
    beam(V(x,y+h,z),V(x,y+4+h,z-8),t,w,c,m)
    box(x,y+4+h,z-9,w,t,2,c,m)
   }
   for(let j=0;j<4;j++)wall(x,-.85,z-1-2*j,.89,2.36,2)
   wall(x,-.4,Z,.9,1.24,2)
   flat(x*.735,Y+.004,Z,.095,2,key,metal)
   relays.add(x,Z,y+4,s,i+1)
   if(!i)relays.add(x,z+.13,y,s,0)
   // Narrow ritual inlay on the landings.
   for(const sign of sides){
    beam(V(0,Y+.008,Z+.82*sign),V(1.22*s,Y+.008,Z),.012,.084,0xc99b4f,metal)
    beam(V(s*.87,Y+.008,Z+.83*sign),V(2.13*s,Y+.008,Z),.012,.066,key,metal)
   }

  }
 }
 // Four flights down the reverse slope. The gate spans the first landing.
 for(let flight=0;flight<4;flight++){
  const y=16-4*flight,z=-88-10*flight
  for(let step=0;step<20;step++){
   const h=north.top(99-flight*25-step),v=z-north.run*step
   rect(V(0,h,v-.2),V(5.64,0,0),V(0,0,-.4),0xfaf4e2,basalt,(step%2)*.11,.25*step,1.65,.25)
   rect(V(0,h-.1,v-.4),V(-5.64,0,0),V(0,.207,0),0x9c9584,basalt,0,.25*step,1.65,.2)
   for(const s of sides)flat(s*2.34,h+.006,v-.2,.079,.396,key,metal)
  }
  rect(V(0,north.top(75-flight*25),z-9),V(5.64,0,0),V(0,0,-2),rim,basalt,0,0,2,1)
  for(const s of sides){
   const x=2.99*s
   for(const [h,w,m,col] of [[.03,.45,basalt,stone],[.33,.18,basalt,rim],[.94,.113,wood,tar]])
    beam(V(x,y+h,z),V(x,y-4+h,z-8),w,.41,col,m)
   for(let i=0;i<5;i++){
    box(x,y-i+.5,z-i*2,.194,1.14,.194,tar,wood)
    box(x,y-i+.88,z-i*2,.204,.089,.204,key,metal)
    if(i<4)wall(x,-1,z-i*2-1,.38,2.2,2)
   }
   if(flight!==1)relays.standard(x,z,y,s,flight===0?4:2)
  }
 }
 // Strata crop out through the hillside. Fragmented, tilted facets give
 // the climb a rough silhouette, leaving the north pass and crown clear.
 for(const s of sides)for(let i=0;i<27;i++){
  const x=s*range(9.9,32),z=range(-87,-39),Y=ground(x,z)
  const R=range(.61,2.36),rock=range(.6,2.16)*R
  const foot=[],brow=[],peak=V(x+s*R*.12,Y+rock,z-.54*R)
  for(let j=0;j<6;j++){
   const a=j*PI/3,u=R*cos(a),v=R*sin(a)
   foot.push(V(x+u,Y-2.1*R,z+v))
   brow.push(V(x+.73*u,Y+rock*range(.15,.87),z+.81*v))
  }
  for(let j=0;j<6;j++){
   const n=(j+1)%6
   surface([foot[j],foot[n],brow[n],brow[j]],j%2?0x696867:0x636565,k.plaster)
   surface([brow[j],brow[n],peak],j%2?0x787f7b:0x878778,k.plaster)
  }
  wall(x,-R*.91,z,1.11*R,rock+R*.91,1.12*R)
 }
 return relays.finish()
}

// Improvised defences, allotments and work in progress. Keep clear of all
// four exit lines, the surgical station, the Ward and the bar's threshold.
function yards(k){
 const {V,wall,local,box,beam,pipe,surface,rect,face,flat,wood,metal,tin,
  shade,lit,lantern,halo,plaster,wire,range,pick,planks}=k
 function watch(){
  flat(0,.02,0,5.7,5.7,0x221f1a,shade)
  for(let i=0;i<4;i++)local(0,0,i*H,()=>{
   box(1.26,3.47,1.26,.19,6.94,.19,tar,wood)
   wall(1.26,0,1.26,.25,6.74,.25)
   box(1.26,.22,1.26,.51,.44,.51,0x827c6b,plaster)
   for(let j=0;j<2;j++){
    box(0,j*2.146+.38,1.25,2.77,.11,.154,tar,wood)
    if(i===2)continue
    for(const s of sides)beam(V(-s*1.24,.47+j*2.1,1.26+s*.055),V(s*1.24,2.5+j*2.1,1.26+s*.055),.105,.096,worn,wood)
   }
   box(0,4.58,1.28,3.27,.25,.2,tar,wood)
   for(let j=0;j<5;j++)box(0,4.89+.193*j,1.364,2.87,.185,.123,pick(planks),wood)
   box(0,5.81,1.36,3.01,.127,.268,grey,metal)
   box(0,6.83,1.36,2.81,.201,.196,tar,wood)
   for(const s of sides)beam(V(1.25*s,6.29,1.27),V(.76*s,6.79,1.27),.101,.094,tar,wood)
  })
  for(let i=0;i<14;i++)box((i-6.5)*.22,4.72,0,.212,.111,3.04,worn,wood)
  wall(0,4.54,0,3.06,.286,3.02)
  // Narrow ladder, storm sheet, fixed searchlight and shooting slit.
  for(const s of sides)beam(V(s*.29,0,-2.17),V(s*.29,5.71,-1.43),.086,.073,grey,metal)
  for(let j=0;j<16;j++)box(0,.31*j+.15,-2.15+.04*j,.56,.039,.072,rust,metal)
  wall(0,.01,-1.81,.63,5.66,.69)
  rect(V(0,7.12,0),V(3.59,0,0),V(0,.48,-3.66),0x9c846c,tin)
  beam(V(-1.8,6.88,1.8),V(1.8,6.88,1.8),.123,.122,tar,wood)
  box(.56,5.85,1.47,.42,.11,.41,dark,metal)
  pipe(V(.56,6.24,1.28),V(.56,6.084,1.88),.155,grey,metal,8,.341)
  pipe(V(.56,6.084,1.88),V(.56,6.066,1.91),.278,0xffe6b0,lit,8,0)
  halo(.56,6.014,1.95,5.4,0xffc167,.53)
  pipe(V(-1.22,5.72,-1.19),V(-1.43,9.67,-1.21),.036,dark)
  wire(V(-1.4,9.38,-1.2),V(1.33,6.92,-1.22),.48,.018)
  box(-1.43,9.71,-1.21,.094,.15,.094,0xff4935,lit)
 }
 for(const [x,z,a] of [[-32,-29,-H],[32,-29,H],[29,45,0],[-32,46,0]])local(x,z,a,watch)
 // One covered market stall by the bakery and one outside the infirmary.
 function awning(hue,produce){
  flat(0,.018,0,5.56,3.74,0x27241f,shade)
  for(const s of sides){
   for(const t of sides){
    const x=1.79*s,z=.78*t
    box(x,1.24-.09*t,z,.11,2.48-.18*t,.103,tar,wood)
    wall(x,0,z,.129,2.46,.131)
    beam(V(x,1.78,z),V(x-.48*s,2.414-.18*t,z),.071,.072,worn,wood)
   }
   beam(V(1.79*s,2.73,-1.17),V(1.79*s,2.18,1.29),.091,.071,worn,wood)
   box(0,2.43-.18*s,.78*s,3.8,.09,.12,tar,wood)
  }
  for(let i=-5;i<=5;i++){
   const col=i%3?hue:0xc4b798
   rect(V(i*.38,2.51,.06),V(.382,0,0),V(0,.55,-2.51),col,plaster)
   face(i*.38,2.13,1.31,.379,.232,col,plaster)
   surface([V(i*.38-.19,2.02,1.31),V(i*.38+.19,2.02,1.31),V(i*.38,1.9,1.31)],col,plaster)
  }
  box(0,.91,.68,3.63,.09,.76,worn,wood)
  wall(0,0,.68,3.62,1.01,.81)
  for(let i=0;i<5;i++)box(0,.094+.17*i,.94,3.54,.161,.09,pick(planks),wood)
  for(let j=-1;j<2;j++){
   const x=.98*j
   box(x,1.028,.7,.95,.146,.539,tar,wood)
   for(const s of sides)box(x,1.118,.7+s*.253,.92,.14,.063,worn,wood)
   for(let i=0;i<8;i++){
    const u=x+(i%4-1.5)*.202,v=.58+.21*floor(i/4)
    if(produce){
     const c=[0xa94225,0x869255,0xc68a32][j+1]
     pipe(V(u,1.08,v),V(u,1.205,v),.078,c,plaster,5,.112)
     pipe(V(u,1.205,v),V(u,1.262,v),.112,c,plaster,5,.034)
    }else{
     const h=1.25+.021*(i%3)
     box(u,1.2,v,.101,.21,.104,j===0?0x376663:0xad7841,metal)
     box(u,h+.054,v,.047,.114,.044,dark)
     box(u,h+.118,v,.053,.037,.052,0xcfbc8e)
     face(u,1.22,v+.053,.087,.072,0xe8d2ac)
    }
   }
  }
  lantern(-1.54,1.79,.8)
 }
 local(-26,44.3,0,()=>awning(0x875032,true))
 local(-15,-9.9,0,()=>awning(0x46605f,false))
 // Folded linens clipped to a sagging rope between the houses.
 function laundry(){
  for(const s of sides){
   beam(V(3.1*s,-.06,0),V(3.2*s,2.83,0),.093,.091,worn,wood)
   wall(3.14*s,0,0,.128,2.81,.14)
  }
  const Y=x=>2.141+.054*x*x
  for(let j=-4;j<4;j++){
   const a=j*.8,b=a+.8,x=(a+b)/2
   beam(V(a,Y(a),0),V(b,Y(b),0),.016,.015,0x887f68)
   if(j===-4||j===2)continue
   const h=range(.62,1.18),t=pick([0xd1c5a8,0x696e57,0x566a73,0x996444])
   for(const s of sides){
    const u=x+.32*s
    surface([V(x-.04,Y(x)-h,.21),V(u-.04,Y(u)-h,.115),V(u,Y(u),0),V(x,Y(x),0)],t,plaster)
    box(x+.253*s,Y(x+.253*s),0,.031,.129,.05,0xcc9c58,wood)
   }
  }
 }
 k.historic?.(false)
 for(const [x,z,a] of [[-22.6,19,H],[20,-21,H],[30,20,0],[-30,26,0]])local(x,z,a,laundry)
 k.historic?.(true)
 // Raised planting beds around the south gate. Leaves use clipped facets.
 for(const [x,z] of [[-17,46],[22,39]])local(x,z,.08,()=>{
  for(const s of sides){
   const Z=s*.91
   box(0,.14,Z,4.88,.277,1.49,0x583c2a,plaster)
   wall(0,0,Z,4.92,.33,1.58)
   for(const u of sides){
    box(2.43*u,.159,Z,.074,.322,1.55,tar,wood)
    box(0,.168,Z+.74*u,4.91,.342,.072,worn,wood)
   }
   for(let j=-5;j<=5;j++)for(const v of sides){
    const X=j*.41,U=Z+.34*v
    for(let n=0;n<8;n++){
     const a=2.41*n,u=cos(a)*.27,t=sin(a)*.27
     surface([V(X,.26,U),V(X+u*.82-t*.44,.46,U+t*.82+u*.44),V(X+u,range(.48,.69),U+t),V(X+u*.79+t*.32,.41,U+t*.79-u*.32)],n%3?0x71804c:0xa6aa67)
    }
   }
  }
 })
 // Preserve the layout seed after retiring the garden beside the Ward.
 for(let i=0;i<352;i++)range(0,1)
 // The square's two festoons are suspended high enough to frame the climb.
 for(const z of [13.38,-10.6]){
  const point=t=>V(15*t,3.95+4.5*t*t,z+.47*t)
  for(let j=-10;j<10;j++){
   const t=j/20,a=point(t),b=point(t+.05)
   beam(a,b,.024,.022,0x332d27)
   if(j%2===0){
    box(a.x,a.y-.075,a.z,.067,.16,.067,dark)
    pipe(V(a.x,a.y-.143,a.z),V(a.x,a.y-.273,a.z),.042,0xffd382,lit,5,.084)
    pipe(V(a.x,a.y-.273,a.z),V(a.x,a.y-.327,a.z),.084,0xffda8b,lit,5,.013)
    halo(a.x,a.y-.264,a.z,.96,0xff9a4d,.54)
   }else{
    const m=a.clone().lerp(b,.59);m.y-=.54;m.z+=.16
    surface([a,b,m],j%3?0xae5834:0xe4d5aa,plaster)
   }
  }
  for(const s of sides){
   const a=point(s*.5)
   pipe(V(a.x,-.23,a.z),V(a.x,a.y+.26,a.z),.124,worn,wood,6,.069)
   wall(a.x,0,a.z,.241,a.y,.241)
  }
 }
}
