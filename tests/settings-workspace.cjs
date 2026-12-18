const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:360,height:740},hasTouch:true})
  p.setDefaultTimeout(4000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('assets/index.html')).href)
  const click=k=>p.locator('[data-action="'+k+'"]:visible').last().click()
  const pick=async(id,i)=>{await p.click('#'+id);await p.click('#settingPicker [data-index="'+i+'"]')}
  const current=()=>p.evaluate(()=>screen)
  const reset=async key=>{await click('resetSetting');await click('resetField:'+key)}
  const root=()=>click('crumb:0')
  await p.evaluate(()=>{
   window.ready=true;window.events=[]
   for(const name of ['Theme','OdmtTheme','LstnTheme','Landscape','OdmtLandscape']){
    phone['accepts'+name]=()=>ready
    phone['share'+name]=x=>events.push([name,x])
   }
   zeroState(true,true,true,true,true,true)
  })
  await click('settings');await click('menu:home');await click('homeLayout')
  await pick('homeDensity',2);await pick('pinCommand',1)
  assert.match(await p.innerText('#layoutSample'),/every page/i)
  assert.equal(await p.evaluate(()=>state.homeLayout.pin),false)
  await reset('homeDensity')
  assert.equal(await p.locator('#homeDensity').evaluate(el=>el.value),'comfortable')
  assert.equal(await p.locator('#pinCommand').evaluate(el=>el.value),'on')
  await root();await p.click('#discardDraft button:first-child')
  assert.equal(await current(),'homeLayout')
  await root();await p.click('#discardDraft [data-discard]')
  assert.equal(await current(),'settings')
  assert.equal(await p.evaluate(()=>state.homeLayout.pin),false)
  await p.click('#recentSettings summary');await click('recentSetting:homeLayout')
  await pick('pinCommand',1);await click('saveHomeLayout')
  assert.equal(await p.evaluate(()=>state.homeLayout.pin),true)
  await click('settings');await click('appearance');await click('format');await click('layout')
  await reset('twelve')
  assert.ok(await p.evaluate(()=>look.cards&&!look.twelve&&!state.cards))
  await click('design:type');await click('adjust:size:2');await click('crumb:1')
  assert.equal(await current(),'appearance')
  assert.equal(await p.evaluate(()=>look.design.size),2)
  await reset('size')
  await root();await p.click('#discardDraft [data-discard]')
  await click('menu:home');await click('timing')
  await pick('interval',2);await reset('interval');await root()
  assert.equal(await current(),'settings')
  await click('connections');await click('syncOverview')
  assert.deepEqual(await p.evaluate(()=>events),[])
  await click('syncReview:shareTheme');await click('dismiss')
  assert.deepEqual(await p.evaluate(()=>events),[])
  await click('syncReview:shareTheme');await p.evaluate(()=>ready=false)
  await click('syncCommit:shareTheme:on')
  assert.deepEqual(await p.evaluate(()=>events),[])
  await p.evaluate(()=>{ready=true;syncOverview()})
  for(const k of ['shareTheme','shareOdmtTheme','shareLstnTheme','shareLandscape','shareOdmtLandscape']){
   await click('syncReview:'+k);await click('syncCommit:'+k+':on')
  }
  assert.deepEqual(await p.evaluate(()=>events.map(e=>e[0])),['Theme','OdmtTheme','LstnTheme','Landscape','OdmtLandscape'])
  await click('syncReview:shareTheme');await click('syncCommit:shareTheme:off')
  assert.ok(await p.evaluate(()=>!state.shareTheme&&state.shareOdmtTheme&&state.shareLandscape))
  await click('syncReview:shareTheme');await click('syncCommit:shareTheme:on')
  assert.equal(await p.evaluate(()=>events.length),6)
  await p.click('aside details summary');await click('stopSharing');await click('dismiss')
  assert.ok(await p.evaluate(()=>state.shareTheme))
  await click('stopSharing');await click('syncCommit:all:off')
  assert.ok(await p.evaluate(()=>Object.values(syncApps).every(a=>a.slice(1).every(([k])=>!state[k]))&&zero.clock&&zero.alarm&&odmt.enabled))
  await root();await p.fill('#settingsQuery','appearance sharing')
  assert.ok(await p.locator('#recentSettings').isHidden())
  await p.press('#settingsQuery','Enter')
  assert.equal(await current(),'syncOverview')
  await root();assert.equal(await p.inputValue('#settingsQuery'),'appearance sharing')
  await click('clearSettings');await p.click('#recentSettings summary');await click('clearRecentSettings')
  assert.equal(await p.locator('#recentSettings').count(),0)
  await click('menu:privacy');await click('incognito');await root()
  await click('menu:home');await root();assert.equal(await p.locator('#recentSettings').count(),0)
  await p.reload();assert.deepEqual(await p.evaluate(()=>recentSettings),[])
  await p.setViewportSize({width:320,height:630})
  const issues=await p.evaluate(()=>{
   const failures=[]
   state.design.mode='manual';state.design.size=2
   for(const theme of themes){
    state.theme=theme;render();settings()
    for(const action of ['connections','syncOverview','homeLayout','timing']){
     act(action)
     if(sheet.scrollWidth>sheet.clientWidth+1)failures.push([theme,action])
     for(const b of sheet.querySelectorAll('button'))if(b.offsetWidth&&b.scrollWidth>b.clientWidth+1)failures.push([theme,b.dataset.action])
    }
    goHome()
   }
   return failures
  })
  assert.deepEqual(issues,[])
  assert.deepEqual(errors,[])
  console.log('Settings breadcrumbs, recents, draft previews and resets, sync opt-in, independent delivery and 20 themes passed')
 }finally{await browser.close()}
})()
