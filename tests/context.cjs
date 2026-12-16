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
   window.opened=[]
   window.Phone={battery:()=>67,open:id=>{opened.push(id);appLaunched(id)},nextZeroAlarm:()=>Date.now()+3600000}
  })
  const time=async value=>{await p.clock.setFixedTime(new Date('2026-12-15T'+value+':00'));await p.evaluate(()=>render())}
  await p.clock.setFixedTime(new Date('2026-12-15T07:30:00'))
  await start()
  const install=()=>p.evaluate(()=>{
   zeroState(true,true,false,false)
   receiveApps([['notes/Main','Notes app'],['chat/Main','Chat'],['maps/Main','Maps'],['hidden/One','Hidden'],['hidden/Two','Alias']])
  })
  await install()
  await p.evaluate(()=>{
   state.grid=arrange(state.widgets)
   state.pins=['open:maps/Main','run:weather']
   state.offline=true;state.hiddenApps=['hidden/One']
   save()
  })
  const grid=()=>p.evaluate(()=>JSON.stringify([state.widgets,state.grid,state.pins,state.fav]))
  const original=await grid()
  assert.equal(await p.locator('.contextHome').count(),0)
  const settings=async()=>{await click('settings');await click('menu:home');await click('context:settings')}
  await settings();await click('context:toggle');await click('periodPick:0')
  assert.equal(await p.locator('[data-action="periodChoose:hidden/Two"]').count(),0)
  await click('periodChoose:notes/Main');await click('back');await click('close')
  assert.match(await p.innerText('.periodCards'),/08:30/)
  await p.evaluate(()=>{state.twelve=true;receiveAgenda([['Confidential title',Date.now()+7200000,false]])})
  assert.match(await p.innerText('.periodCards'),/9:30 AM/)
  assert.doesNotMatch(await p.innerText('.periodCards'),/Confidential/)
  await p.evaluate(()=>{state.twelve=false;receiveAgenda(null)})
  const names=()=>p.locator('.periodApps button').allTextContents()
  assert.deepEqual(await names(),['Notes app','Maps'])
  await click('periodOpen:notes/Main')
  assert.deepEqual(await p.evaluate(()=>opened),['notes/Main'])
  assert.equal(await p.evaluate(()=>localStorage.krnlPeriods),undefined)
  await settings();await click('context:learn');await click('close')
  await p.evaluate(()=>{appLaunched('chat/Main');appLaunched('hidden/Two');appLaunched('unknown/Main');render()})
  assert.deepEqual(await names(),['Notes app','Maps','Chat'])
  assert.deepEqual(await p.evaluate(()=>Object.keys(JSON.parse(localStorage.krnlPeriods)[0])),['chat/Main'])
  await p.reload();await install()
  assert.deepEqual(await names(),['Notes app','Maps','Chat'])
  assert.equal(await p.evaluate(()=>periodSuggestions(new Date('2026-12-19T07:30:00')).length),2)
  const scores=()=>p.evaluate(()=>localStorage.krnlPeriods)
  const before=await scores()
  await click('command');await click('incognito');await click('close')
  await p.evaluate(()=>appLaunched('chat/Main'))
  assert.equal(await scores(),before)
  assert.deepEqual(await names(),[])
  await click('command');await click('incognito');await click('close')
  for(const [t,i] of [['04:59',3],['05:00',0],['09:00',1],['17:00',2],['22:00',3],['00:00',3]]){
   await time(t)
   assert.equal(await p.locator('.contextHome').getAttribute('data-period'),String(i))
   assert.equal(await p.evaluate(()=>main.classList.contains('nightHome')),i===3)
   if(i===2){
    await p.evaluate(()=>receiveMedia({mode:'session',state:'Playing',title:'Sample'}))
    assert.match(await p.innerText('.periodCards'),/Playing/)
    await p.evaluate(()=>receiveMedia({mode:'off'}))
    assert.doesNotMatch(await p.innerText('.periodCards'),/Playing/)
   }
  }
  await time('07:30')
  await p.evaluate(()=>{toggleHidden('chat/Main');goHome()})
  assert.ok(!String(await scores()).includes('chat/Main'))
  await settings();await click('context:times');await require('./set-time')(p,'#period0','10:00');await click('context:apply')
  assert.equal(await p.isVisible('dialog'),true)
  await require('./set-time')(p,'#period0','08:00');await click('context:apply');await click('close')
  assert.equal(await p.locator('.contextHome').getAttribute('data-period'),'3')
  assert.ok(await p.evaluate(()=>{
   for(const theme of themes)for(const cards of [false,true]){
    state.theme=theme;state.cards=cards;render()
    if(main.scrollWidth>main.clientWidth)return false
   }
   return true
  }))
  await settings();await click('context:toggle');await click('close')
  assert.equal(await p.locator('.contextHome').count(),0)
  assert.equal(await grid(),original)
  assert.ok(!await p.evaluate(()=>layoutCode().includes('notes/Main')))
  console.log('Context Home boundaries, schedule, media, pins, opt-in learning, privacy, restart and grid restoration passed')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
