const Skier=(()=>{
 const button=$('gps'),bubble=$('skier'),note=$('gps-note')
 let centered=false,recenter=false,requestId=0,restorePending=true
 const preference='park-city-gps-mode'
 function remember(mode){
  try{
   if(mode)sessionStorage.setItem(preference,mode)
   else sessionStorage.removeItem(preference)
  }catch{}
 }
 function restore(){
  if(!restorePending||!routes)return
  restorePending=false
  let mode
  try{mode=sessionStorage.getItem(preference)}catch{return}
  if(mode==='watch')start()
  else if(mode==='center'){centered=true;Trips.locationChanged();button.onclick()}
 }
 let watch=null,location=null,project,expiry,messageTimer,waiting,renewal
 const enabled=()=>watch!==null
 function say(text){
  note.textContent=text
  note.hidden=false
  clearTimeout(messageTimer)
  messageTimer=setTimeout(()=>note.hidden=true,5200)
 }
 function position(){
  if(!location)return
  const phone=mobile.matches
  const trip=$('trip'),drawer=$('panel')
  const bottom=phone?Math.min(trip.hidden?drawer.getBoundingClientRect().top-79:trip.getBoundingClientRect().top-30,innerHeight-32):
   Math.min(trip.hidden?innerHeight-87:trip.getBoundingClientRect().top-34,innerHeight-38)
  const rect={left:phone?30:413,right:innerWidth-32,top:38,bottom:Math.max(80,bottom)}
  let x,y,angle
  if(location.direction){
   angle=location.direction.angle-Math.PI/2
   ;[x,y]=SkiLocation.edge(rect,Math.cos(angle),Math.sin(angle))
  }else{
   const p=map.latLngToContainerPoint(coord(location.xy))
   x=p.x;y=p.y
   if(x<rect.left||x>rect.right||y<rect.top||y>rect.bottom){
    const dx=x-(rect.left+rect.right)/2,dy=y-(rect.top+rect.bottom)/2
    angle=Math.atan2(dy,dx)
    ;[x,y]=SkiLocation.edge(rect,dx,dy)
   }
  }
  const nav=button.closest('nav').getBoundingClientRect()
  if(x>nav.left-32&&y<nav.bottom+28)x=nav.left-34
  bubble.classList.toggle('outside',angle!==undefined)
  bubble.style.setProperty('--angle',(angle||0)+'rad')
  bubble.style.left=x+'px'
  bubble.style.top=y+'px'
 }
 function description(){
  if(!location)return 'Waiting for GPS…'
  const {direction,accuracy,run,start}=location
  if(direction)return 'Outside the ski area. About '+Math.max(1,Math.round(direction.km))+' km '+direction.compass+' of Park City Mountain. Choose a route start.'
  const prefix='Estimated position. GPS ±'+Math.round(accuracy)+' m. '
  return prefix+(start?'Near '+(run?.name||location.station||Planner.stations[start])+'. Check your starting point.':'Check your position on the mountain.')
 }
 function notify(){
  bubble.hidden=!location
  if(location){
   bubble.title=description()+' Tap to turn GPS off.'
   bubble.setAttribute('aria-label',bubble.title)
   position()
  }
  Trips.locationChanged()
 }
 function clear(){
  clearTimeout(expiry)
  clearTimeout(waiting)
  clearTimeout(renewal)
  location=null
  notify()
 }
 function stop(){
  centered=false
  remember(null)
  suspend()
 }
 function suspend(){
  if(enabled())navigator.geolocation.clearWatch(watch)
  watch=null
  requestId++
  busy(false)
  button.classList.remove('watching')
  clear()
 }
 function projectFix(fix){
  if(!Number.isFinite(fix.timestamp)||Date.now()-fix.timestamp>30000||
     ![fix.coords.latitude,fix.coords.longitude,fix.coords.accuracy].every(Number.isFinite)||
     fix.coords.accuracy>100||fix.coords.accuracy<0)return null
  project??=SkiLocation.create(SkiCoordinates,Planner,routes)
  const next=project(fix.coords)
  if(next.path){
   const line=document.createElementNS(svg.namespaceURI,'path')
   line.setAttribute('d',dPath(next.path))
   const pt=line.getPointAtLength(line.getTotalLength()*next.fraction)
   next.xy=[pt.x,pt.y]
  }
  return next
 }
 function found(fix){
  if(!enabled()||Date.now()-fix.timestamp>30000)return
  clearTimeout(waiting)
  if(!routes){
   waiting=setTimeout(()=>found(fix),500)
   return
  }
  const next=projectFix(fix)
  if(!next){say('GPS accuracy is low. Waiting for a clearer signal.');return}
  const first=!location
  location=next
  clearTimeout(expiry)
  expiry=setTimeout(()=>{clear();say('GPS fix expired. Waiting for a new position.')},Math.max(1,60000-(Date.now()-fix.timestamp)))
  clearTimeout(renewal)
  const id=watch
  // A stationary phone may not emit watch updates. Request a fresh fix before expiry.
  renewal=setTimeout(()=>{
   if(id===watch)navigator.geolocation.getCurrentPosition(
    pos=>{if(id===watch)found(pos)},err=>{if(id===watch&&err.code===1)failed(err)},
    {enableHighAccuracy:true,maximumAge:5000,timeout:12000})
  },40000)
  notify()
  if(first){
   if(recenter&&next.xy&&$('trip').hidden){
    if(mobile.matches)$('panel').classList.add('folded')
    center()
   }
   recenter=false
   say(description())
  }
 }
 function center(){
  if(!location?.xy)return
  const trip=$('trip'),phone=mobile.matches
  if(phone&&trip.hidden)$('panel').classList.add('folded')
  const left=phone?0:$('panel').getBoundingClientRect().right
  const bottom=trip.hidden?$('key').getBoundingClientRect().top:trip.getBoundingClientRect().top
  const z=Math.max(map.getZoom(),1.35)
  map.stop()
  const offset=[left/2,(bottom-innerHeight)/2]
  map.setView(map.unproject(map.project(coord(location.xy),z).subtract(offset),z),z,{animate:false})
  position()
 }
 function failed(error){
  if(!enabled())return
  if(error.code===1){stop();say('Location access denied. Allow location in browser settings or select a start.')}
  else{clear();say('No reliable GPS fix. Waiting for a signal.')}
 }
 function start(centerOnFix=true){
  if(!navigator.geolocation||!window.isSecureContext){say('GPS needs HTTPS and location access.');return}
  if(enabled())return
  restorePending=false
  requestId++
  busy(false)
  clear()
  recenter=centerOnFix
  say('Finding your location…')
  try{
   watch=navigator.geolocation.watchPosition(found,failed,{enableHighAccuracy:true,maximumAge:10000,timeout:20000})
   remember('watch')
   button.classList.add('watching')
   Trips.locationChanged()
  }catch{stop();say('Location unavailable. Choose a starting point.')}
 }
 function busy(value){
  button.disabled=value
  button.setAttribute('aria-busy',String(value))
 }
 // Use one fix for automatic routing. Explicit route origins still take priority.
 button.onclick=()=>{
  if(!navigator.geolocation||!window.isSecureContext){say('Location needs a secure browser with GPS access.');return}
  if(!routes){say('The map is still loading. Try again shortly.');return}
  restorePending=false
  const id=++requestId
  busy(true)
  say('Finding your location…')
  function fail(err){
   if(id!==requestId)return
   busy(false)
   if(err.code===1)stop()
   say(err.code===1?'Location denied. Allow location for this site in browser settings.':'Location unavailable. Try again with a clearer GPS signal.')
  }
  try{
   navigator.geolocation.getCurrentPosition(fix=>{
    if(id!==requestId)return
    busy(false)
    const next=projectFix(fix)
    if(!next){say('GPS accuracy is low. Try again outdoors.');return}
    if(!next.xy){
     if(!enabled())stop()
     say('Outside Park City Mountain. Map unchanged.')
     return
    }
    if(enabled())found(fix)
    else{
     centered=true
     remember('center')
     location=next
     clearTimeout(expiry)
     expiry=setTimeout(clear,60000)
     notify()
    }
    center()
    say(description())
   },fail,{enableHighAccuracy:true,maximumAge:5000,timeout:15000})
  }catch{fail({})}
 }
 bubble.onclick=()=>{
  stop();say('GPS off.')
 }
 map.on('move zoom resize',position)
 new ResizeObserver(position).observe($('panel'))
 new ResizeObserver(position).observe($('trip'))
 window.addEventListener('pagehide',()=>{restorePending=true;suspend()})
 window.addEventListener('pageshow',e=>{if(e.persisted)restore()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&enabled()&&!location){stop();start(false)}})
 return {enabled,start,stop,restore,usingGPS:()=>enabled()||centered,get current(){return location}}
})()

startMap()
