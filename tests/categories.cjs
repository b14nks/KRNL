const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:320,height:680},isMobile:true,hasTouch:true})
  p.setDefaultTimeout(3500)
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  await p.addInitScript(()=>{
   window.opened=[]
   window.Phone={battery:()=>85,open:key=>opened.push(key),versionName:()=>'1.22.1'}
   if(!localStorage.krnl)localStorage.krnl=JSON.stringify({theme:'Frutiger Aero',aliases:[['w','weather']],fav:['mail'],pins:['run:playlist'],offline:true})
  })
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('assets/index.html')).href)
  const click=a=>p.locator('[data-action="'+a+'"]:visible').last().click()
  const current=()=>p.evaluate(()=>screen)
  const original=await p.evaluate(()=>localStorage.krnl)
  await click('settings')
  const groups={
   appearance:['colors','art','format'],
   'menu:home':['widgets','apps','playlist','context:settings','timing'],
   'menu:commands':['learning','universal','macros','menu:aliases','menu:pins','guide'],
   connections:['feeds','source:calendar','zero','odmt','lstn','protonSettings','refresh'],
   noticeOptions:['alert:toggle'],
   'menu:privacy':['offline','hiddenApps','incognito','open:permissions','panel:privacyDash'],
   'backup:menu':['layoutTransfer','backup:export','backup:import','defaults'],
   'menu:system':['open:settings','open:system','open:krnlProject','panel:controls','menu:tools','system','diagnostics']
  }
  assert.deepEqual(await p.locator('aside .category').evaluateAll(rows=>rows.map(r=>r.dataset.action)),Object.keys(groups))
  await p.evaluate(()=>{
   const old=document.body.dataset.theme
   for(const theme of themes){
    document.body.dataset.theme=theme
    if(sheet.scrollWidth>sheet.clientWidth||[...sheet.querySelectorAll('.category span')].some(e=>e.scrollWidth>e.clientWidth))throw Error(theme)
   }
   document.body.dataset.theme=old
  })
  await p.screenshot({path:'build/Settings-123.png'})
  for(const [group,actions] of Object.entries(groups)){
   await click(group)
   for(const a of actions)assert.ok(await p.isVisible('aside [data-action="'+a+'"]'),a)
   if(group==='menu:system'){
    assert.match(await p.innerText('aside'),/1\.22\.1/)
    await click('open:krnlProject')
   }
   if(group==='backup:menu'){await click('defaults');await click('dismiss')}
   if(group==='menu:privacy')assert.equal(await p.locator('aside [data-action=privacy]').count(),0)
   await click('back');assert.equal(await current(),'settings',group)
  }
  assert.deepEqual(await p.evaluate(()=>opened),['krnlProject'])
  assert.equal(await p.evaluate(()=>localStorage.krnl),original)
  await click('menu:home');await click('playlist');await click('edit:1')
  assert.equal(await p.inputValue('#name'),'Desk')
  await click('back');await click('back');assert.equal(await current(),'homeSettings')
  await click('close');await click('command');await p.fill('#query','playlist');await p.press('#query','Enter')
  assert.equal(await current(),'playlist')
  await click('close');await click('settings');await click('backup:menu')
  const keep=()=>p.evaluate(()=>[state.fav,state.pages,state.aliases,state.pins,state.offline,state.theme])
  const preserved=await keep()
  await p.evaluate(()=>{state.widgets=['power'];state.grid=arrange(state.widgets,{});save()})
  await click('defaults');await click('resetWidgets')
  assert.equal(await current(),'backup')
  assert.ok(await p.evaluate(()=>!state.grid&&JSON.stringify(state.widgets)===JSON.stringify(defaultWidgets)))
  await p.reload()
  assert.deepEqual(await keep(),preserved)
  assert.deepEqual(errors,[])
  console.log('Eight Settings categories, narrow layouts, legacy command, profile gating and unchanged preferences passed')
 }finally{await browser.close()}
})()
