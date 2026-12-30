const {chromium}=require('playwright'),assert=require('node:assert')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1220,height:900}})
const errors=[]
p.on('pageerror',e=>errors.push(e))
await p.goto('file://'+process.cwd()+'/index.html')
const l=s=>p.locator(s)
p.setDefaultTimeout(5000)
for(const k of await l('#preset option').evaluateAll(a=>a.map(e=>e.value).filter(Boolean))){
 await l('#preset').selectOption(k)
 assert.equal(await l('#chart svg').count(),1)
 await l('#flip').click()
 assert.equal(await l('#chart svg').count(),1)
}
await l('#three').click()
await l('#clear').click()
for(const i of [0,1,2])await l('.tile').nth(i).dragTo(l('.slot').nth(i))
assert.equal(await l('#chart svg').count(),1)
await l('.grip').nth(0).dragTo(l('.slot').nth(1))
assert.equal(await l('#chart svg').count(),0)
await l('#reverse').click({timeout:2000})
await l('#four').click()
await l('.slot select').nth(3).selectOption('A')
await p.setViewportSize({width:375,height:820})
await l('#preset').selectOption('PTPT')
assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
assert.equal(errors.length,0)
}finally{await b.close()}
})()
