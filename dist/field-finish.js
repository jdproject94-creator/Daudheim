import * as T from './lib/three.module.min.js'
import {makeAtlas} from './psx-paint.js'
import {dyes} from './lineage.js'

// Saved coat IDs are stable. Material colors are sRGB, the atlas stores
// linear bytes. Share each completed dye across rigs and poses.
const palettes=[
 [0x242b35,0x242932,0x594a3c,0x819da8,0xd0a469,0x94795b],
 [0x35425b,0x35425b,0x4f5042,0x8b99a8,0xc2b08a,0x777763],
 [0x363d37,0x424838,0x373a33,0xc19350,0xa69c70,0x68705d]
]
const {sin,cos,abs,round,min,max,exp,floor}=Math
const hash=(x,y)=>{let h=Math.imul(x,2654435761)^Math.imul(y,1597334677);h=Math.imul(h^(h>>>16),2246822507);return (h>>>0)/4294967296}
const bump=(x,w)=>exp(-x*x/(w*w))
const colors=new Map(),tint=(hex,s)=>{let c=colors.get(hex);if(!c){c=new T.Color(hex);colors.set(hex,c)}return working.copy(c).multiplyScalar(max(.05,s)).getHex()}
const working=new T.Color()

export function fieldFinish(source,id,hood=false){
 const coat=dyes[id]??dyes[1]
 const [leg,helmet,rig,lens,accent,edge]=palettes[id]??palettes[1]
 const lining=tint(leg,.55),N=hood?128:256,src=source.data,A=makeAtlas(N*2)
  for(let y=0;y<N*2;y++)for(let x=0;x<N*2;x++){
   const u=x>>1,t=y>>1,i=(u+t*N)*4,idx=(x+y*N*2)*4
   A.data.set(src.subarray(i,i+4),idx)
   if(t<126&&!hood)continue
   const grain=(hash(x,y)-.5)*.25+(hash(x>>1,y>>1)-.5)*.16
   const value=src[i]*.25+src[i+1]*.65+src[i+2]*.1
   let col=0,s=1
   if(!hood){
    if(u<32&&t>=128&&t<149){col=helmet;s=(value/10)*(.97+grain*.34)}
    if(id!==1&&u<24&&t>=169&&t<185&&value>4){col=lens;s=value/82*(.88+.11*cos(x*.12))}
   }
   if(hood){
    if(u>=65){col=coat;s=.34+value/22+.14*cos(x*.17+y*.02)+grain*.53
     let hem=y-153-round(4*sin(x*.08))
     if(abs(hem)<2)s*=.64;if(hem===0)s*=.52;if(hem===2&&x%5<3)s*=1.46}
    else if(t>=64){
     const a=x,b=y-128
     col=rig;s=.92+grain*.72+.09*cos(b*.46)
     if(a<64){
      let margin=min(a-4,60-a)
      s*=margin<4?.54:margin===5?1.32:1
      if((margin===8||margin===9)&&b%6<4)s*=1.85
      if((margin===12||margin===44)&&b%5<3)s*=.58
      if(b%4===1)s*=1.15
      if(b%4===3)s*=.85
      if(a>=14&&a<=50&&b>=14&&b<=44){
       const rim=min(a-14,50-a,b-14,44-b)
       col=0x242724;s=rim<2?.45:rim<5?1.8:.86
       if(b>=23&&b<36&&rim>4){col=rig;s=(b===23?1.6:b===35?.34:.89)+grain}
       if(b===16&&a>17&&a<47)col=0x777e78
      }
      if(b%38<2)s*=.55
      if(b%38===2)s*=1.26
     }else{
      const d=min(a-68,124-a),line=b-43
      s*=1.01+.18*sin(x*.22)+.10*cos(y*.16+x*.07)
      s*=1-.48*bump(d-2,2.5)-.42*bump(line-7,4)
      if(d<7&&d>2&&b%5<3)s*=1.45
      if(b===12||b===13)s*=1.48
      if(b>97)s*=.62
      if(b===96&&x%5<3)s*=1.85
      if(b===38&&x%5<3)s*=1.8
      if(b>=18&&b<81&&abs(a-96)<6){
       col=tint(rig,.39);s=abs(a-96)>4?1.68:b>76?.48:.85+grain
       if(b===20||b===74)s=1.8
      }
      if(b>=32&&b<=37&&d>8&&d<18&&hash(a,b)>.22){col=accent;s=.82}
      if(d<4)s*=.61
      if(d===5&&b%5<3)s*=1.65
      if(abs(line)<2)s*=.52
      if(line===-3||line===3&&x%5<3)s*=1.6
      if(b>37&&b<59&&abs(a-96)<8){col=0x1b201f;s=(b===39||b===55)?4:1
       if(b>=43&&b<49&&abs(a-96)<5)col=0x6a6f66
      }
     }
    }
   }
   if(hood&&t>=122&&u>=33&&u<64){col=rig;s=.56+grain*.9+(t-122)*.08+(y===251?.37:0)}
   if(!hood){
    if(u>=64&&u<144&&t>=128&&t<202&&!(u<96&&t>=170)){
     col=rig;s=max(.24,value/11)+grain*.46
     if(t<170){s*=.97-.38*bump(t-155,2)-.28*bump(abs(u-85)-12,3);if(t>129&&t<154&&abs(u-85)<8)col=tint(rig,.4)}
    }
    if(t>=208&&u<64){col=leg;s=.71+grain+.12*sin(x*.2)}
   }
   if(!hood&&t>=200&&u>=144&&id!==1&&src[i+2]>src[i]+2&&src[i+1]>src[i]){
    col=coat;s=value/12
   }
   if(!hood){
    if(t>=208&&u<32){
     let a=x,b=y-416
     col=leg
     let fold=b-33-.24*a,pleat=b-57+.23*a
     s=.96+grain+.13*cos(.19*a+.04*b)+.29*bump(fold-4,3)-.38*bump(fold,3)+.24*bump(pleat+4,2.5)-.39*bump(pleat,2.6)
     if(b<10)s*=.62+b*.036
     let inset=round(16+4*cos(a*.07))
     if(b<inset)s*=.79
     if(b===inset)s*=.74
     if(b===inset+2&&a%5<3)s*=1.26
     if(b>33&&b<61)s*=1+.24*cos(.69*b+.23*a)
     if(b>52&&b<60)s*=.79
     if(b>59){col=lining;s*=.94}
     const knee=round(51+abs(31-a)*.33)
     if(b>=knee&&b<84){col=lining;s*=.95+.15*sin(a*.34+b*.31)}
     if(b===knee-1)s*=.48
     if(b===knee+1&&a%5<3)s*=1.85
     let welt=round(9+min(13,max(0,(b-11)*.84)))
     if(b>9&&b<34){
      if(a===welt)s*=.34
      if(a===welt+1)s*=1.47
      if(a===welt+3&&b%5<3)s*=1.55
     }
     if(b>38&&b<48)s*=1-.38*bump(b-43-.12*(a-24),2.1)
     if(b===42&&a>26&&a<41)s*=1.54
     if(b>=44&&b<=48){col=rig;s=(b===44?1.65:b===48?.32:.81)+grain}
     if(b>=44&&b<=48&&a>29&&a<34){col=0x363632;s=b===45?2.3:.9}

     if(a===19||a===45)s*=.54
     if((a===20||a===46)&&b%5<3)s*=1.75
     if((b>48&&b<53)||(b>78&&b<84)){col=rig;s=b===49||b===79?1.55:.65+grain}
     if(b>=44&&b<53&&a>35&&a<45){col=0x262726;s=b===45||b===51?2.5:a===37||a===43?1.65:.74}
     if(b>19&&b<41&&a>22&&a<48){
      s*=.85+.16*cos(a*.35+b*.57)
      if(a===24||a===46)s*=.56
      if((a===25||a===45)&&b%4<2)s*=1.75
     }
    }else if(u>=32&&u<56&&t>=229){col=tint(rig,.65);s=.1+value/11+grain*.55
     let a=x-64,b=y-458
     const rim=min(a-6,41-a,b-6,46-b,(a+b-19)*.71,(b-a+28)*.71)
     if(rim>=0&&rim<2&&hash(a,b)>.31)s*=1.85
     if(b>30&&b<45)s*=1+.16*sin(a*.47+b)
     if(b>14&&b<17&&a>16&&a<31)s*=.61
     if(b===17&&a>16&&a<31)s*=1.39
    }
    else if(u>=209&&u<=239&&t>=186&&t<=200){col=rig;s=.18+value/10+grain
     const a=x-418,b=y-372
     if(b===10&&a>6&&a<54&&a%5<3)s=1.64
     if(b===13)s*=.46
     if(a===10||a===50)s*=.6
     if(b>=15&&b<=19&&a>=26&&a<35){col=0x272728;s=b===16?2.5:.71}
    }
   }
   if(col)A.pixel(x,y,tint(col,s))
  }
 if(!hood)return A
 const base=rig
 const ink=0x151818,steel=0x82847e,amber=0xc59850
 const atlas=makeAtlas(256),r=atlas.rect,l=atlas.line
 function cloth(X,Y,w,h,color,strength=1){
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const d=min(i,w-1-i,j,h-1-j)
   const fold=.13*cos(i*.27+j*.046+sin(j*.11))+.12*sin(j*.39+i*.068)+.08*cos(i*.62-j*.09)
   const weave=(hash(X+i,Y+j)-.5)*.33+(hash(i>>1,j>>1)-.5)*.15
   atlas.pixel(X+i,Y+j,tint(color,(.92+strength*fold+weave)*(d<2?.51:d===2?1.26:1)))
  }
 }
 function seam(x,y,n,vertical=false){
  for(let i=0;i<n;i++)if(i%5<3)atlas.pixel(x+(vertical?0:i),y+(vertical?i:0),hash(x+i,y)>.26?edge:base)
 }
 function tape(x,y,w,h,c=base){
  r(x-1,y,w+2,h,ink)
  for(let j=0;j<h;j++)r(x,y+j,w,1,tint(c,[.74,.91,1.03,.80][j%4]))
  l(x,y,x,y+h-1,edge);l(x+w-1,y,x+w-1,y+h-1,0x242622)
  seam(x+2,y,h,true)
 }
 function buckle(x,y){
  r(x-9,y,19,15,ink);r(x-8,y+1,17,12,0x484b43);r(x-6,y+3,13,8,ink)
  r(x-6,y+5,13,3,base);r(x-7,y+1,14,1,steel);r(x-8,y+10,2,3,0x727268)
  r(x-7,y+12,14,1,0x292c28);r(x+1,y+6,3,5,ink)
 }
 cloth(0,0,256,256,base)
 for(const [y,h] of [[0,62],[66,106]]){
  cloth(0,y,100,h,base)
  const lip=y+(y?34:32)
  for(let j=0;j<6;j++)r(3,lip+j,94,1,tint(base,.23+j*.102))
  cloth(0,y,100,lip-y,tint(base,1.29))
  seam(5,lip-5,90);seam(5,y+4,90)
  if(y){
   for(let k=0;k<3;k++){
    const yy=lip+22+k*14
    r(2,yy,96,10,ink);r(2,yy+1,96,7,tint(base,1.16));r(2,yy+1,96,1,edge)
    for(let x=9;x<98;x+=16){r(x,yy+1,2,7,tint(base,.44));seam(x,yy+1,7,true)}
   }
   r(6,y+h-9,88,5,0x282b29);seam(6,y+h-9,88)
  }
  for(const x of [20,79]){
   tape(x-5,y,11,h-4,tint(base,.68));buckle(x,lip-5)
   r(x-4,y+h-11,9,3,ink);r(x-3,y+h-10,7,1,edge)
  }
 }
 // Faded equipment stencil and paired pull tabs
 r(34,10,32,14,0x252922);r(35,11,30,12,0x30342e)
 const code=['11110111100111','10000100100001','11000100100111','10000100100100','10000111100111']
 code.forEach((row,y)=>[...row].forEach((q,x)=>{if(+q)r(37+x*2,12+y*2,2,2,hash(x,y)>.25?0xc4bda4:0x918c7a)}))
 for(let x of [40,48])r(x,48,5,3,amber)
 cloth(104,0,22,100,base);tape(110,3,10,94);buckle(115,32)
 for(let y of [12,64,79]){r(105,y,20,6,ink);r(105,y,20,3,edge)}
 cloth(132,0,36,68,0x333736,.3)
 r(135,4,30,19,ink);r(137,6,26,11,0x49554a);r(139,9,10,3,0x899682);r(152,9,8,1,0x939784)
 for(let y=26;y<50;y+=4){r(137,y,26,3,ink);r(137,y,26,1,0x585d56)}
 r(136,55,7,5,amber);r(146,55,16,5,ink)
 cloth(174,0,52,152,base)
 for(let y of [25,101]){
  r(174,y,52,15,ink);r(174,y+1,52,11,tint(base,.76));seam(174,y+3,52)
  buckle(200,y-1)
 }
 cloth(0,180,104,40,base);for(let x of [19,78])tape(x-5,180,11,40)
 cloth(0,224,104,28,tint(base,.8))
 cloth(112,158,40,96,base);for(let x of [119,144])seam(x,159,90,true)
 r(158,164,20,90,0x222624);r(158,164,20,7,0xb8b194);r(158,172,20,4,0x575c55)
 // Uninterrupted padded shoulder tape
 cloth(186,157,36,98,tint(base,1.2))
 for(let x of [189,217])seam(x,159,90,true)
 tape(196,157,16,97,tint(base,.68));buckle(204,194)
 for(let y of [167,222,241]){
  r(189,y,30,7,0x232622);r(190,y,28,5,base);seam(191,y+1,26)
 }
 r(200,214,8,2,amber)
 cloth(227,0,28,152,base)
 tape(235,0,12,150,tint(base,.78))
 for(let y of [22,83,119]){r(228,y,26,7,0x292c29);seam(229,y+1,24)}
 for(let y of [180,224]){
  r(0,y+2,104,1,edge)
  seam(2,y+5,99)
 }
 for(let y of [182,225]){
  r(112,y,40,10,ink);r(112,y+1,40,7,base)
  seam(112,y+2,40)
 }
 const old=A
 const full=makeAtlas(512)
 for(let y=0;y<256;y++){
  full.data.set(old.data.subarray(y*1024,(y+1)*1024),2048*y)
  full.data.set(atlas.data.subarray(y*1024,(y+1)*1024),2048*y+1024)
 }
 for(let j=0;j<=270;j++)for(let i=0;i<36;i++){
  const src=j>=170?(j-13)*256+186+i:min(149,floor(j*.88))*256+227+round(i*27/35)
  full.data.set(atlas.data.subarray(src*4,src*4+4),((182+j)*512+442+i)*4)
 }
 return full
}
