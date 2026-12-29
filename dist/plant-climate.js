// Root-space weathering is independent of the camera. Keep the same tints
// on both painted projections of a bough, right down to the Atlas UV seam.
import {biomeTexture} from './biome-texture.js'
export const regionWind=`
  vec2 downwind=vec2(1.,.41)*(1.-dot(stand,vec4(1.)))
     +stand.r*vec2(.12,.99)+stand.g*vec2(-.95,.31)
     +stand.b*vec2(0.,-1.)+stand.a*vec2(.95,-.31);
`
export function plantClimate(shader,part){
 shader.uniforms.forestBelts={value:biomeTexture()}
 const vary='varying vec4 grove; varying float reach;\n'
 shader.vertexShader=vary+'uniform sampler2D forestBelts;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  vec4 stand=vec4(0.);
  reach=0.;
  #ifdef USE_INSTANCING
   vec2 siteXZ=instanceMatrix[3].xz;
   stand=texture2D(forestBelts,siteXZ/3456.+.5);
   reach=length(siteXZ);
  #endif
  grove=stand;
 `)
 if(!shader.fragmentShader.includes('#include <map_fragment>'))return
 const bark=part==='wood',herb=part==='ground'
 const color=bark?`
  vec3 barkTone=vec3(.79,.94,1.12)*tone;
  pigment=mix(pigment,barkTone+vec3(.21,.24,.26)*frost*.34,grove.r);
  pigment=mix(pigment,tone*vec3(.98,.96,.94),grove.g);
  pigment=mix(pigment,vec3(.41,.39,.38)*tone+vec3(.071,.063,.056)*chips*scorch,grove.b);
  // Read the original cambium marks at a second grain size and stretch
  // the wet moss into vertical runs. Wrap within a single bark column.
  if(grove.a+grove.r>.03){
   vec2 seam=vec2(vMapUv.x*6.,vMapUv.y);
   float stripe=fract(seam.x*3.0);
   float tuft=texture2D(map,vec2((floor(seam.x)+.02+.96*stripe)/6.,seam.y*.57)).g;
   float wet=smoothstep(.042,.127,.57*tuft+.43*tone);
   float lichen=smoothstep(.071,.137,tuft+.027*chips);
   pigment=mix(pigment,vec3(.25,.30,.25),grove.r*lichen*.42);
   vec3 velvet=mix(pigment*vec3(.64,.81,.77),vec3(.072,.111,.033),wet*.79);
   pigment=mix(pigment,velvet,grove.a);
  }
 `:`
  // Broken highlights on the original needle print, dark gaps between sprays.
  vec3 winter=vec3(.36,.54,.64)*tone+vec3(.34,.41,.45)*frost;
  vec3 heath=vec3(1.32,.75,.55)*tone;
  vec3 soot=vec3(1.,.87,.72)*tone*(.52+.57*chips);
  vec3 orchard=vec3(.63,1.11,.52)*tone;
  pigment=mix(pigment,winter,grove.r);
  pigment=mix(pigment,heath,grove.g);
  pigment=mix(pigment,soot,grove.b);
  pigment=mix(pigment,orchard,grove.a);
 `
 // Colour the print BEFORE the lamp, weather and instance shadows. Leave
 // the original pigment completely untouched inside the river.
 shader.fragmentShader=vary+shader.fragmentShader.replace('#include <map_fragment>',`
  #ifdef USE_MAP
   vec4 dye=texture2D(map,vMapUv);
   if(dot(grove,vec4(1.))>.001){
    vec3 pigment=dye.rgb;
    float tone=dot(pigment,vec3(.42,.46,.12));
    float chips=smoothstep(.05,.17,tone);
    float scorch=smoothstep(675.,895.,reach);
    float frost=smoothstep(.043,.16,tone)*(.43+.57*smoothstep(637.,940.,reach));
    ${color}
    ${herb?'pigment*=1.-.45*grove.r;':''}
    dye.rgb=pigment;
   }
   diffuseColor*=dye;
  #endif
 `)
}
