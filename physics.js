// Unit directions in (log V, log p). Either sign is possible for each stroke.
const types = {
 P:['Isobaric',0,'Constant pressure','#116ca8'],
 V:['Isochoric',Infinity,'Constant volume','#9660bd'],
 T:['Isothermal',1,'Constant temperature','#087e72'],
 A:['Adiabatic',5/3,'No heat transfer','#cd541e'],
 L:['Linear',-1,'Pressure ∝ volume','#ab3d69']
}
const examples=['ATV','PTPT','PVA','APV','TPV','PVT','PLV','PVPV','TATA','TVTV','AVAV','APAP']
const R=8.314462618
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0]
function direction(k){
 const b=types[k][1], h=Math.hypot(1,b)
 return k==='V'?[0,1]:[1/h,-b/h]
}
function intersects(a,b,c,d){
 const side=(a,b,c)=>cross([b[0]-a[0],b[1]-a[1]],[c[0]-a[0],c[1]-a[1]])
 return side(a,b,c)*side(a,b,d)<0 && side(c,d,a)*side(c,d,b)<0
}
function solve(order,flip=false){
 const n=order.length
 if(![3,4].includes(n)||[...order].some(k=>!types[k]))throw Error('Invalid strokes')
 for(let i=0;i<n;i++)if(order[i]===order[(i+1)%n])
   return {error:'Strokes '+(i+1)+' and '+((i+1)%n+1)+' follow the same curve. Change one to make a distinct corner. Remember that the last stroke meets the first.'}
 // Canonical rotation keeps the same shape when the starting point changes.
 const rotations=Array.from(order,(_,i)=>order.slice(i)+order.slice(0,i))
 const key=examples.includes(order)?order:examples.find(k=>rotations.includes(k))||rotations.slice().sort()[0]
 const u=[...key].map(direction)
 let best=-1, points
 // Fix first two signed lengths, then solve the 2x2 closure equations.
 // For four strokes, sample the free length ratio to prefer legible corners.
 for(let j=0;j<(n===3?2:720);j++){
   const a=j*Math.PI/(n===3?1:360)
   const lengths=n===3?[Math.cos(a)]:[Math.cos(a),Math.sin(a)]
   const path=[[0,0]]
   function step(i,t){
     const [x,y]=path[i]
     path.push([x+t*u[i][0],y+t*u[i][1]])
   }
   lengths.forEach((v,i)=>step(i,v))
   const v=path[n-2].map(x=>-x), d=cross(u[n-2],u[n-1])
   lengths.push(cross(v,u[n-1])/d,cross(u[n-2],v)/d)
   step(n-2,lengths[n-2])
   const size=lengths.map(Math.abs)
   if(Math.min(...size)<1e-7)continue
   const area=-path.reduce((s,p,i)=>s+cross(p,path[(i+1)%n]),0)
   if(area<=1e-9)continue
   const [A,B,C,D]=path
   if(n===4&&(intersects(A,B,C,D)||intersects(B,C,D,A)))continue
   const score=Math.min(...size)*area/Math.max(...size)**3
   if(score>best){best=score;points=path}
 }
 if(!points)return {error:'This order cannot form a simple clockwise engine with distinct strokes. Try reversing the order or changing a process.'}
 // Point reflection in log space gives the other engine with the same order.
 if(examples.includes(key) && (points[1][0]>0)!==["TATA"].includes(key))points=points.map(([x,y])=>[-x,-y])
 if(flip)points=points.map(([x,y])=>[-x,-y])
 const extent=values=>Math.max(...values)-Math.min(...values)
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),ts=points.map(([x,y])=>x+y)
 const scale=Math.min(Math.log(2)/extent(ts),Math.log(4)/Math.max(extent(xs),extent(ys)))
 const states=Array.from(order,(_,i)=>{
   const k=(i+n-rotations.indexOf(key))%n
   const V=10*Math.exp(scale*(xs[k]-Math.min(...xs)))
   const T=300*Math.exp(scale*(ts[k]-Math.min(...ts)))
   return {V,T,p:R*T/V}
 })
 const strokes=states.map((s,i)=>{
   const e=states[(i+1)%n],k=order[i],b=types[k][1]
   const W=k==='V'?0:k==='T'?R*s.T*Math.log(e.V/s.V):R*(e.T-s.T)/(1-b)
   const Q=k==='A'?0:W+1.5*R*(e.T-s.T)
   return {s,e,k,W,Q}
 })
 const W=strokes.reduce((a,z)=>a+z.W,0), Qin=strokes.reduce((a,z)=>a+Math.max(z.Q,0),0)
 const Tmax=Math.max(...states.map(s=>s.T))
 return {states,strokes,W,Qin,eta:W/Qin,Tmax,carnot:1-300/Tmax}
}
if(typeof module!=='undefined')module.exports={solve,types,examples}
