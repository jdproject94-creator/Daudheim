// node tools/combat-compare.mjs /path/to/previous/dist [dist] [repeats]
// Run each build in its own process to avoid shared assets, JIT and heap.
// Never compare different battles, even when the timing looks favourable.
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const bench=fileURLToPath(new URL('combat-bench.mjs',import.meta.url))
const [before,after='dist',count='3']=process.argv.slice(2)
assert.ok(before&&Number.isInteger(+count)&&+count>0)
const runs={before:[],after:[]}
let reference
for(let i=0;i<+count;i++){
 for(const key of i%2?['after','before']:['before','after']){
  const r=JSON.parse(execFileSync(process.execPath,[bench,key==='before'?before:after],{encoding:'utf8'}))
  reference??=r
  for(const prop of ['shots','fired','events','samples','poses'])assert.deepEqual(r[prop],reference[prop],prop)
  if(r.worker){
   assert.ok(!r.worker.failed&&r.worker.world>0,'background survey did not run')
   console.log(key,'worker',JSON.stringify(r.worker))
  }
  const {stats,waves,over16,loaded}=r
  const row={loaded,first:waves[0],second:waves[1],...stats.ms,cpuMean:stats.cpu.mean,
   remains95:stats.remains.p95,matrices95:stats.matrices.p95,over16}
  console.log(key,i+1,JSON.stringify(row))
  runs[key].push(row)
 }
}
function median(a){
 a.sort((a,b)=>a-b)
 return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2
}
console.log('Matched',reference.fired,'player shots,',reference.shots,'NPC shot cues,',
 reference.samples.length,'roster samples,',reference.poses.length,'drops. Peak active actors sampled',
 Math.max(...reference.samples.map(s=>s[1].length)))
for(const [key,rows] of Object.entries(runs))console.log(key,'median of runs',
 JSON.stringify(Object.fromEntries(Object.keys(rows[0]).map(k=>[k,median(rows.map(r=>r[k]))]))))
