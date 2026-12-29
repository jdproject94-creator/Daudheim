// Unit bearing from the valley to Muspelheim in world XZ. North is -Z.
// Use its inverse for fallout, independent of the player's heading.
export const ventX=0,ventZ=1,ventSlope=.343
export const ventAxisGLSL=`vec2(${ventX.toFixed(7)},${ventZ.toFixed(7)})`
export const ashAxisGLSL=`(-${ventAxisGLSL})`
