const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}})
  page.setDefaultTimeout(3500)
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.clock.setFixedTime(new Date('2026-12-14T09:41:00'))
  await page.goto(pathToFileURL(resolve('assets/index.html')).href)
  const click=a=>page.locator('[data-action="'+a+'"]:visible').last().click()
  for(const [name,index] of [['Modern',17],['Mono',18]]){
   await click('settings');await click('appearance');await click('colors')
   await click('theme:'+index)
   await click('applyLook');await click('close')
   await page.reload()
   assert.equal(await page.evaluate(()=>state.theme),'EVA-UI '+name)
   await page.evaluate(()=>{
    phone.status=()=>JSON.stringify({volume:5,max:10,network:'Wi-Fi',ram:8000,free:3200,space:35000000000})
    state.weather='Boston'
    receiveData('weather','Boston',{city:'Boston, MA',current:{temperature_2m:9,weather_code:2},daily:{temperature_2m_min:[3],temperature_2m_max:[12]}})
    receiveAgenda([['Coffee with Sam',Date.now()+3600000,0]])
    receiveMedia({mode:'session',state:'Playing',id:1,player:'Sample player',title:'Across the Bay',artist:'Field Notes',toggle:true,next:true,previous:true,position:67000,duration:240000})
   })
   await page.screenshot({path:'build/EVA-'+name+'.png'})
   assert.equal(await page.locator('.sectionID').count(),1)
   const label=()=>page.locator('main [data-action=launcherMenu]').innerText()
   assert.equal((await label()).trim(),'01 / HOME')
   await click('page:0')
   assert.equal((await label()).trim(),'02 / TODAY')
   await click('page:1')
   assert.equal((await label()).trim(),'03 / DESK')
   await click('page:-1')
   await click('music')
   assert.equal(await page.locator('.segments').count(),1)
   await click('close')
   for(const [hour,period] of [[9,'AM'],[22,'PM']]){
    await page.clock.setFixedTime(new Date(2026,11,14,hour,41))
    await page.setViewportSize({width:320,height:740})
    await page.evaluate(()=>{state.twelve=true;render()})
    const suffix=page.locator('.clock sup')
    assert.equal(await suffix.textContent(),period)
    assert(await suffix.evaluate(el=>{
     el.style.fontSize='19.5px'
     return parseFloat(getComputedStyle(el).letterSpacing)>0&&el.offsetWidth>=el.offsetHeight&&
      el.getBoundingClientRect().right<=innerWidth
    }))
    if(period==='PM')await page.locator('main header').evaluate(el=>el.scrollIntoView())
    if(period==='PM')await page.screenshot({path:'build/EVA-'+name+'-PM.png',clip:{x:0,y:0,width:320,height:160}})
   }
   for(const width of [320,360,412]){
    await page.setViewportSize({width,height:740})
    for(const cards of [false,true])for(const twelve of [true,false]){
     const ok=await page.evaluate(([cards,twelve])=>{
      Object.assign(state,{cards,twelve});render()
      return main.scrollWidth<=main.clientWidth&&$('.clock').scrollWidth<=$('.clock').clientWidth+2
     },[cards,twelve])
     assert(ok,JSON.stringify({name,width,cards,twelve}))
    }
   }
   await page.setViewportSize({width:390,height:844})
   await page.evaluate(()=>{state.cards=false;state.twelve=false;render()})
  }
  assert.deepEqual(errors,[])
  console.log('Modern and Mono selection, persistence, media and 12/24-hour layout checks passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
