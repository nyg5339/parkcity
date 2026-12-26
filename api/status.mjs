export const source='https://www.parkcitymountain.com/the-mountain/mountain-conditions/terrain-and-lift-status.aspx?difficulty=green%2Cblue%2Cblack%2Cdoubleblack%2Cterrainpark'
export function parse(html){
 const raw=[...html.matchAll(/FR\.TerrainStatusFeed\s*=\s*([^\r\n]+)/g)].at(-1)?.[1]
 if(!raw)throw Error('No resort feed in '+html.length+' characters, title '+html.match(/<title[^>]*>([^<]{1,130})/i)?.[1])
 const data=JSON.parse(raw.trim().replace(/;$/,''))
 if(!data.IsSuccessful||data.ResortId!==14||!data.Lifts.length)throw Error('Missing lift data')
 const trails=data.GroomingAreas.flatMap(a=>a.Trails.map(t=>({name:t.Name,area:a.Name,status:t.IsOpen?'Open':'Closed',groomed:t.IsGroomed,difficulty:t.Difficulty})))
 if(!trails.length)throw Error('Missing trails')
 return {date:new Date(data.Date).toISOString(),lifts:data.Lifts.map(l=>({name:l.Name,area:l.Mountain,status:l.Status,close:l.CloseTime})),trails}
}
async function update(){
 for(const url of [source,source.split('?')[0]]){
  try{
   const response=await fetch(url,{signal:AbortSignal.timeout(9500),headers:{'Accept':'text/html','Accept-Language':'en-US,en;q=0.9','User-Agent':'ParkCityTrailMap/1.0 (+https://parkcity26.vercel.app)'}})
   if(!response.ok)throw Error(response.status)
   return parse(await response.text())
  }catch(error){console.warn(url,error.message)}
 }
 throw Error('Resort feed unavailable')
}
let pending
export default async function status(req,res){
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Type','application/json')
  try{pending??=update().finally(()=>pending=null);res.end(JSON.stringify(await pending))}
  catch(err){console.error(err);res.writeHead(502).end('{}')}
  return
}
