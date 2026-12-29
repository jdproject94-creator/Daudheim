// The columns follow the six woodland IDs. Row zero on the canvas is the
// crown. Bark repeats vertically, with a duplicated edge at the ring seam.
import * as T from './lib/three.module.min.js'
const {sin,cos,floor,round,abs,min,max,PI}=Math
const bark=[
 [0x211f20,0x342e29,0x483d35,0x5b5144,0x706553,0x887961,0xa49877],
 [0x2d2322,0x46302a,0x593d32,0x77523c,0x936c4e,0xae8460,0xc69f77],
 [0x1c1d20,0x302d2b,0x403d38,0x55524a,0x686658,0x817d67,0xa19a7c],
 [0x241f21,0x403a36,0x696456,0x938d7b,0xb7b3a0,0xd0cbb4,0xe3dec7],
 [0x282424,0x3d3834,0x514b45,0x696158,0x807668,0x978d7c,0xb1a58c],
 [0x211f23,0x383437,0x56504a,0x716d60,0x8c887a,0xaaa390,0xc9c2af]
]
const leaves=[
 [0x131b1e,0x1e2b2a,0x2a3b34,0x395045,0x516353,0x6e7961,0x919573],
 [0x191f20,0x29312a,0x384437,0x4c5941,0x66704c,0x808458,0xa6a36b],
 [0x14191e,0x1b2729,0x293935,0x3a4c45,0x4c6159,0x68796a,0x929b7f],
 [0x28241f,0x3e3b28,0x5b5631,0x7b7039,0x998645,0xb49a51,0xd7b870],
 [0x251e20,0x412621,0x5e3325,0x80412b,0x9f5530,0xba703c,0xe09d5a],
 [0x231f20,0x372f2a,0x493e34,0x64584a,0x82745e,0x998c72,0xb0a284]
]
function brush(seed){
 return (n=1)=>n*(((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}
export function pixelMap(canvas){
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.magFilter=T.NearestFilter;map.minFilter=T.NearestMipmapLinearFilter
 return map
}
function paint(cols,rows,w,h,draw){
 const tile=document.createElement('canvas')
 tile.width=w*cols;tile.height=h*rows
 const ctx=tile.getContext('2d'),im=ctx.createImageData(tile.width,tile.height),d=im.data
 for(let i=0;i<cols*rows;i++){
  const off=(i%cols)*w+floor(i/cols)*tile.width*h
  function dot(x,y,c){
   const p=4*(off+y*tile.width+x)
   d[p]=c>>16;d[p+1]=(c>>8)&255;d[p+2]=c&255;d[p+3]=255
  }
  draw(i,dot,brush(7123+149*i))
 }
 ctx.putImageData(im,0,0)
 return pixelMap(tile)
}
export function barkMap(){
 const tex=paint(6,1,64,160,(t,put,r)=>{
  const pal=bark[t],paper=t===3||t===5,beech=t===4
  function dot(x,y,k){
   const u=((round(x)%63)+63)%63,v=((round(y)%160)+160)%160
   const c=pal[max(0,min(6,round(k)))]
   put(u,v,c)
   if(u===0)put(63,v,c)
  }
  // Broad folds under the fissures, bent around cambium scars.
  for(let y=0;y<160;y++)for(let x=0;x<63;x++){
   const a=PI*2*x/63,b=PI*2*y/160,u=a+.04*sin(3*b+2*a)+.03*sin(b+5*a)
   const fold=.62*sin(4*u+b)+.61*cos(13*u)+.46*sin(21*u+2*b)
   dot(x,y,(paper?4.47:3.05)+fold*(beech?.4:paper?.48:1)+r(1.18)-.59)
  }
  for(let j=0;j<(paper?129:beech?68:174);j++){
   let x=r(63),y=r(160)
   const size=paper?1+r()**3*15:3+r(19),s=r()>.5?1:-1
   const tone=paper?r(2.8):beech?1.6+r(1.8):r(2)
   for(let k=0;k<size;k++){
    if(paper){
     if(r()<.68)dot(x,y-1,6)
     dot(x,y,tone+r());if(size>9&&r()<.6)dot(x,y+1,tone)
     x++;y+=r()>.84?s:0
    }else{
     dot(x,y,tone);if(r()>.18)dot(x+1,y,tone+(beech?1.1:3.65))
     if(t===1&&k>size-3)x+=s
     x+=r()<.24?s:r()<.15?-s:0;y++
    }
   }
  }
  for(let i=0;i<6;i++){
   const x=r(63),y=r(160),w=2+r(3),h=paper?w*.59:w*1.45
   for(let j=0;j<42;j++){
    const a=j*.15
    dot(x+w*cos(a),y+h*sin(a),sin(a)>.07?5:1)
    dot(x+w*cos(a)*.63,y+h*sin(a)*.58,1)
    dot(x+w*cos(a)*.32,y+h*sin(a)*.31,0)
   }
  }
  for(let j=0;j<21;j++){
   const x=r(63),y=r(160)
   for(let n=0;n<10;n++){
    const u=x+r(5)+sin(n),v=y+r(9)
    if(round(u)%63===0||r()<.39)dot(u,v,2)
    else put(round(u)%63,round(v)%160,[0x494b37,0x67684c,0x878565,0x9a997a][floor(r(4))])
   }
  }
 })
 tex.wrapT=T.RepeatWrapping
 // Keep adjacent species out of narrow distant stems.
 tex.minFilter=T.NearestFilter;tex.generateMipmaps=false
 return tex
}

// Two alternating cuts per species. A needle fan starts at (0,.5) and a
// hardwood twig at (.5,1). These anchors coincide with branch vertices.
export function sprayMap(){
 return paint(6,2,96,96,(id,put,r)=>{
  const t=id%6,pal=leaves[t],bare=t===5
  function dot(x,y,k){
   x=round(x);y=round(y)
   if(t!==5&&t>=3&&y<88&&((x-48)**2+(y-46)**2> (43+2*sin(.3*x)+2*cos(.4*y))**2))return
   if(x>=2&&y>=2&&x<94&&y<94)put(x,y,pal[min(6,max(0,floor(k)))])
  }
  function stroke(x,y,u,v,k,w=1){
   const steps=max(1,Math.ceil(max(abs(u-x),abs(v-y))))
   for(let j=0;j<=steps;j++){
    const a=j/steps
    dot(x+(u-x)*a,y+(v-y)*a,k)
    if(w>1)dot(x+(u-x)*a,y+(v-y)*a+1,k-1)
   }
  }
  if(t<3){
   const pine=t===1
   const spine=x=>48+sin(x*.044)*(pine?-7:6)-x*(pine?.04:.14)
   for(let j=0;j<85;j++)stroke(j,spine(j),j+1,spine(j+1),2,2)
   for(const side of [1,-1])for(let j=0;j<21;j++){
    const x=3+j*3.9+r(4),y=spine(x),length=(.54+.46*sin(x*.038))*(.24+r(.75))
    const dx=length*min(88-x,9+r(26)),dy=side*length*(side===1?(pine?19:36):pine?25:16)
    const level=side===1?1:2
    let u=x,v=y
    for(let m=1;m<=16;m++){
     const a=m/16,X=x+dx*a,Y=y+dy*a+sin(a*PI)*(pine?3:-3)
     stroke(u,v,X,Y,level+1,2)
     for(const sign of [-1,1]){
      const s=(.5+r())*(1-.54*a)
      stroke(X,Y,X+s*(sign*5+dx*.18),Y+s*(dy*.26+sign*1.6),level+r(2.45)+a+(sign===1?.5:0),r()>.39?2:1)
     }
     u=X;v=Y
    }
   }
   return
  }
  function bunch(x,y,radius){
   for(let j=0;j<6;j++){
    const a=j*2.4,d=radius*r(),u=x+cos(a)*d,v=y+sin(a)*d*.82
    const l=1+r(2.35)-sin(a)*.77
    for(let n=0;n<14;n++){
     const X=u+r(14)-7,Y=v+r(12)-6,k=l+(v-Y)*.29+r(1.6)
     const w=t===4&&n%3===1?2:1
     stroke(X-w,Y+1,X+w,Y-1,k,2)
     if(n%3===0)dot(X+1,Y-2,k+1)
     if(n%4===0)stroke(u+(X-u)*1.6,v+(Y-v)*1.7,u+(X-u)*1.6+1,v+(Y-v)*1.7-1,k)
    }
   }
  }
  const lean=id<6?9:-7
  let u=48,v=95
  for(let j=1;j<=12;j++){
   const x=48+lean*j/14+sin(j*.91)*3,y=95-j*5.83
   stroke(u,v,x,y,2,j<8?2:1)
   if(j>=2){
    const side=(j%2?1:-1),reach=(9+r(20))*sin(j*.232)
    const X=x+side*reach,Y=y-7-r(9)
    stroke(x,y,X,Y,2)
    for(let n=1;n<=5;n++){
     const z=n/6,a=x+(X-x)*z,b=y+(Y-y)*z
     const e=a+side*r(11),f=b+(n%2?-1:1)*r(14)
     stroke(a,b,e,f,1+r(2))
     if(bare)stroke(e,f,e+side*r(6),f-r(6),2)
     else if(n===2||n===5)bunch(48+(e-48)*.89,48+(f-48)*.85,t===4?10:8)
    }
   }
   u=x;v=y
  }
  if(!bare)bunch(u,v,10)
 })
}
