import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {figurePreview} from '../dist/figure-preview.js'
test('creator face or full figure is at least 608px high and keeps original colors',()=>{
 for(const close of [true,false]){
  assert.deepEqual(figurePreview({creating:true,close,cssHeight:480,dpr:1}),{height:608,ink:false})
  assert.deepEqual(figurePreview({creating:true,close,cssHeight:600,dpr:1.5}),{height:900,ink:false})
 }
})
test('creator inspection is capped on large or high-density displays',()=>{
 assert.deepEqual(figurePreview({creating:true,close:true,cssHeight:1350,dpr:3}),{height:960,ink:false})
 assert.equal(figurePreview({creating:true,close:true,cssHeight:0,dpr:NaN}).height,608)
})
test('inventory and contact print policy is unchanged',()=>{
 assert.deepEqual(figurePreview({creating:false,close:true,cssHeight:1000,dpr:2}),{height:180,ink:true})
 assert.deepEqual(figurePreview({creating:false,close:false,cssHeight:1000,dpr:2}),{height:356,ink:false})
})
test('creator mirror uses natural interpolation while shared inventory css retains pixelated setting',()=>{
 const css=readFileSync(new URL('../dist/lineage.css',import.meta.url),'utf8')
 assert.match(css,/\.mirror canvas,\.figure9 canvas\{image-rendering:pixelated/)
 assert.match(css,/\.birth \.mirror canvas\{image-rendering:auto\}/)
})
