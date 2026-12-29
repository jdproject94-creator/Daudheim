// Rest-space sculpt for M01's welded body and split render vertices.
// Input and output in metres (+Y up, +Z forward). Always pass the original
// bind positions. Reuse the original joints, weights and painted UVs.
// Columns are jaw width per side, cheek projection, nose depth and chin
// length offsets in mm. Keep face 1 on the male rig as the exact reference.
const variants = [
  [[-3, 0,-1,-2],[0,0,0,0],[-1, 1, 3,1],[-2,-1, 1,2],
   [-2, 3,-2,-1],[2, 2,-3,0],[1,1,-1,1],[0,-1,2,-2]],
  [[-2, 1,-1,-2],[2,0,1,0],[-1,1, 2,1],[-1,-1,0,2],
   [-2, 2,-1,0],[1,3,-2,-1],[1,0,0,1],[0,-1,1,-1]]
]
function smooth(x, lo, hi) {
  const u = Math.max(0, Math.min(1, (x-lo)/(hi-lo)))
  return u*u*(3-2*u)
}
function bell(d, width) {
  const u = d/width
  return Math.exp(-u*u)
}

export function fitPoint(x,y,z,gender=0,face=1) {
  if (gender===0 && face===1) return [x,y,z]
  const [jaw, cheek, bridge, chin] = variants[gender][face]
  const side = Math.sign(x), a = Math.abs(x)*1000, h = y*1000, d = z*1000
  let da=0, dh=0, dd=0
  if (h>1460 && a<160) {
    const front = smooth(d,-10,58), under = bell(h-1555,40)
    const jawBand = smooth(a,0,56)*under*smooth(d,-16,28)
    const malar = bell(a-51,23)*bell(h-1632,22)*front
    const nasal = bell(a,14)*bell(h-1619,22)*smooth(d,88,110)
    const mentum = bell(a,41)*bell(h-1533,34)*front
    da += jaw*jawBand + cheek*malar
    dd += bridge*nasal + cheek*malar*.45
    dh -= chin*mentum
    if (gender) {
      const collar = smooth(h,1460,1493)*(1-smooth(h,1510,1564))
      da -= a*(.114*collar + .036*bell(h-1572,57)) + 3.3*jawBand
      dh += 6.2*mentum
      dd -= d*.102*collar + 3.7*nasal + 3.4*mentum
      dd -= 2.1*bell(h-1674,15)*bell(a-33,28)*front
    }
  }
  if (gender && h<1490) {
    // Narrow the rib cage, shoulders and waist, with a modest increase
    // across the high hip. Maintain the hip, knee and shoulder pivot axes.
    const torso = (1-smooth(a,155,235))*smooth(h,765,905)*(1-smooth(h,1440,1490))
    const hip = bell(h-906,113), waist = bell(h-1116,100), ribs=bell(h-1336,162)
    da += a*torso*(.075*hip-.088*waist-.085*ribs)
    dd += d*torso*(.032*hip-.104*waist-.084*ribs)
    dd += torso*smooth(d,38,111)*bell(h-1317,66)*(17+12*bell(a-84,72))
    dd += 4*torso*bell(h-1120,109)*smooth(-d,32,100)
    const thigh = (1-smooth(a,225,290))*bell(h-801,135)*(1-smooth(h,781,930))
    da += 9*thigh*smooth(a,47,168)
    dd -= 3*thigh*smooth(-d,35,98)
    const lower = smooth(h,29,138)*(1-smooth(h,525,701))
    da -= (a-141-(502-h)*.06)*.067*lower
    dd -= d*.065*lower
    // Contract sleeves about each arm's own centre, fading out above the
    // hand. This keeps the thumb root and grip contact points unchanged.
    const arm = smooth(a,161,237)*smooth(h,906,978)
    const axis = 317 + (1164-h)*(h>1164 ? .505 : .545)
    const depth = 4 + 16*(1-smooth(h,942,1140))
    da -= arm*((a-axis)*.113 + 9*smooth(h,1208,1390))
    dd -= arm*(d-depth)*.14
    dh -= 6*arm*smooth(h,1370,1460)
  }
  return [x+side*da*.001,y+dh*.001,z+dd*.001]
}
