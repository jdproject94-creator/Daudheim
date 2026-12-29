// Estimate only static JS imported by the title. Compress independent HTTP
// responses separately. This is independent of cache, device and media.
import {readFileSync} from 'node:fs'
import {resolve,dirname,relative} from 'node:path'
import {gzipSync} from 'node:zlib'

const root=resolve(process.argv[2]??'dist')
const modules=new Map()
function visit(file){
 if(modules.has(file))return
 const bytes=readFileSync(file)
 modules.set(file,{bytes:bytes.length,gzip:gzipSync(bytes,{level:9}).length})
 for(const [,link] of bytes.toString().matchAll(/(?:\bfrom\s*|\bimport\s*)['"](\.[^'"]+)['"]/g))
  visit(resolve(dirname(file),link))
}
visit(resolve(root,'main.js'))
const total=key=>Array.from(modules.values()).reduce((a,b)=>a+b[key],0)
console.log({modules:modules.size,rawBytes:total('bytes'),gzipBytes:total('gzip'),
 optionalModules:[...modules.keys()].map(p=>relative(root,p)).filter(p=>p.startsWith('lib/'))})
