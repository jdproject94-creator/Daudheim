// Shared coordinates on the sword plate. Both skulls use this face.
// Near-black under the brow, a cold bounce on the lower rim and a
// two-pixel glint inside the slit. The hood uses the separate spear plate.
export const sockets={left:155,top:124,width:48,height:20}
export function paintSockets(write){
 const palette=[0x0b0c0d,0x101618,0x172724,0x20403e,0x326361,0x568e86,0x95bdb0,0xbdd5c0]
 const light=[0,0,1,4,11,29,85,169]
 const shape=[
  '0000000000000',
  '0000000000000',
  '0000000000110',
  '0011111122110',
  '0112233443210',
  '0123567764310',
  '0123456543210',
  '0112333332110',
  '0011222221100',
  '0001111111000',
  '0000000000000'
 ]
 for(const side of [-1,1]){
  const cx=side<0?164:193
  for(let y=-9;y<=9;y++)for(let x=-9;x<=9;x++){
   const d=Math.hypot(x/9,(y+x*.13)/8)
   if(d>=1)continue
   const tone=Number(shape[y+5]?.[x+6]||0)
   write(cx+side*x,133+y,palette[tone],Math.min(1,(1-d)*4),light[tone])
  }
 }
}
