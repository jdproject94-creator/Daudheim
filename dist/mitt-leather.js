// Two 32 px islands in the unused upper left of each uniform sheet.
// Shared swatches keep the palm, index and thumb in the same leather.
// A second wrap carries two painted creases around the joined fingers.
export function paintMitts(a){
 const palette=[0x363637,0x414140,0x343438,0x484744,0x39393a,0x292a2c]
 for(let j=0;j<32;j++)for(let i=0;i<32;i++){
  const r=(i*71+j*13+(j^i*53)*17)%61
  a.pixel(i,j,palette[(r>>2)%6])
 }
 for(const j of [0,14,21,29]){
  a.rect(0,j,32,1,0x1b1c20);a.rect(0,j+1,32,1,0x525354)
  for(let i=1;i<31;i+=3)a.pixel(i,j,0x716857)
 }
 for(const x of [2,8,15,22,28]){
  a.line(x,3,x+1,11,0x252728);a.line(x+1,4,x+2,9,0x595752)
 }
 for(let y=0;y<32;y++)for(let x=32;x<64;x++){
  const lane=(x-33+30)%10,grain=(x*719+y*47+x*y*13)%23
  const crease=y%10===5
  let color=palette[grain%6]
  if(lane===0)color=grain>7?0x161819:0x242423
  else if(lane===1||lane===9)color=grain<17?0x5a5750:0x494740
  else if(crease)color=grain>5?0x222324:0x3a3730
  else if(y%10===6||grain===17)color=0x5a5650
  else if(y%10>6&&y%10<9)color=grain<16?0x2f3131:0x404340
  a.pixel(x,y,color)
 }
}

// One continuous panel from the little finger to the middle finger.
// The two centre samples let softer poses follow the ring-finger chain.
export const section=[[-1,-.51],[-.76,-1],[0,-1],[.76,-1],[1,-.51],[1,.51],[.76,1],[0,1],[-.76,1],[-1,.51]]
export function panelUV(u,t){return [48+14.5*u,1+29*t]}
