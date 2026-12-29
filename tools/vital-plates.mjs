// Offline two-colour stencil animation. Coordinates are in the drawing plane.
// The drawing never reads the character, wardrobe, or a 3D scene.
import sharp from 'sharp'
import {writeFile} from 'node:fs/promises'

const W=200,H=204,count=37,columns=7,rows=Math.ceil(count/columns)
const white='#fff',ink='#1f1f1f',grey='#999',cloth='#bdbdbd'

const add=([x,y],dx,dy)=>[x+dx,y+dy]
// Intersect the two link circles. The sign selects forward knees or trailing elbows.
function joint([x,y],[X,Y],a,b,sign){
 const d=Math.hypot(X-x,Y-y),nx=(X-x)/d,ny=(Y-y)/d
 if(d>a+b+.01||d<Math.abs(a-b))throw new Error('Overextended joint '+d)
 const u=(d*d+a*a-b*b)/(2*d),v=sign*Math.sqrt(Math.max(0,a*a-u*u))
 return [x+nx*u+ny*v,y+ny*u-nx*v]
}
function pose(i){
 const t=i/(count-1),bow=Math.sin(Math.PI*t)
 let svg=''
 const draw=(d,fill=white,stroke='none',w=1)=>{svg+='<path fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" d="'+d+'"/>'}
 const cut=(d,s=2,color=ink)=>draw(d,'none',color,s)
 const group=([x,y],angle=0)=>{svg+='<g transform="translate('+x+' '+y+') rotate('+angle+')">'}
 const end=()=>{svg+='</g>'}
 const link=(a,b,w,k,color=white,shin=false)=>{
  const l=Math.hypot(b[0]-a[0],b[1]-a[1])
  group(a,-Math.atan2(b[0]-a[0],b[1]-a[1])*180/Math.PI)
  draw('M-'+(w-3)+' -6 L'+(w-2)+' -6 '+w+' 1 '+(w-1)+' 10 '+(w+1)+' 14 '+(k-1)+' '+(l-8)+' '+k+' '+(l-5)+' '+(k-1)+' '+(l+3)+' 1 '+(l+6)+' -'+k+' '+(l+3)+' -'+(k+1)+' '+(l-7)+' -'+(w-2)+' 18 -'+w+' 9Z',color)
  if(shin){
   draw('M-7 7L4 8 2 17 -4 21 6 19 6 22 -4 26 4 27 -7 32 -8 23Z',cloth)
   draw('M-9 25L6 27 8 44 -7 44Z',grey)
   cut('M-9 25L6 27M-9 30L5 32M-7 37L6 39',2.1)
   draw('M-8 -4L4 -6 10 -3 10 4 5 11 -3 12 -7 5Z',color,ink,2.3)
   draw('M-5 -2L4 -3 5 4 -1 8 -5 4Z',grey)
   cut('M-8 13l9 -1 -6 5',2)
  }else if(l>40){
   draw('M-10 -2L0 0 -4 16 5 21 -7 19 2 29 -5 29 -4 39 -9 37 -10 15Z',grey)
   cut('M-10 24L8 26M-9 28L9 30M-9 37L6 34',2.3)
  }else{
   draw('M-'+(w-1)+' 3L-1 13 -6 13 -1 20 1 25 -6 25Z',cloth)
   cut('M-'+(k-1)+' '+(l-8)+'l9 4',2)
  }
  end()
 }
 // Both feet keep a contact. The trailing foot rolls onto the toe as the knee sets.
 const hip=[71-10*t-7*bow,99+40*t+.6*Math.sin(2*Math.PI*t)],front=add(hip,7,0),back=add(hip,-7,0)
 const toe=86*t*t,rad=toe*Math.PI/180
 const ankleB=[39-11*t,196-(10*Math.cos(rad)+18*Math.sin(rad))],ankleF=[108,186]
 const kneeF=joint(front,ankleF,48,46,1),kneeB=joint(back,ankleB,48,46,1)
 const boot=(a,angle,col)=>{
  group(a,angle)
  draw('M-8 -8L7 -7 9 -1 17 3 18 7 18 10 2 10 1 8 -3 10 -9 10 -9 4Z',col)
  draw('M-8 -6L2 -5 3 4 -7 4Z',grey)
  cut('M-9 6L16 6 M-5 -3L7 -2M-6 8v2M5 8v2M12 8v2',1.85)
  end()
 }
 link(back,kneeB,13,10,'#c5c5c5')
 link(kneeB,ankleB,10,8,'#c5c5c5',true)
 boot(ankleB,toe,'#c5c5c5')
 link(front,kneeF,13,10)
 link(kneeF,ankleF,10,8,white,true)
 boot(ankleF,0,white)
 group(hip)
 draw('M-17 -18L14 -19 20 3 14 12 -13 9 -20 4Z')
 group([7,12],-14-42*t)
 draw('M-10 -6L7 -6 9 10 6 15 -10 15Z',white,ink,1.7)
 draw('M-10 0L0 3 7 -1 6 12 -1 13 -7 10Z',cloth)
 cut('M-9 -1L-2 2 7 -1M-3 1L-3 11',2.4)
 end()
 end()
 // Shoulder folds ahead of the hips and the head stays level.
 const lean=(14+10*t+6*bow)*Math.PI/180
 const local=(x,y)=>add(hip,x*Math.cos(lean)-y*Math.sin(lean),x*Math.sin(lean)+y*Math.cos(lean))
 const head=local(8,-64),shoulder=local(-8,-41),far=local(11,-42)
 const ready=1-(1-t)**2
 const rifle=local(-1,-44-3*ready),tilt=27*(1-ready)-4*Math.sin(Math.PI*ready),r=tilt*Math.PI/180
 const onRifle=(x,y)=>add(rifle,x*Math.cos(r)-y*Math.sin(r),x*Math.sin(r)+y*Math.cos(r))
 const grip=onRifle(34,10),palm=onRifle(62,4)
 const low=joint(shoulder,grip,29,28,-1),high=joint(far,palm,31,29,-1)
 link(far,high,9,7,grey)
 link(high,palm,8,6,grey)
 group(hip,lean*180/Math.PI)
 // Radio whip, roll, shoulder strap and lower cinch. Keep the outline solid.
 cut('M-30 -38L-44 -65',2.7,white)
 draw('M-20 -52L-31 -52 -39 -46 -39 -43 -42 -42 -42 -31 -46 -29 -46 -18 -43 -14 -44 -9 -38 -6 -27 -6 -25 -10 -18 -14Z','#e8e8e8')
 draw('M-39 -43L-25 -46 -29 -8 -34 -10 -34 -17 -44 -15 -44 -22 -35 -23Z',grey)
 draw('M-30 -49L-26 -50 -28 -15 -33 -10 -32 -25 -44 -24 -44 -28 -32 -29Z',ink)
 draw('M-42 -44L-35 -47 -34 -34 -43 -33Z',white,ink,1.8)
 cut('M-39 -30L-23 -34M-34 -47L-24 -48',2)
 draw('M-22 -50L-19 -51 -19 -14 -24 -9 -25 -42Z',ink)
 draw('M-21 -41L-19 -50 -7 -55 -6 -62 10 -61 11 -54 19 -50 23 -38 20 -20 18 -7 20 1 -21 1 -20 -16 -23 -27Z')
 draw('M-22 -9L19 -10 20 -3 -21 -2Z',white,ink,1.8)
 draw('M-24 -12L-13 -12 -12 2 -24 1Z',white,ink,1.6)
 draw('M7 -17L19 -17 20 -2 7 -1Z',white,ink,1.6)
 cut('M-21 -26L-16 -27M-17 -46L-9 -51 10 -48M1 -47L1 -16M7 -12L19 -12',1.7)
 draw('M-22 -13L-14 -13 -15 -1 -24 -1Z',white,ink,1.6)
 cut('M-14 -11L17 -9M1 -10V-3M8 -10V-3',2.8)
 // Short rain cape bunched around the collar, folds swept back across the pack.
 draw('M-11 -61L12 -58 17 -50 13 -41 -8 -41 -31 -26 -25 -44 -29 -39 -24 -51 -17 -56Z',white,ink,2.2)
 draw('M-10 -57L7 -52 -12 -51 -24 -44 -16 -53Z',grey)
 draw('M-23 -42L-15 -49 6 -49 -12 -46 -27 -34Z',ink)
 draw('M-19 -47L-1 -41 1 -27 -12 -16 -18 -19 -21 -26 -20 -36Z',cloth,ink,1.9)
 cut('M-21 -34L-17 -24M-24 -9L-16 -9',2.2)
 end()
 group(head,8-4*ready)
 // Pressure mask, eye shield and high-cut ballistic helmet.
 draw('M-15 -6L12 -9 16 -4 14 0 20 7 16 14 10 17 -3 14 -11 11 -14 3Z',white,ink,2)
 draw('M-13 -6L16 -6 15 3 7 6 2 4 -8 6Z',ink)
 draw('M4 -1L14 -3 11 0 6 1Z',white)
 draw('M-7 6L3 4 11 10 18 8 14 15 3 13Z',ink)
 draw('M9 8L17 4 20 6 19 11 14 13Z',cloth,ink,1.6)
 draw('M-18 -1L-18 -11 -14 -16 -6 -20 5 -20 12 -17 15 -13 16 -7 20 -6 20 -4 -1 -3 -7 1 -16 2Z',white,ink,1.9)
 draw('M-16 -9L-10 -16 0 -18 -4 -14 7 -15 10 -10 -8 -7Z',cloth)
 draw('M-17 -8L7 -12 16 -9 5 -8 -15 -4Z',ink)
 draw('M10 -12L11 -18 17 -18 21 -15 21 -11 16 -11 15 -7 11 -7Z',white,ink,1.75)
 draw('M-14 -4L-7 -7 -3 -3 -5 7 -12 9 -15 5Z',white,ink,2)
 cut('M-9 -3L-10 5 M-4 6L1 11 8 12',2.6)
 end()
 group(rifle,tilt)
 draw('M-5 -7L14 -7 18 -4 24 -4 26 -7 32 -7 32 -14 46 -14 46 -7 50 -5 52 -4 73 -4 74 -10 77 -10 78 -3 84 -3 84 -5 99 -5 99 2 83 2 82 1 75 1 70 5 51 5 52 14 57 23 48 27 43 18 41 8 36 8 33 18 27 16 29 5 16 5 0 11 -5 11Z',white,ink,2)
 cut('M34 -10L44 -10M26 -2H46M51 -1H70M47 8L49 17 53 23M77 0H83',2.75);end()
 link(shoulder,low,13,9)
 group(shoulder,lean*180/Math.PI)
 draw('M-11 9L-11 -3 -7 -8 3 -9 11 -5 13 8 5 11 -1 10 -8 13Z',white,ink,2)
 // Split rune on the sleeve.
 draw('M-7 -3L3 -6 7 -3 8 5 0 8 -7 7Z',ink)
 cut('M-3 5V-1L4 -3M-3 3L3 1',1.75,white)
 end()
 cut("M"+add(shoulder,-8,1)+"L"+add(low,-7,5)+" "+add(grip,-4,8),1.8)
 link(low,grip,9,7)
 cut('M'+add(low,0,7)+'L'+add(grip,-3,6),2.3)
 cut('M'+add(low,1,-8)+'L'+add(grip,-5,-5),2.1)
 cut('M'+low+'l-5 -3 2 7 6 2 M'+grip+'l-5 3 3 5',2.3)
 cut('M'+add(grip,-10,-4)+'L'+add(grip,-5,8),3)
 for(const h of [palm,grip]){
  group(h,tilt);draw('M-6 -3L-3 -6 5 -6 6 0 3 5 -6 4Z',cloth,ink,2.1)
  cut('M-2 -4v4 M2 -4v4',1.2);end()
 }
 return '<g transform="translate('+(i%columns*W)+' '+Math.floor(i/columns)*H+')">'+svg+'</g>'
}
const sheet='<svg xmlns="http://www.w3.org/2000/svg" width="'+W*columns+'" height="'+H*rows+'" stroke-linejoin="bevel">'+Array.from({length:count},(_,i)=>pose(i)).join('')+'</svg>'
const {data,info}=await sharp(Buffer.from(sheet)).ensureAlpha().raw().toBuffer({resolveWithObject:true})
const tops=[],feet=[]
for(let i=0;i<count;i++){
 let low=0,high=H
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const a=data[((Math.floor(i/columns)*H+y)*info.width+i%columns*W+x)*4+3]
  if(!a)continue
  if(x<1||x>=W-1||y<1||y>=H-1)throw Error('frame edge '+[i,x,y])
  low=Math.max(low,y+1);high=Math.min(high,y)
 }
 tops.push(high);feet.push(low)
}
await sharp(data,{raw:info}).png({palette:true,colours:96}).toFile('dist/operative-stance.png')
await writeFile('dist/stance-plate.js','// Generated by tools/vital-plates.mjs\nexport const plateInfo='+JSON.stringify({w:W,h:H,columns,tops,feet})+'\n')
console.log(tops,feet)
