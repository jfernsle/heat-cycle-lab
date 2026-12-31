const $=id=>document.getElementById(id)
// Switch views without rebuilding the running cycle or clearing a comparison.
let tsView=false,logView=false,currentPlot=null,lastPoint=null,showScene=true
function applyTheme(){
 const poly=location.hash!=='#original'
 document.body.classList.toggle('poly',poly)
 $('theme').textContent=poly?'Original theme':'Cal Poly theme'
 $('mast').textContent=poly?'CAL POLY  /  SAN LUIS OBISPO':'THERMODYNAMICS'
}
applyTheme()
window.addEventListener('hashchange',applyTheme)
$('theme').onclick=()=>{location.hash=location.hash!=='#original'?'original':'calpoly'}
function view(id){
 tsView=id==='ts'
 logView=id==='logPV'
 for(const el of $('views').children)el.setAttribute('aria-pressed',el.id===id)
 $('tsHelp').hidden=!tsView||!currentPlot
 $('logHelp').hidden=!logView||!currentPlot
 if(!currentPlot)return
 const visible=$('cursor').getAttribute('visibility')==='visible'
 $('chart').innerHTML=plot(currentPlot)
 if(visible)plot.locate(lastPoint)
}
for(const el of $('views').children)el.onclick=()=>view(el.id)

// The two handles use a shared scale. Keep its endpoints fixed during dragging.
let dragging=false
for(const kind of ['cold','hot']){
 const pin=$(kind+'Pin')
 pin.onpointerdown=()=>{dragging=true}
 pin.oninput=()=>{
   $(kind).value=pin.value
   $(kind).dispatchEvent(new Event('input'))
 }
}
function release(){
 if(dragging&&currentPlot) {dragging=false;bandView(currentPlot)}
}
window.addEventListener('pointerup',release)
window.addEventListener('pointercancel',release)
function bandView(z){
 $('window').hidden=concealed||!z.reverse||!!z.error
 if($('window').hidden)return
 const {cold,hot,Tmin,Tmax,absorb,reject,gap,strokes}=z
 const margin=5*Math.ceil((Tmax-Tmin)/40)
 const low=dragging?+$('coldPin').min:Math.max(100,Math.min(Tmin,cold)-margin)
 const high=dragging?+$('hotPin').max:Math.min(1200,Math.max(Tmax,hot)+margin)
 for(const kind of ['cold','hot']){
   const pin=$(kind+'Pin')
   pin.min=low;pin.max=high;pin.value=z[kind]
   pin.setAttribute('aria-valuetext',z[kind]+' kelvin')
 }
 const x=t=>960*(t-low)/(high-low)
 const span=(a,b,y,h,color)=>`<rect x="${x(Math.min(a,b))-Math.max(0,4-Math.abs(x(b)-x(a)))/2}" y="${y}" width="${Math.max(4,Math.abs(x(b)-x(a)))}" height="${h}" fill="${color}" rx="2"/>`
 const positive=gap>1e-7,negative=gap< -1e-7
 const possibleGrid=5*Math.ceil((absorb-1e-7)/5)<5*Math.floor((reject+1e-7)/5)
 $('scale').innerHTML=`<rect width="960" y="19" height="66" fill="#eef2f4"/>
 ${span(absorb,reject,19,66,positive?'#a4e1be':negative?'#fac4d1':'#c0c7cb')}
 ${strokes.filter(u=>u.bath).map(u=>span(u.s.T,u.e.T,u.Q>0?30:62,12,u.Q>0?'#116ca8':'#c24817')).join('')}
 ${[cold,hot].map((t,i)=>`<path d="M${x(t)} 18v68" stroke="${i?'#a63710':'#085589'}" stroke-width="2" stroke-dasharray="4 3"/>
`).join('')}`
 for(const k of ['cold','hot']){
   const label=$(k+'Label')
   label.style.left='clamp(45px,'+(x(z[k])/9.6)+'%,calc(100% - 45px))'
   label.textContent=(k==='cold'?'Tc':'Th')+' · '+z[k]+' K'
 }
 $('gap').textContent='Available ΔT = '+fixed(gap,2)+' K'
 const temps=sign=>strokes.filter(u=>sign*u.Q>0).map(({s,e})=>{
   const a=Math.min(s.T,e.T),b=Math.max(s.T,e.T)
   return fixed(a,2)+(b-a>1e-7?'–'+fixed(b,2):'')+' K'
 }).join(', ')
 $('absorb').textContent='Gas absorbs · '+temps(1)
 $('reject').textContent='Gas rejects · '+temps(-1)
 $('space').textContent=positive?'Reservoir window':negative?'No separation':'Bands touch'
 $('why').textContent=positive?
   (z.feasible?'Both reservoirs fit. ':possibleGrid?'Drag both markers into the green interval. ':'A pair exists, but the 5 K controls are too coarse. ')+
   fixed(absorb,2)+' K ≤ Tc < Th ≤ '+fixed(reject,2)+' K.':
   (negative?'The coldest rejection is below the warmest absorption. ':'The two bounds coincide. ')+
   'No distinct reservoir pair works for this path. Change the gas cycle.'
}

// Illustrate external thermal contacts only. The working gas stays closed.
function reservoirArt(mode,i){
 const shapes={
 flame:'<path fill="#bf4414" d="M0 -20Q18 -4 13 8Q7 20 -7 15Q-20 9 -10 -9L-7 -2Q1 -8 0 -20"/><path fill="#ffcf57" d="M2 -5Q15 11 2 15Q-9 15 -5 6Z"/>',
 house:'<path d="M-16 0V16H16V0L0 -13Z" fill="white"/><path d="M-20 2L0 -16L20 2M6 -11V-17H11V-7"/><path d="M-5 16V3H5V16" fill="#ffc65c"/><path d="M-13 -17q-4 -3 0 -6M-7 -18q-4 -3 0 -6"/>',
 food:'<rect x="-18" y="-21" width="36" height="42" rx="5" fill="#fff"/><path d="M-18 -9H18M-14 -5V3M-14 -17V-13"/><path fill="#e5653f" stroke="#88341e" d="M1 1C-11 -4 -6 16 1 13C10 16 14 -4 1 1Z"/><path stroke="#337549" d="M1 1Q0 -5 6 -5Q5 0 1 1Z"/>',
 air:'<path d="M-22 -6H5a6 6 0 1 0 -6 -6M-16 2H16a5 5 0 1 0 -4 -7M-22 10H1a5 5 0 1 1 -5 5" fill="none"/>',
 sink:'<rect x="-20" y="-14" width="40" height="28" rx="5" fill="white"/><path d="M-14 -9V9M-7 -9V9M0 -9V9M7 -9V9M14 -9V9M-14 14V18M14 14V18"/>'
 }
 const [id,name]=({engine:[['sink','Cooler'],['flame','Heat source']],fridge:[['food','Food storage'],['air','Room air']],pump:[['air','Outdoors'],['house','Home heating']]})[mode][i]
 return `<g transform="translate(50 28)" stroke="${i?'#9b3819':'#095b92'}" stroke-linejoin="round" stroke-linecap="round" stroke-width="2">${shapes[id]}</g><text x="50" y="116" font-size="12">${name}</text>`
}
