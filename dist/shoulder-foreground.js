// View-space, colour-only relief around the operative in the close camera.
// Negative depth is behind the character and never clears. The narrow
// vertical oval feathers in quickly between the camera and the body, then
// stops at nearby cover instead of punching a hole through entire scenery.
export const shoulderForegroundGLSL=`
 float shoulderForeground(vec3 offset){
   vec2 ellipse=offset.xy/vec2(.78,1.08);
   return .94*(1.-smoothstep(.55,1.25,length(ellipse)))*
     smoothstep(.04,.36,offset.z)*(1.-smoothstep(2.1,4.,offset.z));
 }
`
