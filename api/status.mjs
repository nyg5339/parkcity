export const source='https://www.parkcitymountain.com/the-mountain/mountain-conditions/terrain-and-lift-status.aspx?difficulty=green%2Cblue%2Cblack%2Cdoubleblack%2Cterrainpark'
export function parse(html){
 const raw=[...html.matchAll(/FR\.TerrainStatusFeed\s*=\s*([^\r\n]+)/g)].at(-1)?.[1]
 const data=JSON.parse(raw?.trim().replace(/;$/,''))
 if(!data.IsSuccessful||data.ResortId!==14||!data.Lifts.length)throw Error('Missing lift data')
 const trails=data.GroomingAreas.flatMap(a=>a.Trails.map(t=>({name:t.Name,area:a.Name,status:t.IsOpen?'Open':'Closed',groomed:t.IsGroomed,difficulty:t.Difficulty})))
 if(!trails.length)throw Error('Missing trails')
 return {date:new Date(data.Date).toISOString(),lifts:data.Lifts.map(l=>({name:l.Name,area:l.Mountain,status:l.Status,close:l.CloseTime})),trails}
}
async function update(){
 const response=await fetch(source,{signal:AbortSignal.timeout(15000),headers:{'Cache-Control':'no-cache'}})
 if(!response.ok)throw Error(response.status)
 return parse(await response.text())
}
let pending
export default async function status(req,res){
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Type','application/json')
  try{pending??=update().finally(()=>pending=null);res.end(JSON.stringify(await pending))}
  catch(err){console.error(err);res.writeHead(502).end('{}')}
  return
}
