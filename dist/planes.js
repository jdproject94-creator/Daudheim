import * as T from './lib/three.module.min.js'

// Cut across the corners of a prism, taper top and bottom and skew the
// ridge. Smaller forms use an eight-triangle diamond instead of a sphere.
function indexed(coords,faces){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 g.setIndex(faces);g.computeVertexNormals()
 return g
}
export const chip=indexed([0,1,0, 1,.07,0, 0,-.04,1, -1,.04,0, 0,0,-1, 0,-1,0],
 [0,2,1,0,3,2,0,4,3,0,1,4,5,1,2,5,2,3,5,3,4,5,4,1])
export const block=indexed([
 -.69,.86,-.67, .58,1,-.58, .73,.73,.74, -.65,.8,.77,
 -.86,-.58,-.78,.82,-.63,-.79,.69,-.85,.46,-.72,-.88,.52,
 -1,.16,-.08, 1,.086,0,0,.02,1,0,-.06,-1],
 [0,3,2,0,2,1,4,5,6,4,6,7, 0,8,3,8,7,3,8,4,7,0,4,8,
  1,2,9,9,2,6,9,6,5,1,9,5, 2,3,10,3,7,10,7,6,10,6,2,10,
  0,1,11,1,5,11,5,4,11,4,0,11])
export const spike=indexed([0,1,0, .94,-1,.55,-.94,-1,.55,0,-1,-1],[0,2,1,0,3,2,0,1,3,1,2,3])
export const limb=new T.CylinderGeometry(.65,1,1,4,1,true)
export const bone=new T.CylinderGeometry(1,1,1,4,1,true)
