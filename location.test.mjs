import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import gps from './public/location.js'
import planner from './public/planner.js'
const geo=JSON.parse(readFileSync(new URL('./public/gps-data.js',import.meta.url),'utf8').split('=',2)[1])
const routes=JSON.parse(readFileSync(new URL('./public/routes.json',import.meta.url)))
const match=gps.create(geo,planner,routes)
const fix=(longitude,latitude,accuracy=7)=>match({longitude,latitude,accuracy})
test('location maps independently to each side of Park City',()=>{
 assert.equal(fix(-111.508,40.6508).start,'village')
 assert.equal(fix(-111.5569,40.6855).start,'canyons')
 assert.equal(fix(-111.4985,40.6474).start,'town')
 assert.equal(fix(-111.508,40.6508,190).start,null)
})
test('a clear position on Cascade leaves a partial descent to Iron Mountain',()=>{
 const pos=fix(-111.55-565/84590,40.65+1568/111050)
 assert.equal(pos.run.name,'Cascade')
 assert.equal(pos.start,'iron')
 const [a,b]=pos.run.range
 assert.ok(b-a>0&&b-a<1)
})
test('every mapped GPS descent has a corresponding planner connection',()=>{
 for(const [name,,exit]of geo.runs){
  assert.ok(routes.paths[name],name)
  if(exit)assert.ok(planner.edges.some(e=>!e.lift&&e.name===name&&e.to===exit),name)
 }
})
test('off-resort fixes never select an origin and edge arrows respect screen bounds',()=>{
 const far=fix(-122.4,37.78)
 assert.equal(far.direction.compass,'W')
 assert.ok(far.direction.km>950)
 assert.ok(!far.start&&!far.xy)
 const rect={left:30,right:370,top:40,bottom:640}
 assert.deepEqual(gps.edge(rect,-1,0),[30,340])
 assert.deepEqual(gps.edge(rect,0,1),[200,640])
})

import vm from 'node:vm'
function simulatedMap(phone=false,store=new Map()){
 const events={},calls=[]
 const nodes={}
 const node=id=>nodes[id]??={
  hidden:true,style:{setProperty(){}},classList:{toggle(){},add(){},remove(){}},
  setAttribute(){},getBoundingClientRect:()=>({right:380,top:phone?650:750}),
  closest:()=>({getBoundingClientRect:()=>({left:950,bottom:250})})
 }
 const views=[]
 let request,error
 const context={
  $:node,window:{isSecureContext:true,addEventListener(k,f){events[k]=f}},innerWidth:phone?390:1000,innerHeight:800,
  sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
  navigator:{geolocation:{
   getCurrentPosition(cb,err){calls.push('center');request=cb;error=err},
   watchPosition(cb,err){calls.push('watch');request=cb;error=err;return 0},
   clearWatch(){calls.push('clear')}
  }},
  ResizeObserver:class{observe(){}},document:{addEventListener(){}},
  setTimeout(){},clearTimeout(){},mobile:{matches:phone},coord:p=>p,
  map:{on(){},getZoom:()=>0,stop(){},project:p=>({subtract:offset=>({p,offset})}),
   unproject:p=>p,setView:(p,z)=>views.push({p,z}),latLngToContainerPoint:()=>({x:190,y:300})},
  Planner:planner,Trips:{locationChanged(){}},SkiLocation:gps,SkiCoordinates:geo,routes,startMap(){}
 }
 vm.runInNewContext(readFileSync(new URL('./public/skier.js',import.meta.url),'utf8'),context)
 const skier=vm.runInNewContext('Skier',context)
 skier.restore()
 return {views,nodes,events,calls,skier,tap:()=>node('gps').onclick(),deny:()=>error({code:1}),
  send:(longitude,latitude,accuracy=10,age=0)=>request({coords:{longitude,latitude,accuracy},timestamp:Date.now()-age})}
}
test('arrow centers in visible space and every tap obtains a new fix',()=>{
 for(const phone of [true,false]){
  const ui=simulatedMap(phone)
  assert.equal(ui.views.length,0)
  ui.tap();ui.send(-111.508,40.6508)
  ui.tap();ui.send(-111.5569,40.6855)
  assert.equal(ui.views.length,2)
  assert.notDeepEqual(ui.views[0].p.p,ui.views[1].p.p)
  assert.deepEqual([...ui.views[0].p.offset],phone?[0,-75]:[190,-25])
  assert.equal(ui.nodes.skier.hidden,false)
  assert.equal(ui.nodes.gps.disabled,false)
 }
})
test('away, imprecise, expired or denied fixes leave the viewport untouched',()=>{
 const ui=simulatedMap()
 ui.tap();ui.send(-111.891,40.76)
 assert.match(ui.nodes['gps-note'].textContent,/Outside Park City/)
 ui.tap();ui.send(-111.508,40.6508,900)
 ui.tap();ui.send(-111.508,40.6508,5,45000)
 ui.tap();ui.deny()
 assert.equal(ui.views.length,0)
 assert.equal(ui.nodes.gps.disabled,false)
 assert.match(ui.nodes['gps-note'].textContent,/denied/)
})
for(const mode of ['center','watch']){
 test(mode+' survives refresh with a fresh fix and stays off after stopping',()=>{
  const store=new Map()
  const first=simulatedMap(true,store)
  assert.deepEqual(first.calls,[])
  if(mode==='watch')first.skier.start()
  else first.tap()
  first.send(-111.508,40.6508)
  first.events.pagehide()
  assert.deepEqual([...store.values()],[mode])
  const second=simulatedMap(true,store)
  second.skier.restore()
  assert.deepEqual(second.calls,[mode])
  assert.equal(second.views.length,0)
  second.send(-111.5569,40.6855)
  assert.equal(second.views.length,1)
  assert.notDeepEqual(second.views[0].p.p,first.views[0].p.p)
  second.nodes.skier.onclick()
  second.events.pagehide()
  assert.deepEqual(simulatedMap(true,store).calls,[])
 })
 test(mode+' clears a revoked GPS preference',()=>{
  const store=new Map([['park-city-gps-mode',mode]])
  const ui=simulatedMap(false,store)
  ui.deny()
  assert.equal(store.size,0)
  assert.deepEqual(ui.views,[])
 })
}

test('one GPS tap routes Snow Dancer from Saddleback, including an already open route',()=>{
 const ui=simulatedMap(true)
 const goal={name:'Snow Dancer',difficulty:'Blue',status:'Open'}
 const data={trails:[goal],lifts:Object.keys(planner.lifts).map(name=>({name,status:'Open'}))}
 const panel={setAttribute(){},querySelector(){return null}}
 const layer={clearLayers(){},addTo(){return this}}
 const context={
  Planner:planner,Skier:ui.skier,svg:{addEventListener(){},appendChild(){}},
  document:{createElement:()=>panel,createElementNS:()=>({}),body:{append(){},classList:{add(){}}},addEventListener(){}},
  L:{layerGroup:()=>layer},map:{on(){},getCenter(){},getZoom(){},stop(){},fitBounds(){}},
  window:{addEventListener(){}},mobile:{matches:false},group:layer,selected:null,
  goal,data,routes,filters:{trails:{}},renderList(){},shape(){},badge(){},icons:{},esc:String,
  chair:'',colors:{},navigator:{onLine:false},innerHeight:800,coord:x=>x
 }
 // Stub only the Leaflet drawing pass. Exercise the real origin selection and step list.
 const src=readFileSync(new URL('./public/trips.js',import.meta.url),'utf8').replace('function paint(fit){','function paint(fit){return;')
 vm.runInNewContext(src+';Trips.focus(goal)',context)
 assert.match(panel.innerHTML,/Ride Red Pine Gondola/)
 const at=(point)=>{
  ui.tap()
  ui.send(-111.55+point[0]/84590,40.65+point[1]/111050)
  vm.runInNewContext('Trips.locationChanged()',context)
 }
 const cable=geo.cables[planner.lifts['Saddleback Express'][0]]
 at(cable[0])
 for(const action of ['Trips.locationChanged()','Trips.focus(goal)']){
  vm.runInNewContext(action,context)
  assert.match(panel.innerHTML,/Saddleback Express base.*Ride Saddleback Express.*Ski Snow Dancer/)
  assert.doesNotMatch(panel.innerHTML,/Red Pine|Canyons Village/)
 }
 at(cable.at(-1))
 assert.match(panel.innerHTML,/Ski Snow Dancer/)
 assert.doesNotMatch(panel.innerHTML,/Ride /)
 panel.onclick({target:{closest:()=>({dataset:{origin:'canyons'}})}})
 assert.match(panel.innerHTML,/Ride Red Pine Gondola/)
 panel.onclick({target:{closest:()=>({dataset:{origin:'red'},textContent:'Saddleback Express base'})}})
 assert.match(panel.innerHTML,/Saddleback Express base.*Ride Saddleback Express.*Ski Snow Dancer/)
 assert.doesNotMatch(panel.innerHTML,/Red Pine/)
})
