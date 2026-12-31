// Responses live only in this page. A changed physical setup starts a fresh question.
let predicting=false,concealed=false,answer=null
function study(value){
 predicting=value
 $('predict').setAttribute('aria-pressed',value)
 $('free').setAttribute('aria-pressed',!value)
 $('studyHint').textContent=value?'Use the diagrams and state temperatures to predict each new setup.':'Change a cycle and see the results immediately.'
 render()
}
$('free').onclick=()=>study(false)
$('predict').onclick=()=>study(true)
let lastChallenge=-1
$('challenge').onclick=()=>{
 const cases=[
   ['BPV','engine',300,600,300,620,null],
   ['APV','engine',300,600,300,500,null],
   ['TPV','engine',300,600,280,645,null],
   ['APAP','fridge',240,390,270,300,.99],
   ['APAP','pump',255,365,280,350,.82],
   ['TATA','fridge',300,450,300,450,null],
   ['PVPV','engine',300,525,340,560,.42],
   ['AVAV','fridge',300,600,400,450,1],
   ['APV','engine',300,600,300,600,null],
   ['APAP','pump',255,365,280,320,.99],
   ['TPV','engine',300,600,250,510,null]
 ]
 const i=(lastChallenge+1+Math.floor(Math.random()*(cases.length-(lastChallenge<0?0:1))))%cases.length
 lastChallenge=i
 const [key,mode,low,high,cold,hot,shape]=cases[i]
 settings={beta:1.25,gas:settings.gas,mode,low,high,cold,hot,shape}
 $('link').checked=false
 order=key;flip=false;active=0
 study(true)
 $('question').scrollIntoView({block:'start'})
}
function ask(z){
 const el=$('question')
 el.hidden=false
 el.innerHTML=`<h2>Can this ${deviceNames[z.mode]} operate?</h2>
 <p>Cold bath <b>${z.cold} K</b> · Hot bath <b>${z.hot} K</b>. The gas ${z.reverse?'absorbs heat from the cold bath and rejects it to the hot bath':'absorbs heat from the hot bath and rejects it to the cold bath'}. Check the direction of heat transfer throughout each stroke.</p>
 <table><thead><tr><th>Stroke</th><th>Start (K)</th><th>End (K)</th></tr></thead><tbody>
 ${z.strokes.map((u,i)=>`<tr><td>${label(i)} · ${types[u.k][0]}</td><td>${fixed(u.s.T,2)}</td><td>${fixed(u.e.T,2)}</td></tr>`).join('')}</tbody></table>
 <fieldset><legend>My prediction</legend>
 <label><input type="radio" name="vote" value="yes"> Allowed</label>
 <label><input type="radio" name="vote" value="no"> Forbidden</label></fieldset>
 <label id="which" hidden>First forbidden stroke <select id="firstFault"><option value="">Unsure</option>${z.strokes.map((u,i)=>`<option value="${i}">${label(i)} · ${types[u.k][0]}</option>`).join('')}</select></label>
 <label for="reason">What would happen at the thermal contacts? (optional)</label>
 <textarea id="reason" rows="2" placeholder="Explain your reasoning…"></textarea>
 <button id="reveal" disabled>Check prediction</button>`
 for(const radio of el.querySelectorAll('input'))radio.onchange=()=>{
   $('which').hidden=radio.value==='yes'
   $('reveal').disabled=false
 }
 $('reveal').onclick=()=>{
   const allowed=el.querySelector(':checked:not(option)').value==='yes'
   answer={allowed,stroke:allowed?'':$('firstFault').value,reason:$('reason').value.trim()}
   render(true)
   $('feedback').scrollIntoView({block:'center'})
 }
}
function review(z){
 const el=$('feedback')
 el.hidden=false
 const i=z.strokes.findIndex(u=>u.bad)
 const correct=answer.allowed===z.feasible
 const missed=answer.stroke!==''&&i>=0&&+answer.stroke!==i
 let detail=''
 if(i>=0){
   const u=z.strokes[i],a=u.s.T*(u.e.T/u.s.T)**((u.bad[0]+u.bad[1])/2)
   detail='The first forbidden contact is '+label(i)+'. At '+fixed(a,2)+' K the gas would have to '+
     (u.Q>0?'absorb heat from a colder':'release heat to a hotter')+' reservoir at '+u.Tb+' K. '+
     (z.entropy>=-1e-8?'The cycle total passes the entropy test, but the universe would lose entropy during this contact.':'The total entropy change is also negative.')
 }else{
   detail='Every heat transfer goes from warmer to cooler or occurs at equal temperatures in the reversible limit. Adiabatic strokes exchange no heat.'
 }
 el.innerHTML=`<div class="bar"><h2>${!correct?'Reconsider the heat flow':missed?'Right verdict, different first stroke':'Correct prediction'}</h2>
 <div><button id="replayQuestion">Try again</button> <button id="another">New challenge</button></div></div>
 <p>You chose <b>${answer.allowed?'allowed':'forbidden'}</b>${answer.stroke!==''?' · '+label(+answer.stroke):''}. ${detail}</p>
 <p id="yourReason"></p>`
 $('yourReason').textContent=answer.reason?'Your explanation — '+answer.reason:''
 $('another').onclick=$('challenge').onclick
 $('replayQuestion').onclick=()=>{render();$('question').scrollIntoView({block:'start'})}
}
