import test from 'node:test'
import assert from 'node:assert/strict'
import {settings} from '../dist/gear.js'

function displayChoices(cfg){
 const html=settings(cfg)
 const general=html.slice(html.indexOf('<div id="generalPage">'),html.indexOf('<div id="bindingsPage"'))
 function selected(id,label,expected){
  assert.equal(html.split('id="'+id+'"').length,2,id+' appears once')
  const row=general.match(new RegExp('<label>'+label+'<select id="'+id+'">(.*?)</select></label>'))
  assert.ok(row,'General contains a labeled '+id+' control')
  const options=[...row[1].matchAll(/<option value="([^"]+)"( selected)?>([^<]+)<\/option>/g)]
  assert.deepEqual(options.map(([,value,,name])=>[value,name]),expected)
  const chosen=options.filter(([, ,active])=>active)
  assert.equal(chosen.length,1)
  return chosen[0][1]
 }
 return {
  clockFormat:selected('clockFormat','Time format',[['12h','12-hour'],['24h','24-hour']]),
  temperatureUnit:selected('temperatureUnit','Temperature',[['C','Celsius'],['F','Fahrenheit']])
 }
}

test('General uses 12-hour time and Celsius when display settings are missing or invalid',()=>{
 for(const cfg of [{},{clockFormat:24,temperatureUnit:null},{clockFormat:'24',temperatureUnit:'°F'}])
  assert.deepEqual(displayChoices(cfg),{clockFormat:'12h',temperatureUnit:'C'})
})

test('General reopens with each time and temperature pairing independently selected',()=>{
 for(const clockFormat of ['12h','24h'])for(const temperatureUnit of ['C','F']){
  const cfg=Object.freeze({clockFormat,temperatureUnit})
  assert.deepEqual(displayChoices(cfg),cfg)
 }
 assert.deepEqual(displayChoices({clockFormat:'24h'}),{clockFormat:'24h',temperatureUnit:'C'})
 assert.deepEqual(displayChoices({temperatureUnit:'F'}),{clockFormat:'12h',temperatureUnit:'F'})
})
