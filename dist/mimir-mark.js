// Deep Pool. Keep the two curved banks continuous at inventory scale.
const letter=[5,63,19,10,36,10,50,35,64,10,81,10,95,63,74,58,68,37,50,65,32,37,26,58]
function bank(x,y,width,depth){
 const points=[]
 for(let k=1;k<=16;k++){
  const t=k/16
  points.push(x+width*t,y+2*t*(1-t)*depth)
 }
 return points
}
const pool=[4,71,31,60,38,70,25,74,...bank(25,74,50,11),62,70,69,60,96,71,96,80,...bank(96,80,-92,32)]
const sounding=[44,6,56,6,56,17,50,25,44,17]
export const mimirStencil=[letter,pool,sounding]
// The pack lid stretches pixels horizontally. Use the approved stepped cut.
const label=[
 '.....+.....','..##.+.##..','..##...##..','..###.###..','.#########.',
 '.###.#.###.','.##..#..##.','###..#..###','##.......##','...#...#...',
 '.####.####.','##.......##','####...####','..#######..','....###....'
]
export function packStamp(pixel,x,y,ink,accent){
 label.forEach((row,j)=>[...row].forEach((c,i)=>{
  if(c!=='.')pixel(x+i,y+j,c==='+'?accent:ink)
 }))
}
export function drawMimir(ctx,ink,accent=ink,x=0,y=0,size=100){
 ctx.save()
 ctx.translate(x,y);ctx.scale(size/100,size/100)
 for(const poly of mimirStencil){
  ctx.beginPath()
  ctx.moveTo(poly[0],poly[1])
  for(let i=2;i<poly.length;i+=2)ctx.lineTo(poly[i],poly[i+1])
  ctx.closePath();ctx.fillStyle=poly===sounding?accent:ink;ctx.fill()
 }
 ctx.restore()
}
// Pixel-centre sampling keeps the tent, case and garment prints crisp.
// y is the top of the printed area, excluding the square stencil margin.
export function printMimir(pixel,x,y,w,h,ink,accent=ink){
 for(const poly of mimirStencil)for(let j=0;j<h;j++){
  const v=(j+.5)*100/h
  const xs=[]
  for(let a=0,b=poly.length-2;a<poly.length;b=a,a+=2){
   if((poly[a+1]>v)!==(poly[b+1]>v))
    xs.push(poly[a]+(poly[b]-poly[a])*(v-poly[a+1])/(poly[b+1]-poly[a+1]))
  }
  xs.sort((a,b)=>a-b)
  for(let k=0;k<xs.length;k+=2)
   for(let i=Math.ceil(xs[k]*w/100-.5);i<xs[k+1]*w/100-.5;i++)
    pixel(x+i,y+j,poly===sounding?accent:ink)
 }
}
export function labPlate(pixel,word,title,detail,ink,secondary,accent,width=48){
 const w=width===39?24:33
 printMimir(pixel,8+Math.floor((width-w)/2),15,w,34,ink,accent)
 // Five columns keep the M distinct from the H on the older crate stencil.
 if(title==='MIMIR'){
  const letters={M:[17,27,21,17,17],I:[7,2,2,2,7],R:[14,9,14,10,9]}
  let x=58
  for(const c of title){
   const width=c==='M'?5:c==='I'?3:4
   letters[c].forEach((row,y)=>{
    for(let u=0;u<width;u++)if(row&(1<<(width-u-1)))
     for(let i=0;i<2;i++)for(let j=0;j<4;j++)pixel(x+2*u+i,10+4*y+j,ink)
   })
   x+=width*2+5
  }
 }else word(title,11,ink,3,89)
 word(detail,39,secondary,2,89)
}
