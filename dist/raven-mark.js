// Displayed raven. Positive polygons in the game's 100-unit stencil space.
const curve=(x,y,u,v,a,b)=>Array.from({length:16},(_,i)=>{const t=(i+1)/16,s=1-t;return [s*s*x+2*s*t*u+t*t*a,s*s*y+2*s*t*v+t*t*b].map(z=>+z.toFixed(2))}).flat()
const wing=[3,6, ...curve(3,6,16,25,32,31),38,48,32,70,...curve(32,70,19,68,9,57),27,57,...curve(27,57,8,52,4,36),28,45,...curve(28,45,2,32,3,6)]
const head=[38,33,43,21,37,22,46,9,59,9,64,14,73,17,76,23,58,22,56,27,62,33,56,51,50,63,44,51,38,33,48,13,51,18,56,18,59,15,48,13,38,33]
// The doubled edge to the eye closes a negative space under even-odd fill.
// Center the three approved 08C contours in the shared 100-unit square.
export const ravenStencil=[wing,wing.map((v,i)=>i%2?v:100-v),head].map(p=>
 p.map((v,i)=>i%2?+(v+12).toFixed(2):v))
const small=[
  "................",
  "................",
  "#..............#",
  "##.....###....##",
  "###...##.###.###",
  "####..###...####",
  ".####.####.####.",
  "..###.####.###..",
  "##..##.##.##..##",
  ".#####.##.#####.",
  ".#####.##.#####.",
  ".####..##..####.",
  "..###......###..",
  "....#......#....",
  "................",
  "................"
]
export function drawRaven(ctx,ink,x=0,y=0,size=100){
 ctx.save();ctx.translate(x,y);ctx.scale(size/100,size/100)
 for(const p of ravenStencil){
  ctx.beginPath();ctx.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1])
  ctx.closePath();ctx.fillStyle=ink;ctx.fill('evenodd')
 }
 ctx.restore()
}

// Tiny contact badges need a full pixel of clearance around the eye.
export const ravenIcon='<path fill="currentColor" stroke="none" transform="scale(6.25)" d="'+
 small.map((row,y)=>[...row.matchAll(/#+/g)].map(m=>'M'+m.index+' '+y+'h'+m[0].length+'v1H'+m.index+'Z').join('')).join('')+'"/>'
