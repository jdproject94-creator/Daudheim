import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {showFigure,hideFigure,prepareFigure} from '../dist/figure-loader.js'
import {formatClock,formatTemperature,setDisplayUnits} from '../dist/display-units.js'
import {photoStyle} from '../dist/faces.js'

// Follow the game's static imports and re-exports only. import() is reserved
// for explicit transitions such as the creator, viewer and actual deployment.
test('the title module graph does not eagerly import Three or gameplay',()=>{
 const seen=new Set()
 function visit(url){
  if(seen.has(url.href))return
  seen.add(url.href)
  assert.doesNotMatch(url.pathname,/\/(?:three(?:\.core|\.module)?\.min|game|free-aim|effigy|likeness|model-view)\.js$/)
  const code=readFileSync(url,'utf8')
  const links=code.matchAll(/(?:\bfrom\s*|\bimport\s*)['"](\.[^'"]+)['"]/g)
  for(const [,relative] of links)visit(new URL(relative,url))
 }
 visit(new URL('../dist/main.js',import.meta.url))
 assert.ok(seen.has(new URL('../dist/creator.js',import.meta.url).href))
})

test('sheet portraits work before loading the studio and a cancelled preview never requests a canvas',async()=>{
 const contact={name:'Emil',plate:'Emil'}
 const sheet=photoStyle(contact)
 assert.match(sheet,/cast-faces\.webp/)
 assert.match(sheet,/--cut:100% 0%/)
 assert.notEqual(photoStyle({name:'Dr. Jonas Falk'}),sheet)
 assert.equal(photoStyle({name:'Dr. Jonas Falk'}),photoStyle({gender:0,face:1}))
 let measured=false
 const preview=showFigure({get isConnected(){measured=true;return true}}, {})
 hideFigure()
 const pending=prepareFigure()
 assert.equal(prepareFigure(),pending)
 const studio=await pending
 await preview
 assert.equal(measured,false)
 assert.equal(typeof studio.hudPrint,'function')
 assert.equal(typeof studio.showFigure,'function')
 assert.equal(photoStyle(contact),sheet)
})

test('Model Viewer opens from a public or author menu, survives a cancelled load and restores focus',async t=>{
 t.after(()=>setDisplayUnits({}))
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8')
 assert.match(html,/<button data-do="models">[^]*?Model Viewer<\/button>/)
 const js=['main','main-menus'].map(file=>readFileSync(new URL('../dist/'+file+'.js',import.meta.url),'utf8')).join('\n')
 // Run the actual title handlers with a deferred viewer module in place of WebGL.
 const fragment=(start,end)=>js.slice(js.indexOf(start),js.indexOf(end,js.indexOf(start)))
 const title=fragment('let saves=listSaves()', 'function checkpoint(')
  +fragment('let inspector=null', 'app.faceOnly=').replace("import('./model-view.js')",'loadViewer()')
  +fragment('function show(next)', 'return {inspectModels,mannequin,show}')
  +fragment('function back(){', 'const {refreshBag,bagFeedback}')
 for(const authorMode of [false,true])for(const saved of [false,true]){
  const elements=new Map(),$=id=>{
   if(!elements.has(id))elements.set(id,{querySelector:$,style:{},classList:{toggle(){}},replaceChildren(){this.innerHTML=''}})
   return elements.get(id)
  }
  const scenes=[],events=[]
  let exit
  setDisplayUnits(authorMode?{clockFormat:'24h',temperatureUnit:'F'}:{})
  const env={$,formatClock,formatTemperature,authorMode,mode:'menu',game:null,p:{},preparedKit:0,study:false,lockerPanel:null,metrics:null,
   canvas:$('world'),overlay:$('overlay'),sound:{scene:name=>scenes.push(name)},closeOptions(){},clear(){},unlock(){},
   listSaves:()=>saved?[{stamp:1,data:{level:1,credits:10,inMessel:true}}]:[],svg:()=>'',
   document:{querySelector:selector=>{assert.equal(selector,'[data-do="models"]');return {focus:()=>events.push('focus')}}},
   loadViewer:async()=>({openViewer(host,back){exit=back;events.push('open');return {destroy:()=>events.push('destroy')}}})
  }
  const {action,back}=new Function(...Object.keys(env),'const app={mode,p,game,preparedKit,lockerPanel};'+title+';return {action,back} ')(...Object.values(env))
  action('models');back();action('models')
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal($('viewer').hidden,false)
  assert.equal($('menu').hidden,true)
  exit()
  assert.deepEqual(events,['focus','open','destroy','focus'])
  assert.deepEqual(scenes,['menu','menu','menu','menu'])
  assert.equal($('viewer').hidden,true)
  assert.equal($('viewer').innerHTML,'')
  assert.equal($('menu').hidden,false)
  assert.equal($('menu').inert,false)
  assert.equal($('loadSaves').hidden,!saved)
  if(!saved)assert.match($('footerInfo').innerHTML,authorMode?/05:40.*46°F/:/5:40 AM.*8°C/)
  assert.equal($('startName').textContent,saved?'Continue':'New game')
 }
})
