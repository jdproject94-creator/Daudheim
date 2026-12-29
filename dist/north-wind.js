// World north is -Z. The cold air drains south with a slight eastward
// drift. Use the same unit vector for transport and shader deformation.
export const northZ=1/Math.hypot(1,.12),northX=.12*northZ
export const northAxisGLSL=`vec2(${northX.toFixed(7)},${northZ.toFixed(7)})`
export const gustSpeed=(time,wind)=>wind*(3.8+.72*Math.sin(time*.68)+.33*Math.cos(time*1.7))
