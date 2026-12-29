// Offline bridge to the OpenVFX 0.1.1 command-line package. No downloads,
// effect code execution or copying third-party runtime scripts into the game.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'

const usage='node tools/openvfx.mjs REGISTRY PRESET OUTPUT COLUMNS ROWS FRAMES FPS [local.wav]'
const cli=fileURLToPath(new URL('../node_modules/openvfx/bin/openvfx.mjs',import.meta.url))
function local(path){
 if(!path||/^(?:[a-z]+:\/\/|\/\/|\\\\)/i.test(path))throw Error('Expected a local filesystem path')
 return resolve(path)
}
function run(...args){
 const p=spawnSync(process.execPath,[cli,...args],{encoding:'utf8'})
 if(p.error)throw p.error
 if(p.status!==0)throw Error(p.stderr||p.stdout||'OpenVFX failed')
}
export function importSheet(argv){
 const [registry,name,output,c,r,n,hz,wav]=argv
 if(argv.length<7||argv.length>8||!/^[a-z][a-z0-9-]*$/.test(name))throw Error(usage)
 const source=local(registry),target=join(local(output),name)
 if(!statSync(source).isDirectory())throw Error('Provide a local OpenVFX registry directory')
 const [columns,rows,frames,fps]=[c,r,n,hz].map(Number)
 if(![columns,rows,frames].every(v=>Number.isSafeInteger(v)&&v>0)||frames>columns*rows||
    !Number.isFinite(fps)||fps<=0||fps>240)throw Error('Invalid atlas layout or frame rate')
 const bytes=wav?readFileSync(local(wav)):null
 if(bytes&&(bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WAVE'||bytes.length<44))
   throw Error('Sound must be a WAV file')
 const stage=mkdtempSync(join(tmpdir(),'daudheim-vfx-'))
 try{
  run('add','--from',source,'--sheet',name,'--host','three','--to',stage)
  run('verify','--to',stage)
  const base=join(stage,'vfx','sheets',name)
  const png=readFileSync(base+'.png')
  const metadata=JSON.parse(readFileSync(base+'.json','utf8'))
  if(metadata.preset!==name||png.length<33||png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||
    png.toString('ascii',12,16)!=='IHDR')throw Error('Invalid preset or atlas')
  const width=png.readUInt32BE(16),height=png.readUInt32BE(20)
  if(!width||!height||width%columns||height%rows)throw Error('Frame grid does not divide atlas dimensions')
  const record={version:1,preset:name,atlas:'atlas.png',cue:bytes?'cue.wav':null,columns,rows,frames,fps,width,height,metadata}
  mkdirSync(local(output),{recursive:true})
  mkdirSync(target) // Preserve any previously authored copy.
  writeFileSync(join(target,record.atlas),png)
  if(bytes)writeFileSync(join(target,record.cue),bytes)
  writeFileSync(join(target,'clip.json'),JSON.stringify(record,null,2)+'\n')
  return target
 }finally{rmSync(stage,{recursive:true,force:true})}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2)
 if(args[0]==='--help')console.log(usage)
 else try{console.log(importSheet(args))}catch(error){console.error(error.message);process.exitCode=1}
}
