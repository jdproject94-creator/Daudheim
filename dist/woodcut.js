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
  // Layered cork, pale lenticels and shallow seams on the smooth beech.
  // Each edge is periodic in both directions, including the moss islands.
  for(let y=0;y<160;y++)for(let x=0;x<63;x++){
   const a=PI*2*x/63,b=PI*2*y/160
   const fold=sin(5*a+sin(b))*.6+cos(11*a+.75*sin(3*b+2*a))*.48
   dot(x,y,(paper?4.24:beech?3.37:2.8)+fold*(paper?.47:beech?.39:1)+r(.72))
  }
  for(let i=0;i<(paper?105:beech?66:121);i++){
   const x=r(63),y=r(160),width=paper?3+r(15):beech?4+r(9):t===1?3+r(6):1+r(4)
   const h=paper?1+r(3):beech?2+r(3):t===1?6+r(14):6+r(27)
   const tone=paper?r(3.1):beech?1.7+r(1.3):1.3+r(2.1)
   for(let j=0;j<h;j++){
    const f=j/h,lip=sin(f*PI),start=x+1.3*sin(i+f*3)+(paper?0:2*f)
    const span=width*(.32+.68*lip)+r(1.1)
    for(let k=0;k<span;k++){
     const shade=paper?(j===0?5.6:tone+.5*sin(k)):beech?(j===0?4.3:tone+.11*k):k===0?.64:k<2?4.46:tone+.82*(1-f)
     dot(start+k,y+j,shade)
    }
   }
  }
  // Healed branch sockets and their compression ridges.
  for(let i=0;i<4;i++){
   const x=r(63),y=r(160),w=3+r(3),h=w*(paper?.52:beech?.84:1.73)
   for(let j=-h;j<h;j++)for(let k=-w;k<w;k++){
    const d=(k/w)**2+(j/h)**2
    if(d<1)dot(x+k,y+j,d<.27?.7:d<.52?2:d<.71?4.7:k>0?1.4:3.8)
   }
  }
  const moss=[0x22251e,0x333927,0x515537,0x6c7047,0x85875a]
  for(let i=0;i<(paper?4:beech?10:7);i++){
   let x=r(63),y=r(160)
   for(let j=0;j<16;j++){
    x+=r(4)-2;y+=r(3)-.8
    for(let k=0;k<4;k++){
     const u=(round(x+r(3))%63+63)%63,v=(round(y+r(3))%160+160)%160
     const col=moss[min(4,floor(r(2)+.75*k))]
     put(u,v,col);if(!u)put(63,v,col)
    }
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
   // Scalloped spruce skirts, separated pine brushes, snapped fir ribs.
   const pine=t===1,snag=t===2,lean=id<6?1:-1
   const spine=x=>48+lean*5*sin(x*.05)-x*(pine?.18:.075)
   for(let x=2;x<91;x++)stroke(x,spine(x),x+1,spine(x+1),2,x<69?2:1)
   for(let j=0;j<32;j++){
    const side=j%2?1:-1,x=3+2.58*j+r(2.1),y=spine(x)
    const gap=snag&&j%5<2,span=(.44+.56*sin(j*.093))*(.5+r(.7))
    const dx=min(91-x,(pine?26:12+r(11))*span),dy=side*(pine?21:side>0?38:26)*span
    let u=x,v=y
    for(let m=1;m<=12;m++){
     const f=m/12,a=x+dx*f+lean*2*sin(PI*f),b=y+dy*f+(pine?5:-4)*sin(f*PI)
     stroke(u,v,a,b,side>0?1.5:2.6,2)
     if(!gap&&(!pine||m>=3)){
      for(const k of [-1,1]){
       const n=(pine?12:8)*(.68+r(.52))*(1-.43*f)
       const tip=(pine?.76:.46)+.58*k
       const level=(side>0?1.32:2.3)+1.62*f+r(1.22)
       stroke(a,b,a+n*tip,b+n*(side*.6+k*.34),level,2)
       if(m%3===1)stroke(a,b,a+n*(tip+.25),b+n*side,level+.64)
      }
     }
     u=a;v=b
    }
   }
   return
  }
  // Birch sprays break into fine pendent strands. Beech leaves overlap
  // along broader lateral shoots. Bare birches retain the fork structure.
  const birch=t===3,lean=id<6?1:-1
  function leaf(x,y,side,shade){
   const w=birch?2+r(1.6):3+r(2.4),h=birch?5+r(4):3+r(3)
   for(let j=0;j<h;j++){
    const f=j/h,u=x+side*f*(birch?2.4:6),span=w*sin(PI*f)
    for(let i=-floor(span);i<=span;i++)dot(u+i,y+j,shade+(i<0?.85:-.32)-.86*f+(i===0?1:0))
   }
  }
  let x=48,y=94
  for(let j=0;j<13;j++){
   const u=x+r(6)-3+lean*.72,v=y-6.36
   stroke(x,y,u,v,2,j<9?2:1)
   const sign=j%2?1:-1,reach=(24+r(18))*sin((j+1)*.221)
   const a=u+sign*reach,b=v-8-r(14)
   stroke(u,v,a,b,2,2)
   for(let k=1;k<=6;k++){
    const f=k/6,p=u+(a-u)*f,q=v+(b-v)*f
    const dx=sign*(4+r(8)),dy=bare?-5-r(11):birch?6+r(12):r(18)-12
    stroke(p,q,p+dx,q+dy,2)
    if(bare){
     stroke(p+dx*.51,q+dy*.51,p+dx*.39,q+dy*.51-7,3)
     if(k%2)stroke(p+dx,q+dy,p+dx+sign*5,q+dy-1,1)
    }else for(let l=1;l<=4;l++){
     const s=l%2?1:-1
     leaf(p+dx*l/4+s*2,q+dy*l/4,s,1.48+(1-q/96)*1.63+r(1.78))
    }
   }
   x=u;y=v
  }
 })
}
