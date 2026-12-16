const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:360,height:740}})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.setDefaultTimeout(3000)
 await p.goto(pathToFileURL(resolve('assets/index.html')).href)
 const click=k=>p.locator('[data-action="'+k+'"]:visible').last().click()
 await click('settings');await click('connections');await click('source:calendar')
 assert(await p.locator('[data-action="calendarAccess"]').isVisible())
 await click('dismiss')
 await p.evaluate(()=>{
   const sources=[['3','Work'],['9','Proton Calendar'],['10','<img src=x>']]
   const work=['Standup',Date.now()+60000,0],personal=['Bike ride',Date.now()+120000,0]
   phone.selectCalendar=k=>receiveAgenda(k==='9'?[personal]:[work,personal],sources,k)
   phone.reloadCalendar=()=>phone.selectCalendar(calendarSource)
   phone.selectCalendar('all')
 })
 await click('source:calendar');await click('refreshCalendars')
 assert.equal(await p.locator('dialog img').count(),0)
 await p.screenshot({path:'build/calendarPicker.png'})
 await click('selectCalendar:9')
 assert.equal(await p.evaluate(()=>screen),'connections')
 assert.equal(await p.textContent('[data-action="source:calendar"] b'),'Proton Calendar')
 assert((await p.innerText('aside')).includes('Proton Calendar'))
 await click('close')
 for(let i=0;i<3;i++){
  await click('settings');await click('appearance');await click('colors');await click('theme:'+i);await click('applyLook');await click('close')
  const content=await p.innerText('.w-agenda')
  assert(content.includes('Bike ride')&&!content.includes('Standup'))
  assert.equal(await p.evaluate(()=>document.body.dataset.theme),['Paper','Nothing','EVA-UI'][i])
 }
 await p.evaluate(()=>receiveAgenda([],[['3','Work']],'9','Selected calendar unavailable'))
 assert((await p.textContent('.w-agenda')).includes('unavailable'))
 await click('tile:agenda');await click('selectCalendar:all');await click('close')
 assert((await p.textContent('.w-agenda')).includes('Standup'))
 await p.evaluate(()=>receiveAgenda(null))
 assert((await p.textContent('.w-agenda')).includes('Connect calendar'))
 assert(!/Standup|Bike ride|Proton Calendar/.test(await p.evaluate(()=>JSON.stringify(localStorage))))
 assert.deepEqual(errors,[])
 console.log('Agenda selection, refresh, themes, missing calendar and permission loss passed')
 }finally{await browser.close()}
})()
