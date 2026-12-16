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
   window.requests=[];window.granted=false
   window.PanelDevice={grants:()=>JSON.stringify({usage:granted,Contacts:false}),today:(id,s)=>requests.push([id,JSON.parse(s)]),settings:()=>requests.push('settings')}
   window.Phone={battery:()=>67,status:()=>JSON.stringify({charge:true,temp:31,uptime:70,free:1234,ram:8000}),flashlight:k=>requests.push(k)}
  })
  await start()
  await p.evaluate(()=>{
   state.hiddenApps=['secret/one'];state.offline=true;state.custom='private-url'
   receiveApps([['secret/one','Hidden'],['secret/two','Hidden alias'],['safe/app','Sample app']])
  })
  await click('settings');await click('menu:home');await click('widgets')
  for(const k of ['privacyDash','controls','monitor','health','screenTime'])await click('widget:'+k)
  await click('close')
  await click('panel:privacyDash')
  assert.doesNotMatch(await p.innerText('aside'),/private-url/)
  await click('close');await click('panel:monitor')
  assert.match(await p.innerText('aside'),/31°C/)
  await click('close');await click('diagnostics');await click('close')
  await click('panel:controls');await click('flash:toggle')
  assert.deepEqual(await p.evaluate(()=>requests),['toggle'])
  await click('close');await click('panel:screenTime');await click('panel:toggle')
  assert.match(await p.innerText('aside'),/Access needed/)
  await click('panel:access')
  assert.deepEqual(await p.evaluate(()=>requests),['toggle','settings'])
  await p.evaluate(()=>{granted=true;resumeHome()})
  assert.deepEqual(await p.evaluate(()=>requests.at(-1)[1]),['safe'])
  await p.evaluate(()=>receiveDaily(dailyTicket,{safe:3600000,secret:99999999,work:301200}))
  assert.match(await p.innerText('aside'),/Sample app/)
  assert.equal(await p.evaluate(()=>dailyTotal()),'1h 0m')
  assert.doesNotMatch(await p.evaluate(()=>JSON.stringify(localStorage)+layoutCode()),/Sample app|3600000/)
  await p.evaluate(()=>{const id=dailyTicket;clearDaily();receiveDaily(id,{safe:400});granted=false;resumeHome()})
  assert.doesNotMatch(await p.innerText('aside'),/Sample app/)
  assert.equal(await p.evaluate(()=>daily.length),0)
  await click('panel:toggle')
  assert.equal(await p.evaluate(()=>state.screenTime),false)
  console.log('Device widgets, screen time opt-in, hidden apps, revocation and stale results passed')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
