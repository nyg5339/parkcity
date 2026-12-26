// Schematic mountain backdrop. Only the trail and lift layer carries route geometry.
function terrain(){
 let seed=512
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const ridge=[[-900,340],[-200,315],[35,372],[106,290],[207,122],[290,110],[400,44],[506,62],[586,27],[765,94],[922,221],[998,257],[1156,200],[1270,224],[1351,205],[1480,96],[1550,134],[1594,228],[1688,255],[1796,324],[1890,332],[1990,275],[2130,359],[2320,277],[3200,200]]
 const rough=(pts,n=3,depth=.09)=>{
  for(let j=0;j<n;j++)pts=pts.flatMap(([x,y],i)=>{
   if(!i)return [[x,y]]
   const [a,b]=pts[i-1]
   return [[(x+a)/2,(b+y)/2+Math.hypot(x-a,y-b)*(rand()-.5)*depth],[x,y]]
  })
  return pts.map(p=>p.map(Math.round).join(',')).join(' ')
 }
 let svg='<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#a5d3ef"/><stop offset="1" stop-color="#f2fbff"/></linearGradient><linearGradient id="snow" x2=".1" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#e1f0f7"/></linearGradient><g id="fir"><path d="M0 -16L-4 -7H-2L-6 -2H-4L-8 5H8L4 -2H6L2 -7H4Z" fill="#a4c6d3"/><path d="M0 -16L-4 -7H-2L-6 -2H-4L-8 5H0Z" fill="#d3e7ee"/></g></defs>'
 svg+='<rect x="-2000" y="-1800" width="6000" height="5000" fill="#a5d3ef"/><rect x="-2000" y="-300" width="6000" height="600" fill="url(#sky)"/>'
 for(let j=0;j<2;j++){
 const far=Array.from({length:60},(_,i)=>[i*95-1500,rand()*145-131+j*81])
 svg+='<polygon fill="'+['#c9e4f5','#dceef9'][j]+'" points="'+rough(far,4,.35)+' 4000,3200 -2000,3200"/>'
 }
 svg+='<polygon fill="url(#snow)" points="'+rough(ridge,4,.18)+' 4000,3200 -2000,3200"/>'
 for(const [[x,y],i] of ridge.map((p,i)=>[p,i]).slice(1)){
 const [a,b]=ridge[i-1],h=135+rand()*300
 svg+='<polygon fill="#c9dfed" opacity=".52" points="'+rough([[a,b],[x,y],[x-44,y+h*.68],[(x+a)/2,y+h*.35],[a-120,b+h]],3,.12)+'"/>'
 svg+='<polygon fill="#b8d7e9" opacity=".37" points="'+rough([[x,y],[x+38,y+h*.47],[x-10,y+h*.28],[x-48,y+h*.61]],3)+'"/>'
 }
 for(const [x,y,w,h] of [[0,395,122,335],[157,240,60,180],[352,125,54,195],[482,125,127,220],[739,240,175,346],[868,304,74,269],[813,595,125,201],[1035,324,90,215],[1349,145,88,150],[1516,209,74,218],[1788,350,110,338],[2020,380,119,339],[1140,763,311,173],[574,766,220,248],[212,910,235,239],[1870,868,244,169],[-250,600,238,659],[2250,488,249,614]]){
 svg+='<g opacity=".47">'
 for(let i=0;i<Math.min(155,w*h/290);i++){
 const u=x+(rand()-.5)*w,v=y+rand()*h
 svg+='<use href="#fir" transform="translate('+Math.round(u-v*.085+y*.085)+' '+Math.round(v)+') scale('+(rand()*.76+.45).toFixed(2)+')"/>'
 }
 svg+='</g>'
 }
 for(const [x,y]of [[300,850],[1408,904],[1460,937],[80,826],[1080,590],[1524,568],[162,841]]){
 for(let i=0;i<11;i++){
 const u=Math.round(x+rand()*82-35),v=Math.round(y+rand()*36)
 svg+='<path fill="#c3d9e6" stroke="#fff" stroke-width="2" d="M'+u+' '+v+'v-11l9-6 10 6v11Z"/>'
 }}
 return svg
}
