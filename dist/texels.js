// Quantize albedo once, before lighting. Dither stays locked to the skin.
export function reduce(data,w){
 const order=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
 for(let i=0;i<data.length;i+=4){
  const j=i>>2,k=order[(j&3)+4*((j/w|0)&3)]/16
  for(let c=i;c<i+3;c++)data[c]=Math.round(Math.min(31,Math.floor(data[c]*31/255+k))*255/31)
 }
}
// Stabilize the mesh to a fraction of a low-resolution screen pixel, after
// skinning. No temporal displacement and no changes to the depth coordinate.
export function grid(shader){
 shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>', `
 #include <project_vertex>
 if(gl_Position.w>0.32){
  vec2 raster=vec2(210.,210.*projectionMatrix[0].x/projectionMatrix[1].y);
  vec2 p=gl_Position.xy*raster/gl_Position.w;
  gl_Position.xy+=.32*(floor(p+.5)-p)*gl_Position.w/raster;
 }`)
}
