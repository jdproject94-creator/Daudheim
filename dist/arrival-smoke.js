import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'

// Five slices share one draw and one small repeating noise map. The
// brightest ash is on the upper folds, with a dense, cool core at chest height.
export function arrivalSmoke(){
 const seed=rng(28741),size=64
 const grain=new T.DataTexture(Uint8Array.from({length:size*size},()=>seed()*256),size,size,T.RedFormat)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.minFilter=grain.magFilter=T.LinearFilter
 grain.needsUpdate=true
 const positions=[],indices=[]
 for(const depth of [-.86,-.39,.06,.51,.96]){
  const i=positions.length/3
  positions.push(-2.6,-.42,depth,2.6,-.42,depth,2.6,4.48,depth,-2.6,4.48,depth)
  indices.push(i,i+1,i+2,i,i+2,i+3)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setIndex(indices)
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,fog:true,
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),grain:{value:grain},age:{value:0},variation:{value:0}},
  vertexShader:`
  varying vec3 p;
  #include <fog_pars_vertex>
  void main(){
   p=position;
   vec4 mvPosition=modelViewMatrix*vec4(0.,0.,0.,1.);
   // Keep the column vertical as the observer passes around it.
   vec3 up=viewMatrix[1].xyz;
   vec3 right=normalize(vec3(up.y,-up.x,0.));
   mvPosition.xyz+=right*p.x+up*p.y+cross(right,up)*p.z;
   gl_Position=projectionMatrix*mvPosition;
   #include <fog_vertex>
  }`,
  fragmentShader:`
  uniform float age,variation;
  uniform sampler2D grain;
  varying vec3 p;
  #include <fog_pars_fragment>
  float noise(vec2 st){return texture2D(grain,st/64.).r;}
  void main(){
   float t=age;
   vec2 q=floor(p.xy*42.)/42.;
   float billow=smoothstep(.0,1.12,t);
   float lift=smoothstep(1.52,3.6,t);
   float h=q.y-.84*lift;
   vec2 flow=q+vec2(variation+1.26*p.z-.13*t,-.64*t+.4*p.z);
   float curl=noise(flow*1.75)-.5;
   vec2 eddy=flow+vec2(.32*curl,.24*noise(flow.yx*1.47));
   float ash=.51*noise(eddy*3.3)+.31*noise(eddy*7.1-.47*t)+.18*noise(eddy*15.8);
   float x=q.x-.16*lift*q.y+.44*curl;
   float width=.32+.89*billow+.27*lift;
   vec2 body=vec2(x/width,(h-.32-.86*billow)/(.42+1.16*billow));
   vec2 foot=vec2(q.x/(width*1.52),(q.y-.19)/.54);
   float rim=min(length(body),length(foot)+.18+.76*lift)+.23*abs(p.z);
   float density=1.-rim+.91*(ash-.46)+.29*curl;
   float fade=smoothstep(.0,.65,t)*(1.-smoothstep(2.12,3.6,t));
   float a=smoothstep(-.22,.51,density-.53*lift)*fade;
   a*=smoothstep(-.23,.09,q.y)*(1.-smoothstep(2.12,2.58,abs(q.x)));
   float light=clamp(.65*ash+.24*rim+.12*q.y-.39+.12*curl,.0,1.);
   vec3 c=mix(vec3(.003,.0035,.004),vec3(.116,.122,.127),light*light);
   gl_FragColor=vec4(c,a*.96);
   #include <colorspace_fragment>
   #include <fog_fragment>
  }`})
 const mesh=new T.Mesh(geo,mat)
 mesh.name='Charcoal haze'
 mesh.visible=false
 mesh.renderOrder=2
 return mesh
}
