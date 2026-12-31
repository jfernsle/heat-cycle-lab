let order='APV',active=0,flip=false
const defaults={beta:1.25,gas:'mono',low:300,high:600,hot:600,cold:300,mode:'engine',shape:null}
let settings={...defaults}
const backwards=()=>settings.mode!=='engine'
const slot=i=>backwards()?order.length-1-i:i
function configure(changes){
 Object.assign(settings,changes)
 if($('link').checked){settings.cold=settings.low;settings.hot=settings.high}
 render()
}
for(const el of $('modes').children)el.onclick=()=>configure({mode:el.dataset.mode})
for(const key of ['low','high','cold','hot','shape']){
 $(key).oninput=e=>{
   if(key==='cold'||key==='hot')$('link').checked=false
   settings[key]=+e.target.value
   if(key==='low'||key==='high'){
     const {low,high}=settings
     if(key==='low')settings.high=Math.min(Math.max(low+20,high),low*3)
     else settings.low=Math.min(high-20,Math.max(low,5*Math.ceil(high/15)))
   }
   if(key==='cold')settings.hot=Math.max(settings.hot,settings.cold+5)
   if(key==='hot')settings.cold=Math.min(settings.cold,settings.hot-5)
   configure({})
 }
}
$('link').onchange=()=>configure({})
$('reset').onclick=()=>{settings={...defaults};$('link').checked=true;setOrder('APV')}
const deviceNames={engine:'heat engine',fridge:'refrigerator',pump:'heat pump'}
const demos={
 engine:{low:340,high:990,cold:300,hot:1100,shape:.70},
 fridge:{low:240,high:390,cold:270,hot:300,shape:.97},
 pump:{low:255,high:365,cold:280,hot:320,shape:.97}
}
$('demo').onclick=()=>{
 $('link').checked=false
 settings={gas:settings.gas,mode:settings.mode,...demos[settings.mode]}
 if(settings.gas==='di'&&settings.mode!=='engine')settings.shape=.99
 order='APAP';flip=false;active=0;render()
}
$('gasType').onchange=e=>configure({gas:e.target.value})
$('beta').oninput=e=>configure({beta:+e.target.value})
$('isoBeta').onclick=()=>configure({beta:1})
$('middleBeta').onclick=()=>configure({beta:1.25})
$('adiBeta').onclick=()=>configure({beta:'gamma'})
function betaControls(z){
 const gas=gases[settings.gas]
 const b=settings.beta==='gamma'?gas.gamma:settings.beta??types.B[1]
 const shown=b===gas.gamma?'γ ('+gas.fraction+')':b.toFixed(2)
 const tile=document.querySelector('#palette [data-kind=B]')
 tile.title='β = '+shown
 tile.querySelector('small').textContent='β = '+shown
 $('betaBox').hidden=!order.includes('B')
 $('beta').value=b
 $('beta').setAttribute('aria-valuetext',shown)
 $('betaOut').textContent='β = '+shown
 $('adiBeta').setAttribute('aria-pressed',b===gas.gamma)
 const hint='All adjustable strokes share β. On the log plot the slope is −β. '
 $('betaNote').textContent=hint
 if(concealed||z.error)return
 $('betaNote').textContent=hint+z.strokes.map((u,i)=>{
   if(u.k!=='B')return ''
   const action=u.e.V>u.s.V?'expands':'compresses'
   const change=b===1?'stays at constant temperature':u.e.T>u.s.T?'warms':'cools'
   const flow=u.Q===0?'exchanges no heat':(u.Q>0?'absorbs ':'rejects ')+fixed(Math.abs(u.Q),1)+' J'
   return label(i)+' · The gas '+action+', '+change+' and '+flow+'.'
 }).filter(Boolean).join(' ')
}
function controls(z){
 betaControls(z)
 $('gasType').value=settings.gas
 document.querySelector('#palette [data-kind=A]').title='β = '+gases[settings.gas].fraction
 bandView(z)
 $('tsHelp').hidden=!!z.error||!tsView
 $('logHelp').hidden=!!z.error||!logView
 $('demo').textContent='Try a working '+deviceNames[settings.mode]
 $('compare').hidden=!!z.error
 for(const el of $('modes').children)el.setAttribute('aria-pressed',settings.mode===el.dataset.mode)
 for(const key of ['low','high','cold','hot']){
   $(key).value=settings[key];$(key+'Out').textContent=settings[key]+' K'
 }
 $('direction').textContent=backwards()?'Counterclockwise · strokes shown in running order':'Clockwise · strokes shown in running order'
 const r=z.ratio
 $('shape').disabled=!r?.adjustable
 $('shape').value=r?.shape??0
 $('ratioName').textContent=r?.axis?'Pressure ratio':'Volume ratio'
 $('shapeOut').textContent=r?(r.axis?r.p:r.V).toFixed(3):'—'
 $('ratios').textContent=r?'rᵥ = '+r.V.toFixed(3)+'   ·   rₚ = '+r.p.toFixed(3)+(r.adjustable?'':'   ·   Ratios fixed by closure'):'Complete the loop to see ratios.'
}
const names=['','Ericsson','','','','','','Rectangle','Carnot','Stirling','Otto','Brayton','Adjustable β']
function option(i){
 return '<option value="'+examples[i]+'">'+(names[i]||'')+(names[i]&&i<8?' · ':'')+(i<8?'Cycle '+(i+1):'')+'</option>'
}
$('preset').innerHTML='<optgroup label="Classic cycles">'+[8,9,10,11,1].map(option).join('')+
 '</optgroup><optgroup label="Other examples">'+[12,0,2,3,4,5,6,7].map(option).join('')+
 '</optgroup><option value="" disabled>Custom cycle</option>'
function glyph(k){
 const path={P:'M3 16H32',V:'M17 3V29',A:'M5 3Q9 25 31 28',T:'M4 6Q12 21 31 22',L:'M4 28L30 4',B:'M4 4Q10 22 31 25M4 4Q16 15 31 16'}
 return '<svg viewBox="0 0 35 32" aria-hidden="true"><path d="M2 2V30H34" stroke="#bac9d0" fill="none"/><path d="'+(path[k]||'')+'" stroke="currentColor" stroke-width="2.6" fill="none"/></svg>'
}
function setOrder(k,next=0){
 order=k;active=next;settings.shape=null;flip=false;render()
}
function place(k,i){
 const arr=[...order]
 arr[i]=k
 const next=backwards()?arr.lastIndexOf('-'):arr.indexOf('-')
 setOrder(arr.join(''),slot(next<0?(i+(backwards()?order.length-1:1))%order.length:next))
}
function drag(el,value){
 el.draggable=true
 el.ondragstart=e=>e.dataTransfer.setData('text/plain',value)
}
for(const [k,[name,b,desc,color]] of Object.entries(types)){
 const el=document.createElement('button')
 el.dataset.kind=k;el.className='tile';el.style.setProperty('--c',color)
 el.innerHTML=glyph(k)+'<span>'+name+'<small>'+desc+'</small></span>'
 el.title='β = '+(k==='A'?gases[settings.gas].fraction:k==='V'?'∞':b)
 el.onclick=()=>place(k,slot(active))
 drag(el,k);$('palette').append(el)
}
$('preset').onchange=e=>{
 if(e.target.value==='BPV')settings.beta=1.25
 setOrder(e.target.value)
}
$('clear').onclick=()=>setOrder('-'.repeat(order.length))
$('flip').onclick=()=>{flip=!flip;render()}
$('three').onclick=()=>{if(order.length===4)setOrder(backwards()?order.slice(1):order.slice(0,3))}
$('four').onclick=()=>{if(order.length===3)setOrder(backwards()?'-'+order:order+'-',3)}
const label=i=>(i+1)+' → '+((i+1)%order.length+1)
const pct=x=>(100*x).toFixed(2)+'%'
function selectSlot(i){
 active=i
 document.querySelectorAll('.slot').forEach((el,j)=>el.classList.toggle('active',i===j))
}
function render(reveal=false){
 concealed=predicting&&!reveal
 stopMotion()
 $('three').setAttribute('aria-pressed',order.length===3)
 $('four').setAttribute('aria-pressed',order.length===4)
 $('preset').value=examples.includes(order)&&(!flip||order==='BPV')?order:''
 $('slots').replaceChildren()
 Array.from(order,(_,i)=>{
   const k=order[slot(i)]
   const el=document.createElement('div')
   el.className='slot'
   el.style.setProperty('--c',types[k]?.[3]||'#647986')
   el.innerHTML='<span class="grip">⠿</span><span>'+label(i)+'</span><span style="color:var(--c)">'+glyph(k)+'</span><select aria-label="Stroke '+(i+1)+'"><option value="-">Choose process</option>'+Object.keys(types).map(t=>'<option value="'+t+'">'+types[t][0]+'</option>').join('')+'</select>'
   const menu=el.querySelector('select')
   menu.value=k;menu.onfocus=el.onclick=()=>selectSlot(i)
   menu.onchange=()=>{place(menu.value,slot(i));$('slots').children[i].querySelector('select').focus()}
   drag(el,String(slot(i)))
   el.ondragover=e=>{e.preventDefault();el.classList.add('over')}
   el.ondragleave=()=>el.classList.remove('over')
   el.ondrop=e=>{
     e.preventDefault();el.classList.remove('over')
     const t=e.dataTransfer.getData('text/plain')
     if(Object.hasOwn(types,t))place(t,slot(i))
     else if(/^[0-3]$/.test(t)&&+t<order.length){
       const a=[...order];[a[t],a[slot(i)]]=[a[slot(i)],a[t]];setOrder(a.join(''),i)
     }
   }
   $('slots').append(el)
 })
 selectSlot(active)
 const incomplete=order.includes('-')
 const z=incomplete?{error:'Choose a process for every stroke to draw the cycle.'}:solve(order,flip,settings)
 controls(z)
 $('question').hidden=true
 $('feedback').hidden=true
 $('explore').hidden=true
 $('demo').hidden=predicting
 if(concealed){
   for(const id of ['window','compare','data'])$(id).hidden=true
 }else explore(z)
 $('verdict').hidden=!!z.error
 $('motion').hidden=true
 if(z.error&&backwards()&&!incomplete){
   z.error=z.error.replace('clockwise','counterclockwise').replace(/Strokes (\d) and (\d)/,(_,i,j)=>'Strokes '+(order.length+1-i)+' and '+(order.length+1-j))
 }
 $('flip').disabled=!!z.error
 $('status').textContent=z.error?(incomplete?'Incomplete':'Check order'):z.reverse?'↺ Counterclockwise':'↻ Clockwise'
 $('data').hidden=!!z.error||concealed
 $('metrics').replaceChildren()
 if(z.error){
   currentPlot=null
   $('chart').innerHTML='<p>'+z.error+'</p>'
   if(!incomplete){
     const rev=[...order].reverse().join('')
     if(!solve(rev,false,settings).error){
       $('chart').insertAdjacentHTML('beforeend','<div><button id="reverse">Reverse stroke order</button></div>')
       $('reverse').onclick=()=>setOrder(rev)
     }
   }
   return
 }
 currentPlot=z
 $('chart').innerHTML=plot(z)
 if(concealed){
   $('verdict').hidden=true
   $('motion').replaceChildren()
   ask(z)
   return
 }
 if(reveal)review(z)
 mountMotion(z)
 const format=z.reverse?x=>x.toFixed(3):pct
 const metric=z.mode==='pump'?'Heating COP':z.reverse?'Cooling COP':'Efficiency'
 $('metrics').innerHTML=[[z.reverse?'Work in':'Work out',(Math.abs(z.W)/1000).toFixed(3)+' kJ'],[metric,format(z.performance)],['Carnot limit',format(z.carnot)],['ΔS universe',(Math.abs(z.entropy)<1e-8?0:z.entropy).toFixed(3)+' J/K']].map(([a,b])=>'<div>'+a+'<div class="value">'+b+'</div></div>').join('')
 const failed=z.strokes.findIndex(s=>s.bad)
 const problem=z.strokes[failed]
 $('verdict').className=z.feasible?'pass':'fail'
 $('verdict').textContent=z.feasible?(Math.abs(z.entropy)<1e-8?'Reversible limit.':'Allowed with these reservoirs. Every contact permits the required heat flow.'):
   'Impossible with these contacts. '+(z.entropy>=-1e-8?'The cycle passes the overall entropy test, but stroke ':'The cycle violates the overall entropy test. Stroke ') +
   label(failed)+(problem.Q>0?' requires heat from a colder reservoir.':' requires heat to enter a hotter reservoir.')
 $('data').innerHTML='<h2>Stroke analysis</h2><p>Values of p, V and T refer to the start of each stroke. Positive Q means heat enters the gas. Positive W is work by the gas.</p><table><thead><tr>'+['Stroke','β','p (kPa)','V (L)','T (K)','Q (J)','W (J)','Bath','ΔS gas (J/K)','ΔS bath (J/K)'].map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+z.strokes.map(({s,k,Q,W,bath,dSgas,dSbath},i)=>'<tr><td style="color:'+types[k][3]+'"><b>'+label(i)+' &nbsp; '+types[k][0]+'</b></td>'+[k==='A'||(k==='B'&&z.beta===z.gas.gamma)?z.gas.fraction:k==='B'?fixed(z.beta,2):k==='V'?'∞':types[k][1],s.p.toFixed(2),s.V.toFixed(2),s.T.toFixed(1),Q.toFixed(1),W.toFixed(1),bath||'—',dSgas.toFixed(3),dSbath.toFixed(3)].map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
function plot({states,strokes,Tmax,Tmin,reverse,cold,hot}){
 const horizontal=tsView?'S':'V',vertical=tsView?'T':'p'
 const origin=states[0]
 const convert=(key,value)=>logView?Math.log(value/origin[key]):value
 function limits(key){
   const a=states.map(s=>s[key])
   if(key==='T')a.push(cold,hot)
   if(key==='p'){
     const volumes=states.map(s=>s.V)
     if(cold<Tmin)a.push(R*cold/Math.min(...volumes))
     if(hot>Tmax+1e-7)a.push(R*hot/Math.max(...volumes))
   }
   const lo=convert(key,Math.min(...a)),hi=convert(key,Math.max(...a))
   const pad=(hi-lo)*.12
   return {min:logView||key==='S'?lo-pad:Math.max(lo*.4,lo-pad),max:hi+pad}
 }
 function ticks({min,max},count){
   const raw=(max-min)/count,base=10**Math.floor(Math.log10(raw))
   const step=base*[1,2,2.5,5,10].find(x=>x>=raw/base)
   const values=[]
   for(let i=Math.ceil(min/step);i*step<=max;i++)values.push(+(i*step).toFixed(5))
   return values
 }
 const v=limits(horizontal),p=limits(vertical)
 if(logView){
   // Match pixels per natural-log unit so parallel slopes and angles are visible.
   const unit=Math.max((v.max-v.min)/562,(p.max-p.min)/336)
   for(const [axis,px] of [[v,562],[p,336]]){
     const mid=(axis.min+axis.max)/2
     axis.min=mid-unit*px/2
     axis.max=mid+unit*px/2
   }
 }
 const xPixel=x=>84+562*(x-v.min)/(v.max-v.min),yPixel=y=>378-336*(y-p.min)/(p.max-p.min)
 const X=x=>xPixel(convert(horizontal,x)),Y=y=>yPixel(convert(vertical,y))
 let svg='<svg viewBox="0 0 680 460" role="img" aria-label="'+(reverse?'Counterclockwise':'Clockwise')+(tsView?' temperature versus entropy':logView?' log pressure versus log volume':' pressure versus volume')+' cycle. State values follow in the table." fill="#435f72" text-anchor="middle"><defs><clipPath id="bounds"><rect x="84" y="42" width="562" height="336"/></clipPath></defs>'
 const txt=(x,y,t,attr='')=>'<text x="'+x+'" y="'+y+'" '+attr+'>'+t+'</text>'
 const path=(d,attr)=>'<path d="'+d+'" '+attr+'/>'
 for(const x of ticks(v,8))svg+=path('M'+xPixel(x)+' 42v336','stroke="#e2e9ed"')+txt(xPixel(x),402,x)
 for(const y of ticks(p,6))svg+=path('M84 '+yPixel(y)+'h562','stroke="#e2e9ed"')+txt(72,yPixel(y)+5,y,'text-anchor="end"')
 svg+=path('M84 42v336h562','stroke="#7d919d" fill="none"')+txt(365,434,tsView?'Gas entropy relative to state 1 (J/K)':logView?'ln(V/V₁)':'Volume (L)')+txt(0,0,tsView?'Temperature (K)':logView?'ln(p/p₁)':'Pressure (kPa)','transform="translate(20 210) rotate(-90)"')
 const sample=f=>Array.from({length:101},(_,j)=>f(j/100))
 const tags=[]
 svg+=txt(155,20,'Cold · '+cold+' K','fill="#12649d" font-weight="600"')+
   txt(360,20,'Hot · '+hot+' K','fill="#b84112" font-weight="600"')+
   txt(552,20,!concealed&&strokes.some(s=>s.bad)?'✕  Uphill heat':'','fill="#b51d44"')
 for(const [T,color,tag] of [[cold,'#12649d','Tc'],[hot,'#b84112','Th']]){
   let curve
   if(tsView)curve=sample(t=>[84+562*t,Y(T)])
   else if(logView){
     const c=Math.log(T/origin.T)
     const left=Math.max(v.min,c-p.max),right=Math.min(v.max,c-p.min)
     curve=sample(t=>{const x=left+(right-left)*t;return [xPixel(x),yPixel(c-x)]})
   }else{
     const left=Math.max(v.min,R*T/p.max),right=Math.min(v.max,R*T/p.min)
     curve=sample(t=>{const x=left*(right/left)**t;return [X(x),Y(R*T/x)]})
   }
   svg+=path('M'+curve.join('L'),'fill="none" clip-path="url(#bounds)" stroke="'+color+'" stroke-dasharray="7 5" stroke-width="2.6"')
   let best=-1,point
   for(const [x,y] of curve){
     const dist=Math.min(...states.map(s=>Math.hypot(x-X(s[horizontal]),y-Y(s[vertical]))),...tags.map(t=>Math.hypot(x-t.x,y-t.y)))
     const score=Math.min(60,dist,3*(x-84),3*(646-x),3*(y-42),3*(378-y))+(T===cold?-x:x)*.025
     if(score>best){best=score;point={x,y,color,tag}}
   }
   tags.push(point)
 }
 const coords=(u,t)=>{
   const q=partial(u,t)
   return [X(q[horizontal]),Y(q[vertical])]
 }
 const curves=strokes.map(u=>sample(t=>coords(u,t)))
 svg+=path('M'+curves.flat().join('L')+'Z','fill="#278b9a" fill-opacity=".11"')
 curves.forEach((c,i)=>{
   const k=strokes[i].k,color=types[k][3]
   svg+='<g><title>'+label(i)+' '+types[k][0]+'</title>'+path('M'+c.join('L'),'fill="none" stroke="'+color+'" stroke-width="4"')
   const angle=Math.atan2(c[51][1]-c[49][1],c[51][0]-c[49][0])*180/Math.PI
   svg+=path('M-7 -8L10 0L-7 8Z','fill="'+color+'" transform="translate('+c[50]+') rotate('+angle+')"')+'</g>'
 })
 for(const {x,y,color,tag} of tags){
   svg+='<rect x="'+(x-14)+'" y="'+(y-11)+'" width="28" height="22" rx="6" fill="'+color+'"/>'+txt(x,y+5,tag,'fill="white" font-weight="bold" font-size="14"')
 }
 strokes.forEach(({s,e,bad},i)=>{
   const at=t=>coords(strokes[i],t)
   if(bad&&!concealed){
     const segment=sample(t=>at(bad[0]+(bad[1]-bad[0])*t))
     svg+=path('M'+segment.join('L'),'stroke="#b51d44" stroke-width="12" opacity=".22" fill="none"')
     svg+=path('M'+segment.join('L'),'stroke="#b51d44" stroke-width="5" stroke-dasharray="4 5" fill="none"')
     const [x,y]=segment[50]
     svg+=txt(x,y-10,'✕','fill="#b51d44" stroke="white" stroke-width="3" paint-order="stroke" font-weight="bold"')
   }
 })
 states.forEach((state,i)=>{
   const V=state[horizontal],p=state[vertical]
   svg+='<circle cx="'+X(V)+'" cy="'+Y(p)+'" r="14" fill="#142e42" stroke="white" stroke-width="2"/>'+txt(X(V),Y(p)+5,i+1,'fill="white" font-size="15" font-weight="bold"')
 })
 svg+='<circle id="cursor" r="8" fill="#ffda60" stroke="#182e43" stroke-width="2" visibility="hidden"/>'
 plot.locate=q=>{
   lastPoint=q
   const V=q[horizontal],P=q[vertical]
   const el=$('cursor')
   el.setAttribute('cx',X(V));el.setAttribute('cy',Y(P));el.setAttribute('visibility','visible')
 }
 return svg+'</svg>'
}
render()
