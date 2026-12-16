const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:320,height:600},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  p.setDefaultTimeout(3500)
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('assets/index.html')).href)
  const button=a=>p.locator('[data-action="'+a+'"]:visible').last()
  const enter=async a=>{await button(a).focus();await p.keyboard.press('Enter')}
  const active=()=>p.evaluate(()=>document.activeElement.dataset.action||document.activeElement.id)
  await enter('settings')
  assert.equal(await active(),'menuHeading')
  await enter('menu:home');await enter('widgets')
  await enter('inspect:power')
  await p.keyboard.press('Escape')
  assert.equal(await active(),'inspect:power')
  await p.keyboard.press('Escape')
  assert.equal(await active(),'widgets')
  await p.keyboard.press('Escape')
  assert.equal(await active(),'menu:home')
  await enter('menu:privacy');await enter('offline')
  assert.equal(await active(),'offline')
  assert.equal(await button('offline').getAttribute('aria-checked'),'true')
  await p.keyboard.press('Escape')
  await p.keyboard.press('Escape')
  assert.equal(await active(),'settings')
  await p.evaluate(()=>render())
  assert.equal(await active(),'settings')
  await enter('settings');await enter('menu:home');await enter('widgets');await enter('grid:edit')
  await enter('grid:power')
  assert.equal(await active(),'grid:power')
  assert.equal(await button('grid:power').getAttribute('aria-pressed'),'true')
  assert.match(await button('grid:power').getAttribute('aria-label'),/Battery.*row.*column/)
  await enter('grid:compact')
  assert.equal(await button('grid:compact').getAttribute('aria-pressed'),'true')
  await p.evaluate(()=>goHome())
  assert.equal(await p.locator('nav [aria-current=page]').getAttribute('aria-label'),'Home')
  // Increase computed text sizes without enlarging fixed dimensions, as a WebView stress test.
  const issues=await p.evaluate(()=>{
   const bad=new Set()
   function check(name){
    const nodes=[...sheet.querySelectorAll('*')].filter(el=>el instanceof HTMLElement&&el.getClientRects().length)
    const sizes=nodes.map(el=>parseFloat(getComputedStyle(el).fontSize))
    nodes.forEach((el,i)=>el.style.setProperty('font-size',sizes[i]*1.5+'px','important'))
    if(sheet.scrollWidth>sheet.clientWidth+1)bad.add(name+' overflow')
    for(const el of nodes){
     if(!el.matches('button,button span,button b'))continue
     const action=el.closest('button').dataset.action
     if(el.matches('button')&&(!el.innerText.trim()&&!el.getAttribute('aria-label')))bad.add(name+' unnamed '+action)
     if(el.clientWidth&&el.scrollWidth>el.clientWidth+2)bad.add(name+' clipped '+action)
    }
   }
   for(const theme of themes){
    state.theme=theme;render()
    settings()
    const groups=[...sheet.querySelectorAll('#categories button')].map(el=>el.dataset.action)
    check('settings')
    for(const entry of [...groups,'widgets','quickTools','launcherMenu']){
     goHome();act(entry);check(entry)
    }
    goHome()
   }
   return [...bad]
  })
  assert.deepEqual(issues,[])
  assert.deepEqual(errors,[])
  console.log('Keyboard navigation, grid labels and selection, 320px menus at 150% text across 20 themes passed')
 }finally{await browser.close()}
})()
