// Unit directions in (log V, log p). Either sign is possible for each stroke.
const types = {
 P:['Isobaric',0,'Constant pressure','#116ca8'],
 V:['Isochoric',Infinity,'Constant volume','#9660bd'],
 T:['Isothermal',1,'Constant temperature','#087e72'],
 A:['Adiabatic',5/3,'No heat transfer','#cd541e'],
 L:['Linear',-1,'Pressure ∝ volume','#ab3d69'],
 B:['Polytropic',1.25,'Adjust β','#745514']
}
const examples=['ATV','PTPT','PVA','APV','TPV','PVT','PLV','PVPV','TATA','TVTV','AVAV','APAP','BPV']
const R=8.314462618
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0]
const gases={
 mono:{name:'Monatomic',gamma:5/3,fraction:'5/3',cv:1.5*R},
 di:{name:'Diatomic',gamma:7/5,fraction:'7/5',cv:2.5*R}
}
const exponent=(k,gamma,beta)=>k==='A'?gamma:k==='B'?beta:types[k][1]
function direction(k,gamma,beta){
 const b=exponent(k,gamma,beta), h=Math.hypot(1,b)
 return k==='V'?[0,1]:[1/h,-b/h]
}
function intersects(a,b,c,d){
 const side=(a,b,c)=>cross([b[0]-a[0],b[1]-a[1]],[c[0]-a[0],c[1]-a[1]])
 return side(a,b,c)*side(a,b,d)<0 && side(c,d,a)*side(c,d,b)<0
}
const extent=values=>Math.max(...values)-Math.min(...values)
const cache=new Map()
function family(key,gamma,beta){
 const id=key+gamma+(key.includes('B')?'/'+beta:'')
 if(cache.has(id))return cache.get(id)
 const result=buildFamily(key,gamma,beta)
 if(cache.size>=96)cache.delete(cache.keys().next().value)
 cache.set(id,result)
 return result
}
function buildFamily(key,gamma,beta){
 const n=key.length
 const choices=[]

 const u=[...key].map(k=>direction(k,gamma,beta))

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
   const spread=extent(path.map(([x,y])=>x+y))
   const axes=[0,1].map(i=>extent(path.map(p=>p[i]))/spread)
   choices.push({path,score,axes,signs:lengths.map(t=>Math.sign(t)).join(',')})
 }
 if(!choices.length)return null
 let best=choices.reduce((a,b)=>a.score>=b.score?a:b)
 // Keep the expansion/compression branch fixed as the aspect ratio changes.
 if(key==="TATA")best=choices.reduce((a,b)=>Math.abs(b.axes[0]-(1/(gamma-1)+.75))<Math.abs(a.axes[0]-(1/(gamma-1)+.75))?b:a)
 const valid=choices.filter(c=>c.signs===best.signs && c.score>=best.score*(key==="APAP"?.001:.035) &&
   Math.max(...c.axes)<=Math.max(4,...best.axes))
 const ranges=[0,1].map(i=>extent(valid.map(c=>c.axes[i])))
 const axis=ranges[0]>=ranges[1]-1e-8?0:1
 const sorted=valid.sort((a,b)=>a.axes[axis]-b.axes[axis])
 return {best,sorted,axis,adjustable:ranges[axis]>1e-5}
}
function solve(order,flip=false,options={}){
 const n=order.length
 if(![3,4].includes(n)||[...order].some(k=>!types[k]))throw Error('Invalid strokes')
 const gas=gases[options.gas??'mono']
 const {gamma,cv}=gas
 const beta=options.beta==='gamma'?gamma:options.beta??types.B[1]
 if(!Number.isFinite(beta)||beta<1||beta>2.2)throw Error('Invalid adjustable exponent')
 const indices=[...order].map(k=>exponent(k,gamma,beta))
 for(let i=0;i<n;i++)if(indices[i]===indices[(i+1)%n])
   return {error:'Strokes '+(i+1)+' and '+((i+1)%n+1)+' follow the same curve. Change one to make a distinct corner. Remember that the last stroke meets the first.'}
 // Canonical rotation keeps the same shape when the starting point changes.
 const rotations=Array.from(order,(_,i)=>order.slice(i)+order.slice(0,i))
 const key=examples.includes(order)?order:examples.find(k=>rotations.includes(k))||rotations.slice().sort()[0]
 const f=family(key,gamma,beta)
 if(!f)return {error:'This order cannot form a simple clockwise engine with distinct strokes. Try reversing the order or changing a process.'}
 const {best,sorted,axis,adjustable}=f
 const {low=300,high=600,shape,mode='engine',cold=low,hot=high}=options
 if(!(high>low&&low>0&&hot>cold&&cold>0))throw Error('Invalid temperatures')
 const reverse=mode!=='engine'
 const index=adjustable&&shape!=null?Math.round(shape*(sorted.length-1)):sorted.indexOf(best)
 let points=sorted[index].path
 if(examples.includes(key) && (points[1][0]>0)!==(key==='TATA'))points=points.map(([x,y])=>[-x,-y])
 if(flip)points=points.map(([x,y])=>[-x,-y])
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),ts=points.map(([x,y])=>x+y)
 const scale=Math.log(high/low)/extent(ts)
 const states=Array.from(order,(_,i)=>{
   const k=(i+n-rotations.indexOf(key))%n
   const V=10*Math.exp(scale*(xs[k]-Math.min(...xs)))
   const T=low*Math.exp(scale*(ts[k]-Math.min(...ts)))
   return {V,T,p:R*T/V}
 })
 if(reverse)states.splice(1,n-1,...states.slice(1).reverse())
 const strokes=states.map((s,i)=>{
   const e=states[(i+1)%n],k=order[reverse?n-1-i:i],b=exponent(k,gamma,beta)
   const W=k==='V'?0:b===1?R*s.T*Math.log(e.V/s.V):R*(e.T-s.T)/(1-b)
   const Q=b===gamma?0:W+cv*(e.T-s.T)
   // Each nonadiabatic stroke exchanges heat with one fixed bath.
   const bath=b===gamma?null:((Q>0)!==reverse?'hot':'cold')
   const Tb=bath==='hot'?hot:bath==='cold'?cold:null
   const dSgas=b===gamma?0:cv*Math.log(e.T/s.T)+R*Math.log(e.V/s.V)
   const dSbath=Tb?-Q/Tb:0
   const violates=T=>Tb!==null && (Q>0?T>Tb+1e-7:T<Tb-1e-7)
   // Temperature varies monotonically in log coordinates.
   const start=violates(s.T),end=violates(e.T)
   const crossing=start!==end?Math.max(0,Math.min(1,Math.log(Tb/s.T)/Math.log(e.T/s.T))):0
   const bad=start||end?[start?0:crossing,end?1:crossing]:null
   return {s,e,k,b,W,Q,bath,Tb,dSgas,dSbath,dS:dSgas+dSbath,bad}
 })
 const W=strokes.reduce((a,z)=>a+z.W,0), Qin=strokes.reduce((a,z)=>a+Math.max(z.Q,0),0)
 const Tmax=Math.max(...states.map(s=>s.T))
 const Qout=Qin-W
 const entropy=strokes.reduce((a,z)=>a+z.dSbath,0)
 const feasible=strokes.every(z=>!z.bad)
 const performance=reverse?(mode==='pump'?Qout:Qin)/(-W):W/Qin
 const carnot=reverse?(mode==='pump'?hot:cold)/(hot-cold):1-cold/hot
 const ratio={adjustable,axis,shape:index/Math.max(1,sorted.length-1),
   V:Math.exp(scale*extent(xs)),p:Math.exp(scale*extent(ys))}
 let S=0
 for(const u of strokes){
   u.s.S=S
   S+=u.dSgas
 }
 const bounds=sign=>strokes.filter(u=>sign*u.Q>0).flatMap(u=>[u.s.T,u.e.T])
 const absorb=Math.max(...bounds(1)),reject=Math.min(...bounds(-1))
 const gap=reject-absorb
 return {gas,beta,absorb,reject,gap,states,strokes,W,Qin,Qout,eta:W/Qin,Tmax,Tmin:low,cold,hot,carnot,performance,
   entropy,feasible,ratio,reverse,mode}
}
if(typeof module!=='undefined')module.exports={solve,types,examples}

// The playback coordinate is linear in log V and log p, not physical time.
function partial(stroke,t){
 const {s,e,Q,k,Tb}=stroke
 const V=s.V*(e.V/s.V)**t
 const T=s.T*(e.T/s.T)**t
 const p=R*T/V
 const heat=stroke.b===1?Q*t:!Tb?0:Q*(T-s.T)/(e.T-s.T)
 const entropy=t*stroke.dSgas-(Tb?heat/Tb:0)
 return {V,T,p,heat,entropy,S:s.S+t*stroke.dSgas}
}
if(typeof module!=='undefined')module.exports.partial=partial
