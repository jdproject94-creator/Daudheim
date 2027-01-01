// Give changed files their own cache keys, including lazy ES modules. This
// keeps returning players from joining a cached entry to a new module API.
// Run after editing. An optional git revision covers multiple releases.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'

const page='dist/index.html',tag=/<script type="importmap">([\s\S]*?)<\/script>\s*/
const html=readFileSync(page,'utf8'),current=html.match(tag)
const changed=execFileSync('git',['diff','--name-only',process.argv[2]||'HEAD','--','dist'],{encoding:'utf8'})
const added=execFileSync('git',['ls-files','--others','--exclude-standard','--','dist'],{encoding:'utf8'})
const files=new Set((changed+'\n'+added).split('\n').filter(f=>/^dist\/(lib\/)?[^/]+\.m?js$/.test(f)).map(f=>f.slice(5)))
if(current)for(const url of Object.keys(JSON.parse(current[1]).imports))files.add(url.slice(2))
function asset(f){
 const digest=createHash('sha256').update(readFileSync('dist/'+f))
 if(f==='river-preview.js'&&existsSync('dist/survey'))
  for(const name of readdirSync('dist/survey').filter(n=>n.endsWith('.jpg')).sort())
   digest.update(name).update(readFileSync('dist/survey/'+name))
 // The audio module passes its own query string to the sample bank.
 // Replacing the samples alone must refresh that URL for existing players.
 if(f==='stk-bank.js')digest.update(readFileSync('dist/stk47.wav'))
 if(f==='coffee-audio.js')digest.update(readFileSync('dist/field/coffee.wav'))
 if(f==='field-bank.js')for(const id of ['steps.wav','chatter.mp3','wind.mp3','forest.mp3','strikes.wav'])digest.update(readFileSync('dist/field/'+id))
 if(f==='meal-audio.js')digest.update(readFileSync('dist/field/meals.wav'))
 if(f==='canteen-audio.js')digest.update(readFileSync('dist/field/canteen.wav'))
 if(f==='player-hurt.js')digest.update(readFileSync('dist/player-hurt.wav'))
 if(f==='wunder-audio.js')digest.update(readFileSync('dist/wunders.wav')).update(readFileSync('dist/blitz.wav'))
 if(f==='obelisk.js')for(const id of ['relief','threshold','relief-surface','threshold-surface'])
  digest.update(readFileSync('dist/blade-'+id+'.webp'))
 if(f==='barrow-hide.js')digest.update(readFileSync('dist/barrow70.webp'))
 if(f==='sound.js')digest.update(readFileSync('dist/zweihander.wav'))
 if(f==='sound.js')for(const cue of ['ward','gateRoll','hazeIn','hazeOut','hazeField','hallSlide','hallReturn','hallBump','hallStop'])
  digest.update(readFileSync('dist/tor-'+cue+'.wav'))
 if(f==='stray-audio.js')digest.update(readFileSync('dist/stray.wav'))
 if(f==='barrow-audio.js')digest.update(readFileSync('dist/barrow70.wav'))
 if(f==='kbp-audio.js')digest.update(readFileSync('dist/kbp9.wav'))
 if(f==='muninn-receiver.js')digest.update(readFileSync('dist/muninn-radio.mp3'))
 return f+'?v='+digest.digest('hex').slice(0,12)
}
const imports={}
for(const file of [...files].sort()){
 if(file!=='main.js'&&existsSync('dist/'+file))imports['./'+file]='./'+asset(file)
}
const map='<script type="importmap">'+JSON.stringify({imports})+'</script>\n'
const next=html.replace(tag,'').replace(/<script type="module" src="main\.js[^"]*">/,map+'<script type="module" src="'+asset('main.js')+'">')
 .replace(/href="([\w.-]+\.css)(?:\?v=[a-f0-9]+)?"/g,(_,file)=>'href="'+asset(file)+'"')
if(!next.includes(map))throw Error('Missing module entry')
if(next!==html)writeFileSync(page,next)

const chart='dist/survey.html'
if(existsSync(chart)){
 const text=readFileSync(chart,'utf8')
 const fresh=text.replace(tag,'').replace('<script type=module>',map+'<script type=module>')
 if(text!==fresh)writeFileSync(chart,fresh)
}
const viewer='dist/river.html'
if(existsSync(viewer)){
 const text=readFileSync(viewer,'utf8')
 const fresh=text.replace(tag,'').replace(/<script type="module" src="river-preview.js[^"]*">/,map+'<script type="module" src="'+asset('river-preview.js')+'">')
 if(text!==fresh)writeFileSync(viewer,fresh)
}

const audio='dist/soundcheck.html'
if(existsSync(audio)){
 const text=readFileSync(audio,'utf8')
 const imports=Object.fromEntries(['music.js','sound.js','player-hurt.js','calls.js','boot-contact.js','field-bank.js'].map(f=>['./'+f,'./'+asset(f)]))
 const fresh=text.replace(tag,'').replace(/<script type="module" src="soundcheck.js[^"]*">/,'<script type="importmap">'+JSON.stringify({imports})+'</script>\n<script type="module" src="'+asset('soundcheck.js')+'">')
 if(text!==fresh)writeFileSync(audio,fresh)
}
