// The panoramic art uses a calibrated angular lens. Its azimuth is the
// real overhead camera bearing, with no independent state or delayed
// rotation. Retain the existing apparent sizes of the four realm plates.
export const skylineHalfAngle=aspect=>Math.min(Math.PI/2,aspect*.90)
export function scenicSkyRay(x,y,aspect,pitch,bearing){
 const theta=x*skylineHalfAngle(aspect),up=y*.95
 const s=Math.sin(pitch),c=Math.cos(pitch),depth=c+up*s,height=up*c-s
 const yaw=theta-bearing
 const n=Math.hypot(depth,height)
 return [Math.sin(yaw)*depth/n,height/n,-Math.cos(yaw)*depth/n]
}
export const scenicSkyGLSL=`
uniform float horizonAspect,horizonPitch;
varying vec2 skylineScreen;
vec3 vistaDirection(vec3 original){
 if(horizonView<.5)return original;
 // One bearing for the world and the distant angular backdrop. The
 // image has no independent response, lag, accumulation or overshoot.
 vec2 east=normalize(vec2(viewMatrix[0].x,viewMatrix[2].x));
 vec2 forward=normalize(-vec2(viewMatrix[0].z,viewMatrix[2].z));
 float s=sin(horizonPitch),c=cos(horizonPitch),up=skylineScreen.y*.95;
 float theta=skylineScreen.x*min(1.5707963,horizonAspect*.90);
 vec2 az=(forward*cos(theta)+east*sin(theta))*(c+up*s);
 return normalize(vec3(az.x,up*c-s,az.y));
}
`
