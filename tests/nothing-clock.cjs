const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage()
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('assets/index.html')).href)
  for(const [hour,period] of [[9,'AM'],[11,'AM'],[12,'PM'],[21,'PM']]){
   await p.clock.setFixedTime(new Date(2026,11,14,hour,41))
   for(const width of [320,360,412]){
    await p.setViewportSize({width,height:740})
    for(const cards of [true,false]){
     await p.evaluate(cards=>{
      Object.assign(state,{theme:'Nothing',cards,twelve:true})
      Object.assign(state.design,{mode:'manual',size:2})
      render()
     },cards)
     const suffix=p.locator('.clock sup')
     assert.equal(await suffix.textContent(),period)
     assert(await suffix.evaluate(el=>{
      const box=el.getBoundingClientRect()
      const digits=el.parentElement.querySelector('svg.digits').getBoundingClientRect()
      return getComputedStyle(el).color===getComputedStyle(document.body).color&&
       box.left>digits.right&&box.right<=innerWidth&&
       Math.abs(box.top+box.height/2-digits.top-digits.height/2)<2
     }),JSON.stringify({hour,width,cards}))
    }
   }
  }
  await p.evaluate(()=>{state.twelve=false;render()})
  assert.equal(await p.locator('.clock sup').count(),0)
  console.log('Nothing clock AM/PM color, spacing, alignment and 24-hour mode passed')
 }finally{await browser.close()}
})()
