import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const res=await build({stdin:{contents:read('./m01-review.mjs'),resolveDir:new URL('.',import.meta.url).pathname},bundle:true,write:false,format:'esm',target:'es2022',minify:true})
const credits=['THREE','m01-fflate'].map(x=>read('../dist/lib/'+x+'-LICENSE.txt')).join('\n')
const html=read('./m01-review.html').replace('ENTRY',()=>res.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
writeFileSync(process.argv[2]||'M01-Motion.html',html+'\n<!--\n'+credits+'\n-->')
