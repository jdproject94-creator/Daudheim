import * as T from './lib/three.module.min.js'

// A low-density textile tile in local cloth space. Shape, seam highlights,
// chipped ridges and soot stay pinned to the garment during every animation.
let cloth
export function canvasWeave(){
 if(cloth)return cloth
 const n=32,data=new Uint8Array(4*n*n)
 let seed=72889
 function rand(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
 const {cos,sin,abs,floor,min,max,PI}=Math
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i/n*PI*2,y=j/n*PI*2
  const warp=sin(x*3+2*cos(y*2))+.7*sin(7*y+sin(x*4)*1.3)+.6*cos(3*x+y*5)
  const weave=cos(y*9+1.7*sin(3*x+sin(y*2)))+.42*cos(x*8+y)
  const edge=weave>.79&&warp>0
  const scuff=rand()>.968
  const fleck=abs(warp)>.93&&rand()<.24
  const value=192+floor(warp*1.4)*21+floor(weave*1.9)*15+floor(rand()*4)*11
  const stain=warp<-.8?1:0
  const d=4*(i+j*n),v=max(73,min(255,value+(edge?16:0)+(scuff?39:0)-(fleck?34:0)))
  data[d]=min(255,v+stain*34);data[d+1]=v;data[d+2]=max(0,v-stain*23);data[d+3]=255
 }
 cloth=new T.DataTexture(data,n,n)
 cloth.wrapS=cloth.wrapT=T.RepeatWrapping;cloth.magFilter=T.NearestFilter
 cloth.minFilter=T.NearestMipmapLinearFilter;cloth.generateMipmaps=true;cloth.needsUpdate=true
 return cloth
}
// Accentuate the silhouette with a cool rim that fades into the same fog
// as the figure. Interior light and the authored faction colours survive.
export function weathered(map=canvasWeave(),gain=1.57){
 const m=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,map})
 m.color.setScalar(gain)
 m.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    float grazing = clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.);
    float sky = smoothstep(-.5,.75,normal.y-.58*normal.x);
    float spec=pow(grazing,1.87)*(.26+min(1.,outgoingLight.g*11.));
    outgoingLight += vec3(.149,.213,.263)*spec*sky;
    // Broken edge light across the weave, with a warmer bounce on the
    // side facing the watch fire. Keep the tint fixed in world space.
    vec3 wn=normalize(normal*mat3(viewMatrix));
    vec3 wp=cameraPosition-vViewPosition*mat3(viewMatrix);
    vec3 toFire=vec3(4.16,1.38,23.27)-wp;
    float atFire=1.-smoothstep(2.08,4.53,length(toFire));
    float edge=smoothstep(-.32,.66,dot(wn,normalize(toFire)));
    float facing=pow(max(0.,dot(wn,vec3(-.63,.69,.33))),2.);
    #ifdef DYED_CLOTH
    // The stepped dye tile already contains the full fabric pattern.
    // Keep grazing highlights off the deep blue folds and trim.
    float chip=.54;
    #else
    float fiber=texture2D(map,vMapUv*2.18).r;
    float chip=smoothstep(.44,.85,fiber);
    #endif
    outgoingLight*=.955+.32*max(0.,normal.y)+.24*chip;
    outgoingLight+=diffuseColor.rgb*(vec3(.091,.111,.14)*(.56+.78*chip)+vec3(.38,.52,.63)*facing);
    outgoingLight+=vec3(.78,.17,.023)*atFire*(diffuseColor.r*(.17+1.7*edge)+edge*pow(grazing,.85)*.24)*(.33+.85*chip);
    outgoingLight+=vec3(.21,.24,.32)*facing*spec*chip;
    #ifdef DYED_CLOTH
    float dye=smoothstep(.029,.081,vColor.b-vColor.r)*(1.-smoothstep(.23,.50,vColor.g));
    outgoingLight*=mix(.90,.74,dye);
    #else
    float salt=texture2D(map,vMapUv*3.13+.28).r;
    outgoingLight*=.52+.36*step(.47,salt)+.22*step(.88,salt)+.05*chip;
    vec3 wear=vec3(.071,.051,.031)*step(.90,salt)*step(.64,chip);
    outgoingLight+=wear*smoothstep(.022,.15,dot(diffuseColor.rgb,vec3(.35)))*(.29+.71*max(0.,normal.y));
    #endif
    outgoingLight+=vec3(.24,.047,.006)*atFire*step(.46,wn.x)*(.13+.32*chip)*smoothstep(-.37,.46,wn.x-wn.z);
    #include <opaque_fragment>`)
 }
 return m
}
export function ClothUV(xyz){
 const uv=[]
 for(let i=0;i<xyz.length;i+=3){
  const x=xyz[i],y=xyz[i+1],z=xyz[i+2]
  uv.push((x-.71*z+.21*y)*1.42,(y-.145*x+.47*z)*1.48)
 }
 return new T.Float32BufferAttribute(uv,2)
}

// Rain mantle cut from two overlapping panels with a split at the breast.
// The front clears the rifle. The irregular hem hangs lower on the pack.
const materials=new Map()
export function mantle(joint,dye,variant=0,offset=0){
 const col=new T.Color(dye)
 const key=dye+'-'+variant
 if(!materials.has(key)){
  const pos=[],rgb=[],ix=[],tint=new T.Color()
  const rows=[
   [.605,.131,.154,.015,.16,.41],[.643,.154,.164,.024,.13,.86],
   [.622,.169,.176,.017,.17,1.37],[.571,.234,.20,-.005,.226,.88],
   [.525,.305,.235,-.025,.29,1.14],[.46,.351,.277,-.025,.42,.74],
   [.448,.357,.279,-.024,.46,1.18],[.431,.356,.274,-.024,.48,.33]
  ]
  const count=44,{sin,cos,abs,max,min,PI}=Math
  for(let j=0;j<rows.length;j++){
   const [h,w,d,z,gap,f]=rows[j]
   for(let i=0;i<=count;i++){
    const edge=i===0||i===count
    const gapAngle=gap+(variant===4?.122:0)
    const a=gapAngle+(2*PI-2*gapAngle)*i/count,c=cos(a),s=sin(a)
    const fold=.56*sin(7*a+.63*j)+.52*sin(a*11+variant+.27*j)
    const ripple=(.006+.0017*j)*fold
    const torn=(j>=5?1:.07)*(.012*sin(i*3.18+1)+.021*sin(i*8+variant)+(i%5===1?-.049:0)+(i%7===3?-.055:0))
    const drop=(1-c)*max(0,j-3)*.025+abs(s)*.016
    const y=h-drop+torn+sin(i*2+j)*.003
    pos.push(s*(w+ripple),y,z+c*(d+ripple)-max(0,-c)*.036)
    const shade=f*(.87+.33*fold+.13*sin(15*i+variant))*(edge?1.17:1)
    tint.copy(col).multiplyScalar(shade)
    if(j===6&&i%5!==2)tint.lerp(new T.Color(0xb0b095),.13)
    if(j===4&&edge)tint.setHex(0xdf8d39)
    rgb.push(tint.r,tint.g,tint.b)
    const k=i+j*(count+1)
    if(i&&j)ix.push(k-1,k,k-2-count,k,k-count-1,k-2-count)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('uv',ClothUV(pos));g.setIndex(ix);g.computeVertexNormals()
  const m=weathered();m.side=T.DoubleSide
  materials.set(key,new T.Mesh(g,m))
 }
 const cape=materials.get(key).clone()
 cape.position.y=offset;cape.name='Rain mantle';joint.add(cape)
}
