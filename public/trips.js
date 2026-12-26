// Only one contextual sheet. The normal map and search remain the destination picker.
const Trips=(()=>{
 const {stations,lifts,edges}=Planner
 const places={'MOUNTAIN VILLAGE':'village','CANYONS VILLAGE':'canyons','PARK CITY':'town','RED PINE LODGE':'red','MINERS CAMP':'miners','MID MOUNTAIN':'mid','CLOUD DINE':'cloud'}
 svg.addEventListener('click',event=>{
  if(!event.target.matches('.place'))return
  const start=places[event.target.textContent]
  if(start){
   L.DomEvent.stop(event)
   originLabel=null;origin=start
   if(goal){option=0;plan()}else hint()
  }
 })
 const panel=document.createElement('aside')
 panel.id='trip'
 panel.hidden=true
 panel.setAttribute('aria-label','Route details')
 document.body.append(panel)
 const overlay=document.createElementNS(svg.namespaceURI,'g')
 overlay.id='itinerary'
 svg.appendChild(overlay)
 const stops=L.layerGroup().addTo(map)
 let origin=null,originLabel=null,goal=null,choices=[],option=0,home=null
 const startName=key=>stations[key]||key

 const exitKey=item=>{
  if(!item.difficulty)return lifts[item.name]?.[2]
  const last=edges.filter(e=>!e.lift&&e.name===item.name).at(-1)
  return last&&stations[last.to]?last.to:null
 }
 function station(name){
  const spec=lifts[name]
  if(!spec||!routes)return points[name]
  const path=routes.lifts[spec[0]]
  return spec[3]?path.at(-1).slice(-2):path[0]
 }
 function position(item){
  return item.difficulty?(routes.paths[item.name]?.[0]||routes.areas[item.name]):station(item.name)
 }
 function defaultOrigin(item){
  const xy=position(item)
  if(!item.difficulty&&['town','silverStar','sky','frost'].includes(lifts[item.name]?.[1]))return lifts[item.name][1]
  return xy?.[0]>1050?'canyons':'village'
 }
 const short=name=>name.replace(/ Lift$/,'')
 const labelStep=e=>e.lift?'Ride '+e.name:'Ski '+(e.range&&e.range[1]-e.range[0]<1?short(e.name).replace(' (Full)','')+' (part)':e.name)
 function clear(restore=true){
  if(!goal)return
  panel.hidden=true
  document.body.classList.remove('routing')
  goal=null;selected=null;choices=[]
  overlay.replaceChildren()
  stops.clearLayers()
  if(restore&&home)map.setView(home.center,home.zoom,{animate:false})
  home=null
  markers();renderList();hint()
 }
 function focus(item,saved){
  if(!routes||!data)return
  if(!goal)home=saved?.home||{center:map.getCenter(),zoom:map.getZoom()}
  if(mobile.matches)$('panel').classList.add('folded')
  goal=item;selected=item;option=0
  group.clearLayers()
  document.body.classList.add('routing')
  panel.hidden=false
  plan(!saved,saved?.path)
  renderList()
 }
 const gpsMode=()=>!origin&&Skier.usingGPS()
 const startKey=()=>gpsMode()?Skier.current?.start:origin||defaultOrigin(goal)
 let lastFixKey=''
 function fixKey(){
  const loc=Skier.current
  return [Skier.usingGPS(),loc?.station,loc?.start,loc?.run?.name,!!loc?.direction,!!loc].join('|')
 }
 function useGPS(){
  originLabel=null;origin=null
  if(goal){option=0;plan()}else render()
 }
 function locationChanged(){
  if(!goal||origin||panel.querySelector('.origins')||lastFixKey===fixKey())return
  plan(false,pathId(choices[option]))
 }
 const pathId=path=>path&&JSON.stringify(path.map(e=>[e.name,e.from,e.to]))
 function plan(fit=true,preferred){
  lastFixKey=fixKey()
  const start=startKey()
  choices=start?Planner.plan(data,start,goal,filters.trails):[]
  const run=gpsMode()&&Skier.current?.run
  if(run){
   const item=data.trails.find(t=>t.name===run.name)
   const first={...run,item,lift:false,to:run.exit}
   if(item?.status!=='Open')choices=[]
   else if(goal.difficulty&&goal.name===run.name)choices=[[first]]
   else choices=choices.map(path=>[first,...path])
  }
  if(preferred)option=Math.max(0,choices.findIndex(path=>pathId(path)===preferred))
  option=Math.min(option,Math.max(0,choices.length-1))
  present(fit)
 }
 function refresh(){
  if(!goal)return
  const next=data[goal.difficulty?'trails':'lifts'].find(t=>t.name===goal.name)
  if(!next)return clear(false)
  goal=next;selected=next
  if(panel.querySelector('.origins'))return
  plan(false,pathId(choices[option]))
 }
 function stepHTML(e,i){
  const grade=e.lift?'':e.item.difficulty
  return '<li><b style="--tone:'+(e.lift?'#233f60':colors[grade])+'">'+(i+1)+'</b>'+
   (e.lift?chair:shape(grade))+'<span>'+esc(labelStep(e))+'</span>'+
   (e.lift?'<small>Open</small>':e.item.groomed?'<small class="confirmed">Groomed</small>':'<small>'+(e.item.groomed===false?'Not groomed':'No report')+'</small>')+'</li>'
 }
 function present(fit=true){
  const start=startKey(),trail=!!goal.difficulty
  const end=exitKey(goal),path=choices[option]
  const fallback=edges.filter(e=>!e.lift&&e.name===goal.name&&!e.part).map(e=>stations[e.from]).filter(Boolean)[0]
  const destination=esc(goal.name)+(trail?'':' base')
  const row='<div class="trip-title">'+(trail?shape(goal.difficulty):chair)+'<strong>'+destination+'</strong>'+badge(goal.status)+'<button data-action="close" aria-label="Close route">'+icons.x+'</button></div>'
  const startLabel=gpsMode()?('GPS / '+(Skier.current?.run?.name||Skier.current?.station||startName(start)||'Choose a start')):originLabel||startName(start)
  const from='<button class="from" data-action="from">From <b>'+esc(startLabel)+'</b>'+icons['chevron-down']+'</button>'
  let body=''
  if(goal.status!=='Open')body='<p>This '+(trail?'run':'lift')+' is '+label(goal.status).toLowerCase()+'. No route suggested.</p>'
  else if(!start)body='<p>'+(Skier.current?.direction?'Outside the resort.':Skier.current?'GPS cannot identify a reliable starting point here.':Skier.enabled()?'Waiting for GPS.':'Tap the GPS arrow to update your position.')+' Tap From to choose a starting point.</p>'
  else if(!path)body='<p>No mapped open route from '+esc(startLabel)+'. '+(trail&&fallback?'Mapped access near '+esc(fallback)+'. ':'')+'Check the start or ask mountain staff.</p>'
  else if(!path.length)body='<p>This lift loads at your starting area. Follow signs for '+esc(goal.name)+'.</p>'
  else{
   if(choices.length>1){
    const titles=choices.map((c,i)=>{
     const unique=c.find(e=>choices.every((other,j)=>i===j||!other.some(step=>step.name===e.name)))
     const diff=c.find((e,k)=>choices.some(other=>other[k]?.name!==e.name))
     return short((unique||diff||c[0]).name)
    })
    const duplicate=titles.filter((title,i)=>titles.indexOf(title)!==i)
    for(const title of duplicate){
     const subset=choices.filter((_,i)=>titles[i]===title)
     for(const [i,c] of choices.entries())if(titles[i]===title){
      const unique=c.find(e=>subset.every(other=>other===c||!other.some(step=>step.name===e.name)))
      if(unique)titles[i]=short(unique.name)
     }
    }
    body+='<div class="alternatives">'+titles.map((title,i)=>'<button data-option="'+i+'" aria-pressed="'+(i===option)+'">Via '+esc(title)+'</button>').join('')+'</div>'
   }
   body+='<ol>'+path.map(stepHTML).join('')+'</ol>'
   if(path.some(e=>!e.lift&&['Black','DoubleBlack'].includes(e.item.difficulty)))body+='<p>Includes expert or advanced terrain.</p>'
  }
  if(trail&&routes.areas[goal.name])body+='<small>Approximate area only</small>'
  if(!path&&goal.status==='Open'&&trail)body+=grooming(goal)
  if(!position(goal))body+='<small>Location unavailable on this map.</small>'
  const next=start&&end&&!(trail&&end===start)&&goal.status==='Open'&&(!trail||path)?'<button class="next" data-start="'+end+'">'+(trail?'Start at '+esc(startName(end)):'Start at top of '+esc(short(goal.name)))+' →</button>':''
  const previousScroll=fit?0:panel.scrollTop
  panel.innerHTML=row+from+body+next+'<small class="caution"></small>'
  warning()
  panel.scrollTop=previousScroll
  paint(fit)
 }
 function warning(){
  const el=panel.querySelector('.caution')
  if(!el)return
  const live=navigator.onLine&&$('live').textContent==='Live'&&Date.now()-Date.parse(data.date)<900000
  el.textContent=live?'Map estimate. Follow posted signs and closures.':'Saved or delayed report. Confirm conditions before leaving.'
  el.classList.toggle('old',!live)
 }
 function pickStart(){
  const list=Object.entries(stations).sort((a,b)=>a[1].localeCompare(b[1]))
  const items=[['gps','Use my GPS location'],['','Automatic by destination'],['village','Mountain Village'],['canyons','Canyons Village'],['town','Town Lift plaza'],['red','Red Pine Lodge'],['summit','Summit House']]
  for(const [name,[,base,top]] of Object.entries(lifts).sort()){
   items.push([top,name+' top'],[base,name+' base'])
  }
  for(const [key,name]of list)if(!items.some(v=>v[0]===key))items.push([key,name])
  panel.innerHTML='<div class="trip-title"><strong>Where are you?</strong><button data-action="back" aria-label="Back to route">'+icons.x+'</button></div><input placeholder="Find a lift, lodge or village" aria-label="Search starting points" type="search"><div class="origins"></div>'
  const input=panel.querySelector('input')
  const update=()=>{
   const text=input.value.trim().toLowerCase()
   const matches=items.filter(([,s])=>text.split(/\s+/).every(q=>s.toLowerCase().includes(q)))
   panel.querySelector('.origins').innerHTML=matches.map(([id,s])=>'<button data-origin="'+id+'">'+esc(s)+'</button>').join('')||'<p>Try a lift or village name.</p>'
  }
  input.oninput=update;update()
  if(!mobile.matches)input.focus()
 }
 panel.onclick=e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  const d=btn.dataset
  if(d.action==='close')clear()
  else if(d.action==='from')pickStart()
  else if(d.action==='back')plan()
  else if('option' in d){option=+d.option;present()}
  else if(d.origin==='gps'){Skier.start();if(Skier.enabled())useGPS()}
  else if('origin'in d){origin=d.origin||null;originLabel=origin?btn.textContent:null;if(!origin)Skier.stop();option=0;plan()}
  else if(d.start){originLabel=null;origin=d.start;clear();hint()}
 }
 function hint(){
  if(!origin||goal)return
  $('key').innerHTML='<button class="origin-note" title="Clear start">From '+esc(originLabel||startName(origin))+' / Tap a destination '+icons.x+'</button>'
  $('key').querySelector('button').onclick=()=>{originLabel=null;origin=null;render()}
 }
 function geometry(e){
  const pts=e.lift?routes.lifts[e.line]:routes.paths[e.name]
  if(!pts)return []
  const temp=document.createElementNS(svg.namespaceURI,'path')
  temp.setAttribute('d',dPath(pts))
  const len=temp.getTotalLength()
  const [a,b]=e.range||[0,1]
  const points=[]
  const count=Math.max(8,Math.ceil(len*(b-a)/3))
  for(let i=0;i<=count;i++){
   const p=temp.getPointAtLength(len*(a+(b-a)*i/count))
   points.push([p.x,p.y])
  }
  if(e.reverse||(!e.lift&&!e.range&&points[0][1]>points.at(-1)[1]))points.reverse()
  return points
 }
 function paint(fit){
  if(!goal)return
  const points=[],marks=[]
  let lines=''
  stops.clearLayers()
  const path=choices[option]||[]
  for(const [i,e] of path.entries()){
   const pts=geometry(e)
   if(!pts.length)continue
   points.push(...pts)
   const d=dPath(pts),ink=e.lift?'#233f60':colors[e.item.difficulty]
   lines+='<path d="'+d+'" stroke="white" stroke-width="9"/><path d="'+d+'" stroke="'+ink+'" stroke-width="5" '+(e.lift?'stroke-dasharray="7 6"':'')+'/>'
   marks.push([pts[Math.floor(pts.length*.49)],ink,i+1,labelStep(e)])
  }
  const xy=position(goal)
  if(xy)points.push(xy)
  if(!path.length&&goal.difficulty&&routes.paths[goal.name]){
   const pts=routes.paths[goal.name]
   points.push(...pts.map(p=>p.slice(-2)))
   lines+='<path d="'+dPath(pts)+'" stroke="'+color(goal)+'" stroke-width="6"/>'
  }
  if(xy&&(!goal.difficulty||!path.length||routes.areas[goal.name]))marks.push([xy,'#172942','⚑',goal.name])
  overlay.innerHTML=lines
  for(const [pos,ink,num,title]of marks){
   const icon=L.divIcon({className:'',iconSize:[25,25],html:'<div class="step-pin" style="background:'+ink+'">'+num+'</div>'})
   L.marker(coord(pos),{icon,title,interactive:false,keyboard:false,zIndexOffset:800}).addTo(stops)
  }
  if(fit&&points.length){
   map.stop()
   const phone=mobile.matches
   map.fitBounds(L.latLngBounds(points.map(coord)),{paddingTopLeft:phone?[40,44]:[420,55],paddingBottomRight:[phone?65:94,Math.min(innerHeight*.54,panel.offsetHeight+52)],maxZoom:2.35,animate:false})
  }
 }
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&goal)clear()})
 window.addEventListener('offline',warning)
 map.on('click',()=>{if(goal)clear()})
 function snapshot(){
  return {origin,originLabel,home,path:pathId(choices[option]),scroll:panel.scrollTop,
   picker:panel.querySelector('input')?.value,
   destination:goal&&{name:goal.name,kind:goal.difficulty?'trails':'lifts'}}
 }
 function restore(saved){
  if(!saved)return
  origin=Object.hasOwn(stations,saved.origin)?saved.origin:null
  originLabel=origin&&typeof saved.originLabel==='string'?saved.originLabel:null
  const dest=saved.destination
  const item=dest&&['lifts','trails'].includes(dest.kind)&&data[dest.kind].find(t=>t.name===dest.name)
  if(!item){hint();return}
  if(!Number.isFinite(saved.home?.center?.lat)||!Number.isFinite(saved.home?.center?.lng)||!Number.isFinite(saved.home?.zoom))saved.home=null
  focus(item,saved)
  if(typeof saved.picker==='string'){
   pickStart()
   const input=panel.querySelector('input')
   input.value=saved.picker;input.oninput()
  }
  panel.scrollTop=saved.scroll||0
 }
 return {focus,clear,refresh,hint,station,warning,locationChanged,useGPS,snapshot,restore}
})()
