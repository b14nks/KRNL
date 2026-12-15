const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:320,height:680}})
  const errors=[]
  p.setDefaultTimeout(3000)
  p.on('pageerror',e=>errors.push(String(e)))
  await p.addInitScript(()=>{
   window.calls=[];window.zeroReady=false;window.write=false
   window.Phone={battery:()=>72,status:()=>JSON.stringify({temp:32,mv:4000,health:2,ram:2048,uptime:65}),
    external:(...args)=>calls.push(args),media:(...args)=>calls.push(args)}
   window.TerminalDevice={zeroHandles:()=>zeroReady,canWrite:()=>write,
    clock:(...args)=>calls.push(args),brightness:n=>calls.push(['brightness',n]),volume:n=>calls.push(['volume',n]),
    remind:(n,text)=>calls.push(['remind',n,text]),reminders:()=>JSON.stringify([[Date.now()+100000,'Laundry','id']]),
    cancelReminder:id=>calls.push(['cancel',id])}
  })
  await p.goto(pathToFileURL(resolve('assets/index.html')).href)
  const click=a=>p.locator('[data-action="'+a+'"]:visible').last().click()
  const cmd=async s=>{await click('command');await p.fill('#query',s);await p.press('#query','Enter')}
  const last=()=>p.evaluate(()=>calls.at(-1))
  const confirm=()=>click('executeConfirmed')
  const close=()=>click('close')
  const content=()=>p.locator('aside').textContent()
  await cmd('alarm 7:30')
  assert.match(await p.locator('dialog').textContent(),/Android clock/)
  await confirm()
  assert.deepEqual(await last(),[false,450,false])
  await p.evaluate(()=>window.zeroReady=true)
  await cmd('timer 15m');assert.deepEqual(await last(),[true,900,true])
  await cmd('alarm 12am');assert.deepEqual(await last(),[false,0,true])
  await cmd('alarm 1:23 pm');assert.deepEqual(await last(),[false,803,true])
  await cmd('note Buy Coffee');await cmd('note 2nd line')
  assert.equal(await p.evaluate(()=>state.note),'Buy Coffee\n2nd line')
  await cmd('remind 6pm Laundry');await confirm()
  const [kind,time,title]=await last()
  assert.equal(kind,'remind');assert.equal(title,'Laundry')
  assert(await p.evaluate(n=>new Date(n).getHours()===18&&n>Date.now(),time))
  await cmd('reminders');await click('cancelReminder:id')
  assert.deepEqual(await last(),['cancel','id']);await close()
  await cmd('brightness 40')
  assert.match(await p.locator('dialog').textContent(),/modify system settings/)
  await click('dismiss');await close()
  await p.evaluate(()=>window.write=true)
  await cmd('brightness 40');assert.deepEqual(await last(),['brightness',40])
  await cmd('volume 70');assert.deepEqual(await last(),['volume',70])
  await cmd('volume up');assert.deepEqual(await last(),['up',0])
  await cmd('define entropy')
  assert.deepEqual(await last(),['up',0]);await confirm()
  assert.deepEqual(await last(),['search','define entropy'])
  await p.evaluate(()=>{
   state.offline=true;state.f=true
   const now=Date.now()
   cache.weather={time:now,data:{city:'Boston',current:{weather_code:0,temperature_2m:8},daily:{time:[now/1000-10,now/1000+86390],temperature_2m_min:[0,10],temperature_2m_max:[8,20],weather_code:[0,63]}}}
   receiveAgenda([['Lunch & plans',now+300000,0]])
   playback={mode:'session',next:true,id:11}
  })
  await cmd('next');assert.deepEqual(await last(),['next',11])
  await cmd('next event')
  assert.match(await p.locator('dialog').textContent(),/Lunch & plans/)
  await click('dismiss')
  await cmd('weather tomorrow');assert.match(await content(),/Rain.*50°F.*68°F/s);await close()
  await cmd('battery');assert.match(await content(),/4.00 V.*Good/s);await close()
  await cmd('sys');assert.match(await content(),/1h 5m/);await close()
  await cmd('help timer');assert.equal(await p.inputValue('#guideFilter'),'timer')
  await p.fill('#guideFilter','brightness')
  await p.locator('#guideRows button').first().click()
  assert.equal(await p.inputValue('#query'),'brightness 40')
  const count=await p.evaluate(()=>calls.length)
  for(const q of ['timer 0s','timer 25h','alarm 25:30','alarm 0pm','remind 99am task','volume 101','brightness 0','define entropy']){
   await p.fill('#query',q);await p.press('#query','Enter')
   assert.equal(await p.locator('#answers button').count(),0)
  }
  assert.equal(await p.evaluate(()=>calls.length),count)
  assert(!await p.evaluate(()=>/Laundry|entropy/.test(JSON.stringify(localStorage))))
  assert.deepEqual(errors,[])
  console.log('Terminal commands, Android fallback, consent, privacy, units, help and invalid input passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
