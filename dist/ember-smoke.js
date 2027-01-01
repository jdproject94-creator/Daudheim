import {s} from './hand-motion.js'
import * as T from './lib/three.module.min.js'
// A single view-facing plume. Advect two strands through the same
// repeating, filtered noise field. Coverage falls to zero along every edge.
export function emberSmoke(parent){
 const size=64,data=new Uint8Array(size*size)
 let seed=3881
 for(let i=0;i<data.length;i++)data[i]=(seed=Math.imul(seed,1664525)+1013904223)>>>24
 const noise=new T.DataTexture(data,size,size,T.RedFormat)
 noise.wrapS=noise.wrapT=T.RepeatWrapping
 noise.magFilter=noise.minFilter=T.LinearFilter;noise.needsUpdate=true
 const uniforms={grain:{value:noise},age:{value:0},strength:{value:0},rise:{value:0}}
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
  vertexShader:`varying vec2 tex;
  void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 tex;
  uniform sampler2D grain;
  uniform float age,strength,rise;
  void main(){
   // Sample in plume space so the pixel grid travels with the ember.
   vec2 uv=(floor(tex*vec2(112.,92.))+.5)/vec2(112.,92.);
   float y=uv.y;
   vec2 flow=vec2(uv.x*.1,y*.22-age*.095);
   float n=texture2D(grain,flow).r-.5;
   float t=age*1.7-y*6.;
   float x=uv.x-.74+y*(.42+.19*sin(t)+.063*sin(2.8*t)+.06*n);
   float w=.009+.066*y;
   float a=x/w,b=(x+.075*y*cos(t*1.4))/w;
   float fog=exp(-a*a*.64)*.62+exp(-b*b*1.4)*.38;
   float alpha=fog*strength*(1.+n*.56)*smoothstep(.0,.046,y)*(1.-smoothstep(.18,1.,y))*smoothstep(0.,.13,uv.x);
   alpha*=1.-smoothstep(rise-.17,rise,y);
   gl_FragColor=vec4(.69,.71,.68,alpha);
   #include <colorspace_fragment>
  }`})
 const plume=new T.Mesh(new T.PlaneGeometry(11,9),mat)
 plume.name='Ember • drifting smoke';plume.renderOrder=8;parent.add(plume)
 return (stick,coal,age,ads)=>{
  plume.position.copy(coal.position).applyQuaternion(stick.quaternion).add(stick.position)
  plume.position.x-=2.64;plume.position.y+=4.5
  // The cap closes a quarter second after ignition. Let the first
  // thread rise from the coal once the lighter is moving away.
  plume.visible=age>.45
  uniforms.rise.value=1.17*s(.45,2.1,age)
  uniforms.age.value=age
  uniforms.strength.value=(.23+.10*Math.cos(age*2))*(1-.83*ads)*s(.45,1.48,age)
 }
}
