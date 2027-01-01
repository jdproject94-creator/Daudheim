import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
const out=await build({entryPoints:['tools/freight/tour.js'],bundle:true,write:false,minify:true,format:'esm'})
const html=readFileSync('tools/freight/tour.html','utf8').replace('ENTRY',()=>out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
writeFileSync(process.argv[2],html+'<!--'+['THREE','m01-fflate'].map(f=>readFileSync('dist/lib/'+f+'-LICENSE.txt','utf8')).join('\n')+'-->')
