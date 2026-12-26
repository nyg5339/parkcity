const $=id=>document.getElementById(id)
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icons[el.dataset.icon])
const mobile=matchMedia('(max-width:810px),(max-height:480px)')
const panel=$('panel')
panel.classList.toggle('folded',mobile.matches)
const map=L.map('map',{crs:L.CRS.Simple,zoomControl:false,attributionControl:false,zoomSnap:0,zoomDelta:.5,maxZoom:4,minZoom:-1,maxBoundsViscosity:.85})
const sy=1.32
const coord=([x,y])=>[-y*sy/1.8,x/1.8]
const bounds=[coord([-1500,2300]),coord([3500,-1300])]
const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
svg.setAttribute('viewBox','-1500 -1300 5000 3600')
svg.setAttribute('preserveAspectRatio','none')
svg.innerHTML=terrain()+'<g id="network"/><g id="names"/>'
L.svgOverlay(svg,bounds,{interactive:true}).addTo(map)
const network=svg.querySelector('#network'),names=svg.querySelector('#names')
let routes
const dPath=pts=>pts.map((p,i)=>(!i?'M':p.length===6?'C':'L')+p.join(' ')).join('')
function reset(){
 map.stop()
 const phone=mobile.matches
 const width=innerWidth-(phone?0:383)
 const zoom=Math.log2(phone?Math.max(width/1180,(innerHeight-155)/860):Math.min(width/1140,(innerHeight-80)/715))
 map.setMinZoom(Math.min(-1.6,zoom))
 map.setView([phone?-448:-342,phone?769:560-183/2**zoom],zoom,{animate:false})
}
reset()
$('plus').onclick=()=>map.zoomIn()
$('minus').onclick=()=>map.zoomOut()
$('fit').onclick=()=>{Trips.clear(false);reset()}
$('info').onclick=()=>document.querySelector('dialog').showModal()
$('close').onclick=()=>document.querySelector('dialog').close()
$('fold').onclick=()=>panel.classList.toggle('folded')
mobile.onchange=()=>panel.classList.toggle('folded',mobile.matches)
const points={
'Bonanza Lift':[263,390],"McConkey's Lift":[275,180],'Pioneer Lift':[340,248],'Super Condor Express':[1870,609],'Day Break':[1169,300],Dreamcatcher:[1022,443],Dreamscape:[1071,345],'Quicksilver CV Side':[804,495],'Quicksilver MV Side':[645,488],'Iron Mtn. Express':[1010,682],'Flat Iron':[875,481],Timberline:[1228,745],'Silver Lining':[1528,567],'Jupiter Lift':[588,127],'King Con Lift':[499,603],'Silver Star Lift':[488,792],'Frostwood Gondola':[1474,1007],'Red Pine Gondola':[1502,738],'Skyway Gondola':[1392,1016],'Sunrise Gondola':[1452,712],'Orange Bubble Express':[1553,784],'Saddleback Express':[1608,402],'Sun Peak Express':[1756,590],'High Meadow':[1592,503],Shortcut:[1563,626],'Rip Cord':[1620,896],'Sweet Pea':[1500,592],'Crescent Lift':[288,583],'Eagle Lift':[392,741],'First Time Lift':[312,768],'PayDay Lift':[190,656],'3 Kings Lift':[337,735],'Town Lift':[117,639],'Mine Cart':[446,566],'Mule Train':[547,570],'9990 Express':[1408,254],'Tombstone Express':[1370,548],'Over and Out':[1381,745],'Peak 5':[1303,323],'Motherlode Lift':[506,365],'Silverlode Lift':[465,404],'Thaynes Lift':[501,256]}
const statuses=['Open','Closed','OnHold','Scheduled']
const label=s=>s==='OnHold'?'On hold':s
const dot=s=>'<i class="dot '+s+'"></i>'
const badge=s=>'<span class="badge '+s+'">'+dot(s)+label(s)+'</span>'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const difficulty={Green:'●',Blue:'■',Black:'◆',DoubleBlack:'◆◆',TerrainPark:'▲'}
const shape=s=>'<span class="level '+s+'">'+difficulty[s]+'</span>'
const grooming=t=>t.groomed?'<span class="groom">'+icons.check+' Groomed</span>':'<small>'+(t.groomed===false?'Not groomed':'No grooming reported')+'</small>'
const chair='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 7 22 2M12 5v5M5 17v-4q0-3 3-3h8q3 0 3 3v4M4 18h16M8 18v3m8-3v3M10 14v3m4-3v3"/></svg>'
const legend=['Open','OnHold','Scheduled','Closed'].map(s=>'<span class="'+s+'">'+dot(s)+label(s)+'</span>').join('')
let data,mode='trails',show=false,selected=null
let filters={lifts:{status:''},trails:{status:'Open',groom:'Groomed',level:''}}
const group=L.layerGroup().addTo(map)
const colors={Green:'#009465',Blue:'#1469da',Black:'#202f48',DoubleBlack:'#10192a',TerrainPark:'#9454ce'}
function color(t){return t.status==='Closed'?'#e04050':colors[t.difficulty]}
let activePaths=[]
function drawRoutes(){
 if(!routes)return
 const active=!data?[]:mode==='trails'?data.trails.filter(matches):data.trails.filter(t=>t.status==='Open'&&t.groomed)
 const parts=[],under=[],hits=[]
 activePaths=[]
 const selectedName=selected?.difficulty?selected.name:null
 const inactive=Object.values(routes.paths).map(dPath).join('')
 parts.push('<path class="base-run" d="'+inactive+'"/>')
 for(const pts of routes.lifts){
 const a=pts[0],b=pts.at(-1).slice(-2)
 parts.push('<path class="wire" d="'+dPath(pts)+'"/>'+[a,b].map(([x,y])=>'<circle fill="#748ea6" cx="'+x+'" cy="'+y+'" r="4"/>').join(''))
 }
 for(const t of active.sort((a,b)=>(a===selected)-(b===selected))){
 const pts=routes.paths[t.name],area=routes.areas[t.name]
 if(!pts&&!area)continue
 const i=activePaths.length,ink=color(t)
 const path=pts?dPath(pts):'M'+area.join(' ')+'h.01'
 const obj={item:t,ink,area,pts}
 activePaths.push(obj)
 const attr=' d="'+path+'" '
 if(t.name===selectedName)under.push('<path class="highlight" '+attr+'/>')
 under.push('<path class="casing" '+attr+'/>')
 hits.push('<path class="trail '+(area?'spot':t.status==='Closed'?'closed':t.groomed?'groomed':'plain')+(t===selected?' chosen':'')+'" stroke="'+ink+'" '+attr+'/><path class="hit" data-i="'+i+'" '+attr+'><title>'+esc(t.name)+' ('+t.status+(t.groomed?', groomed':'')+')</title></path>')
 }
 network.innerHTML=parts.join('')+under.join('')+hits.join('')
 for(const el of network.querySelectorAll('[data-i]')){
 const entry=activePaths[el.dataset.i]
 entry.length=el.getTotalLength()
 entry.samples=[.5,.28,.72,.1,.9].map(f=>{const {x,y}=el.getPointAtLength(f*entry.length);return [x,y]})
 }
 labelRoutes()
}
function labelRoutes(){
 const scale=map.getZoomScale(map.getZoom(),0)/1.8
 // Place labels in map pixels at this zoom. Panning moves the SVG as a unit.
 const used=[]
 const measure=document.createElement('canvas').getContext('2d')
 measure.font='640 12px Inter, sans-serif'
 const size=Math.max(.68,Math.min(1,1.1*scale**.32*(60/Math.max(60,activePaths.length))**.27))
 function reserve(x,y,w,h){
  if(used.some(([u,v,a,b])=>Math.abs(x-u)<(w+a)/2&&Math.abs(y-v)<(h+b)/2))return false
  used.push([x,y,w,h])
  return true
 }
 let html='',leaders=''
 function group([x,y],body){
  return '<g transform="translate('+x+' '+y+') scale('+1/scale+' '+1/(sy*scale)+')">'+body+'</g>'
 }
 const places=[[398,34,'JUPITER PEAK'],[583,5,'JUPITER'],[1478,78,'NINETY-NINE 90'],[1997,253,'MURDOCK PEAK'],[285,904,'MOUNTAIN VILLAGE'],[1430,969,'CANYONS VILLAGE'],[82,859,'PARK CITY'],[1505,586,'RED PINE LODGE'],[1006,283,'CLOUD DINE'],[555,546,'MINERS CAMP'],[203,334,'MID MOUNTAIN']]
 for(const [i,[x,y,name]]of places.entries()){
 if(i>6&&scale<.86)continue
 if(!reserve(x*scale,y*sy*scale,name.length*7.6+14,24))continue
 html+=group([x,y],'<text class="place" y="4">'+(i<4?'▲ ':'')+name+'</text>')
 }
 const ranking=entry=>(entry.item===selected?100000:0)+(entry.item.groomed?5000:0)+entry.length
 for(const entry of [...activePaths].sort((a,b)=>ranking(b)-ranking(a))){
 const {item,ink,samples}=entry
 const w=Math.ceil(measure.measureText(item.name).width)+28
 const width=(w+3)*size, height=23*size
 // Try both sides of the trail first, then expand around the nearest anchors.
 let anchor,dx,dy
 placement:for(let ring=0; ;ring++){
  const offsets=[]
  for(let k=0;k<=ring;k++){
   const x=k*width/2,y=(ring-k)*height+13*size
   for(const sign of k?[1,-1]:[1])offsets.push([sign*x,-y],[sign*x,y])
  }
  if(ring)offsets.push([ring*width/2+7,0],[-ring*width/2-7,0])
  for(const [ox,oy] of offsets){
   for(const p of samples){
    if(!reserve(p[0]*scale+ox,p[1]*sy*scale+oy,width,height))continue
    anchor=p;dx=ox;dy=oy
    break placement
   }
  }
 }
 if(dx||Math.abs(dy)>14)leaders+=group(anchor,'<line x2="'+dx+'" y2="'+dy+'" stroke="'+ink+'" stroke-width="1.25" opacity=".75" pointer-events="none"/>')
 html+=group(anchor,'<g class="run-name" transform="translate('+dx+' '+dy+') scale('+size+')" data-i="'+activePaths.indexOf(entry)+'"><rect x="'+(-w/2)+'" y="-10" width="'+w+'" height="20" rx="6"/><circle fill="'+ink+'" cx="'+(-w/2+10)+'" r="3.5"/><text x="6" y="4">'+esc(item.name)+'</text></g>')
 }
 names.innerHTML=leaders+html
}
svg.addEventListener('click',e=>{
 const el=e.target.closest('[data-i]')
 if(el){L.DomEvent.stop(e);locate(activePaths[el.dataset.i].item)}
})
document.fonts.ready.then(labelRoutes)

map.on('popupclose',()=>{
 if(selected){selected=null;drawRoutes();renderList()}
})
function markers(){
 group.clearLayers()
 drawRoutes()
 if(!show||!data||selected)return
 const used=[]
 const size=map.getZoom()>1.7?36:30
 const lifts=mode==="lifts"?data.lifts.filter(matches):[...data.lifts]
 for(const lift of lifts.sort((a,b)=>statuses.indexOf(a.status)-statuses.indexOf(b.status))){
 const xy=Trips.station(lift.name)
 if(!xy)continue
 const pos=coord(xy),pt=map.latLngToLayerPoint(pos)
 if(used.some(p=>pt.distanceTo(p)<size+5))continue
 used.push(pt)
 const icon=L.divIcon({className:'',iconSize:[size,size],html:'<div class="pin '+lift.status+'">'+(lift.name.includes('Gondola')?icons['cable-car']:chair)+'</div>'})
 L.marker(pos,{icon,title:lift.name+', '+label(lift.status)}).on('click',()=>locate(lift)).addTo(group)
 }
}
map.on('zoomend',markers)
$('layers').onclick=()=>{show=!show;$('layers').setAttribute('aria-pressed',show);markers()}
function locate(item){
 Trips.focus(item)
}
function matches(t){
 const f=filters[mode]
 return (!f.status||t.status===f.status)&&(!f.groom||(f.groom==='Groomed'?t.groomed:!t.groomed))&&(!f.level||t.difficulty===f.level)&&
 (t.name+' '+t.area).toLowerCase().includes($('query').value.trim().toLowerCase())
}
function focusLifts(){
 if(!data||mode!=='lifts')return
 const visible=data.lifts.filter(matches).filter(l=>Trips.station(l.name)).map(l=>coord(Trips.station(l.name)))
 if(visible.length)map.fitBounds(visible,{paddingTopLeft:mobile.matches?[35,55]:[425,60],paddingBottomRight:mobile.matches?[55,210]:[100,95],maxZoom:2,animate:false})
}
function renderList(){
 const list=$('list')
 if(!data)return
 const previousScroll=list.scrollTop
 const items=data[mode].filter(matches).sort((a,b)=>statuses.indexOf(a.status)-statuses.indexOf(b.status)||a.name.localeCompare(b.name,'en',{numeric:true}))
 list.replaceChildren()
 for(const item of items){
 const row=document.createElement('button')
 row.className='row'+(item===selected?' active':'')
 row.innerHTML='<span class="symbol">'+(item.difficulty?shape(item.difficulty):item.name.includes('Gondola')?icons['cable-car']:chair)+'</span><b>'+esc(item.name)+(item.difficulty?grooming(item)+(routes&&!routes.paths[item.name]?'<small>'+(routes.areas[item.name]?'Area marker':'Unmapped')+'</small>':''):'')+'</b>'+badge(item.status)
 row.onclick=()=>locate(item)
 list.append(row)
 }
 if(mode==='trails'&&routes){
 const count=items.filter(item=>routes.paths[item.name]).length
 const areas=items.filter(item=>routes.areas[item.name]).length
 const missing=items.length-count-areas
 $('coverage').textContent=[count+' routes',areas?areas+' area marker'+(areas===1?'':'s'):'',missing?missing+' unmapped':''].filter(Boolean).join(' / ')
 }else $('coverage').textContent=''
 list.scrollTop=previousScroll
 if(!items.length)list.innerHTML='<div class="empty">No matching '+mode+'</div>'
}
function render(){
 $('key').innerHTML=mode==='trails'?'<span><i class="sample"></i>Groomed</span><span><i class="sample dashed"></i>Unconfirmed</span><span><i class="sample red"></i>Closed</span><span><i class="dot"></i>Area</span>':legend
 for(const k of ['lifts','trails']){
 $(k).setAttribute('aria-pressed',mode===k)
 if(data)$(k).querySelector('strong').innerHTML=data[k].filter(t=>k==='lifts'?t.status==='Open':t.groomed).length+' <small>/ '+data[k].length+'</small>'
 }
 $('query').placeholder='Search '+mode+' or areas'
 const box=$('filters')
 box.replaceChildren()
 function controls(key,values){
 const group=document.createElement('div')
 group.className='choices'
 group.setAttribute('role','group')
 group.setAttribute('aria-label',key)
 for(const v of ['',...values]){
 const btn=document.createElement('button')
 btn.setAttribute('aria-pressed',filters[mode][key]===v)
 btn.innerHTML=!v?'All':key==='status'?dot(v)+label(v):key==='level'?shape(v)+({DoubleBlack:'Double',TerrainPark:'Park'}[v]||v):v
 btn.onclick=()=>{Trips.clear(false);filters[mode][key]=v;$('list').scrollTop=0;render();focusLifts()}
 group.append(btn)
 }
 box.append(group)
 }
 controls('status',mode==='lifts'?statuses:statuses.slice(0,2))
 if(mode==='trails'){
 controls('groom',['Groomed','Not groomed'])
 controls('level',Object.keys(difficulty))
 if(filters.trails.groom==='Not groomed')box.insertAdjacentHTML('beforeend','<small>Includes trails with no grooming reported.</small>')
 }
 renderList();markers();Trips.hint()
 MapView.restoreDetails()
}
for(const k of ['lifts','trails'])$(k).onclick=()=>{
 Trips.clear(false);mode=k;show=k==='lifts';$('layers').setAttribute('aria-pressed',show);reset();panel.classList.remove('folded');$('query').value='';$('list').scrollTop=0
 filters[k]=k==='lifts'?{status:'Open'}:{status:'Open',groom:'Groomed',level:''}
 render();focusLifts()
}
$('query').oninput=()=>{Trips.clear();$('list').scrollTop=0;renderList();markers()}
function timestamp(failed){
 const stale=failed||!data||Date.now()-Date.parse(data.date)>900000
 $('live').className=stale?'':'Open'
 $('live').textContent=failed?(data?'Cached':'Offline'):stale?'Delayed':'Live'
 $('time').textContent=data?'Updated '+new Date(data.date).toLocaleString('en-US',{timeZone:'America/Denver',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' MT':'Feed unavailable. Tap refresh to retry.'
}
const refreshPeriod=300000
let retryDelay=15000,refreshTimer,routeTimer,loadingRoutes=false
function validReport(report){
 return Number.isFinite(Date.parse(report?.date))&&
  ['lifts','trails'].every(key=>Array.isArray(report[key])&&report[key].length&&
   report[key].every(item=>typeof item?.name==='string'&&typeof item.status==='string'))
}
async function loadRoutes(){
 if(routes||loadingRoutes)return
 loadingRoutes=true
 clearTimeout(routeTimer)
 try{
  const response=await fetch('/routes.json',{signal:AbortSignal.timeout(15000)})
  if(!response.ok)throw Error()
  const next=await response.json()
  if(!next.paths||!next.areas||!Array.isArray(next.lifts))throw Error()
  routes=next
 }catch{
  $('key').textContent='Map unavailable. Retrying…'
  routeTimer=setTimeout(loadRoutes,30000)
 }finally{loadingRoutes=false}
 if(routes){render();Skier.restore()}
}
let feedbackTimer
async function refresh(manual=false){
 if($('refresh').disabled)return
 clearTimeout(refreshTimer)
 clearTimeout(feedbackTimer)
 if(manual)$('time').textContent='Checking resort report…'
 $('refresh').disabled=true
 let delay=refreshPeriod
 try{
  const r=await fetch('/api/status',{cache:'no-store',signal:AbortSignal.timeout(23000)})
  if(!r.ok)throw Error()
  const next=await r.json()
  if(!validReport(next))throw Error()
  const newer=!data||Date.parse(next.date)>Date.parse(data.date)
  if(newer){
   data=next
   try{localStorage.setItem('status',JSON.stringify(data))}catch{}
   if(selected)Trips.refresh()
   render()
  }
  retryDelay=15000
  timestamp(false)
  if(manual){
   $('time').textContent=newer?'New resort report loaded':'Checked just now. No newer report.'
   feedbackTimer=setTimeout(()=>timestamp(!navigator.onLine),4500)
  }
 }catch{
  timestamp(true)
  if(navigator.onLine){
   if(!data)$('live').textContent='Retrying'
   $('time').textContent=(data?'Showing saved data. ':'Feed unavailable. ')+'Retry in '+retryDelay/1000+'s.'
  }
  delay=retryDelay
  retryDelay=Math.min(refreshPeriod,retryDelay*2)
 }finally{
  Trips.warning()
  $('refresh').disabled=false
  refreshTimer=setTimeout(refresh,delay)
 }
}
try{
 const saved=JSON.parse(localStorage.getItem('status'))
 if(validReport(saved)){data=saved;timestamp(true)}
}catch{}
function reconnect(){
 loadRoutes()
 refresh()
}
const MapView=(()=>{
 const key='park-city-view-v1'
 let pending,saveTimer,leaving=false
 function restore(){
  let saved
  try{saved=JSON.parse(localStorage.getItem(key))}catch{}
  if(saved&&Array.isArray(saved.center)&&saved.center.length===2&&saved.center.every(Number.isFinite)&&Number.isFinite(saved.zoom)){
   mode=saved.mode==='lifts'?'lifts':'trails'
   show=saved.show===true
   $('layers').setAttribute('aria-pressed',show)
   $('query').value=typeof saved.query==='string'?saved.query:''
   for(const [tab,fields] of Object.entries(filters)){
    for(const field of Object.keys(fields)){
     const value=saved.filters?.[tab]?.[field]
     const valid=field==='groom'?['Groomed','Not groomed']:field==='level'?Object.keys(difficulty):tab==='lifts'?statuses:statuses.slice(0,2)
     if(value===''||valid.includes(value))fields[field]=value
    }
   }
   if(saved.mobile===mobile.matches)panel.classList.toggle('folded',!!saved.folded)
   map.setView(saved.center,saved.zoom,{animate:false})
   pending=saved
  }
 }
 function restoreDetails(){
  if(!pending||!routes||!data)return
  const saved=pending
  pending=null
  Trips.restore(saved.trip)
  $('list').scrollTop=saved.scroll||0
 }
 function save(){
  clearTimeout(saveTimer)
  if(leaving)return
  const {lat,lng}=map.getCenter()
  const state={center:[lat,lng],zoom:map.getZoom(),mode,show,filters,query:$('query').value,
   mobile:mobile.matches,folded:panel.classList.contains('folded'),
   scroll:pending?.scroll??$('list').scrollTop,trip:pending?.trip??Trips.snapshot()}
  try{localStorage.setItem(key,JSON.stringify(state))}catch{}
 }
 function schedule(){
  clearTimeout(saveTimer)
  saveTimer=setTimeout(save,120)
 }
 function bind(){
  map.on('moveend zoomend',schedule)
  for(const event of ['click','input','scroll'])document.addEventListener(event,schedule,true)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
  window.addEventListener('pagehide',()=>{save();leaving=true},true)
  window.addEventListener('pageshow',e=>{if(e.persisted){leaving=false;restore();render()}})
 }
 return {restore,restoreDetails,bind}
})()
function startMap(){
MapView.restore()
render()
MapView.bind()
$('refresh').onclick=()=>{loadRoutes();refresh(true)}
window.addEventListener('offline',()=>timestamp(true))
window.addEventListener('online',reconnect)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)reconnect()})
if('serviceWorker'in navigator){
 const install=()=>navigator.serviceWorker.register('/sw.js').catch(()=>{
  setTimeout(install,60000)
 })
 install()
}
reconnect()
}
