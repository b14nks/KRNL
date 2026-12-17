const {chromium}=require('../.tools/node_modules/playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({colorScheme:'dark'})
  p.setDefaultTimeout(4000)
  const click=k=>p.locator('[data-action="'+k+'"]:visible').last().click()
  const theme=name=>p.waitForFunction(n=>document.body.dataset.theme===n,name)
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('assets/index.html')).href)
  await theme('Monochrome')
  await p.emulateMedia({colorScheme:'light'});await theme('Paper')
  await click('settings');await click('appearance');await click('design:mode');await click('option:mode:manual')
  await click('colors');await click('theme:1');await click('applyLook');await click('close')
  await p.emulateMedia({colorScheme:'dark'});await p.reload();await theme('Nothing')
  await click('settings');await click('appearance');await click('design:mode');await click('design:device')
  await click('applyLook');await click('close');await p.reload();await theme('Monochrome')
  await p.emulateMedia({colorScheme:'light'});await theme('Paper')
  await p.evaluate(()=>localStorage.krnl=JSON.stringify({theme:'EVA-UI'}))
  await p.reload();await theme('EVA-UI')
  assert.equal(await p.evaluate(()=>state.design.mode),'manual')
  for(const [saved,mode,dark,light] of [
   [{design:{size:1}},'system','Monochrome','Paper'],
   [{design:{mode:'system'}},'system','Monochrome','Paper'],
   [{design:{mode:'manual'}},'manual','Paper','Paper'],
   [{theme:'Frost',design:{mode:'system',dark:'Midnight'}},'system','Midnight','Frost']
  ]){
   await p.evaluate(s=>localStorage.krnl=JSON.stringify(s),saved)
   await p.emulateMedia({colorScheme:'dark'});await p.reload();await theme(dark)
   assert.equal(await p.evaluate(()=>state.design.mode),mode)
   if(saved.design.size)assert.equal(await p.evaluate(()=>state.design.size),saved.design.size)
   await p.emulateMedia({colorScheme:'light'});await theme(light)
  }
  console.log('KRNL device theme, manual override, reset, restart and legacy theme passed')
 }finally{await browser.close()}
})()
