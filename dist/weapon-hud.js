import {cameraFov} from './handling.js'

// Keep the forward ray at the exact viewport centre throughout the raise.
// A powered optic needs more distant terrain, not a narrower world frustum.
export function frameAim(cam,p,fov){
 const reach=p.inMessel?0:p.viewZoom||0
 cam.position.opticZoom=reach
 cam.fov=cameraFov(p,fov)
 cam.far=p.inMessel?420:384+152*reach
 cam.updateProjectionMatrix()
}

// The optical axis projects to -P[2][0] in normalized device coordinates.
export function aimLeft(cam){
 return 50*(1-cam.projectionMatrix.elements[8])
}

// The two cameras have a common centre and aspect, but different FOVs.
export function worldSocket(cam,eye,offset,focal=eye.projectionMatrix.elements[5]){
 const f=focal/cam.projectionMatrix.elements[5]
 offset.x*=f
 offset.y*=f
 return offset
}
