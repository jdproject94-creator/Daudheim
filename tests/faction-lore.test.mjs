import test from 'node:test'
import assert from 'node:assert/strict'
import {fieldGuide} from '../dist/bulletin.js'
import {groups} from '../dist/field-stories.js'
import {publicFaction} from '../dist/sector.js'
import {banners} from '../dist/allegiances.js'
test('in-world faction descriptions match the established lore without renaming saved faction keys',()=>{
 const guide=fieldGuide()
 assert.match(guide,/Draugr.*local name.*records as deceased after nine full days.*independently/s)
 assert.match(guide,/Field Operatives.*2034.*contracts.*Field Cam/s)
 assert.match(guide,/Mimir Institute.*2033.*Oswin Kessler.*Daudfolk farmers/s)
 assert.match(guide,/Trossmen.*Longhouse Logistics in 2042.*neutrality/s)
 assert.match(guide,/Daudfolk.*permanent homes.*medicinal herbs/s)
 assert.match(guide,/Wulfshead.*independent crews.*native white wolf.*neutral suppliers/s)
 assert.match(guide,/Sun Choir.*incomplete Ragnarök.*religious convictions/s)
 assert.doesNotMatch(guide,/Pale Hounds|The Remnant|after eight full days/i)
 assert.equal(banners[6],'Remnant')
 assert.equal(publicFaction(banners[6]),'Daudfolk')
 assert.match(groups.Seeker[1].join(' '),/cooperative/)
 assert.match(groups.Draugr[1].join(' '),/recorded|deceased/)
})
