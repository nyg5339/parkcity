import {test} from 'node:test'
import assert from 'node:assert/strict'
import planner from './public/planner.js'
import {readFileSync} from 'node:fs'
const routes=JSON.parse(readFileSync(new URL('./public/routes.json',import.meta.url)))
function report(){
 const lifts=Object.keys(planner.lifts).map(name=>({name,status:'Open'}))
 const trails=[...new Set(planner.edges.filter(e=>!e.lift).map(e=>e.name))].map(name=>({name,difficulty:'Blue',status:'Open',groomed:true}))
 return {trails,lifts}
}
const to=(d,start,name)=>planner.plan(d,start,[...d.trails,...d.lifts].find(t=>t.name===name)).map(path=>path.map(e=>e.name))
test('route graph references actual schematic features',()=>{
 for(const e of planner.edges){
  assert.ok(e.lift?routes.lifts[e.line]:routes.paths[e.name]||routes.areas[e.name],e.name)
 }
})
test('village to run includes lifts and intermediate runs',()=>{
 const d=report()
 assert.deepEqual(to(d,'canyons','Another World')[0],['Red Pine Gondola','Chicane','Tombstone Express','Another World'])
 assert.deepEqual(to(d,'village','Treasure Hollow')[0],['PayDay Lift','Treasure Hollow'])
})
test('lift destinations stop at loading station and offer downhill alternatives',()=>{
 const d=report()
 const options=to(d,'tombTop','Tombstone Express')
 assert.deepEqual(options[0],['Another World'])
 assert.ok(options.some(p=>p.join('/')==='Red Pine Road/Chicane'))
 assert.ok(options.every(p=>!p.includes('Tombstone Express')))
 assert.deepEqual(to(d,'red','Saddleback Express'),[[]])
})
test('on hold or missing lifts are excluded and a closed run invalidates a route',()=>{
 const d=report()
 d.lifts.find(l=>l.name==='Red Pine Gondola').status='OnHold'
 const options=to(d,'canyons','Chicane')
 assert.deepEqual(options[0],['Sunrise Gondola','Chicane'])
 assert.ok(options.every(p=>!p.includes('Red Pine Gondola')))
 d.lifts.find(l=>l.name==='Orange Bubble Express').status='Scheduled'
 d.lifts=d.lifts.filter(l=>l.name!=='Sunrise Gondola')
 assert.deepEqual(to(d,'canyons','Chicane'),[])
 d.trails.find(t=>t.name==='Another World').status='Closed'
 assert.ok(to(d,'tombTop','Tombstone Express').every(p=>!p.includes('Another World')))
 assert.deepEqual(to(d,'tombTop','Another World'),[])
})
test('a missing connector never creates a route between resort sides',()=>{
 const d=report()
 d.lifts=d.lifts.filter(l=>!l.name.startsWith('Quicksilver'))
 assert.deepEqual(to(d,'village','Another World'),[])
})
