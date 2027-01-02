import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mistShader} from '../dist/wind-field.js'
const s=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t
function integrate(surface,down,parallel,roof=0){
 const legacy=Math.min(52,surface),overhead=parallel?s(.32,.65,down):0
 const window=Math.min(surface,4/Math.max(.18,down)),reach=mix(legacy,surface,overhead)
 let start=overhead*(surface-window),sum=0
 for(let i=1;i<=16;i++){
  const end=mix(Math.min(legacy,i*(.63+.164*i)),surface-window+window*i/16,overhead)
  const d=(start+end)*.5,y=(surface-d)*down+roof,h=y/(.72+1.46*.6)
  sum+=.6*s(-.33,.1,y)*(1-s(.12,1.24,h))*(end-start)
  if(end>=reach)break;start=end
 }
 return sum
}
test('overhead mist no longer vanishes in depth bands',()=>{
 const down=Math.sin(.856),depths=Array.from({length:321},(_,i)=>24+i*.05)
 const old=depths.map(d=>integrate(d,down,false)),now=depths.map(d=>integrate(d,down,true))
 assert.ok(Math.max(...old)/Math.min(...old)>9)
 assert.ok(Math.min(...now)>.8&&Math.max(...now)-Math.min(...now)<1e-9)
 assert.ok(Math.abs(integrate(60,down,true)-now[0])<1e-9)
 assert.equal(integrate(35,down,true,3),0)
 assert.ok(integrate(1,down,true)>0&&integrate(1,down,true)<now[0])
})
test('scoped shader path and shoulder fallback',()=>{
 assert.equal(integrate(30,.18,true),integrate(30,.18,false))
 assert.match(mistShader,/parallelView\?smoothstep\(\.32,\.65,-ray\.y\):0\./)
 assert.match(mistShader,/surface-window\+window\*i\/16\./)
 assert.match(mistShader,/for\(int j=1;j<=16;j\+\+\)/)
 assert.match(readFileSync(new URL('../dist/air-pass.js',import.meta.url),'utf8'),/driftAmount\(z,st,rayOrigin,ray,parallelView\)/)
})
