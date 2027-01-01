import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {beltVisibility} from '../dist/belt-visibility.js'
import {slotActions,commandKey,gameplayKey,normalizeHotkeys,setHotkey} from '../dist/hotkeys.js'
import {cycleSlot,drawSlot,slotsFor} from '../dist/hotbar.js'
import {fresh,stats} from '../dist/gear.js'

test('the belt starts hidden and exposes only the current selection for 1.65 seconds',()=>{
 const state=beltVisibility()
 const p={gun:'val',gear:{val:'stk47'}}
 assert.equal(state(p,0),'quiet')
 p.gear.val='bow'
 assert.equal(state(p,300),'open')
 assert.equal(state(p,1949),'open')
 assert.equal(state(p,1950),'quiet')
 p.tool='water'
 assert.equal(state(p,1970),'open')
 p.consume={item:'water'};p.tool=null
 assert.equal(state(p,3620),'quiet')
 assert.equal(state(p,4000,false,false,3960),'open')
 assert.equal(state(p,5610,false,false,3960),'quiet')
 assert.equal(state(p,5611,true),'open')
 assert.equal(state(p,15611,true),'open')
 assert.equal(state({...p},15612),'quiet')
})

test('aim hides immediately, even during a selection, and touch remains pinned',()=>{
 const state=beltVisibility(),p={}
 assert.equal(state(p,0,false,false,0,true),'aim')
 for(const prop of ['ads','opticZoom']){
  p[prop]=.03
  assert.equal(state(p,20,true),'aim')
  assert.equal(state(p,30,true,true),'pinned')
  p[prop]=.001
  assert.equal(state(p,70),'open')
 }
 assert.equal(state(p,4000),'quiet')
 assert.equal(state(p,4000,false,true),'pinned')
})

const src=['main','main-hud','main-input'].map(file=>readFileSync(new URL('../dist/'+file+'.js',import.meta.url),'utf8')).join('\n')
function slice(a,b){
 const i=src.indexOf(a),j=src.indexOf(b,i)
 assert.ok(i>=0&&j>i,a)
 return src.slice(i,j)
}

// Use the actual keyboard, wheel and HUD dispatch, without a WebGL scene.
function controls(){
 const p=fresh();stats(p)
 let now=0
 const events={},belt={dataset:{}},coarse={matches:false}
 const target={addEventListener:(type,fn)=>{events[type]=fn}}
 const env={window:target,document:target,p,input:{},keys:new Set(),coarse,fine:{matches:true},cycleSlot,drawSlot,slotsFor,slotActions,
  game:{select:g=>{p.gun=g;p.tool=null},holster:()=>{p.gun=p.tool=null;return true},tool:id=>{p.tool=id},dial:()=>true},
  cfg:{hotkeys:setHotkey(normalizeHotkeys(),'Digit8','KeyX')},commandKey,gameplayKey,belt,beltState:beltVisibility(),
  performance:{now:()=>now},handleOptions:()=>false,session:true,study:false,benchmark:null,authorMode:false,studioMode:false}
 const frame=new Function(...Object.keys(env),`
  const app={mode:'play',touchAim:false,altFire:false,p,game,session}
  ${slice('let lastAimLeft','function draw(p,lightning')}
  ${slice('function pickSlot(i)','function bindSlot')}
  ${slice("window.addEventListener('keydown'","window.addEventListener('pagehide'")}
  ${slice('let turnAt=','\n}\n')}
  ${slice('const slotHeld=', ' drawBar(p,cfg.hotkeys)')}
   return belt.dataset.visibility
  }
  return ()=>equipmentHUD(p)
 `)(...Object.values(env))
 const key=(type,code)=>events[type]({code,target:{},preventDefault(){}})
 return {p,coarse,frame:ms=>{now=ms;return frame()},press:k=>key('keydown',k),up:k=>key('keyup',k),
  turn:deltaY=>events.wheel({deltaY,preventDefault(){}})}
}
test('all 10 slot actions, remapping, same-slot taps between frames, wheel, and zoom',()=>{
 const d=controls(),p=d.p,held=p.gear[p.gun]
 p.hotbar=Array(10).fill(null)
 p.hotbar[7]=p.gear[p.gun]
 assert.equal(d.frame(150),'quiet')
 d.press('Digit8');assert.equal(d.frame(170),'quiet')
 d.press('KeyX');d.up('KeyX')
 assert.equal(d.frame(200),'open')
 assert.equal(d.frame(1820),'quiet')
 d.turn(-120)
 assert.equal(p.gun,null);assert.equal(p.hotbarSlot,6)
 assert.equal(d.frame(1830),'open')
 assert.equal(d.frame(3481),'quiet')
 for(let i=0;i<10;i++){
  const physical=i===7?'KeyX':i===9?'Numpad0':slotActions[i]
  p.hotbar=Array(10).fill(null)
  p.hotbar[i]=held
  d.press(physical)
  const time=5600+2400*i
  assert.equal(d.frame(time),'open')
  d.up(physical)
  assert.equal(d.frame(time+1),i===0?'open':'quiet')
 }
 p.ads=.9
 d.turn(120)
 assert.equal(d.frame(30000),'aim')
 p.ads=0
 assert.equal(d.frame(30001),'quiet')
 d.coarse.matches=true
 assert.equal(d.frame(30002),'pinned')
})

test('fireside readout prioritizes active recovery, cold, wetness, and remapped crouch',()=>{
 const prompt=new Function('p','hint','talk',slice(" $('hearth').hidden", " $('awareness').hidden").split('\n').slice(1).join('\n'))
 const p={nearHeat:true,thermal:{value:-.2,wet:.23},hp:75,maxHP:75}
 let text
 const check=pattern=>{prompt(p,()=> 'N',(k,s)=>{text=s});assert.match(text,pattern)}
 check(/^Warming up$/)
 p.thermal.value=0;check(/^Drying off$/)
 p.thermal.wet=0;check(/^Full health$/)
 p.hp=61;check(/^N .*Crouch/)
 p.stance=.8;check(/^Stay still/)
 p.warm=true;check(/^Warming up .*Healing$/)
 p.skin={f:{obj:{name:'Boar'}}};check(/^Harvesting .*Boar$/)
})
