import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parse} from './server.mjs'
const fixture={Date:'2026-12-26T08:30:00-07:00',IsSuccessful:true,ResortId:14,Lifts:[{Name:'Example',Status:'OnHold'}],GroomingAreas:[{Name:'Test',Trails:[{Name:'A',IsOpen:false,IsGroomed:true},{Name:'B',IsOpen:true,IsGroomed:null}]}]}
test('keep closures and grooming independent',()=>{
 const {trails,lifts,date}=parse('FR.TerrainStatusFeed = {};\nFR.TerrainStatusFeed = '+JSON.stringify(fixture)+';')
 assert.equal(trails[0].status,'Closed')
 assert.equal(trails[0].groomed,true)
 assert.equal(trails[1].groomed,null)
 assert.equal(lifts[0].status,'OnHold')
 assert.equal(date,'2026-12-26T15:30:00.000Z')
})
test('reject missing resort data',()=>assert.throws(()=>parse('unavailable')))
import {readFileSync} from 'node:fs'
test('schematic uses valid named paths and separate location markers',()=>{
 const {paths,areas}=JSON.parse(readFileSync(new URL('./public/routes.json',import.meta.url)))
 assert.ok(Object.keys(paths).length>250)
 for(const [name,points] of Object.entries(paths)){
  assert.ok(!areas[name]&&points.length>1&&points[0].length===2,name)
  assert.ok(points.every(p=>[2,6].includes(p.length)&&p.every(Number.isFinite)),name)
 }
 assert.ok(paths.Cascade.some(p=>p.length===6))
 assert.ok(areas['Sweet Pea'])
})
