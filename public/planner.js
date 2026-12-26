// Directed junctions read from the winter diagram. Never infer a connection
// from two lines crossing, or use an arbitrary nearest point on the drawing.
const Planner=(()=>{
const stations={
 village:'Mountain Village',canyons:'Canyons Village',town:'Town Lift plaza',silverStar:'Silver Star base',
 bonanza:'Bonanza base',summit:'Summit House',mid:'Mid Mountain Lodge',miners:'Miners Camp',
 king:'King Con base',thaynes:'Thaynes base',jupiter:'Jupiter base',
 red:'Red Pine Lodge',tomb:'Tombstone base',peak:'Peak 5 / 9990 base',
 iron:'Iron Mountain base',dream:'Dreamcatcher base',day:'Day Break base',
 sun:'Sun Peak base',condor:'Super Condor base',frost:'Frostwood base',sky:'Skyway base'
}
// Diagram cable index, loading area, unloading area, reverse drawing order.
const lifts={
 'Silver Star Lift':[0,'silverStar','starTop'],
 'Town Lift':[1,'town','townTop'],
 'Quicksilver MV Side':[2,'miners','quicksilver'],
 'Quicksilver CV Side':[2,'quicksilver','miners',1],
 'Red Pine Gondola':[3,'canyons','red',1],
 'Frostwood Gondola':[4,'frost','canyons'],
 'Skyway Gondola':[5,'sky','canyons'],
 'Flat Iron':[6,'quicksilver','flatTop'],
 Timberline:[7,'iron','tomb'],
 'PayDay Lift':[8,'village','pay',1],
 'Bonanza Lift':[9,'bonanza','summit'],
 'Pioneer Lift':[10,'mid','pioneer'],
 "McConkey's Lift":[11,'mid','mc'],
 'Thaynes Lift':[12,'thaynes','pioneer',1],
 'Motherlode Lift':[13,'mother','summit',1],
 'Silverlode Lift':[14,'miners','summit',1],
 'Crescent Lift':[15,'village','crescent'],
 'First Time Lift':[16,'village','first'],
 '3 Kings Lift':[17,'village','three'],
 'Eagle Lift':[18,'village','eagle'],
 'King Con Lift':[19,'king','kingTop',1],
 'Jupiter Lift':[20,'jupiter','jupTop',1],
 'Iron Mtn. Express':[21,'iron','ironTop',1],
 Dreamscape:[22,'day','cloud',1],
 'Day Break':[23,'day','breakTop'],
 Dreamcatcher:[24,'dream','cloud',1],
 'High Meadow':[26,'red','meadow'],
 'Saddleback Express':[27,'red','saddle'],
 'Peak 5':[28,'peak','five',1],
 '9990 Express':[29,'peak','ninety'],
 'Tombstone Express':[30,'tomb','tombTop',1],
 'Orange Bubble Express':[31,'canyons','orange',1],
 'Sun Peak Express':[32,'sun','sunTop',1],
 'Super Condor Express':[33,'condor','condorTop',1],
 'Over and Out':[35,'tomb','over'],
 'Sunrise Gondola':[36,'canyons','red']
}
const edges=[]
for(const [name,[line,from,to,reverse]] of Object.entries(lifts)){
 stations[from]??=name+' base'
 stations[to]??=name+' top'
 edges.push({name,from,to,line,reverse,lift:true})
}
const sections={}
function runs(from,to,...names){
 for(const name of names)edges.push({from,to,name,lift:false})
}
// Intermediate junctions allow joining a run below its start without
// suggesting that the skier can go uphill to reach the full run.
function split(name,nodes,breaks){
 for(let i=0;i<nodes.length-1;i++){
  const e={from:nodes[i],to:nodes[i+1],name,lift:false,part:i,range:[breaks[i],breaks[i+1]]}
  edges.push(e)
  ;(sections[name]??=[]).push(e)
 }
}
runs('pay','bonanza','Bonanza Access')
runs('pay','village','Treasure Hollow','Homerun (Lower)','PayDay Run')
runs('pay','drift','Drift')
runs('drift','village','Blanche')
runs('townTop','bonanza','Bonanza Access')
runs('townTop','town',"Quit 'N Time",'Creole')
runs('townTop','village','PayDay Run')
runs('crescent','kingTop','King Con Access')
runs('crescent','village','Crescent','Silver King',"Willy's Run",'Silver Skis')
runs('crescent','bonanza','Silver Queen')
runs('first','village','First Time Run')
runs('three','village','3 Kings')
runs('eagle','village',"Picabo's",'Commitment')
runs('starTop','silverStar','Silver Star')
runs('king','silverStar','Silver Star')
runs('summit','mid','Mid-Mountain')
runs('summit','bonanza',"Jonesy's")
split('Homerun (Full)',['summit','fork','bonanzaFork','pay','village'],[0,.24,.4,.55,1])
runs('bonanzaFork','bonanza','Bonanza')
split('Claimjumper',['fork','rose','miners'],[0,.49,1])
runs('rose','kingTop','Rosebud')
runs('fork','assessment','Assessment')
edges.push({from:'assessment',to:'miners',name:'Claimjumper',lift:false,part:1,range:[.61,1]})
runs('summit','assessment','Hidden Splendor')
runs('summit','detonator',"Mel's Alley")
runs('detonator','miners','Detonator')
runs('summit','mother',"Parley's Park",'Sunnyside','Prospector')
runs('summit','thaynes','Single Jack','Double Jack')
runs('mid','bonanza','Flat Iron')
runs('mid','bonanzaFork','Shortline')
runs('mc','mid','Georgeanna','Powder Monkey','Tycoon')
runs('pioneer','wood','Comstock','Red Fox','Hawkeye','Sampson')
runs('wood','mid','Woodside','Mid-Mountain Cutoff')
runs('pioneer','thaynes','Keystone','Thaynes','The Hoist')
runs('pioneer','jupiter','Jupiter Access')
runs('thaynes','king','Thaynes Canyon')
runs('kingTop','miners','King Con Run')
runs('kingTop','broadway','High Card','Chance','Courchevel','Sitka')
runs('broadway','king','Broadway')
runs('broadway','king','Hot Spot')
runs('kingTop','hot','Liberty','Eureka','Monitor')
runs('hot','king','Hot Spot')
runs('kingTop','eagle','King Con Ridge')
runs('eagle','king','Temptation')
runs('miners','king','Broadway')
runs('miners','king','Hot Spot')
runs('red','tomb','Chicane')
runs('saddle','red','Snow Dancer')
runs('saddle','main','Kokopelli','Painted Horse')
runs('main','red','Mainline')
runs('meadow','red','Mellow Moose','Alley Cat','Hidden Bear')
runs('orange','main','Upper Mainline')
runs('orange','sun','Echo')
runs('tombTop','tomb','Another World')
runs('tombTop','red','Red Pine Road')
runs('tombTop','peak','Silver Spur')
runs('tombTop',null,'Cloud 9')
runs('chicane','tomb','Tombstone Alley')
edges.push({from:'red',to:'chicane',name:'Chicane',lift:false,part:1,range:[0,.25]})
runs('peak','south','Rhapsody','Escape')
runs('south','another','South Fork')
edges.push({from:'another',to:'tomb',name:'Another World',lift:false,part:1,range:[.62,1]})
runs('five','crown','Upper Crowning Glory')
runs('crown','south','Middle Crowning Glory')
runs('five','day','Upper Harmony')
runs('sunTop','sun','Eclipse')
runs('sun','condor','Flume')
runs('condorTop','apex','Upper Apex Ridge')
runs('apex','condor','Apex Ridge')
runs('condorTop','boa','Upper Boa')
runs('boa','condor','Lower Boa')
runs('condor','canyons','Willow Draw')
runs('quicksilver','white','The Highway')
runs('white','ironTop','Upper White Pine')
runs('white','dream','White Pine')
runs('dream','iron','Cascade')
runs('ironTop','iron','Double Nickel','Mercury','Silver Streak','Copperhead')
runs('cloud','day','Alpenglow','Bliss','Déjà Vu')
runs('cloud',null,'Twilight')
runs('breakTop','day','Dawn')
// Access to the start of a trail only. These edges never create a
// through connection when the diagram does not establish the exit.
const access={
 summit:['Blaster','Muckers','Mid-Mountain Meadows','Lost Prospector','Powder Keg','Dynamite','Newport',"Mikey's",'Glory Hole',"Fool's Gold",'Belmont'],
 wood:['10th Mountain'],broadway:['Road to Thaynes Canyon'],
 fork:['Short Fuse'],crescent:["Erika's Gold",'1/4 Load','1/2 Load','Shaft'],pay:['Waterfall','Dividend','Lower Silver Skis'],
 kingTop:['Gotcha Cut-Off'],pioneer:['Lucky Boy','Pioneer'],mc:['Buckeye','Sundog'],
 red:['Sweet Pea'],saddle:['Flying Salmon',"Badger's Bypass",'Ecstasy','Pine Draw'],
 tombTop:['Grande','Deschutes','Sidewinder','Encore'],peak:['Power Alley','Ripsaw'],five:['Royal'],south:['Peace','The Drop','Tranquility'],
 quicksilver:["Blaise's Way",'Chrome Alley','Snowonder'],ironTop:['Lead Foot','Iron Man'],
 orange:['Boomer','Broken Arrow'],sunTop:['Transitions Terrain Park']
}
for(const [from,names] of Object.entries(access))for(const name of names)runs(from,null,name)
const cost={Green:1,Blue:2,Black:9,DoubleBlack:18,TerrainPark:15}
function plan(data,start,target,preferences={}){
 const byKind=[new Map(data.trails.map(t=>[t.name,t])),new Map(data.lifts.map(l=>[l.name,l]))]
 const possible=edges.map(e=>({...e,item:byKind[+e.lift].get(e.name)})).filter(e=>e.item?.status==='Open')
 const isTrail=!!target.difficulty
 const goal=isTrail?null:lifts[target.name]?.[1]
 if(target.status!=='Open'||(!isTrail&&!goal))return []
 if(start===goal)return [[]]
 const queue=[{at:start,steps:[],visited:[start],score:0}]
 const found=[],visits={}
 while(queue.length&&found.length<3){
  queue.sort((a,b)=>a.score-b.score)
  const {at,steps,visited,score}=queue.shift()
  if(at===goal&&goal){
   found.push(steps)
   continue
  }
  if((visits[at]??0)>=6||steps.length>=16)continue
  visits[at]=(visits[at]||0)+1
  for(const e of possible){
   if(e.from!==at)continue
   if(isTrail&&!e.lift&&target.name===e.name&&!e.part){
    const result=[...steps,...(sections[e.name]??[e]).map(x=>({...x,item:e.item}))]
    found.push(result)
    break
   }
   if(!e.to||visited.includes(e.to)||e.item.difficulty==='TerrainPark'||(e.lift&&e.name===target.name&&!isTrail))continue
   const grade=e.item.difficulty
   const penalty=e.lift?7:(cost[grade]??12)+(e.item.groomed?0:preferences.groom==='Groomed'?4:1)+
    (preferences.level&&cost[grade]>cost[preferences.level]?12:0)
   queue.push({at:e.to,steps:[...steps,e],visited:[...visited,e.to],score:score+penalty})
  }
 }
 const seen=new Set()
 const rides=path=>path.filter(e=>e.lift).length
 const minRides=Math.min(...found.map(rides))
 const shortest=Math.min(...found.map(path=>path.length))
 return found.map(steps=>steps.reduce((list,e)=>{
  const prev=list.at(-1)
  if(prev&&prev.name===e.name&&prev.range&&e.range){
   prev.range=[prev.range[0],e.range[1]];prev.to=e.to
  }else list.push({...e})
  return list
 },[])).filter(path=>{
  if(rides(path)>minRides+(minRides?1:0)||path.length>shortest+3)return false
  const key=path.map(e=>e.name).join('|')
  if(seen.has(key))return false
  seen.add(key);return true
 })
}
return {stations,lifts,edges,plan}
})()
if(typeof module!=='undefined')module.exports=Planner
