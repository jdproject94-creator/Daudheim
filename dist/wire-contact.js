// Signed distance along the strand and time on the swept step.
// Live boots have a small contact radius. A skipped journey uses the
// crossing itself so standing still beside the wire cannot fire it.
export function sweepWire(line,from,to,radius=0){
 const {axial,fixed,centre,half}=line
 const a=(axial?from.x:from.z)-fixed,u=(axial?to.x:to.z)-fixed
 if(!radius&&(Math.abs(a)<1e-8||a*u>1e-8))return
 const t=a===u?1:Math.min(1,Math.max(0,a/(a-u)))
 if(Math.abs(a+(u-a)*t)>radius+1e-8)return
 const b=(axial?from.z:from.x)-centre,v=(axial?to.z:to.x)-centre
 const along=b+(v-b)*t
 if(Math.abs(along)>half+.12)return
 return {t,sign:u>=a?1:-1,x:axial?fixed:centre+along,z:axial?centre+along:fixed}
}
