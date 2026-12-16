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
   window.sent=[];window.allowed=false
   window.Phone={battery:()=>80,acceptsTheme:()=>false,acceptsLandscape:()=>allowed,shareLandscape:(...args)=>sent.push(args)}
  })
  await start()
  await p.evaluate(()=>{zeroState(true,true,false,false);zeroSettings()})
  assert.equal(await p.locator('[data-action="landscapeSharing"]').count(),0)
  await p.evaluate(()=>{allowed=true;resumeHome()})
  assert.equal(await p.locator('[data-action="themeSharing"]').count(),0)
  await click('landscapeSharing');await click('close')
  await click('settings');await click('appearance');await click('art');await click('scene:CITY')
  await click('design:preview');await click('back')
  assert.deepEqual(await p.evaluate(()=>sent),[['MOUNTAINS']])
  await click('applyLook');await click('art');await click('scene:NONE');await click('applyLook')
  await p.evaluate(()=>{resumeHome();render()})
  assert.deepEqual(await p.evaluate(()=>sent),[['MOUNTAINS'],['CITY'],['NONE'],['NONE']])
  assert.ok(!await p.evaluate(()=>layoutCode().includes('shareLandscape')))
  await p.evaluate(()=>{zeroSettings()});await click('landscapeSharing')
  await p.evaluate(()=>{state.plain=false;render();resumeHome()})
  assert.equal(await p.evaluate(()=>sent.length),4)
  await p.evaluate(()=>{
   window.odmtScenes=[];window.odmtThemes=[]
   Object.assign(phone,{acceptsOdmtLandscape:()=>allowed,acceptsOdmtTheme:()=>true,
    shareOdmtLandscape:(...args)=>odmtScenes.push(args),shareOdmtTheme:t=>odmtThemes.push(t)})
   state.scene='CITY';odmtSettings()
  })
  const toggle=p.locator('[data-action="odmtLandscape"][role=switch]')
  assert.equal(await toggle.getAttribute('aria-checked'),'false')
  await click('odmtLandscape')
  assert.deepEqual(await p.evaluate(()=>[odmtScenes,odmtThemes,odmt.enabled]),[[['CITY']],[],false])
  await click('odmtSharing')
  await p.evaluate(()=>{state.plain=true;render()})
  assert.deepEqual(await p.evaluate(()=>[odmtScenes,odmtThemes.length,sent.length]),[[['CITY'],['NONE']],1,4])
  await p.evaluate(()=>{allowed=false;resumeHome()})
  assert.match(await toggle.innerText(),/Paused/i)
  await click('odmtLandscape')
  await p.evaluate(()=>{allowed=true;resumeHome()})
  assert.equal(await toggle.getAttribute('aria-checked'),'false')
  assert.deepEqual(await p.evaluate(()=>[odmtScenes.length,odmtThemes.length,sent.length]),[2,3,4])
  console.log('Independent landscape sharing, preview suppression, apply, None, resume and opt-out passed')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
