const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:340,height:740}})
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  await p.clock.setFixedTime(new Date('2026-10-09T14:30:00'))
  await p.goto(pathToFileURL(resolve('assets/index.html')).href)
  const click=a=>p.locator('[data-action="'+a+'"]:visible').first().click({timeout:2500})
  await click('settings');await click('appearance');await click('colors')
  assert.equal(await p.locator('.lookChoice').count(),20)
  await click('theme:14');await click('art')
  assert.equal(await p.locator('.lookChoice').count(),10)
  await click('scene:SYNTH')
  await p.screenshot({path:'build/look.png'})
  await click('cancelLook');await p.click('#discardDraft [data-discard]')
  assert.deepEqual(await p.evaluate(()=>[state.theme,state.scene]),['Paper','MOUNTAINS'])
  await click('appearance');await click('colors');await click('theme:14')
  await click('art');await click('scene:SYNTH');await click('applyLook')
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>[state.theme,state.scene]),['Vapor','SYNTH'])
  await p.screenshot({path:'build/Vapor.png'})
  assert.equal(await p.evaluate(()=>JSON.parse(layoutCode()).scene),'SYNTH')
  await click('settings');await click('appearance');await click('art');await click('scene:NONE');await click('applyLook')
  await p.reload()
  assert.equal(await p.locator('main canvas').count(),0)
  const results=await p.evaluate(()=>{
   const unique=new Set(),palettes=new Set(),issues=[]
   state.plain=false
   for(const theme of themes){
    state.theme=theme
    for(const scene of Object.keys(scenes).slice(1)){
     state.scene=scene;render()
     const c=document.querySelector('main canvas')
     palettes.add(getComputedStyle(c).getPropertyValue('--bg'))
     unique.add(c.toDataURL())
     if(main.scrollWidth>main.clientWidth||c.dataset.sky!=='sun')issues.push([theme,scene])
     paintSky(c,new Date(2026,9,9,23))
     if(c.dataset.sky!=='moon')issues.push([theme,scene,'night'])
    }
   }
   return [unique.size,palettes.size,issues]
  })
  assert.deepEqual(results,[180,20,[]])
  await p.evaluate(()=>{state.theme='Frutiger Aero';state.scene='MOUNTAINS';render()})
  assert.equal(await p.locator('main canvas').evaluate(c=>c.width),960)
  await p.evaluate(()=>{state.theme='Paper';render()})
  assert.equal(await p.locator('main canvas').evaluate(c=>c.width),240)
  assert.deepEqual(errors,[])
  console.log('All 180 themed landscapes, day/night, Apply, Cancel, None and persistence passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
