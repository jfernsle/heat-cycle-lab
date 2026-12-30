const references={}
let entropyBasis='heat'
let frame=0
function stopMotion(){cancelAnimationFrame(frame);frame=0}
function fixed(x,n=3){return Math.abs(x)<.5*10**(-n)?(0).toFixed(n):x.toFixed(n)}
function mountMotion(z){
 const box=$('motion')
 box.hidden=false
 const n=z.strokes.length
 const prefix=[0]
 for(const u of z.strokes)prefix.push(prefix.at(-1)+u.dS)
 const events=z.strokes.flatMap(({bad},i)=>bad?[i+bad[0]+Math.min(.012,(bad[1]-bad[0])/2)]:[])
 box.innerHTML=`
 <div class="bar"><h2>Follow the heat</h2><div><button id="rewind">Restart</button> <button id="play">▶ Play cycle</button></div></div>
 <label class="sceneChoice"><input type="checkbox" id="scene" ${showScene?'checked':''}> Show device illustration</label>
 <div class="playback">
 <div>
 <svg viewBox="0 0 560 273" role="img" aria-label="Gas piston between fixed cold and hot reservoirs" text-anchor="middle" font-size="15">
 <defs><pattern id="stripes" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 9L9 0" stroke="white" stroke-opacity=".35" stroke-width="3"/></pattern></defs>
 ${['cold','hot'].map((k,i)=>`<g id="${k}Bath" transform="translate(${i?456:4} 53)">
 <rect width="100" height="164" rx="14" fill="${i?'#ffebe0':'#deefff'}" stroke="${i?'#d75922':'#1972aa'}" stroke-width="3"/>
 <g fill="${i?'#a33b10':'#095b92'}" font-weight="600">
 <g class="art">${reservoirArt(z.mode,i)}</g>
 <text x="50" y="66">${i?'Hot':'Cold'}</text><text x="50" y="94" font-size="20">${z[k]} K</text>
 <text x="50" y="138" font-size="13" id="${k}Contact"></text></g></g>`).join('')}
 <rect x="212" y="49" width="136" height="169" fill="#eef3f6"/>
 <rect id="gas" x="212" width="136"/>
 <rect id="texture" x="212" width="136" fill="url(#stripes)"/>
 <g id="piston"><path d="M280 0V-215" stroke="#8396a3" stroke-width="16"/><rect x="212" y="-13" width="136" height="14" rx="3" fill="#223f54"/></g>
 <path d="M210 45V220H350V45" fill="none" stroke="#223f54" stroke-width="5"/>
 <g id="flows"></g><text id="gasLabel" x="280" y="248" fill="#142e42" font-weight="bold" font-size="18"></text>
 </svg>
 <div class="bar"><b id="phase"></b><span id="instant"></span></div>
 <input type="range" aria-label="Position in cycle" id="progress" min="0" max="${n}" step="any" value="0">
 <div id="contact"></div><p id="energy"></p>
 </div>
 <div>
 <h3>Cumulative ΔS of the universe <span>J/K</span></h3>
 <div id="trace"></div>
 <div class="bar"><b id="running"></b><span>Equal time per stroke</span></div>
 <p>Gas plus reservoirs. A falling section would require negative entropy production, even if the final value is positive.</p>
 </div>
 </div>
`
 const scene=()=>{
   showScene=$('scene').checked
   box.classList.toggle('illustrated',showScene)
 }
 $('scene').onchange=scene
 scene()
 const entropyAt=x=>{
   const i=Math.min(n-1,Math.floor(x))
   return prefix[i]+partial(z.strokes[i],x-i).entropy
 }
 const xs=Array.from({length:n*80+1},(_,j)=>j/80)
 for(const [i,s] of z.strokes.entries())if(s.bad)xs.push(...s.bad.map(t=>t+i))
 xs.sort((a,b)=>a-b)
 const values=xs.map(entropyAt)
 const lo=Math.min(0,...values),hi=Math.max(0,...values)
 const range=Math.max(hi-lo,1e-6),mid=(hi+lo)/2
 const X=x=>76+x*402/n,Y=y=>116-(y-mid)*168/range
 const line=(x,y,u,v,color,w=1)=>`<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${color}" stroke-width="${w}"/>`
 let graph='<svg viewBox="0 0 510 256" fill="#445b6d" font-size="14">'
 for(let i=0;i<=n;i++)graph+=line(X(i),20,X(i),211,'#d8e3e7')+`<text x="${X(i)}" y="234" text-anchor="middle">${i===n?'1':i+1}</text>`
 for(const y of [hi,0,lo].filter((v,i,a)=>i===1||Math.abs(v)>.12*range)){
   graph+=line(76,Y(y),478,Y(y),y===0?'#61788b':'#d8e3e7')+`<text x="68" y="${Y(y)+5}" text-anchor="end">${fixed(y)}</text>`
 }
 graph+='<path fill="none" stroke="#087e72" stroke-width="3" d="M'+xs.map((x,i)=>[X(x),Y(values[i])]).join('L')+'"/>'
 for(const [i,s] of z.strokes.entries())if(s.bad){
   const pts=xs.filter(x=>x>=i+s.bad[0]&&x<=i+s.bad[1])
   graph+='<path fill="none" stroke="#b51d44" stroke-width="4" d="M'+pts.map(x=>[X(x),Y(entropyAt(x))]).join('L')+'"/>'
 }
 $('trace').innerHTML=graph+'<circle id="dot" r="6" fill="#ffda60" stroke="#142e42" stroke-width="2"/></svg>'
 const vmax=Math.max(...z.states.map(s=>s.V))
 let position=0,pausedAtFault=false
 function show(x){
   position=x;$('progress').value=x
   const i=Math.min(n-1,Math.floor(x)),t=x-i,u=z.strokes[i]
   const point=partial(u,t)
   const {V,T,p,heat}=point
   const uphill=u.bad&&t>=u.bad[0]&&t<=u.bad[1]&&Math.abs(T-u.Tb)>1e-8
   const height=153*V/vmax
   for(const id of ['gas','texture']){
     $(id).setAttribute('height',height);$(id).setAttribute('y',218-height)
   }
   $('gas').setAttribute('fill','hsl('+(205-186*(T-z.Tmin)/(z.Tmax-z.Tmin))+' 65% 72%)')
   $('piston').setAttribute('transform','translate(0 '+(218-height)+')')
   $('gasLabel').textContent='Gas · '+fixed(T,2)+' K'
   $('phase').textContent=label(i)+' · '+types[u.k][0]
   $('instant').textContent=fixed(V,2)+' L   ·   '+fixed(p,1)+' kPa'
   const work=heat-z.gas.cv*(T-u.s.T)
   $('energy').textContent='This stroke so far · Q = '+fixed(heat,1)+' J   ·   W = '+fixed(work,1)+' J'
   $('running').textContent='ΔS = '+fixed(entropyAt(x))+' J/K'
   $('dot').setAttribute('cx',X(x));$('dot').setAttribute('cy',Y(entropyAt(x)))
   plot.locate(point)
   for(const k of ['cold','hot']){
     $(k+'Bath').setAttribute('opacity',u.bath===k?1:.48)
     $(k+'Contact').textContent=u.bath===k?'In contact':'Isolated'
   }
   const center=u.bath==='cold'?157:403
   const arrow=(y,dir,color,text)=>`<g fill="${color}"><text x="${center}" y="${y-15}" font-size="14" font-weight="600">${text}</text><path transform="translate(${center} ${y}) scale(${dir} 1)" d="M-43 -3H26V-10L44 0L26 10V3H-43Z"/></g>`
   const dir=(u.bath==='cold'?1:-1)*Math.sign(u.Q)
   $('flows').innerHTML=!u.bath?'':uphill?arrow(115,dir,'#b51d44','Required')+arrow(172,-dir,'#087e72','Spontaneous'):arrow(210-height*.42,dir,'#087e72','Required')
   const from=u.Q>0?'reservoir':'gas',to=u.Q>0?'gas':'reservoir'
   $('contact').className=uphill?'fail':'pass'
   $('contact').textContent=!u.bath?'Insulated stroke. Work changes the gas temperature without heat transfer.':
     uphill?'Forbidden transfer. The '+from+' is colder than the '+to+'. Continuing traces the proposed path only.':
     Math.abs(T-u.Tb)<1e-8?'Equal temperatures. Heat exchange is possible in the reversible limit.':
     'Heat flows from the warmer '+from+' to the cooler '+to+'.'
 }
 function pause(){
   stopMotion();$('play').textContent=pausedAtFault?'Trace anyway':'▶ Play cycle'
 }
 function play(){
   if(frame){pause();return}
   const bounds=box.getBoundingClientRect()
   if(innerWidth>780 && (bounds.top<0||bounds.bottom>innerHeight)){
     box.scrollIntoView({block:'start'})
   }
   if(position>=n)show(0)
   pausedAtFault=false
   let start
   const initial=position,next=events.find(a=>a>initial+1e-8)
   $('play').textContent='Ⅱ Pause'
   function tick(now){
     // The first frame timestamp can precede the click that requested it.
     start??=now
     const x=Math.min(n,initial+Math.max(0,now-start)/3800)
     if(next!==undefined&&x>=next){show(next);pausedAtFault=true;pause();return}
     show(x)
     if(x>=n)pause()
     else frame=requestAnimationFrame(tick)
   }
   show(initial)
   frame=requestAnimationFrame(tick)
 }
 $('play').onclick=play
 $('rewind').onclick=()=>{pausedAtFault=false;pause();show(0)}
 $('progress').oninput=e=>{pausedAtFault=false;pause();show(+e.target.value)}
 show(0)
 $('cursor').setAttribute('visibility','hidden')
 comparison(z)
}
function comparison(z){
 const el=$('compare'), mode=z.mode, saved=references[mode]
 const device=deviceNames[mode]
 const current={
   name:z.gas.name+' · '+($('preset').value?$('preset').selectedOptions[0].textContent:'Custom')+
     ' · '+z.strokes.map(u=>u.k).join(' → ')+(flip?' (alternate)':''),
   performance:z.performance, carnot:z.carnot,
   entropy:Math.abs(z.entropy)<1e-10?0:z.entropy,
   heat:mode==='pump'?z.Qout:z.Qin,work:Math.abs(z.W),
   low:z.Tmin,high:z.Tmax,cold:z.cold,hot:z.hot,V:z.ratio.V,p:z.ratio.p
 }
 const rows=[]
 if(z.feasible)rows.push(['Current',current])
 if(saved)rows.push(['Saved',saved])
 const changed=saved&&(current.hot!==saved.hot||current.cold!==saved.cold)
 const heat={engine:'heat supplied to the gas',fridge:'heat removed from the cold reservoir',pump:'heat delivered to the hot reservoir'}[mode]
 const bases={
   cycle:['Per cycle','Entropy produced per cycle',' J/K'],
   heat:['Per joule of heat '+({engine:'absorbed',fridge:'removed',pump:'delivered'})[mode],'Entropy per joule of '+heat,' mJ/K per J'],
   work:['Per joule of work '+(z.reverse?'supplied':'produced'),'Entropy per joule of work '+(z.reverse?'input':'output'),' mJ/K per J']
 }
 const [,title,units]=bases[entropyBasis]
 const symbol=z.reverse?'COP':'η'
 const format=z.reverse?x=>fixed(x):pct
 function bars(title,key,display,unit=''){
   const value=r=>key==='entropy'&&entropyBasis!=='cycle'?1000*r.entropy/r[entropyBasis]:r[key]
   const performanceScale=key==='performance'||key==='carnot'
   const max=performanceScale?(z.reverse?Math.max(...rows.map(([,r])=>r.carnot)):1):
     Math.max(1e-10,...rows.map(([,r])=>value(r)))
   return '<div class="measure"><h3>'+title+'</h3>'+rows.map(([label,r])=>
     `<div class="compareRow" data-series="${label}"><span>${label}</span><div><i style="width:${100*value(r)/max}%"></i></div><b>${display(value(r))}${unit}</b></div>`
   ).join('')+'</div>'
 }
 const params=[['cold','Cold reservoir'],['hot','Hot reservoir'],['low','Gas minimum'],['high','Gas maximum'],['V','Volume ratio'],['p','Pressure ratio']]
 const diffs=rows.length===2?params.filter(([key])=>Math.abs(current[key]-saved[key])>1e-7):[]
 const note=entropyBasis==='cycle'?
   'Total entropy depends on how much heat the device transfers. A more efficient engine can produce more entropy in one cycle.'+(changed?' The reservoir temperatures also differ.':''):
   changed?'Reservoir temperatures differ. Compare each device with its own Carnot limit. Entropy per joule and performance can rank differently.':
   entropyBasis==='work'?(z.reverse?
     'At fixed reservoir temperatures, a higher COP produces less entropy for the same work input.':
     'At fixed reservoir temperatures, ΔS / W = (η<sub>C</sub> / η − 1) / T<sub>c</sub>. Compare engines doing equal work.'):
   z.reverse?'At fixed reservoir temperatures, a higher COP produces less entropy for the same useful heat transfer.':
   'At fixed reservoir temperatures, ΔS / Q<sub>in</sub> = (η<sub>C</sub> − η) / T<sub>c</sub>. Higher efficiency produces less entropy for the same heat input.'
 el.innerHTML=`<div class="bar"><h2>Compare ${device}s</h2><div><button id="save" ${z.feasible?'':'disabled'}>Save current ${device}</button> ${saved?'<button id="forget">Clear saved</button>':''}</div></div>
 ${z.feasible?'':'<p class="fail">The current cycle is impossible with these contacts. Only feasible cycles appear in the bars.</p>'}
 <label class="basis">Compare entropy <select id="entropyBasis">${Object.entries(bases).map(([key,[name]])=>`<option value="${key}" ${entropyBasis===key?'selected':''}>${name}</option>`).join('')}</select></label>
 <div class="series">${rows.map(([key,r])=>`<span data-series="${key}"><b>${key}</b> · ${r.name}</span>`).join('')}</div>`+
 (rows.length?`<div class="measures">
 ${bars(z.reverse?(mode==='pump'?'Heating COP':'Cooling COP'):'Thermal efficiency','performance',x=>symbol+' = '+format(x))}
 ${bars('Carnot limit','carnot',x=>symbol+'<sub>C</sub> = '+format(x))}
 ${bars(title,'entropy',x=>fixed(x),units)}
 </div>`:'')+
 (diffs.length?'<h3>Changed parameters</h3><div class="changes">'+diffs.map(([k,name])=>bars(name,k,x=>k.length===1?fixed(x):fixed(x,0)+' K')).join('')+'</div>':'')+
 (z.feasible?'<p>'+note+'</p>':'')
 $('entropyBasis').onchange=e=>{
   entropyBasis=e.target.value
   comparison(z)
   $('entropyBasis').focus({preventScroll:true})
 }
 $('save').onclick=()=>{references[mode]=current;comparison(z)}
 if($('forget'))$('forget').onclick=()=>{delete references[mode];comparison(z)}
}
