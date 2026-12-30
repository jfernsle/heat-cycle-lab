// Each sample uses the same closure, bath assignment and feasibility test as playback.
function explore(z){
 $('explore').hidden=!!z.error
 if(z.error)return
 const horizontal=$('independent'),vertical=$('dependent')
 const metric=z.reverse?(z.mode==='pump'?'Heating COP':'Cooling COP'):'Efficiency (%)'
 const shapeName=z.ratio.axis?'Pressure ratio':'Volume ratio'
 const option=(select,key)=>select.querySelector('[value="'+key+'"]')
 for(const select of [horizontal,vertical])option(select,'performance').textContent=metric
 option(horizontal,'shape').textContent=shapeName
 option(horizontal,'shape').disabled=!z.ratio.adjustable
 option(vertical,'gap').disabled=!z.reverse
 if(!z.reverse&&vertical.value==='gap')vertical.value='entropy'
 if(!z.ratio.adjustable&&horizontal.value==='shape')horizontal.value='tau'
 if(horizontal.value==='performance'&&vertical.value==='performance')vertical.value='entropy'
 horizontal.onchange=()=>explore(z)
 vertical.onchange=()=>{
   if(horizontal.value==='performance'&&vertical.value==='performance')horizontal.value='tau'
   explore(z)
 }
 const xKey=horizontal.value,yKey=vertical.value
 const useShape=xKey==='shape'
 const bath=xKey==='cold'||xKey==='hot'
 const linked=!bath&&$('link').checked
 const {low,cold,hot}=settings
 const inputs=[]
 const start=useShape?0:xKey==='cold'?100:xKey==='hot'?cold+5:low+20
 const end=useShape?1000:xKey==='cold'?Math.min(hot-5,1000):xKey==='hot'?1200:Math.min(low*3,1000)
 const step=5
 function values(model){
   return {tau:model.Tmin/model.Tmax,shape:model.ratio.axis?model.ratio.p:model.ratio.V,
     cold:model.cold,hot:model.hot,performance:model.performance*(model.reverse?1:100),
     entropy:model.entropy,gap:model.gap,work:Math.abs(model.W),
     normalized:1000*model.entropy/(model.mode==='pump'?model.Qout:model.Qin)}
 }
 function add(model,options,selected){
   const row=values(model)
   inputs.push({x:row[xKey],y:row[yKey],row,model,options,selected})
 }
 for(let i=start;i<=end;i+=step){
   const opts={...settings}
   if(useShape)opts.shape=i/1000
   else if(bath)opts[xKey]=i
   else opts.high=i
   if(linked){opts.cold=low;opts.hot=opts.high}
   add(solve(order,flip,opts),opts,false)
 }
 add(z,{...settings},true)
 inputs.sort((a,b)=>a.x-b.x)
 const rows=inputs.filter((d,i)=>d.selected||![inputs[i-1],inputs[i+1]].some(e=>e&&Math.abs(e.x-d.x)<1e-11&&Math.abs(e.y-d.y)<1e-11&&(e.selected||e===inputs[i-1])))
 const current=rows.findIndex(d=>d.selected)
 const labelX=horizontal.selectedOptions[0].textContent
 const labelY=vertical.selectedOptions[0].textContent
 const fmt=(key,v)=>fixed(v,key==='cold'||key==='hot'?0:key==='tau'?4:3)
 const varying=useShape?'The gas temperature extrema stay fixed. The other ratio follows from closure.':
   bath?'The gas path and the other reservoir stay fixed. Using a point unlinks the reservoirs.':
   'Gas minimum stays at '+low+' K. Gas maximum varies at fixed log-space shape. '+(linked?'Reservoirs track the gas extrema.':'Reservoir temperatures stay fixed.')
 $('conditions').textContent=varying+' '+(yKey==='normalized'?'Heat means '+(z.mode==='pump'?'heat delivered.':z.reverse?'heat extracted.':'heat absorbed.')+' ':'')+
   'Shaded regions show proposed paths that cannot operate. Boundaries are sampled.'
 const W=815,H=325,L=92,B=266,T=20,F=790
 const xmin=rows[0].x,xmax=rows.at(-1).x
 const ys=rows.map(r=>r.y)
 let ymin=Math.min(...ys),ymax=Math.max(...ys)
 const flat=ymax-ymin<1e-9
 if(flat){const pad=Math.max(.1,Math.abs(ymin)*.1);ymin-=pad;ymax+=pad}
 const Y=y=>B-(y-ymin)/(ymax-ymin)*(B-T)
 const X=x=>xmax-xmin<1e-10?(F+L)/2:L+(x-xmin)/(xmax-xmin)*(F-L)
 const text=(x,y,t,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}">${t}</text>`
 let svg=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${labelY} versus ${labelX}" fill="#405664" font-size="15">`
 const category=d=>d.model.feasible?0:z.reverse&&d.model.gap>1e-7?1:2
 const color=d=>['#087456','#a05800','#b51d44'][category(d)]
 $('scanKey').innerHTML='<span>Allowed</span>'+(z.reverse?
   '<span class="otherBath">Needs different reservoirs</span><span class="noBath">No pair works</span>':
   '<span class="noBath">Forbidden with these reservoirs</span>')+'<span>Current cycle</span>'
 const xFlat=xmax-xmin<1e-10
 if(xFlat)$('conditions').textContent+=' Only one horizontal value is available. Choose a different axis to see a range.'
 const px=d=>X(d.x),py=d=>Y(d.y)
 let bandStart=L
 rows.forEach((d,i)=>{
   const kind=category(d)
   if(i+1<rows.length&&category(rows[i+1])===kind)return
   const right=i===rows.length-1?F:(px(rows[i+1])+px(d))/2
   if(kind)svg+=`<rect x="${bandStart}" y="${T}" width="${right-bandStart}" height="${B-T}" fill="${kind===1?'#fff0cf':'#fce8ec'}"/>`
   bandStart=right
 })
 for(let i=0;i<=4;i++){
   const y=ymin+(ymax-ymin)*i/4
   svg+=`<path d="M${L} ${Y(y)}H${F}" stroke="#cad7da"/>`+text(L-9,Y(y)+5,Number(y.toPrecision(4)),'end')
   const x=xmin+(xmax-xmin)*i/4
   if(!xFlat||i===2)svg+=text(X(x),B+22,Number(x.toPrecision(4)))
 }
 if(ymin<0&&ymax>0)svg+=`<path d="M${L} ${Y(0)}H${F}" stroke="#526977" stroke-dasharray="4 3"/>`
 svg+=text((L+F)/2,H-6,labelX)+`<text transform="translate(16 144) rotate(-90)" text-anchor="middle">${labelY}</text>`
 for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i],m=(px(a)+px(b))/2,h=(py(a)+py(b))/2
   for(const r of [a,b])svg+=`<path d="M${px(r)} ${py(r)}L${m} ${h}" stroke="${color(r)}" stroke-width="3.5" stroke-linecap="round"/>`
 }
 svg+=`<circle cx="${px(rows[current])}" cy="${py(rows[current])}" r="7" fill="#ffda60" stroke="#183a38" stroke-width="2"/><g id="sampleCursor"><path d="M0 ${T}V${B}" stroke="#243746" stroke-dasharray="4 4"/><circle r="10" fill="none" stroke="#243746" stroke-width="2"/></g></svg>`
 $('scanChart').innerHTML=svg
 const slider=$('sample')
 slider.max=rows.length-1
 function inspect(i){
   slider.value=i
   const r=rows[i]
   $('sampleCursor').setAttribute('transform','translate('+px(r)+' 0)')
   $('sampleCursor').lastElementChild.setAttribute('cy',py(r))
   $('sampleValues').innerHTML=`<p class="${r.model.feasible?'pass':'fail'}">${r.model.feasible?'Allowed':!z.reverse?'Forbidden':category(r)===1?'Needs different reservoirs':'No reservoir pair works'}</p>`+
     [[labelX,fmt(xKey,r.x)],[labelY,fmt(yKey,r.y)],['Gas maximum',fixed(r.model.Tmax,0)+' K'],['Carnot limit',z.reverse?fixed(r.model.carnot):pct(r.model.carnot)]].map(([a,b])=>`<div>${a}<b>${b}</b></div>`).join('')
   $('applyPoint').disabled=r.selected
   $('applyPoint').onclick=()=>{if(bath)$('link').checked=false;configure(r.options)}
 }
 slider.oninput=()=>inspect(+slider.value)
 const chart=$('scanChart').firstElementChild
 chart.onpointerdown=e=>{
   const x=(e.clientX-chart.getBoundingClientRect().left)*W/chart.getBoundingClientRect().width
   inspect(rows.reduce((best,r,i)=>Math.abs(px(r)-x)<Math.abs(px(rows[best])-x)?i:best,0))
 }
 inspect(current)
}
