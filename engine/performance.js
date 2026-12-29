import { ThreePerf } from 'three-perf'
import { configureTextBuilder } from 'troika-three-text'

// The existing Plex font converted to WOFF for Troika. No hosted font services.
export function monitor(renderer) {
 const local = new URL('./perf-font.woff',import.meta.url).href
 configureTextBuilder({defaultFontURL:local, unicodeFontsURL:new URL('./',import.meta.url).href})
 const mount=document.createElement('div')
 mount.dataset.instrument='stats'
 mount.style.cssText='position:fixed;z-index:4000;pointer-events:none;inset:0;'
 document.body.appendChild(mount)
 const original=renderer.render, auto=renderer.info.autoReset
 let perf
 try {
  perf=new ThreePerf({renderer,domElement:mount,showGraph:true,memory:true,anchorX:'left',anchorY:'top',logsPerSecond:5,overClock:false,scale:Math.min(1,innerWidth/490)})
 }catch(error){
  renderer.render=original;renderer.info.autoReset=auto;mount.remove();throw error
 }
 const wrapped=renderer.render
 return {
  begin(){perf.begin()},
  end(){perf.end()},
  show(on){
   perf.visible=perf.enabled=on
   mount.hidden=!on
   renderer.info.autoReset=on?false:auto
   renderer.render=on?wrapped:original
   renderer.info.reset()
  }
 }
}
