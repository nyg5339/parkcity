// Geographic distances are measured in local metres. The illustrated map is
// used only for drawing, never for identifying the closest lift or run.
const SkiLocation=(()=>{
 const meters=([x,y])=>[(x+111.55)*84590,(y-40.65)*111050]
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
 function nearest(q,path){
  let dist=Infinity,along=0,total=0
  for(let i=1;i<path.length;i++){
   const [x,y]=path[i-1],dx=path[i][0]-x,dy=path[i][1]-y,len=Math.hypot(dx,dy)
   if(!len)continue
   const f=Math.min(1,Math.max(0,((q[0]-x)*dx+(q[1]-y)*dy)/(len*len)))
   const d=Math.hypot(q[0]-x-f*dx,q[1]-y-f*dy)
   if(d<dist){dist=d;along=total+f*len}
   total+=len
  }
  return {dist,f:total?along/total:0}
 }
 function bearing(lon,lat){
  const rad=Math.PI/180,p=40.65*rad,l=lat*rad,d=(lon+111.55)*rad
  const a=Math.sin((l-p)/2)**2+Math.cos(p)*Math.cos(l)*Math.sin(d/2)**2
  const angle=Math.atan2(Math.sin(d)*Math.cos(l),Math.cos(p)*Math.sin(l)-Math.sin(p)*Math.cos(l)*Math.cos(d))
  return {angle,km:12742*Math.asin(Math.sqrt(Math.min(1,a))),compass:['N','NE','E','SE','S','SW','W','NW'][Math.round(angle*4/Math.PI+8)%8]}
 }
 function create(geo,planner,routes){
  const stations=[],tracks=[]
  geo.cables.forEach((line,index)=>{
   const [name,spec]=Object.entries(planner.lifts).find(([,l])=>l[0]===index)||[]
   if(!spec)return
   const [,base,top,reverse]=spec
   const path=routes.lifts[index]
   const a=path[0],b=path.at(-1).slice(-2)
   stations.push({key:base,label:name+' base',point:line[0],xy:reverse?b:a},{key:top,label:name+' top',point:line.at(-1),xy:reverse?a:b})
   tracks.push({line,path,reverse,lift:true})
  })
  for(const [name,line,exit]of geo.runs){
   const path=routes.paths[name]
   if(path)tracks.push({line,name,path,exit,reverse:path[0][1]>path.at(-1).at(-1)})
  }
  return function match({longitude,latitude,accuracy}){
   const q=meters([longitude,latitude]),direction=bearing(longitude,latitude)
   const far={direction,accuracy}
   if(direction.km>9)return far
   const near=stations.map(s=>({...s,dist:distance(q,s.point)})).sort((a,b)=>a.dist-b.dist)
   const station=near[0],second=near.find(s=>s.key!==station.key)
   const precise=accuracy<=35
   const canStart=precise&&station.dist+accuracy<=75&&second.dist-station.dist>Math.max(8,accuracy)
   if(station.dist<50||canStart)return {xy:station.xy,station:canStart?station.label:null,start:canStart?station.key:null,accuracy}
   const sorted=tracks.map(t=>({...t,...nearest(q,t.line)})).sort((a,b)=>a.dist-b.dist)
   const closest=sorted[0]
   let unknown=Infinity
   for(const line of geo.other)unknown=Math.min(unknown,nearest(q,line).dist)
   if(Math.min(station.dist,closest.dist,unknown)>100)return far
   if(closest.dist<40&&closest.dist<=unknown){
    const {path,reverse,name,exit,f,dist}=closest
    const safe=accuracy<=20&&dist<=20&&Math.min(unknown,sorted[1].dist)-dist>Math.max(10,accuracy)
    const run=safe&&exit&&f<.97?{name,exit,reverse,range:reverse?[0,1-f]:[f,1]}:null
    return {path,fraction:reverse?1-f:f,run,start:run?.exit,accuracy}
   }
   // Outside an identified line use an approximate position only.
   const weighted=near.slice(0,4).map(s=>({...s,w:1/s.dist**2}))
   const sum=weighted.reduce((a,s)=>a+s.w,0)
   return {xy:[0,1].map(i=>weighted.reduce((a,s)=>a+s.xy[i]*s.w,0)/sum),accuracy}
  }
 }
 function edge(rect,dx,dy){
  const {left,top,right,bottom}=rect
  const w=(right-left)/2,h=(bottom-top)/2
  const factor=Math.min(w/Math.abs(dx||1e-9),h/Math.abs(dy||1e-9))
  return [left+w+factor*dx,top+h+factor*dy]
 }
 return {create,edge}
})()
if(typeof module!=='undefined')module.exports=SkiLocation
