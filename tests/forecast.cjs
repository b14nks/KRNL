const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:320,height:690},isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  p.setDefaultTimeout(3000)
  const click=a=>p.locator('[data-action="'+a+'"]:visible').last().click()
  const start=()=>p.goto(require('node:url').pathToFileURL(require('node:path').resolve('assets/index.html')).href)
  await p.addInitScript(()=>{
   window.requests=[]
   window.Phone={battery:()=>71,radar:(...args)=>requests.push(args)}
  })
  await start()
  await click('settings');await click('menu:home');await click('widgets')
  for(const k of ['astronomy','rain','queue','count'])await click('widget:'+k)
  await click('close')
  await p.evaluate(()=>{
   const now=Math.floor(Date.now()/1000)
   state.weather='Sample'
   receiveData('weather','Sample',{city:'Sample',latitude:42.36,longitude:-71.06,timezone:'UTC',
    daily:{time:[now-36000],sunrise:[now-7200],sunset:[now+7200],temperature_2m_min:[10],temperature_2m_max:[20]},
    current:{temperature_2m:12,weather_code:0},
    hourly:{time:[now-3600,now+900,now+4500],precipitation_probability:[100,5,80],precipitation:[3,0,2],weather_code:[95,1,71]}})
  })
  assert.deepEqual(await p.evaluate(()=>[45,95,0].map(code=>{
   const t=Date.now()/1000
   return outlook(new Date(),{hourly:{time:[t+30],precipitation_probability:[0],weather_code:[code]}})[0].soon
  })),[true,true,false])
  await click('sky:sun')
  assert.match(await p.innerText('aside'),/(2h 0m|1h 59m) left/)
  assert.equal(await p.evaluate(()=>moonAt(new Date('2024-04-08T18:00Z')).name),'New moon')
  assert.equal(await p.evaluate(()=>sunAt(new Date(),{daily:{time:[Date.now()/1000-1],sunrise:[0],sunset:[0]}})),null)
  await click('close');await click('sky:rain')
  assert.match(await p.innerText('aside'),/Snow possible/)
  assert.doesNotMatch(await p.innerText('aside'),/100%/)
  assert.equal(await p.evaluate(()=>requests.length),0)
  await click('sky:radar')
  assert.deepEqual(await p.evaluate(()=>requests[0].slice(1)),[424,-711])
  await p.evaluate(()=>receiveRadar(requests[0][0],0,null))
  assert.match(await p.innerText('#radar'),/unavailable/i)
  await click('close');await p.evaluate(()=>state.offline=true);await click('sky:rain')
  assert.equal(await p.locator('[data-action="sky:radar"]').count(),0)
  await click('close')
  await p.evaluate(()=>receiveAgenda([['Sensitive event',Date.now()+27*3600000,false]]))
  await click('tile:count');await click('pickDate:0');await click('apply')
  assert.match(await p.innerText('.w-count'),/1d 3h/)
  assert.doesNotMatch(await p.evaluate(()=>JSON.stringify(localStorage)),/Sensitive event/)
  await click('tile:count');await p.evaluate(()=>receiveAgenda(null))
  assert.doesNotMatch(await p.innerText('aside'),/Sensitive event/)
  await click('close')
  await p.evaluate(()=>receiveMedia({mode:'session',title:'Current',state:'Playing',queue:['Up next',['Future <b>title','Next item']]}))
  await p.locator('.w-queue').click()
  assert.match(await p.innerText('.songList'),/Future <b>title/)
  await p.evaluate(()=>receiveMedia({mode:'off'}))
  assert.doesNotMatch(await p.textContent('body'),/Future <b>title/)
  await click('close');await p.reload()
  assert.match(await p.innerText('.w-count'),/1d 3h/)
  console.log('Astronomy, hourly precipitation, radar consent, countdown privacy and queue transitions passed')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
