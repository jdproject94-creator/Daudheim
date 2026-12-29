// Both rifles present the receiver the same way. Their own action clocks
// drive the amount of support, the magazine weight shift and the bolt tug.
import {MathUtils} from './lib/three.module.min.js'
import {EFP,EYE_FOV} from './viewmodel.js'
import {drawRifle} from './rifle-clock.js'
const s=MathUtils.smoothstep
const windowAt=(t,a,b,c,d)=>s(t,a,b)*(1-s(t,c,d))

// The inspection was framed at 62 degrees with the locked handle 51.5 cm
// from the eye. Shorten the braced reach to keep that framing under
// EFP without changing the camera or moving either hand off its socket.
const focalRatio=Math.tan(EYE_FOV*Math.PI/360)/Math.tan(EFP.fov*Math.PI/360)
const inspectionPull=51.5*(1-focalRatio)

export function presentRifle({position:p,rotation:q},time){
  const raise=1-s(time,drawRifle,15.08)
  const look=windowAt(time,14.68,15.56,16.12,16.94)
  const show=windowAt(time,14.69,15.4,18.26,19.29)
  const brace=windowAt(time,16.18,17.12,17.97,18.96)
  p.x-=3.4*show+2.8*look
  p.y+=4.4*show-25*raise
  p.z+=inspectionPull*brace-5.6*show
  q.x+=.038*look-.68*raise
  q.y+=.66*look
  q.z-=.12*show+.18*raise
  return brace
}

export function braceRifle({position:p,rotation:q},brace,rack,sway,magOut,tap,shock=0,settle=0,palmDown=0){
 p.x+=brace*(-1.25-1.38*sway-.55*rack+.36*shock)
 p.y+=brace*(-2.5-.54*sway+.38*tap-.52*shock-.36*rack+.22*settle-4.2*palmDown)
 p.z+=brace*(-4.25+.32*magOut+1.13*rack-.38*shock)
 q.x+=brace*(-.047-.019*sway+.013*tap-.023*rack-.036*shock+.01*settle-.12*palmDown)
 q.y+=brace*(.287+.032*sway-.034*tap-.045*rack)
 q.z+=brace*(-.25-.064*sway-.053*rack+.062*shock+.235*palmDown)
}
