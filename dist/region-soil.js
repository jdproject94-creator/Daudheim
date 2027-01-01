import {hostGLSL} from './frozen-host.js'
// Linear albedos mixed before the normal, deposit, flood, ash and lamp passes.
export const regionalSoil=`
 vec4 belts=texture2D(landBelts,p/3456.+.5);
 float exposed=smoothstep(.15,.59,length(topo.xy)+.41*(a-.5)+.19*(b-.5));
 float reach=length(p);
 float wash=way.g;
 float lode=smoothstep(.41,.67,.58*a+.22*b+.20*grit.r);
 float stipple=.42+.65*grain.r+.23*grit.g+.23*bed;
 vec3 flint=mix(vec3(.038,.039,.046),vec3(.19,.194,.20),lode)*stipple;
 float snowBand=smoothstep(700.,1130.,reach+(b-.5)*155.);
 float furrowIce=n(p*vec2(.026,.008)+.013*grain.r);
 float snow=smoothstep(.48,.74,.36*a+.16*grain.r+.23*furrowIce+.24*b+.45*snowBand-.37*exposed-.19*tire);
 vec3 peat=mix(vec3(.027,.024,.019),vec3(.108,.118,.108),lode)*stipple;
 vec3 arctic=mix(mix(peat,flint,exposed),vec3(.48,.55,.59)*(.72+.27*stipple),snow);
 // Wind scours a few exposed ribs down to black peat even at the outpost.
 float scourFrost=smoothstep(.65,.82,.58*a+.42*b)*smoothstep(.22,.56,furrowIce);
 arctic=mix(arctic,peat,.61*scourFrost*snow*(1.-exposed));
 float lee=smoothstep(1020.,1490.,reach);
 vec3 heath=mix(vec3(.058,.044,.035),vec3(.18,.079,.054),lode)*stipple;
 vec3 highland=mix(heath,flint,clamp(.25+.54*lee+.7*exposed,0.,1.));
 highland=mix(highland,vec3(.35,.37,.38),lee*smoothstep(.62,.79,.68*furrowIce+.32*b)*(1.-exposed));
 vec3 fen=mix(vec3(.028,.037,.023),vec3(.088,.118,.041),lode)*stipple;
 fen=mix(fen,vec3(.22,.14,.053)*stipple,smoothstep(.49,.79,a)*lee*.62);
 fen=mix(fen,vec3(.036,.047,.045)*stipple,exposed*.71);
 float plume=smoothstep(730.,1030.,reach);
 float scourLine=n(vec2(p.x*.18+.016*p.y,p.y*.032)+.09*b);
 float salt=smoothstep(.48,.68,scourLine*.39+.28*grain.r+.28*a+.12*b);
 vec3 gravel=mix(vec3(.025,.022,.025),vec3(.109,.045,.026),.69*lode)*stipple;
 vec3 ash=mix(gravel,vec3(.19,.18,.168)*stipple,salt*(.91-.47*plume));
 float fracture=abs(.44*grain.r+.56*grit.g-.51);
 vec3 siltpan=mix(vec3(.085,.047,.027),vec3(.28,.218,.163),.48+.48*b);
 ash=mix(ash,siltpan*stipple*(.58+.42*smoothstep(.003,.037,fracture)),wash);
 ash=mix(ash,vec3(.31,.235,.065)*stipple,smoothstep(.64,.82,lode*.34+.66*scourLine)*lee*.54);
 // Broken pale rims on the sulphur flats.
 float crust=abs(.67*scourLine+.33*b-.57);
 ash=mix(ash,vec3(.43,.343,.167)*stipple,(1.-smoothstep(.01,.045,crust))*wash*.48);
 float host=0.;
 if(p.y< -1170.&&abs(p.x+86.)<234.){
  float edge=1.-length((p+vec2(86.,1320.))/vec2(182.,111.))+.054*sin(p.x*.039+p.y*.018)+.03*cos(p.y*.066-p.x*.04);
  host=smoothstep(-.018,.012,edge);
  float split=abs(.53*a+.33*b+.14*scourLine-.48);
  float veinIce=(1.-smoothstep(.002,.006,split))*.55;
  vec3 ice=mix(vec3(.023,.052,.071),vec3(.115,.24,.267),.42*stipple+veinIce)+vec3(.21,.25,.27)*veinIce;
  arctic=mix(arctic,mix(ice,arctic,smoothstep(.50,.66,furrowIce+.1*(b-.5))),host);
  ${hostGLSL}
 }
 float total=dot(belts,vec4(1.));
 vec3 local=arctic*belts.r+highland*belts.g+ash*belts.b+fen*belts.a;
 float wild=.44+.56*soil;
 ground=ground*(1.-total*wild)+local*wild;
 ground*=1.-.22*tire*total;
 // Ghost sleepers along the abandoned alignment through Hasel yard.
 vec2 rail=p-vec2(-680.,1210.);
 if(abs(rail.x)<4.&&abs(rail.y)<19.){
  float u=abs(rail.x+.07*rail.y+.04*(grain.g-.5));
  float scar=step(.67,fract(rail.y*1.22))*step(u,1.34);
  float iron=1.-smoothstep(.04,.11,abs(u-.72));
  float wear=(1.-smoothstep(8.,18.,abs(rail.y)))*smoothstep(.23,.65,b+.15*bed);
  ground=mix(ground,vec3(.035,.022,.017)*stipple,wear*max(.72*scar,.9*iron));
 }
 water*=1.-clamp(belts.b*.94+belts.r*.68,0.,1.);
`
