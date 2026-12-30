const $=id=>document.getElementById(id)
let order='APV',active=0,flip=false
const names=['','Ericsson','','','','','','Rectangle','Carnot','Stirling','Otto','Brayton']
$('preset').innerHTML='<option value="" disabled>Custom cycle</option>'+examples.map((k,i)=>
 '<option value="'+k+'">'+(i<8?'Cycle '+(i+1)+(names[i]?' · ':''):'')+names[i]+'</option>').join('')
function glyph(k){
 const path={P:'M3 16H32',V:'M17 3V29',A:'M5 3Q9 25 31 28',T:'M4 6Q12 21 31 22',L:'M4 28L30 4'}
 return '<svg viewBox="0 0 35 32" aria-hidden="true"><path d="M2 2V30H34" stroke="#bac9d0" fill="none"/><path d="'+(path[k]||'')+'" stroke="currentColor" stroke-width="2.6" fill="none"/></svg>'
}
function setOrder(k,next=0){
 order=k;active=next;flip=false;render()
}
function place(k,i){
 const arr=[...order]
 arr[i]=k
 const next=arr.indexOf('-')
 setOrder(arr.join(''),next<0?(i+1)%order.length:next)
}
function drag(el,value){
 el.draggable=true
 el.ondragstart=e=>e.dataTransfer.setData('text/plain',value)
}
for(const [k,[name,b,desc,color]] of Object.entries(types)){
 const el=document.createElement('button')
 el.className='tile';el.style.setProperty('--c',color)
 el.innerHTML=glyph(k)+'<span>'+name+'<small>'+desc+'</small></span>'
 el.title='β = '+(k==='A'?'5/3':k==='V'?'∞':b)
 el.onclick=()=>place(k,active)
 drag(el,k);$('palette').append(el)
}
$('preset').onchange=e=>setOrder(e.target.value)
$('clear').onclick=()=>setOrder('-'.repeat(order.length))
$('flip').onclick=()=>{flip=!flip;render()}
$('three').onclick=()=>{if(order.length===4)setOrder(order.slice(0,3))}
$('four').onclick=()=>{if(order.length===3)setOrder(order+'-',3)}
const label=i=>(i+1)+' → '+((i+1)%order.length+1)
const pct=x=>(100*x).toFixed(2)+'%'
function selectSlot(i){
 active=i
 document.querySelectorAll('.slot').forEach((el,j)=>el.classList.toggle('active',i===j))
}
function render(){
 $('three').setAttribute('aria-pressed',order.length===3)
 $('four').setAttribute('aria-pressed',order.length===4)
 $('preset').value=examples.includes(order)&&!flip?order:''
 $('slots').replaceChildren()
 Array.from(order,(k,i)=>{
   const el=document.createElement('div')
   el.className='slot'
   el.style.setProperty('--c',types[k]?.[3]||'#647986')
   el.innerHTML='<span class="grip">⠿</span><span>'+label(i)+'</span><span style="color:var(--c)">'+glyph(k)+'</span><select aria-label="Stroke '+(i+1)+'"><option value="-">Choose process</option>'+Object.keys(types).map(t=>'<option value="'+t+'">'+types[t][0]+'</option>').join('')+'</select>'
   const menu=el.querySelector('select')
   menu.value=k;menu.onfocus=el.onclick=()=>selectSlot(i)
   menu.onchange=()=>{place(menu.value,i);$('slots').children[i].querySelector('select').focus()}
   drag(el,String(i))
   el.ondragover=e=>{e.preventDefault();el.classList.add('over')}
   el.ondragleave=()=>el.classList.remove('over')
   el.ondrop=e=>{
     e.preventDefault();el.classList.remove('over')
     const t=e.dataTransfer.getData('text/plain')
     if(Object.hasOwn(types,t))place(t,i)
     else if(/^[0-3]$/.test(t)&&+t<order.length){
       const a=[...order];[a[t],a[i]]=[a[i],a[t]];setOrder(a.join(''),i)
     }
   }
   $('slots').append(el)
 })
 selectSlot(active)
 const incomplete=order.includes('-')
 const z=incomplete?{error:'Choose a process for every stroke to draw the cycle.'}:solve(order,flip)
 $('flip').disabled=!!z.error
 $('status').textContent=z.error?(incomplete?'Incomplete':'Check order'):'↻  Clockwise'
 $('data').hidden=!!z.error
 $('metrics').replaceChildren()
 if(z.error){
   $('chart').innerHTML='<p>'+z.error+'</p>'
   if(!incomplete){
     const rev=[...order].reverse().join('')
     if(!solve(rev).error){
       $('chart').insertAdjacentHTML('beforeend','<div><button id="reverse">Reverse stroke order</button></div>')
       $('reverse').onclick=()=>setOrder(rev)
     }
   }
   return
 }
 $('chart').innerHTML=plot(z)
 $('metrics').innerHTML=[['Net work',(z.W/1000).toFixed(3)+' kJ'],['Efficiency',pct(z.eta)],['Carnot limit',pct(z.carnot)]].map(([a,b])=>'<div>'+a+'<div class="value">'+b+'</div></div>').join('')
 $('data').innerHTML='<h2>Stroke analysis</h2><p>Values of p, V and T refer to the start of each stroke. Positive Q means heat enters the gas. Positive W is work by the gas.</p><table><thead><tr>'+['Stroke','β','p (kPa)','V (L)','T (K)','Q (J)','W (J)'].map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+z.strokes.map(({s,k,Q,W},i)=>'<tr><td style="color:'+types[k][3]+'"><b>'+label(i)+' &nbsp; '+types[k][0]+'</b></td>'+[k==='A'?'5/3':k==='V'?'∞':types[k][1],s.p.toFixed(2),s.V.toFixed(2),s.T.toFixed(1),Q.toFixed(1),W.toFixed(1)].map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
function plot({states,strokes,Tmax}){
 const axis=key=>{
   const a=states.map(s=>s[key]),lo=Math.min(...a),hi=Math.max(...a)
   const raw=(hi-lo)/5,base=10**Math.floor(Math.log10(raw))
   const step=base*[1,2,2.5,5,10].find(x=>x>=raw/base)
   const min=Math.max(0,lo-(hi-lo)*.12),max=hi+(hi-lo)*.12
   const ticks=[]
   for(let x=Math.ceil(min/step)*step;x<=max;x+=step)ticks.push(+x.toFixed(3))
   return {min,max,ticks}
 }
 const v=axis('V'),p=axis('p')
 const X=x=>84+562*(x-v.min)/(v.max-v.min),Y=y=>378-336*(y-p.min)/(p.max-p.min)
 let svg='<svg viewBox="0 0 680 460" role="img" aria-label="Clockwise pressure versus volume cycle. State values follow in the table." fill="#435f72" text-anchor="middle"><defs><clipPath id="bounds"><rect x="84" y="42" width="562" height="336"/></clipPath></defs>'
 const txt=(x,y,t,attr='')=>'<text x="'+x+'" y="'+y+'" '+attr+'>'+t+'</text>'
 const path=(d,attr)=>'<path d="'+d+'" '+attr+'/>'
 for(const x of v.ticks)svg+=path('M'+X(x)+' 42v336','stroke="#e2e9ed"')+txt(X(x),402,x)
 for(const y of p.ticks)svg+=path('M84 '+Y(y)+'h562','stroke="#e2e9ed"')+txt(72,Y(y)+5,y,'text-anchor="end"')
 svg+=path('M84 42v336h562','stroke="#7d919d" fill="none"')+txt(365,434,'Volume (L)')+txt(0,0,'Pressure (kPa)','transform="translate(20 210) rotate(-90)"')
 svg+=txt(365,21,'– –   Extreme isotherms     300 K  /  '+Tmax.toFixed(1)+' K')
 const sample=f=>Array.from({length:101},(_,j)=>f(j/100))
 for(const T of [300,Tmax]){
   const curve=sample(t=>{const x=v.min+(v.max-v.min)*t;return [X(x),Y(R*T/x)]})
   svg+=path('M'+curve.join('L'),'fill="none" clip-path="url(#bounds)" stroke="#8499a8" stroke-dasharray="6 5" stroke-width="1.6"')
 }
 const curves=strokes.map(({s,e})=>sample(t=>[X(s.V*(e.V/s.V)**t),Y(s.p*(e.p/s.p)**t)]))
 svg+=path('M'+curves.flat().join('L')+'Z','fill="#278b9a" fill-opacity=".11"')
 curves.forEach((c,i)=>{
   const k=strokes[i].k,color=types[k][3]
   svg+='<g><title>'+label(i)+' '+types[k][0]+'</title>'+path('M'+c.join('L'),'fill="none" stroke="'+color+'" stroke-width="4"')
   const angle=Math.atan2(c[51][1]-c[49][1],c[51][0]-c[49][0])*180/Math.PI
   svg+=path('M-7 -8L10 0L-7 8Z','fill="'+color+'" transform="translate('+c[50]+') rotate('+angle+')"')+'</g>'
 })
 states.forEach(({V,p},i)=>{
   svg+='<circle cx="'+X(V)+'" cy="'+Y(p)+'" r="14" fill="#142e42" stroke="white" stroke-width="2"/>'+txt(X(V),Y(p)+5,i+1,'fill="white" font-size="15" font-weight="bold"')
 })
 return svg+'</svg>'
}
render()
