import * as T from './lib/three.module.min.js'

// Unlit sRGB values, decoded with the same approximation as the ice shelf.
export function easternRange(){
 if(typeof Image==='undefined'||typeof document==='undefined')return new T.Texture()
 return new T.TextureLoader().load('jotunheim.webp?v=188')
}

export const jotunGLSL=`
uniform sampler2D giants;
vec3 jotunheim(vec3 sky,vec3 ray,float mist){
 // +X is east, +Z south. Place the notch at the early eclipse bearing.
 // The formation is behind the local spurs and moves less on traversal.
 vec3 line=ray+cameraPosition/34300.;
 if(line.x<.48||line.y<.06)return sky;
 vec2 slope=rangePlane(line.zy/line.x,zoneRange.y,ridgeFoot);
 vec2 uv=(slope-vec2(0.,.012))/vec2(1.90,.715)+vec2(.537,0.);
 if(uv.x<=0.||uv.x>=1.||uv.y>=1.)return sky;
 // Hold each fracture in rock space. The moving cloud layer below is
 // separate, so even the limb of the silhouette stays absolutely still.
 uv=realmPixel(uv,vec2(224.,80.));
 float chips=vapour(uv*vec2(17.,4.6));
 vec4 ridge=textureLod(giants,uv,1.7);
 ridge.rgb=realmPigment(ridge.rgb);
 if(ridge.a<.005)return sky;
 float edge=smoothstep(0.,.107,min(uv.x,1.-uv.x));
 float screen=edge*ridge.a*smoothstep(.055,.115,slope.y);
 // Keep the cool undertone of the stone without tinting the snow twice.
 float luma=dot(ridge.rgb,vec3(.29,.60,.11));
 float scree=clamp(.87*luma+.13*chips,0.,1.);
 float facets=floor(scree*16.+.5)/16.;
 vec3 albedo=mix(ridge.rgb,vec3(luma),.38);
 vec3 slate=mix(vec3(.009,.014,.021),albedo*albedo,.87);
 slate+=vec3(.18,.19,.21)*facets*facets;
 // Eastern backlight at dawn, warmer raking light late in the day.
 float west=max(0.,-solar.x);
 float grazing=amber*(.22+.78*west);
 vec3 key=mix(vec3(.82,.91,1.03),vec3(1.22,.82,.58),grazing);
 float sunlit=(.69+.50*west)*(1.-.47*totality)*(1.-.47*cloud);
 vec3 rock=slate*mix(vec3(.032,.062,.094),sunlit*key,day);
 // Use the same five snow steps and shaded ice palette as the nearer
 // highlands. The baked highlights follow upward-facing ledges, so the
 // steep cuts stay bare, including the split below the brow.
 float height=slope.y*inversesqrt(1.+slope.x*slope.x);
 float bed=smoothstep(.272,.430,height+.090*(chips-.5)+.15*(luma-.36));
 float shelf=smoothstep(.52,.78,luma+.05*(chips-.5));
 float snow=floor(5.*bed*shelf+.5)/5.;
 float exposure=smoothstep(.30,.64,scree);
 vec3 powder=vec3(.152,.199,.247)*(.62+.52*exposure);
 vec3 sunlight=mix(vec3(1.,.96,.88),vec3(1.,.58,.29),amber*.74);
 powder+=vec3(.74,.715,.665)*sunlight*exposure*(.14+.80*west+.52*max(solar.y,0.))*(1.-.73*cloud);
 powder*=mix(vec3(.047,.064,.091),vec3(1.),day);
 powder*=1.-totality*vec3(.35,.29,.21);
 rock=mix(rock,powder,snow*.64);
 rock+=slate*flash*vec3(.50,.58,.66);
 rock=mix(rock,dot(rock,vec3(.24,.67,.09))*vec3(.80,.98,1.1),.58*pale);
 rock*=1.-blod*vec3(.05,.53,.58);
 // Slowly travelling strips of cloud reveal and conceal the lower contours.
 vec2 flow=uv*vec2(1.26,2.03)-vec2(.0018*gust+.0009*t,0.);
 float broad=vapour(flow);
 float tufts=vapour(flow*3.64-vec2(.003*gust,.002*t));
 float band=uv.y-.258-.21*(broad-.5)-.13*(tufts-.5);
 float scud=exp2(-63.*band*band)*smoothstep(.27,.76,.6*broad+.4*tufts);
 float depth=1.-smoothstep(.08,.53,uv.y);
 float veil=.076+.18*cloud+.295*depth+.11*air.x+.22*pale+.24*rainfall;
 vec3 front=mix(haze,sky,.08+.12*cloud);
 rock=mix(rock,front,clamp(veil,0.,.95));
 rock=mix(rock,haze*(1.04+.20*day),scud*(.13+.50*cloud));
 return mix(sky,rock,screen*(1.-.98*mist)*(1.-.51*rainfall));
}
`
