#pragma glslify: lamination = require('./lamination.glsl')
varying vec3 shalePoint;
uniform float weathering;
void main() {
 float band=lamination(shalePoint);
 csm_DiffuseColor.rgb*=1.0+weathering*(vec3(0.16,0.13,0.10)*band-0.04);
}
