// Only physical melee contacts call this. The arc follows the player's yaw,
// independent of camera shake, weapon sway and the incoming attack's height.
export function intercept(p,m,sound){
 if(!p.swordBlocking||p.swordGuard<.8||p.gun!=='knife'||p.gear.knife!=='zweihander'||
    p.blade||p.tool||p.consume||p.skin||p.delay>0||p.scene||p.fall)return false
 const dx=m.x-p.x,dz=m.z-p.z,d=Math.hypot(dx,dz)
 if(!d||-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz<d*.5)return false
 const cost=Math.max(12,Math.ceil((m.damage||20)*.6))
 if(p.st<cost){
  p.swordBlocking=false
  return false
 }
 p.st-=cost;p.rest=Math.max(p.rest||0,.6)
 p.swordKick=1;p.shake=Math.max(p.shake||0,.023)
 sound.stab(true)
 return true
}
