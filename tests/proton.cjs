const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
const calendar=(...events)=>['BEGIN:VCALENDAR','VERSION:2.0',...events.map(e=>'BEGIN:VEVENT\n'+e+'\nEND:VEVENT'),'END:VCALENDAR'].join('\n').replace(/\n/g,'\r\n')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:360,height:740},timezoneId:'America/Chicago'})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.setDefaultTimeout(5000)
 await p.goto(pathToFileURL(resolve('assets/index.html')).href)
 const parse=text=>p.evaluate(text=>new Promise((resolve,reject)=>{
  const w=agendaWorker()
  w.onmessage=e=>{w.terminate();resolve(e.data)}
  w.onerror=e=>reject(Error(e.message))
  w.postMessage({text,now:Date.parse('2026-03-06T10:00:00Z')})
 }),text)
 assert.deepEqual(await parse(calendar()),[])
 assert.equal(await parse('<html>Login</html>'),null)
 const rows=await parse(calendar(
  'UID:a\nDTSTART;TZID=America/New_York:20260306T090000\nDTEND;TZID=America/New_York:20260306T100000\nRRULE:FREQ=DAILY;COUNT=6\nEXDATE;TZID=America/New_York:20260307T090000\nSUMMARY:Standup',
  'UID:a\nRECURRENCE-ID;TZID=America/New_York:20260309T090000\nDTSTART;TZID=America/New_York:20260309T140000\nSUMMARY:Rescheduled',
  'UID:a\nRECURRENCE-ID;TZID=America/New_York:20260310T090000\nSTATUS:CANCELLED',
  'UID:b\nDTSTART;VALUE=DATE:20260308\nDTEND;VALUE=DATE:20260309\nSUMMARY:All day',
  'UID:c\nDTSTART:20260306T092000Z\nDTEND:20260306T103000Z\nSUMMARY:Already\\, in pro\n gress',
  'UID:d\nDTSTART:20260314T090000Z\nSUMMARY:Outside',
  'UID:e\nDTSTART:20260312T092000Z',
  'UID:f\nDTSTART:20260311T072000Z\nSTATUS:CANCELLED'))
 assert.deepEqual(rows.map(r=>r[0]),['Already, in progress','Standup','All day','Standup','Rescheduled','Standup','Busy'])
 assert.equal(rows[1][1],Date.parse('2026-03-06T14:00:00Z'))
 assert.equal(rows[3][1],Date.parse('2026-03-08T13:00:00Z'))
 assert.equal(rows[2][2],1)
 assert.equal(rows[2][1],Date.parse('2026-03-08T00:00:00Z'))
 console.log('Worker recurrence, exclusion, time zone, DST, all-day and override checks passed')
 const dt=new Date(Date.now()+3600000).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
 await p.evaluate(sample=>{
  window.jobId=0;window.sample=sample
  phone.protonFetch=()=>++jobId
  phone.protonBody=()=>window.sample
  phone.protonFinish=(id,ok)=>ok
  phone.protonRemove=()=>receiveAgenda([['Device only',Date.now()+50000,0]])
 },calendar('UID:z\nDTSTART:'+dt+'\nSUMMARY:Coffee with <img src=x>'))
 const click=k=>p.locator('[data-action="'+k+'"]:visible').last().click()
 await click('settings');await click('connections');await click('protonSettings')
 await p.screenshot({path:'build/proton.png'})
 const fake='https://calendar.proton.me/api/calendar/v1/url/test/calendar.ics?Key=syntheticKey'
 await p.fill('#protonLink',fake);await click('protonConnect')
 await p.evaluate(()=>protonResult(jobId,'ready'))
 await p.waitForFunction(()=>proton.active&&!proton.job)
 await click('dismiss');await click('close')
 assert((await p.textContent('.w-agenda')).includes('Coffee with'))
 assert.equal(await p.locator('.w-agenda img').count(),0)
 assert(!/syntheticKey|Coffee with/.test(await p.evaluate(()=>JSON.stringify(localStorage))))
 assert(!(await p.content()).includes('syntheticKey'))
 await click('tile:agenda');await click('protonSettings');await click('protonReplace')
 await p.fill('#protonLink',fake);await click('protonConnect')
 await p.evaluate(()=>{window.sample='not an ICS';protonResult(jobId,'ready')})
 await p.waitForFunction(()=>!proton.job)
 assert(await p.evaluate(()=>proton.active&&agenda[0][0].startsWith('Coffee')&&!!proton.error))
 await click('protonRefresh')
 await p.evaluate(()=>protonResult(jobId,'expired'))
 assert(await p.evaluate(()=>!agenda.length))
 await click('protonConfirm');await click('protonRemove');await click('close')
 assert((await p.textContent('.w-agenda')).includes('Device only'))
 assert.deepEqual(errors,[])
 console.log('Direct link, privacy, failed replacement, revoked link and removal passed')
 }finally{await browser.close()}
})()
