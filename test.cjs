const assert = require('node:assert/strict')
const { solve, types, examples } = require('./physics.js')
const standard=Object.keys(types).filter(k=>k!=='B')
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-8, a+' differs from '+b)
let count=0, accepted=0
function check(key) {
  count++
  // Each clockwise turn in log coordinates is determined modulo pi.
  // A simple clockwise polygon requires total turning of at least 2 pi
  // when the largest possible clockwise turn is chosen at each vertex.
  const angles=[...key].map(k=>Math.atan(types[k][1]))
  const turns=angles.map((a,i)=>(angles[(i+1)%key.length]-a+Math.PI)%Math.PI)
  const possible=turns.every(t=>t>0)&&turns.reduce((x,y)=>x+y,0)>1.99*Math.PI
  for(const flip of [false,true]){
    const z=solve(key,flip)
    assert.equal(!z.error,possible,key)
    if(z.error)continue
    accepted++
    assert.ok(z.W>0&&z.eta>0&&z.eta<=z.carnot+1e-12,key)
    near(Math.min(...z.states.map(s=>s.T)),300)
    near(Math.min(...z.states.map(s=>s.V)),10)
    near(z.strokes.reduce((a,u)=>a+u.Q,0),z.W)
    for(const {k,s,e,Q,W} of z.strokes){
      const beta=types[k][1]
      if(k==='V')near(s.V,e.V)
      else near(Math.log(s.p/e.p)+beta*Math.log(s.V/e.V),0)
      near(Q-W,1.5*8.314462618*(e.T-s.T))
      if(k==='A')near(Q,0)
      if(k==='T')near(W,s.p*s.V*Math.log(e.V/s.V))
      if(k==='P')near(W,s.p*(e.V-s.V))
      if(k==='L')near(W,(s.p+e.p)*(e.V-s.V)/2)
    }
  }
}
function visit(k=''){
  if(k.length>=3)check(k)
  if(k.length<4)for(const t of standard)visit(k+t)
}
visit()
for(const k of examples)assert.ok(solve(k).W>0)
const carnot=solve('TATA')
near(carnot.eta,carnot.carnot)
const first=solve('ATV'),tau=300/first.Tmax
near(first.eta,1+(1-tau)/Math.log(tau))
const rect=solve('PVPV').states
near(solve('PVPV').W,(rect[0].V-rect[1].V)*(rect[2].p-rect[1].p))
console.log(count,'orders checked,',accepted/2,'accepted in both configurations.')

const {partial}=require('./physics.js')
let trials=0
function modes(key=''){
  if(key.length<4)for(const k of standard)modes(key+k)
  if(key.length<3||solve(key).error)return
  for(const shape of [0,.25,.5,.75,1])for(const flip of [true,false]){
    const opts={low:220,high:640,shape}
    const engine=solve(key,flip,opts)
    const fridge=solve(key,flip,{...opts,mode:'fridge'})
    const pump=solve(key,flip,{...opts,mode:'pump'})
    assert.ok(engine.feasible&&engine.W>0,key)
    near(engine.Tmax,640)
    near(engine.W,-fridge.W)
    near(engine.entropy,-fridge.entropy)
    near(engine.entropy/engine.Qin,(engine.carnot-engine.performance)/engine.cold)
    near(fridge.performance+1,pump.performance)
    for(const z of [engine,fridge,pump]){
      near(z.strokes.reduce((a,u)=>a+u.dSgas,0),0)
      for(const u of z.strokes){
        near(partial(u,1).entropy,u.dS)
        near(partial(u,0).entropy,0)
        if(u.k==='A')assert.equal(u.bad,null)
      }
      if(z.feasible)assert.ok(z.entropy>=-1e-8&&z.performance<=z.carnot+1e-8)
      trials++
    }
  }
}
modes()
const local=solve('APV',false,{hot:500})
assert.ok(!local.feasible&&local.entropy>0)
const leg=local.strokes[1]
near(partial(leg,leg.bad[0]).T,500)
assert.ok(partial(leg,leg.bad[0]).entropy>leg.dS)
const demo={mode:'fridge',shape:.97,low:240,high:390}
assert.ok(!solve('APAP',false,demo).feasible)
assert.ok(solve('APAP',false,{...demo,hot:300,cold:270}).feasible)
for(const mode of ['engine','fridge','pump']){
 const z=solve('TATA',false,{mode})
 assert.ok(z.feasible)
 near(z.entropy,0)
 near(z.performance,z.carnot)
}
console.log(trials,'mode and shape cases passed, including endpoint entropy checks.')

// Can any ordered reservoir pair serve this loop? Use the actual 5 K slider grid.
let coolingOrders=0
function refrigeration(key=''){
  if(key.length<4)for(const k of standard)refrigeration(key+k)
  if(key.length<3||solve(key).error)return
  function witness(){
    for(const flip of [false,true])for(let i=0;i<=100;i++){
      const options={mode:'fridge',shape:i/100}
      const {strokes}=solve(key,flip,options)
      const limits=sign=>strokes.filter(u=>sign*u.Q>0).flatMap(u=>[u.s.T,u.e.T])
      const cold=5*Math.ceil(Math.max(...limits(1))/5-1e-8)
      const hot=5*Math.floor(Math.min(...limits(-1))/5+1e-8)
      if(cold>=hot)continue
      for(const mode of ['fridge','pump'])assert.ok(solve(key,flip,{...options,mode,cold,hot}).feasible)
      return true
    }
    return false
  }
  const works=witness()
  assert.equal(works,/^(A[^A]A[^A]|[^A]A[^A]A)$/.test(key),key)
  if(works)coolingOrders++
}
refrigeration()
assert.equal(coolingOrders,32)
console.log(coolingOrders,'ordered sequences have a working refrigerator and heat pump at gas extrema 300 and 600 K.')

// Independently integrate T dS on every path, including the diatomic model.
let plotted=0
function checkPlots(k=''){
 if(k.length<4) for(const t of standard)checkPlots(k+t)
 if(k.length<3)return
 for(const gas of ['mono','di'])for(const mode of ['engine','fridge']){
   const z=solve(k,false,{mode,gas})
   if(z.error)continue
   plotted++
   const cv=(gas==='di'?2.5:1.5)*8.314462618
   near(z.gas.cv,cv)
   if(mode==='fridge')assert.equal(z.feasible,z.absorb<=z.cold+1e-7&&z.reject>=z.hot-1e-7)
   for(const u of z.strokes){
     near(u.Q-u.W,cv*(u.e.T-u.s.T))
     near(partial(u,1).S,u.e.S)
     if(u.k==='A'){
       near(u.s.S,u.e.S)
       near(Math.log(u.s.p/u.e.p)+z.gas.gamma*Math.log(u.s.V/u.e.V),0)
     }
     let integral=0,prev=u.s
     for(let j=1;j<=120;j++){
       const pt=partial(u,j/120)
       integral+=(pt.T+prev.T)*(pt.S-prev.S)/2
       prev=pt
     }
     assert.ok(Math.abs(integral-u.Q)<.00001*Math.max(1,Math.abs(u.Q)))
   }
 }
}
checkPlots()
console.log(plotted,'T–S paths verified.')

// Adjustable polytropes are tested separately from the five original types.
for(const gas of ['mono','di']){
 const gamma=gas==='mono'?5/3:7/5
 for(const beta of [1,1.01,1.25,1.4,'gamma',1.8,2.2]){
   const b=beta==='gamma'?gamma:beta
   for(const flip of [false,true])for(const mode of ['engine','fridge','pump']){
     const z=solve('BPV',flip,{gas,beta,mode})
     assert.ok(z.W*(mode==='engine'?1:-1)>0)
     const u=z.strokes.find(u=>u.k==='B')
     near(u.b,b)
     near(Math.log(u.s.p/u.e.p),b*Math.log(u.e.V/u.s.V))
     near(u.Q,u.W*(gamma-b)/(gamma-1))
     near(partial(u,1).heat,u.Q)
     near(partial(u,1).entropy,u.dS)
     near(u.Q-u.W,z.gas.cv*(u.e.T-u.s.T))
     if(b===gamma)assert.equal(u.bath,null)
     if(b>1&&b<gamma)assert.ok(u.Q*(u.e.T-u.s.T)<0)
     if(b===1||b===gamma){
       const equivalent=solve(b===1?'TPV':'APV',flip,{gas,mode})
       near(z.W,equivalent.W)
       near(z.entropy,equivalent.entropy)
     }
   }
 }
 assert.ok(solve('BTV',false,{gas,beta:1}).error)
 assert.ok(solve('BAV',false,{gas,beta:'gamma'}).error)
}
console.log('Adjustable β energy, signs, limits and coincident paths passed.')
