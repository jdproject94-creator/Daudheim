import * as T from './lib/three.module.min.js'
import {rupture} from './eclipse.js'
import {ease} from './sector.js'
const {sin,cos,max}=Math

// Light is mixed in linear space. A change of weather filters the current
// sun, nightKey and horizon, so the same front looks different at each hour.
export function daylight(U,sun,hemi){
 const colors=[0x293442,0x475769,0x858984,0xa1a6a4,0xb68368,0x60535b,
   0x687277,0x636c70,0x525e67,0x2b333d,
   0xffedd2,0xecba84,0xfb9057,0xadc5df,0xbdcfe1,0xb5c0ca,0xb8947b,
   0x91a1bb,0x424958,0x7b7266,0x6c7e8c,0x615d5c].map(x=>new T.Color(x))
 const [night,blue,dawn,day,ember,after,overcast,ash,squall,nightRain,
    solar,straw,sunset,nightKey,clear,pewter,smoke,steel,basalt,earth,wet,dry]=colors
 const hot=new T.Color(),clouds=new T.Color(),key=new T.Vector3()
 const twilight=new T.Color(0x788d9a),vault=new T.Color(0xa8c4dc),rimLight=new T.Color(0xffebca)
 const rime=new T.Color(0xc0d9e9),iceMist=new T.Color(0x97adb9),frost=new T.Color(0x526873)
 const bruise=new T.Color(0x4c343c),pitch=new T.Color(0x241a28)
 const oxide=new T.Color(0xa36c68),wine=new T.Color(0x4e303b),bone=new T.Color(0xf7f8fa)
 U.rupture={value:new T.Vector4()}
 U.riftAxis={value:new T.Vector3()}
 const firelight=new T.Color(0xff551b)
 U.skyKey={value:sun.position.clone().normalize()}
 U.totality={value:0};U.aurora={value:0}
 U.pale={value:0};U.blod={value:0};U.stain={value:0}
 const haze=U.haze.value
 const air=U.air={value:new T.Vector3()}
 U.evening={value:0};U.wetness={value:0};U.gust={value:0};U.boltAzimuth={value:0}
 U.ashGust={value:0}
 let last=-1,flow=0,brightness=0
 return function update(t,flash,climate){
  const {a,light,cloud,warm,evening,wind,storm,damp,rain,pale=0,blod=0,stain=0}=climate
  U.pale.value=pale;U.blod.value=blod;U.stain.value=stain
  const strike=blod*ease(.01,.94,flash)
  const altitude=sin(a),east=cos(a),fall=climate.ash
  const low=ease(-.19,.13,altitude)*(1-ease(.05,.52,altitude))
  const dusk=evening*low,cover=ease(.36,.98,cloud)
  // Share the umbra weight with the sky. At low sun the dusk gradient
  // already supplies most of the effect. Dense fronts scatter the rim.
  rupture(climate.hornLeft,U.rupture.value)
  const {x:dark,z:fire}=U.rupture.value
  const umbra=U.totality.value=ease(.025,.46,altitude)*(1-.93*cover)*(1-.54*fall)
  const dt=t-last
  // Integrate only the ash contribution so changes in weather never
  // rotate the entire accumulated cloud offset around the map origin.
  const reset=dt<0||dt>1||last<0,step=dt*(.41+1.6*wind)
  flow=reset?t:flow+step
  U.ashGust.value=reset?t*fall:U.ashGust.value+step*fall
  if(blod>.35&&climate.sheetAngle!=null)U.boltAzimuth.value=climate.sheetAngle
  else if(flash>brightness&&flash>.55)U.boltAzimuth.value=t*1.61%6.283
  brightness=flash;last=t
  U.gust.value=flow
  air.value.set(fall,0,storm)
  U.wetness.value=max(rain,damp)
  U.evening.value=evening
  // Blue-grey predawn, silvered days, copper sunsets and violet afterglow.
  hot.copy(dawn).lerp(ember,evening)
  clouds.copy(blue).lerp(after,evening)
  haze.copy(night).lerp(clouds,warm).lerp(day,light*(1-.67*warm))
      .lerp(hot,low*.73)
  clouds.copy(nightRain).lerp(overcast,light)
  haze.lerp(clouds,.67*cover).lerp(squall,storm*.36*light)
  clouds.copy(night).lerp(ash,light)
  haze.lerp(clouds,.45*fall)
  haze.lerp(twilight,.52*umbra)
  clouds.copy(night).lerp(iceMist,light)
  haze.lerp(clouds,.81*pale)
  clouds.copy(pitch).lerp(bruise,light)
  haze.lerp(clouds,.968*blod)
  if(flash>0)haze.addScalar(flash*(.118-.094*blod))

  // The disc moves east to west. Keep the nightKey on a separate, northern
  // arc and blend the two sources over twilight instead of flipping the key.
  const direct=ease(-.135,.12,altitude)
  // Raise the eclipse over both passes before the sun becomes the key.
  const lift=ease(-.21,-.065,altitude)*.34*(1-max(0,altitude))
  U.solar.value.set(east,altitude*.62932+lift,altitude*.77715).normalize()
  U.pearl.value.set(-.72*east,.25-.59*altitude,-.87).normalize()
  U.riftAxis.value.copy(U.solar.value).lerp(U.pearl.value,1-ease(-.23,-.09,altitude)).normalize()
  key.copy(U.solar.value);key.y=max(.105,key.y)
  U.skyKey.value.copy(U.pearl.value).lerp(key,direct).normalize()
  sun.position.copy(sun.target.position).addScaledVector(U.skyKey.value,15)
  hot.copy(solar).lerp(straw,low).lerp(sunset,dusk*.80).lerp(pewter,.81*cover)
  sun.color.copy(nightKey).lerp(hot,direct).lerp(pewter,.24*fall).lerp(rimLight,.57*umbra)
     .lerp(rime,pale*direct*.82).lerp(oxide,blod*.33).lerp(bone,strike)
  hemi.color.copy(steel).lerp(clear,light).lerp(pewter,.35*fall)
     .lerp(wet,storm*.39).lerp(smoke,.36*dusk).lerp(vault,.68*umbra)
     .lerp(rime,pale*light*.58).lerp(oxide,blod*.22).lerp(bone,strike*.87)
  hemi.groundColor.copy(basalt).lerp(earth,light).lerp(dry,.58*cover)
     .lerp(frost,pale*light*.78).lerp(wine,.28*blod)
  // The remaining limb casts a narrow, weaker key. Retain diffuse fill for
  // eyes adapted to the eclipse, especially underneath the tree canopy.
  const keyDay=(2.39-.47*warm)*(1-.69*cloud)*(1-.46*umbra)
  sun.intensity=(.76+.28*warm)*(1-.44*cover)*(1-direct)+direct*keyDay*(1-.2*blod)+flash*(2.12-.7*blod)
  hemi.intensity=.46+light*(1.04+.12*cloud)*(1-.29*warm)+.18*warm+(1.05-.62*blod)*flash-.075*umbra
  hemi.intensity*=1-.21*blod
  // Filter the key, fill, ground bounce and horizon together in linear
  // space. Leave the eclipse, warm lamps and Blodrain's red front legible.
  if(climate.reach){
   const {n,e,s,w}=climate.reach
   const k=(1-.88*blod)*(1-.52*storm)
   hot.setRGB(1+k*(-.19*n-.05*e+.12*s-.06*w),
    1+k*(.018*n-.11*s+.022*w),1+k*(.15*n+.04*e-.24*s-.091*w))
   haze.multiply(hot)
   hemi.color.multiply(hot)
   sun.color.multiply(clouds.setRGB(1,1,1).lerp(hot,.58))
   hemi.groundColor.multiply(hot)
   hemi.intensity*=1+k*(.069*n-.055*s-.048*w)
   sun.intensity*=1-k*(.047*n+.086*s+.04*w)
  }
  if(dark+fire>0){
   haze.multiplyScalar(1-.8*dark).lerp(firelight,.008*dark+.225*fire)
   sun.color.lerp(firelight,fire)
   sun.intensity=sun.intensity*(1-.76*dark)+fire*(1.36+.13*sin(t*2.9)+.1*sin(t*5.2))
   hemi.color.lerp(firelight,.84*fire)
   hemi.intensity=hemi.intensity*(1-.66*dark)+.84*fire
  }
  const glow=U.aurora.value=(1-dark)*(.63+.21*sin(t*.074)+.14*sin(t*.157))*(1-light)*(1-.88*cloud)*(1-blod)
  hemi.color.g+=glow*.089;hemi.color.b+=glow*.056;hemi.intensity+=.15*glow
 }
}
