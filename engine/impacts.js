import {Sprite,SpriteMaterial,PositionalAudio} from 'three'

// Optional playback for assets prepared with tools/openvfx.mjs. Accept decoded,
// caller-owned textures and optional WAV bytes. The caller controls all file I/O,
// listener placement, audio unlock and the game clock. No effect is auto-played.
export async function createImpactPool({scene,texture,clip,listener,wav,capacity=12}){
 const {columns,rows,frames,fps}=clip
 if(![columns,rows,frames,capacity].every(n=>Number.isSafeInteger(n)&&n>0)||
    frames>columns*rows||capacity>128||!(fps>0&&fps<=240)||!texture?.isTexture)
   throw Error('Invalid local sprite atlas')
 if(wav&&(!listener||!(wav instanceof ArrayBuffer)))throw Error('Pass a Three.AudioListener and a WAV ArrayBuffer')
 const buffer=wav?await listener.context.decodeAudioData(wav.slice(0)):null
 const voices=[]
 let next=0,closed=false
 const ratio=(clip.width/columns)/(clip.height/rows)
 if(!Number.isFinite(ratio)||ratio<=0)throw Error('Invalid frame dimensions')
 for(let i=0;i<capacity;i++){
  const map=texture.clone()
  map.repeat.set(1/columns,1/rows)
  const sprite=new Sprite(new SpriteMaterial({map,depthWrite:false,transparent:true,toneMapped:false}))
  sprite.visible=false;scene.add(sprite)
  const audio=buffer?new PositionalAudio(listener):null
  if(audio){
   audio.setBuffer(buffer);audio.setRefDistance(1.4);audio.setMaxDistance(45)
   scene.add(audio)
  }
  voices.push({sprite,audio,map,age:0,last:-1})
 }
 function frame(v,i){
  if(i===v.last)return
  v.last=i
  const row=Math.floor(i/columns)
  v.map.offset.set((i%columns)/columns,(v.map.flipY?rows-1-row:row)/rows)
 }
 function play(at,{height=1,volume=1,roll=0}={}){
  if(closed||!(height>0&&Number.isFinite(height)))return
  const v=voices[next++%capacity]
  v.age=0;v.sprite.position.copy(at);v.sprite.scale.set(height*ratio,height,1)
  v.sprite.material.rotation=roll;v.sprite.visible=true;frame(v,0)
  if(v.audio){
   if(v.audio.isPlaying)v.audio.stop()
   v.audio.position.copy(at)
   v.audio.setVolume(Math.max(0,Math.min(volume,1)))
   if(volume>0){v.audio.play();v.audio.updateMatrixWorld(true)}
  }
 }
 function update(dt){
  if(closed||!Number.isFinite(dt)||dt<=0)return
  for(const v of voices)if(v.sprite.visible){
   v.age+=dt
   const i=Math.floor(v.age*fps)
   if(i>=frames)v.sprite.visible=false
   else frame(v,i)
  }
 }
 function dispose(){
  if(closed)return
  closed=true
  for(const {sprite,map,audio} of voices){
   sprite.removeFromParent();sprite.material.dispose();map.dispose()
   if(audio){if(audio.isPlaying)audio.stop();audio.disconnect();audio.gain.disconnect();audio.removeFromParent()}
  }
  voices.length=0
 }
 return {play,update,dispose}
}
