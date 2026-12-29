// Undulating mineral bands in object space. Filter subpixel strata.
float lamination(vec3 p) {
 float layer=18.0*p.y+1.35*sin(4.0*p.x+sin(p.z*2.2))+0.7*p.z;
 return sin(layer)*(1.0-smoothstep(0.5,3.0,fwidth(layer)));
}
#pragma glslify: export(lamination)
