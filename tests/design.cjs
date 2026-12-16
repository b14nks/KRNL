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
   window.native=[],window.shared=[],window.compatible=false
   window.Phone={battery:()=>72,theme:t=>native.push(t),acceptsTheme:()=>compatible,shareTheme:t=>shared.push(t)}
  })
  await p.clock.setFixedTime(new Date('2026-12-15T22:00:00'))
  await start()
  await click('settings');await click('appearance')
  await click('design:mode');await click('option:mode:schedule')
  await click('design:night');await click('colors');await click('theme:17')
  await click('design:palette');await click('color:accent')
  await p.fill('#hex','#080808')
  assert.match(await p.textContent('#ratio'),/at least/)
  await p.fill('#hex','#ff9966')
  await click('storeColor:accent');await click('design:return')
  await click('design:type')
  await click('adjust:size:2');await click('adjust:space:2');await click('adjust:weight:700')
  await click('adjust:cursor:block');await click('design:return')
  await click('design:preview')
  assert.equal(await p.evaluate(()=>document.body.dataset.theme),'EVA-UI Modern')
  assert.equal(await p.innerText('.prompt b'),'›█')
  assert.ok(await p.evaluate(()=>main.querySelector('.dashboard').inert&&main.scrollWidth<=main.clientWidth))
  assert.deepEqual(await p.evaluate(()=>[native,state.design.mode,shared]),[['Paper'],'system',[]])
  await click('back');await click('cancelLook');await p.click('#discardDraft [data-discard]')
  assert.equal(await p.evaluate(()=>document.body.dataset.theme),'Paper')
  await click('appearance');await click('design:mode');await click('option:mode:schedule')
  await click('design:times');await require('./set-time')(p,'#dayTime','20:00');await require('./set-time')(p,'#nightTime','06:00');await click('design:hours')
  await click('design:palette');await click('color:accent');await p.fill('#hex','#234567')
  await click('storeColor:accent');await click('back');await click('applyLook');await click('close')
  await p.reload()
  assert.equal(await p.evaluate(()=>getComputedStyle(document.body).getPropertyValue('--accent').trim()),'#234567')
  assert.ok(await p.evaluate(()=>native.at(-1).includes('#234567')))
  assert.equal(await p.evaluate(()=>themeAt(state.theme,state.design,new Date(2026,11,15,6))),'Monochrome')
  assert.equal(await p.evaluate(()=>themeAt('Paper',{mode:'solar',dark:'Nothing'},new Date(2026,11,15,19))),'Nothing')
  await p.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'})
  await p.evaluate(()=>{state.design.mode='system';render()})
  assert.equal(await p.evaluate(()=>document.body.dataset.theme),'Monochrome')
  assert.equal(await p.evaluate(()=>JSON.parse(layoutCode()).design.mode),'system')
  const frames=await p.evaluate(()=>{
   state.weather='Sample'
   return [0,2,48,63,75,95].map(code=>{
    cache.weather={time:Date.now(),data:{current:{weather_code:code,temperature_2m:8},daily:{temperature_2m_min:[5],temperature_2m_max:[12]},city:"Sample"}}
    render()
    const c=main.querySelector('canvas')
    return [c.dataset.weather,c.dataset.motion,c.toDataURL()]
   })
  })
  assert.deepEqual(frames.map(f=>f[0]),['','cloud','fog','rain','snow','storm'])
  assert.equal(new Set(frames.map(f=>f[2])).size,6)
  assert.ok(frames.every(f=>f[1]==='still'))
  await p.emulateMedia({colorScheme:'light',reducedMotion:'no-preference'})
  assert.equal(await p.evaluate(()=>{render();return main.querySelector('canvas').dataset.motion}),'steps')
  assert.equal(await p.evaluate(()=>{state.design.motion='off';render();return main.querySelector('canvas').dataset.weather}),'')
  assert.deepEqual(await p.evaluate(()=>['2024-04-08','2024-04-23'].map(day=>moonAt(new Date(day+'T22:00Z')).name)),['New moon','Full moon'])
  assert.deepEqual(await p.evaluate(()=>Object.keys(designPrefs({colors:{Paper:{bg:'url(x)'}}}).colors)),[])
  await p.evaluate(()=>{zeroState(true,true,false,false);zeroSettings()})
  assert.equal(await p.locator('[data-action="themeSharing"]').count(),0)
  await p.evaluate(()=>{compatible=true;zeroSettings()})
  await click('themeSharing')
  assert.deepEqual(await p.evaluate(()=>shared),['Paper'])
  assert.ok(!await p.evaluate(()=>layoutCode().includes('shareTheme')))
  await p.evaluate(()=>{resumeHome();render();render()})
  assert.deepEqual(await p.evaluate(()=>shared),['Paper','Paper'])
  await p.evaluate(()=>{state.theme='Frutiger Aero';render()})
  assert.deepEqual(await p.evaluate(()=>[
   document.body.classList.contains('windowSky'),getComputedStyle(document.body).backgroundColor,
   getComputedStyle(main).visibility,getComputedStyle(sheet).backgroundImage.includes('linear-gradient')
  ]),[true,'rgba(0, 0, 0, 0)','hidden',true])
  assert.deepEqual(await p.evaluate(()=>shared),['Paper','Paper','Frutiger Aero'])
  await click('themeSharing');await p.evaluate(()=>{state.theme='Frost';render()})
  assert.equal(await p.evaluate(()=>document.body.classList.contains('windowSky')),false)
  assert.deepEqual(await p.evaluate(()=>shared),['Paper','Paper','Frutiger Aero'])
  await click('close')
  assert.deepEqual(await p.evaluate(()=>{
   const bad=[]
   for(const name of themes)for(const cards of [true,false]){
    state.theme=name;state.cards=cards;state.design.mode='manual'
    state.design.size=2;state.design.weight=700;state.design.space=2;render()
    if(main.scrollWidth>main.clientWidth)bad.push([name,cards])
   }
   return bad
  }),[])
  console.log('Preview, custom colors, schedule, Android dark mode, sky conditions, reduced motion and opt-in sender passed')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
